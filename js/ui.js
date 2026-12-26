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

  ELI.button = function (text, onclick, className) {
    return el('button', { type: 'button', class: 'btn ' + (className || ''), onclick: onclick }, text);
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

  ELI.check = function (text, props) {
    var input = el('input', Object.assign({ type: 'checkbox' }, props));
    return { input: input, node: el('label', { class: 'check' }, input, el('span', {}, text)) };
  };

  ELI.errorLine = function () {
    return el('p', { class: 'error', role: 'alert' });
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
    toastTimer = setTimeout(function () { node.classList.remove('show'); }, 3500);
  };

  // חלון "האם אתה בטוח"
  ELI.confirm = function (text, yesText, onYes) {
    var dialog = el('dialog', { class: 'stack', 'aria-label': text });
    dialog.append(
      el('p', {}, text),
      el('div', { class: 'btn-row' },
        ELI.button(yesText, function () { dialog.close(); dialog.remove(); onYes(); }, 'btn-main'),
        ELI.button('ביטול', function () { dialog.close(); dialog.remove(); })));
    // סגירה במקש Escape או בכפתור "חזרה" של הטלפון
    dialog.addEventListener('close', function () { dialog.remove(); });
    document.body.append(dialog);
    dialog.showModal();
  };

  ELI.time = function (ms) {
    return new Date(ms).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
  };
  ELI.date = function (ms) {
    return new Date(ms).toLocaleDateString('he-IL');
  };
})();
