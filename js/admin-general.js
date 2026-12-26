// מנהל: מי נמצא עכשיו, הודעה לכולם והגדרות
(function () {
  var el = ELI.el;

  ELI.adminNow = function (state) {
    var present = state.admin.present;
    return el('div', { class: 'stack' },
      el('h2', {}, 'נמצאים עכשיו (' + present.length + ')'),
      present.length ? present.map(function (visit) {
        return el('article', { class: 'card row' },
          el('h3', {}, visit.name),
          el('span', { class: 'muted' }, 'מ-' + ELI.time(visit.in)));
      }) : el('p', { class: 'muted' }, 'אין אף אחד בחדר הכושר.'));
  };

  ELI.adminMessage = function (state) {
    var message = state.message;
    var text = el('textarea', { maxlength: 300, value: message ? message.text : '' });
    return el('section', { class: 'card stack' },
      el('h2', {}, 'הודעה לכולם'),
      ELI.form('stack', message ? 'עדכון ההודעה' : 'פרסום', function () {
        var words = text.value.trim();
        if (!words) return 'צריך לכתוב את ההודעה.';
        return ELI.act('gym_admin_message', { p_text: words }, 'ההודעה מופיעה עכשיו לכולם');
      }, [
        ELI.field('תוכן ההודעה', text, 'ההודעה מופיעה בראש המסך הראשון.'),
        ELI.check('לשלוח גם הודעה קופצת לטלפון (יתווסף בשלב 3)', { disabled: true }).node
      ], message && ELI.button('הסרת ההודעה', function () {
        ELI.confirm('להסיר את ההודעה מהמסך של כולם?', 'כן, להסיר', function () {
          return ELI.act('gym_admin_message', { p_text: '' }, 'ההודעה הוסרה');
        });
      })));
  };

  ELI.adminSettings = function (state) {
    var settings = state.settings;
    var open = el('input', { type: 'time', value: settings.open });
    var close = el('input', { type: 'time', value: settings.close });
    var max = el('input', { type: 'number', min: 1, max: 50, inputmode: 'numeric', value: settings.max });
    return el('section', { class: 'card stack' },
      el('h2', {}, 'הגדרות'),
      ELI.form('stack', 'שמירה', function () {
        var amount = Number(max.value);
        if (!open.value || !close.value) return 'צריך לבחור שעת פתיחה ושעת סגירה.';
        if (open.value >= close.value) return 'שעת הסגירה צריכה להיות אחרי שעת הפתיחה.';
        if (!Number.isInteger(amount) || amount < 1 || amount > 50) return 'כמות האנשים צריכה להיות בין 1 ל-50.';
        return ELI.act('gym_admin_settings', { p_open: open.value, p_close: close.value, p_max: amount }, 'ההגדרות נשמרו');
      }, [
        ELI.field('שעת פתיחה', open),
        ELI.field('שעת סגירה', close),
        ELI.field('כמה אנשים יכולים להתאמן יחד', max)
      ]));
  };
})();
