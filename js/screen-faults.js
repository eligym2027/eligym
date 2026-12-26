// מסך תקלות: דיווח, ורשימת התקלות הפתוחות בלי שם המדווח
(function () {
  var el = ELI.el;
  var store = ELI.store;

  ELI.faultStatus = { open: 'חדשה', progress: 'בטיפול', fixed: 'תוקנה' };

  // כרטיס תקלה. extra הוא תוכן נוסף שרק המנהל רואה.
  ELI.faultCard = function (fault, extra) {
    return el('article', { class: 'card stack-small' },
      el('div', { class: 'row' },
        el('h3', {}, fault.text),
        el('span', { class: 'tag ' + (fault.status === 'progress' ? 'tag-gold' : '') }, ELI.faultStatus[fault.status])),
      fault.photo && el('img', { class: 'photo', src: fault.photo, alt: 'תמונה של התקלה' }),
      el('p', { class: 'muted small' }, 'דווח ב-' + ELI.date(fault.created)),
      extra);
  };

  ELI.screenFaults = function (user) {
    var text = el('textarea', { maxlength: 200 });
    var file = el('input', { type: 'file', accept: 'image/*' });
    var error = ELI.errorLine();
    var send = el('button', { type: 'submit', class: 'btn btn-main btn-wide' }, 'שליחת הדיווח');
    var faults = store.openFaults();

    function submit(event) {
      event.preventDefault();
      var words = text.value.trim();
      error.textContent = words ? '' : 'צריך לכתוב בכמה מילים מה התקלה.';
      if (!words) return;
      send.disabled = true;
      (file.files[0] ? ELI.shrinkPhoto(file.files[0]) : Promise.resolve(null)).then(function (photo) {
        if (store.addFault(user, words, photo)) {
          ELI.render();
          ELI.toast('הדיווח נשלח למנהל. תודה!');
        } else {
          error.textContent = 'אין מקום לשמור את התמונה. אפשר לשלוח בלי תמונה.';
          send.disabled = false;
        }
      }, function () {
        error.textContent = 'לא הצלחנו לפתוח את התמונה. אפשר לבחור תמונה אחרת או לשלוח בלי תמונה.';
        send.disabled = false;
      });
    }

    return el('main', { class: 'stack' },
      el('h1', {}, 'תקלות'),
      el('form', { class: 'card stack', novalidate: '', onsubmit: submit },
        el('h2', {}, 'דיווח על תקלה'),
        ELI.field('מה קרה?', text),
        ELI.field('תמונה (לא חובה)', file),
        error, send),
      el('h2', {}, 'תקלות פתוחות'),
      faults.length ? faults.map(function (f) { return ELI.faultCard(f); })
        : el('p', { class: 'muted' }, 'אין תקלות פתוחות.'));
  };
})();
