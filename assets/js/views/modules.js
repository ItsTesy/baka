(function () {
  'use strict';
  var BK = window.BK;
  var h = BK.util.h;
  var t = function (s, v) { return BK.t(s, v); };

  var LOOK = {
    dokumenty: ['dokumenty', 'file-description'],
    ankety: ['ankety', 'checkbox'],
    potvrzeni: ['potvrzeni', 'certificate'],
    vyukovezdroje: ['vyukove-zdroje', 'books'],
    akademie: ['akademie', 'player-play']
  };
  var DASH_LOOK = ['web', 'world'];
  var FAIL = 'Váš požadavek nelze nyní zpracovat. Zkuste to prosím později.';
  var busy = false;
  var dashKnown = null;

  var WORDS = {
    'Webové moduly': ['Web modules', 'Вебмодулі', 'Mô-đun web'],
    'Webový modul': ['Web module', 'Вебмодуль', 'Mô-đun web'],
    'Webová aplikace': ['Web application', 'Веб-застосунок', 'Ứng dụng web'],
    'Moduly školy': ['School modules', 'Модулі школи', 'Mô-đun của trường'],
    'Nabídka: {count}': ['Items: {count}', 'Пунктів: {count}', 'Mục: {count}'],
    'Modul už škola nenabízí.': ['The school no longer offers this module.', 'Школа більше не пропонує цей модуль.', 'Trường không còn cung cấp mô-đun này.'],
    'Otevírat v externím prohlížeči': ['Open in external browser', 'Відкривати в зовнішньому браузері', 'Mở bằng trình duyệt bên ngoài'],
    'Otevírám stránku…': ['Opening page…', 'Відкриваю сторінку…', 'Đang mở trang…'],
    'Otevřít v aplikaci': ['Open in app', 'Відкрити в застосунку', 'Mở trong ứng dụng']
  };
  var dict = BK.I18N_DICT = BK.I18N_DICT || {};
  Object.keys(WORDS).forEach(function (k) {
    if (!dict[k]) dict[k] = { en: WORDS[k][0], uk: WORDS[k][1], vi: WORDS[k][2] };
  });

  function key(w) {
    return String((w && w.IconId) || '').toLowerCase();
  }

  function look(w) {
    return LOOK[key(w)] || ['web', 'hexagon'];
  }

  function subs(w) {
    return (w && Array.isArray(w.SubMenu) ? w.SubMenu : []).filter(function (s) { return s && s.Url; });
  }

  function modulesOf(data) {
    return data && Array.isArray(data.WebModules) ? data.WebModules.filter(Boolean) : [];
  }

  function schoolBase() {
    var u = (BK.profile && BK.profile.url) || '';
    return String(u).replace(/\/+$/, '');
  }

  function relTarget(url) {
    var raw = String(url).trim();
    if (raw.startsWith('//')) raw = 'https:' + raw;
    if (/[\\\x00-\x1f]/.test(raw)) return null;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) return { rel: raw.replace(/^\/+/, '') };
    try {
      var link = new URL(raw);
      if (!/^https?:$/.test(link.protocol) || link.username || link.password) return null;
      var base = schoolBase();
      var school = base && new URL(base);
      if (!school || link.origin !== school.origin) return { direct: link.href };
      var root = school.pathname.replace(/\/+$/, '');
      var path = link.pathname;
      if (root && (path === root || path.startsWith(root + '/'))) path = path.slice(root.length);
      return { rel: path.replace(/^\/+/, '') + link.search + link.hash };
    } catch (e) { return null; }
  }

  function dashboardUrl() {
    var q = BK.Q.webmodule;
    return BK.api.peek(q.method, q.path, q.body).then(function (r) {
      if (r && r.data && r.data.Dashboard) return r;
      return BK.api.fetch(q);
    }).then(function (r) {
      var d = r && r.data && r.data.Dashboard;
      dashKnown = d && typeof d.Url === 'string' ? d.Url : null;
      return dashKnown || '';
    }, function () { return ''; });
  }

  function rememberDash() {
    var q = BK.Q.webmodule;
    return BK.api.peek(q.method, q.path, q.body).then(function (r) {
      var d = r && r.data && r.data.Dashboard;
      dashKnown = d && typeof d.Url === 'string' ? d.Url : null;
      return dashKnown;
    }, function () { return dashKnown; });
  }

  function external() {
    return BK.setting('modules.external', false) === true;
  }

  function launch(url, title, ext) {
    var p = (ext ? BK.native.openExternal(url) : BK.native.openWeb(url, title || ''));
    return p.then(function (r) {
      if (r === false || (r && r.ok === false)) throw new Error('launch');
      return true;
    });
  }

  function fail(text) {
    return BK.ui.dialog({ title: 'Chyba', body: text || FAIL, actions: [{ label: 'OK', value: true, kind: 'tertiary' }] });
  }

  function openWebModule(url, title, opts) {
    opts = opts || {};
    if (busy) return Promise.resolve(false);
    var ext = opts.external !== undefined ? !!opts.external : external();
    var base = schoolBase();
    var dash = url === null || url === undefined || String(url).trim() === '';
    var target = dash ? null : relTarget(url);
    if (!dash && !target) {
      fail();
      return Promise.resolve(false);
    }
    if (target && target.direct) {
      return launch(target.direct, title, ext).catch(function () {
        fail('K vykonání této akce není v zařízení vhodná aplikace');
        return false;
      });
    }
    if (!base) {
      fail();
      return Promise.resolve(false);
    }
    busy = true;
    var session = BK.session;
    var route = BK.router.token();
    function current() { return session === BK.session && route === BK.router.token(); }
    var hideToast = BK.ui.toast(t('Otevírám stránku…'), { ms: 8000 });
    if (opts.onBusy) opts.onBusy(true);
    var ret = dash ? dashboardUrl() : Promise.resolve(target.rel);
    return ret.then(function (returnUrl) {
      if (!current()) return false;
      if (dash && returnUrl) {
        var dashboard = relTarget(returnUrl);
        if (!dashboard) throw new Error('dashboard');
        if (dashboard.direct) return launch(dashboard.direct, title, ext);
        returnUrl = dashboard.rel;
      }
      return BK.api.get('/api/3/logintoken', { cache: false }).then(function (r) {
        if (!current()) return false;
        var token = typeof r.data === 'string' ? r.data : (r.body || '');
        token = String(token).replace(/"/g, '').trim();
        if (!token) throw new Error('token');
        var link = base + '/api/3/login/' + encodeURIComponent(token) +
          (returnUrl !== null && returnUrl !== undefined ? '?returnUrl=' + encodeURIComponent(returnUrl) : '');
        return launch(link, title, ext).catch(function () {
          var e = new Error('launch');
          e.noApp = true;
          throw e;
        });
      });
    }).finally(function () {
      busy = false;
      hideToast();
      if (opts.onBusy) opts.onBusy(false);
    }).catch(function (e) {
      if (!current()) return false;
      return fail(e && e.noApp ? 'K vykonání této akce není v zařízení vhodná aplikace' : FAIL).then(function () { return false; });
    });
  }

  function openWebDashboard(opts) {
    return openWebModule(null, t('Webová aplikace'), opts);
  }

  BK.openWebModule = openWebModule;
  BK.openWebDashboard = openWebDashboard;

  function drawerRow(panel, url) {
    var list = panel.querySelector('.drawer-list');
    if (typeof url !== 'string' || !list || !BK.user.data || list.querySelector('.drow-webapp')) return;
    var row = h('a', { class: 'drow drow-webapp', href: '#/moduly', onclick: function (e) {
      e.preventDefault();
      BK.ui.drawer.close();
      BK.go('#/moduly');
    } },
      BK.ui.miniTile({ gradient: DASH_LOOK[0], icon: DASH_LOOK[1] }),
      h('span', { class: 'drow-label' }, t('Webová aplikace')));
    list.insertBefore(row, list.firstChild);
  }

  var drawer = BK.ui && BK.ui.drawer;
  if (drawer && typeof drawer.render === 'function') {
    var baseRender = drawer.render;
    drawer.render = function (panel) {
      baseRender.apply(this, arguments);
      if (!BK.user.data) return;
      if (dashKnown !== null) drawerRow(panel, dashKnown);
      else rememberDash().then(function (u) { drawerRow(panel, u); });
    };
  }
  BK.events.on('user', function () { dashKnown = null; });
  BK.events.on('modules', function () { rememberDash(); });

  function lead(lk) {
    return h('span', { class: 'wm-tile wm-' + lk[0], style: { '--tile-fill': 'var(--tile-' + lk[0] + ')' } }, BK.ui.icon(lk[1], 24));
  }

  function setBusy(row) {
    return function (on) { row.classList.toggle('wm-busy', on); row.setAttribute('aria-busy', on ? 'true' : 'false'); };
  }

  function options(title, url) {
    var s = BK.ui.sheet({
      title: title,
      content: h('div', { class: 'pick-list' },
        BK.ui.row({ icon: 'device-mobile', title: t('Otevřít v aplikaci'), onClick: function () { s.close(); openWebModule(url, title, { external: false }); } }),
        BK.ui.row({ icon: 'external-link', title: t('Otevřít v prohlížeči'), onClick: function () { s.close(); openWebModule(url, title, { external: true }); } }))
    });
  }

  function moduleRow(o) {
    var r;
    var hold = null;
    var long = false;
    var touching = false;
    function held() {
      clearTimeout(hold);
      if (long) return;
      long = true;
      if (BK.native.haptic) BK.native.haptic('tick');
      options(o.title, o.url);
    }
    r = BK.ui.row({
      lead: lead(o.look),
      title: o.title,
      meta: o.meta || null,
      cls: 'wm-row',
      trailing: o.sub ? BK.ui.icon('chevron-right', 20, 'chev') : h('span', { class: 'wm-trail' }, BK.ui.icon('world', 20), h('span', { class: 'wm-spin' })),
      onClick: function () {
        if (long) { long = false; return; }
        if (o.sub) BK.go(o.sub);
        else openWebModule(o.url, o.title, { onBusy: setBusy(r) });
      }
    });
    if (!o.sub) {
      r.addEventListener('contextmenu', function (e) {
        e.preventDefault();
        if (touching || long) { held(); return; }
        options(o.title, o.url);
      });
      r.addEventListener('touchstart', function () {
        long = false;
        touching = true;
        clearTimeout(hold);
        hold = setTimeout(held, 550);
      }, { passive: true });
      ['touchend', 'touchmove', 'touchcancel'].forEach(function (ev) {
        r.addEventListener(ev, function () { clearTimeout(hold); touching = false; }, { passive: true });
      });
    }
    return r;
  }

  function dashRow(data) {
    var d = data && data.Dashboard;
    if (!d || typeof d.Url !== 'string') return null;
    return moduleRow({ look: DASH_LOOK, title: t('Webová aplikace'), url: d.Url });
  }

  function externalToggle() {
    return BK.ui.card(BK.ui.toggle({
      label: t('Otevírat v externím prohlížeči'),
      checked: external(),
      onChange: function (v) { BK.setSetting('modules.external', !!v); }
    }).el, { cls: 'wm-pref' });
  }

  function findByUrl(list, url) {
    for (var i = 0; i < list.length; i++) {
      if ((list[i].Url || '') === url) return i;
    }
    if (url === '') {
      for (var j = 0; j < list.length; j++) if (subs(list[j]).length) return j;
    }
    return -1;
  }

  function autoOpen(data, url) {
    var list = modulesOf(data);
    var i = findByUrl(list, url);
    if (i >= 0 && subs(list[i]).length) {
      BK.go('#/moduly/' + i, true);
      return;
    }
    var d = data && data.Dashboard;
    var title = i >= 0 ? (list[i].Name || t('Webový modul')) : (d && d.Url === url ? t('Webová aplikace') : '');
    if (url === '' && i < 0) {
      BK.go('#/moduly', true);
      return;
    }
    var target = i >= 0 ? (list[i].Url || null) : url;
    var route = BK.router.token();
    openWebModule(target, title).then(function (ok) {
      if (BK.router.token() !== route) return;
      if (ok) BK.back();
      else BK.go('#/moduly', true);
    });
  }

  BK.route('#/moduly', {
    title: 'Webové moduly',
    nav: 'web',
    cls: 'modules',
    render: function (el, params, query) {
      var pending = query && query.open !== undefined ? String(query.open) : null;
      BK.load(BK.Q.webmodule, function (data) {
        el.textContent = '';
        var list = modulesOf(data);
        var dash = dashRow(data);
        if (dash) el.appendChild(BK.ui.list([dash], { cls: 'list wm-list' }));
        el.appendChild(BK.ui.section('Moduly školy'));
        if (list.length) {
          el.appendChild(BK.ui.list(list.map(function (w, i) {
            var s = subs(w);
            var name = w.Name || t('Webový modul');
            if (s.length) return moduleRow({ look: look(w), title: name, meta: t('Nabídka: {count}', { count: s.length }), sub: '#/moduly/' + i });
            return moduleRow({ look: look(w), title: name, url: w.Url || null });
          }), { cls: 'list wm-list' }));
        } else {
          el.appendChild(h('div', { class: 'state' }, h('p', null, t('Žádné položky'))));
        }
        el.appendChild(externalToggle());
        if (pending !== null) {
          var p = pending;
          pending = null;
          autoOpen(data, p);
        }
      }, { el: el, skeleton: 'list' });
    }
  });

  BK.route('#/moduly/:idx', {
    title: function () { return 'Webový modul'; },
    cls: 'modules',
    render: function (el, params) {
      BK.load(BK.Q.webmodule, function (data) {
        el.textContent = '';
        var w = modulesOf(data)[Number(params.idx)];
        if (!w) {
          el.appendChild(h('div', { class: 'state' }, h('p', null, t('Modul už škola nenabízí.'))));
          return;
        }
        var name = w.Name || t('Webový modul');
        BK.ui.setTitle(name);
        var lk = look(w);
        var s = subs(w);
        if (BK.uiStyle.current() !== 'modern') el.appendChild(h('div', { class: 'wm-head' },
          h('span', { class: 'ti64 wm-big', style: { '--tile-fill': 'var(--tile-' + lk[0] + ')' } }, BK.ui.icon(lk[1], 36, 'tile-glyph')),
          h('span', { class: 'wm-head-name' }, name)));
        var rows = [];
        if (w.Url) rows.push(moduleRow({ look: lk, title: name, url: w.Url }));
        s.forEach(function (it) {
          rows.push(moduleRow({ look: lk, title: it.Name || name, url: it.Url }));
        });
        if (rows.length) el.appendChild(BK.ui.list(rows, { cls: 'list wm-list' }));
        else el.appendChild(h('div', { class: 'state' }, h('p', null, t('Žádné položky'))));
      }, { el: el, skeleton: 'list' });
    }
  });
})();
