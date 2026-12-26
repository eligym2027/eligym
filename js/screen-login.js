// מסך הכניסה, בקשת הצטרפות ומסך ההמתנה לאישור
(function () {
  var el = ELI.el;
  var store = ELI.store;

  function describe(user) {
    if (user.status === 'pending') return 'ממתין לאישור מנהל';
    if (!user.confirm) return 'כניסה ראשונה, עוד לא חתם על הנוהל';
    return user.role === 'admin' ? 'מנהל' : 'מתאמן מאושר';
  }

  ELI.screenLogin = function () {
    return el('main', { class: 'stack' },
      ELI.brand(),
      el('section', { class: 'card stack-small' },
        el('h2', {}, 'כניסה'),
        el('p', { class: 'muted small' }, 'בהדגמה בוחרים משתמש בדוי. הכניסה האמיתית תיבנה בשלב הבא.'),
        store.data.users.map(function (user) {
          return el('button', {
            type: 'button', class: 'btn btn-wide demo-user',
            onclick: function () { ELI.signIn(user); }
          }, user.name, el('span', {}, describe(user)));
        })),
      el('section', { class: 'card stack-small' },
        el('h2', {}, 'עוד לא רשומים?'),
        el('p', { class: 'muted' }, 'ההצטרפות לתושבי אליפז בלבד, באישור מנהל.'),
        ELI.button('בקשת הצטרפות', function () { ELI.go('join'); }, 'btn-main btn-wide')),
      el('button', {
        type: 'button', class: 'link-btn',
        onclick: function () {
          ELI.confirm('להחזיר את כל נתוני הדוגמה למצב ההתחלתי?', 'כן, להתחיל מחדש', function () {
            store.reset();
            ELI.go('home');
            ELI.toast('נתוני הדוגמה חזרו להתחלה');
          });
        }
      }, 'איפוס נתוני הדוגמה'));
  };

  // טופס שם, טלפון ומייל. משמש גם את מסך המנהל.
  ELI.detailsForm = function (user, submitText, onSave, onCancel) {
    var name = el('input', { type: 'text', autocomplete: 'off', maxlength: 60, value: user ? user.name : '' });
    var phone = el('input', { type: 'tel', autocomplete: 'off', maxlength: 15, value: user ? user.phone : '' });
    var email = el('input', { type: 'email', autocomplete: 'off', maxlength: 100, value: user ? user.email : '' });
    var error = ELI.errorLine();
    return el('form', {
      class: 'stack', novalidate: '',
      onsubmit: function (event) {
        event.preventDefault();
        var details = {
          name: name.value.trim(),
          phone: phone.value.replace(/[\s-]/g, ''),
          email: email.value.trim()
        };
        error.textContent = store.checkDetails(details, user && user.id);
        if (!error.textContent) onSave(details);
      }
    },
      ELI.field('שם מלא', name),
      ELI.field('טלפון', phone),
      ELI.field('מייל (לא חובה)', email),
      error,
      el('div', { class: 'btn-row' },
        el('button', { type: 'submit', class: 'btn btn-main' }, submitText),
        ELI.button('ביטול', onCancel)));
  };

  ELI.screenJoin = function () {
    return el('main', { class: 'stack' },
      ELI.brand(),
      el('section', { class: 'card stack' },
        el('h2', {}, 'בקשת הצטרפות'),
        ELI.detailsForm(null, 'שליחת הבקשה', function (details) {
          ELI.signIn(store.addUser(details));
        }, function () { ELI.go('home'); })));
  };

  ELI.screenPending = function () {
    return el('main', { class: 'stack' },
      ELI.brand(),
      el('section', { class: 'card stack-small' },
        el('h2', {}, 'הבקשה התקבלה'),
        el('p', {}, 'יש לחתום על הצהרת בריאות אצל אחראי חדר הכושר.'),
        el('p', { class: 'muted' }, 'למי שמתחת לגיל 18, הורה חותם. אחרי החתימה המנהל יאשר את הכניסה.')),
      ELI.button('חזרה למסך הכניסה', ELI.signOut, 'btn-wide'));
  };
})();
