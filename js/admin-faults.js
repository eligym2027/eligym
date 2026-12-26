// מנהל: טיפול בתקלות
ELI.adminFaults = function () {
  var el = ELI.el;
  var store = ELI.store;
  var open = store.openFaults();
  var fixed = store.data.faults.filter(function (f) { return f.status === 'fixed'; });

  function setStatus(fault, status, text) {
    return ELI.button(text, function () {
      fault.status = status;
      store.save();
      ELI.render();
      ELI.toast('מצב התקלה עודכן');
    }, status === 'fixed' ? 'btn-main' : '');
  }

  function card(fault) {
    return ELI.faultCard(fault, [
      el('p', { class: 'muted small' }, 'דיווח: ' + store.userName(fault.userId)),
      el('div', { class: 'btn-row' },
        fault.status === 'open' && setStatus(fault, 'progress', 'בטיפול'),
        fault.status !== 'fixed' && setStatus(fault, 'fixed', 'תוקן'),
        fault.status === 'fixed' && setStatus(fault, 'open', 'פתיחה מחדש'))
    ]);
  }

  return el('div', { class: 'stack' },
    el('h2', {}, 'תקלות פתוחות (' + open.length + ')'),
    open.length ? open.map(card) : el('p', { class: 'muted' }, 'אין תקלות פתוחות.'),
    fixed.length > 0 && el('h2', {}, 'תקלות שתוקנו (' + fixed.length + ')'),
    fixed.map(card));
};
