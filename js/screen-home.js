// המסך הראשון: הודעה, כמה מתאמנים עכשיו, שעות וכפתור כניסה/יציאה
ELI.screenHome = function (state) {
  var el = ELI.el;
  var settings = state.settings;
  var message = state.message;
  var count = state.count;
  var visit = state.myVisit;

  var meter = el('div', { class: 'meter', 'aria-hidden': 'true' });
  for (var i = 0; i < settings.max; i++) meter.append(el('span', { class: i < count ? 'on' : '' }));

  return el('main', { class: 'stack' },
    ELI.brand(),
    message && el('section', { class: 'card notice' },
      el('h2', {}, 'הודעה מהמנהל'),
      el('p', {}, message.text),
      el('p', { class: 'muted small' }, 'עודכן ב-' + ELI.date(message.updated))),
    el('section', { class: 'card stack-small' },
      el('h2', {}, 'מתאמנים עכשיו'),
      el('p', { class: 'count' }, String(count), el('small', {}, ' מתוך ' + settings.max)),
      meter,
      count >= settings.max && el('p', { class: 'tag tag-gold' }, 'חדר הכושר מלא כרגע')),
    el('section', { class: 'stack-small' },
      ELI.button(visit ? 'יצאתי' : 'נכנסתי', function () {
        return visit
          ? ELI.act('gym_leave', {}, 'היציאה נרשמה')
          : ELI.act('gym_enter', {}, 'הכניסה נרשמה. אימון נעים!');
      }, 'btn-main btn-wide visit-btn'),
      el('p', { class: 'muted small' }, visit
        ? 'נכנסת בשעה ' + ELI.time(visit) + '. בלי סימון יציאה, היציאה תירשם לבד אחרי שעתיים.'
        : 'לוחצים כשמגיעים לחדר הכושר.')),
    el('section', { class: 'card row' },
      el('div', {},
        el('h2', {}, 'שעות הפתיחה'),
        el('p', {}, 'כל יום, ' + settings.open + ' עד ' + settings.close)),
      el('span', { class: 'tag' }, ELI.isOpenNow(settings) ? 'פתוח עכשיו' : 'סגור עכשיו')));
};
