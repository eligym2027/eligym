// האישורים בכניסה הראשונה: הצהרת בריאות וחתימה על הנוהל
ELI.screenConfirm = function (me) {
  var el = ELI.el;
  var nohal = ELI.nohal;
  var ageGroup = null;

  var health = ELI.check('', {});
  var healthText = health.node.querySelector('span');
  health.node.style.display = 'none';
  var agree = ELI.check(nohal.agree, {});
  var name = el('input', { type: 'text', autocomplete: 'off', maxlength: 60 });

  function ageOption(value, text) {
    return el('label', { class: 'check' },
      el('input', {
        type: 'radio', name: 'age',
        onchange: function () {
          ageGroup = value;
          healthText.textContent = value === 'adult' ? nohal.healthAdult : nohal.healthMinor;
          health.input.checked = false;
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

  function sign() {
    var signedName = name.value.trim().replace(/\s+/g, ' ');
    if (!ageGroup) return 'צריך לבחור גיל.';
    if (!health.input.checked) return 'צריך לאשר את החתימה על הצהרת הבריאות.';
    if (!agree.input.checked) return 'צריך לאשר את נוהל השימוש.';
    if (signedName.split(' ').length < 2) return 'צריך לכתוב שם פרטי ושם משפחה.';
    return ELI.act('gym_confirm', {
      p_age: ageGroup, p_name: signedName, p_health: true, p_rules: true, p_version: nohal.version
    }, 'החתימה נשמרה. ברוכים הבאים!').then(function () { window.scrollTo(0, 0); });
  }

  return el('main', { class: 'stack' },
    ELI.brand(),
    el('p', {}, 'שלום ' + me.name + '. לפני השימוש הראשון צריך לאשר ולחתום. זה מופיע פעם אחת בלבד.'),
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
      ELI.form('stack', 'חתימה וכניסה', sign, [
        agree.node,
        ELI.field('שם מלא', name, 'כתיבת השם המלא היא החתימה שלך.')
      ])),
    ELI.button('חזרה למסך הכניסה', ELI.signOut, 'btn-wide'));
};
