// מסך הכניסה, בקשת הצטרפות, המתנה לאישור ובחירת קוד חדש
(function () {
  var el = ELI.el;

  ELI.screenLogin = function () {
    var phone = el('input', { type: 'tel', autocomplete: 'username', maxlength: 15 });
    var code = ELI.codeInput('current-password');
    return el('main', { class: 'stack' },
      ELI.brand(),
      el('section', { class: 'card stack' },
        el('h2', {}, 'כניסה'),
        ELI.form('stack', 'כניסה', function () {
          if (!phone.value.trim() || !code.value) return 'צריך לכתוב טלפון וקוד אישי.';
          return ELI.signInWith('gym_login', { p_phone: phone.value, p_code: code.value });
        }, [ELI.field('טלפון', phone), ELI.field('קוד אישי', code)]),
        el('p', { class: 'muted small' }, 'שכחת את הקוד? אחראי חדר הכושר יכול לאפס אותו.')),
      el('section', { class: 'card stack-small' },
        el('h2', {}, 'עוד לא רשומים?'),
        el('p', { class: 'muted' }, 'ההצטרפות לתושבי אליפז בלבד, באישור מנהל.'),
        ELI.button('בקשת הצטרפות', function () { ELI.go('join'); }, 'btn-wide')));
  };

  // טופס שם, טלפון ומייל. משמש גם את מסך המנהל. extra מוסיף שדות ובדיקה שלהם.
  ELI.detailsForm = function (user, submitText, onSave, onCancel, extra) {
    var name = el('input', { type: 'text', autocomplete: user === null ? 'name' : 'off', maxlength: 60, value: user ? user.name : '' });
    var phone = el('input', { type: 'tel', autocomplete: 'off', maxlength: 15, value: user ? user.phone : '' });
    var email = el('input', { type: 'email', autocomplete: 'off', maxlength: 100, value: user ? user.email : '' });
    return ELI.form('stack', submitText, function () {
      var details = { p_name: name.value.trim(), p_phone: phone.value.replace(/\D/g, ''), p_email: email.value.trim() };
      if (details.p_name.length < 2) return 'צריך לכתוב שם מלא.';
      if (!/^0\d{8,9}$/.test(details.p_phone)) return 'מספר הטלפון לא תקין. לדוגמה: 0501234567.';
      if (details.p_email && !/^\S+@\S+\.\S+$/.test(details.p_email)) return 'כתובת המייל לא תקינה. אפשר גם להשאיר ריק.';
      return (extra && extra.check()) || onSave(details);
    }, [
      ELI.field('שם מלא', name),
      ELI.field('טלפון', phone),
      ELI.field('מייל (לא חובה)', email),
      extra && extra.fields
    ], ELI.button('ביטול', onCancel));
  };

  // שני שדות של קוד חדש, עם בדיקה שהם זהים
  function newCodeFields() {
    var code = ELI.codeInput('new-password');
    var again = ELI.codeInput('new-password');
    return {
      value: function () { return code.value; },
      fields: [
        ELI.field('בחירת קוד אישי', code, '6 ספרות לפחות. לא רצף כמו 123456.'),
        ELI.field('הקוד שוב', again)
      ],
      check: function () {
        if (!/^\d{6,12}$/.test(code.value)) return 'הקוד צריך להיות 6 עד 12 ספרות.';
        if (code.value !== again.value) return 'שני הקודים לא זהים.';
        return '';
      }
    };
  }

  ELI.screenJoin = function () {
    var code = newCodeFields();
    return el('main', { class: 'stack' },
      ELI.brand(),
      el('section', { class: 'card stack' },
        el('h2', {}, 'בקשת הצטרפות'),
        el('p', { class: 'muted small' }, 'רק מנהל חדר הכושר רואה את הטלפון והמייל.'),
        ELI.detailsForm(null, 'שליחת הבקשה', function (details) {
          return ELI.signInWith('gym_join', Object.assign(details, { p_code: code.value() }));
        }, function () { ELI.go('home'); }, code)));
  };

  ELI.screenNewCode = function () {
    var code = newCodeFields();
    return el('main', { class: 'stack' },
      ELI.brand(),
      el('section', { class: 'card stack' },
        el('h2', {}, 'בחירת קוד חדש'),
        el('p', {}, 'נכנסת עם קוד זמני. עכשיו צריך לבחור קוד אישי משלך.'),
        ELI.form('stack', 'שמירת הקוד', function () {
          return code.check() || ELI.act('gym_new_code', { p_code: code.value() }, 'הקוד החדש נשמר');
        }, code.fields)),
      ELI.button('חזרה למסך הכניסה', ELI.signOut, 'btn-wide'));
  };

  ELI.screenPending = function () {
    return el('main', { class: 'stack' },
      ELI.brand(),
      el('section', { class: 'card stack-small' },
        el('h2', {}, 'הבקשה התקבלה'),
        el('p', {}, 'יש לחתום על הצהרת בריאות אצל אחראי חדר הכושר.'),
        el('p', { class: 'muted' }, 'למי שמתחת לגיל 18, הורה חותם. אחרי החתימה המנהל יאשר את הכניסה.')),
      ELI.button('בדיקה אם כבר אושרתי', function () {
        return ELI.refresh().then(function () {
          if (ELI.state && ELI.state.me.status === 'pending') ELI.toast('הבקשה עוד מחכה לאישור');
        });
      }, 'btn-main btn-wide'),
      ELI.button('חזרה למסך הכניסה', ELI.signOut, 'btn-wide'));
  };

  // מוצג בזמן טעינה, או כשאין חיבור
  ELI.screenLoading = function (error) {
    return el('main', { class: 'stack' },
      ELI.brand(),
      el('p', { role: 'status', style: 'text-align:center' }, error || 'טוען...'),
      error && ELI.button('ניסיון נוסף', ELI.start, 'btn-main btn-wide'));
  };
})();
