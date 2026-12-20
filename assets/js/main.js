(function () {
  'use strict';
  var BK = window.BK;
  var Q = BK.Q;

  BK.modules = [
    { id: 'komens', label: 'Komens', icon: 'messages', route: '#/komens', gradient: 'komens', module: 'Komens', badge: 'komens' },
    { id: 'absence', label: 'Absence', icon: 'door-exit', route: '#/absence', gradient: 'absence', module: 'Absence' },
    { id: 'marks', label: 'Známky', icon: 'mark-1', route: '#/znamky', gradient: 'marks', module: 'Marks', right: 'ShowMarks', badge: 'marks' },
    { id: 'semester', label: 'Pololetí', icon: 'semester', route: '#/pololeti', gradient: 'semester', module: 'Marks', right: 'ShowFinalMarks' },
    { id: 'timetable', label: 'Rozvrh', icon: 'layout-board', route: '#/rozvrh', gradient: 'timetable', module: 'Timetable' },
    { id: 'substitutions', label: 'Suplování', icon: 'user-share', route: '#/suplovani', gradient: 'substitutions', module: 'Substitutions' },
    { id: 'subjects', label: 'Předměty', icon: 'file-text', route: '#/predmety', gradient: 'subjects', module: 'Subjects' },
    { id: 'teaching', label: 'Výuka', icon: 'book', route: '#/vyuka', gradient: 'teaching', module: 'Subjects', right: 'ShowSubjectThemes' },
    { id: 'homework', label: 'Domácí úkoly', icon: 'home-edit', route: '#/ukoly', gradient: 'homework', module: 'Homeworks', badge: 'homework' },
    { id: 'gdpr', label: 'GDPR', icon: 'shield', route: '#/gdpr', gradient: 'gdpr', module: 'Gdpr', badge: 'gdpr' },
    { id: 'campaign', label: 'Infokanál', icon: 'list-details', route: '#/infokanal', gradient: 'campaign', module: 'Campaign', right: 'ShowCampaign', optIn: 'home.campaign' },
    { id: 'payments', label: 'Platby', icon: 'wallet', route: '#/platby', gradient: 'payments', module: 'Payments' },
    { id: 'events', label: 'Plán akcí', icon: 'map-2', route: '#/akce', gradient: 'events', module: 'Events' },
    { id: 'classbook', label: 'Třídní kniha', icon: 'notebook', route: '#/trida', gradient: 'classbook', module: 'ClassBook' },
    { id: 'marking', label: 'Klasifikace', icon: 'clipboard-check', route: '#/klasifikace', gradient: 'marks', module: 'Marking' },
    { id: 'emergency', label: 'Krizové řízení', icon: 'urgent', route: '#/krizove', gradient: 'emergency', module: 'Emergency', right: 'CanAccessEmergency' }
  ];

  var WEB_LOOK = {
    dokumenty: ['dokumenty', 'file-description'],
    ankety: ['ankety', 'checkbox'],
    potvrzeni: ['potvrzeni', 'certificate'],
    vyukovezdroje: ['vyukove-zdroje', 'books'],
    akademie: ['akademie', 'player-play']
  };

  BK.webModules = [];
  BK.badges = {};

  var LABELS = { marks: 'Klasifikace', emergency: 'Emergency' };
  var modKey = BK.user.modKey;

  function verGte(v, min) {
    if (!v) return true;
    var a = String(v).split('.').map(Number);
    for (var i = 0; i < min.length; i++) {
      var x = a[i] || 0;
      if (x !== min[i]) return x > min[i];
    }
    return true;
  }

  function parentLike() {
    var r = BK.user.role();
    return r === 'parent' || r === 'controller';
  }

  BK.moduleAllowed = function (m) {
    var U = BK.user;
    if (!m || !U.data) return false;
    if (m.web) return true;
    if (m.optIn && !BK.setting(m.optIn, false)) return false;
    switch (m.id) {
      case 'marks':
        var mm = U.module('Marks');
        return !!(mm && mm.Rights && mm.Rights.length);
      case 'absence': return U.hasRight('Absence', 'ShowAbsence');
      case 'subjects': return U.hasRight('Subjects', 'ShowSubjects');
      case 'payments':
        if (!U.hasModule('Payments')) return false;
        return verGte((BK.profile && BK.profile.apiVersion) || '', U.isStudent() || parentLike() ? [3, 32, 2] : [3, 42, 0]);
      case 'emergency':
        return U.hasModule('Emergency') && (U.hasRight('Emergency', 'CanAccessEmergency') || U.hasRight('Emergency', 'CanManageEmergencies'));
      case 'gdpr': case 'classbook': case 'marking':
        return U.hasModule(m.module);
      default:
        if (!U.hasModule(m.module)) return false;
        return !m.right || U.hasRight(m.module, m.right);
    }
  };

  BK.visibleModules = function () {
    var d = BK.user.data;
    if (!d) return [];
    var order = {};
    (d.EnabledModules || []).forEach(function (e, i) {
      var k = modKey(e.Module);
      if (!(k in order)) order[k] = i;
    });
    var native = BK.modules.map(function (m, i) { return { m: m, i: i }; }).filter(function (x) { return BK.moduleAllowed(x.m); });
    native.sort(function (a, b) {
      var oa = order[modKey(a.m.module)];
      var ob = order[modKey(b.m.module)];
      oa = oa === undefined ? 999 : oa;
      ob = ob === undefined ? 999 : ob;
      return oa - ob || a.i - b.i;
    });
    return native.map(function (x) {
      return LABELS[x.m.id] ? Object.assign({}, x.m, { label: LABELS[x.m.id] }) : x.m;
    }).concat(BK.webModules);
  };

  BK.dashboardModules = function (editing) {
    var modules = BK.visibleModules();
    if (!editing && !BK.mod('dashboard')) return modules;
    var layout = BK.setting('mod.layout');
    if (!layout) return modules;
    if (!editing && Array.isArray(layout.hidden)) {
      modules = modules.filter(function (m) { return !layout.hidden.includes(m.id); });
    }
    if (Array.isArray(layout.order)) {
      var index = new Map(layout.order.map(function (id, i) { return [id, i]; }));
      modules.sort(function (a, b) { return (index.get(a.id) ?? index.size) - (index.get(b.id) ?? index.size); });
    }
    return modules;
  };

  if (BK.ios) {
    function updateShortcuts() {
      var labels = {};
      if (BK.profile && !BK.profile.oneTime && BK.user.data) {
        BK.modules.forEach(function (m) {
          if (['timetable', 'marks', 'komens', 'homework'].includes(m.id) && BK.moduleAllowed(m)) {
            labels[m.route] = BK.t(m.label);
          }
        });
      }
      BK.native.call('homeActions', JSON.stringify(labels));
    }
    BK.events.on('user', updateShortcuts);
    BK.events.on('language', updateShortcuts);
  }

  function setWebModules(data) {
    var list = data && Array.isArray(data.WebModules) ? data.WebModules : [];
    var occurrences = new Map();
    BK.webModules = list.map(function (w, i) {
      var key = String(w.IconId || '').toLowerCase();
      var look = WEB_LOOK[key] || ['web', 'hexagon'];
      var id = 'web-' + (key || i);
      var count = occurrences.get(id) || 0;
      occurrences.set(id, count + 1);
      return {
        id: count ? id + ':' + count : id,
        label: w.Name || BK.t('Webový modul'),
        icon: look[1],
        route: '#/moduly?open=' + encodeURIComponent(w.Url || ''),
        gradient: look[0],
        web: w
      };
    });
    BK.events.emit('modules', BK.webModules);
  }

  function countBadges(res) {
    var b = {};
    var unread = res.unread;
    if (unread && typeof unread === 'object') b.komens = Number(unread.ReceivedCount || 0) + Number(unread.NoticeboardCount || 0);
    var marks = res.marks;
    if (marks && Array.isArray(marks.Subjects)) {
      var seen = BK.setting('marks.seen', []);
      var n = 0;
      marks.Subjects.forEach(function (s) {
        (s.Marks || []).forEach(function (m) {
          if (m.IsNew && (!Array.isArray(seen) || seen.indexOf(m.Id) < 0)) n++;
        });
      });
      b.marks = n;
    }
    if (typeof res.homework === 'number') b.homework = res.homework;
    if (typeof res.gdpr === 'number') b.gdpr = res.gdpr;
    else if (Array.isArray(res.gdpr)) b.gdpr = res.gdpr.length;
    return b;
  }

  function badgeSpecs() {
    var u = BK.user;
    var s = {};
    if (u.hasModule('Komens')) s.unread = Q.komensUnread;
    if (BK.moduleAllowed(BK.modules.filter(function (m) { return m.id === 'marks'; })[0])) s.marks = Q.marks;
    if (u.hasModule('Homeworks')) s.homework = Q.homeworksCount;
    if (u.hasModule('Gdpr')) s.gdpr = Q.gdprConsentsNew;
    return s;
  }

  var badgeRequest = 0;
  BK.updateBadges = function (network) {
    var session = BK.session;
    var request = ++badgeRequest;
    var specs = badgeSpecs();
    var keys = Object.keys(specs);
    return Promise.all(keys.map(function (k) {
      var s = specs[k];
      var p = network ? BK.api.fetch(s) : BK.api.peek(s.method, s.path, s.body);
      return p.then(function (r) { return r ? r.data : undefined; }, function () { return undefined; });
    })).then(function (vals) {
      if (session !== BK.session || request !== badgeRequest) return;
      var res = {};
      keys.forEach(function (k, i) { res[k] = vals[i]; });
      var b = countBadges(res);
      Object.keys(b).forEach(function (k) { BK.badges[k] = b[k]; });
      if (b.komens !== undefined) BK.profiles.forEach(function (p) {
        if (p.id === BK.profile.id) p.unread = b.komens;
      });
      BK.events.emit('badges', BK.badges);
      return BK.badges;
    });
  };

  BK.events.on('setting', function (e) {
    if (e.key === 'marks.seen' && BK.profile) BK.updateBadges(false);
  });

  function loadUser(network) {
    var session = BK.session;
    var q = network ? function (s) { return BK.api.fetch(s); } : function (s) { return BK.api.peek(s.method, s.path, s.body); };
    return Promise.all([q(Q.user), q(Q.webmodule).catch(function () { return null; })]).then(function (r) {
      if (session !== BK.session) return false;
      if (r[0] && r[0].data && typeof r[0].data === 'object') {
        BK.user.set(r[0].data);
        if (network || navigator.onLine === false) BK.events.emit('freshness', {
          ts: r[0].ts, offline: !network || r[0].offline, serverDown: r[0].offline && navigator.onLine !== false
        });
      }
      if (r[1] && r[1].data) setWebModules(r[1].data);
      return !!(r[0] && r[0].data);
    });
  }

  BK.reloadHome = function () {
    var session = BK.session;
    BK.events.emit('freshness', { loading: true });
    return loadUser(true).then(function (loaded) {
      if (loaded) return BK.updateBadges(true);
    }).catch(function (err) {
      if (session !== BK.session) return;
      BK.events.emit('freshness', { error: err, loading: false, stale: !!BK.user.data });
      if (!BK.user.data && BK.router.current().hash !== BK.home) BK.ui.toast(BK.ui.errorText(err));
    });
  };

  function startSession() {
    var session = BK.session;
    return loadUser(false).then(function (loaded) {
      if (loaded) return BK.updateBadges(false);
    }).then(function () {
      if (session !== BK.session || (navigator.onLine === false && BK.user.data)) return;
      return BK.reloadHome().then(function () {
        if (session !== BK.session || !BK.user.data || navigator.onLine === false) return;
        var loaded = [Q.user, Q.webmodule].concat(Object.values(badgeSpecs()));
        if (BK.router.current().hash === BK.home && BK.setting('home.today', true)) {
          loaded.push(Q.timetableThisWeek(), Q.timetableNextWeek());
        }
        return BK.prefetch(loaded);
      });
    });
  }

  BK.loadProfiles = function () {
    var session = BK.session;
    return Promise.all([
      BK.native.profiles().catch(function () { return []; }),
      BK.native.activeProfile().catch(function () { return null; })
    ]).then(function (r) {
      if (session !== BK.session) return null;
      BK.profiles = Array.isArray(r[0]) ? r[0] : [];
      BK.profile = r[1] && typeof r[1] === 'object' && r[1].id ? r[1] : null;
      return BK.profile;
    });
  };

  BK.afterLogin = function (profile, target) {
    var guest = BK.profile && BK.profile.oneTime;
    BK.ui.closeAll();
    BK.beginSession();
    BK.badges = {};
    BK.webModules = [];
    BK.profile = null;
    BK.user.set(null);
    document.getElementById('view').textContent = '';
    if (guest) BK.settings = {};
    var session = BK.session;
    return Promise.all([BK.loadProfiles(), BK.loadSettings()]).then(function () {
      if (session !== BK.session) return;
      if (!BK.profile && profile) BK.profile = profile;
      if (guest) {
        BK.themes.apply(BK.setting('theme', BK.SETTING_DEFAULTS.theme), { save: false });
        BK.setLanguage(BK.setting('language', 'en'), { save: false, render: false });
      }
      BK.go(BK.profile ? target || BK.home : '#/login', true);
      if (BK.profile) startSession();
    });
  };

  var switching = false;
  BK.switchProfile = function (pid, target) {
    if (switching) return Promise.resolve(false);
    switching = true;
    return BK.native.switchProfile(pid).then(function (ok) {
      if (!ok) throw new Error(BK.t('Účet se nepodařilo přepnout.'));
      return BK.afterLogin(null, target);
    }).catch(function (e) {
      BK.ui.toast(BK.ui.errorText(e));
      return false;
    }).finally(function () { switching = false; });
  };

  BK.removeAccount = function (pid) {
    var active = BK.profile && BK.profile.id === pid;
    return BK.native.removeProfile(pid).then(function (ok) {
      if (!ok) throw new Error(BK.t('Smazání profilu se nezdařilo.'));
      if (active) {
        if (!BK.profile.oneTime) BK.profile = null;
        return BK.afterLogin();
      }
      return Promise.all([BK.loadProfiles(), BK.loadSettings()]);
    });
  };

  BK.logout = function () {
    var p = BK.profile;
    if (!p) {
      BK.go('#/login');
      return Promise.resolve();
    }
    return BK.ui.dialog({
      title: 'Vymazat účet?',
      body: BK.t('Profil bude ze zařízení trvale odstraněn.'),
      actions: [{ label: 'Zrušit', value: false }, { label: 'Ano', value: true }]
    }).then(function (yes) {
      if (yes) return BK.removeAccount(p.id);
    }).catch(function (e) { BK.ui.toast(BK.ui.errorText(e)); });
  };

  var OPEN_ROUTES = /^#\/(login|vzhled|o-aplikaci)/;

  BK.router.guard = function (hash) {
    if (!BK.profile && !OPEN_ROUTES.test(hash)) return '#/login';
    return null;
  };

  BK.onBack = function () {
    if (BK.ui.closeTop()) return true;
    return BK.back();
  };

  var lastResume = 0;
  BK.onResume = function () {
    BK.events.emit('resume');
    var now = Date.now();
    if (now - lastResume < 30000 || !BK.profile) return;
    lastResume = now;
    BK.refresh();
    if (BK.router.current().hash !== BK.home) BK.updateBadges(true);
  };

  function splitPid(route) {
    var m = /([?&])pid=([^&]*)(&?)/.exec(route);
    if (!m) return { route: route, pid: null };
    var pid = null;
    try { pid = decodeURIComponent(m[2]); } catch (e) { pid = m[2]; }
    return { route: route.slice(0, m.index) + (m[3] ? m[1] : '') + route.slice(m.index + m[0].length), pid: pid };
  }

  function otherProfile(pid) {
    if (!pid || !BK.profile || pid === BK.profile.id) return false;
    return BK.profiles.some(function (p) { return p.id === pid; });
  }

  BK.openRoute = function (route) {
    if (!route || route.charAt(0) !== '#') return;
    var s = splitPid(route);
    if (s.pid === null || (BK.profile && s.pid === BK.profile.id)) BK.go(s.route);
    else if (otherProfile(s.pid)) BK.switchProfile(s.pid, s.route);
    else BK.ui.toast(BK.t('Účet se nepodařilo přepnout.'));
  };

  BK.onRoute = function (route) { BK.openRoute(route); };

  window.addEventListener('online', function () {
    BK.ui.toast(BK.t('Připojení obnoveno'));
    if (BK.profile) BK.refresh();
  });

  window.addEventListener('offline', function () {
    BK.ui.toast(BK.t('Ztráta připojení!'));
  });

  function boot() {
    BK.ui.init();
    BK.loadSettings().then(function (s) {
      var theme = s.uiStyle === 'modern' ? BK.themes.forStyle('modern', s.theme) : s.theme;
      if (theme !== s.theme) BK.setSetting('theme', theme);
      BK.themes.apply(theme, { save: false });
      BK.setLanguage(s.language || 'en', { save: false, render: false });
      BK.native.insets().then(BK.onInsets, function () {});
      return Promise.all([BK.loadProfiles(), BK.native.launchRoute().catch(function () { return ''; })]);
    }).then(function (r) {
      var s = splitPid(typeof r[1] === 'string' && r[1].charAt(0) === '#' ? r[1] : '');
      if (s.pid === null || (BK.profile && s.pid === BK.profile.id)) return s.route;
      if (!otherProfile(s.pid)) return BK.home;
      return BK.native.switchProfile(s.pid).then(function (ok) {
        if (!ok) return BK.home;
        return Promise.all([BK.loadProfiles(), BK.loadSettings()]).then(function (r) {
          return r[0] && r[0].id === s.pid ? s.route : BK.home;
        });
      }, function () { return BK.home; });
    }).then(function (launch) {
      if (launch) location.replace(launch);
      else if (!location.hash || location.hash === '#' || location.hash === '#/') {
        var start = BK.setting('startScreen', BK.home);
        location.replace(typeof start === 'string' && start.charAt(0) === '#' ? start : BK.home);
      }
      BK.router.start();
      document.documentElement.classList.add('ready');
      if (BK.profile) startSession();
      if (BK.ios) return BK.native.call('pageReady');
    }).catch(function (e) {
      console.error(e);
      if (BK.ios) return BK.native.call('pageFailed');
      BK.router.start();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
