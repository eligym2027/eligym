// שמירת הנתונים וכללי הפעולה. בשלב 2 הקובץ הזה יתחבר למסד הנתונים.
(function () {
  var KEY = 'eligym-demo-v1';
  var AUTO_EXIT_MS = 2 * 60 * 60 * 1000;
  var store = ELI.store = {};

  store.load = function () {
    try { store.data = JSON.parse(localStorage.getItem(KEY)); } catch (e) { store.data = null; }
    if (!store.data) store.reset();
  };

  // מחזיר false אם אין מקום לשמור
  store.save = function () {
    try {
      localStorage.setItem(KEY, JSON.stringify(store.data));
      return true;
    } catch (e) { return false; }
  };

  store.reset = function () {
    store.data = ELI.demoData();
    store.save();
  };

  store.newId = function () {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  };

  // ---- משתמשים ----
  store.user = function (id) {
    return store.data.users.find(function (u) { return u.id === id; }) || null;
  };
  store.currentUser = function () { return store.user(store.data.sessionUserId); };
  store.userName = function (id) {
    var user = store.user(id);
    return user ? user.name : 'מתאמן שהוסר';
  };
  store.admins = function () {
    return store.data.users.filter(function (u) { return u.role === 'admin'; });
  };

  // בודק שם, טלפון ומייל. מחזיר טקסט שגיאה, או מחרוזת ריקה אם הכול תקין.
  store.checkDetails = function (details, ignoreId) {
    if (!details.name) return 'צריך לכתוב שם.';
    if (!/^0\d{8,9}$/.test(details.phone)) return 'מספר הטלפון לא תקין. לדוגמה: 0501234567.';
    if (details.email && !/^\S+@\S+\.\S+$/.test(details.email)) return 'כתובת המייל לא תקינה. אפשר גם להשאיר ריק.';
    var taken = store.data.users.some(function (u) { return u.phone === details.phone && u.id !== ignoreId; });
    return taken ? 'מספר הטלפון הזה כבר רשום.' : '';
  };

  store.addUser = function (details) {
    var user = Object.assign({
      id: store.newId(), role: 'trainee', status: 'pending', healthDate: null, confirm: null
    }, details);
    store.data.users.push(user);
    store.save();
    return user;
  };

  // אי אפשר לאשר בלי הצהרת בריאות חתומה אצל המנהל
  store.approve = function (user) {
    if (!user.healthDate) return false;
    user.status = 'approved';
    store.save();
    return true;
  };

  store.removeUser = function (user) {
    store.data.users = store.data.users.filter(function (u) { return u.id !== user.id; });
    store.data.visits = store.data.visits.filter(function (v) { return v.userId !== user.id; });
    store.save();
  };

  // ---- כניסה ויציאה ----
  // סוגר ביקורים שעברו שעתיים. מחזיר true אם משהו השתנה.
  store.closeExpired = function () {
    var changed = false;
    store.data.visits.forEach(function (v) {
      if (!v.out && Date.now() - v.in >= AUTO_EXIT_MS) {
        v.out = v.in + AUTO_EXIT_MS;
        changed = true;
      }
    });
    if (changed) store.save();
    return changed;
  };
  store.present = function () {
    return store.data.visits.filter(function (v) { return !v.out; });
  };
  store.visitOf = function (user) {
    return store.present().find(function (v) { return v.userId === user.id; }) || null;
  };
  store.enter = function (user) {
    if (store.visitOf(user)) return;
    store.data.visits.push({ id: store.newId(), userId: user.id, in: Date.now(), out: null });
    store.save();
  };
  store.leave = function (user) {
    var visit = store.visitOf(user);
    if (visit) visit.out = Date.now();
    store.save();
  };

  // ---- תקלות ----
  store.addFault = function (user, text, photo) {
    store.data.faults.unshift({
      id: store.newId(), userId: user.id, text: text, photo: photo, status: 'open', created: Date.now()
    });
    if (store.save()) return true;
    store.data.faults.shift();
    return false;
  };
  store.openFaults = function () {
    return store.data.faults.filter(function (f) { return f.status !== 'fixed'; });
  };

  store.isOpenNow = function () {
    var now = new Date();
    var text = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    return text >= store.data.settings.open && text < store.data.settings.close;
  };
})();
