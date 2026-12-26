// הקשר עם מסד הנתונים. הכללים וההרשאות עצמם נמצאים ב-supabase/setup.sql.
(function () {
  var TOKEN_KEY = 'eligym-token';
  var memoryToken = null; // גיבוי לדפדפן שלא מאפשר שמירה

  // מה שהמשתמש רשאי לראות, כפי שהגיע ממסד הנתונים
  ELI.state = null;

  ELI.token = function () {
    try { return localStorage.getItem(TOKEN_KEY) || memoryToken; } catch (e) { return memoryToken; }
  };
  ELI.setToken = function (token) {
    memoryToken = token;
    ELI.state = null;
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch (e) { /* נשאר רק בזיכרון */ }
  };

  function request(name, params) {
    return fetch(ELI.config.url + '/rest/v1/rpc/' + name, {
      method: 'POST',
      headers: { apikey: ELI.config.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    }).catch(function () {
      throw new Error('אין חיבור. בדקו את האינטרנט ונסו שוב.');
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (body) {
        if (response.ok) {
          if (body && body.error) throw new Error(body.error);
          return body;
        }
        var error = new Error('משהו השתבש. נסו שוב בעוד רגע.');
        if (body.code === 'P0001' || body.code === '28000') error.message = body.message;
        if (body.code === 'PGRST202') error.message = 'מסד הנתונים עוד לא מוכן.';
        error.expired = body.code === '28000';
        throw error;
      });
    });
  }

  // פעולה בלי משתמש מחובר: כניסה והצטרפות
  ELI.signInWith = function (name, params) {
    return request(name, params).then(function (result) {
      ELI.setToken(result.token);
      ELI.adminTab = 'members';
      ELI.go('home');
      return ELI.refresh();
    });
  };

  // פעולה של משתמש מחובר
  ELI.call = function (name, params) {
    var token = ELI.token();
    return request(name, Object.assign({ p_token: token }, params)).catch(function (error) {
      if (error.expired && ELI.token() === token) {
        ELI.setToken(null);
        ELI.go('home');
      }
      throw error;
    });
  };

  ELI.refresh = function () {
    var token = ELI.token();
    return ELI.call('gym_state').then(function (state) {
      if (ELI.token() !== token) return; // בינתיים יצאו מהחשבון
      ELI.state = state;
      ELI.render();
    });
  };

  // מבצע פעולה, מרענן את המסך ומציג הודעה קצרה
  ELI.act = function (name, params, message) {
    return ELI.call(name, params).then(function (result) {
      return ELI.refresh().catch(function () {}).then(function () {
        if (message) ELI.toast(message);
        return result;
      });
    });
  };

  ELI.signOut = function () {
    var done = ELI.call('gym_logout').catch(function () {});
    ELI.setToken(null);
    ELI.go('home');
    return done;
  };

  ELI.isOpenNow = function (settings) {
    var now = new Date();
    var text = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    return text >= settings.open && text < settings.close;
  };
})();
