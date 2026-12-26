// מחליט איזה מסך להציג, ומפעיל את האפליקציה
(function () {
  var el = ELI.el;
  var root = document.getElementById('app');
  var view = 'home';
  var loadError = '';

  ELI.go = function (name) {
    view = name;
    ELI.resetAdminMembers();
    ELI.render();
    window.scrollTo(0, 0);
  };

  function nav(me) {
    var items = [['home', 'ראשי'], ['faults', 'תקלות']];
    if (me.role === 'admin') items.push(['admin', 'ניהול']);
    return el('nav', { class: 'nav', 'aria-label': 'תפריט ראשי' }, items.map(function (item) {
      return el('button', {
        type: 'button',
        'aria-current': view === item[0] ? 'page' : null,
        onclick: function () { ELI.go(item[0]); ELI.refreshQuietly(); }
      }, item[1]);
    }));
  }

  function askSignOut() {
    ELI.confirm('לצאת מהחשבון במכשיר הזה? בכניסה הבאה תצטרכו להקליד שוב טלפון וקוד.', 'כן, לצאת', ELI.signOut);
  }

  ELI.render = function () {
    var state = ELI.state;
    var me = state && state.me;
    root.className = '';

    if (!ELI.token()) root.replaceChildren(view === 'join' ? ELI.screenJoin() : ELI.screenLogin());
    else if (!state) root.replaceChildren(ELI.screenLoading(loadError));
    else if (me.mustChange) root.replaceChildren(ELI.screenNewCode());
    else if (me.status !== 'approved') root.replaceChildren(ELI.screenPending());
    else if (!me.signed) root.replaceChildren(ELI.screenConfirm(me));
    else {
      if (view === 'join' || (view === 'admin' && me.role !== 'admin')) view = 'home';
      var screen = { home: ELI.screenHome, faults: ELI.screenFaults, admin: ELI.screenAdmin }[view];
      root.className = 'with-nav';
      root.replaceChildren(
        el('div', { class: 'topline' },
          el('span', {}, 'שלום, ' + me.name),
          el('button', { type: 'button', class: 'link-btn', onclick: askSignOut }, 'יציאה מהחשבון')),
        screen(state),
        nav(me));
    }
  };

  // מרענן ברקע, רק במסכים שאין בהם טופס, כדי לא למחוק מה שנכתב
  ELI.refreshQuietly = function () {
    if (!ELI.token() || !ELI.state || document.hidden) return;
    var me = ELI.state.me;
    var pending = me.status !== 'approved' && !me.mustChange;
    var inside = me.signed && !me.mustChange && me.status === 'approved';
    var noForm = view === 'home' || (view === 'admin' && (ELI.adminTab === 'now' || ELI.adminTab === 'faults'));
    if (pending || (inside && noForm)) ELI.refresh().catch(function () {});
  };

  // טעינה ראשונה, או ניסיון נוסף אחרי שלא היה חיבור
  ELI.start = function () {
    loadError = '';
    ELI.render();
    if (!ELI.token()) return Promise.resolve();
    return ELI.refresh().catch(function (error) {
      loadError = error.message;
      if (!ELI.state) ELI.render();
    });
  };

  ELI.start();
  setInterval(ELI.refreshQuietly, 30000);
  document.addEventListener('visibilitychange', ELI.refreshQuietly);
})();
