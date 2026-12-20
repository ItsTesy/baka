(function () {
  'use strict';
  var BK = window.BK;
  var h = BK.util.h;
  var U = BK.util;
  var t = function (s, v) { return BK.t(s, v); };

  var DAY = 86400000;
  var TYPE_COLORS = ['--accent', '--allday', '--ok', '--warn', '--sender-school', '--flag-green'];
  var FILTERS = [
    { id: 'all', label: 'Všechny akce' },
    { id: 'public', label: 'Veřejné akce' },
    { id: 'user', label: 'Moje akce' }
  ];
  var SETS = [
    ['Teachers', 'Učitelé'],
    ['TeacherSets', 'Výběr učitelů'],
    ['Classes', 'Třídy'],
    ['ClassSets', 'Výběr tříd'],
    ['Students', 'Žáci'],
    ['Rooms', 'Místnosti'],
    ['RoomSets', 'Výběr místností']
  ];
  var MESSAGE_PATH = '/api/3/komens/message';
  var TYPES_PATH = '/api/3/komens/message-types?asDirector=';
  var quickDrafts = new WeakMap();

  function str(v) { return v === undefined || v === null ? '' : String(v).trim(); }

  function list(v) { return Array.isArray(v) ? v : []; }

  function personName(p) {
    if (!p) return '';
    var name = str(p.Name);
    var abbrev = str(p.Abbrev);
    return name || abbrev;
  }

  function roomName(p) {
    var name = str(p.Name);
    var abbrev = str(p.Abbrev);
    if (abbrev && name && name.toLowerCase() !== abbrev.toLowerCase()) return abbrev + ' (' + name + ')';
    return abbrev || name;
  }

  function hash(s) {
    var n = 0;
    s = str(s);
    for (var i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) | 0;
    return Math.abs(n);
  }

  function typeColor(type) {
    if (!type) return TYPE_COLORS[0];
    return TYPE_COLORS[hash(type.Id || type.Name) % TYPE_COLORS.length];
  }

  function eventsOf(data) {
    return data && Array.isArray(data.Events) ? data.Events.filter(Boolean) : [];
  }

  function union(pub, mine) {
    var seen = {};
    var out = [];
    pub.concat(mine).forEach(function (e) {
      var key = str(e.Id) || JSON.stringify(e);
      if (seen[key]) return;
      seen[key] = true;
      out.push(e);
    });
    return out;
  }

  function expand(events) {
    var out = [];
    events.forEach(function (ev) {
      var times = list(ev.Times).filter(function (tm) { return tm && (tm.StartTime || tm.EndTime); });
      times.forEach(function (tm, ti) {
        var start = U.parseInstant(tm.StartTime || tm.EndTime);
        var end = U.parseInstant(tm.EndTime || tm.StartTime);
        var d0 = U.parseDay(tm.StartTime || tm.EndTime);
        var d1 = U.parseDay(tm.EndTime || tm.StartTime);
        if (!d0 || !start) return;
        if (!d1 || d1 < d0) d1 = d0;
        var total = Math.round((d1 - d0) / DAY) + 1;
        if (total > 400) total = 1;
        for (var i = 0; i < total; i++) {
          var day = U.addDays(d0, i);
          out.push({
            ev: ev,
            time: tm,
            timeIndex: ti,
            day: day,
            key: U.isoDate(day),
            start: start,
            end: end || start,
            part: i,
            parts: total,
            uid: str(ev.Id) + '|' + ti + '|' + i
          });
        }
      });
    });
    return out;
  }

  function timeText(x, modern) {
    if (x.time.WholeDay) return t('Celý den');
    if (x.parts > 1) {
      if (x.part === 0) return t('od {time}', { time: U.fmtTime(x.start) });
      if (x.part === x.parts - 1) return t('do {time}', { time: U.fmtTime(x.end) });
      return t('Celý den');
    }
    var a = U.fmtTime(x.start);
    var b = U.fmtTime(x.end);
    if (a === b) return a;
    return modern ? [a, h('span', { class: 'ev-end' }, b)] : a + ' - ' + b;
  }

  function daysLeft(day) {
    return Math.round((U.parseDay(day) - U.today()) / DAY);
  }

  function ongoing(x) {
    var now = Date.now();
    return x.start && x.end && x.start.getTime() <= now && now <= x.end.getTime() && U.sameDay(x.day, new Date());
  }

  function canWriteMessages() {
    return BK.user.hasRight('Komens', 'SendMessages');
  }

  function asDirector() {
    return !BK.profile.oneTime && BK.user.hasRight('Komens', 'SendMessageAsDirector') && !!BK.setting('komens.asDirector.' + BK.profile.id, false);
  }

  function textToHtml(text) {
    var lines = String(text).replace(/\r/g, '').split('\n');
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    return lines.map(function (l) { return l.trim() ? '<p>' + U.esc(l) + '</p>' : '<p><br/></p>'; }).join('');
  }

  function quickMessage(teacher) {
    var profile = BK.profile;
    var name = personName(teacher);
    var code = str(teacher.Id);
    var director = asDirector();
    var body = h('div', { class: 'ev-qm' }, BK.ui.skeleton('lines'));
    var actions = h('div', { class: 'ev-qm-actions' });
    var s = BK.ui.sheet({
      title: t('Zpráva pro:') + ' ' + name,
      content: [body, actions],
      cls: 'ev-qm-sheet'
    });

    function denied(text) {
      body.textContent = '';
      body.appendChild(h('div', { class: 'ev-qm-denied', role: 'alert' },
        BK.ui.icon('lock', 24), h('div', null, h('strong', null, t('Chyba')), h('p', null, text))));
      actions.textContent = '';
      actions.appendChild(BK.ui.button({ label: 'Zavřít', kind: 'secondary', block: true, onClick: function () { s.close(); } }));
    }

    BK.api.get(TYPES_PATH + (director ? 'true' : 'false')).then(function (r) {
      if (s.closed) return;
      var types = r.data && Array.isArray(r.data.MessageTypes) ? r.data.MessageTypes : [];
      var mt = types.filter(function (x) { return x && x.Abbreviation === 'OBECNA'; })[0];
      var rt = mt && list(mt.RecipientsTypes).filter(function (x) { return x && x.Code === 'U'; })[0];
      var rec = rt && list(rt.Recipients).filter(function (x) { return x && str(x.Code) === code; })[0];
      if (!rec) {
        denied(t('K tomuto typu zpráv vám škola neudělila přístup'));
        return;
      }
      form(mt, rt, rec);
    }, function (err) {
      if (s.closed) return;
      denied(BK.ui.errorText(err));
    });

    function form(mt, rt, rec) {
      var drafts = quickDrafts.get(profile);
      if (!drafts) {
        drafts = Object.create(null);
        quickDrafts.set(profile, drafts);
      }
      var draft = drafts[code] || { title: '', text: '' };
      drafts[code] = draft;
      var title = mt.HasTitle ? BK.ui.field({ label: 'Titulek', value: draft.title, maxlength: 255, counter: false, onInput: function (v) { draft.title = v; } }) : null;
      var text = BK.ui.field({ label: 'Text zprávy', type: 'textarea', rows: 6, placeholder: 'Začněte psát...', value: draft.text, onInput: function (v) { draft.text = v; } });
      body.textContent = '';
      body.appendChild(h('div', { class: 'ev-qm-to' },
        BK.ui.avatar(str(rec.DisplayName) || name, 32),
        h('div', { class: 'ev-qm-who' },
          h('span', { class: 'ev-qm-name' }, str(rec.DisplayName) || str(rec.Name) || name),
          h('span', { class: 'ev-qm-type' }, str(mt.Name) + (rt.Name ? ' | ' + str(rt.Name) : '')))));
      if (title) body.appendChild(title.el);
      body.appendChild(text.el);
      actions.textContent = '';
      var send = BK.ui.button({ label: 'Odeslat', icon: 'send', size: 'l', block: true, onClick: submit });
      actions.appendChild(send);
      actions.appendChild(BK.ui.button({ label: 'Celý formulář', icon: 'pencil', kind: 'tertiary', block: true, onClick: function () {
        if (s.closed || send.disabled || BK.profile !== profile) return;
        if (!BK.komens.compose({ type: mt.Abbreviation, rt: rt.Code, to: code },
          { title: title ? title.value() : '', text: text.value(), asDirector: director })) return;
        delete drafts[code];
        s.close();
      } }));
      setTimeout(function () { (title && !draft.title ? title : text).focus(); }, 250);

      function submit() {
        var ok = true;
        if (title && !title.value().trim()) {
          title.setError(t('Vyplňtě prosím titulek'));
          ok = false;
        }
        if (!text.value().trim()) {
          text.setError(t('Zpráva nesmí být prázdná'));
          ok = false;
        }
        if (!ok) return;
        var payload = {
          MessageType: mt.Abbreviation,
          Title: title ? title.value().trim() : null,
          Text: textToHtml(text.value()),
          RecipientType: rt.Code,
          Recipients: [rec.Code],
          Lifetime: null,
          DateFrom: null,
          DateTo: null,
          PreviousMessageId: null,
          CopyForClassTeacher: false,
          CopyForParent: false,
          CopyForStudent: false,
          CopyForDirector: false,
          EmailNotification: false,
          SendAsDirector: director,
          RequireConfirmation: false,
          TypeOfRatingType: null,
          TypeOfRatingId: null,
          Scale: null,
          Attachments: [],
          DraftDate: null
        };
        var preview = text.value().trim();
        if (preview.length > 140) preview = preview.slice(0, 140) + '…';
        var summary = [['Komu', str(rec.DisplayName) || name], ['Typ zprávy', str(mt.Name) || mt.Abbreviation]];
        if (title) summary.push(['Titulek', payload.Title]);
        if (director) summary.push(['Odeslat jako ředitel', t('Ano')]);
        summary.push(['Text zprávy', preview]);
        send.disabled = true;
        BK.ui.confirmWrite({
          title: 'Odeslat zprávu?',
          summary: summary,
          confirmLabel: 'Odeslat',
          successText: 'Zpráva byla odeslána',
          run: function () { return BK.api.post(MESSAGE_PATH, payload); }
        }).then(function (res) {
          send.disabled = false;
          if (!res) return;
          delete drafts[code];
          s.close();
          BK.refresh();
        });
      }
    }
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function calendarText(x) {
    var ev = x.ev;
    var when;
    var d0 = U.parseDay(x.time.StartTime || x.time.EndTime);
    var d1 = U.parseDay(x.time.EndTime || x.time.StartTime);
    if (x.time.WholeDay) {
      when = U.sameDay(d0, d1) ? U.fmtDate(d0) + ', ' + t('Celý den') : U.fmtDate(d0) + ' - ' + U.fmtDate(d1);
    } else if (U.sameDay(d0, d1)) {
      when = U.fmtDate(d0) + ' ' + U.fmtTime(x.start) + ' - ' + U.fmtTime(x.end);
    } else {
      when = U.fmtDate(d0) + ' ' + U.fmtTime(x.start) + ' - ' + U.fmtDate(d1) + ' ' + U.fmtTime(x.end);
    }
    var rooms = list(ev.Rooms).concat(list(ev.RoomSets)).map(roomName).filter(Boolean).join(', ');
    return [str(ev.Title), when, rooms, str(ev.Description), str(ev.Note)].filter(Boolean).join('\n');
  }

  function addToCalendar(x, pid) {
    var session = BK.session;
    BK.ui.dialog({
      title: 'Přidat do kalendáře',
      body: 'Uložit do kalendáře?',
      actions: [{ label: 'Ne', value: false }, { label: 'Ano', value: true, kind: 'primary' }]
    }).then(function (yes) {
      if (!yes || (BK.ios && (session !== BK.session || !BK.profile || BK.profile.id !== pid || BK.profile.oneTime))) return;
      var ev = x.ev;
      var A = window.Android;
      var allDay = !!x.time.WholeDay;
      var begin = allDay ? U.parseDay(x.time.StartTime || x.time.EndTime) : x.start;
      var end = allDay ? U.addDays(U.parseDay(x.time.EndTime || x.time.StartTime), 1) : x.end;
      var rooms = list(ev.Rooms).concat(list(ev.RoomSets)).map(roomName).filter(Boolean).join(', ');
      var desc = [str(ev.Description), str(ev.Note)].filter(Boolean).join('\n\n');
      function fallback() {
        if (BK.ios) {
          if (session === BK.session) BK.ui.toast(t('Ukládání se nezdařilo'));
          return;
        }
        BK.native.share(calendarText(x)).catch(function (e) { BK.ui.toast(BK.ui.errorText(e)); });
      }
      if (!BK.ios && !(A && typeof A.addToCalendar === 'function')) return fallback();
      var args = [str(ev.Title), desc, rooms, String(begin.getTime()), String(end.getTime()), allDay ? 'true' : 'false'];
      if (BK.ios) args.push(pid);
      BK.native.addToCalendar.apply(BK.native, args).then(function (ok) {
        if (ok === false) fallback();
      }, fallback);
    });
  }

  function detailRow(label, value) {
    return h('div', { class: 'ev-det' }, h('span', { class: 'ev-det-k' }, t(label)), h('div', { class: 'ev-det-v' }, value));
  }

  function teacherList(people, canWrite) {
    return h('div', { class: 'ev-people' }, people.map(function (p) {
      var name = personName(p);
      var msg = canWrite && str(p.Id) ? h('button', {
        type: 'button',
        class: 'ev-msg',
        'aria-label': t('Zpráva pro:') + ' ' + name,
        title: t('Napsat zprávu'),
        onclick: function (e) { e.stopPropagation(); quickMessage(p); }
      }, BK.ui.icon('mail', 20)) : null;
      return h('div', { class: 'ev-person' }, h('span', null, name), msg);
    }));
  }

  function card(x, state) {
    var ev = x.ev;
    var color = typeColor(ev.EventType);
    var open = !!state.open[x.uid];
    var left = daysLeft(x.day);
    var canWrite = canWriteMessages();
    var modern = BK.uiStyle.current() === 'modern';
    var meta = h('div', { class: 'ev-meta' },
      h('span', { class: 'ev-time' }, modern ? null : BK.ui.icon('clock', 16), timeText(x, modern)));
    var flags = h('div', { class: 'ev-flags' });
    if (x.parts > 1) (modern ? flags : meta).appendChild(h('span', { class: 'ev-part' }, t('{n}. den z {total}', { n: x.part + 1, total: x.parts })));
    var typeName = ev.EventType ? str(ev.EventType.Name) || str(ev.EventType.Abbrev) : '';
    if (typeName) flags.appendChild(h('span', { class: 'tag ev-type', style: { '--c': 'var(' + color + ')' } }, typeName));
    if (ongoing(x)) flags.appendChild(BK.ui.tag('Probíhá', '--ongoing'));
    if (left > 0) flags.appendChild(h('span', { class: 'ev-left' }, left === 1 ? t('Zítra') : t('Zbývajících dní') + ': ' + left));

    var pid = BK.profile && BK.profile.id;
    var calBtn = BK.ios && (!pid || BK.profile.oneTime) ? null : h('button', {
      type: 'button',
      class: 'ev-cal',
      'aria-label': t('Přidat do kalendáře') + (modern && ev.Title ? ': ' + ev.Title : ''),
      title: t('Přidat do kalendáře'),
      onclick: function (e) { e.stopPropagation(); addToCalendar(x, pid); }
    }, BK.ui.icon('calendar-event', 24));

    var desc = str(ev.Description);
    var descEl = desc ? h('div', { class: 'ev-desc' }, BK.ui.text(desc)) : null;

    var details = h('div', { class: 'ev-details', hidden: !open });
    SETS.forEach(function (s) {
      var people = list(ev[s[0]]).filter(function (p) { return p && (str(p.Name) || str(p.Abbrev)); });
      if (!people.length) return;
      var value;
      if (s[0] === 'Teachers') value = teacherList(people, canWrite);
      else if (s[0] === 'Rooms' || s[0] === 'RoomSets') value = people.map(roomName).join(', ');
      else value = people.map(personName).join(', ');
      details.appendChild(detailRow(s[1], value));
    });
    if (str(ev.Note)) details.appendChild(detailRow('Poznámka', BK.ui.text(str(ev.Note))));
    if (ev.DateChanged) details.appendChild(h('div', { class: 'ev-changed' }, t('Změněno') + ' ' + U.fmtDateTime(ev.DateChanged)));
    var hasMore = details.childNodes.length > 0 || (desc && desc.length > 90);

    if (descEl && hasMore && !open) descEl.classList.add('clamp');
    var title = str(ev.Title) || t('Bez názvu');
    var chev = hasMore ? h('span', { class: 'ev-chev' + (open ? ' up' : '') }, BK.ui.icon('chevron-down', 20)) : null;
    var disclosure = hasMore ? h('button', {
      type: 'button', class: 'ev-toggle', 'aria-expanded': String(open), onclick: toggle
    }, h('span', null, title), chev) : null;
    var el = h('article', {
      class: 'card ev-card' + (open ? ' open' : '') + (hasMore ? ' tappable' : ''),
      style: { '--c': 'var(' + color + ')' },
      dataset: { id: str(ev.Id) },
      onclick: hasMore ? function (e) {
        if (!e.target.closest('a, button')) toggle();
      } : null
    },
    h('div', { class: 'ev-head' }, h('h3', { class: 'ev-title' }, disclosure || title), calBtn),
    meta, flags.childNodes.length ? flags : null, descEl, details);

    function toggle() {
      open = !open;
      if (open) state.open[x.uid] = true;
      else delete state.open[x.uid];
      el.classList.toggle('open', open);
      disclosure.setAttribute('aria-expanded', String(open));
      details.hidden = !open;
      if (descEl) descEl.classList.toggle('clamp', !open);
      if (chev) chev.classList.toggle('up', open);
    }
    return el;
  }

  function monthLabel(d) {
    var m = U.fmtMonth(d);
    return m.charAt(0).toUpperCase() + m.slice(1) + ' ' + d.getFullYear();
  }

  function dayGroup(key, items, state) {
    var d = items[0].day;
    var isToday = U.sameDay(d, new Date());
    return h('section', { class: 'ev-day' + (isToday ? ' today' : ''), dataset: { day: key } },
      h('div', { class: 'ev-date', 'aria-label': U.fmtDate(d) },
        h('span', { class: 'ev-dnum num' }, String(d.getDate())),
        h('span', { class: 'ev-dwd' }, U.fmtWeekday(d, BK.uiStyle.current() === 'modern')),
        isToday ? h('span', { class: 'ev-dtoday' }, t('Dnes')) : null),
      h('div', { class: 'ev-items' }, items.map(function (x) { return card(x, state); })));
  }

  BK.route('#/akce', {
    title: 'Plán akcí',
    nav: 'events',
    cls: 'events',
    render: function (el, params, query) {
      function denied() { return !!BK.user.data && !BK.user.hasModule('Events'); }
      function lock() {
        el.textContent = '';
        BK.ui.setTabs(null);
        BK.ui.setActions([]);
        el.appendChild(BK.ui.empty('lock', t('Nemáte oprávnění k provedení této akce')));
      }
      if (denied()) {
        lock();
        var onLate = function () { if (!denied()) BK.router.refresh(); };
        BK.events.on('user', onLate);
        return function () { BK.events.off('user', onLate); };
      }
      var state = {
        tab: query.tab === 'minule' ? 'passed' : 'upcoming',
        filter: BK.setting('events.filter', 'all'),
        type: null,
        open: {},
        focus: query.id ? str(query.id) : null,
        pub: [],
        mine: [],
        loaded: false,
        locked: false
      };
      if (!FILTERS.some(function (f) { return f.id === state.filter; })) state.filter = 'all';
      if (state.focus) state.filter = 'all';

      var tabs = BK.ui.tabs({
        items: [{ id: 'upcoming', label: 'Nadcházející' }, { id: 'passed', label: 'Minulé' }],
        value: state.tab,
        swipe: el,
        onChange: function (id) {
          state.tab = id;
          draw();
          window.scrollTo(0, 0);
        }
      });
      BK.ui.setTabs(tabs.el);

      var seg = BK.ui.segmented({
        items: FILTERS,
        value: state.filter,
        onChange: function (id) {
          state.filter = id;
          BK.setSetting('events.filter', id);
          draw();
        }
      });
      var typeRow = h('div', { class: 'chips ev-typechips' });
      var body = h('div', { class: 'ev-body' });
      el.append(h('div', { class: 'ev-filter' }, seg.el), typeRow, body);

      function source() {
        if (state.filter === 'public') return state.pub;
        if (state.filter === 'user') return state.mine;
        return union(state.pub, state.mine);
      }

      function allTypes() {
        var seen = {};
        var out = [];
        union(state.pub, state.mine).forEach(function (e) {
          var ty = e.EventType;
          var id = ty && (str(ty.Id) || str(ty.Name));
          if (!id || seen[id]) return;
          seen[id] = true;
          out.push({ id: id, name: str(ty.Name) || str(ty.Abbrev) || id, color: typeColor(ty) });
        });
        return out.sort(function (a, b) { return a.name.localeCompare(b.name, 'cs'); });
      }

      function typeId(e) {
        var ty = e.EventType;
        return ty ? str(ty.Id) || str(ty.Name) : '';
      }

      function pickType() {
        var types = allTypes();
        var s = BK.ui.sheet({
          title: 'Vyberte typ události',
          content: h('div', { class: 'pick-list' }, [{ id: null, name: t('Všechny typy') }].concat(types).map(function (ty) {
            var on = state.type === ty.id;
            return BK.ui.row({
              title: ty.name,
              lead: ty.color ? h('span', { class: 'ev-tdot', style: { background: 'var(' + ty.color + ')' } }) : h('span', { class: 'ev-tdot none' }),
              trailing: on ? BK.ui.icon('check', 20, 'pick-check') : h('span'),
              active: on,
              onClick: function () {
                s.close();
                state.type = ty.id;
                draw();
              }
            });
          }))
        });
      }

      function actions() {
        BK.ui.setActions(allTypes().length > 1 || state.type ? [{ icon: 'filter', label: t('Vyberte typ události'), onClick: pickType, active: !!state.type, badge: !!state.type }] : []);
      }

      function drawTypeRow() {
        typeRow.textContent = '';
        if (!state.type) {
          typeRow.hidden = true;
          return;
        }
        var ty = allTypes().filter(function (x) { return x.id === state.type; })[0];
        if (!ty) {
          state.type = null;
          typeRow.hidden = true;
          return;
        }
        typeRow.hidden = false;
        typeRow.appendChild(BK.ui.chip({ label: ty.name, icon: 'filter', onRemove: function () { state.type = null; draw(); }, onClick: pickType }));
      }

      function draw() {
        if (!state.loaded || state.locked) return;
        actions();
        drawTypeRow();
        var today = U.today();
        var items = expand(source()).filter(function (x) {
          if (state.type && typeId(x.ev) !== state.type) return false;
          return state.tab === 'passed' ? x.day < today : x.day >= today;
        });
        if (state.focus) {
          var hit = items.some(function (x) { return str(x.ev.Id) === state.focus; });
          if (!hit) {
            var other = expand(source()).filter(function (x) { return str(x.ev.Id) === state.focus; });
            if (other.length && state.tab === 'upcoming' && other.every(function (x) { return x.day < today; })) {
              state.tab = 'passed';
              tabs.set('passed');
              draw();
              return;
            }
          }
        }
        var asc = state.tab === 'upcoming';
        items.sort(function (a, b) {
          if (a.key !== b.key) return (a.key < b.key ? -1 : 1) * (asc ? 1 : -1);
          var wa = a.time.WholeDay || (a.parts > 1 && a.part > 0) ? 0 : 1;
          var wb = b.time.WholeDay || (b.parts > 1 && b.part > 0) ? 0 : 1;
          if (wa !== wb) return wa - wb;
          var sa = a.part > 0 ? 0 : a.start.getHours() * 60 + a.start.getMinutes();
          var sb = b.part > 0 ? 0 : b.start.getHours() * 60 + b.start.getMinutes();
          if (sa !== sb) return sa - sb;
          return str(a.ev.Title).localeCompare(str(b.ev.Title), 'cs');
        });
        body.textContent = '';
        if (!items.length) {
          body.appendChild(h('div', { class: 'state' }, h('p', null, t('Žádné akce k zobrazení'))));
          return;
        }
        var month = '';
        var groupKey = '';
        var group = [];
        function flush() {
          if (group.length) body.appendChild(dayGroup(groupKey, group, state));
          group = [];
        }
        items.forEach(function (x) {
          var m = x.day.getFullYear() + '-' + x.day.getMonth();
          if (m !== month) {
            flush();
            month = m;
            body.appendChild(h('div', { class: 'section ev-month' }, h('h3', null, monthLabel(x.day))));
          }
          if (x.key !== groupKey) {
            flush();
            groupKey = x.key;
          }
          group.push(x);
        });
        flush();
        if (state.focus) {
          var target = body.querySelector('.ev-card[data-id="' + (window.CSS && CSS.escape ? CSS.escape(state.focus) : state.focus) + '"]');
          state.focus = null;
          if (target) {
            if (!target.classList.contains('open') && target.classList.contains('tappable')) target.click();
            target.classList.add('flash');
            setTimeout(function () { target.scrollIntoView({ block: 'center' }); }, 50);
          }
        }
      }

      BK.load([BK.Q.events, BK.Q.eventsMy], function (data) {
        state.pub = eventsOf(data[0]);
        state.mine = eventsOf(data[1]);
        state.loaded = true;
        draw();
      }, { el: body, skeleton: 'list' });

      function clockSig() {
        return U.isoDate(U.today()) + expand(source()).filter(ongoing).map(function (x) { return x.uid; }).join(',');
      }
      var sig = '';
      var timer = setInterval(function () {
        if (!state.loaded || document.hidden) return;
        var now = clockSig();
        if (sig && now !== sig) draw();
        sig = now;
      }, 60000);
      function onUser() {
        if (state.locked) return;
        if (denied()) {
          state.locked = true;
          clearInterval(timer);
          lock();
          return;
        }
        draw();
      }
      BK.events.on('user', onUser);
      return function () {
        clearInterval(timer);
        BK.events.off('user', onUser);
      };
    }
  });
})();
