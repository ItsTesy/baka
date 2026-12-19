(function () {
  'use strict';
  var BK = window.BK;
  var h = BK.util.h;
  var u = BK.util;
  var t = function (s, v) { return BK.t(s, v); };

  function G(path) { return { method: 'GET', path: path, body: '' }; }

  var Q = {
    atoms: G('/api/3/marking/atoms'),
    marks: function (a) { return G('/api/3/marking/marks/' + u.enc(a)); },
    headers: function (a, hid) { return G('/api/3/marking/atoms/' + u.enc(a) + '/headers' + (hid ? '?headerId=' + u.enc(hid) : '')); },
    options: function (a) { return G('/api/3/marking/atom/' + u.enc(a) + '/headerOptions'); },
    saveHeader: function (a) { return '/api/3/marking/atoms/' + u.enc(a) + '/headers?usePublishDate=true'; },
    saveMark: function (a) { return '/api/3/marking/marks/' + u.enc(a) + '?usePublishDate=true'; }
  };

  var TYPE_LABEL = { Mark: 'Známky', Percent: 'Procenta', Points: 'Body' };
  var CALC_LABEL = {
    CalculateMarks: 'Standardní přepočet na známku',
    CalculateMarksWithMinus: 'Standardní přepočet na známku s minusy',
    NoCalculation: 'Nepoužívat přepočet na známku'
  };
  var SORT_LABEL = {
    'default': 'Výchozí',
    confirmedDateAsc: 'Datum podepsání od nejstaršího',
    confirmedDateDesc: 'Datum podepsání od nejnovějšího',
    cvtvAsc: 'ČVTV vzestupně',
    cvtvDesc: 'ČVTV sestupně',
    surnameAsc: 'Příjmení vzestupně',
    surnameDesc: 'Příjmení sestupně'
  };
  var BOUND_NAMES = ['1-', '2', '2-', '3', '3-', '4', '4-', '5'];
  var BOUND_DEFAULT = {
    CalculateMarks: [85, 85, 70, 70, 50, 50, 30, 30],
    CalculateMarksWithMinus: [90, 80, 70, 60, 50, 40, 30, 20]
  };
  var PALETTE = ['220,53,69', '253,126,20', '255,193,7', '25,135,84', '32,201,151', '13,202,240',
    '13,110,253', '102,16,242', '111,66,193', '214,51,132', '108,117,125', '33,37,41'];

  var PREF_DEFAULTS = { highlight: true, classNo: false, averages: true, headerSort: 'newestFirst', studentSort: 'default' };

  function prefs() {
    var p = BK.setting('marking.prefs', null);
    return Object.assign({}, PREF_DEFAULTS, p && typeof p === 'object' ? p : {});
  }

  function drafts() {
    var d = BK.setting('marking.drafts', null);
    return d && typeof d === 'object' ? d : {};
  }

  function getDraft(k) { return drafts()[k] || null; }

  function putDraft(k, v) {
    var d = Object.assign({}, drafts());
    v.ts = Date.now();
    d[k] = v;
    var keys = Object.keys(d).sort(function (a, b) { return (d[b].ts || 0) - (d[a].ts || 0); });
    keys.slice(40).forEach(function (x) { delete d[x]; });
    BK.setSetting('marking.drafts', d);
  }

  function clearDraft(k) {
    var d = drafts();
    if (!d[k]) return;
    d = Object.assign({}, d);
    delete d[k];
    BK.setSetting('marking.drafts', d);
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function dayOf(s) {
    var d = u.parseDay(s);
    return d ? u.isoDate(d) : '';
  }

  function timeOf(s) {
    var m = /T(\d{2}):(\d{2})/.exec(String(s || ''));
    return m ? m[1] + ':' + m[2] : '';
  }

  function wire(day, time) { return day + 'T' + (time || '00:00') + ':00.000'; }

  function localDate(day, time) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day || '');
    if (!m) return null;
    var tm = /^(\d{1,2}):(\d{2})/.exec(time || '00:00') || [0, 0, 0];
    return new Date(+m[1], +m[2] - 1, +m[3], +tm[1], +tm[2]);
  }

  function inHour() {
    var d = new Date(Date.now() + 3600000);
    return { day: u.isoDate(d), time: pad(d.getHours()) + ':' + pad(d.getMinutes()) };
  }

  function rgb(s) {
    var p = String(s || '').split(',');
    if (p.length !== 3) return null;
    var n = p.map(function (x) { return Math.max(0, Math.min(255, parseInt(x, 10) || 0)); });
    return 'rgb(' + n.join(',') + ')';
  }

  function hexToTriplet(hex) {
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '');
    return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)].join(',') : null;
  }

  function tripletToHex(s) {
    var p = String(s || '').split(',');
    if (p.length !== 3) return '#00a2e2';
    return '#' + p.map(function (x) { return pad16(parseInt(x, 10) || 0); }).join('');
  }

  function pad16(n) { var x = Math.max(0, Math.min(255, n)).toString(16); return x.length < 2 ? '0' + x : x; }

  function markColor(v) {
    var c = String(v || '').charAt(0);
    if (c >= '1' && c <= '5') return 'var(--mark-' + c + ')';
    if (c === 'N') return 'var(--mark-5)';
    return null;
  }

  function unconfirmed(m) { return m && (m.MarkConfirmationState === 'Unconfirmed' || m.MarkConfirmationState === 'UnconfirmedAfterChange'); }

  function typeOf(hd) { return hd && TYPE_LABEL[hd.MarkingType] ? hd.MarkingType : 'Mark'; }

  function fmtPub(day, time) { return u.fmtDate(day) + ' ' + (time || ''); }

  function future(s) {
    var d = u.parseInstant(s);
    return d && d.getTime() > Date.now();
  }

  function atomParts(a) {
    var name = String(a.Name || '').trim();
    var subj = a.Subject || {};
    var rest = subj.Name && name.indexOf(subj.Name) >= 0 ? name.replace(subj.Name, '').replace(/\s+/g, ' ').trim() : name;
    var big = ((subj.Abbrev || '') + ' ' + rest).trim() || name || String(a.Id || '');
    return { big: big, small: subj.Name || '' };
  }

  function atomHead(a, onClick, trailing) {
    var p = atomParts(a || {});
    var inner = [h('span', { class: 'mk-atom-big' }, p.big), p.small ? h('span', { class: 'mk-atom-small' }, p.small) : null];
    var main = onClick
      ? h('button', { type: 'button', class: 'mk-atom-btn', onclick: onClick, 'aria-label': t('Vyberte úvazek') + (BK.uiStyle.current() === 'modern' ? ': ' + p.big : '') },
        h('span', { class: 'mk-atom-text' }, inner), BK.ui.icon('chevron-down', 24, 'mk-atom-chev'))
      : h('div', { class: 'mk-atom-text' }, inner);
    return h('div', { class: 'mk-atom' }, main, trailing || null);
  }

  function note(iconName, text, cls) {
    return h('div', { class: 'mk-note' + (cls ? ' ' + cls : '') }, BK.ui.icon(iconName, 20), h('span', null, text));
  }

  function hasUser(el) {
    if (BK.user.data) return true;
    el.appendChild(BK.ui.skeleton('list'));
    var token = BK.router.token();
    var on = function () {
      BK.events.off('user', on);
      if (BK.router.token() === token) BK.router.refresh();
    };
    BK.events.on('user', on);
    return false;
  }

  function noAccess(el) {
    el.appendChild(BK.ui.empty('lock', t('Nemáte oprávnění k provedení této akce')));
  }

  function valueInput(hd, values, init, onInput) {
    var type = typeOf(hd);
    if (type === 'Mark') {
      var cur = init || '';
      var list = values.slice();
      if (cur && list.indexOf(cur) < 0) list.push(cur);
      var btns = [];
      var err = h('div', { class: 'field-msg err mk-val-err', hidden: true });
      var grid = h('div', { class: 'mk-vals', role: 'radiogroup', 'aria-label': t('Známka') });
      list.forEach(function (v) {
        var b = h('button', { type: 'button', class: 'mk-val' + (v === cur ? ' on' : ''), role: 'radio', 'aria-checked': v === cur ? 'true' : 'false', style: markColor(v) ? { '--mc': markColor(v) } : null, onclick: function () {
          cur = cur === v ? '' : v;
          sync();
          if (onInput) onInput();
        } }, v);
        b.dataset.v = v;
        btns.push(b);
        grid.appendChild(b);
      });
      function sync() {
        btns.forEach(function (b) {
          var on = b.dataset.v === cur;
          b.classList.toggle('on', on);
          b.setAttribute('aria-checked', on ? 'true' : 'false');
        });
        err.hidden = true;
      }
      return {
        el: h('div', { class: 'mk-valbox' }, h('div', { class: 'label' }, t('Známka')), grid, err),
        get: function () { return cur; },
        disable: function () { btns.forEach(function (b) { b.disabled = true; }); },
        setError: function (m) { err.textContent = m || ''; err.hidden = !m; },
        check: function () { return ''; }
      };
    }
    var max = type === 'Points' ? (hd.PointsMax || 0) : 100;
    var f = BK.ui.field({
      label: type === 'Points' ? 'Body' : 'Procent',
      type: 'text',
      inputmode: 'numeric',
      value: init || '',
      helper: type === 'Points' ? t('Maximum je {n}', { n: max }) : t('Hodnota 0 až 100'),
      onInput: onInput
    });
    return {
      el: f.el,
      get: function () { return f.value().trim(); },
      disable: function () { f.input.disabled = true; },
      setError: f.setError,
      check: function () {
        var v = f.value().trim();
        if (!v) return '';
        if (!/^\d+$/.test(v)) return t('Zadejte celé číslo');
        if (+v > max) return t('Maximum je {n}', { n: max });
        return '';
      }
    };
  }

  function publishInput(init, onInput) {
    var box = h('div', { class: 'mk-pub' });
    var df = BK.ui.dateField({ label: 'Datum zveřejnění', value: init.day, onChange: onInput });
    var tf = BK.ui.field({ label: 'Čas zveřejnění', type: 'time', value: init.time, onInput: onInput });
    tf.input.addEventListener('change', function () { if (onInput) onInput(); });
    var fields = h('div', { class: 'mk-pub-fields' }, df.el, tf.el);
    fields.hidden = !init.delayed;
    var sw = BK.ui.toggle({ label: 'Odložit zveřejnění', checked: init.delayed, onChange: function (on) {
      fields.hidden = !on;
      if (onInput) onInput();
    } });
    box.append(sw.el, fields);
    return {
      el: box,
      delayed: function () { return sw.checked(); },
      day: function () { return df.value(); },
      time: function () { return tf.value(); },
      disable: function () { sw.input.disabled = true; df.input.disabled = true; tf.input.disabled = true; },
      setError: function (m) { df.setError(m); },
      wire: function () { return sw.checked() ? wire(df.value(), tf.value()) : null; },
      check: function (markDay) {
        if (!sw.checked()) return '';
        var d = localDate(df.value(), tf.value());
        if (!d || !tf.value()) return t('pole nemůže být prázdné');
        if (d.getTime() <= Date.now()) return t('Musí být v budoucnosti');
        var md = localDate(markDay, '00:00');
        if (md && d.getTime() < md.getTime()) return t('Musí být později než je datum známky');
        return '';
      }
    };
  }

  function draftBar(onDiscard) {
    return h('div', { class: 'mk-draft' }, BK.ui.icon('history', 18), h('span', null, t('Obnoveno z rozepsaného konceptu')),
      h('button', { type: 'button', class: 'mk-draft-x', onclick: onDiscard }, t('Zahodit')));
  }

  function headerMeta(hd) {
    var type = typeOf(hd);
    var bits = [];
    if (hd.MarkWeightName) bits.push(hd.MarkWeightName);
    bits.push(t('váha {n}', { n: hd.Weight }));
    bits.push(type === 'Points' ? t('Body (max {n})', { n: hd.PointsMax }) : t(TYPE_LABEL[type]));
    return bits.join(' | ');
  }

  function columnInfo(hd) {
    return h('div', { class: 'mk-colinfo', style: rgb(hd.Color) ? { '--c': rgb(hd.Color) } : null },
      h('span', { class: 'mk-colinfo-dot' }),
      h('span', { class: 'mk-colinfo-text' },
        h('span', { class: 'mk-colinfo-title' }, hd.Caption || ''),
        h('span', { class: 'mk-colinfo-meta' }, headerMeta(hd))));
  }

  function renderSheet(el, query) {
    var st = { atoms: [], atom: null, data: null, loader: null, bulk: false, bulkCol: null, sel: {}, scroll: 0, el: el };
    BK.ui.setActions([
      { icon: 'info-circle', label: t('Legenda'), onClick: legendSheet },
      { icon: 'adjustments', label: t('Nastavení tabulky'), onClick: function () { prefsSheet(st); } }
    ]);
    BK.load(Q.atoms, function (data) {
      var atoms = (data && Array.isArray(data.Atoms)) ? data.Atoms : [];
      st.atoms = atoms;
      if (!atoms.length) {
        st.atom = null;
        st.loader = null;
        el.textContent = '';
        el.appendChild(h('div', { class: 'state' }, h('p', null, t('Nemáte přířazené úvazky'))));
        return;
      }
      var wanted = query.uvazek || BK.setting('marking.atom', null);
      var enabled = atoms.filter(function (a) { return !a.Disabled; });
      var atom = enabled.filter(function (a) { return a.Id === wanted; })[0] || enabled[0];
      if (!atom) {
        st.atom = null;
        st.loader = null;
        el.textContent = '';
        el.append(atomHead(atoms[0], function () { atomPicker(st); }),
          BK.ui.empty('lock', atoms[0].DisabledText || t('Žádný úvazek teď není k dispozici.')));
        return;
      }
      if (st.atom && st.atom.Id === atom.Id && st.loader) return;
      st.atom = atom;
      if (BK.setting('marking.atom', null) !== atom.Id) BK.setSetting('marking.atom', atom.Id);
      st.head = h('div', { class: 'mk-headslot' });
      st.body = h('div', { class: 'mk-body' });
      el.textContent = '';
      el.append(st.head, st.body);
      drawHead(st);
      st.loader = BK.load(Q.marks(atom.Id), function (sheet) {
        st.data = sheet && typeof sheet === 'object' ? sheet : {};
        if (st.bulk && st.data.ReadOnly) st.bulk = false;
        drawHead(st);
        drawSheet(st);
      }, { el: st.body, skeleton: 'lines' });
    }, { el: el, skeleton: 'list' });
  }

  function drawHead(st) {
    var ro = st.data && st.data.ReadOnly;
    var modern = BK.uiStyle.current() === 'modern';
    var add = st.data && !ro ? BK.ui.button({ label: 'Nový', icon: 'plus', size: 's', kind: modern ? 'tertiary' : 'primary', cls: 'mk-new', onClick: function () { newColumn(st); } }) : null;
    if (modern && add) add.setAttribute('aria-label', t('Nový sloupec klasifikace'));
    st.head.textContent = '';
    st.head.appendChild(atomHead(st.atom, function () { atomPicker(st); }, add));
  }

  var fromSheet = false;

  function newColumn(st) {
    fromSheet = true;
    BK.go('#/klasifikace/sloupec/' + u.enc(st.atom.Id));
  }

  function atomPicker(st) {
    var s = BK.ui.sheet({
      title: 'Vyberte úvazek',
      content: h('div', { class: 'pick-list' }, st.atoms.map(function (a) {
        var p = atomParts(a);
        var on = st.atom && st.atom.Id === a.Id;
        return BK.ui.row({
          title: p.big,
          meta: a.Disabled ? (a.DisabledText || t('Úvazek není dostupný')) : p.small,
          active: on,
          cls: a.Disabled ? 'mk-dis' : '',
          trailing: on ? BK.ui.icon('check', 20, 'pick-check') : (a.Disabled ? BK.ui.icon('lock', 18, 'chev') : h('span')),
          onClick: a.Disabled ? null : function () {
            s.close();
            if (on) return;
            BK.setSetting('marking.atom', a.Id);
            BK.go('#/klasifikace?uvazek=' + u.enc(a.Id), true);
          }
        });
      }))
    });
  }

  function sortedHeaders(d, p) {
    var list = (d.Headers || []).slice().sort(function (a, b) {
      return (a.Order || 0) - (b.Order || 0) || String(a.MarkDate || '').localeCompare(String(b.MarkDate || ''));
    });
    if (p.headerSort === 'newestFirst') list.reverse();
    return list;
  }

  function signedInfo(list) {
    var unc = false;
    var last = null;
    var none = false;
    list.forEach(function (m) {
      var s = m.MarkConfirmationState;
      if (s === 'Unconfirmed' || s === 'UnconfirmedAfterChange') unc = true;
      else if (s === 'Confirmed') {
        var d = u.parseInstant(m.ConfirmedWhen);
        if (d && (!last || d > last)) last = d;
      } else if (s === 'DoesNotRequireConfirmation') none = true;
    });
    if (unc) return { text: t('nepodepsáno'), cls: 'warn', key: 0 };
    if (last) return { text: u.fmtDate(last, false), title: u.fmtDateTime(last), cls: '', key: last.getTime() };
    if (none) return { text: t('Neřeší'), cls: 'muted', key: -1 };
    return { text: '', cls: '', key: -2 };
  }

  function prepare(st) {
    var d = st.data || {};
    var p = prefs();
    var map = {};
    var per = {};
    (d.Marks || []).forEach(function (m) {
      map[m.StudentId + '|' + m.HeaderId] = m;
      (per[m.StudentId] = per[m.StudentId] || []).push(m);
    });
    var counters = {};
    var num = {};
    var students = d.Students || [];
    students.forEach(function (s) {
      counters[s.ClassId] = (counters[s.ClassId] || 0) + 1;
      num[s.Id] = counters[s.ClassId];
    });
    var signed = {};
    students.forEach(function (s) { signed[s.Id] = signedInfo(per[s.Id] || []); });
    var order = students.slice();
    var sort = p.studentSort;
    var surname = function (a, b) { return String(a.DisplayName || '').localeCompare(String(b.DisplayName || ''), 'cs'); };
    if (sort === 'surnameAsc') order.sort(surname);
    else if (sort === 'surnameDesc') order.sort(function (a, b) { return surname(b, a); });
    else if (sort === 'cvtvAsc') order.sort(function (a, b) { return num[a.Id] - num[b.Id]; });
    else if (sort === 'cvtvDesc') order.sort(function (a, b) { return num[b.Id] - num[a.Id]; });
    else if (sort === 'confirmedDateAsc') order.sort(function (a, b) { return signed[a.Id].key - signed[b.Id].key; });
    else if (sort === 'confirmedDateDesc') order.sort(function (a, b) { return signed[b.Id].key - signed[a.Id].key; });
    st.prefs = p;
    st.headers = sortedHeaders(d, p);
    st.order = order;
    st.num = num;
    st.signed = signed;
    st.markOf = function (sid, hid) { return map[sid + '|' + hid] || null; };
    st.values = (d.MarkOptions || []).map(function (o) { return String(o.Id || o.Abbrev || '').trim(); }).filter(Boolean);
    if (st.bulkCol && !st.headers.some(function (x) { return x.Id === st.bulkCol; })) st.bulkCol = null;
    if (!st.bulkCol) st.bulkCol = newestHeaderId(d);
  }

  function newestHeaderId(d) {
    var best = null;
    (d.Headers || []).forEach(function (x) {
      if (!best || (x.Order || 0) > (best.Order || 0)) best = x;
    });
    return best ? best.Id : null;
  }

  function eligible(st, s) {
    if (!st.bulkCol || s.ReleasedOfSubject) return false;
    return !st.markOf(s.Id, st.bulkCol);
  }

  function drawSheet(st) {
    var d = st.data || {};
    var body = st.body;
    var oldWrap = body.querySelector('.mk-scroll');
    if (oldWrap) st.scroll = oldWrap.scrollLeft;
    prepare(st);
    body.textContent = '';
    var ro = !!d.ReadOnly;
    if (ro) body.appendChild(note('lock', d.ReadOnlyDescription || t('Úvazek je jen pro čtení.'), 'ro'));
    if (!st.headers.length) {
      body.appendChild(h('div', { class: 'state' }, h('p', null, t('V tomto pololetí prozatím není zadaná žádná klasifikace.')),
        ro ? null : BK.ui.button({ label: 'Nový sloupec klasifikace', icon: 'plus', kind: 'secondary', onClick: function () { newColumn(st); } })));
      return;
    }
    if (!ro) body.appendChild(bulkCard(st));
    var table = buildTable(st);
    var wrap = h('div', { class: 'mk-scroll hscroll no-swipe' }, table);
    var card = BK.ui.card(wrap, { flush: true, cls: 'mk-card' + (st.bulk ? ' bulk' : '') });
    var key = h('div', { class: 'mk-key' });
    if (table.querySelector('.unc')) key.appendChild(h('span', null, sample('unc', '2'), t('Nepotvrzeno')));
    if (table.querySelector('.later')) key.appendChild(h('span', null, sample('later', '1'), t('Odložené zveřejnění')));
    if (key.childElementCount) body.appendChild(key);
    body.appendChild(card);
    if (st.bulk) body.appendChild(bulkBar(st));
    var selected = st.bulk && table.querySelector('th.bulk-on');
    if (selected) {
      var column = selected.getBoundingClientRect();
      var left = table.querySelector('.mk-corner').getBoundingClientRect().right;
      var right = wrap.getBoundingClientRect().right;
      if (column.left - st.scroll < left) st.scroll = column.left - left;
      else if (column.right - st.scroll > right) st.scroll = column.right - right;
    }
    if (st.scroll) wrap.scrollLeft = st.scroll;
  }

  function bulkCard(st) {
    var column = st.bulk && st.headers.find(function (hd) { return hd.Id === st.bulkCol; });
    var hint = column ? t('Vyberte žáky bez známky ve sloupci „{column}“.', { column: column.Caption || column.Id }) : null;
    var rows = [BK.ui.toggle({ label: 'Hromadný zápis', meta: hint, checked: st.bulk, onChange: function (on) {
      st.bulk = on;
      st.sel = {};
      drawSheet(st);
    } }).el];
    if (st.bulk) {
      var opts = st.headers.map(function (x) { return { value: x.Id, label: x.Caption || x.Id, meta: headerMeta(x) }; });
      var inner;
      if (!opts.length) inner = h('p', { class: 'muted' }, t('Žádný sloupec k dispozici'));
      else {
        inner = BK.ui.select({ label: 'Sloupec klasifikace', title: 'Sloupec klasifikace', options: opts, value: st.bulkCol, onChange: function (v) {
          st.bulkCol = v;
          st.sel = {};
          drawSheet(st);
        } }).el;
      }
      rows.push(h('div', { class: 'mk-bulkpick' }, inner));
    }
    return BK.ui.card(rows, { flush: true, cls: 'list mk-bulkcard' });
  }

  function bulkBar(st) {
    var avail = st.order.filter(function (s) { return eligible(st, s); });
    var n = Object.keys(st.sel).filter(function (k) { return st.sel[k]; }).length;
    var all = avail.length > 0 && avail.every(function (s) { return st.sel[s.Id]; });
    return h('div', { class: 'mk-bulkbar' },
      BK.ui.button({ label: all ? 'Zrušit výběr' : 'Vybrat vše', kind: 'tertiary', disabled: !avail.length, onClick: function () {
        st.sel = {};
        if (!all) avail.forEach(function (s) { st.sel[s.Id] = true; });
        drawSheet(st);
      } }),
      BK.ui.button({ label: t('Zapsat vybrané ({n})', { n: n }), kind: 'primary', disabled: !n, onClick: function () {
        if (st.bulkOpen) return;
        var ids = st.order.filter(function (s) { return st.sel[s.Id]; }).map(function (s) { return s.Id; });
        openBulkForm(st, ids, null);
      } }));
  }

  function headerCell(st, hd) {
    var type = typeOf(hd);
    var pending = hd.PublishDate && future(hd.PublishDate);
    var c = rgb(hd.Color);
    var on = st.bulk && st.bulkCol === hd.Id;
    return h('th', { class: 'mk-h' + (on ? ' bulk-on' : ''), scope: 'col', style: c ? { '--c': c } : null },
      h('button', { type: 'button', class: 'mk-hbtn', title: hd.Caption || '', onclick: function () {
        if (st.bulk) {
          st.bulkCol = hd.Id;
          st.sel = {};
          drawSheet(st);
        } else if (st.data.ReadOnly) headerInfo(st, hd);
        else {
          fromSheet = true;
          BK.go('#/klasifikace/sloupec/' + u.enc(st.atom.Id) + '?header=' + u.enc(hd.Id));
        }
      } },
      h('span', { class: 'mk-hcap' }, hd.Caption || ''),
      h('span', { class: 'mk-hdate' }, pending ? BK.ui.icon('clock', 12) : null, u.fmtDate(hd.MarkDate, false)),
      type === 'Points' || type === 'Percent' ? h('span', { class: 'mk-hmax' }, type === 'Points' ? t('{n} b.', { n: hd.PointsMax }) : '%') : null,
      h('span', { class: 'mk-hw' }, t('váha {n}', { n: hd.Weight })),
      hd.AverageText ? h('span', { class: 'mk-havg' }, 'ø ' + hd.AverageText) : null));
  }

  function buildTable(st) {
    var p = st.prefs;
    var head = h('tr', null, h('th', { class: 'mk-name mk-corner', scope: 'col' },
      h('button', { type: 'button', class: 'mk-sortbtn', onclick: function () { studentSortSheet(st); } },
        h('span', null, t('Žák')), BK.ui.icon('arrows-sort', 16))));
    st.headers.forEach(function (hd) { head.appendChild(headerCell(st, hd)); });
    if (p.averages) head.appendChild(h('th', { class: 'mk-side', scope: 'col' }, t('Průměr')));
    head.appendChild(h('th', { class: 'mk-side mk-signed', scope: 'col' }, t('Podepsáno')));
    var rows = st.order.map(function (s) {
      var ok = st.bulk && eligible(st, s);
      var picked = ok && st.sel[s.Id];
      var nameCell = h('th', { class: 'mk-name', scope: 'row' },
        h('button', { type: 'button', class: 'mk-namebtn', disabled: st.bulk ? !ok : null, 'aria-pressed': ok ? String(!!picked) : null, onclick: function () {
          if (st.bulk) {
            if (!ok) return;
            st.sel[s.Id] = !st.sel[s.Id];
            drawSheet(st);
          } else studentSheet(st, s);
        } },
        ok ? h('span', { class: 'cb-box' + (picked ? ' on' : '') }, BK.ui.icon('check', 14)) : null,
        p.classNo ? h('span', { class: 'mk-no' }, st.num[s.Id] + '.') : null,
        h('span', { class: 'mk-nm' }, h('span', { class: 'mk-nmt' }, s.DisplayName || ''),
          s.ReleasedOfSubject ? h('span', { class: 'mk-rel' }, t('uvolněn')) : null)));
      var tr = h('tr', { class: (picked ? 'sel' : '') + (s.ReleasedOfSubject ? ' rel' : '') }, nameCell);
      st.headers.forEach(function (hd) {
        var m = st.markOf(s.Id, hd.Id);
        tr.appendChild(markCell(st, s, hd, m));
      });
      if (p.averages) tr.appendChild(h('td', { class: 'mk-side mk-avg' }, s.AverageText1 || ''));
      var sg = st.signed[s.Id];
      tr.appendChild(h('td', { class: 'mk-side mk-signed ' + sg.cls, title: sg.title || null }, sg.text));
      return tr;
    });
    return h('table', { class: 'mk-table' }, h('thead', null, head), h('tbody', null, rows));
  }

  function markCell(st, s, hd, m) {
    var p = st.prefs;
    var cls = 'mk-c';
    var shown = '';
    var inner = [];
    if (m) {
      var v = m.MarkValue || '';
      var verbal = !!String(m.VerbalEvaluation || '').trim();
      var type = typeOf(hd);
      shown = v || (verbal ? 'S' : '');
      if (type === 'Percent' && /^\d+$/.test(v)) shown = v + '%';
      inner.push(h('span', { class: 'mk-v', style: type === 'Mark' && markColor(v) ? { color: markColor(v) } : null }, shown));
      if (verbal) inner.push(h('span', { class: 'mk-verbal', 'aria-label': t('Slovní hodnocení') }));
      if (String(m.InternalNote || '').trim()) inner.push(h('span', { class: 'mk-inote', 'aria-label': t('Interní poznámka') }));
      if (p.highlight && unconfirmed(m)) cls += ' unc';
      if (m.PublishDate && future(m.PublishDate)) cls += ' later';
      if (m.ReadOnly) cls += ' ro';
    } else cls += ' empty';
    if (st.bulk && st.bulkCol === hd.Id) cls += ' bulk-on';
    return h('td', { class: cls },
      h('button', { type: 'button', class: 'mk-cbtn', 'aria-label': (s.DisplayName || '') + ', ' + (hd.Caption || '') + (shown ? ': ' + shown : ''), onclick: function () {
        if (st.bulk) {
          if (st.bulkCol !== hd.Id) {
            st.bulkCol = hd.Id;
            st.sel = {};
            if (eligible(st, s)) st.sel[s.Id] = true;
          } else if (eligible(st, s)) st.sel[s.Id] = !st.sel[s.Id];
          drawSheet(st);
          return;
        }
        openMarkForm(st, s.Id, hd.Id);
      } }, inner));
  }

  function studentSheet(st, s) {
    var rows = st.headers.map(function (hd) {
      var m = st.markOf(s.Id, hd.Id);
      var v = m ? (m.MarkValue || (String(m.VerbalEvaluation || '').trim() ? 'S' : '')) : '';
      return BK.ui.row({
        lead: h('span', { class: 'mk-dot', style: rgb(hd.Color) ? { background: rgb(hd.Color) } : null }),
        title: hd.Caption || '',
        meta: u.fmtDate(hd.MarkDate) + ' | ' + t('váha {n}', { n: hd.Weight }),
        value: v || '',
        onClick: function () { s2.close(); openMarkForm(st, s.Id, hd.Id); }
      });
    });
    var sg = st.signed[s.Id];
    var s2 = BK.ui.sheet({
      title: s.DisplayName || '',
      content: [
        h('div', { class: 'kv-list mk-kv' },
          s.AverageText1 ? h('div', { class: 'kv' }, h('span', { class: 'k' }, t('Průměr')), h('span', { class: 'v' }, s.AverageText1)) : null,
          s.AverageText2 ? h('div', { class: 'kv' }, h('span', { class: 'k' }, t('Průměr 2')), h('span', { class: 'v' }, s.AverageText2)) : null,
          sg.text ? h('div', { class: 'kv' }, h('span', { class: 'k' }, t('Podepsáno')), h('span', { class: 'v' }, sg.title || sg.text)) : null,
          s.ReleasedOfSubject ? h('div', { class: 'kv' }, h('span', { class: 'k' }, t('Stav')), h('span', { class: 'v' }, t('Uvolněn z předmětu'))) : null),
        h('div', { class: 'pick-list' }, rows)
      ]
    });
  }

  function headerInfo(st, hd) {
    var kv = function (k, v) { return v ? h('div', { class: 'kv' }, h('span', { class: 'k' }, t(k)), h('span', { class: 'v' }, v)) : null; };
    BK.ui.sheet({
      title: hd.Caption || '',
      content: h('div', { class: 'kv-list' },
        kv('Typ', hd.MarkWeightName),
        kv('Váha', String(hd.Weight)),
        kv('Datum', u.fmtDate(hd.MarkDate)),
        kv('Téma', hd.Theme),
        kv('Způsob hodnocení', typeOf(hd) === 'Points' ? t('Body (max {n})', { n: hd.PointsMax }) : t(TYPE_LABEL[typeOf(hd)])),
        kv('Průměr', hd.AverageText),
        kv('Zveřejnění', hd.PublishDate ? fmtPub(dayOf(hd.PublishDate), timeOf(hd.PublishDate)) : ''))
    });
  }

  function sample(cls, v) {
    return h('span', { class: 'mk-sample ' + cls }, h('span', { class: 'mk-v' }, v),
      cls === 'verbal' ? h('span', { class: 'mk-verbal' }) : null,
      cls === 'inote' ? h('span', { class: 'mk-inote' }) : null);
  }

  function legendSheet() {
    var item = function (lead, text) { return BK.ui.row({ lead: lead, title: t(text) }); };
    BK.ui.sheet({
      title: 'Legenda',
      content: h('div', { class: 'pick-list' },
        item(sample('verbal', '1'), 'Slovní hodnocení'),
        item(sample('unc', '2'), 'Nepodepsaná klasifikace (pokud je nastaveno zobrazení)'),
        item(sample('inote', '3'), 'Interní poznámka'),
        item(sample('later', '1'), 'Odložené zveřejnění'),
        item(h('span', { class: 'mk-sample txt' }, t('Neřeší')), 'Klasifikace nevyžaduje podpis'))
    });
  }

  function prefsSheet(st) {
    var p = prefs();
    function save(k, v) {
      p[k] = v;
      BK.setSetting('marking.prefs', Object.assign({}, p));
      if (st.data) drawSheet(st);
    }
    var seg = BK.ui.segmented({ items: [{ id: 'newestFirst', label: 'Nové vlevo' }, { id: 'newestLast', label: 'Nové vpravo' }], value: p.headerSort, onChange: function (v) { save('headerSort', v); } });
    var sortSel = BK.ui.select({ label: 'Řazení výpisu žáků', options: Object.keys(SORT_LABEL).map(function (k) { return { value: k, label: SORT_LABEL[k] }; }), value: p.studentSort, onChange: function (v) { save('studentSort', v); } });
    var s = BK.ui.sheet({
      title: 'Nastavení tabulky',
      content: [
        h('div', { class: 'label mk-sh' }, t('Možnosti zobrazení')),
        h('div', { class: 'list mk-plist' },
          BK.ui.toggle({ label: 'Zvýraznit nepodepsané', checked: p.highlight, onChange: function (v) { save('highlight', v); } }).el,
          BK.ui.toggle({ label: 'Číslo v třídním výkazu', checked: p.classNo, onChange: function (v) { save('classNo', v); } }).el,
          BK.ui.toggle({ label: 'Zobrazit průměr', checked: p.averages, onChange: function (v) { save('averages', v); } }).el),
        h('div', { class: 'label mk-sh' }, t('Řazení klasifikace')),
        seg.el,
        h('div', { class: 'mk-gap' }),
        sortSel.el
      ],
      actions: [BK.ui.button({ label: 'Obnovit výchozí', kind: 'tertiary', onClick: function () {
        BK.setSetting('marking.prefs', Object.assign({}, PREF_DEFAULTS));
        s.close();
        if (st.data) drawSheet(st);
        BK.ui.toast(t('Výchozí nastavení obnoveno'));
      } })]
    });
  }

  function studentSortSheet(st) {
    var p = prefs();
    var s = BK.ui.sheet({
      title: 'Řazení výpisu žáků',
      content: h('div', { class: 'pick-list' }, Object.keys(SORT_LABEL).map(function (k) {
        var on = p.studentSort === k;
        return BK.ui.row({ title: t(SORT_LABEL[k]), active: on, trailing: on ? BK.ui.icon('check', 20, 'pick-check') : h('span'), onClick: function () {
          s.close();
          p.studentSort = k;
          BK.setSetting('marking.prefs', p);
          drawSheet(st);
        } });
      }))
    });
  }

  function valueLabel(hd, v, verbal) {
    var type = typeOf(hd);
    var base = v ? (type === 'Points' ? t('{v} z {n} bodů', { v: v, n: hd.PointsMax }) : type === 'Percent' ? v + ' %' : v) : '';
    if (verbal) base = base ? base + ' + ' + t('slovní hodnocení') : t('Slovní hodnocení');
    return base;
  }

  function markForm(o) {
    var hd = o.header;
    var init = o.init;
    var ro = !!o.readOnly;
    var dirty = false;
    var touched = false;
    var save = u.debounce(function () { if (o.draftKey && dirty) putDraft(o.draftKey, read()); }, 700);
    function changed() {
      dirty = true;
      if (touched) check();
      save();
    }
    var val = valueInput(hd, o.values, init.value, changed);
    var date = BK.ui.dateField({ label: 'Datum', value: init.date, onChange: changed });
    var themeRo = !hd.FillTheme;
    var theme = BK.ui.field({ label: 'Téma', value: init.theme, readonly: themeRo || ro, onInput: changed });
    var verbal = BK.ui.field({ label: 'Slovní hodnocení', type: 'textarea', rows: 3, value: init.verbal, onInput: changed });
    var inote = BK.ui.field({ label: 'Interní poznámka', type: 'textarea', rows: 3, value: init.note, onInput: changed });
    var pub = publishInput(init, changed);
    var hint = h('div', { class: 'mk-hint', hidden: true }, BK.ui.icon('alert-circle', 18), h('span', null, t('Zadejte známku nebo slovní hodnocení')));
    if (ro) {
      val.disable();
      date.input.disabled = true;
      verbal.input.readOnly = true;
      inote.input.readOnly = true;
      pub.disable();
    }
    function read() {
      return { value: val.get(), date: date.value(), theme: theme.value(), verbal: verbal.value(), note: inote.value(), delayed: pub.delayed(), day: pub.day(), time: pub.time() };
    }
    function check() {
      var bad = false;
      var ve = val.check();
      val.setError(ve);
      if (ve) bad = true;
      var empty = !val.get() && !verbal.value().trim();
      hint.hidden = !empty;
      if (empty) bad = true;
      if (!date.value()) {
        date.setError(t('pole nemůže být prázdné'));
        bad = true;
      } else date.setError('');
      var pe = pub.check(date.value());
      pub.setError(pe);
      if (pe) bad = true;
      return !bad;
    }
    var el = h('div', { class: 'mk-form' },
      val.el, hint, date.el, theme.el, verbal.el, inote.el, h('div', { class: 'mk-pubcard' }, pub.el));
    return {
      el: el,
      read: read,
      validate: function () {
        touched = true;
        return check();
      },
      clean: function () { dirty = false; },
      body: function (studentId, mark) {
        var vv = verbal.value().trim();
        var nn = inote.value().trim();
        return {
          MarkDate: wire(date.value(), '00:00'),
          PublishDate: pub.wire(),
          TeacherId: mark ? (mark.TeacherId || null) : null,
          HeaderId: hd.Id,
          MarkValue: val.get(),
          Theme: theme.value(),
          StudentId: studentId,
          MarkConfirmationState: 'Confirmed',
          VerbalEvaluation: vv || null,
          InternalNote: nn || null,
          Id: mark ? (mark.Id || null) : null
        };
      },
      summary: function () {
        var rows = [['Klasifikace', valueLabel(hd, val.get(), !!verbal.value().trim())], ['Datum', u.fmtDate(date.value())]];
        if (theme.value().trim()) rows.push(['Téma', theme.value().trim()]);
        rows.push(['Zveřejnění', pub.delayed() ? fmtPub(pub.day(), pub.time()) : t('Ihned')]);
        return rows;
      }
    };
  }

  function markInit(hd, mark) {
    var src = mark ? mark.PublishDate : hd.PublishDate;
    var later = src && (mark ? true : future(src));
    var ph = later ? { day: dayOf(src), time: timeOf(src) } : inHour();
    return {
      value: mark ? (mark.MarkValue || '') : '',
      date: dayOf(mark ? mark.MarkDate : hd.MarkDate) || u.isoDate(new Date()),
      theme: mark ? (mark.Theme || '') : (hd.Theme || ''),
      verbal: (mark && mark.VerbalEvaluation) || '',
      note: (mark && mark.InternalNote) || '',
      delayed: !!later,
      day: ph.day,
      time: ph.time
    };
  }

  function openMarkForm(st, sid, hid, skipDraft) {
    var d = st.data || {};
    var hd = (d.Headers || []).filter(function (x) { return x.Id === hid; })[0];
    var stu = (d.Students || []).filter(function (x) { return x.Id === sid; })[0];
    if (!hd || !stu) return;
    var mark = st.markOf(sid, hid);
    var ro = !!d.ReadOnly || !!(mark && mark.ReadOnly);
    var roText = d.ReadOnly ? (d.ReadOnlyDescription || t('Úvazek je jen pro čtení.')) : (mark && mark.ReadOnlyDescription) || t('Známku nelze upravit.');
    var key = 'mark|' + st.atom.Id + '|' + hid + '|' + sid;
    var init = markInit(hd, mark);
    var draft = !ro && !skipDraft ? getDraft(key) : null;
    if (draft) init = Object.assign({}, init, draft);
    var form = markForm({ header: hd, init: init, values: st.values, readOnly: ro, draftKey: ro ? null : key });
    var students = st.order.map(function (s) { return { value: s.Id, label: s.DisplayName || s.Id, meta: s.ReleasedOfSubject ? t('uvolněn') : null }; });
    var pick = BK.ui.select({ label: 'Žák', title: 'Žák', options: students, value: sid, onChange: function (v) {
      if (v === sid) return;
      s.close(true);
      openMarkForm(st, v, hid);
    } });
    var info = [];
    if (mark) {
      var bits = [t('Upraveno {d}', { d: u.fmtDateTime(mark.EditDate) })];
      if (mark.MarkConfirmationState === 'Confirmed' && mark.ConfirmedWhen) bits.push(t('Podepsáno {d}', { d: u.fmtDate(mark.ConfirmedWhen) }) + (mark.ConfirmedBy ? ' (' + mark.ConfirmedBy + ')' : ''));
      else if (unconfirmed(mark)) bits.push(t('nepodepsáno'));
      else if (mark.MarkConfirmationState === 'DoesNotRequireConfirmation') bits.push(t('Neřeší'));
      var teacher = (d.Teachers || []).filter(function (x) { return x.Id === mark.TeacherId; })[0];
      if (teacher) bits.push(teacher.Name);
      info.push(h('p', { class: 'mk-markinfo' }, bits.join(' | ')));
    }
    var content = [
      columnInfo(hd),
      ro ? note('lock', roText, 'ro') : null,
      draft ? draftBar(function () { clearDraft(key); s.close(true); openMarkForm(st, sid, hid, true); }) : null,
      h('div', { class: 'mk-form-top' }, pick.el),
      info,
      form.el
    ];
    var busy = false;
    function setBusy(v) {
      busy = v;
      actions.forEach(function (b) { b.disabled = v; });
    }
    function submit(next) {
      if (busy || !form.validate()) return;
      var body = form.body(sid, mark);
      setBusy(true);
      BK.ui.confirmWrite({
        title: mark ? 'Upravit známku' : 'Zápis klasifikace',
        summary: [['Žák', stu.DisplayName || ''], ['Sloupec', hd.Caption || '']].concat(form.summary()),
        confirmLabel: 'Uložit',
        run: function () { return BK.api.post(Q.saveMark(st.atom.Id), [body]); }
      }).then(function (res) {
        setBusy(false);
        if (!res) return;
        form.clean();
        clearDraft(key);
        s.close();
        BK.ui.toast(t('Známka uložena'));
        var done = st.loader ? st.loader.reload(true) : Promise.resolve();
        if (next) done.then(function () { goNext(st, sid, hid); });
      });
    }
    var actions = ro ? [BK.ui.button({ label: 'Zavřít', kind: 'tertiary', onClick: function () { s.close(); } })] : [
      BK.ui.button({ label: 'Uložit', size: 'l', block: true, onClick: function () { submit(false); } }),
      BK.ui.button({ label: 'Uložit a další', kind: 'secondary', block: true, onClick: function () { submit(true); } })
    ];
    var s = BK.ui.sheet({ title: 'Zápis klasifikace', content: content, actions: actions, cls: 'mk-sheet' });
  }

  function goNext(st, sid, hid) {
    var list = st.order.filter(function (s) { return !s.ReleasedOfSubject || s.Id === sid; });
    var i = -1;
    list.forEach(function (s, j) { if (s.Id === sid) i = j; });
    var nextS = list.slice(i + 1).filter(function (s) { return !s.ReleasedOfSubject; })[0];
    if (nextS) {
      openMarkForm(st, nextS.Id, hid);
      return;
    }
    BK.ui.dialog({
      title: 'Konec seznamu',
      body: 'Jste na konci seznamu žáků. Přejete si přejít na začátek?',
      actions: [{ label: 'Ne', value: false }, { label: 'Ano', value: true }]
    }).then(function (yes) {
      var first = st.order.filter(function (s) { return !s.ReleasedOfSubject; })[0];
      if (yes && first) openMarkForm(st, first.Id, hid);
    });
  }

  function openBulkForm(st, ids, preset) {
    var d = st.data || {};
    var hd = (d.Headers || []).filter(function (x) { return x.Id === st.bulkCol; })[0];
    if (!hd || !ids.length) return;
    var byId = {};
    (d.Students || []).forEach(function (x) { byId[x.Id] = x; });
    var key = 'bulk|' + st.atom.Id + '|' + hd.Id;
    var init = markInit(hd, null);
    var draft = preset ? null : getDraft(key);
    if (preset) init = Object.assign({}, init, preset);
    else if (draft) init = Object.assign({}, init, draft);
    var form = markForm({ header: hd, init: init, values: st.values, draftKey: key });
    var list = ids.slice();
    var chips = h('div', { class: 'mk-chips' });
    function drawChips() {
      chips.textContent = '';
      list.forEach(function (id) {
        chips.appendChild(BK.ui.chip({ label: (byId[id] && byId[id].DisplayName) || id, onRemove: function () {
          list = list.filter(function (x) { return x !== id; });
          if (!list.length) {
            s.close();
            return;
          }
          drawChips();
        } }));
      });
    }
    drawChips();
    var content = [
      columnInfo(hd),
      draft ? draftBar(function () { clearDraft(key); s.close(true); openBulkForm(st, ids, markInit(hd, null)); }) : null,
      h('div', { class: 'label mk-sh' }, t('Žáci')),
      chips,
      form.el
    ];
    var saveBtn = BK.ui.button({ label: 'Uložit', size: 'l', block: true, onClick: submit });
    var busy = false;
    st.bulkOpen = true;
    var s = BK.ui.sheet({
      title: 'Hromadný zápis klasifikace',
      content: content,
      cls: 'mk-sheet',
      actions: [saveBtn],
      onClose: function () { st.bulkOpen = false; }
    });
    function submit() {
      if (busy || !form.validate()) return;
      busy = true;
      saveBtn.disabled = true;
      var targets = list.slice();
      var names = targets.map(function (id) { return (byId[id] && byId[id].DisplayName) || id; });
      var values = form.read();
      var result = null;
      BK.ui.confirmWrite({
        title: 'Hromadný zápis klasifikace',
        text: t('Počet žáků: {n}', { n: targets.length }),
        summary: [['Sloupec', hd.Caption || ''], ['Žáci', names.join(', ')]].concat(form.summary()),
        confirmLabel: 'Uložit',
        run: function () {
          var failed = [];
          var path = Q.saveMark(st.atom.Id);
          return targets.reduce(function (p, id) {
            return p.then(function () {
              return BK.api.post(path, [form.body(id, null)]).then(null, function (e) { failed.push({ id: id, err: e }); });
            });
          }, Promise.resolve()).then(function () {
            result = failed;
            return true;
          });
        }
      }).then(function (res) {
        busy = false;
        saveBtn.disabled = false;
        if (!res) return;
        var total = targets.length;
        function failList() {
          return h('ul', { class: 'mk-faillist' }, result.map(function (f) {
            return h('li', null, h('b', null, (byId[f.id] && byId[f.id].DisplayName) || f.id), h('span', null, BK.ui.errorText(f.err)));
          }));
        }
        if (result.length === total) {
          form.clean();
          s.close();
          BK.ui.dialog({
            title: 'Ukládání se nezdařilo',
            body: h('div', null, h('p', null, t('Nepodařilo se zapsat {failed} z {total} žáků.', { failed: total, total: total })), failList()),
            actions: [{ label: 'Zavřít', value: false }, { label: 'Zkusit znovu', value: true }]
          }).then(function (again) {
            if (again) openBulkForm(st, targets, values);
          });
          return;
        }
        form.clean();
        clearDraft(key);
        s.close();
        st.sel = {};
        if (!result.length) st.bulk = false;
        var reload = st.loader ? st.loader.reload(true) : Promise.resolve();
        reload.then(function () { if (st.data) drawSheet(st); });
        if (!result.length) {
          BK.ui.dialog({ title: 'Klasifikace uložena', body: t('Klasifikace uložena pro {ok} z {total} žáků.', { ok: total, total: total }), actions: [{ label: 'OK', value: true }] });
          return;
        }
        var detail = h('div', null,
          h('p', null, t('Nepodařilo se zapsat {failed} z {total} žáků.', { failed: result.length, total: total })),
          failList());
        BK.ui.dialog({
          title: 'Ukládání se částečně nezdařilo',
          body: detail,
          actions: [{ label: 'Zavřít', value: false }, { label: 'Opakovat pro neuložené', value: true }]
        }).then(function (again) {
          if (again) openBulkForm(st, result.map(function (f) { return f.id; }), values);
        });
      });
    }
  }

  function schoolYearEnd() {
    var k = BK.user.settingModule('Komens');
    var start = k && u.parseDay(k.CurrentSchoolYearStartDate);
    var y = start ? start.getFullYear() : u.schoolYear(new Date());
    return new Date(y + 1, 5, 30, 23, 59);
  }

  function renderHeaderForm(el, atomId, headerId) {
    var back = fromSheet;
    fromSheet = false;
    var built = null;
    var atomSlot = h('div', { class: 'mk-headslot' });
    BK.api.peek('GET', Q.atoms.path, '').then(function (r) {
      var a = r && r.data && Array.isArray(r.data.Atoms) ? r.data.Atoms.filter(function (x) { return x.Id === atomId; })[0] : null;
      if (a) {
        atomSlot.textContent = '';
        atomSlot.appendChild(atomHead(a));
        if (built) built.atom = a;
      }
    });
    BK.load([Q.headers(atomId, headerId), Q.options(atomId)], function (data) {
      if (built && built.dirty()) return;
      var defs = data[0] && Array.isArray(data[0].HeaderDefinitions) ? data[0].HeaderDefinitions : [];
      var edit = headerId ? defs.filter(function (x) { return x.Id === headerId; })[0] : null;
      el.textContent = '';
      el.appendChild(atomSlot);
      if (headerId && !edit) {
        el.appendChild(BK.ui.empty('alert-circle', t('Sloupec klasifikace se nepodařilo najít.')));
        return;
      }
      built = headerForm(el, atomId, edit, data[1] || {}, back);
    }, { el: el, skeleton: 'lines' });
  }

  function headerForm(el, atomId, edit, options, back) {
    var key = 'header|' + atomId + '|' + (edit ? edit.Id : 'new');
    var weights = Array.isArray(options.MarkWeightOptions) ? options.MarkWeightOptions : [];
    var typeOpts = options.MarkingTypeOptions || {};
    var nowDay = u.isoDate(new Date());
    var ph = edit && edit.PublishDate ? { day: dayOf(edit.PublishDate), time: timeOf(edit.PublishDate) } : inHour();
    var init = {
      weight: edit ? (edit.MarkWeightId || null) : null,
      caption: edit ? (edit.Caption || '') : '',
      date: edit ? dayOf(edit.MarkDate) : nowDay,
      theme: edit ? (edit.Theme || '') : '',
      color: edit ? (edit.Color || null) : null,
      type: edit && TYPE_LABEL[edit.MarkingType] ? edit.MarkingType : 'Mark',
      max: edit && edit.MarkingType === 'Points' && edit.PointsMax ? String(edit.PointsMax) : '',
      calc: edit && CALC_LABEL[edit.MarkCalculationType] ? edit.MarkCalculationType : 'NoCalculation',
      bounds: edit && Array.isArray(edit.MarkCalculationBoundaries) && edit.MarkCalculationBoundaries.length === 8 ? edit.MarkCalculationBoundaries.slice() : [0, 0, 0, 0, 0, 0, 0, 0],
      delayed: !!(edit && edit.PublishDate),
      day: ph.day,
      time: ph.time
    };
    var draft = getDraft(key);
    if (draft) init = Object.assign({}, init, draft);
    var state = { color: init.color, type: init.type, calc: init.calc, bounds: init.bounds.slice(), weight: init.weight };
    var dirty = false;
    var touched = false;
    var api = { atom: null, dirty: function () { return dirty; } };
    var persist = u.debounce(function () { if (dirty) putDraft(key, read()); }, 700);
    function changed() {
      dirty = true;
      if (touched) check();
      persist();
    }

    var weightErr = h('div', { class: 'field-msg err mk-val-err', hidden: true });
    var weightSel = BK.ui.select({
      label: 'Typ',
      title: 'Typ',
      placeholder: 'Vyberte typ',
      options: weights.map(function (w) { return { value: w.Id, label: (w.Abbrev ? w.Abbrev + ' | ' : '') + (w.Name || ''), meta: null }; }),
      value: state.weight,
      onChange: function (v) {
        state.weight = v;
        weightErr.hidden = true;
        changed();
      }
    });
    var swatch = h('button', { type: 'button', class: 'mk-swatch', 'aria-label': t('Barva'), onclick: pickColor });
    function paintSwatch() {
      var c = rgb(state.color);
      swatch.classList.toggle('none', !c);
      swatch.style.background = c || '';
    }
    paintSwatch();
    function pickColor() {
      var native = h('input', { type: 'color', class: 'mk-native-color', value: tripletToHex(state.color) });
      native.addEventListener('change', function () {
        var c = hexToTriplet(native.value);
        if (c) {
          state.color = c;
          paintSwatch();
          changed();
        }
        cs.close();
      });
      var cs = BK.ui.sheet({
        title: 'Barva',
        content: [
          h('div', { class: 'mk-palette' }, PALETTE.map(function (c) {
            return h('button', { type: 'button', class: 'mk-pal' + (state.color === c ? ' on' : ''), style: { background: rgb(c) }, 'aria-label': c, 'aria-pressed': String(state.color === c), onclick: function () {
              state.color = c;
              paintSwatch();
              changed();
              cs.close();
            } }, state.color === c ? BK.ui.icon('check', 18) : null);
          })),
          h('label', { class: 'mk-custom' }, native, h('span', null, t('Vlastní barva')))
        ],
        actions: [BK.ui.button({ label: 'Bez barvy', kind: 'tertiary', onClick: function () {
          state.color = null;
          paintSwatch();
          changed();
          cs.close();
        } })]
      });
    }
    var caption = BK.ui.field({ label: 'Název', value: init.caption, maxlength: 25, onInput: changed });
    var date = BK.ui.dateField({ label: 'Datum', value: init.date, onChange: changed });
    var theme = BK.ui.field({ label: 'Téma', value: init.theme, onInput: changed });

    var typeList = [{ value: 'Mark', label: TYPE_LABEL.Mark }];
    if (typeOpts.Percentage || state.type === 'Percent') typeList.push({ value: 'Percent', label: TYPE_LABEL.Percent });
    if (typeOpts.Points || state.type === 'Points') typeList.push({ value: 'Points', label: TYPE_LABEL.Points });
    var typeSel = BK.ui.select({ label: 'Způsob hodnocení', title: 'Způsob hodnocení', options: typeList, value: state.type, onChange: function (v) {
      state.type = v;
      if (v === 'Mark') state.calc = 'NoCalculation';
      drawCalc();
      changed();
    } });
    var max = BK.ui.field({ label: 'Max', type: 'text', inputmode: 'numeric', value: init.max, onInput: changed });
    var calcBox = h('div', { class: 'mk-calc' });
    var boundFields = [];

    function drawCalc() {
      calcBox.textContent = '';
      boundFields = [];
      max.el.hidden = state.type !== 'Points';
      if (state.type === 'Mark') return;
      var calcSel = BK.ui.select({ label: 'Přepočet', title: 'Přepočet', options: Object.keys(CALC_LABEL).map(function (k) { return { value: k, label: CALC_LABEL[k] }; }), value: state.calc, onChange: function (v) {
        state.calc = v;
        if (v !== 'NoCalculation' && state.bounds.every(function (x) { return !x; })) state.bounds = BOUND_DEFAULT[v].slice();
        if (v === 'CalculateMarks') state.bounds = [1, 3, 5, 7].reduce(function (acc, i) { return acc.concat([state.bounds[i], state.bounds[i]]); }, []);
        drawCalc();
        changed();
      } });
      calcBox.appendChild(calcSel.el);
      if (state.calc === 'NoCalculation') return;
      var slots = state.calc === 'CalculateMarks' ? [1, 3, 5, 7] : [0, 1, 2, 3, 4, 5, 6, 7];
      var grid = h('div', { class: 'mk-bounds' });
      slots.forEach(function (i) {
        var f = BK.ui.field({ label: t('Známka {m} pod', { m: BOUND_NAMES[i] }) + ' (%)', type: 'text', inputmode: 'numeric', value: String(state.bounds[i]), onInput: function (v) {
          var n = parseInt(v, 10);
          state.bounds[i] = isNaN(n) ? v : n;
          if (state.calc === 'CalculateMarks') state.bounds[i - 1] = state.bounds[i];
          changed();
        } });
        f.slot = i;
        boundFields.push(f);
        grid.appendChild(f.el);
      });
      calcBox.append(grid);
    }
    drawCalc();

    var pub = publishInput(init, changed);

    function read() {
      return {
        weight: state.weight, caption: caption.value(), date: date.value(), theme: theme.value(), color: state.color,
        type: state.type, max: max.value(), calc: state.calc, bounds: state.bounds.slice(),
        delayed: pub.delayed(), day: pub.day(), time: pub.time()
      };
    }

    function check() {
      var bad = false;
      if (!state.weight) {
        weightErr.textContent = t('Vyberte typ');
        weightErr.hidden = false;
        bad = true;
      } else weightErr.hidden = true;
      var c = caption.value().trim();
      if (!c) {
        caption.setError(t('pole nemůže být prázdné'));
        bad = true;
      } else if (c.length > 25) {
        caption.setError(t('Max. délka je 25 znaků'));
        bad = true;
      } else caption.setError('');
      if (state.type === 'Points') {
        var m = max.value().trim();
        if (!m) {
          max.setError(t('Zapište body'));
          bad = true;
        } else if (!/^\d+$/.test(m) || +m < 1) {
          max.setError(t('Zadejte celé kladné číslo'));
          bad = true;
        } else max.setError('');
      }
      if (state.type !== 'Mark' && state.calc !== 'NoCalculation') {
        boundFields.forEach(function (f, j) {
          var v = String(f.value()).trim();
          var n = Number(v);
          var msg = '';
          if (!/^\d+$/.test(v) || n > 100) msg = t('Hodnota musí být mezi 0 a 100');
          else {
            var prev = boundFields[j - 1];
            var next = boundFields[j + 1];
            if (prev && /^\d+$/.test(String(prev.value()).trim()) && n >= Number(prev.value())) msg = t('Musí být menší než {n}', { n: prev.value().trim() });
            else if (next && /^\d+$/.test(String(next.value()).trim()) && n <= Number(next.value())) msg = t('Musí být větší než {n}', { n: next.value().trim() });
          }
          f.setError(msg);
          if (msg) bad = true;
        });
      }
      var pe = pub.check(date.value());
      pub.setError(pe);
      if (pe) bad = true;
      return !bad;
    }

    function boundaries() {
      if (state.type === 'Mark' || state.calc === 'NoCalculation') return [0, 0, 0, 0, 0, 0, 0, 0];
      var b = state.bounds.map(function (x) { return parseInt(x, 10) || 0; });
      if (state.calc === 'CalculateMarks') return [b[1], b[1], b[3], b[3], b[5], b[5], b[7], b[7]];
      return b;
    }

    function body() {
      var o = {};
      if (edit && edit.Id) o.Id = edit.Id;
      if (state.color) o.Color = state.color;
      if (edit && edit.Order !== undefined && edit.Order !== null) o.Order = edit.Order;
      o.MarkDate = date.value() ? wire(date.value(), '00:00') : null;
      o.PublishDate = pub.wire();
      o.PointsMax = state.type === 'Mark' ? 0 : state.type === 'Points' ? parseInt(max.value(), 10) : 100;
      o.Caption = caption.value().trim();
      o.Theme = theme.value().trim() || '';
      o.MarkWeightId = state.weight || null;
      o.MarkingType = state.type;
      o.MarkCalculationType = state.type === 'Mark' ? 'NoCalculation' : state.calc;
      o.MarkCalculationBoundaries = boundaries();
      return o;
    }

    var busy = false;
    var submitBtn = BK.ui.button({ label: edit ? 'Uložit úpravy' : 'Vytvořit sloupec klasifikace', size: 'l', block: true, onClick: submit });

    function warnings() {
      if (!pub.delayed()) return Promise.resolve(true);
      var when = localDate(pub.day(), pub.time());
      var steps = [];
      if (when && when.getTime() > Date.now() + 7 * 86400000) {
        steps.push({ title: 'Datum zveřejnění po týdnu', body: t('Je zadán datum zveřejnění o více než týden do budoucna. Opravdu uložit?') });
      }
      var end = schoolYearEnd();
      if (when && when > end) {
        steps.push({ title: 'Datum zveřejnění po uplynutí školního roku', body: t('Je zadán datum zveřejnění po {d} Opravdu uložit?', { d: pad(end.getDate()) + '.' + pad(end.getMonth() + 1) + '.' }) });
      }
      return steps.reduce(function (p, s) {
        return p.then(function (ok) {
          if (!ok) return false;
          return BK.ui.dialog({ title: s.title, body: h('p', null, s.body), actions: [{ label: 'Zrušit', value: false }, { label: 'Uložit', value: true }] });
        });
      }, Promise.resolve(true));
    }

    function submit() {
      touched = true;
      if (!check()) {
        var first = el.querySelector('.field.err, .mk-val-err:not([hidden])');
        if (first && first.scrollIntoView) first.scrollIntoView({ block: 'center', behavior: BK.ui.reducedMotion() ? 'instant' : 'smooth' });
        return;
      }
      if (busy) return;
      busy = true;
      submitBtn.disabled = true;
      var free = function () {
        busy = false;
        submitBtn.disabled = false;
      };
      warnings().then(function (ok) {
        if (!ok) {
          free();
          return;
        }
        var b = body();
        var w = weights.filter(function (x) { return x.Id === state.weight; })[0];
        var summary = [];
        if (api.atom) summary.push(['Úvazek', atomParts(api.atom).big]);
        summary.push(['Název', b.Caption]);
        if (w) summary.push(['Typ', (w.Abbrev ? w.Abbrev + ' | ' : '') + (w.Name || '')]);
        summary.push(['Datum', b.MarkDate ? u.fmtDate(date.value()) : '']);
        if (b.Theme) summary.push(['Téma', b.Theme]);
        summary.push(['Způsob hodnocení', state.type === 'Points' ? t('Body (max {n})', { n: b.PointsMax }) : t(TYPE_LABEL[state.type])]);
        if (state.type !== 'Mark') summary.push(['Přepočet', t(CALC_LABEL[b.MarkCalculationType])]);
        summary.push(['Zveřejnění', pub.delayed() ? fmtPub(pub.day(), pub.time()) : t('Ihned')]);
        BK.ui.confirmWrite({
          title: edit ? 'Upravit klasifikaci' : 'Nový sloupec klasifikace',
          summary: summary,
          confirmLabel: edit ? 'Uložit úpravy' : 'Vytvořit sloupec',
          successText: 'Sloupec uložen',
          run: function () { return BK.api.post(Q.saveHeader(atomId), b); }
        }).then(function (res) {
          free();
          if (!res) return;
          dirty = false;
          clearDraft(key);
          if (back) {
            BK.back();
          } else BK.go('#/klasifikace?uvazek=' + u.enc(atomId), true);
        });
      });
    }

    if (draft) el.appendChild(draftBar(function () { clearDraft(key); BK.router.refresh(); }));
    el.append(
      BK.ui.card(h('div', { class: 'mk-form' },
        h('div', { class: 'mk-typerow' }, h('div', { class: 'mk-typesel' }, weightSel.el, weightErr), h('div', { class: 'mk-colorbox' }, h('span', { class: 'label' }, t('Barva')), swatch)),
        caption.el, date.el, theme.el), { cls: 'mk-fcard' }),
      BK.ui.card(h('div', { class: 'mk-form' }, typeSel.el, max.el, calcBox), { cls: 'mk-fcard' }),
      BK.ui.card(pub.el, { flush: true, cls: 'mk-fcard mk-pubcard' }),
      h('div', { class: 'mk-submit' }, submitBtn));
    return api;
  }

  BK.route('#/klasifikace/*', {
    title: function (params, query) {
      var rest = (params && params.rest) || '';
      if (/^sloupec\//.test(rest)) return query && query.header ? 'Upravit klasifikaci' : 'Nový sloupec klasifikace';
      return 'Klasifikace';
    },
    nav: 'marking',
    cls: 'marking',
    render: function (el, params, query) {
      if (!hasUser(el)) return;
      if (!BK.user.hasModule('Marking')) {
        noAccess(el);
        return;
      }
      var rest = (params.rest || '').replace(/\/+$/, '');
      if (!rest) {
        renderSheet(el, query || {});
        return;
      }
      var m = /^sloupec\/([^/]+)$/.exec(rest);
      if (m) {
        renderHeaderForm(el, m[1], (query && query.header) || null);
        return;
      }
      el.appendChild(BK.ui.empty('alert-circle', t('Položka nenalezena.')));
    }
  });
})();
