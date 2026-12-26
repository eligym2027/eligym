-- ELIGYM: הכנת מסד הנתונים. מדביקים הכול ב-SQL Editor של Supabase ולוחצים Run.
-- אפשר להריץ שוב בלי למחוק מידע קיים.
--
-- איך זה בנוי:
-- * כל הטבלאות יושבות בסכמה gym, שאינה נגישה מהאינטרנט.
-- * האפליקציה יכולה לקרוא רק לפונקציות gym_* שבסוף הקובץ, וכל אחת בודקת הרשאה.
-- * הקודים האישיים נשמרים מוצפנים (bcrypt), ואי אפשר לקרוא אותם.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists gym;
revoke all on schema gym from public, anon, authenticated;

-- ========== טבלאות ==========

create table if not exists gym.users (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 60),
  phone text not null unique check (phone ~ '^0[0-9]{8,9}$'),
  email text not null default '' check (char_length(email) <= 100),
  role text not null default 'trainee' check (role in ('trainee', 'admin')),
  status text not null default 'pending' check (status in ('pending', 'approved')),
  health_date timestamptz,
  age_group text check (age_group in ('adult', 'minor')),
  signed_name text,
  signed_at timestamptz,
  rules_version text,
  code_hash text not null,
  must_change boolean not null default false,
  code_expires timestamptz,
  failed int not null default 0,
  locked_until timestamptz,
  created timestamptz not null default now(),
  check (status = 'pending' or health_date is not null)
);

create table if not exists gym.sessions (
  token_hash bytea primary key,
  user_id uuid not null references gym.users(id) on delete cascade,
  last_used timestamptz not null default now()
);
create index if not exists sessions_user on gym.sessions(user_id);

create table if not exists gym.visits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references gym.users(id) on delete cascade,
  came timestamptz not null default now(),
  went timestamptz
);
create unique index if not exists one_open_visit on gym.visits(user_id) where went is null;

create table if not exists gym.faults (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references gym.users(id) on delete set null,
  text text not null check (char_length(text) between 1 and 200),
  photo text check (char_length(photo) <= 700000),
  status text not null default 'open' check (status in ('open', 'progress', 'fixed')),
  created timestamptz not null default now(),
  fixed_at timestamptz
);

-- שורה אחת בלבד: ההודעה וההגדרות
create table if not exists gym.board (
  id boolean primary key default true check (id),
  message text check (char_length(message) between 1 and 300),
  message_updated timestamptz,
  open_time text not null default '05:00',
  close_time text not null default '23:00',
  capacity int not null default 10 check (capacity between 1 and 50)
);
insert into gym.board (id) values (true) on conflict do nothing;

alter table gym.users enable row level security;
alter table gym.sessions enable row level security;
alter table gym.visits enable row level security;
alter table gym.faults enable row level security;
alter table gym.board enable row level security;

-- ========== עזרים פנימיים ==========

create or replace function gym.ms(t timestamptz) returns bigint
language sql stable set search_path = '' as $$
  select floor(extract(epoch from t) * 1000)::bigint
$$;

create or replace function gym.hash_code(p_code text) returns text
language sql volatile set search_path = '' as $$
  select extensions.crypt(p_code, extensions.gen_salt('bf', 10))
$$;

create or replace function gym.temp_code() returns text
language sql volatile set search_path = '' as $$
  select lpad(((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 1000000)::text, 6, '0')
$$;

-- יציאה אוטומטית אחרי שעתיים, ומחיקת מידע ישן אחרי 30 יום
create or replace function gym.tidy() returns void
language plpgsql set search_path = '' as $$
begin
  update gym.visits set went = came + interval '2 hours'
    where went is null and came <= now() - interval '2 hours';
  delete from gym.visits where went < now() - interval '30 days';
  delete from gym.faults where status = 'fixed' and fixed_at < now() - interval '30 days';
  delete from gym.sessions where last_used < now() - interval '365 days';
end $$;

create or replace function gym.clean_phone(p_phone text) returns text
language plpgsql immutable set search_path = '' as $$
declare v text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
begin
  if v !~ '^0[0-9]{8,9}$' then
    raise exception using message = 'מספר הטלפון לא תקין. לדוגמה: 0501234567.';
  end if;
  return v;
end $$;

create or replace function gym.clean_name(p_name text) returns text
language plpgsql immutable set search_path = '' as $$
declare v text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
begin
  if char_length(v) not between 2 and 60 then
    raise exception using message = 'צריך לכתוב שם מלא.';
  end if;
  return v;
end $$;

create or replace function gym.clean_email(p_email text) returns text
language plpgsql immutable set search_path = '' as $$
declare v text := btrim(coalesce(p_email, ''));
begin
  if v <> '' and (v !~ '^\S+@\S+\.\S+$' or char_length(v) > 100) then
    raise exception using message = 'כתובת המייל לא תקינה. אפשר גם להשאיר ריק.';
  end if;
  return v;
end $$;

create or replace function gym.check_code(p_code text, p_phone text) returns void
language plpgsql immutable set search_path = '' as $$
begin
  if coalesce(p_code, '') !~ '^[0-9]{6,12}$' then
    raise exception using message = 'הקוד צריך להיות 6 עד 12 ספרות.';
  end if;
  if p_code ~ '^([0-9])\1+$'
     or '01234567890123' like '%' || p_code || '%'
     or '98765432109876' like '%' || p_code || '%'
     or p_code in ('123123', '121212', '112233')
     or p_phone like '%' || p_code || '%' then
    raise exception using message = 'הקוד קל מדי לניחוש. בחרו קוד אחר, לא רצף ולא מתוך מספר הטלפון.';
  end if;
end $$;

create or replace function gym.new_session(p_user uuid) returns text
language plpgsql set search_path = '' as $$
declare v_token text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  insert into gym.sessions (token_hash, user_id)
    values (extensions.digest(v_token, 'sha256'), p_user);
  return v_token;
end $$;

-- מזהה את המשתמש ובודק הרשאה.
-- any = מחובר, approved = אושר, active = אושר וגם חתם, admin = מנהל
create or replace function gym.who(p_token text, p_need text) returns gym.users
language plpgsql set search_path = '' as $$
declare
  v gym.users%rowtype;
  v_hash bytea := extensions.digest(coalesce(p_token, ''), 'sha256');
begin
  select u.* into v from gym.sessions s join gym.users u on u.id = s.user_id
    where s.token_hash = v_hash and s.last_used > now() - interval '365 days';
  if not found then
    raise exception using errcode = '28000', message = 'צריך להיכנס מחדש.';
  end if;
  update gym.sessions set last_used = now()
    where token_hash = v_hash and last_used < now() - interval '1 day';

  if p_need = 'any' then return v; end if;
  if v.status <> 'approved' or v.must_change then
    raise exception using message = 'אין הרשאה לפעולה הזאת.';
  end if;
  if p_need = 'approved' then return v; end if;
  if v.signed_at is null then
    raise exception using message = 'צריך קודם לחתום על הנוהל.';
  end if;
  if p_need = 'active' then return v; end if;
  if p_need = 'admin' and v.role = 'admin' then return v; end if;
  raise exception using message = 'הפעולה מותרת רק למנהל.';
end $$;

-- ========== פעולות שמריצים רק מתוך Supabase ==========

-- הופך את מי שנרשם עם הטלפון הזה למנהל
create or replace function gym.make_manager(p_phone text) returns text
language plpgsql set search_path = '' as $$
begin
  update gym.users set role = 'admin', status = 'approved', health_date = coalesce(health_date, now())
    where phone = gym.clean_phone(p_phone);
  if not found then return 'לא נמצאה בקשת הצטרפות עם הטלפון הזה'; end if;
  return 'בוצע. אפשר להיכנס לאפליקציה כמנהל';
end $$;

-- למנהל ששכח את הקוד שלו: מחזיר קוד זמני
create or replace function gym.rescue_code(p_phone text) returns text
language plpgsql set search_path = '' as $$
declare v_code text := gym.temp_code();
begin
  update gym.users set code_hash = gym.hash_code(v_code), must_change = true,
      code_expires = now() + interval '7 days', failed = 0, locked_until = null
    where phone = gym.clean_phone(p_phone);
  if not found then return 'לא נמצא משתמש עם הטלפון הזה'; end if;
  return v_code;
end $$;

-- ========== פעולות שהאפליקציה יכולה לבצע ==========

create or replace function public.gym_join(p_name text, p_phone text, p_email text, p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_phone text := gym.clean_phone(p_phone);
  v_id uuid;
begin
  perform gym.check_code(p_code, v_phone);
  if (select count(*) from gym.users where status = 'pending') >= 300
     or (select count(*) from gym.users where created > now() - interval '1 hour') >= 60 then
    raise exception using message = 'יש כרגע יותר מדי בקשות. נסו שוב מאוחר יותר.';
  end if;
  insert into gym.users (name, phone, email, code_hash)
    values (gym.clean_name(p_name), v_phone, gym.clean_email(p_email), gym.hash_code(p_code))
    on conflict (phone) do nothing returning id into v_id;
  if v_id is null then
    raise exception using message = 'מספר הטלפון הזה כבר רשום. אפשר להיכנס, או לפנות לאחראי חדר הכושר.';
  end if;
  return jsonb_build_object('token', gym.new_session(v_id));
end $$;

-- מחזיר שגיאה כתשובה רגילה, כדי שספירת הניסיונות תישמר
create or replace function public.gym_login(p_phone text, p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v gym.users%rowtype;
  v_wrong jsonb := jsonb_build_object('error', 'הטלפון או הקוד לא נכונים.');
begin
  select * into v from gym.users
    where phone = regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g') for update;
  if not found then return v_wrong; end if;
  if v.locked_until > now() then
    return jsonb_build_object('error', 'היו יותר מדי ניסיונות. נסו שוב בעוד רבע שעה.');
  end if;
  if extensions.crypt(coalesce(p_code, ''), v.code_hash) is distinct from v.code_hash then
    update gym.users set
      failed = case when v.failed >= 4 then 0 else v.failed + 1 end,
      locked_until = case when v.failed >= 4 then now() + interval '15 minutes' end
      where id = v.id;
    return v_wrong;
  end if;
  if v.must_change and v.code_expires < now() then
    return jsonb_build_object('error', 'הקוד הזמני כבר לא בתוקף. פנו לאחראי חדר הכושר.');
  end if;
  update gym.users set failed = 0, locked_until = null where id = v.id;
  return jsonb_build_object('token', gym.new_session(v.id));
end $$;

create or replace function public.gym_logout(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  delete from gym.sessions where token_hash = extensions.digest(coalesce(p_token, ''), 'sha256');
  return '{}'::jsonb;
end $$;

-- בחירת קוד חדש אחרי כניסה עם קוד זמני
create or replace function public.gym_new_code(p_token text, p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v gym.users%rowtype := gym.who(p_token, 'any');
begin
  if not v.must_change then
    raise exception using message = 'אין צורך להחליף קוד.';
  end if;
  perform gym.check_code(p_code, v.phone);
  if extensions.crypt(p_code, v.code_hash) = v.code_hash then
    raise exception using message = 'צריך לבחור קוד שונה מהקוד הזמני.';
  end if;
  update gym.users set code_hash = gym.hash_code(p_code), must_change = false, code_expires = null where id = v.id;
  delete from gym.sessions
    where user_id = v.id and token_hash <> extensions.digest(p_token, 'sha256');
  return '{}'::jsonb;
end $$;

-- כל מה שהמשתמש רשאי לראות
create or replace function public.gym_state(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v gym.users%rowtype := gym.who(p_token, 'any');
  b gym.board%rowtype;
  v_result jsonb;
begin
  v_result := jsonb_build_object('me', jsonb_build_object(
    'id', v.id, 'name', v.name, 'role', v.role, 'status', v.status,
    'mustChange', v.must_change, 'signed', v.signed_at is not null));
  if v.status <> 'approved' or v.must_change or v.signed_at is null then return v_result; end if;

  perform gym.tidy();
  select * into b from gym.board;
  v_result := v_result || jsonb_build_object(
    'count', (select count(*) from gym.visits where went is null),
    'myVisit', (select gym.ms(came) from gym.visits where user_id = v.id and went is null),
    'settings', jsonb_build_object('open', b.open_time, 'close', b.close_time, 'max', b.capacity),
    'message', case when b.message is not null then
      jsonb_build_object('text', b.message, 'updated', gym.ms(b.message_updated)) end,
    'faults', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', f.id, 'text', f.text, 'status', f.status, 'created', gym.ms(f.created),
        'hasPhoto', f.photo is not null) order by f.created desc), '[]'::jsonb)
      from gym.faults f where f.status <> 'fixed'));
  if v.role <> 'admin' then return v_result; end if;

  return v_result || jsonb_build_object('admin', jsonb_build_object(
    'users', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', u.id, 'name', u.name, 'phone', u.phone, 'email', u.email, 'role', u.role, 'status', u.status,
        'healthDate', gym.ms(u.health_date), 'ageGroup', u.age_group,
        'signedName', u.signed_name, 'signedAt', gym.ms(u.signed_at)) order by u.name), '[]'::jsonb)
      from gym.users u),
    'present', (select coalesce(jsonb_agg(jsonb_build_object(
        'name', u.name, 'in', gym.ms(x.came)) order by x.came), '[]'::jsonb)
      from gym.visits x join gym.users u on u.id = x.user_id where x.went is null),
    'faults', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', f.id, 'text', f.text, 'status', f.status, 'created', gym.ms(f.created),
        'hasPhoto', f.photo is not null, 'reporter', coalesce(u.name, 'מתאמן שהוסר')) order by f.created desc), '[]'::jsonb)
      from gym.faults f left join gym.users u on u.id = f.user_id)));
end $$;

create or replace function public.gym_confirm(p_token text, p_age text, p_name text, p_health boolean, p_rules boolean, p_version text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v gym.users%rowtype := gym.who(p_token, 'approved');
begin
  if v.signed_at is not null then return '{}'::jsonb; end if;
  if p_age is null or p_age not in ('adult', 'minor') or p_health is not true or p_rules is not true then
    raise exception using message = 'צריך לסמן את כל האישורים.';
  end if;
  update gym.users set age_group = p_age, signed_name = gym.clean_name(p_name),
    signed_at = now(), rules_version = left(p_version, 20) where id = v.id;
  return '{}'::jsonb;
end $$;

create or replace function public.gym_enter(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v gym.users%rowtype := gym.who(p_token, 'active');
begin
  perform gym.tidy();
  insert into gym.visits (user_id) values (v.id) on conflict do nothing;
  return '{}'::jsonb;
end $$;

create or replace function public.gym_leave(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v gym.users%rowtype := gym.who(p_token, 'active');
begin
  perform gym.tidy();
  update gym.visits set went = now() where user_id = v.id and went is null;
  return '{}'::jsonb;
end $$;

create or replace function public.gym_add_fault(p_token text, p_text text, p_photo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v gym.users%rowtype := gym.who(p_token, 'active');
  v_text text := btrim(coalesce(p_text, ''));
begin
  if char_length(v_text) not between 1 and 200 then
    raise exception using message = 'צריך לכתוב בכמה מילים מה התקלה.';
  end if;
  if p_photo is not null and (char_length(p_photo) > 700000
     or p_photo !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$') then
    raise exception using message = 'התמונה לא מתאימה. אפשר לשלוח בלי תמונה.';
  end if;
  if (select count(*) from gym.faults where user_id = v.id and created > now() - interval '1 day') >= 10 then
    raise exception using message = 'שלחת היום הרבה דיווחים. אפשר לפנות לאחראי חדר הכושר.';
  end if;
  insert into gym.faults (user_id, text, photo) values (v.id, v_text, p_photo);
  return '{}'::jsonb;
end $$;

create or replace function public.gym_fault_photo(p_token text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v gym.users%rowtype := gym.who(p_token, 'active');
begin
  return jsonb_build_object('photo', (select photo from gym.faults
    where id = p_id and (status <> 'fixed' or v.role = 'admin')));
end $$;

-- ---------- מנהל בלבד ----------

create or replace function public.gym_admin_add(p_token text, p_name text, p_phone text, p_email text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v gym.users%rowtype := gym.who(p_token, 'admin');
  v_code text := gym.temp_code();
  v_id uuid;
begin
  insert into gym.users (name, phone, email, code_hash, must_change, code_expires)
    values (gym.clean_name(p_name), gym.clean_phone(p_phone), gym.clean_email(p_email),
      gym.hash_code(v_code), true, now() + interval '7 days')
    on conflict (phone) do nothing returning id into v_id;
  if v_id is null then raise exception using message = 'מספר הטלפון הזה כבר רשום.'; end if;
  return jsonb_build_object('code', v_code);
end $$;

create or replace function public.gym_admin_edit(p_token text, p_id uuid, p_name text, p_phone text, p_email text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v gym.users%rowtype := gym.who(p_token, 'admin');
  v_phone text := gym.clean_phone(p_phone);
begin
  if exists (select 1 from gym.users where phone = v_phone and id <> p_id) then
    raise exception using message = 'מספר הטלפון הזה כבר רשום.';
  end if;
  update gym.users set name = gym.clean_name(p_name), phone = v_phone, email = gym.clean_email(p_email) where id = p_id;
  return '{}'::jsonb;
end $$;

create or replace function public.gym_admin_health(p_token text, p_id uuid, p_has boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v gym.users%rowtype := gym.who(p_token, 'admin');
begin
  update gym.users set health_date = case when p_has then now() end where id = p_id and status = 'pending';
  return '{}'::jsonb;
end $$;

create or replace function public.gym_admin_approve(p_token text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v gym.users%rowtype := gym.who(p_token, 'admin');
begin
  update gym.users set status = 'approved' where id = p_id and health_date is not null;
  if not found then
    raise exception using message = 'אי אפשר לאשר בלי הצהרת בריאות חתומה.';
  end if;
  return '{}'::jsonb;
end $$;

create or replace function public.gym_admin_role(p_token text, p_id uuid, p_admin boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v gym.users%rowtype := gym.who(p_token, 'admin');
begin
  perform 1 from gym.board for update; -- שני מנהלים לא יוכלו להסיר זה את זה באותו רגע
  if p_admin is not true and not exists (select 1 from gym.users where role = 'admin' and id <> p_id) then
    raise exception using message = 'חייב להישאר לפחות מנהל אחד.';
  end if;
  update gym.users set role = case when p_admin then 'admin' else 'trainee' end
    where id = p_id and status = 'approved';
  return '{}'::jsonb;
end $$;

create or replace function public.gym_admin_remove(p_token text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v gym.users%rowtype;
begin
  perform 1 from gym.board for update;
  v := gym.who(p_token, 'admin');
  if p_id = v.id then raise exception using message = 'אי אפשר להסיר את עצמך.'; end if;
  delete from gym.users where id = p_id;
  return '{}'::jsonb;
end $$;

create or replace function public.gym_admin_reset_code(p_token text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v gym.users%rowtype := gym.who(p_token, 'admin');
  v_code text := gym.temp_code();
begin
  if p_id = v.id then raise exception using message = 'אי אפשר לאפס כאן את הקוד של עצמך.'; end if;
  update gym.users set code_hash = gym.hash_code(v_code), must_change = true,
    code_expires = now() + interval '7 days', failed = 0, locked_until = null where id = p_id;
  if not found then raise exception using message = 'המתאמן לא נמצא.'; end if;
  delete from gym.sessions where user_id = p_id;
  return jsonb_build_object('code', v_code);
end $$;

create or replace function public.gym_admin_fault(p_token text, p_id uuid, p_status text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v gym.users%rowtype := gym.who(p_token, 'admin');
begin
  update gym.faults set status = p_status, fixed_at = case when p_status = 'fixed' then now() end where id = p_id;
  return '{}'::jsonb;
end $$;

create or replace function public.gym_admin_message(p_token text, p_text text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v gym.users%rowtype := gym.who(p_token, 'admin');
begin
  if char_length(btrim(coalesce(p_text, ''))) > 300 then
    raise exception using message = 'ההודעה ארוכה מדי.';
  end if;
  update gym.board set message = nullif(btrim(coalesce(p_text, '')), ''), message_updated = now() where id;
  return '{}'::jsonb;
end $$;

create or replace function public.gym_admin_settings(p_token text, p_open text, p_close text, p_max int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v gym.users%rowtype := gym.who(p_token, 'admin');
begin
  if coalesce(p_open, '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
     or coalesce(p_close, '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or p_open >= p_close then
    raise exception using message = 'שעת הסגירה צריכה להיות אחרי שעת הפתיחה.';
  end if;
  if p_max is null or p_max not between 1 and 50 then
    raise exception using message = 'כמות האנשים צריכה להיות בין 1 ל-50.';
  end if;
  update gym.board set open_time = p_open, close_time = p_close, capacity = p_max where id;
  return '{}'::jsonb;
end $$;

-- ========== הרשאות ==========

revoke all on all tables in schema gym from public, anon, authenticated;
revoke all on all functions in schema gym from public, anon, authenticated;

do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'gym\_%'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to anon', f);
  end loop;
end $$;

-- ניקוי פעם ביום גם אם אף אחד לא פותח את האפליקציה
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('gym-tidy', '15 3 * * *', 'select gym.tidy()');
exception when others then
  raise notice 'הניקוי היומי לא הופעל: %', sqlerrm;
end $$;

notify pgrst, 'reload schema';

select 'מסד הנתונים מוכן' as result;
