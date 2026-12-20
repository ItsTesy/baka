(function () {
  'use strict';
  var BK = window.BK = window.BK || {};
  var iosBridge = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.baka;
  BK.ios = !!iosBridge;
  if (BK.ios) document.documentElement.classList.add('ios');

  var events = {};
  BK.events = {
    on: function (name, fn) {
      (events[name] = events[name] || []).push(fn);
      return fn;
    },
    off: function (name, fn) {
      var list = events[name];
      if (!list) return;
      var i = list.indexOf(fn);
      if (i >= 0) list.splice(i, 1);
    },
    emit: function (name, data) {
      (events[name] || []).slice().forEach(function (fn) {
        try { fn(data); } catch (e) { console.error(e); }
      });
    }
  };

  var ASYNC = ['call', 'publicGet', 'login', 'download', 'pickAndUpload', 'pickImage', 'syncNow', 'transferFile',
    'pickStyle', 'vault', 'appLock', 'excuseWriter', 'timetableImage', 'calendar'];
  var SYNC = ['peek', 'profiles', 'activeProfile', 'switchProfile', 'removeProfile', 'settings',
    'setSetting', 'setThemeColors', 'insets', 'launchRoute', 'openExternal', 'openWeb', 'openUri',
    'share', 'shareUri', 'appInfo', 'notificationsAllowed', 'requestNotificationPermission',
    'batteryOptimized', 'openBatterySettings', 'haptic', 'exit', 'addToCalendar', 'pinWidget', 'pinAppIcon'];

  var ARITY = {
    call: 4, publicGet: 1, login: 5, download: 4, pickAndUpload: 3, pickImage: 0, syncNow: 0,
    transferFile: 1, pinWidget: 0, pinAppIcon: 1, pickStyle: 1, vault: 4, appLock: 1, excuseWriter: 3,
    peek: 4, profiles: 0, activeProfile: 0, switchProfile: 1, removeProfile: 1, settings: 0,
    setSetting: 2, setThemeColors: 1, insets: 0, launchRoute: 0, openExternal: 1, openWeb: 2,
    openUri: 2, share: 1, shareUri: 2, appInfo: 0, notificationsAllowed: 0,
    requestNotificationPermission: 0, batteryOptimized: 0, openBatterySettings: 0, haptic: 1, exit: 0,
    addToCalendar: BK.ios ? 7 : 6, timetableImage: 3, calendar: 3
  };

  var pending = {};
  var seq = 0;
  var bridgeNoticeShown = false;

  function argString(v) {
    if (v === undefined || v === null) return '';
    if (typeof v === 'string') return v;
    if (typeof v === 'object') return JSON.stringify(v);
    return String(v);
  }

  function parseResult(s) {
    if (s === undefined || s === null || s === '') return null;
    if (typeof s !== 'string') return s;
    var c = s.charAt(0);
    if (c === '{' || c === '[' || s === 'true' || s === 'false' || s === 'null' || c === '"' || /^-?\d/.test(s)) {
      try { return JSON.parse(s); } catch (e) { return s; }
    }
    return s;
  }

  function bridgeError(name, cause) {
    var err = new Error('Bridge unavailable: ' + name);
    err.bridge = true;
    err.offline = true;
    err.cause = cause;
    if (!bridgeNoticeShown) {
      bridgeNoticeShown = true;
      console.warn('baka: no bridge');
    }
    return err;
  }

  window.__bk = function (id, json) {
    var p = pending[id];
    if (!p) return;
    delete pending[id];
    p.resolve(parseResult(json));
  };

  function callAndroid(name, args) {
    var A = window.Android;
    if (typeof A[name] !== 'function') return Promise.reject(bridgeError(name));
    if (ASYNC.indexOf(name) >= 0) {
      return new Promise(function (resolve, reject) {
        var id = 'c' + (++seq);
        pending[id] = { resolve: resolve };
        try {
          A[name].apply(A, [id].concat(args));
        } catch (e) {
          delete pending[id];
          reject(e);
        }
      });
    }
    try {
      return Promise.resolve(parseResult(A[name].apply(A, args)));
    } catch (e) {
      return Promise.reject(e);
    }
  }

  var devState = '';
  var devProbe = null;

  function devFetch(name, args) {
    return fetch('/bridge/' + name, { method: 'POST', body: JSON.stringify(args) }).then(function (r) {
      if (r.status === 404 || r.status === 405 || r.status === 501) {
        devState = 'down';
        throw bridgeError(name);
      }
      devState = 'up';
      if (!r.ok) throw new Error('Bridge ' + name + ' HTTP ' + r.status);
      return r.text();
    }, function (e) {
      devState = 'down';
      throw bridgeError(name, e);
    }).then(parseResult);
  }

  function callDev(name, args) {
    if (name === 'excuseWriter' || name === 'pinAppIcon' || devState === 'down') return Promise.reject(bridgeError(name));
    if (devState === 'up') return devFetch(name, args);
    if (!devProbe) {
      var p = devFetch(name, args);
      devProbe = p.then(function () {}, function () {});
      return p;
    }
    return devProbe.then(function () { return callDev(name, args); });
  }

  BK.native = {
    call: function (name) {
      var args = Array.prototype.slice.call(arguments, 1).map(argString);
      var n = ARITY[name];
      if (n !== undefined) {
        while (args.length < n) args.push('');
        if (args.length > n) args.length = n;
      }
      if (iosBridge) return iosBridge.postMessage([name, args]);
      return window.Android ? callAndroid(name, args) : callDev(name, args);
    }
  };
  ASYNC.concat(SYNC).forEach(function (name) {
    if (name === 'call') return;
    BK.native[name] = function () {
      return BK.native.call.apply(null, [name].concat(Array.prototype.slice.call(arguments)));
    };
  });

  BK.onInsets = function (json) {
    var v = typeof json === 'string' ? parseResult(json) : json;
    if (!v) return;
    var root = document.documentElement.style;
    ['top', 'bottom', 'left', 'right'].forEach(function (k) {
      var n = Number(v[k]) || 0;
      root.setProperty('--inset-' + k, n + 'px');
    });
    document.documentElement.classList.toggle('typing', !!v.keyboard);
    document.documentElement.classList.toggle('reduce-motion', !!v.reduceMotion);
    if (BK.ios) document.documentElement.classList.toggle('reduce-transparency', !!v.reduceTransparency);
    BK.events.emit('insets', v);
  };

  function parseBody(text) {
    if (text === undefined || text === null || text === '') return null;
    try { return JSON.parse(text); } catch (e) { return text; }
  }

  function bodyString(body) {
    if (body === undefined || body === null) return '';
    return typeof body === 'string' ? body : JSON.stringify(body);
  }

  var relogin = null;

  function apiRequest(method, path, body, opts, retried) {
    var session = BK.session;
    if (opts && opts.pid && (!BK.profile || opts.pid !== BK.profile.id)) return Promise.reject(new Error('profile_changed'));
    if (BK.profile && !(opts && opts.pid)) opts = Object.assign({}, opts, { pid: BK.profile.id });
    return BK.native.call('call', method, path, bodyString(body), JSON.stringify(opts || {})).then(function (res) {
      if (session !== BK.session) throw new Error('profile_changed');
      if (!res || typeof res !== 'object') throw new Error('Invalid bridge answer');
      if (res.ok) {
        var data = parseBody(res.body);
        var ts = res.ts || Date.now();
        if (BK.profile && !res.fromCache && !res.offline && res.status >= 200 && res.status < 300 &&
            (method === 'GET' || (method === 'POST' && /^\/api\/3\/komens\/messages\/(received|noticeboard|sent|rating|apology)(\?|$)/.test(path)))) {
          BK.events.emit('response', { method: method, path: path, body: body, data: data, ts: ts, pid: BK.profile.id, status: res.status });
        }
        return { data: data, body: res.body, status: res.status, ts: ts, fromCache: !!res.fromCache, offline: !!res.offline };
      }
      if (!res.authRequired || retried || typeof BK.reloginHandler !== 'function') throw apiError(res);
      if (!relogin) {
        relogin = Promise.resolve(BK.reloginHandler(BK.profile)).catch(function () { return false; }).finally(function () {
          if (session === BK.session) relogin = null;
        });
      }
      return relogin.then(function (ok) {
        var read = method === 'GET' || (method === 'POST' &&
          /^\/api\/3\/(komens\/(messages\/(received|noticeboard|sent|rating|apology)|concepts)|marks\/what-if)(\?|$)/.test(path));
        if (ok && read && session === BK.session) return apiRequest(method, path, body, opts, true);
        throw apiError(res);
      });
    });
  }

  function apiError(res) {
    var msg = res.error || '';
    if (!msg && res.body) {
      var parsed = parseBody(res.body);
      msg = typeof parsed === 'string' ? parsed : (parsed && (parsed.Message || parsed.message)) || '';
    }
    var err = new Error(msg || ('HTTP ' + (res.status || 0)));
    err.status = res.status || 0;
    err.authRequired = !!res.authRequired;
    err.offline = !!res.offline;
    err.body = res.body || '';
    return err;
  }

  BK.api = {
    get: function (path, opts) { return apiRequest('GET', path, '', opts, false); },
    post: function (path, body, opts) { return apiRequest('POST', path, body, opts, false); },
    put: function (path, body, opts) { return apiRequest('PUT', path, body, opts, false); },
    del: function (path, opts) { return apiRequest('DELETE', path, '', opts, false); },
    peek: function (method, path, body) {
      var session = BK.session;
      return BK.native.call('peek', method, path, bodyString(body), BK.profile && BK.profile.id).then(function (r) {
        if (session !== BK.session || !r || typeof r !== 'object' || r.body === undefined) return null;
        return { data: parseBody(r.body), body: r.body, ts: r.ts || 0 };
      }, function () { return null; });
    },
    fetch: function (spec, opts) {
      return apiRequest(spec.method || 'GET', spec.path, spec.body || '', opts || spec.opts, false);
    }
  };

  function today() {
    var d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function isoDate(d) {
    d = d || new Date();
    if (typeof d === 'string') return d.slice(0, 10);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function parseDay(s) {
    if (s instanceof Date) return new Date(s.getFullYear(), s.getMonth(), s.getDate());
    if (!s) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s));
    if (!m) return null;
    return new Date(+m[1], +m[2] - 1, +m[3]);
  }

  function parseInstant(s) {
    if (s instanceof Date) return s;
    if (typeof s === 'number') return new Date(s);
    if (!s) return null;
    var d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
  }

  function mondayOf(d) {
    var x = parseDay(d || new Date());
    var wd = (x.getDay() + 6) % 7;
    x.setDate(x.getDate() - wd);
    return x;
  }

  function addDays(d, n) {
    var x = parseDay(d);
    x.setDate(x.getDate() + n);
    return x;
  }

  function schoolYear(d) {
    var x = d ? parseDay(d) : new Date();
    return x.getMonth() >= 6 ? x.getFullYear() : x.getFullYear() - 1;
  }

  function G(path) { return { method: 'GET', path: path, body: '' }; }
  function P(path) { return { method: 'POST', path: path, body: '' }; }
  function enc(s) { return encodeURIComponent(s); }

  BK.Q = {
    apiInfo: G('/api/3'),
    user: G('/api/3/user'),
    timetable: function (date) { return G('/api/3/timetable/actual?date=' + isoDate(mondayOf(date))); },
    timetableThisWeek: function () { return BK.Q.timetable(new Date()); },
    timetableNextWeek: function () { return BK.Q.timetable(addDays(mondayOf(new Date()), 7)); },
    permanent: G('/api/3/timetable/permanent'),
    classTimetable: function (classId, date) {
      return G('/api/3/timetable/actual/class/' + enc(classId) + '?date=' + isoDate(mondayOf(date)));
    },
    classPermanent: function (classId) { return G('/api/3/timetable/permanent/class/' + enc(classId)); },
    substitutions: G('/api/3/substitutions'),
    substitutionCycles: G('/api/3/substitutions/cycles'),
    marks: G('/api/3/marks'),
    marksFinal: G('/api/3/marks/final'),
    measures: G('/api/3/marks/measures'),
    komensReceived: P('/api/3/komens/messages/received'),
    komensNoticeboard: P('/api/3/komens/messages/noticeboard'),
    komensSent: P('/api/3/komens/messages/sent'),
    komensRating: P('/api/3/komens/messages/rating'),
    komensApology: P('/api/3/komens/messages/apology'),
    komensConcepts: P('/api/3/komens/concepts'),
    komensDetail: function (category, id) { return G('/api/3/komens/messages/' + category + '/' + enc(id)); },
    attachment: function (id) { return '/api/3/komens/attachment/' + enc(id); },
    komensUnread: G('/api/3/komens/messages/unread'),
    conceptsCount: G('/api/3/komens/concepts/count'),
    homeworks: function (date) {
      var y = schoolYear(date);
      return G('/api/3/homeworks?from=' + y + '-06-30&to=' + (y + 1) + '-09-01');
    },
    homeworksCount: G('/api/3/homeworks/count-actual'),
    events: G('/api/3/events'),
    eventsMy: G('/api/3/events/my'),
    absence: G('/api/3/absence/student'),
    subjects: G('/api/3/subjects'),
    subjectThemes: function (subjectId) { return G('/api/3/subjects/themes/' + enc(subjectId)); },
    gdprConsents: G('/api/3/gdpr/consents/person'),
    gdprConsentsNew: G('/api/3/gdpr/consents/person/new'),
    gdprCommissioners: G('/api/3/gdpr/commissioners'),
    webmodule: G('/api/3/webmodule'),
    classfundSummary: G('/api/3/payments/classfund/summary'),
    classfund: G('/api/3/payments/classfund'),
    classfundInfo: G('/api/3/payments/classfund/paymentsinfo'),
    regularSummary: G('/api/3/payments/regularpayments/summary'),
    regularPayments: function (page) {
      return G('/api/3/payments/regularpayments?filter=All&pageNumber=' + (page || 1) + '&pageSize=15&sort=desc');
    },
    prefetchList: function () {
      var u = BK.user;
      var q = BK.Q;
      var list = [q.user, q.webmodule];
      if (u.hasModule('Timetable')) {
        list.push(q.timetableThisWeek(), q.timetableNextWeek(), q.permanent);
      }
      if (u.hasModule('Substitutions')) list.push(q.substitutions);
      if (u.hasModule('Marks')) {
        list.push(q.marks);
        if (u.hasRight('Marks', 'ShowFinalMarks')) list.push(q.marksFinal);
        if (u.hasRight('Marks', 'ShowManners')) list.push(q.measures);
      }
      if (u.hasModule('Komens')) {
        list.push(q.komensUnread);
        if (u.hasRight('Komens', 'ShowReceivedMessages')) list.push(q.komensReceived);
        if (u.hasRight('Komens', 'ShowNoticeBoardMessages')) list.push(q.komensNoticeboard);
        if (u.hasRight('Komens', 'ShowSentMessages')) list.push(q.komensSent);
        if (u.hasRight('Komens', 'ShowConcepts')) list.push(q.conceptsCount);
      }
      if (u.hasModule('Homeworks')) list.push(q.homeworks(), q.homeworksCount);
      if (u.hasModule('Events')) list.push(q.events, q.eventsMy);
      if (u.hasModule('Absence')) list.push(q.absence);
      if (u.hasModule('Subjects')) list.push(q.subjects);
      if (u.hasModule('Gdpr')) {
        if (u.hasRight('Gdpr', 'ShowOwnConsents')) list.push(q.gdprConsents, q.gdprConsentsNew);
        if (u.hasRight('Gdpr', 'ShowCommissioners')) list.push(q.gdprCommissioners);
      }
      if (u.hasModule('Payments')) {
        if (u.hasRight('Payments', 'ClassFundEnabled')) list.push(q.classfundSummary, q.classfund, q.classfundInfo);
        if (u.hasRight('Payments', 'RegularPaymentsEnabled')) list.push(q.regularSummary, q.regularPayments(1));
      }
      return list;
    }
  };

  function specKey(s) { return s.method + ' ' + s.path + ' ' + (s.body || ''); }

  BK.prefetch = function (loaded) {
    var session = BK.session;
    var list = BK.Q.prefetchList();
    var seen = {};
    (loaded || []).forEach(function (s) { seen[specKey(s)] = true; });
    var queue = list.filter(function (s) {
      var k = specKey(s);
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    });
    var running = 0;
    var done = 0;
    return new Promise(function (resolve) {
      function next() {
        if (session !== BK.session || !queue.length) {
          if (!running) resolve(done);
          return;
        }
        var s = queue.shift();
        running++;
        BK.api.fetch(s).then(function () { done++; }, function () {}).then(function () {
          running--;
          next();
        });
      }
      if (!queue.length) resolve(0);
      for (var i = 0; i < 3; i++) next();
    });
  };

  var MOD_ALIASES = { homework: 'homeworks', 'user-account': 'user_account', 'web-based': 'web_based' };
  function modKey(name) {
    var k = String(name || '').toLowerCase();
    return MOD_ALIASES[k] || k;
  }
  var DERIVED = { semester: ['marks', 'ShowFinalMarks'], teaching: ['subjects', 'ShowSubjectThemes'] };

  BK.user = {
    data: null,
    set: function (data) {
      BK.user.data = data && typeof data === 'object' ? data : null;
      BK.events.emit('user', BK.user.data);
    },
    module: function (name) {
      var d = BK.user.data;
      if (!d || !d.EnabledModules) return null;
      var k = modKey(name);
      for (var i = 0; i < d.EnabledModules.length; i++) {
        if (modKey(d.EnabledModules[i].Module) === k) return d.EnabledModules[i];
      }
      return null;
    },
    hasModule: function (name) {
      var k = modKey(name);
      if (DERIVED[k]) return BK.user.hasRight(DERIVED[k][0], DERIVED[k][1]);
      return !!BK.user.module(k);
    },
    hasRight: function (module, right) {
      var m = BK.user.module(module);
      return !!(m && m.Rights && m.Rights.indexOf(right) >= 0);
    },
    role: function () {
      var d = BK.user.data;
      var t = String((d && d.UserType) || (BK.profile && BK.profile.userType) || '').toLowerCase();
      if (t === 'parents') return 'parent';
      return t || 'student';
    },
    isStudent: function () { return BK.user.role() === 'student'; },
    isTeacher: function () { return BK.user.role() === 'teacher'; },
    isParent: function () { return BK.user.role() === 'parent' || BK.user.role() === 'controller'; },
    name: function () {
      var d = BK.user.data;
      if (d && d.FullUserName) return d.FullUserName;
      return (BK.profile && BK.profile.name) || '';
    },
    settingModule: function (name) {
      var d = BK.user.data;
      return (d && d.SettingModules && d.SettingModules[name]) || null;
    },
    modKey: modKey
  };

  BK.profile = null;
  BK.profiles = [];
  BK.session = 0;
  BK.beginSession = function () {
    BK.session++;
    relogin = null;
    routeToken++;
    loaders = [];
    stack.length = 0;
    if (cleanup) {
      try { cleanup(); } catch (e) { console.error(e); }
      cleanup = null;
    }
  };

  BK.SETTING_DEFAULTS = {
    theme: 'bakalari-dark',
    customThemes: {},
    customCss: '',
    font: 'source-sans',
    fontScale: 1,
    language: 'en',
    notify: { timetable: true, marks: true, komens: true, homework: true, events: false,
      measures: false, payments: false, classification: false, homeworkReminder: false, eventReminder: false,
      quiet: false, quietFrom: '22:00', quietTo: '07:00', eventHours: 12 },
    syncMinutes: 30,
    subjects: {},
    startScreen: '#/prehled',
    timetableView: 'week',
    'home.today': true
  };

  BK.settings = JSON.parse(JSON.stringify(BK.SETTING_DEFAULTS));

  BK.loadSettings = function () {
    var session = BK.session;
    return BK.native.settings().then(function (s) {
      if (session !== BK.session) return BK.settings;
      var merged = JSON.parse(JSON.stringify(BK.SETTING_DEFAULTS));
      if (s && typeof s === 'object') {
        Object.keys(s).forEach(function (k) { merged[k] = s[k]; });
      }
      BK.settings = merged;
      BK.events.emit('settingsLoaded', merged);
      return merged;
    }, function () {
      return BK.settings;
    });
  };

  function settingKey(key) {
    if (BK.profile && (key === 'marks.seen' || key === 'marks.open' || key === 'mod.dashboard' || key === 'mod.layout' || key.startsWith('pluginData.'))) {
      return key + '.' + BK.profile.id;
    }
    return key;
  }

  BK.setting = function (key, fallback) {
    var v = BK.settings[settingKey(key)];
    return v === undefined ? fallback : v;
  };

  BK.mod = function (id) {
    return BK.setting('mod.safeMode') !== true && BK.setting('mod.' + id) === true;
  };

  BK.maskedName = function (p) {
    var index = BK.profiles.findIndex(function (profile) { return profile.id === p.id; });
    return BK.t('Účet {n}', { n: index < 0 ? '?' : index + 1 });
  };

  BK.setSetting = function (key, value) {
    var stored = settingKey(key);
    var guest = BK.profile && BK.profile.oneTime;
    BK.settings[stored] = value;
    BK.events.emit('setting', { key: key, value: value });
    if (guest) return Promise.resolve(true);
    return BK.native.setSetting(stored, JSON.stringify(value === undefined ? null : value)).catch(function (e) {
      if (!e || !e.bridge) console.error('setSetting failed', key, e);
    });
  };

  var routes = [];
  var current = null;
  var routeToken = 0;
  var stack = [];
  var cleanup = null;
  var loaders = [];

  function compile(pattern) {
    var keys = [];
    var src = pattern.replace(/^#?\/?/, '').split('/').map(function (seg) {
      if (seg === '*') { keys.push('rest'); return '(.*)'; }
      if (seg.charAt(0) === ':') { keys.push(seg.slice(1)); return '([^/]+)'; }
      return seg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }).join('/');
    src = src.replace(/\/\(\.\*\)$/, '(?:/(.*))?');
    return { re: new RegExp('^' + src + '/?$'), keys: keys };
  }

  function parseHash(hash) {
    var h = (hash || '').replace(/^#\/?/, '');
    var qi = h.indexOf('?');
    var path = qi >= 0 ? h.slice(0, qi) : h;
    var query = Object.create(null);
    if (qi >= 0) new URLSearchParams(h.slice(qi + 1)).forEach(function (v, k) { query[k] = v; });
    return { path: path, query: query };
  }

  BK.route = function (pattern, def) {
    var c = compile(pattern);
    routes.push({ pattern: pattern, re: c.re, keys: c.keys, def: def });
  };

  BK.home = '#/prehled';

  function match(hash) {
    var p = parseHash(hash);
    for (var i = 0; i < routes.length; i++) {
      var m = routes[i].re.exec(p.path);
      if (!m) continue;
      var params = {};
      routes[i].keys.forEach(function (k, j) {
        var v = m[j + 1];
        try { params[k] = v === undefined ? '' : decodeURIComponent(v); } catch (e) { params[k] = v || ''; }
      });
      return { route: routes[i], params: params, query: p.query, path: p.path };
    }
    return { route: null, params: {}, query: p.query, path: p.path };
  }

  BK.router = {
    guard: null,
    current: function () { return current; },
    token: function () { return routeToken; },
    match: match,
    start: function () {
      history.scrollRestoration = 'manual';
      window.addEventListener('hashchange', function () {
        if (!current || current.hash !== location.hash) BK.router.render(true);
      });
      BK.router.render();
    },
    render: function (navigated) {
      var hash = location.hash || BK.home;
      if (hash === '#' || hash === '#/') hash = BK.home;
      if (BK.router.guard) {
        var redirect = BK.router.guard(hash);
        if (redirect && redirect !== hash) {
          location.replace(redirect);
          return;
        }
      }
      var m = match(hash);
      var top = stack[stack.length - 1];
      if (top && current && top.state === current.state) top.scrollY = window.scrollY;
      // keep view state in memory, only the slot belongs in browser history
      var slot = history.state && history.state.bk;
      var back = Number.isInteger(slot) && slot >= 0 && slot < stack.length - 1;
      if (back) stack.length = slot + 1;
      // webkit can carry the previous slot into a new fragment navigation
      else if (!top || (top.hash !== hash && (navigated || slot !== stack.length - 1))) {
        history.replaceState({ bk: stack.length }, '');
        stack.push({ scrollY: 0, state: {} });
      }
      var entry = stack[stack.length - 1];
      entry.hash = hash;
      var motion = current && current.hash !== hash ? (back ? 'back' : 'forward') : '';
      if (cleanup) {
        try { cleanup(); } catch (e) { console.error(e); }
        cleanup = null;
      }
      routeToken++;
      loaders = [];
      current = {
        hash: hash, path: m.path, params: m.params, query: m.query,
        def: m.route ? m.route.def : null, pattern: m.route ? m.route.pattern : null,
        state: entry.state, scrollY: entry.scrollY, motion: motion
      };
      var def = current.def || BK.router.notFound;
      var el = BK.ui && BK.ui.mount ? BK.ui.mount(def, current) : document.getElementById('view');
      try {
        var r = def.render(el, m.params, m.query);
        if (typeof r === 'function') cleanup = r;
      } catch (e) {
        console.error(e);
        if (BK.ui && BK.ui.errorState) {
          el.textContent = '';
          el.appendChild(BK.ui.errorState(e));
        }
      }
      BK.events.emit('route', current);
    },
    refresh: function () { BK.router.render(); },
    notFound: {
      title: '',
      render: function (el) {
        el.appendChild(h('div', { class: 'state' }, h('p', null, BK.t('Položka nenalezena.'))));
      }
    }
  };

  BK.go = function (hash, replace) {
    if (!hash) return;
    if (hash.charAt(0) !== '#') hash = '#' + hash;
    if (location.hash === hash) {
      BK.router.render();
      return;
    }
    if (replace) {
      if (stack.length > 1 && stack[stack.length - 2].hash === hash) {
        history.back();
        return;
      }
      stack.pop();
      location.replace(hash);
    } else {
      location.hash = hash;
    }
  };

  BK.back = function () {
    if (stack.length > 1) {
      history.back();
      return true;
    }
    var hash = location.hash || BK.home;
    if (hash !== BK.home && hash.indexOf(BK.home + '?') !== 0) {
      stack = [];
      BK.go(BK.home, true);
      return true;
    }
    return false;
  };

  BK.refresh = function () {
    var list = loaders.slice();
    BK.events.emit('refresh');
    return Promise.all(list.map(function (fn) { return fn(true); }));
  };

  function freshnessState(results) {
    var ts = 0;
    var offline = false;
    results.forEach(function (r) {
      if (!r) return;
      if (!ts || (r.ts && r.ts < ts)) ts = r.ts || ts;
      if (r.offline || r.fromCache) offline = true;
    });
    return { ts: ts, offline: offline, serverDown: offline && navigator.onLine !== false };
  }

  BK.load = function (spec, render, opts) {
    opts = opts || {};
    var list = Array.isArray(spec) ? spec : [spec];
    var single = !Array.isArray(spec);
    var token = routeToken;
    var lastBodies = null;
    var rendered = false;
    var busy = false;

    function alive() { return token === routeToken; }

    function out(results) {
      var datas = results.map(function (r) { return r.data; });
      return single ? datas[0] : datas;
    }

    function bodies(results) {
      return results.map(function (r) { return r.body; }).join('\u0000');
    }

    function draw(results, meta) {
      var b = bodies(results);
      if (rendered && b === lastBodies) return;
      lastBodies = b;
      rendered = true;
      try {
        render(out(results), meta);
      } catch (e) {
        console.error(e);
        if (opts.el && BK.ui) {
          opts.el.textContent = '';
          opts.el.appendChild(BK.ui.errorState(e));
        }
      }
    }

    function fail(err) {
      if (!alive()) return;
      if (opts.error) opts.error(err, rendered);
      else if (!rendered && opts.el && BK.ui) {
        opts.el.textContent = '';
        opts.el.appendChild(BK.ui.errorState(err, function () { reload(true); }));
      } else if (rendered && BK.ui && BK.ui.toast && !err.bridge) {
        BK.ui.toast(BK.ui.errorText(err));
      }
      BK.events.emit('freshness', { error: err, loading: false, stale: rendered });
    }

    function fetchAll(force) {
      if (busy) return Promise.resolve();
      busy = true;
      BK.events.emit('freshness', { loading: true });
      return Promise.all(list.map(function (s) { return BK.api.fetch(s, opts.requestOpts); })).then(function (results) {
        busy = false;
        if (!alive()) return;
        var st = freshnessState(results);
        draw(results, { ts: st.ts, offline: st.offline, fromCache: st.offline, fresh: !st.offline, force: !!force });
        st.loading = false;
        BK.events.emit('freshness', st);
      }, function (err) {
        busy = false;
        fail(err);
      });
    }

    function reload(force) { return fetchAll(force); }

    loaders.push(reload);

    if (opts.el && opts.skeleton !== false && BK.ui && BK.ui.skeleton) {
      opts.el.textContent = '';
      opts.el.appendChild(BK.ui.skeleton(opts.skeleton || 'list'));
    }

    Promise.all(list.map(function (s) { return BK.api.peek(s.method, s.path, s.body); })).then(function (peeks) {
      if (!alive()) return;
      if (peeks.every(Boolean)) {
        var st = freshnessState(peeks);
        draw(peeks, { ts: st.ts, offline: false, fromCache: true, fresh: false });
        BK.events.emit('freshness', { ts: st.ts, loading: true });
      }
      if (opts.cacheOnly) return;
      return fetchAll(false);
    });

    return { reload: reload };
  };

  var DAY_CS = ['Ne', 'Po', 'Út', 'St', 'Čt', 'Pá', 'So'];
  var DAY_CS_LONG = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'];
  var MONTH_CS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
  var LOCALES = { en: 'en-GB', uk: 'uk-UA', vi: 'vi-VN' };

  function lang() { return BK.lang || 'cs'; }

  function intl(d, o) {
    try { return new Intl.DateTimeFormat(LOCALES[lang()] || 'cs-CZ', o).format(d); } catch (e) { return d.toDateString(); }
  }

  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function h(tag, attrs) {
    var el = document.createElement(tag);
    var kids = Array.prototype.slice.call(arguments, 2);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === undefined || v === null || v === false) return;
        if (k === 'class' || k === 'className') el.className = v;
        else if (k === 'style' && typeof v === 'object') {
          Object.keys(v).forEach(function (p) {
            if (p.indexOf('--') === 0) el.style.setProperty(p, v[p]);
            else el.style[p] = v[p];
          });
        } else if (k === 'dataset') Object.keys(v).forEach(function (d) { el.dataset[d] = v[d]; });
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'text') el.textContent = v;
        else if (k.indexOf('on') === 0 && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
        else if (v === true) el.setAttribute(k, '');
        else el.setAttribute(k, v);
      });
    }
    append(el, kids);
    return el;
  }

  function append(el, kids) {
    kids.forEach(function (c) {
      if (c === undefined || c === null || c === false) return;
      if (Array.isArray(c)) append(el, c);
      else if (c instanceof Node) el.appendChild(c);
      else el.appendChild(document.createTextNode(String(c)));
    });
  }

  function fmtDate(v, withYear) {
    var d = parseDay(v);
    if (!d) return '';
    if (lang() !== 'cs') return intl(d, withYear === false ? { day: 'numeric', month: 'numeric' } : { day: 'numeric', month: 'numeric', year: 'numeric' });
    var s = d.getDate() + '. ' + (d.getMonth() + 1) + '.';
    return withYear === false ? s : s + ' ' + d.getFullYear();
  }

  function fmtDay(v) {
    var d = parseDay(v);
    if (!d) return '';
    if (lang() !== 'cs') return intl(d, { weekday: 'short', day: 'numeric', month: 'numeric' });
    return DAY_CS[d.getDay()] + ' ' + d.getDate() + '. ' + (d.getMonth() + 1) + '.';
  }

  function fmtWeekday(v, long) {
    var d = parseDay(v);
    if (!d) return '';
    if (lang() !== 'cs') return intl(d, { weekday: long ? 'long' : 'short' });
    return long ? DAY_CS_LONG[d.getDay()] : DAY_CS[d.getDay()];
  }

  function fmtMonth(v) {
    var d = parseDay(v);
    if (!d) return '';
    if (lang() !== 'cs') return intl(d, { month: 'long' });
    return MONTH_CS[d.getMonth()];
  }

  function minutesTime(m) {
    m = Math.max(0, Math.round(m));
    return Math.floor(m / 60) + ':' + pad(m % 60);
  }

  function fmtTime(v) {
    if (v === undefined || v === null || v === '') return '';
    if (typeof v === 'number' && v < 24 * 60 + 1) return minutesTime(v);
    if (typeof v === 'string' && /^\d{1,2}:\d{2}$/.test(v)) {
      var p = v.split(':');
      return parseInt(p[0], 10) + ':' + p[1];
    }
    var d = parseInstant(v);
    if (!d) return '';
    return d.getHours() + ':' + pad(d.getMinutes());
  }

  function fmtDateTime(v) {
    var d = parseInstant(v);
    if (!d) return '';
    return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear() + ' | ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function fmtRel(v) {
    var d = parseInstant(v);
    if (!d) return '';
    var t = BK.t || function (s, vars) { return s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k]; }); };
    var diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 0) diff = 0;
    if (diff < 60) return t('právě teď');
    if (diff < 3600) return t('před {n} min', { n: Math.floor(diff / 60) });
    var dd = parseDay(d);
    var td = today();
    if (dd.getTime() === td.getTime()) return t('dnes v {time}', { time: fmtTime(d) });
    if (dd.getTime() === addDays(td, -1).getTime()) return t('včera v {time}', { time: fmtTime(d) });
    return fmtDate(d, dd.getFullYear() !== td.getFullYear()) + ' ' + fmtTime(d);
  }

  function fileSize(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(n < 10240 ? 1 : 0).replace('.', ',') + ' kB';
    return (n / 1024 / 1024).toFixed(1).replace('.', ',') + ' MB';
  }

  function debounce(fn, ms) {
    var t = null;
    return function () {
      var self = this;
      var args = arguments;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms);
    };
  }

  function sameDay(a, b) {
    var x = parseDay(a);
    var y = parseDay(b);
    return !!(x && y && x.getTime() === y.getTime());
  }

  function initials(name) {
    var parts = String(name || '').replace(/,.*$/, '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    var s = parts[0].charAt(0) + (parts.length > 1 ? parts[parts.length - 1].charAt(0) : '');
    return s.toUpperCase();
  }

  function fold(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }

  BK.util = {
    esc: esc,
    h: h,
    enc: enc,
    pad: pad,
    isoDate: isoDate,
    parseDay: parseDay,
    parseInstant: parseInstant,
    dateOnly: function (s) { return s ? String(s).slice(0, 10) : ''; },
    today: today,
    addDays: addDays,
    mondayOf: mondayOf,
    schoolYear: schoolYear,
    sameDay: sameDay,
    fmtDate: fmtDate,
    fmtDay: fmtDay,
    fmtWeekday: fmtWeekday,
    fmtMonth: fmtMonth,
    fmtTime: fmtTime,
    fmtDateTime: fmtDateTime,
    fmtRel: fmtRel,
    minutesTime: minutesTime,
    fileSize: fileSize,
    debounce: debounce,
    initials: initials,
    fold: fold,
    trim: function (s) { return s === undefined || s === null ? '' : String(s).trim(); },
    empty: function (v) { return v === undefined || v === null || (typeof v === 'string' && v.trim() === ''); }
  };

  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    if (e.defaultPrevented) return;
    var href = (a.getAttribute('href') || '').trim();
    if (/^(?:https?:)?\/\//i.test(href)) {
      e.preventDefault();
      BK.openWebModule(href, '', { external: false });
    } else if (/^(mailto:|tel:)/i.test(href)) {
      e.preventDefault();
      BK.native.openExternal(href).then(function (ok) {
        if (!ok) BK.ui.toast(BK.t('K vykonání této akce není v zařízení vhodná aplikace'));
      }, function (e) { BK.ui.toast(BK.ui.errorText(e)); });
    }
  });
})();
