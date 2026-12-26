// מנהל: טיפול בתקלות
ELI.adminFaults = function (state) {
  var el = ELI.el;
  var open = state.admin.faults.filter(function (f) { return f.status !== 'fixed'; });
  var fixed = state.admin.faults.filter(function (f) { return f.status === 'fixed'; });

  function setStatus(fault, status, text) {
    return ELI.button(text, function () {
      return ELI.act('gym_admin_fault', { p_id: fault.id, p_status: status }, 'מצב התקלה עודכן');
    }, status === 'fixed' ? 'btn-main' : '');
  }

  function card(fault) {
    return ELI.faultCard(fault, [
      el('p', { class: 'muted small' }, 'דיווח: ' + fault.reporter),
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
    fixed.length > 0 && el('p', { class: 'muted small' }, 'נמחקות לבד אחרי 30 יום.'),
    fixed.map(card));
};
