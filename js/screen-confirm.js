// האישורים בכניסה הראשונה: הצהרת בריאות וחתימה על הנוהל
ELI.screenConfirm = function (user) {
  var el = ELI.el;
  var nohal = ELI.nohal;
  var ageGroup = null;

  var health = ELI.check('', {});
  var healthText = health.node.querySelector('span');
  health.node.hidden = true;
  health.node.style.display = 'none';
  var agree = ELI.check(nohal.agree, {});
  var name = el('input', { type: 'text', autocomplete: 'off', maxlength: 60 });
  var error = ELI.errorLine();

  function ageOption(value, text) {
    return el('label', { class: 'check' },
      el('input', {
        type: 'radio', name: 'age',
        onchange: function () {
          ageGroup = value;
          healthText.textContent = value === 'adult' ? nohal.healthAdult : nohal.healthMinor;
          health.input.checked = false;
          health.node.hidden = false;
          health.node.style.display = '';
        }
      }),
      el('span', {}, text));
  }

  // המספור ממשיך בין הפרקים, כמו בנוהל הכתוב
  var number = 1;
  var rules = nohal.sections.map(function (section) {
    var list = el('ol', { start: number }, section.items.map(function (text) { return el('li', {}, text); }));
    number += section.items.length;
    return [el('h3', {}, section.title), list];
  });

  function submit(event) {
    event.preventDefault();
    var signedName = name.value.trim().replace(/\s+/g, ' ');
    if (!ageGroup) error.textContent = 'צריך לבחור גיל.';
    else if (!health.input.checked) error.textContent = 'צריך לאשר את החתימה על הצהרת הבריאות.';
    else if (!agree.input.checked) error.textContent = 'צריך לאשר את נוהל השימוש.';
    else if (signedName.split(' ').length < 2) error.textContent = 'צריך לכתוב שם פרטי ושם משפחה.';
    else {
      user.confirm = { ageGroup: ageGroup, signedName: signedName, date: Date.now(), version: nohal.version };
      ELI.store.save();
      ELI.go('home');
      ELI.toast('החתימה נשמרה. ברוכים הבאים!');
    }
  }

  return el('main', { class: 'stack' },
    ELI.brand(),
    el('p', {}, 'שלום ' + user.name + '. לפני השימוש הראשון צריך לאשר ולחתום. זה מופיע פעם אחת בלבד.'),
    el('form', { class: 'stack', novalidate: '', onsubmit: submit },
      el('section', { class: 'card stack-small', role: 'radiogroup', 'aria-label': 'גיל' },
        el('h2', {}, 'גיל והצהרת בריאות'),
        ageOption('adult', 'אני מעל גיל 18'),
        ageOption('minor', 'אני בגיל 14 עד 18'),
        health.node),
      el('section', { class: 'card nohal' },
        el('h2', {}, nohal.title),
        rules,
        el('h3', {}, 'המלצה'),
        el('p', {}, nohal.recommendation)),
      el('section', { class: 'card stack' },
        el('h2', {}, 'חתימה'),
        agree.node,
        ELI.field('שם מלא', name, 'כתיבת השם המלא היא החתימה שלך.'),
        error,
        el('button', { type: 'submit', class: 'btn btn-main btn-wide' }, 'חתימה וכניסה'))),
    ELI.button('חזרה למסך הכניסה', ELI.signOut, 'btn-wide'));
};
