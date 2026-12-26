// מסך המנהל: תפריט פנימי בין החלקים
(function () {
  var el = ELI.el;
  ELI.adminTab = 'members';

  ELI.screenAdmin = function (state) {
    var pending = state.admin.users.filter(function (u) { return u.status === 'pending'; }).length;
    var faults = state.faults.length;
    var tabs = [
      ['members', 'מתאמנים' + (pending ? ' (' + pending + ')' : ''), ELI.adminMembers],
      ['now', 'מי נמצא', ELI.adminNow],
      ['faults', 'תקלות' + (faults ? ' (' + faults + ')' : ''), ELI.adminFaults],
      ['message', 'הודעה', ELI.adminMessage],
      ['settings', 'הגדרות', ELI.adminSettings]
    ];
    var active = tabs.find(function (t) { return t[0] === ELI.adminTab; });

    return el('main', { class: 'stack' },
      el('h1', {}, 'ניהול'),
      el('nav', { class: 'tabs', 'aria-label': 'חלקי מסך המנהל' }, tabs.map(function (tab) {
        return el('button', {
          type: 'button',
          'aria-current': tab === active ? 'true' : null,
          onclick: function () {
            ELI.adminTab = tab[0];
            ELI.resetAdminMembers();
            ELI.render();
            ELI.refreshQuietly();
          }
        }, tab[1]);
      })),
      active[2](state));
  };
})();
