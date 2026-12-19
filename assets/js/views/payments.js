(function () {
  'use strict';
  var BK = window.BK;
  var u = BK.util;
  var h = u.h;
  function t(s, v) { return BK.t(s, v); }

  var BASE = '/api/3/payments/';
  var PAGE = 15;
  var VER_STUDENT = '3.32.2';
  var VER_TEACHER = '3.42.0';

  var st = {
    cf: { search: '', sort: '', kind: 'all' },
    rp: { filter: 'NotCompletelyPaid', sort: 'asc', search: '' },
    cls: null,
    sub: 'docs',
    canceled: false,
    docs: { filter: 'All', sort: 'desc', search: '' },
    studs: { filter: 'All', sort: 'BySurname', search: '' },
    pres: { state: 'active', inactive: false, order: 'DueDateMaxDesc', search: '' }
  };

  var STATUS = {
    BeforeDueDate: ['Před splatností', '--accent'],
    NotPaid: ['Nesplaceno', '--danger'],
    Paid: ['Splaceno', '--ok'],
    PartiallyPaid: ['Částečně splaceno', '--warn']
  };

  function G(path) { return { method: 'GET', path: path, body: '' }; }

  function qs(pairs) {
    var out = pairs.filter(function (p) { return p[1] !== null && p[1] !== undefined; }).map(function (p) {
      return p[0] + '=' + encodeURIComponent(p[1]);
    });
    return out.length ? '?' + out.join('&') : '';
  }

  function num(v) {
    var n = Number(v);
    return isFinite(n) ? n : 0;
  }

  function money(v, signed) {
    var n = num(v);
    var whole = Math.abs(n - Math.round(n)) < 0.005;
    var s;
    try {
      s = new Intl.NumberFormat('cs-CZ', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }).format(Math.abs(n));
    } catch (e) {
      s = Math.abs(n).toFixed(whole ? 0 : 2).replace('.', ',');
    }
    var sign = n < 0 ? '-' : (signed && n > 0 ? '+' : '');
    return sign + s + ' ' + t('Kč');
  }

  function amt(v, o) {
    o = o || {};
    var n = num(v);
    var cls = 'pay-amt tnum';
    if (o.tone && n > 0) cls += ' pos';
    if ((o.tone || o.debt) && n < 0) cls += o.debt ? ' neg' : '';
    return h('span', { class: cls + (o.cls ? ' ' + o.cls : '') }, money(n, o.signed));
  }

  function cmpVer(a, b) {
    var x = String(a || '').split('.');
    var y = String(b || '').split('.');
    for (var i = 0; i < 3; i++) {
      var d = (parseInt(x[i], 10) || 0) - (parseInt(y[i], 10) || 0);
      if (d) return d;
    }
    return 0;
  }

  function isTeacherUi() {
    var r = BK.user.role();
    return !(r === 'student' || r === 'parent' || r === 'parents' || r === 'controller');
  }

  function right(name) { return BK.user.hasRight('Payments', name); }

  function tooOld(el) {
    el.textContent = '';
    el.appendChild(BK.ui.empty('alert-circle', t('Škola nemá nainstalovanou aktuální verzi systému. Prosím, obraťte se na školu.')));
  }

  function versionOk(el) {
    var need = isTeacherUi() ? VER_TEACHER : VER_STUDENT;
    var v = BK.profile && BK.profile.apiVersion;
    if (v) {
      if (cmpVer(v, need) >= 0) return true;
      tooOld(el);
      return false;
    }
    var token = BK.router.token();
    BK.api.peek('GET', BK.Q.apiInfo.path, '').then(function (p) {
      var pv = p && p.data && p.data.ApiVersion;
      if (pv && cmpVer(pv, need) < 0 && el.isConnected && token === BK.router.token()) tooOld(el);
    });
    return true;
  }

  function locked(el, text) {
    el.textContent = '';
    el.appendChild(BK.ui.empty('lock', t(text || 'Nemáte oprávnění k provedení této akce')));
  }

  function none(text) {
    return h('div', { class: 'state' }, h('p', null, t(text || 'Žádné položky')));
  }

  function access(el, family, rights) {
    if (!BK.user.hasModule('Payments')) {
      locked(el);
      return false;
    }
    if (!versionOk(el)) return false;
    if (family && (family === 'teacher') !== isTeacherUi()) {
      locked(el);
      return false;
    }
    for (var i = 0; i < (rights || []).length; i++) {
      if (!right(rights[i])) {
        locked(el);
        return false;
      }
    }
    return true;
  }

  function page(family, rights, fn) {
    return function (el, params, query) {
      refreshAction();
      if (!BK.user.data) {
        el.appendChild(BK.ui.skeleton('lines'));
        var token = BK.router.token();
        var on = function () {
          BK.events.off('user', on);
          if (token === BK.router.token()) BK.router.refresh();
        };
        BK.events.on('user', on);
        return function () { BK.events.off('user', on); };
      }
      if (!access(el, family, rights)) return;
      return fn(el, params || {}, query || {});
    };
  }

  function refreshAction() {
    BK.ui.setActions([{ icon: 'refresh', label: 'Obnovit', onClick: function () { BK.refresh(); } }]);
  }

  function fold(s) { return u.fold(s); }

  function feed(el, skel) {
    var gen = 0;
    var token = BK.router.token();
    var last = null;
    var cur = null;
    function alive(g) { return g === gen && token === BK.router.token(); }
    function fresh(r) {
      var off = !!(r.offline || r.fromCache);
      BK.events.emit('freshness', { ts: r.ts, offline: off, serverDown: off && navigator.onLine !== false, loading: false });
    }
    function draw(c, data, meta) {
      try {
        c.render(data, meta || {});
      } catch (e) {
        console.error(e);
        el.textContent = '';
        el.appendChild(BK.ui.errorState(e));
      }
    }
    function run() {
      if (!cur) return Promise.resolve();
      var g = gen;
      var c = cur;
      BK.events.emit('freshness', { loading: true });
      return BK.api.fetch(c.spec).then(function (r) {
        if (!alive(g)) return;
        if (r.body !== last) {
          last = r.body;
          draw(c, r.data, { offline: r.offline || r.fromCache });
        }
        fresh(r);
      }, function (err) {
        if (!alive(g)) return;
        var had = last !== null;
        var fb = c.fallback && !err.authRequired ? c.fallback(err) : Promise.resolve(null);
        return Promise.resolve(fb).then(function (res) {
          if (!alive(g)) return;
          if (res && !had) {
            last = '\u0000fallback';
            draw(c, res.data, { fallback: true });
            fresh({ ts: res.ts, offline: true });
            return;
          }
          BK.events.emit('freshness', { error: err, loading: false, stale: had });
          if (!had) {
            el.textContent = '';
            el.appendChild(BK.ui.errorState(err, function () { run(); }));
          } else if (!res && !err.bridge) {
            BK.ui.toast(BK.ui.errorText(err));
          }
        });
      });
    }
    function set(spec, render, fallback) {
      gen++;
      var g = gen;
      cur = { spec: spec, render: render, fallback: fallback };
      last = null;
      if (skel !== false && !el.firstChild) el.appendChild(BK.ui.skeleton(skel || 'list'));
      else el.classList.add('pay-dim');
      BK.api.peek(spec.method, spec.path, spec.body).then(function (p) {
        if (!alive(g)) return;
        el.classList.remove('pay-dim');
        if (p) {
          last = p.body;
          draw(cur, p.data, { fromCache: true });
          BK.events.emit('freshness', { ts: p.ts, loading: true });
        }
        return run().then(function () { el.classList.remove('pay-dim'); });
      });
    }
    function onRefresh() { run(); }
    BK.events.on('refresh', onRefresh);
    return { set: set, reload: run, off: function () { BK.events.off('refresh', onRefresh); } };
  }

  function peekData(spec) {
    return BK.api.peek(spec.method, spec.path, spec.body);
  }

  function searchBox(value, onChange, placeholder) {
    var input = h('input', { type: 'search', class: 'pay-search-input', placeholder: t(placeholder || 'Vyhledat'), enterkeyhint: 'search', autocomplete: 'off', 'aria-label': t(placeholder || 'Vyhledat') });
    input.value = value || '';
    var clear = h('button', { type: 'button', class: 'pay-search-x', 'aria-label': t('Vymazat'), hidden: !value, onclick: function () {
      input.value = '';
      clear.hidden = true;
      onChange('');
      input.focus();
    } }, BK.ui.icon('x', 18));
    var fire = u.debounce(function () { onChange(input.value.trim()); }, 400);
    input.addEventListener('input', function () {
      clear.hidden = !input.value;
      fire();
    });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') input.blur(); });
    return h('label', { class: 'pay-search' }, BK.ui.icon('search', 18), input, clear);
  }

  function pickSheet(title, options, value, onPick) {
    var s = BK.ui.sheet({
      title: title,
      content: h('div', { class: 'pick-list' }, options.map(function (o) {
        var on = o.id === value;
        return BK.ui.row({
          title: t(o.label),
          meta: o.meta ? t(o.meta) : null,
          active: on,
          trailing: on ? BK.ui.icon('check', 20, 'pick-check') : h('span'),
          onClick: function () {
            s.close();
            if (!on) onPick(o.id);
          }
        });
      }))
    });
  }

  function sortButton(title, options, value, onPick) {
    var cur = options.filter(function (o) { return o.id === value; })[0] || options[0];
    var modern = BK.uiStyle.current() === 'modern';
    var label = t(title) + ': ' + t(cur.label);
    return h('button', { type: 'button', class: modern ? 'pay-tool icon' : 'pay-tool', 'aria-label': label, title: modern ? label : null, onclick: function () { pickSheet(title, options, value, onPick); } },
      BK.ui.icon('arrows-sort', modern ? 22 : 18), modern ? null : h('span', null, t(cur.label)));
  }

  function filterButton(active, onClick) {
    return h('button', { type: 'button', class: 'pay-tool icon' + (active ? ' on' : ''), 'aria-label': t('Filtr'), title: t('Filtr'), onclick: onClick },
      BK.ui.icon('filter', 18), active ? h('span', { class: 'pay-tool-dot' }) : null);
  }

  function filterSheet(groups, defaults, onApply) {
    var vals = {};
    groups.forEach(function (g) { vals[g.key] = g.value; });
    var body = h('div', { class: 'pay-filter' });
    function draw() {
      body.textContent = '';
      groups.forEach(function (g) {
        body.appendChild(h('div', { class: 'pay-filter-h' }, t(g.label)));
        if (g.type === 'toggle') {
          var tg = BK.ui.toggle({ label: g.text, checked: !!vals[g.key], onChange: function (v) { vals[g.key] = v; } });
          body.appendChild(tg.el);
          return;
        }
        body.appendChild(h('div', { class: 'pick-list' }, g.options.map(function (o) {
          var on = vals[g.key] === o.id;
          return BK.ui.row({
            title: h('span', null, t(o.label), o.def ? h('span', { class: 'pay-def' }, t('výchozí')) : null),
            active: on,
            trailing: h('span', { class: 'pay-radio' + (on ? ' on' : '') }),
            onClick: function () {
              vals[g.key] = o.id;
              draw();
            }
          });
        })));
      });
    }
    draw();
    var s = BK.ui.sheet({
      title: 'Filtr',
      cls: 'pay-filter-sheet',
      content: body,
      actions: [
        BK.ui.button({ label: 'Použít', kind: 'primary', size: 'l', block: true, onClick: function () { s.close(); onApply(vals); } }),
        BK.ui.button({ label: 'Obnovit výchozí', kind: 'tertiary', onClick: function () {
          Object.keys(defaults).forEach(function (k) { vals[k] = defaults[k]; });
          draw();
        } })
      ]
    });
  }

  function chipRow(items) {
    if (!items.length) return null;
    return h('div', { class: 'chips pay-chips' }, items.map(function (c) {
      return BK.ui.chip({ label: c.label, onRemove: c.remove });
    }));
  }

  function monthHead(dateStr, balance) {
    var d = u.parseDay(dateStr);
    var now = new Date();
    var label;
    if (d && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) label = t('Tento měsíc');
    else if (d) {
      var m = u.fmtMonth(d);
      label = m.charAt(0).toUpperCase() + m.slice(1) + ' ' + d.getFullYear();
    } else label = '';
    return h('div', { class: 'pay-month' }, h('h3', null, label), amt(balance, { signed: true, cls: 'pay-month-sum' }));
  }

  function moneyRow(o) {
    var el = h(o.onClick ? 'button' : 'div', { type: o.onClick ? 'button' : null, class: 'row pay-row' + (o.meta || (o.tags && o.tags.length) ? ' two' : '') + (o.onClick ? ' tappable' : ''), onclick: o.onClick || null },
      o.lead || null,
      h('span', { class: 'pay-entry' },
        h('span', { class: 'row-text' },
          h('span', { class: 'row-title pay-title' }, o.title),
          o.meta ? h('span', { class: 'row-meta' }, o.meta) : null,
          o.tags && o.tags.length ? h('span', { class: 'pay-tags' }, o.tags) : null),
        h('span', { class: 'pay-trail' }, o.over ? h('span', { class: 'pay-over' }, o.over) : null, o.value, o.tag || null)),
      o.onClick ? BK.ui.icon('chevron-right', 20, 'chev') : null);
    return el;
  }

  function tableHead(cols) {
    return h('div', { class: 'pay-thead' }, cols.map(function (c, i) {
      return h('span', { class: i === cols.length - 1 ? 'r' : null }, t(c));
    }));
  }

  function statusTag(s) {
    var m = STATUS[s];
    return m ? BK.ui.tag(m[0], m[1]) : null;
  }

  function stat(label, value, cls) {
    return h('div', { class: 'pay-stat' + (cls ? ' ' + cls : '') }, h('span', { class: 'pay-k' }, t(label)), h('span', { class: 'pay-v tnum' }, value));
  }

  function bigBalance(label, v) {
    var n = num(v);
    return h('div', { class: 'pay-big-wrap' }, h('span', { class: 'pay-k' }, t(label)),
      h('span', { class: 'pay-big tnum' + (n < 0 ? ' neg' : '') }, money(n)));
  }

  function whoLine(name) {
    if (u.empty(name)) return null;
    return h('div', { class: 'pay-who' }, BK.ui.avatar(String(name).replace(/\s*\(.*\)\s*$/, ''), 24), h('span', null, name));
  }

  function studentHeader(name, icon) {
    var who = whoLine(name);
    if (BK.uiStyle.current() === 'modern') return who && h('div', { class: 'pay-sum-top' }, who);
    return h('div', { class: 'pay-sum-top' }, who, h('span', { class: 'pay-badge-ic' }, BK.ui.icon(icon, 22)));
  }

  function copyText(text) {
    var done = function () { BK.ui.toast(t('Zkopírováno do schránky')); };
    var legacy = function () {
      var ta = h('textarea', { class: 'pay-clip', readonly: true });
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      if (ok) done();
      else BK.ui.toast(t('Kopírování se nezdařilo'));
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, legacy);
    else legacy();
  }

  function kvCopy(label, value) {
    if (u.empty(value === null || value === undefined ? '' : String(value))) return null;
    var v = String(value).trim();
    var shown = /^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(v.replace(/\s+/g, '')) ? v.replace(/\s+/g, '').replace(/(.{4})(?=.)/g, '$1 ') : v;
    return h('div', { class: 'kv pay-kv' }, h('span', { class: 'k' }, t(label)), h('span', { class: 'v tnum' }, shown),
      h('button', { type: 'button', class: 'icon-btn pay-copy', 'aria-label': t('Kopírovat') + ': ' + t(label), title: t('Kopírovat'), onclick: function () { copyText(v); } }, BK.ui.icon('copy', 20)));
  }

  function kv(label, value) {
    if (value === null || value === undefined || value === '') return null;
    return h('div', { class: 'kv' }, h('span', { class: 'k' }, t(label)), h('span', { class: 'v' }, value));
  }

  function ibanOf(acc) {
    var s = String(acc || '').replace(/\s+/g, '').toUpperCase();
    if (/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)) return s;
    var m = /^(?:(\d{1,6})-)?(\d{2,10})\/(\d{4})$/.exec(s);
    if (!m) return null;
    var bban = m[3] + ('000000' + (m[1] || '')).slice(-6) + ('0000000000' + m[2]).slice(-10);
    var digits = bban + '123500';
    var rem = 0;
    for (var i = 0; i < digits.length; i++) rem = (rem * 10 + (digits.charCodeAt(i) - 48)) % 97;
    var check = 98 - rem;
    return 'CZ' + (check < 10 ? '0' : '') + check + bban;
  }

  function spaydVal(s) {
    return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\*/g, '%2A').replace(/[^\x20-\x7e]/g, '');
  }

  function spayd(p) {
    var acc = ibanOf(p.account);
    if (!acc) return null;
    var parts = ['SPD', '1.0', 'ACC:' + acc];
    if (num(p.amount) > 0) parts.push('AM:' + num(p.amount).toFixed(2));
    parts.push('CC:CZK');
    if (p.vs !== null && p.vs !== undefined && p.vs !== '') parts.push('X-VS:' + String(p.vs).replace(/\D/g, '').slice(0, 10));
    if (p.ss !== null && p.ss !== undefined && p.ss !== '') parts.push('X-SS:' + String(p.ss).replace(/\D/g, '').slice(0, 10));
    if (!u.empty(p.message)) parts.push('MSG:' + spaydVal(p.message).slice(0, 60));
    return parts.join('*') + '*';
  }

  var QR = (function () {
    var ECC = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
    var BLOCKS = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];

    function rawModules(ver) {
      var r = (16 * ver + 128) * ver + 64;
      if (ver >= 2) {
        var na = Math.floor(ver / 7) + 2;
        r -= (25 * na - 10) * na - 55;
        if (ver >= 7) r -= 36;
      }
      return r;
    }

    function dataCodewords(ver) { return Math.floor(rawModules(ver) / 8) - ECC[ver] * BLOCKS[ver]; }

    function mul(x, y) {
      var z = 0;
      for (var i = 7; i >= 0; i--) {
        z = (z << 1) ^ ((z >>> 7) * 0x11d);
        z ^= ((y >>> i) & 1) * x;
      }
      return z & 0xff;
    }

    function divisor(deg) {
      var r = [];
      for (var i = 0; i < deg - 1; i++) r.push(0);
      r.push(1);
      var root = 1;
      for (i = 0; i < deg; i++) {
        for (var j = 0; j < r.length; j++) {
          r[j] = mul(r[j], root);
          if (j + 1 < r.length) r[j] ^= r[j + 1];
        }
        root = mul(root, 2);
      }
      return r;
    }

    function remainder(data, div) {
      var r = div.map(function () { return 0; });
      data.forEach(function (b) {
        var f = b ^ r.shift();
        r.push(0);
        div.forEach(function (c, i) { r[i] ^= mul(c, f); });
      });
      return r;
    }

    function encode(text) {
      var bytes = [];
      var utf = unescape(encodeURIComponent(text));
      for (var i = 0; i < utf.length; i++) bytes.push(utf.charCodeAt(i));
      var ver = 1;
      for (; ver <= 40; ver++) {
        var cc = ver <= 9 ? 8 : 16;
        if (4 + cc + bytes.length * 8 <= dataCodewords(ver) * 8) break;
      }
      if (ver > 40) return null;
      var bits = [];
      function put(v, n) { for (var k = n - 1; k >= 0; k--) bits.push((v >>> k) & 1); }
      put(4, 4);
      put(bytes.length, ver <= 9 ? 8 : 16);
      bytes.forEach(function (b) { put(b, 8); });
      var cap = dataCodewords(ver) * 8;
      put(0, Math.min(4, cap - bits.length));
      put(0, (8 - bits.length % 8) % 8);
      for (var pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) put(pad, 8);
      var data = [];
      for (i = 0; i < bits.length; i += 8) {
        var b = 0;
        for (var j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
        data.push(b);
      }
      var nb = BLOCKS[ver];
      var el = ECC[ver];
      var raw = Math.floor(rawModules(ver) / 8);
      var nShort = nb - raw % nb;
      var shortLen = Math.floor(raw / nb);
      var div = divisor(el);
      var blocks = [];
      for (i = 0, j = 0; i < nb; i++) {
        var dat = data.slice(j, j + shortLen - el + (i < nShort ? 0 : 1));
        j += dat.length;
        var ecc = remainder(dat, div);
        if (i < nShort) dat.push(0);
        blocks.push(dat.concat(ecc));
      }
      var all = [];
      for (i = 0; i < blocks[0].length; i++) {
        for (j = 0; j < blocks.length; j++) {
          if (i !== shortLen - el || j >= nShort) all.push(blocks[j][i]);
        }
      }
      return draw(ver, all);
    }

    function draw(ver, data) {
      var size = ver * 4 + 17;
      var mod = [];
      var fn = [];
      for (var y = 0; y < size; y++) {
        mod.push(new Array(size).fill(false));
        fn.push(new Array(size).fill(false));
      }
      function set(x, y, v) { mod[y][x] = v; fn[y][x] = true; }
      for (var i = 0; i < size; i++) {
        set(6, i, i % 2 === 0);
        set(i, 6, i % 2 === 0);
      }
      [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (c) {
        for (var dy = -4; dy <= 4; dy++) {
          for (var dx = -4; dx <= 4; dx++) {
            var d = Math.max(Math.abs(dx), Math.abs(dy));
            var xx = c[0] + dx;
            var yy = c[1] + dy;
            if (xx >= 0 && xx < size && yy >= 0 && yy < size) set(xx, yy, d !== 2 && d !== 4);
          }
        }
      });
      if (ver > 1) {
        var na = Math.floor(ver / 7) + 2;
        var step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2;
        var pos = [6];
        for (var p = size - 7; pos.length < na; p -= step) pos.splice(1, 0, p);
        pos.forEach(function (a, ai) {
          pos.forEach(function (b, bi) {
            if ((ai === 0 && bi === 0) || (ai === 0 && bi === na - 1) || (ai === na - 1 && bi === 0)) return;
            for (var dy = -2; dy <= 2; dy++) {
              for (var dx = -2; dx <= 2; dx++) set(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
            }
          });
        });
      }
      function format(mask) {
        var d = mask;
        var rem = d;
        for (var k = 0; k < 10; k++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
        var bits = ((d << 10) | rem) ^ 0x5412;
        var bit = function (n) { return ((bits >>> n) & 1) !== 0; };
        for (k = 0; k <= 5; k++) set(8, k, bit(k));
        set(8, 7, bit(6));
        set(8, 8, bit(7));
        set(7, 8, bit(8));
        for (k = 9; k < 15; k++) set(14 - k, 8, bit(k));
        for (k = 0; k < 8; k++) set(size - 1 - k, 8, bit(k));
        for (k = 8; k < 15; k++) set(8, size - 15 + k, bit(k));
        set(8, size - 8, true);
      }
      format(0);
      if (ver >= 7) {
        var rem = ver;
        for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
        var vb = (ver << 12) | rem;
        for (i = 0; i < 18; i++) {
          var bit = ((vb >>> i) & 1) !== 0;
          var a = size - 11 + i % 3;
          var b = Math.floor(i / 3);
          set(a, b, bit);
          set(b, a, bit);
        }
      }
      var n = 0;
      for (var right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (var v = 0; v < size; v++) {
          for (var j = 0; j < 2; j++) {
            var x = right - j;
            var up = ((right + 1) & 2) === 0;
            var yy = up ? size - 1 - v : v;
            if (!fn[yy][x] && n < data.length * 8) {
              mod[yy][x] = ((data[n >>> 3] >>> (7 - (n & 7))) & 1) !== 0;
              n++;
            }
          }
        }
      }
      function invert(mask, x, y) {
        switch (mask) {
          case 0: return (x + y) % 2 === 0;
          case 1: return y % 2 === 0;
          case 2: return x % 3 === 0;
          case 3: return (x + y) % 3 === 0;
          case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
          case 5: return x * y % 2 + x * y % 3 === 0;
          case 6: return (x * y % 2 + x * y % 3) % 2 === 0;
          default: return ((x + y) % 2 + x * y % 3) % 2 === 0;
        }
      }
      function apply(mask) {
        for (var y = 0; y < size; y++) {
          for (var x = 0; x < size; x++) if (!fn[y][x] && invert(mask, x, y)) mod[y][x] = !mod[y][x];
        }
      }
      function penalty() {
        var s = 0;
        var dark = 0;
        for (var a = 0; a < size; a++) {
          var rr = 1;
          var rc = 1;
          for (var b = 1; b < size; b++) {
            if (mod[a][b] === mod[a][b - 1]) { rr++; if (rr === 5) s += 3; else if (rr > 5) s++; } else rr = 1;
            if (mod[b][a] === mod[b - 1][a]) { rc++; if (rc === 5) s += 3; else if (rc > 5) s++; } else rc = 1;
          }
        }
        for (var y = 0; y < size; y++) {
          for (var x = 0; x < size; x++) {
            if (mod[y][x]) dark++;
            if (x < size - 1 && y < size - 1) {
              var c = mod[y][x];
              if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) s += 3;
            }
          }
        }
        var total = size * size;
        s += Math.floor(Math.abs(dark * 20 - total * 10) / total) * 10;
        return s;
      }
      var best = 0;
      var bestScore = Infinity;
      for (var m = 0; m < 8; m++) {
        apply(m);
        format(m);
        var sc = penalty();
        if (sc < bestScore) {
          bestScore = sc;
          best = m;
        }
        apply(m);
      }
      apply(best);
      format(best);
      return mod;
    }

    function svg(text) {
      var m = encode(text);
      if (!m) return null;
      var NS = 'http://www.w3.org/2000/svg';
      var size = m.length;
      var q = 4;
      var el = document.createElementNS(NS, 'svg');
      el.setAttribute('viewBox', '0 0 ' + (size + q * 2) + ' ' + (size + q * 2));
      el.setAttribute('shape-rendering', 'crispEdges');
      el.setAttribute('role', 'img');
      el.setAttribute('aria-label', t('QR platba'));
      var bg = document.createElementNS(NS, 'rect');
      bg.setAttribute('width', '100%');
      bg.setAttribute('height', '100%');
      bg.setAttribute('fill', '#fff');
      el.appendChild(bg);
      var d = '';
      for (var y = 0; y < size; y++) {
        for (var x = 0; x < size; x++) if (m[y][x]) d += 'M' + (x + q) + ' ' + (y + q) + 'h1v1h-1z';
      }
      var path = document.createElementNS(NS, 'path');
      path.setAttribute('d', d);
      path.setAttribute('fill', '#000');
      el.appendChild(path);
      return el;
    }

    return { encode: encode, svg: svg };
  })();

  BK.payQr = QR;

  var basePrefetch = BK.Q.prefetchList;
  BK.Q.prefetchList = function () {
    var list = basePrefetch.apply(this, arguments);
    try {
      if (!BK.user.data || !BK.user.hasModule('Payments')) return list;
      var teacher = isTeacherUi();
      var v = BK.profile && BK.profile.apiVersion;
      var old = v && cmpVer(v, teacher ? VER_TEACHER : VER_STUDENT) < 0;
      if (!teacher && !old) return list;
      list = list.filter(function (q) { return !(q && String(q.path).indexOf(BASE) === 0); });
      if (old) return list;
      if (right('ClassFundEnabled')) list.push(G(BASE + 'classfund/teacher/summary?studentAccountStatusFilter=Active'));
      if (right('RegularPaymentsEnabled')) list.push(G(BASE + 'regularpayments/teacher/prescriptions?filterByName=&filterByState=Active&orderBy=DueDateMaxDesc'));
    } catch (e) { console.error(e); }
    return list;
  };

  function shareText(p, code) {
    var lines = [];
    if (p.title) lines.push(p.title);
    if (p.account) lines.push(t('Bankovní účet') + ': ' + p.account);
    if (p.vs !== null && p.vs !== undefined) lines.push(t('Variabilní symbol') + ': ' + p.vs);
    if (p.ss !== null && p.ss !== undefined) lines.push(t('Specifický symbol') + ': ' + p.ss);
    if (num(p.amount) > 0) lines.push(t('Částka') + ': ' + money(p.amount));
    if (!u.empty(p.message)) lines.push(t('Zpráva pro příjemce') + ': ' + p.message);
    if (code) lines.push('', code);
    return lines.join('\n');
  }

  function qrBlob(code) {
    var m = QR.encode(code);
    if (!m) return Promise.resolve(null);
    var q = 4;
    var px = 12;
    var n = (m.length + q * 2) * px;
    var c = document.createElement('canvas');
    c.width = n;
    c.height = n;
    var g = c.getContext('2d');
    if (!g) return Promise.resolve(null);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, n, n);
    g.fillStyle = '#000';
    for (var y = 0; y < m.length; y++) {
      for (var x = 0; x < m.length; x++) if (m[y][x]) g.fillRect((x + q) * px, (y + q) * px, px, px);
    }
    return new Promise(function (res) {
      if (c.toBlob) c.toBlob(function (b) { res(b); }, 'image/png');
      else res(null);
    });
  }

  function shareQr(p, code) {
    var text = shareText(p, code);
    var fallback = function () {
      return BK.native.share(text).catch(function () { copyText(code); });
    };
    if (!navigator.share || !navigator.canShare || typeof File !== 'function') return fallback();
    return qrBlob(code).then(function (b) {
      if (!b) return fallback();
      var file = new File([b], 'qr_code.png', { type: 'image/png' });
      var data = { files: [file], title: t('QR platba'), text: text };
      if (!navigator.canShare(data)) return fallback();
      return navigator.share(data).catch(function (e) {
        if (e && e.name === 'AbortError') return null;
        return fallback();
      });
    }, fallback);
  }

  function qrCard(p) {
    var code = spayd(p);
    if (!code) return null;
    var img = QR.svg(code);
    var open = function () {
      var big = QR.svg(code);
      BK.ui.sheet({
        title: 'QR platba',
        cls: 'pay-qr-sheet',
        content: [h('div', { class: 'pay-qr big' }, big)]
      });
    };
    return BK.ui.card([
      h('h3', { class: 'pay-card-h' }, t('QR platba')),
      h('button', { type: 'button', class: 'pay-qr', 'aria-label': t('Zvětšit QR kód'), onclick: open }, img),
      h('div', { class: 'pay-qr-actions' },
        BK.ui.button({ label: 'Použít v telefonu', kind: 'secondary', icon: 'share', onClick: function () { shareQr(p, code); } }),
        BK.ui.button({ label: 'Kopírovat', kind: 'tertiary', icon: 'copy', onClick: function () { copyText(shareText(p, code)); } }))
    ], { cls: 'pay-qr-card' });
  }

  function mainRender(el, params, query) {
    var teacher = isTeacherUi();
    var tabsOn = { cf: right('ClassFundEnabled'), rp: right('RegularPaymentsEnabled') };
    if (!tabsOn.cf && !tabsOn.rp) {
      locked(el);
      return;
    }
    var tab = query.tab === 'pravidelne' && tabsOn.rp ? 'rp' : (tabsOn.cf ? 'cf' : 'rp');
    if (query.tab === 'fond' && tabsOn.cf) tab = 'cf';
    if (tabsOn.cf && tabsOn.rp) {
      function href(id) { return '#/platby?tab=' + (id === 'rp' ? 'pravidelne' : 'fond'); }
      function go(id) { BK.go(href(id), true); }
      function link(id, label) {
        var active = tab === id;
        return h('a', { class: 'seg-btn' + (active ? ' on' : ''), href: href(id), 'aria-current': active ? 'page' : null,
          onclick: function (e) { e.preventDefault(); if (!active) go(id); } }, t(label));
      }
      el.appendChild(h('nav', { class: 'seg pill pay-seg', 'aria-label': t('Platby') },
        link('cf', 'Třídní fond'), link('rp', 'Pravidelné platby')));
      BK.ui.swipe(el, function (dir) {
        if (dir > 0 && tab === 'cf') go('rp');
        if (dir < 0 && tab === 'rp') go('cf');
      });
    }
    var box = h('div', { class: 'pay-tab' });
    el.appendChild(box);
    var offs = [];
    if (teacher) {
      if (tab === 'cf') teacherFund(box, offs);
      else teacherRegular(box, offs);
    } else if (tab === 'cf') studentFund(box, offs);
    else studentRegular(box, offs);
    return function () { offs.forEach(function (f) { f(); }); };
  }

  function studentFund(box, offs) {
    var sumBox = h('div', { class: 'pay-block' });
    box.appendChild(sumBox);
    BK.load(BK.Q.classfundSummary, function (d) {
      d = d || {};
      sumBox.textContent = '';
      var spent = num(d.Spent);
      sumBox.appendChild(BK.ui.card([
        studentHeader(d.StudentNameWithClass, 'wallet'),
        bigBalance('Zůstatek', d.Balance),
        h('div', { class: 'pay-stats one' }, stat('Celkem utraceno', money(Math.abs(spent)))),
        right('ClassFundPaymentsEnabled') ? BK.ui.button({ label: 'Vložit peníze', kind: BK.uiStyle.current() === 'modern' ? 'tertiary' : 'primary', icon: 'plus', block: true, onClick: function () { BK.go('#/platby/vklad'); } }) : null
      ], { cls: 'pay-sum' }));
    }, { el: sumBox, skeleton: 'lines' });

    if (!right('ShowClassFundDetails')) return;
    var chips = h('div', { class: 'chips pay-chips' });
    var tools = h('div', { class: 'pay-tools' });
    var listBox = h('div', { class: 'pay-block' });
    box.append(chips, tools, listBox);
    var f = feed(listBox);
    offs.push(f.off);
    var lastData = null;
    var lastMeta = null;
    var SORTS = [{ id: '', label: 'Pořadí školy' }, { id: 'asc', label: 'Od nejstarších' }, { id: 'desc', label: 'Od nejnovějších' }];
    var KINDS = [{ id: 'all', label: 'Vše' }, { id: 'in', label: 'Příjmy' }, { id: 'out', label: 'Výdaje' }];
    function drawChips() {
      chips.textContent = '';
      KINDS.forEach(function (k) {
        chips.appendChild(BK.ui.chip({ label: k.label, selected: st.cf.kind === k.id, onClick: function () {
          if (st.cf.kind === k.id) return;
          st.cf.kind = k.id;
          drawChips();
          if (lastData) render(lastData, lastMeta);
        } }));
      });
    }
    function byKind(months) {
      if (st.cf.kind === 'all') return months;
      return months.map(function (m) {
        var items = (m.Items || []).filter(function (it) {
          var a = num(it.Amount);
          return st.cf.kind === 'in' ? a > 0 : a < 0;
        });
        return { Date: m.Date, MonthlyBalance: m.MonthlyBalance, Items: items };
      }).filter(function (m) { return m.Items.length; });
    }
    function drawTools() {
      tools.textContent = '';
      tools.append(searchBox(st.cf.search, function (v) { st.cf.search = v; load(); }, 'Hledat v pohybech'),
        sortButton('Řazení', SORTS, st.cf.sort, function (v) { st.cf.sort = v; drawTools(); load(); }));
    }
    function clientShape(data) {
      var months = (data && data.MonthlyData) || [];
      var q = fold(st.cf.search);
      months = months.map(function (m) {
        var items = (m.Items || []).filter(function (it) { return !q || fold(it.Description).indexOf(q) >= 0; });
        if (st.cf.sort) {
          items = items.slice().sort(function (a, b) {
            var x = String(a.Date || '');
            var y = String(b.Date || '');
            return st.cf.sort === 'asc' ? (x < y ? -1 : x > y ? 1 : 0) : (x < y ? 1 : x > y ? -1 : 0);
          });
        }
        return { Date: m.Date, MonthlyBalance: m.MonthlyBalance, Items: items };
      }).filter(function (m) { return m.Items.length || !q; });
      if (st.cf.sort) {
        months.sort(function (a, b) {
          var x = String(a.Date || '');
          var y = String(b.Date || '');
          return st.cf.sort === 'asc' ? (x < y ? -1 : 1) : (x < y ? 1 : -1);
        });
      }
      return { MonthlyData: months };
    }
    function render(data, meta) {
      lastData = data;
      lastMeta = meta;
      if (meta && meta.fallback) data = clientShape(data);
      listBox.textContent = '';
      var months = byKind((data && data.MonthlyData) || []);
      if (!months.length) {
        listBox.appendChild(none(st.cf.search || st.cf.kind !== 'all' ? 'Nic nenalezeno' : null));
        return;
      }
      months.forEach(function (m) {
        listBox.appendChild(monthHead(m.Date, m.MonthlyBalance));
        var items = m.Items || [];
        listBox.appendChild(BK.ui.list(items.length ? items.map(function (it) {
          return moneyRow({
            title: u.empty(it.Description) ? t('Bez popisu') : it.Description,
            meta: u.fmtDate(it.Date),
            value: amt(it.Amount, { signed: true, tone: true })
          });
        }) : [h('div', { class: 'pay-none' }, t('Žádné položky'))], { cls: 'list pay-list' }));
      });
    }
    function load() {
      var spec = G(BASE + 'classfund' + qs([['search', st.cf.search || null], ['sort', st.cf.sort || null]]));
      var isBase = !st.cf.search && !st.cf.sort;
      f.set(spec, render, isBase ? null : function () {
        return peekData(BK.Q.classfund).then(function (p) { return p ? { data: p.data, ts: p.ts } : null; });
      });
    }
    drawChips();
    drawTools();
    load();
  }

  function studentRegular(box, offs) {
    var sumBox = h('div', { class: 'pay-block' });
    box.appendChild(sumBox);
    BK.load(BK.Q.regularSummary, function (d) {
      d = d || {};
      sumBox.textContent = '';
      sumBox.appendChild(BK.ui.card([
        studentHeader(d.StudentNameWithClass, 'calendar-event'),
        bigBalance('Aktuální stav', d.Balance),
        h('div', { class: 'pay-stats' }, stat('Splaceno', money(d.Paid)), stat('Předepsáno', money(d.AmountScheduled)))
      ], { cls: 'pay-sum' }));
    }, { el: sumBox, skeleton: 'lines' });

    var chips = h('div', { class: 'chips pay-chips' });
    var tools = h('div', { class: 'pay-tools' });
    var listBox = h('div', { class: 'pay-block' });
    box.append(chips, tools, listBox);
    var f = feed(listBox);
    offs.push(f.off);
    var obs = null;
    offs.push(function () { if (obs) obs.disconnect(); });
    var FILTERS = [{ id: 'NotCompletelyPaid', label: 'Nesplaceno' }, { id: 'Paid', label: 'Splaceno' }, { id: 'All', label: 'Vše' }];
    var SORTS = [{ id: 'asc', label: 'Od nejstarších' }, { id: 'desc', label: 'Od nejnovějších' }];
    function drawChips() {
      chips.textContent = '';
      FILTERS.forEach(function (fl) {
        chips.appendChild(BK.ui.chip({ label: fl.label, selected: st.rp.filter === fl.id, onClick: function () {
          if (st.rp.filter === fl.id) return;
          st.rp.filter = fl.id;
          drawChips();
          load();
        } }));
      });
    }
    function drawTools() {
      tools.textContent = '';
      tools.append(searchBox(st.rp.search, function (v) { st.rp.search = v; load(); }, 'Hledat platbu'),
        sortButton('Řazení', SORTS, st.rp.sort, function (v) { st.rp.sort = v; drawTools(); load(); }));
    }
    function spec(page) {
      return G(BASE + 'regularpayments' + qs([['filter', st.rp.filter], ['pageNumber', page], ['pageSize', PAGE], ['search', st.rp.search || null], ['sort', st.rp.sort]]));
    }
    function matches(p) {
      if (st.rp.filter === 'Paid' && p.Status !== 'Paid') return false;
      if (st.rp.filter === 'NotCompletelyPaid' && p.Status === 'Paid') return false;
      var q = fold(st.rp.search);
      return !q || fold(p.Title).indexOf(q) >= 0;
    }
    function row(p) {
      var paid = p.Status === 'Paid';
      return moneyRow({
        title: u.empty(p.Title) ? t('Bez názvu') : p.Title,
        meta: t('Zaplatit do {date}', { date: u.fmtDate(p.DueDate) }),
        over: p.Status === 'PartiallyPaid' ? t('doplatit') : null,
        value: amt(paid ? p.OriginalAmount : p.Amount),
        tag: statusTag(p.Status),
        onClick: function () { BK.go('#/platby/platba/' + u.enc(p.PaymentId)); }
      });
    }
    function render(data, meta) {
      if (obs) obs.disconnect();
      listBox.textContent = '';
      var list = (data && data.Payments) || [];
      var fallback = meta && meta.fallback;
      if (fallback) {
        list = list.filter(matches).sort(function (a, b) {
          var x = String(a.DueDate || '');
          var y = String(b.DueDate || '');
          return (x < y ? -1 : x > y ? 1 : 0) * (st.rp.sort === 'desc' ? -1 : 1);
        });
      }
      if (!list.length) {
        listBox.appendChild(none(st.rp.search ? 'Nic nenalezeno' : null));
        return;
      }
      var seen = {};
      var card = BK.ui.list([], { cls: 'list pay-list' });
      function add(items) {
        items.forEach(function (p) {
          if (seen[p.PaymentId]) return;
          seen[p.PaymentId] = true;
          card.appendChild(row(p));
        });
      }
      add(list);
      listBox.appendChild(card);
      if (fallback || list.length < PAGE) return;
      var page = 1;
      var busy = false;
      var more = BK.ui.button({ label: 'Načíst další', kind: 'tertiary', onClick: next });
      var foot = h('div', { class: 'pay-more' }, more);
      listBox.appendChild(foot);
      var token = BK.router.token();
      function next() {
        if (busy) return;
        busy = true;
        more.disabled = true;
        more.classList.add('busy');
        BK.api.fetch(spec(page + 1)).then(function (r) {
          if (token !== BK.router.token() || !foot.isConnected) return;
          var items = (r.data && r.data.Payments) || [];
          page++;
          add(items);
          busy = false;
          more.disabled = false;
          more.classList.remove('busy');
          if (items.length < PAGE) {
            if (obs) obs.disconnect();
            foot.remove();
          }
        }, function (err) {
          busy = false;
          more.disabled = false;
          more.classList.remove('busy');
          if (obs) obs.disconnect();
          BK.ui.toast(BK.ui.errorText(err));
        });
      }
      if (window.IntersectionObserver) {
        obs = new IntersectionObserver(function (en) { if (en[0] && en[0].isIntersecting) next(); }, { rootMargin: '200px' });
        obs.observe(foot);
      }
    }
    function load() {
      f.set(spec(1), render, function () {
        return peekData(BK.Q.regularPayments(1)).then(function (p) {
          if (p) return { data: p.data, ts: p.ts };
          var def = G(BASE + 'regularpayments' + qs([['filter', 'NotCompletelyPaid'], ['pageNumber', 1], ['pageSize', PAGE], ['sort', 'asc']]));
          return peekData(def).then(function (q) { return q ? { data: q.data, ts: q.ts } : null; });
        });
      });
    }
    drawChips();
    drawTools();
    load();
  }

  function paymentDetail(el, params) {
    BK.load(G(BASE + 'regularpayments/detail/' + u.enc(params.id)), function (d) {
      d = d || {};
      el.textContent = '';
      var partial = d.Status === 'PartiallyPaid';
      var paid = d.Status === 'Paid';
      el.appendChild(BK.ui.card([
        h('div', { class: 'pay-head' }, h('h2', { class: 'pay-h2' }, u.empty(d.Title) ? t('Bez názvu') : d.Title), statusTag(d.Status)),
        h('div', { class: 'pay-big-wrap' }, h('span', { class: 'pay-k' }, t(paid ? 'Předepsaná platba' : 'K úhradě')),
          h('span', { class: 'pay-big tnum' }, money(paid ? d.OriginalAmount : d.Amount),
            partial ? h('span', { class: 'pay-of' }, ' ' + t('z') + ' ' + money(d.OriginalAmount) + ' ' + t('celkem')) : null)),
        h('div', { class: 'kv-list' }, kv('Zaplatit do', u.fmtDate(d.DueDate)), !paid ? kv('Předepsaná platba', money(d.OriginalAmount)) : null)
      ], { cls: 'pay-detail' }));
      var p = { title: d.Title, account: d.BankAccount, vs: d.VariableSymbol, ss: d.SpecificSymbol, amount: d.Amount, message: d.Message };
      var rows = [kvCopy('Bankovní účet', d.BankAccount), kvCopy('Variabilní symbol', d.VariableSymbol), kvCopy('Specifický symbol', d.SpecificSymbol),
        !paid ? kvCopy('Částka', num(d.Amount).toFixed(2).replace('.', ',')) : null, kvCopy('Zpráva pro příjemce', d.Message)].filter(Boolean);
      if (rows.length) el.appendChild(BK.ui.card([h('h3', { class: 'pay-card-h' }, t('Platební údaje')), h('div', { class: 'kv-list' }, rows)]));
      var qr = !paid && !u.empty(d.BankAccount) && num(d.Amount) > 0 ? qrCard(p) : null;
      if (qr) el.appendChild(qr);
    }, { el: el, skeleton: 'lines' });
  }

  function depositPage(el) {
    if (!right('ClassFundPaymentsEnabled')) {
      locked(el);
      return;
    }
    BK.load(BK.Q.classfundInfo, function (d) {
      d = d || {};
      el.textContent = '';
      el.appendChild(BK.ui.card([
        h('p', { class: 'pay-lead' }, t('Pro platbu do třídního fondu použijte následující platební údaje. Případně můžete uložit QR kód do telefonu a poté nahrát do vašeho mobilního bankovnictví nebo ho přímo naskenovat v bankovní aplikaci na jiném zařízení.')),
        u.empty(d.Instructions) ? null : h('div', { class: 'pay-instr' }, BK.ui.text(d.Instructions))
      ]));
      var rows = [kvCopy('Bankovní účet', d.BankAccount), kvCopy('Variabilní symbol', d.VariableSymbol), kvCopy('Specifický symbol', d.SpecificSymbol),
        num(d.Amount) > 0 ? kvCopy('Částka', num(d.Amount).toFixed(2).replace('.', ',')) : null, kvCopy('Zpráva pro příjemce', d.Message)].filter(Boolean);
      el.appendChild(BK.ui.card([h('h3', { class: 'pay-card-h' }, t('Platební údaje')), rows.length ? h('div', { class: 'kv-list' }, rows) : none()]));
      var qr = u.empty(d.BankAccount) ? null : qrCard({ title: t('Třídní fond'), account: d.BankAccount, vs: d.VariableSymbol, ss: d.SpecificSymbol, amount: d.Amount, message: d.Message });
      if (qr) el.appendChild(qr);
    }, { el: el, skeleton: 'lines' });
  }

  function statusFilter() { return st.canceled ? 'All' : 'Active'; }

  function canceledTag(s, label) {
    return s === 'Canceled' ? BK.ui.tag(label || 'Zrušený', '--text-3') : null;
  }

  function teacherFund(box, offs) {
    var selBox = h('div', { class: 'pay-block' });
    var subBox = h('div', { class: 'pay-block pay-sub' });
    box.append(selBox, subBox);
    var sf = feed(selBox, 'lines');
    offs.push(sf.off);
    var classes = [];
    var shownFor = null;
    var lf = null;

    function pickClass() {
      if (classes.length < 2) return;
      pickSheet('Výběr třídy', classes.map(function (c) {
        return { id: c.ClassId, label: c.Abbrev || c.ClassId, meta: t('{n} dluží', { n: num(c.Debtors) }) + ' | ' + t('Zůstatek') + ' ' + money(c.Balance) };
      }), st.cls, function (id) {
        st.cls = id;
        BK.setSetting('payments.class', id);
        sf.reload();
        drawSel();
        drawSub();
      });
    }

    function drawSel() {
      selBox.textContent = '';
      var c = classes.filter(function (x) { return x.ClassId === st.cls; })[0];
      if (!c) return;
      var multi = classes.length > 1;
      selBox.appendChild(BK.ui.card([
        h(multi ? 'button' : 'div', { type: multi ? 'button' : null, class: 'pay-class' + (multi ? ' tappable' : ''), onclick: multi ? pickClass : null },
          h('span', { class: 'pay-class-ic' }, BK.ui.icon('users', 20)),
          h('span', { class: 'pay-class-text' }, h('span', { class: 'pay-k' }, t('Výběr třídy')), h('span', { class: 'pay-class-name' }, c.Abbrev || c.ClassId)),
          multi ? BK.ui.icon('chevron-down', 20, 'chev') : null),
        bigBalance('Zůstatek', c.Balance),
        h('div', { class: 'pay-stats three' },
          stat('Utraceno', money(Math.abs(num(c.Spent)))),
          stat('Dlužná částka', money(c.AmountToPay), num(c.AmountToPay) > 0 ? 'warn' : ''),
          stat('Dlužníci', String(num(c.Debtors)), num(c.Debtors) > 0 ? 'warn' : ''))
      ], { cls: 'pay-sum' }));
    }

    function drawSub(force) {
      if (!st.cls) return;
      var key = st.cls + '|' + st.sub;
      if (!force && shownFor === key) return;
      shownFor = key;
      if (lf) lf.off();
      subBox.textContent = '';
      var tb = BK.ui.tabs({ items: [{ id: 'docs', label: 'Doklady' }, { id: 'studs', label: 'Žáci' }], value: st.sub, panel: subBox, onChange: function (id) {
        st.sub = id;
        drawSub();
      } });
      tb.el.classList.add('pay-subtabs');
      var tools = h('div', { class: 'pay-tools' });
      var chipsBox = h('div', { class: 'pay-block' });
      var listBox = h('div', { class: 'pay-block' });
      subBox.append(tb.el, tools, chipsBox, listBox);
      lf = feed(listBox);
      if (st.sub === 'docs') teacherDocs(tools, chipsBox, listBox, lf, reloadAll);
      else teacherStudents(tools, chipsBox, listBox, lf, reloadAll);
    }

    function reloadAll() {
      loadSummary();
      drawSub(true);
    }

    offs.push(function () { if (lf) lf.off(); });

    function loadSummary() {
      var spec = G(BASE + 'classfund/teacher/summary' + qs([['studentAccountStatusFilter', statusFilter()]]));
      sf.set(spec, function (d) {
        classes = ((d && d.AllowedClasses) || []).filter(function (c) { return c && c.ClassId; });
        if (!classes.length) {
          selBox.textContent = '';
          subBox.textContent = '';
          shownFor = null;
          selBox.appendChild(none('Nemáte oprávnění k provedení této akce'));
          return;
        }
        var saved = st.cls || BK.setting('payments.class', null);
        if (!classes.some(function (c) { return c.ClassId === saved; })) saved = classes[0].ClassId;
        st.cls = saved;
        drawSel();
        drawSub();
      }, st.canceled ? function () {
        return peekData(G(BASE + 'classfund/teacher/summary?studentAccountStatusFilter=Active')).then(function (p) { return p ? { data: p.data, ts: p.ts } : null; });
      } : null);
    }
    loadSummary();
  }

  function teacherDocs(tools, chipsBox, listBox, lf, reloadAll) {
    var s = st.docs;
    var FILTERS = [{ id: 'All', label: 'Všichni', def: true }, { id: 'Deposits', label: 'Pouze příjmy' }, { id: 'Payments', label: 'Pouze výdaje' }];
    var SORTS = [{ id: 'asc', label: 'Od nejstarších' }, { id: 'desc', label: 'Od nejnovějších', def: true }];
    function nonDefault() { return s.filter !== 'All' || s.sort !== 'desc' || st.canceled; }
    function drawTools() {
      tools.textContent = '';
      tools.append(searchBox(s.search, function (v) { s.search = v; load(); }, 'Hledat doklad'), filterButton(nonDefault(), openFilter));
      chipsBox.textContent = '';
      var items = [];
      if (s.filter === 'Deposits') items.push({ label: 'Příjmy', remove: function () { s.filter = 'All'; drawTools(); load(); } });
      if (s.filter === 'Payments') items.push({ label: 'Výdaje', remove: function () { s.filter = 'All'; drawTools(); load(); } });
      if (st.canceled) items.push({ label: 'Včetně zrušených', remove: function () { st.canceled = false; reloadAll(); } });
      if (s.sort === 'asc') items.push({ label: 'Od nejstarších', remove: function () { s.sort = 'desc'; drawTools(); load(); } });
      var row = chipRow(items);
      if (row) chipsBox.appendChild(row);
    }
    function openFilter() {
      filterSheet([
        { key: 'filter', label: 'Filtr', options: FILTERS, value: s.filter },
        { key: 'canceled', label: 'Žáci', type: 'toggle', text: 'Včetně zrušených žáků', value: st.canceled },
        { key: 'sort', label: 'Řazení', options: SORTS, value: s.sort }
      ], { filter: 'All', canceled: false, sort: 'desc' }, function (v) {
        s.filter = v.filter;
        s.sort = v.sort;
        if (!!v.canceled !== st.canceled) {
          st.canceled = !!v.canceled;
          reloadAll();
          return;
        }
        drawTools();
        load();
      });
    }
    function shape(data) {
      var q = fold(s.search);
      var months = ((data && data.MonthlyData) || []).map(function (m) {
        var items = (m.Items || []).filter(function (it) {
          var a = num(it.TotalAmount);
          if (s.filter === 'Deposits' && !(a > 0)) return false;
          if (s.filter === 'Payments' && !(a < 0)) return false;
          return !q || fold(it.Title).indexOf(q) >= 0;
        });
        return { Date: m.Date, MonthlyBalance: m.MonthlyBalance, Items: items };
      }).filter(function (m) { return m.Items.length; });
      if (s.sort === 'asc') {
        months.reverse();
        months.forEach(function (m) { m.Items.reverse(); });
      }
      return { MonthlyData: months };
    }
    function render(data, meta) {
      if (meta && meta.fallback) data = shape(data);
      listBox.textContent = '';
      var months = ((data && data.MonthlyData) || []).filter(function (m) { return (m.Items || []).length; });
      if (!months.length) {
        listBox.appendChild(none());
        return;
      }
      months.forEach(function (m) {
        listBox.appendChild(monthHead(m.Date, m.MonthlyBalance));
        listBox.appendChild(BK.ui.list(m.Items.map(function (it) {
          var parts = [u.fmtDate(it.Date)];
          if (num(it.StudentCount)) parts.push(t('{n} × {amount}', { n: num(it.StudentCount), amount: money(it.AmountPerStudent) }));
          return moneyRow({
            title: u.empty(it.Title) ? t('Bez názvu') : it.Title,
            meta: parts.join(' | '),
            value: amt(it.TotalAmount, { signed: true, tone: true }),
            onClick: it.Id !== null && it.Id !== undefined ? function () {
              BK.go('#/platby/doklad/' + u.enc(it.Id) + (st.canceled ? '?zrusene=1' : ''));
            } : null
          });
        }), { cls: 'list pay-list' }));
      });
    }
    function load() {
      var base = BASE + 'classfund/teacher/documents/' + u.enc(st.cls);
      var spec = G(base + qs([['filter', s.filter], ['search', s.search || null], ['sort', s.sort], ['studentAccountStatusFilter', statusFilter()]]));
      lf.set(spec, render, function () {
        return peekData(G(base + qs([['filter', 'All'], ['sort', 'desc'], ['studentAccountStatusFilter', statusFilter()]]))).then(function (p) { return p ? { data: p.data, ts: p.ts } : null; });
      });
    }
    drawTools();
    load();
  }

  function teacherStudents(tools, chipsBox, listBox, lf, reloadAll) {
    var s = st.studs;
    var FILTERS = [{ id: 'All', label: 'Všichni', def: true }, { id: 'OnlyDebtors', label: 'Pouze dlužníci' }];
    var SORTS = [
      { id: 'BySurname', label: 'Podle příjmení', def: true },
      { id: 'ByHighestBalance', label: 'Nejvyšší zůstatek' },
      { id: 'ByLowestBalance', label: 'Nejnižší zůstatek' },
      { id: 'ByRegistrationNumber', label: 'Čísla výkazu' }
    ];
    function nonDefault() { return s.filter !== 'All' || s.sort !== 'BySurname' || st.canceled; }
    function drawTools() {
      tools.textContent = '';
      tools.append(searchBox(s.search, function (v) { s.search = v; load(); }, 'Hledat žáka'), filterButton(nonDefault(), openFilter));
      chipsBox.textContent = '';
      var items = [];
      if (s.filter === 'OnlyDebtors') items.push({ label: 'Dlužníci', remove: function () { s.filter = 'All'; drawTools(); load(); } });
      if (st.canceled) items.push({ label: 'Včetně zrušených', remove: function () { st.canceled = false; reloadAll(); } });
      if (s.sort !== 'BySurname') {
        var lab = SORTS.filter(function (o) { return o.id === s.sort; })[0];
        items.push({ label: lab ? lab.label : s.sort, remove: function () { s.sort = 'BySurname'; drawTools(); load(); } });
      }
      var row = chipRow(items);
      if (row) chipsBox.appendChild(row);
    }
    function openFilter() {
      filterSheet([
        { key: 'filter', label: 'Filtr', options: FILTERS, value: s.filter },
        { key: 'canceled', label: 'Žáci', type: 'toggle', text: 'Včetně zrušených žáků', value: st.canceled },
        { key: 'sort', label: 'Řazení', options: SORTS, value: s.sort }
      ], { filter: 'All', canceled: false, sort: 'BySurname' }, function (v) {
        s.filter = v.filter;
        s.sort = v.sort;
        if (!!v.canceled !== st.canceled) {
          st.canceled = !!v.canceled;
          reloadAll();
          return;
        }
        drawTools();
        load();
      });
    }
    function shape(list) {
      var q = fold(s.search);
      list = list.filter(function (x) {
        if (s.filter === 'OnlyDebtors' && !(num(x.Balance) < 0)) return false;
        return !q || fold(x.Name).indexOf(q) >= 0;
      });
      var by = {
        BySurname: function (a, b) { return String(a.Name || '').localeCompare(String(b.Name || ''), 'cs'); },
        ByHighestBalance: function (a, b) { return num(b.Balance) - num(a.Balance); },
        ByLowestBalance: function (a, b) { return num(a.Balance) - num(b.Balance); },
        ByRegistrationNumber: function (a, b) {
          var x = a.RegistrationNumber === null || a.RegistrationNumber === undefined ? Infinity : num(a.RegistrationNumber);
          var y = b.RegistrationNumber === null || b.RegistrationNumber === undefined ? Infinity : num(b.RegistrationNumber);
          return x - y;
        }
      };
      return list.slice().sort(by[s.sort] || by.BySurname);
    }
    function render(data, meta) {
      var list = (data && data.Students) || [];
      if (meta && meta.fallback) list = shape(list);
      listBox.textContent = '';
      if (!list.length) {
        listBox.appendChild(none());
        return;
      }
      listBox.appendChild(BK.ui.list(list.map(function (x) {
        var parts = [];
        if (x.RegistrationNumber !== null && x.RegistrationNumber !== undefined) parts.push(t('Číslo výkazu {n}', { n: x.RegistrationNumber }));
        if (x.VariableSymbol !== null && x.VariableSymbol !== undefined) parts.push(t('VS {vs}', { vs: x.VariableSymbol }));
        return moneyRow({
          lead: BK.ui.avatar(x.Name, 36),
          title: x.Name || '',
          meta: parts.join(' | '),
          tags: [canceledTag(x.Status)].filter(Boolean),
          value: amt(x.Balance, { debt: true })
        });
      }), { cls: 'list pay-list' + (list.length ? '' : '') }));
    }
    function load() {
      var base = BASE + 'classfund/teacher/students/' + u.enc(st.cls);
      var spec = G(base + qs([['filter', s.filter], ['search', s.search || null], ['sort', s.sort], ['studentAccountStatusFilter', statusFilter()]]));
      lf.set(spec, render, function () {
        return peekData(G(base + qs([['filter', 'All'], ['sort', 'BySurname'], ['studentAccountStatusFilter', statusFilter()]]))).then(function (p) { return p ? { data: p.data, ts: p.ts } : null; });
      });
    }
    drawTools();
    load();
  }

  function docDetail(el, params, query) {
    var all = query.zrusene === '1';
    BK.load(G(BASE + 'classfund/teacher/document/detail/' + u.enc(params.id) + qs([['studentAccountStatusFilter', all ? 'All' : 'Active']])), function (d) {
      d = d || {};
      el.textContent = '';
      el.appendChild(BK.ui.card([
        h('div', { class: 'pay-head' }, h('h2', { class: 'pay-h2' }, u.empty(d.Title) ? t('Bez názvu') : d.Title)),
        h('div', { class: 'pay-big-wrap' }, h('span', { class: 'pay-k' }, t('Částka')), h('span', { class: 'pay-big tnum' + (num(d.Amount) > 0 ? ' pos' : '') }, money(d.Amount, true))),
        h('div', { class: 'kv-list' }, kv('Datum', u.fmtDate(d.Date)), kv('Počet žáků', String(num(d.StudentCount))))
      ], { cls: 'pay-detail' }));
      var studs = d.Students || [];
      el.appendChild(BK.ui.section('Žáci'));
      if (!studs.length) {
        el.appendChild(none());
        return;
      }
      el.appendChild(BK.ui.list([tableHead(['Jméno', 'Částka'])].concat(studs.map(function (x) {
        return moneyRow({
          title: x.FullNameWithClass || '',
          tags: [canceledTag(x.Status)].filter(Boolean),
          value: amt(x.Amount, { signed: true, tone: true })
        });
      })), { cls: 'list pay-list' }));
    }, { el: el, skeleton: 'lines' });
  }

  function presState() {
    var p = st.pres;
    if (p.state === 'paid') return p.inactive ? 'PaidIncludingInactive' : 'Paid';
    if (p.state === 'unpaid') return p.inactive ? 'UnpaidIncludingInactive' : 'Unpaid';
    return p.inactive ? 'NotActive' : 'Active';
  }

  function presTag(s) {
    if (s === 'Paid' || s === 'PaidNotActive') return BK.ui.tag('Splaceno', '--ok');
    if (s === 'Unpaid' || s === 'UnpaidNotActive') return BK.ui.tag('Nesplaceno', '--danger');
    return null;
  }

  function inactive(s) { return /NotActive$/.test(String(s || '')); }

  function teacherRegular(box, offs) {
    var s = st.pres;
    var tools = h('div', { class: 'pay-tools' });
    var chipsBox = h('div', { class: 'pay-block' });
    var listBox = h('div', { class: 'pay-block' });
    box.append(tools, chipsBox, listBox);
    var f = feed(listBox);
    offs.push(f.off);
    var STATES = [{ id: 'active', label: 'Aktivní', def: true }, { id: 'unpaid', label: 'Nesplacené' }, { id: 'paid', label: 'Splacené' }];
    var SORTS = [
      { id: 'None', label: 'Výchozí' },
      { id: 'DueDateMaxDesc', label: 'Od nejnovějších', def: true },
      { id: 'DueDateMaxAsc', label: 'Od nejstarších' },
      { id: 'TitleAsc', label: 'Název abecedně' },
      { id: 'TitleDesc', label: 'Název abecedně, sestupně' },
      { id: 'PaymentTypeNameASC', label: 'Typ abecedně' },
      { id: 'PaymentTypeNameDesc', label: 'Typ abecedně, sestupně' }
    ];
    function nonDefault() { return s.state !== 'active' || s.inactive || s.order !== 'DueDateMaxDesc'; }
    function drawTools() {
      tools.textContent = '';
      tools.append(searchBox(s.search, function (v) { s.search = v; load(); }, 'Hledat předpis'), filterButton(nonDefault(), openFilter));
      chipsBox.textContent = '';
      var items = [];
      if (s.state === 'paid') items.push({ label: 'Splacené', remove: function () { s.state = 'active'; drawTools(); load(); } });
      if (s.state === 'unpaid') items.push({ label: 'Nesplacené', remove: function () { s.state = 'active'; drawTools(); load(); } });
      if (s.inactive) items.push({ label: 'Včetně neaktivních', remove: function () { s.inactive = false; drawTools(); load(); } });
      if (s.order !== 'DueDateMaxDesc') {
        var lab = SORTS.filter(function (o) { return o.id === s.order; })[0];
        items.push({ label: lab ? lab.label : s.order, remove: function () { s.order = 'DueDateMaxDesc'; drawTools(); load(); } });
      }
      var row = chipRow(items);
      if (row) chipsBox.appendChild(row);
    }
    function openFilter() {
      filterSheet([
        { key: 'state', label: 'Filtr', options: STATES, value: s.state },
        { key: 'inactive', label: 'Neaktivní předpisy', type: 'toggle', text: 'Včetně neaktivních', value: s.inactive },
        { key: 'order', label: 'Řazení', options: SORTS, value: s.order }
      ], { state: 'active', inactive: false, order: 'DueDateMaxDesc' }, function (v) {
        s.state = v.state;
        s.inactive = !!v.inactive;
        s.order = v.order;
        drawTools();
        load();
      });
    }
    function shape(list) {
      var q = fold(s.search);
      list = list.filter(function (x) {
        if (s.state === 'paid' && !/^Paid/.test(x.State || '')) return false;
        if (s.state === 'unpaid' && !/^Unpaid/.test(x.State || '')) return false;
        return !q || fold(x.Title).indexOf(q) >= 0;
      });
      var str = function (k, dir) {
        return function (a, b) { return String(a[k] || '').localeCompare(String(b[k] || ''), 'cs') * dir; };
      };
      var by = {
        DueDateMaxDesc: function (a, b) { return String(b.DueDateMax || '') < String(a.DueDateMax || '') ? -1 : 1; },
        DueDateMaxAsc: function (a, b) { return String(a.DueDateMax || '') < String(b.DueDateMax || '') ? -1 : 1; },
        TitleAsc: str('Title', 1),
        TitleDesc: str('Title', -1),
        PaymentTypeNameASC: str('PaymentTypeName', 1),
        PaymentTypeNameDesc: str('PaymentTypeName', -1)
      };
      return by[s.order] ? list.slice().sort(by[s.order]) : list;
    }
    function render(data, meta) {
      var list = (data && data.Prescriptions) || [];
      if (meta && meta.fallback) list = shape(list);
      listBox.textContent = '';
      if (!list.length) {
        listBox.appendChild(none(s.search ? 'Nic nenalezeno' : null));
        return;
      }
      listBox.appendChild(BK.ui.list(list.map(function (x) {
        var parts = [];
        if (!u.empty(x.PaymentTypeName)) parts.push(x.PaymentTypeName);
        if (x.DueDateMax) parts.push(t('Splatnost {date}', { date: u.fmtDate(x.DueDateMax) }));
        parts.push(t('Počet žáků: {n}', { n: num(x.StudentsCount) }));
        return moneyRow({
          title: u.empty(x.Title) ? t('Bez názvu') : x.Title,
          meta: parts.join(' | '),
          tags: inactive(x.State) ? [BK.ui.tag('Neaktivní', '--text-3')] : null,
          value: amt(x.Amount),
          tag: presTag(x.State),
          onClick: function () { BK.go('#/platby/predpis/' + u.enc(x.Id)); }
        });
      }), { cls: 'list pay-list' }));
    }
    function load() {
      var spec = G(BASE + 'regularpayments/teacher/prescriptions' + qs([['filterByName', s.search || ''], ['filterByState', presState()], ['orderBy', s.order]]));
      var canFallback = !s.inactive;
      f.set(spec, render, canFallback ? function () {
        return peekData(G(BASE + 'regularpayments/teacher/prescriptions?filterByName=&filterByState=Active&orderBy=DueDateMaxDesc')).then(function (p) {
          return p ? { data: p.data, ts: p.ts } : null;
        });
      } : null);
    }
    drawTools();
    load();
  }

  function studentName(x) {
    if (!u.empty(x.FullName)) return x.FullName;
    return [x.LastName, x.FirstName].filter(function (v) { return !u.empty(v); }).join(' ');
  }

  function prescriptionDetail(el, params) {
    var top = h('div', { class: 'pay-block' });
    var bottom = h('div', { class: 'pay-block' });
    el.append(top, bottom);
    var base = BASE + 'regularpayments/teacher/prescriptions/' + u.enc(params.id);
    BK.load(G(base), function (d) {
      d = d || {};
      top.textContent = '';
      var tags = [presTag(d.State), inactive(d.State) ? BK.ui.tag('Neaktivní předpis', '--text-3') : null].filter(Boolean);
      top.appendChild(BK.ui.card([
        h('div', { class: 'pay-head' }, h('h2', { class: 'pay-h2' }, u.empty(d.Title) ? t('Bez názvu') : d.Title)),
        tags.length ? h('div', { class: 'pay-tags' }, tags) : null,
        h('div', { class: 'pay-big-wrap' }, h('span', { class: 'pay-k' }, u.empty(d.PaymentTypeName) ? t('Částka') : d.PaymentTypeName), h('span', { class: 'pay-big tnum' }, money(d.Amount))),
        h('div', { class: 'kv-list' }, kv('Poslední platba', u.fmtDate(d.DueDateMax)), kvCopy('Číslo účtu', d.BankAccount), kvCopy('Specifický symbol', d.SpecificSymbol))
      ], { cls: 'pay-detail' }));
      var items = d.Items || [];
      top.appendChild(BK.ui.section('Předpis'));
      top.appendChild(items.length ? BK.ui.list([tableHead(['Název', 'Částka'])].concat(items.map(function (it) {
        return moneyRow({
          title: u.empty(it.Title) ? t('Bez názvu') : it.Title,
          meta: t('Splatnost {date}', { date: u.fmtDate(it.DueDate) }) + (it.AdvanceNoticeDate ? ' | ' + t('Upozornění {date}', { date: u.fmtDate(it.AdvanceNoticeDate) }) : ''),
          value: amt(it.Amount)
        });
      })), { cls: 'list pay-list' }) : none());
    }, { el: top, skeleton: 'lines' });
    BK.load(G(base + '/students'), function (d) {
      var list = (d && d.Students) || [];
      bottom.textContent = '';
      bottom.appendChild(BK.ui.section('Žáci'));
      if (!list.length) {
        bottom.appendChild(none());
        return;
      }
      bottom.appendChild(BK.ui.list([tableHead(['Jméno žáka', 'Aktuální stav'])].concat(list.map(function (x) {
        return moneyRow({
          lead: BK.ui.avatar(studentName(x), 36),
          title: studentName(x),
          tags: [canceledTag(x.Status, 'Zrušený žák')].filter(Boolean),
          value: amt(x.Balance, { debt: true }),
          onClick: function () { BK.go('#/platby/predpis/' + u.enc(params.id) + '/' + u.enc(x.Id)); }
        });
      })), { cls: 'list pay-list' }));
    }, { el: bottom, skeleton: 'list' });
  }

  function prescriptionStudent(el, params) {
    BK.load(G(BASE + 'regularpayments/teacher/prescriptions/' + u.enc(params.id) + '/students/' + u.enc(params.studentId)), function (d) {
      d = d || {};
      el.textContent = '';
      var name = studentName(d);
      el.appendChild(BK.ui.card([
        h('div', { class: 'pay-sum-top' }, whoLine(name), canceledTag(d.Status, 'Zrušený žák')),
        u.empty(d.Title) ? null : h('p', { class: 'pay-sub-title' }, d.Title),
        bigBalance('Aktuální stav', d.Balance),
        h('div', { class: 'pay-stats one' }, stat('Předpis celkem', money(d.TotalRegulationAmount)))
      ], { cls: 'pay-sum' }));
      var docs = d.DocumentLines || [];
      el.appendChild(BK.ui.section('Platby'));
      el.appendChild(docs.length ? BK.ui.list(docs.map(function (x) {
        return moneyRow({ title: u.empty(x.Title) ? t('Bez názvu') : x.Title, meta: u.fmtDate(x.Date), value: amt(x.Amount, { tone: true }) });
      }), { cls: 'list pay-list' }) : none());
      var regs = d.RegulationLines || [];
      el.appendChild(BK.ui.section('Splátkový kalendář'));
      el.appendChild(regs.length ? BK.ui.list(regs.map(function (x) {
        return moneyRow({ title: u.empty(x.Title) ? t('Bez názvu') : x.Title, meta: t('Předpis k {date}', { date: u.fmtDate(x.DueDate) }), value: amt(x.Amount) });
      }), { cls: 'list pay-list' }) : none());
    }, { el: el, skeleton: 'lines' });
  }

  BK.route('#/platby', { title: 'Platby', cls: 'payments', render: page(null, null, mainRender) });
  BK.route('#/platby/vklad', { title: 'Vložit peníze do fondu', cls: 'payments', render: page('student', ['ClassFundEnabled'], depositPage) });
  BK.route('#/platby/platba/:id', { title: 'Předepsaná platba', cls: 'payments', render: page('student', ['RegularPaymentsEnabled'], paymentDetail) });
  BK.route('#/platby/doklad/:id', { title: 'Detail dokladu', cls: 'payments', render: page('teacher', ['ClassFundEnabled'], docDetail) });
  BK.route('#/platby/predpis/:id', { title: 'Předpis pravidelné platby', cls: 'payments', render: page('teacher', ['RegularPaymentsEnabled'], prescriptionDetail) });
  BK.route('#/platby/predpis/:id/:studentId', { title: 'Předpis žáka', cls: 'payments', render: page('teacher', ['RegularPaymentsEnabled'], prescriptionStudent) });
})();
