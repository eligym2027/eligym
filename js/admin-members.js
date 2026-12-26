// מנהל: מתאמנים, אישור בקשות והצהרת בריאות
(function () {
  var el = ELI.el;
  var store = ELI.store;
  var editingId = null; // מזהה מתאמן בעריכה, או 'new' להוספה

  function edit(id) { editingId = id; ELI.render(); }

  function removeButton(user, text) {
    return ELI.button(text, function () {
      ELI.confirm('להסיר את ' + user.name + '? הפרטים יימחקו ואי אפשר לבטל.', 'כן, להסיר', function () {
        store.removeUser(user);
        ELI.render();
        ELI.toast('הוסר מהרשימה');
      });
    });
  }

  function details(user) {
    return el('div', {},
      el('h3', {}, user.name),
      el('p', { class: 'muted small' }, el('bdi', {}, user.phone)),
      user.email && el('p', { class: 'muted small' }, el('bdi', {}, user.email)));
  }

  function editForm(user) {
    return el('div', { class: 'card stack' },
      el('h3', {}, 'עריכת פרטים'),
      ELI.detailsForm(user, 'שמירה', function (changes) {
        Object.assign(user, changes);
        store.save();
        edit(null);
        ELI.toast('הפרטים נשמרו');
      }, function () { edit(null); }));
  }

  function pendingCard(user) {
    if (editingId === user.id) return editForm(user);
    var approve = ELI.button('אישור', function () {
      if (store.approve(user)) {
        ELI.render();
        ELI.toast(user.name + ' יכול/ה להיכנס לאפליקציה');
      }
    }, 'btn-main');
    approve.disabled = !user.healthDate;
    var health = ELI.check('הצהרת בריאות חתומה נמצאת אצלי', {
      checked: !!user.healthDate,
      onchange: function (event) {
        user.healthDate = event.target.checked ? Date.now() : null;
        approve.disabled = !user.healthDate;
        store.save();
      }
    });
    return el('article', { class: 'card stack-small' },
      details(user), health.node,
      el('div', { class: 'btn-row' }, approve,
        ELI.button('עריכה', function () { edit(user.id); }), removeButton(user, 'דחייה')));
  }

  function memberCard(user, me) {
    if (editingId === user.id) return editForm(user);
    var isAdmin = user.role === 'admin';
    var lastAdmin = isAdmin && store.admins().length === 1;

    function changeRole() {
      ELI.confirm(isAdmin ? 'להסיר מ' + user.name + ' את הרשאת המנהל?'
        : 'להפוך את ' + user.name + ' למנהל? מנהל רואה טלפונים ומיילים ויכול לשנות הכול.',
      isAdmin ? 'כן, להסיר הרשאה' : 'כן, להפוך למנהל', function () {
        user.role = isAdmin ? 'trainee' : 'admin';
        store.save();
        ELI.render();
        ELI.toast('ההרשאה עודכנה');
      });
    }

    return el('article', { class: 'card stack-small' },
      el('div', { class: 'row' }, details(user), isAdmin && el('span', { class: 'tag tag-gold' }, 'מנהל')),
      el('p', { class: 'muted small' }, 'הצהרת בריאות: נמצאת אצל המנהל, ' + ELI.date(user.healthDate)),
      el('p', { class: 'muted small' }, user.confirm
        ? 'נוהל: נחתם ב-' + ELI.date(user.confirm.date) + ' בשם ' + user.confirm.signedName
          + (user.confirm.ageGroup === 'minor' ? ', גיל 14 עד 18' : '')
        : 'נוהל: עוד לא נחתם'),
      el('div', { class: 'btn-row' },
        ELI.button('עריכה', function () { edit(user.id); }),
        !lastAdmin && ELI.button(isAdmin ? 'הסרת הרשאת מנהל' : 'להפוך למנהל', changeRole),
        user.id !== me.id && removeButton(user, 'הסרה')));
  }

  ELI.adminMembers = function (me) {
    var pending = store.data.users.filter(function (u) { return u.status === 'pending'; });
    var approved = store.data.users.filter(function (u) { return u.status === 'approved'; });
    return el('div', { class: 'stack' },
      editingId === 'new'
        ? el('section', { class: 'card stack' },
          el('h2', {}, 'הוספת מתאמן'),
          ELI.detailsForm(null, 'הוספה', function (info) {
            store.addUser(info);
            edit(null);
            ELI.toast('נוסף לרשימת הממתינים לאישור');
          }, function () { edit(null); }))
        : ELI.button('הוספת מתאמן', function () { edit('new'); }, 'btn-wide'),
      el('h2', {}, 'ממתינים לאישור (' + pending.length + ')'),
      pending.length ? pending.map(pendingCard) : el('p', { class: 'muted' }, 'אין בקשות חדשות.'),
      el('h2', {}, 'מתאמנים מאושרים (' + approved.length + ')'),
      approved.map(function (u) { return memberCard(u, me); }));
  };

  ELI.resetAdminMembers = function () { editingId = null; };
})();
