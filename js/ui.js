// כלי עזר לבניית המסכים. כל הקוד יושב תחת השם ELI.
window.ELI = {};

(function () {
  // יוצר רכיב במסך. טקסט נכנס תמיד כטקסט רגיל, כדי שאי אפשר יהיה להחדיר קוד דרך טופס.
  ELI.el = function (tag, props) {
    var node = document.createElement(tag);
    Object.keys(props || {}).forEach(function (key) {
      var value = props[key];
      if (value === undefined || value === null) return;
      if (key.indexOf('on') === 0) node.addEventListener(key.slice(2), value);
      else if (['value', 'checked', 'disabled', 'required', 'hidden'].indexOf(key) >= 0) node[key] = value;
      else node.setAttribute(key, value);
    });
    Array.prototype.slice.call(arguments, 2).forEach(function add(child) {
      if (Array.isArray(child)) child.forEach(add);
      else if (child !== null && child !== undefined && child !== false) node.append(child);
    });
    return node;
  };

  var el = ELI.el;
  var nextId = 1;

  function showError(error) { ELI.toast(error.message); }

  // אם הפעולה פונה למסד הנתונים, הכפתור ננעל עד שהיא מסתיימת
  ELI.button = function (text, onclick, className) {
    var node = el('button', {
      type: 'button', class: 'btn ' + (className || ''),
      onclick: function () {
        var work = onclick();
        if (!work || !work.then) return;
        node.disabled = true;
        work.catch(showError).then(function () { node.disabled = false; });
      }
    }, text);
    return node;
  };

  // טופס. save מחזירה טקסט שגיאה, או פעולה מול מסד הנתונים.
  ELI.form = function (className, submitText, save, fields, extraButtons) {
    var error = el('p', { class: 'error', role: 'alert' });
    var submit = el('button', { type: 'submit', class: 'btn btn-main' }, submitText);
    return el('form', {
      class: className, novalidate: '',
      onsubmit: function (event) {
        event.preventDefault();
        if (submit.disabled) return;
        var result = save();
        error.textContent = typeof result === 'string' ? result : '';
        if (!result || !result.then) return;
        submit.disabled = true;
        result.catch(function (problem) { error.textContent = problem.message; })
          .then(function () { submit.disabled = false; });
      }
    }, fields, error, el('div', { class: 'btn-row' }, submit, extraButtons));
  };

  ELI.field = function (label, input, hint) {
    input.id = 'field-' + nextId++;
    var hintNode = null;
    if (hint) {
      hintNode = el('span', { class: 'muted small', id: input.id + '-hint' }, hint);
      input.setAttribute('aria-describedby', hintNode.id);
    }
    return el('div', { class: 'field' }, el('label', { for: input.id }, label), input, hintNode);
  };

  // שדה לקוד אישי: מקלדת ספרות, והקוד מוסתר
  ELI.codeInput = function (autocomplete) {
    return el('input', { type: 'password', inputmode: 'numeric', autocomplete: autocomplete, maxlength: 12 });
  };

  ELI.check = function (text, props) {
    var input = el('input', Object.assign({ type: 'checkbox' }, props));
    return { input: input, node: el('label', { class: 'check' }, input, el('span', {}, text)) };
  };

  ELI.brand = function () {
    return el('header', { class: 'brand' },
      el('img', { class: 'logo', src: 'img/logo.jpg', alt: '' }),
      el('h1', {}, 'ELIGYM'),
      el('p', {}, 'חדר הכושר של אליפז'));
  };

  var toastTimer;
  ELI.toast = function (text) {
    var node = document.getElementById('toast');
    node.textContent = text;
    node.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { node.classList.remove('show'); }, 4000);
  };

  function openDialog(label, content) {
    var dialog = el('dialog', { class: 'stack', 'aria-label': label }, content);
    // סגירה במקש Escape או בכפתור "חזרה" של הטלפון
    dialog.addEventListener('close', function () { dialog.remove(); });
    document.body.append(dialog);
    dialog.showModal();
    return dialog;
  }

  // חלון "האם אתה בטוח"
  ELI.confirm = function (text, yesText, onYes) {
    function close() { dialog.close(); dialog.remove(); }
    var dialog = openDialog(text, [
      el('p', {}, text),
      el('div', { class: 'btn-row' },
        ELI.button(yesText, function () {
          close();
          var work = onYes();
          if (work && work.then) work.catch(showError);
        }, 'btn-main'),
        ELI.button('ביטול', close))
    ]);
  };

  // מציג למנהל קוד זמני שצריך למסור למתאמן
  ELI.showTempCode = function (name, code) {
    var dialog = openDialog('קוד זמני', [
      el('h2', {}, 'קוד זמני עבור ' + name),
      el('p', { class: 'temp-code' }, el('bdi', { dir: 'ltr' }, code)),
      el('p', {}, 'מסרו את הקוד למתאמן. הוא ייכנס עם הטלפון והקוד הזה, ויבחר קוד חדש משלו.'),
      el('p', { class: 'muted small' }, 'הקוד בתוקף ל-7 ימים, ולא יוצג שוב.'),
      ELI.button('רשמתי, אפשר לסגור', function () { dialog.close(); dialog.remove(); }, 'btn-main')
    ]);
  };

  ELI.time = function (ms) {
    return new Date(ms).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
  };
  ELI.date = function (ms) {
    return new Date(ms).toLocaleDateString('he-IL');
  };
})();
