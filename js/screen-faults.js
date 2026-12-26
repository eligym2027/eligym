// מסך תקלות: דיווח, ורשימת התקלות הפתוחות בלי שם המדווח
(function () {
  var el = ELI.el;
  var statusText = { open: 'חדשה', progress: 'בטיפול', fixed: 'תוקנה' };
  var photos = {}; // תמונות שכבר נטענו

  // התמונה נטענת בנפרד, כדי שהמסך ייפתח מהר
  function photoOf(fault) {
    var image = el('img', { class: 'photo', alt: 'תמונה של התקלה', hidden: true });
    function show(src) {
      if (!src) return;
      photos[fault.id] = src;
      image.src = src;
      image.hidden = false;
    }
    if (photos[fault.id]) show(photos[fault.id]);
    else {
      ELI.call('gym_fault_photo', { p_id: fault.id })
        .then(function (result) { show(result.photo); }, function () {});
    }
    return image;
  }

  // כרטיס תקלה. extra הוא תוכן נוסף שרק המנהל רואה.
  ELI.faultCard = function (fault, extra) {
    return el('article', { class: 'card stack-small' },
      el('div', { class: 'row' },
        el('h3', {}, fault.text),
        el('span', { class: 'tag ' + (fault.status === 'progress' ? 'tag-gold' : '') }, statusText[fault.status])),
      fault.hasPhoto && photoOf(fault),
      el('p', { class: 'muted small' }, 'דווח ב-' + ELI.date(fault.created)),
      extra);
  };

  ELI.screenFaults = function (state) {
    var text = el('textarea', { maxlength: 200 });
    var file = el('input', { type: 'file', accept: 'image/*' });

    function send() {
      var words = text.value.trim();
      if (!words) return 'צריך לכתוב בכמה מילים מה התקלה.';
      var photo = file.files[0]
        ? ELI.shrinkPhoto(file.files[0]).catch(function () {
          throw new Error('לא הצלחנו לפתוח את התמונה. אפשר לבחור תמונה אחרת או לשלוח בלי תמונה.');
        })
        : Promise.resolve(null);
      return photo.then(function (data) {
        return ELI.act('gym_add_fault', { p_text: words, p_photo: data }, 'הדיווח נשלח למנהל. תודה!');
      });
    }

    return el('main', { class: 'stack' },
      el('h1', {}, 'תקלות'),
      el('section', { class: 'card stack' },
        el('h2', {}, 'דיווח על תקלה'),
        ELI.form('stack', 'שליחת הדיווח', send, [
          ELI.field('מה קרה?', text),
          ELI.field('תמונה (לא חובה)', file, 'כל המתאמנים רואים את התמונה. עדיף לצלם בלי אנשים.')
        ])),
      el('h2', {}, 'תקלות פתוחות'),
      state.faults.length ? state.faults.map(function (f) { return ELI.faultCard(f); })
        : el('p', { class: 'muted' }, 'אין תקלות פתוחות.'));
  };
})();
