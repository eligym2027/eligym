// נתוני דוגמה בדויים בלבד. אין כאן אנשים או טלפונים אמיתיים.
ELI.demoData = function () {
  var now = Date.now();
  var minute = 60 * 1000;
  var day = 24 * 60 * minute;

  function signed(name) {
    return { ageGroup: 'adult', signedName: name, date: now - 10 * day, version: ELI.nohal.version };
  }
  function person(id, name, phone, email, approved) {
    return {
      id: id, name: name, phone: phone, email: email, role: 'trainee',
      status: approved ? 'approved' : 'pending',
      healthDate: approved ? now - 12 * day : null,
      confirm: approved ? signed(name) : null
    };
  }

  var manager = person('u1', 'מנהל לדוגמה', '0500000001', '', true);
  manager.role = 'admin';
  var firstTime = person('u5', 'נועה דוגמה', '0500000005', '', true);
  firstTime.confirm = null;

  return {
    sessionUserId: null,
    users: [
      manager,
      person('u2', 'דנה דוגמה', '0500000002', 'dana@example.com', true),
      person('u3', 'יואב דוגמה', '0500000003', '', true),
      person('u4', 'רותם דוגמה', '0500000004', 'rotem@example.com', true),
      firstTime,
      person('u6', 'עומר דוגמה', '0500000006', '', false)
    ],
    visits: [
      { id: 'v1', userId: 'u3', in: now - 20 * minute, out: null },
      { id: 'v2', userId: 'u4', in: now - 45 * minute, out: null }
    ],
    faults: [
      { id: 'f1', userId: 'u2', text: 'ההליכון ליד החלון נעצר באמצע אימון', photo: null, status: 'open', created: now - day },
      { id: 'f2', userId: 'u3', text: 'הכבל במכשיר הפולי קרוע', photo: null, status: 'progress', created: now - 3 * day }
    ],
    message: { text: 'חדר הכושר ייסגר מחר בין 10:00 ל-12:00 לניקיון.', updated: now - 60 * minute },
    settings: { open: '05:00', close: '23:00', max: 10 }
  };
};
