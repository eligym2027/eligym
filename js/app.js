// מחליט איזה מסך להציג, ומפעיל את האפליקציה
(function () {
  var el = ELI.el;
  var store = ELI.store;
  var root = document.getElementById('app');
  var view = 'home';

  ELI.go = function (name) {
    view = name;
    ELI.render();
    window.scrollTo(0, 0);
  };

  ELI.signIn = function (user) {
    store.data.sessionUserId = user.id;
    store.save();
    ELI.adminTab = 'members';
    ELI.resetAdminMembers();
    ELI.go('home');
  };

  ELI.signOut = function () {
    store.data.sessionUserId = null;
    store.save();
    ELI.go('home');
  };

  function nav(user) {
    var items = [['home', 'ראשי'], ['faults', 'תקלות']];
    if (user.role === 'admin') items.push(['admin', 'ניהול']);
    return el('nav', { class: 'nav', 'aria-label': 'תפריט ראשי' }, items.map(function (item) {
      return el('button', {
        type: 'button',
        'aria-current': view === item[0] ? 'page' : null,
        onclick: function () { ELI.go(item[0]); }
      }, item[1]);
    }));
  }

  ELI.render = function () {
    store.closeExpired();
    var user = store.currentUser();
    var inside = user && user.status === 'approved' && user.confirm;
    root.className = inside ? 'with-nav' : '';

    if (!user) root.replaceChildren(view === 'join' ? ELI.screenJoin() : ELI.screenLogin());
    else if (user.status !== 'approved') root.replaceChildren(ELI.screenPending());
    else if (!user.confirm) root.replaceChildren(ELI.screenConfirm(user));
    else {
      // רק מנהל יכול להגיע למסך המנהל
      if (view === 'join' || (view === 'admin' && user.role !== 'admin')) view = 'home';
      var screen = { home: ELI.screenHome, faults: ELI.screenFaults, admin: ELI.screenAdmin }[view];
      root.replaceChildren(
        el('div', { class: 'topline' },
          el('span', {}, 'שלום, ' + user.name),
          el('button', { type: 'button', class: 'link-btn', onclick: ELI.signOut }, 'החלפת משתמש')),
        screen(user),
        nav(user));
    }
  };

  store.load();
  ELI.render();

  // מרענן כל חצי דקה, רק במסכים בלי טופס, כדי לא למחוק מה שנכתב
  setInterval(function () {
    var user = store.currentUser();
    if (!user || !user.confirm || user.status !== 'approved') return;
    if (view === 'home' || (view === 'admin' && ELI.adminTab === 'now')) ELI.render();
  }, 30000);
})();
