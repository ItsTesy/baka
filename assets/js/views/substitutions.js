(function () {
  'use strict';
  var BK = window.BK;
  var u = BK.util;
  var h = u.h;
  var t = function (s, v) { return BK.t(s, v); };

  var dict = BK.I18N_DICT = BK.I18N_DICT || {};
  dict['Poslední změny v mém rozvrhu'] = { en: 'Latest changes to my timetable', uk: 'Останні зміни в моєму розкладі', vi: 'Thay đổi mới nhất trong thời khóa biểu của tôi' };
  dict['Otevřete svůj rozvrh. Od příští aktualizace uvidíte změny pro stejné dny.'] = {
    en: 'Open your timetable. Future updates will show changes for the same dates.',
    uk: 'Відкрийте свій розклад. Наступні оновлення покажуть зміни за ті самі дати.',
    vi: 'Mở thời khóa biểu. Những lần cập nhật sau sẽ hiển thị thay đổi cho cùng ngày.'
  };
  dict['Dříve: {text}'] = { en: 'Before: {text}', uk: 'Було: {text}', vi: 'Trước: {text}' };
  dict['Nyní: {text}'] = { en: 'Now: {text}', uk: 'Тепер: {text}', vi: 'Hiện tại: {text}' };
  dict['Zjištěno {date}'] = { en: 'Seen {date}', uk: 'Виявлено {date}', vi: 'Ghi nhận {date}' };
  dict['Suplování na {date}'] = { en: 'Substitutions for {date}', uk: 'Заміни на {date}', vi: 'Dạy thay ngày {date}' };

  var PERIODS = [
    { id: 'thisWeek', label: 'Tento týden', weeks: [0] },
    { id: 'nextWeek', label: 'Budoucí týden', weeks: [1] },
    { id: 'lastWeek', label: 'Minulý týden', weeks: [-1] },
    { id: 'current14Days', label: 'Aktuálních 14 dnů', weeks: [0, 1] },
    { id: 'next14Days', label: 'Budoucích 14 dnů', weeks: [1, 2] },
    { id: 'last14Days', label: 'Minulých 14 dnů', weeks: [-2, -1] },
    { id: 'customRange', label: 'Zadané období' }
  ];

  var TYPES = {
    Absence: ['A', 'Absence'], Substitution: ['S', 'Suplování'], Added: ['N', 'Nová'],
    Canceled: ['O', 'Odpadá'], Removed: ['O', 'Odpadá'], RoomChanged: ['M', 'Změna místnosti']
  };

  function period(id) {
    return PERIODS.filter(function (p) { return p.id === id; })[0] || PERIODS[0];
  }

  function weekOf(monday) {
    return { start: monday, end: u.addDays(monday, 6) };
  }

  function ranges(pid, from, to) {
    var p = period(pid);
    var mon = u.mondayOf(new Date());
    if (p.weeks) return p.weeks.map(function (w) { return weekOf(u.addDays(mon, w * 7)); });
    var a = u.parseDay(from) || mon;
    var b = u.parseDay(to) || u.addDays(mon, 6);
    if (b < a) { var x = a; a = b; b = x; }
    var out = [];
    for (var m = u.mondayOf(a); m <= b && out.length < 60; m = u.addDays(m, 7)) out.push(weekOf(m));
    return out;
  }

  function hint(list) {
    if (!list.length) return '';
    return '(' + u.fmtDate(list[0].start, false) + ' - ' + u.fmtDate(list[list.length - 1].end, false) + ')';
  }

  function yearStart() {
    var now = new Date();
    var d = new Date(u.schoolYear(now), 8, 1);
    return d > now ? new Date(d.getFullYear() - 1, 8, 1) : d;
  }

  function enabled(pid) {
    var p = period(pid);
    if (!p.weeks) return true;
    var list = ranges(p.id);
    return list[list.length - 1].end >= yearStart();
  }

  function versionAtLeast(v, min) {
    if (!v) return false;
    var a = String(v).split('.').map(Number);
    var b = min.split('.').map(Number);
    for (var i = 0; i < b.length; i++) {
      var x = a[i] || 0;
      if (x !== b[i]) return x > b[i];
    }
    return true;
  }

  var apiVer = null;
  function apiVersion() {
    if (BK.profile && BK.profile.apiVersion) apiVer = BK.profile.apiVersion;
    if (apiVer) return Promise.resolve(apiVer);
    var q = BK.Q.apiInfo;
    return Promise.resolve(BK.api.peek(q.method, q.path, q.body)).then(function (r) {
      if (r && r.data && r.data.ApiVersion) return r.data.ApiVersion;
      return BK.api.fetch(q).then(function (x) { return x && x.data && x.data.ApiVersion; });
    }).then(function (v) {
      if (v) apiVer = v;
      return v || null;
    }, function () { return null; });
  }

  function covers(data, week) {
    var a = data && u.parseDay(data.From);
    var b = data && u.parseDay(data.To);
    if (!a || !b) return true;
    return week.start >= a && week.end <= b;
  }

  function tagEl(text, tone) {
    return h('span', { class: 'tag', style: { '--c': 'var(' + tone + ')' } }, text);
  }

  function specFor(list) {
    var start = list[0].start;
    var end = list[list.length - 1].end;
    var mon = u.mondayOf(new Date());
    if (start >= mon && end <= u.addDays(mon, 13)) return BK.Q.substitutions;
    return { method: 'GET', path: '/api/3/substitutions?from=' + u.isoDate(start) + '&to=' + u.isoDate(end), body: '' };
  }

  function clean(s) { return s === undefined || s === null ? '' : String(s).trim(); }

  function timeText(c) {
    if (c.BeginTime && c.EndTime) return u.fmtTime(clean(c.BeginTime)) + ' - ' + u.fmtTime(clean(c.EndTime));
    return clean(c.Time).replace(/\s*-\s*/, ' - ').replace(/\b0(\d:)/g, '$1');
  }

  function subjectOf(c) {
    var li = c.ChangeLessonInfo;
    return clean(li && li.SubjectAbbrev) || clean(c.ChangeSubject && c.ChangeSubject.Abbrev);
  }

  function whoOf(li) {
    if (!li) return '';
    var cls = clean(li.ClassAbbrev);
    var grp = clean(li.GroupAbbrev);
    if (li.IsClassGroup || !grp) return cls;
    return cls && grp.indexOf(cls) < 0 ? cls + ' ' + grp : grp;
  }

  function look(c) {
    var type = c.ChangeType;
    return {
      badge: TYPES[type],
      tone: type === 'Added' ? 'added' : 'change',
      dashed: type === 'Canceled' || type === 'Removed' || type === 'Absence' ||
        (type === 'Substitution' && c.ChangeDisplayType === 'OriginalTeacher'),
      struck: type === 'Canceled' || type === 'Removed'
    };
  }

  function badge(letter, tone, dashed, label) {
    return h('span', { class: 'sub-badge ' + tone + (dashed ? ' dashed' : ''),
      role: label ? 'img' : null, 'aria-label': label || null, 'aria-hidden': label ? null : 'true' }, letter);
  }

  function changeRow(c, modern) {
    var lk = look(c);
    var li = c.ChangeLessonInfo;
    var subj = subjectOf(c);
    var who = BK.mod('privacy') ? '' : whoOf(li);
    var teacher = c.ChangeTeacher || {};
    var instructor = BK.teacherLabel && BK.teacherLabel(teacher.Id || (li && li.TeacherId) || c.TeacherId,
      clean(teacher.Name || teacher.Abbrev || (li && (li.TeacherName || li.TeacherAbbrev))));
    var room = clean(li && li.RoomAbbrev);
    var typeName = clean(c.TypeName);
    var desc = BK.mod('privacy') ? '' : clean(c.Description);
    var status = lk.badge && t(lk.badge[1]);
    if (!desc && !typeName) desc = status;
    var showType = typeName && desc.toLowerCase().indexOf(typeName.toLowerCase()) < 0;
    var hours = clean(c.Hours);
    var range = timeText(c);
    if (modern) {
      var times = range ? range.split(' - ') : [hours];
      var label = status || typeName;
      if (desc === label) desc = '';
      return h('div', { class: 'sub-row ' + lk.tone + (lk.dashed ? ' off' : '') + (lk.struck ? ' struck' : '') },
        h('div', { class: 'sub-time' }, times.map(function (time) { return h('span', null, time); })),
        h('div', { class: 'sub-main' },
          h('div', { class: 'sub-title' },
            lk.badge ? badge(lk.badge[0], lk.tone, lk.dashed) : null,
            label ? h('span', null, label) : null,
            subj ? h('span', { class: 'sub-subj' }, subj) : null),
          desc ? h('div', { class: 'sub-desc' }, desc) : null,
          h('div', { class: 'sub-meta' },
            hours && range ? h('span', null, hours) : null,
            instructor,
            who || room ? h('span', { class: 'sub-info' },
              who ? h('span', { class: 'sub-who' }, who) : null,
              room ? h('span', { class: 'sub-room' }, t('Místnost') + ': ' + room) : null) : null,
            showType && typeName !== label ? h('span', null, typeName) : null)));
    }
    var time = range ? h('span', { class: 'sub-time' }, range) : null;
    var info = who || room ? h('span', { class: 'sub-info' },
      who ? h('span', { class: 'sub-who' }, who) : null,
      room ? h('span', { class: 'sub-room' }, room) : null) : null;
    return h('div', { class: 'sub-row ' + lk.tone + (lk.dashed ? ' dashed' : '') + (lk.struck ? ' struck' : '') },
      lk.badge ? badge(lk.badge[0], lk.tone, lk.dashed, status) : null,
      h('div', { class: 'sub-main' },
        h('div', { class: 'sub-title' },
          hours || subj ? h('span', { class: 'sub-period' },
            hours ? h('span', { class: 'sub-hour' }, hours) : null,
            hours && subj ? h('span', { class: 'sub-sep', 'aria-hidden': 'true' }, ' · ') : null,
            subj ? h('span', { class: 'sub-subj' }, subj) : null) : null),
        desc ? h('div', { class: 'sub-desc' }, desc) : null,
        h('div', { class: 'sub-meta' }, time, instructor,
          showType ? tagEl(typeName, lk.tone === 'added' ? '--added' : '--change') : null)),
      info);
  }

  function legendSheet() {
    function item(lead, label) {
      return h('div', { class: 'sub-legend-row' }, lead, h('span', null, t(label)));
    }
    function sample(dashed) {
      return h('span', { class: 'sub-info sample' + (dashed ? ' dashed' : '') }, h('span', { class: 'sub-who' }, '1.A'));
    }
    var rows = ['Substitution', 'Canceled', 'RoomChanged', 'Added', 'Absence'].map(function (type) {
      var lk = look({ ChangeType: type });
      return item(badge(lk.badge[0], lk.tone, lk.dashed), lk.badge[1]);
    });
    rows.push(item(sample(true), 'Mé odpadnuté hodiny'), item(sample(false), 'Mé aktivní hodiny'));
    BK.ui.sheet({ title: 'Legenda', cls: 'sub-legend', content: h('div', { class: 'sub-legend-list' }, rows) });
  }

  var better = 'betterSubstitutions';

  function comparisons() {
    var saved = BK.mods.get(better, {});
    var epoch = BK.mods.epoch(better);
    return saved.epoch === epoch && saved.days ? saved : { epoch: epoch, days: {} };
  }

  function observe(e) {
    if (!BK.mod(better) || e.method !== 'GET' || !/^\/api\/3\/timetable\/actual\?date=\d{4}-\d\d-\d\d$/.test(e.path)) return;
    var tt = e.data;
    if (!tt || !Array.isArray(tt.Days) || tt.HasMore || tt.NextPage) return;
    function labels(items) {
      var m = new Map();
      (items || []).forEach(function (item) { m.set(String(item.Id), clean(item.Abbrev || item.Name)); });
      return function (id) { return m.get(String(id)) || clean(id); };
    }
    var subject = labels(tt.Subjects), teacher = labels(tt.Teachers), room = labels(tt.Rooms), group = labels(tt.Groups);
    var hours = new Map();
    (tt.Hours || []).forEach(function (hr) { hours.set(String(hr.Id), hr); });
    var prev = comparisons();
    var days = Object.assign({}, prev.days);
    var changed = false;
    tt.Days.forEach(function (d) {
      if (!d || !Array.isArray(d.Atoms) || !u.parseDay(d.Date) || d.HasMore || d.NextPage) return;
      var date = u.dateOnly(d.Date);
      if (date !== u.isoDate(u.parseDay(date))) return;
      var old = days[date];
      if (old && old.ts > e.ts) return;
      var atoms = d.Atoms.concat(d.AssistanceAtoms || []);
      if (atoms.length > 40 || atoms.some(function (a) { return !a || (a.HourId == null && !a.Start); })) return;
      var rows = atoms.map(function (a) {
        var hr = hours.get(String(a.HourId)) || {};
        var ch = a.Change || {}, replacement = ch.ChangeSubject || {};
        var start = a.Start || hr.Start;
        var dur = a.Duration || hr.Duration;
        var time = start ? u.minutesTime(start) : clean(hr.BeginTime);
        var end = start && dur ? u.minutesTime(start + dur) : clean(hr.EndTime);
        return {
          hour: clean(hr.Caption != null ? hr.Caption : a.HourId),
          time: [time, end].filter(Boolean).join(' - '),
          subject: clean(replacement.Abbrev || replacement.Name) || subject(replacement.Id || a.SubjectId),
          room: room(a.RoomId), teacher: teacher(a.TeacherId), teacherId: clean(a.TeacherId),
          group: (a.GroupIds || (a.GroupId ? [a.GroupId] : [])).map(group).sort().join(', '),
          change: ch.ChangeType && ch.ChangeType !== 'NoChange' ? clean(ch.TypeName || ch.ChangeType) : '',
          released: /^Released/.test(a.LessonRelease)
        };
      });
      // Match occurrences, not positions. Two groups can share an hour and reorder independently.
      var before = old ? old.rows.slice() : [];
      var added = [];
      if (old) rows.forEach(function (row) {
        var keys = Object.keys(row);
        var match = before.findIndex(function (prior) {
          return keys.every(function (key) { return row[key] === prior[key] || (key === 'teacherId' && prior.teacherId == null); });
        });
        if (match < 0) added.push(row);
        else before.splice(match, 1);
      });
      if (old && !before.length && !added.length) return;
      days[date] = { ts: e.ts, rows: rows, before: before, added: added };
      changed = true;
    });
    if (!changed) return;
    Object.keys(days).sort(function (a, b) { return days[b].ts - days[a].ts; }).slice(28).forEach(function (key) { delete days[key]; });
    var session = BK.session;
    BK.mods.put(better, { epoch: prev.epoch, days: days }).then(function () {
      if (session === BK.session && BK.mod(better)) BK.events.emit('timetableChanges');
    });
  }

  function comparisonPage(el) {
    var ui = BK.ui;
    if (!BK.user.hasModule('Timetable')) {
      el.appendChild(ui.empty('lock', t('Tato funkce není pro váš účet dostupná.')));
      return;
    }
    var actions = [ui.row({ title: t('Můj rozvrh'), href: '#/rozvrh?tab=this' }),
      ui.row({ title: t('Příští týden'), href: '#/rozvrh?tab=next' })];
    if (BK.user.hasModule('Substitutions')) actions.push(ui.row({ title: t('Suplování'), href: '#/suplovani' }));
    function draw() {
      var days = comparisons().days;
      var dates = Object.keys(days).sort().filter(function (date) {
        return days[date].before.length || days[date].added.length;
      });
      el.replaceChildren(ui.list(actions), ui.section('Poslední změny v mém rozvrhu'));
      if (!dates.length) {
        el.appendChild(ui.card(t(Object.keys(days).length ? 'Žádné změny' : 'Otevřete svůj rozvrh. Od příští aktualizace uvidíte změny pro stejné dny.')));
      }
      dates.forEach(function (date) {
        var d = days[date];
        var href = '#/rozvrh?view=day&date=' + date;
        var list = [ui.row({ title: u.fmtDate(date), meta: t('Zjištěno {date}', { date: u.fmtDateTime(d.ts) }), href: href })];
        var prior = d.before[0], next = d.added[0];
        var roomChange = d.before.length === 1 && d.added.length === 1 && prior.room && next.room &&
          Object.keys(prior).every(function (key) { return key === 'room' || prior[key] === next[key]; });
        function summary(row) {
          var text = [row.hour && t('Hodina {n}', { n: row.hour }), row.time, row.subject, row.change,
            row.released ? t('Uvolněn') : '', BK.mod('privacy') ? '' : row.group].filter(Boolean).join(' · ');
          var teacher = !BK.mod('privacy') && (BK.teacherLabel && BK.teacherLabel(row.teacherId, row.teacher) || row.teacher);
          return teacher ? h('span', null, text, text ? ' · ' : '', teacher) : text;
        }
        function line(row, key) {
          var text = roomChange ? t('Místnost') : summary(row);
          list.push(h('p', { class: 'sub-diff' }, t(key, { text: '' }), text, row.room && text ? ' · ' : '', row.room));
        }
        if (roomChange) list.push(h('strong', { class: 'sub-context' }, summary(next)));
        d.before.forEach(function (row) { line(row, 'Dříve: {text}'); });
        d.added.forEach(function (row) { line(row, 'Nyní: {text}'); });
        if (BK.user.hasModule('Substitutions')) list.push(ui.row({ title: t('Suplování na {date}', { date: u.fmtDate(date, false) }), href: '#/suplovani?date=' + date }));
        el.appendChild(ui.list(list));
      });
    }
    draw();
    BK.events.on('timetableChanges', draw);
    return function () { BK.events.off('timetableChanges', draw); };
  }

  if (BK.mods) {
    BK.mods.add('betterSubstitutions', 'timetable', 'BetterSuplování', [
      'Porovná poslední dvě různé verze vašeho rozvrhu pro každý z až 28 sledovaných dnů.',
      'Compare the last two different versions of your timetable for each of up to 28 observed dates.',
      'Порівнюйте дві останні різні версії свого розкладу для кожної з 28 відстежуваних дат.',
      'So sánh hai phiên bản khác nhau gần nhất của thời khóa biểu cho tối đa 28 ngày đã xem.'
    ], comparisonPage, ['tomorrowBriefing']);
    BK.events.on('response', observe);
  }

  BK.route('#/suplovani', {
    title: 'Suplování',
    nav: 'substitutions',
    cls: 'substitutions',
    render: function (el, params, query) {
      if (BK.user.data && !BK.user.hasModule('Substitutions')) {
        el.appendChild(BK.ui.empty('lock', t('Tato funkce není pro váš účet dostupná.')));
        return;
      }

      var mon = u.mondayOf(new Date());
      var saved = BK.setting('substitutions.period', null) || {};
      var state = {
        period: period(saved.id).id,
        from: saved.from || u.isoDate(mon),
        to: saved.to || u.isoDate(u.addDays(mon, 6))
      };
      if (!enabled(state.period)) state.period = 'thisWeek';
      var focusDay = null;
      var flashAt = 0;
      if (query && query.date && u.parseDay(query.date)) {
        var qd = u.parseDay(query.date);
        var diff = Math.round((u.mondayOf(qd) - mon) / 864e5 / 7);
        var map = { '0': 'thisWeek', '1': 'nextWeek', '-1': 'lastWeek' };
        var mapped = map[String(diff)];
        if (mapped && !enabled(mapped)) mapped = null;
        state.period = mapped || 'customRange';
        if (!mapped) {
          state.from = u.isoDate(u.mondayOf(qd));
          state.to = u.isoDate(u.addDays(u.mondayOf(qd), 6));
        }
        focusDay = u.isoDate(qd);
      }

      var loaders = {};
      var store = {};
      var curKey = null;
      var cycles = null;
      var ttCycle = {};
      var alive = true;
      var wantCycles = false;

      BK.ui.setActions([{ icon: 'info-circle', label: 'Legenda', onClick: legendSheet }]);

      var modern = document.documentElement.dataset.ui === 'modern';
      var custom = h('div', { class: 'sub-custom' });
      var selected = h('span', { class: 'select-val' }, t(period(state.period).label));
      var picker = h('button', { type: 'button', class: modern ? 'sub-period-picker' : 'select', 'aria-haspopup': 'dialog', onclick: openPicker },
        modern ? null : h('span', { class: 'select-label' }, t('Období')), selected, BK.ui.icon('chevron-down', 20, 'chev'));
      var filter = h('div', { class: 'sub-filter' }, picker, custom);
      var listEl = h('div', { class: 'sub-list' });
      if (BK.mod(better) && BK.user.hasModule('Timetable')) {
        el.appendChild(BK.ui.list([BK.ui.row({ title: t('Poslední změny v mém rozvrhu'), href: '#/mods/betterSubstitutions' })]));
      }
      el.append(filter, listEl);

      function openPicker() {
        var s = BK.ui.sheet({
          title: 'Období',
          content: h('div', { class: 'pick-list' }, PERIODS.map(function (p) {
            var on = p.id === state.period;
            var ok = enabled(p.id);
            var r = BK.ui.row({
              title: t(p.label),
              meta: hint(ranges(p.id, state.from, state.to)),
              active: on,
              cls: ok ? null : 'sub-pick-off',
              trailing: on ? BK.ui.icon('check', 20, 'pick-check') : h('span'),
              onClick: ok ? function () {
                s.close();
                if (p.id === state.period) return;
                state.period = p.id;
                selected.textContent = t(p.label);
                renderCustom();
                changed();
              } : null
            });
            if (!ok) r.setAttribute('aria-disabled', 'true');
            return r;
          }))
        });
      }

      function renderCustom() {
        custom.hidden = state.period !== 'customRange';
        if (custom.hidden || custom.childElementCount) return;
        var f = BK.ui.dateField({
          label: 'Od',
          value: state.from,
          onChange: function (v) {
            if (!v) { f.value(state.from); return; }
            state.from = v;
            d.input.min = v;
            if (state.to < v) {
              state.to = v;
              d.value(v);
            }
            changed();
          }
        });
        var d = BK.ui.dateField({
          label: 'Do',
          value: state.to,
          min: state.from,
          onChange: function (v) {
            if (!v) { d.value(state.to); return; }
            state.to = v < state.from ? state.from : v;
            if (state.to !== v) d.value(state.to);
            changed();
          }
        });
        custom.append(f.el, d.el);
      }

      function changed() {
        focusDay = null;
        BK.setSetting('substitutions.period', { id: state.period, from: state.from, to: state.to });
        load();
      }

      function cycleName(week) {
        var key = u.isoDate(week.start);
        if (ttCycle[key]) return ttCycle[key];
        var list = cycles && cycles.CyclesInfo;
        if (!list) return '';
        for (var i = 0; i < list.length; i++) {
          var d = u.parseDay(list[i].Date);
          if (d && d >= week.start && d <= week.end && clean(list[i].Name)) return clean(list[i].Name);
        }
        return '';
      }

      function draw() {
        if (!alive) return;
        var entry = store[curKey];
        if (!entry) return;
        var list = ranges(state.period, state.from, state.to);
        var data = entry.data || {};
        var changes = data.Changes || [];
        var byDay = {};
        changes.forEach(function (c, i) {
          var d = u.parseDay(c.Day);
          if (!d) return;
          var k = u.isoDate(d);
          (byDay[k] = byDay[k] || []).push({ c: c, i: i });
        });
        var today = u.isoDate(new Date());
        var frag = document.createDocumentFragment();
        list.forEach(function (week) {
          var name = cycleName(week);
          frag.appendChild(h('h2', { class: 'sub-week' + (u.isoDate(week.start) === u.isoDate(mon) ? ' now' : '') },
            h('span', null, (modern ? '' : t('Týden') + ' ') + u.fmtDate(week.start, false) + (modern ? ' – ' : ' - ') + u.fmtDate(week.end)),
            name ? h('span', { class: 'sub-cycle' }, modern ? name : '(' + name + ')') : null));
          if (!covers(data, week)) {
            frag.appendChild(entry.failed
              ? h('div', { class: 'sub-empty sub-unknown' }, t('Načítání se nezdařilo'))
              : h('div', { class: 'sub-pending' }, BK.ui.skeleton('lines')));
            return;
          }
          var any = false;
          for (var i = 0; i < 7; i++) {
            var day = u.addDays(week.start, i);
            var k = u.isoDate(day);
            var items = byDay[k];
            if (!items) continue;
            any = true;
            items.sort(function (a, b) {
              var x = clean(a.c.BeginTime);
              var y = clean(b.c.BeginTime);
              if (x && y && x !== y) return x < y ? -1 : 1;
              return a.i - b.i;
            });
            var isToday = k === today;
            var rows = items.map(function (x) { return changeRow(x.c, modern); });
            frag.appendChild(h('section', { class: 'sub-day' + (isToday ? ' today' : ''), dataset: { day: k } },
              h('h3', { class: 'sub-day-head' },
                isToday ? h('span', { class: 'sub-today' }, t('Dnes')) : null,
                h('span', null, u.fmtDay(day))),
              modern ? h('div', { class: 'sub-card' }, rows) : BK.ui.card(rows, { flush: true, cls: 'sub-card' })));
          }
          if (!any) frag.appendChild(h('div', { class: 'sub-empty' }, t('Žádné změny')));
        });
        listEl.textContent = '';
        listEl.appendChild(frag);
        if (!focusDay) return;
        var target = listEl.querySelector('[data-day="' + focusDay + '"]');
        if (!target) return;
        var now = Date.now();
        if (!flashAt) {
          flashAt = now;
          target.scrollIntoView({ block: 'start' });
        }
        var gone = now - flashAt;
        if (gone >= 1200) {
          focusDay = null;
          return;
        }
        target.style.setProperty('--sub-flash-delay', -gone + 'ms');
        target.classList.add('flash');
      }

      function showError(err, key) {
        listEl.textContent = '';
        listEl.appendChild(BK.ui.errorState(err, function () {
          listEl.textContent = '';
          listEl.appendChild(BK.ui.skeleton('list'));
          loaders[key].reload(true);
        }));
      }

      function peekCycles(list) {
        list.forEach(function (week) {
          var k = u.isoDate(week.start);
          if (ttCycle[k] !== undefined) return;
          ttCycle[k] = '';
          var q = BK.Q.timetable(week.start);
          Promise.resolve(BK.api.peek(q.method, q.path, q.body)).then(function (r) {
            var c = r && r.data && r.data.Cycles;
            if (c && c.length === 1 && clean(c[0].Name)) {
              ttCycle[k] = clean(c[0].Name);
              draw();
            }
          }, function () {});
        });
      }

      function peekSubCycles() {
        var q = BK.Q.substitutionCycles;
        Promise.resolve(BK.api.peek(q.method, q.path, q.body)).then(function (r) {
          if (r && r.data && !cycles) {
            cycles = r.data;
            draw();
          }
        }, function () {});
      }

      function fetchCycles() {
        if (!wantCycles) return;
        wantCycles = false;
        apiVersion().then(function (v) {
          if (!alive || !versionAtLeast(v, '3.50.0')) return;
          return BK.api.fetch(BK.Q.substitutionCycles).then(function (r) {
            if (r && r.data && !r.offline && !r.fromCache) {
              cycles = r.data;
              draw();
            }
          });
        }).catch(function () {});
      }

      function settled(key, offline) {
        if (key !== curKey || !alive) return;
        var entry = store[key];
        if (offline) {
          wantCycles = false;
          if (entry && !entry.failed) {
            entry.failed = true;
            draw();
          }
          return;
        }
        if (entry && entry.failed) {
          entry.failed = false;
          draw();
        }
        fetchCycles();
      }

      function load() {
        var list = ranges(state.period, state.from, state.to);
        var spec = specFor(list);
        var key = spec.path;
        curKey = key;
        wantCycles = true;
        peekCycles(list);
        if (store[key]) draw();
        else {
          listEl.textContent = '';
          listEl.appendChild(BK.ui.skeleton('list'));
        }
        if (loaders[key]) {
          loaders[key].reload(false);
          return;
        }
        loaders[key] = BK.load(spec, function (data, meta) {
          var prev = store[key];
          store[key] = { data: data, meta: meta, failed: meta.offline ? true : (meta.fresh ? false : !!(prev && prev.failed)) };
          if (key === curKey) draw();
        }, {
          skeleton: false,
          error: function (err) {
            if (key !== curKey || !alive) return;
            wantCycles = false;
            if (!store[key]) showError(err, key);
            else {
              store[key].failed = true;
              draw();
              BK.ui.toast(BK.ui.errorText(err));
            }
          }
        });
      }

      function onFresh(e) {
        if (!e || e.loading !== false || e.error) return;
        settled(curKey, !!e.offline);
      }
      function onRefresh() { wantCycles = true; }
      BK.events.on('freshness', onFresh);
      BK.events.on('refresh', onRefresh);

      renderCustom();
      peekSubCycles();
      load();

      return function () {
        alive = false;
        BK.events.off('refresh', onRefresh);
        BK.events.off('freshness', onFresh);
      };
    }
  });
})();
