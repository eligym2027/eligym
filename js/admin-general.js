// מנהל: מי נמצא עכשיו, הודעה לכולם והגדרות
(function () {
  var el = ELI.el;
  var store = ELI.store;

  ELI.adminNow = function () {
    var present = store.present();
    return el('div', { class: 'stack' },
      el('h2', {}, 'נמצאים עכשיו (' + present.length + ')'),
      present.length ? present.map(function (visit) {
        return el('article', { class: 'card row' },
          el('h3', {}, store.userName(visit.userId)),
          el('span', { class: 'muted' }, 'מ-' + ELI.time(visit.in)));
      }) : el('p', { class: 'muted' }, 'אין אף אחד בחדר הכושר.'));
  };

  ELI.adminMessage = function () {
    var message = store.data.message;
    var text = el('textarea', { maxlength: 300, value: message ? message.text : '' });
    var error = ELI.errorLine();
    return el('form', {
      class: 'card stack', novalidate: '',
      onsubmit: function (event) {
        event.preventDefault();
        var words = text.value.trim();
        error.textContent = words ? '' : 'צריך לכתוב את ההודעה.';
        if (!words) return;
        store.data.message = { text: words, updated: Date.now() };
        store.save();
        ELI.render();
        ELI.toast('ההודעה מופיעה עכשיו לכולם');
      }
    },
      el('h2', {}, 'הודעה לכולם'),
      ELI.field('תוכן ההודעה', text, 'ההודעה מופיעה בראש המסך הראשון.'),
      ELI.check('לשלוח גם הודעה קופצת לטלפון (יתווסף בשלב 3)', { disabled: true }).node,
      error,
      el('div', { class: 'btn-row' },
        el('button', { type: 'submit', class: 'btn btn-main' }, message ? 'עדכון ההודעה' : 'פרסום'),
        message && ELI.button('הסרת ההודעה', function () {
          ELI.confirm('להסיר את ההודעה מהמסך של כולם?', 'כן, להסיר', function () {
            store.data.message = null;
            store.save();
            ELI.render();
            ELI.toast('ההודעה הוסרה');
          });
        })));
  };

  ELI.adminSettings = function () {
    var settings = store.data.settings;
    var open = el('input', { type: 'time', value: settings.open });
    var close = el('input', { type: 'time', value: settings.close });
    var max = el('input', { type: 'number', min: 1, max: 50, inputmode: 'numeric', value: settings.max });
    var error = ELI.errorLine();
    return el('form', {
      class: 'card stack', novalidate: '',
      onsubmit: function (event) {
        event.preventDefault();
        var amount = Number(max.value);
        if (!open.value || !close.value) error.textContent = 'צריך לבחור שעת פתיחה ושעת סגירה.';
        else if (open.value >= close.value) error.textContent = 'שעת הסגירה צריכה להיות אחרי שעת הפתיחה.';
        else if (!Number.isInteger(amount) || amount < 1 || amount > 50) error.textContent = 'כמות האנשים צריכה להיות בין 1 ל-50.';
        else {
          store.data.settings = { open: open.value, close: close.value, max: amount };
          store.save();
          ELI.render();
          ELI.toast('ההגדרות נשמרו');
        }
      }
    },
      el('h2', {}, 'הגדרות'),
      ELI.field('שעת פתיחה', open),
      ELI.field('שעת סגירה', close),
      ELI.field('כמה אנשים יכולים להתאמן יחד', max),
      error,
      el('button', { type: 'submit', class: 'btn btn-main' }, 'שמירה'));
  };
})();
