// מנהל: מתאמנים, אישור בקשות והצהרת בריאות
(function () {
  var el = ELI.el;
  var editingId = null; // מזהה מתאמן בעריכה, או 'new' להוספה

  function edit(id) { editingId = id; ELI.render(); }

  function removeButton(user, text) {
    return ELI.button(text, function () {
      ELI.confirm('להסיר את ' + user.name + '? הפרטים יימחקו ואי אפשר לבטל.', 'כן, להסיר', function () {
        return ELI.act('gym_admin_remove', { p_id: user.id }, 'הוסר מהרשימה');
      });
    });
  }

  function resetButton(user) {
    return ELI.button('איפוס קוד', function () {
      ELI.confirm('לאפס את הקוד של ' + user.name + '? הקוד הישן יפסיק לעבוד, ותקבל קוד זמני למסור.', 'כן, לאפס', function () {
        return ELI.call('gym_admin_reset_code', { p_id: user.id }).then(function (result) {
          ELI.showTempCode(user.name, result.code);
        });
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
        return ELI.call('gym_admin_edit', Object.assign({ p_id: user.id }, changes)).then(function () {
          editingId = null;
          ELI.toast('הפרטים נשמרו');
          return ELI.refresh();
        });
      }, function () { edit(null); }));
  }

  function pendingCard(user) {
    if (editingId === user.id) return editForm(user);
    var approve = ELI.button('אישור', function () {
      return ELI.act('gym_admin_approve', { p_id: user.id }, user.name + ' יכול/ה להיכנס לאפליקציה');
    }, 'btn-main');
    approve.disabled = !user.healthDate;
    var health = ELI.check('הצהרת בריאות חתומה נמצאת אצלי', {
      checked: !!user.healthDate,
      onchange: function () {
        var has = health.input.checked;
        health.input.disabled = true;
        ELI.act('gym_admin_health', { p_id: user.id, p_has: has }).catch(function (error) {
          health.input.checked = !has;
          health.input.disabled = false;
          ELI.toast(error.message);
        });
      }
    });
    return el('article', { class: 'card stack-small' },
      details(user), health.node,
      el('div', { class: 'btn-row' }, approve,
        ELI.button('עריכה', function () { edit(user.id); }),
        resetButton(user), removeButton(user, 'דחייה')));
  }

  function memberCard(user, me, adminCount) {
    if (editingId === user.id) return editForm(user);
    var isAdmin = user.role === 'admin';
    var lastAdmin = isAdmin && adminCount === 1;
    var isMe = user.id === me.id;

    function changeRole() {
      ELI.confirm(isAdmin ? 'להסיר מ' + user.name + ' את הרשאת המנהל?'
        : 'להפוך את ' + user.name + ' למנהל? מנהל רואה טלפונים ומיילים ויכול לשנות הכול.',
      isAdmin ? 'כן, להסיר הרשאה' : 'כן, להפוך למנהל', function () {
        return ELI.act('gym_admin_role', { p_id: user.id, p_admin: !isAdmin }, 'ההרשאה עודכנה');
      });
    }

    return el('article', { class: 'card stack-small' },
      el('div', { class: 'row' }, details(user), isAdmin && el('span', { class: 'tag tag-gold' }, 'מנהל')),
      el('p', { class: 'muted small' }, 'הצהרת בריאות: נמצאת אצל המנהל, ' + ELI.date(user.healthDate)),
      el('p', { class: 'muted small' }, user.signedAt
        ? 'נוהל: נחתם ב-' + ELI.date(user.signedAt) + ' בשם ' + user.signedName
          + (user.ageGroup === 'minor' ? ', גיל 14 עד 18' : '')
        : 'נוהל: עוד לא נחתם'),
      el('div', { class: 'btn-row' },
        ELI.button('עריכה', function () { edit(user.id); }),
        !lastAdmin && ELI.button(isAdmin ? 'הסרת הרשאת מנהל' : 'להפוך למנהל', changeRole),
        !isMe && resetButton(user),
        !isMe && removeButton(user, 'הסרה')));
  }

  ELI.adminMembers = function (state) {
    var users = state.admin.users;
    var pending = users.filter(function (u) { return u.status === 'pending'; });
    var approved = users.filter(function (u) { return u.status === 'approved'; });
    var adminCount = users.filter(function (u) { return u.role === 'admin'; }).length;

    return el('div', { class: 'stack' },
      editingId === 'new'
        ? el('section', { class: 'card stack' },
          el('h2', {}, 'הוספת מתאמן'),
          ELI.detailsForm(undefined, 'הוספה', function (info) {
            return ELI.call('gym_admin_add', info).then(function (result) {
              editingId = null;
              ELI.showTempCode(info.p_name, result.code);
              return ELI.refresh();
            });
          }, function () { edit(null); }))
        : ELI.button('הוספת מתאמן', function () { edit('new'); }, 'btn-wide'),
      el('h2', {}, 'ממתינים לאישור (' + pending.length + ')'),
      pending.length ? pending.map(pendingCard) : el('p', { class: 'muted' }, 'אין בקשות חדשות.'),
      el('h2', {}, 'מתאמנים מאושרים (' + approved.length + ')'),
      approved.map(function (u) { return memberCard(u, state.me, adminCount); }));
  };

  ELI.resetAdminMembers = function () { editingId = null; };
})();
