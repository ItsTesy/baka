(function () {
  'use strict';
  var BK = window.BK;
  var u = BK.util;
  var h = u.h;
  var t = function (s, v) { return BK.t(s, v); };

  var TYPE_LABEL = {
    Absent: 'Absence žáka',
    AbsentLate: 'Pozdní příchod',
    AbsentMiss: 'Neomluvená absence',
    AbsentOk: 'Omluvená absence',
    AbsentSchool: 'Nezapočtená absence',
    AbsentSoon: 'Brzký odchod',
    DistanceTeaching: 'Distanční výuka',
    NoAbsent: 'Žádná absence'
  };
  var TYPE_COLOR = {
    Absent: '--abs-unsolved',
    AbsentLate: '--abs-late',
    AbsentMiss: '--abs-missed',
    AbsentOk: '--abs-ok',
    AbsentSchool: '--abs-school',
    AbsentSoon: '--abs-soon',
    DistanceTeaching: '--abs-distance',
    NoAbsent: null
  };
  var TYPE_FALLBACK = {
    '--abs-unsolved': '--accent', '--abs-late': '--warn', '--abs-missed': '--danger', '--abs-ok': '--ok',
    '--abs-school': '--added', '--abs-soon': '--warn', '--abs-distance': '--ok'
  };
  var TYPE_LETTER = { Absent: '?', AbsentMiss: 'N', AbsentOk: 'O', AbsentSchool: 'Š', DistanceTeaching: 'D' };
  var MINUTES_TYPES = ['AbsentLate', 'AbsentSoon'];
  var MISSING_TYPES = ['Absent', 'AbsentMiss', 'AbsentOk'];
  var NON_CLASS_TEACHER = ['NoAbsent', 'Absent', 'AbsentSchool', 'AbsentSoon'];
  var DISPLAY_ORDER = ['Absent', 'AbsentOk', 'AbsentSchool', 'AbsentSoon', 'AbsentLate', 'AbsentMiss', 'DistanceTeaching', 'NoAbsent'];
  var DAY_TYPES_FREE = ['Celebration', 'DirectorDay', 'Holiday', 'Weekend'];

  function typeVar(type) {
    var v = TYPE_COLOR[type];
    return v ? 'var(' + v + ', var(' + TYPE_FALLBACK[v] + '))' : null;
  }

  function empty(s) { return u.empty(s); }
  function str(v) { return v === undefined || v === null ? '' : String(v); }

  function versionAtLeast(v, min) {
    var a = String(v || '0').split('.').map(Number);
    var b = min.split('.').map(Number);
    for (var i = 0; i < Math.max(a.length, b.length); i++) {
      var x = a[i] || 0;
      var y = b[i] || 0;
      if (x !== y) return x > y;
    }
    return true;
  }

  var apiVersion = null;
  function loadApiVersion() {
    if (BK.profile && BK.profile.apiVersion) apiVersion = BK.profile.apiVersion;
    if (apiVersion) return Promise.resolve(apiVersion);
    var q = BK.Q.apiInfo;
    return BK.api.peek(q.method, q.path, q.body).then(function (r) {
      if (r && r.data && r.data.ApiVersion) return r.data.ApiVersion;
      return BK.api.fetch(q).then(function (x) { return x.data && x.data.ApiVersion; }, function () { return null; });
    }, function () {
      return null;
    }).then(function (v) {
      if (v) apiVersion = v;
      return v || '0';
    });
  }

  function weekSpec(date) {
    var mon = u.mondayOf(date);
    var sun = u.addDays(mon, 6);
    return {
      method: 'GET',
      path: '/api/3/classbook?from=' + u.isoDate(mon) + 'T00:00:00.000&to=' + u.isoDate(sun) + 'T00:00:00.000',
      body: ''
    };
  }

  function G(path) { return { method: 'GET', path: path, body: '' }; }

  function parseQueryDate(s) {
    var d = s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? u.parseDay(s) : null;
    return d || u.today();
  }

  function fmtLongDate(d) {
    return u.fmtDate(d) + ' (' + u.fmtWeekday(d, true) + ')';
  }

  function fmtDotDate(d) {
    d = u.parseDay(d);
    if (!d) return '';
    return u.pad(d.getDate()) + '.' + u.pad(d.getMonth() + 1) + '.' + d.getFullYear();
  }

  function hourDefs() {
    var tt = BK.user.settingModule('Timetable');
    return (tt && Array.isArray(tt.HoursDefinition)) ? tt.HoursDefinition : [];
  }

  function hourCaption(rec) {
    if (apiVersion && versionAtLeast(apiVersion, '3.50.0')) {
      var m = hourDefs().filter(function (d) { return d.Start === rec.Start && d.Duration === rec.Duration; })[0];
      if (m) return m.Caption;
    }
    return rec.HourCaption;
  }

  function isComplete(rec) { return !empty(rec.Theme) || !empty(rec.WeekTheme); }
  function displayTheme(rec) { return !empty(rec.WeekTheme) ? rec.WeekTheme : rec.Theme; }

  function isNow(day, start, duration) {
    if (!u.sameDay(day, new Date())) return false;
    var n = new Date();
    var m = n.getHours() * 60 + n.getMinutes();
    return m >= start && m < start + duration;
  }

  function recordTitle(rec) {
    if (rec.Subject) return rec.Subject.Name || rec.Subject.Abbrev || '';
    if (rec.Supervision) return rec.Supervision.Name || rec.Supervision.Abbrev || '';
    return t('Hodina');
  }

  function groupLessons(records) {
    var map = {};
    var order = [];
    (records || []).forEach(function (r) {
      if (!map[r.LessonId]) {
        map[r.LessonId] = [];
        order.push(r.LessonId);
      }
      map[r.LessonId].push(r);
    });
    return order.map(function (id) { return map[id]; }).sort(function (a, b) { return (a[0].Start || 0) - (b[0].Start || 0); });
  }

  function mergedRecord(list) {
    var first = list[0];
    var groups = [];
    var seen = {};
    var editable = [];
    list.forEach(function (r) {
      (r.Groups || []).forEach(function (g) {
        if (!seen[g.Id]) {
          seen[g.Id] = true;
          groups.push(g);
        }
      });
      (r.EditableGroups || []).forEach(function (e) { if (editable.indexOf(e) < 0) editable.push(e); });
    });
    return Object.assign({}, first, { Groups: groups, EditableGroups: editable });
  }

  function pairsOf(list) {
    var pairs = [];
    list.forEach(function (r) {
      var gs = r.Groups || [];
      if (!gs.length) pairs.push({ rec: r, group: null });
      gs.forEach(function (g) { pairs.push({ rec: r, group: g }); });
    });
    return pairs;
  }

  function findDay(data, date) {
    var days = (data && Array.isArray(data.Days)) ? data.Days : [];
    return days.filter(function (d) { return u.sameDay(d.Date, date); })[0] || null;
  }

  function groupTag(g, editable) {
    var dim = editable && editable.indexOf(g.Id) < 0;
    return h('span', { class: 'cb-group' + (dim ? ' dim' : '') }, g.Abbrev || g.Name || '');
  }

  function doneIcon(done) {
    return h('span', { class: 'cb-done' + (done ? ' on' : ''), title: done ? t('Hodina je zapsaná') : t('Hodina není zapsaná') },
      done ? BK.ui.icon('check', 14) : null);
  }

  function waitForUser(el, cleanups) {
    el.appendChild(BK.ui.skeleton('list'));
    var fn = function (d) {
      if (d) BK.router.refresh();
    };
    BK.events.on('user', fn);
    cleanups.push(function () { BK.events.off('user', fn); });
  }

  function gateOk(el) {
    if (BK.user.hasModule('classbook')) return true;
    el.appendChild(BK.ui.empty('lock', t('Nemáte oprávnění k provedení této akce')));
    return false;
  }

  function runCleanups(list) {
    list.forEach(function (fn) {
      try { fn(); } catch (e) { console.error(e); }
    });
  }

  function listRoute(date) { return '#/trida?date=' + u.isoDate(date); }

  function renderList(el, query) {
    var cleanups = [];
    BK.ui.setTitle(t('Třídní kniha'));
    if (!BK.user.data) {
      waitForUser(el, cleanups);
      return function () { runCleanups(cleanups); };
    }
    if (!gateOk(el)) return null;
    var date = parseQueryDate(query.date);
    var spec = weekSpec(date);
    var weekData = null;
    var calOpen = false;
    var modern = BK.uiStyle.current() === 'modern';
    var calMonth = new Date(date.getFullYear(), date.getMonth(), 1);

    var header = h('div', { class: 'cb-head card dense' });
    var body = h('div', { class: 'cb-body' });
    el.append(header, body);

    BK.ui.setActions([{ icon: 'calendar-event', label: 'Dnes', onClick: function () { setDate(u.today()); } }]);

    function setDate(d) {
      d = u.parseDay(d);
      if (u.mondayOf(d).getTime() !== u.mondayOf(date).getTime()) {
        BK.go(listRoute(d), true);
        return;
      }
      date = d;
      calMonth = new Date(d.getFullYear(), d.getMonth(), 1);
      try { history.replaceState(history.state, '', listRoute(d)); } catch (e) { location.replace(listRoute(d)); }
      drawHeader();
      drawBody();
    }

    function drawHeader() {
      header.textContent = '';
      var label = h('button', { type: 'button', class: 'cb-date', 'aria-expanded': calOpen ? 'true' : 'false', onclick: function () {
        calOpen = !calOpen;
        drawHeader();
      } }, modern ? h('span', { class: 'cb-date-label' },
        h('span', null, u.fmtWeekday(date, true)),
        h('time', { datetime: u.isoDate(date) }, u.fmtDate(date))) : h('span', null, fmtLongDate(date)),
        BK.ui.icon(calOpen ? 'chevron-up' : 'chevron-down', 18, 'chev'));
      header.appendChild(h('div', { class: 'cb-datebar' },
        BK.ui.iconButton('chevron-left', 'Předchozí den', function () { setDate(u.addDays(date, -1)); }),
        label,
        BK.ui.iconButton('chevron-right', 'Další den', function () { setDate(u.addDays(date, 1)); })));
      if (calOpen) header.appendChild(calendar());
      var merged = BK.setting('classbook.merged', false) === true;
      header.appendChild(BK.ui.toggle({
        label: 'Sloučený zápis skupin v hodině',
        checked: merged,
        onChange: function (v) {
          BK.setSetting('classbook.merged', !!v);
          drawBody();
        }
      }).el);
    }

    function calendar() {
      var wrap = h('div', { class: 'cb-cal' });
      var y = calMonth.getFullYear();
      var m = calMonth.getMonth();
      var withRecords = {};
      ((weekData && weekData.Days) || []).forEach(function (d) {
        if ((d.Hours || []).length) withRecords[u.isoDate(u.parseDay(d.Date))] = true;
      });
      wrap.appendChild(h('div', { class: 'cb-cal-head' },
        BK.ui.iconButton('chevron-left', 'Předchozí měsíc', function () {
          calMonth = new Date(y, m - 1, 1);
          drawHeader();
        }),
        h('span', { class: 'cb-cal-title' }, u.fmtMonth(calMonth) + ' ' + y),
        BK.ui.iconButton('chevron-right', 'Další měsíc', function () {
          calMonth = new Date(y, m + 1, 1);
          drawHeader();
        })));
      var grid = h('div', { class: 'cb-cal-grid' });
      var mon = u.mondayOf(calMonth);
      for (var i = 0; i < 7; i++) grid.appendChild(h('span', { class: 'cb-cal-wd' }, u.fmtWeekday(u.addDays(mon, i))));
      for (var j = 0; j < 42; j++) {
        var d = u.addDays(mon, j);
        if (j >= 35 && d.getMonth() !== m) break;
        var key = u.isoDate(d);
        grid.appendChild(h('button', {
          type: 'button',
          class: 'cb-cal-day' + (d.getMonth() !== m ? ' out' : '') + (u.sameDay(d, date) ? ' sel' : '') + (u.sameDay(d, u.today()) ? ' today' : '') + (withRecords[key] ? ' has' : ''),
          'aria-label': fmtLongDate(d),
          'aria-pressed': String(u.sameDay(d, date)),
          onclick: (function (dd) {
            return function () {
              calOpen = false;
              setDate(dd);
            };
          })(d)
        }, String(d.getDate())));
      }
      wrap.appendChild(grid);
      return wrap;
    }

    function openLesson(list, pair) {
      var q = '?date=' + u.isoDate(date);
      if (pair) {
        q += '&rec=' + u.enc(pair.rec.Id);
        if (pair.group) q += '&group=' + u.enc(pair.group.Id);
      }
      BK.go('#/trida/hodina/' + u.enc(list[0].LessonId) + q);
    }

    function lessonCard(recs, pair, day) {
      var rec = pair ? pair.rec : mergedRecord(recs);
      var shown = pair ? [pair.rec] : recs;
      var done = shown.every(isComplete);
      var themes = shown.map(displayTheme).filter(function (s) { return !empty(s); }).join(', ');
      var changes = shown.map(function (r) { return r.ChangeText; }).filter(function (s) { return !empty(s); }).join(', ');
      var groups = pair ? (pair.group ? [pair.group] : []) : rec.Groups || [];
      var now = isNow(day, rec.Start, rec.Duration);
      return BK.ui.card([
        h('div', { class: 'cb-card-top' },
          doneIcon(done),
          h('span', { class: 'cb-subject' + (rec.Subject ? '' : ' sup') }, recordTitle(rec)),
          h('span', { class: 'cb-groups' }, groups.filter(function (g) { return !empty(g.Abbrev); }).map(function (g) { return groupTag(g, rec.EditableGroups); }))),
        rec.Supervision && !themes ? null : h('div', { class: 'cb-theme' + (themes ? '' : ' none') }, themes || (modern ? t('Bez tématu') : '-')),
        changes ? h('div', { class: 'cb-change' }, BK.ui.icon('alert-circle', 16), h('span', null, changes)) : null
      ], { cls: 'cb-lesson' + (now ? ' now' : '') + (pair ? ' grp' : ''), onClick: function () { openLesson(recs, pair); } });
    }

    function drawBody() {
      body.textContent = '';
      var day = findDay(weekData, date);
      if (day && DAY_TYPES_FREE.indexOf(day.DayType) >= 0 && !(day.Hours || []).length) {
        body.appendChild(BK.ui.card([
          h('div', { class: 'cb-free-title' }, day.DayDescription || t('Volno')),
          h('div', { class: 'label' }, fmtLongDate(date))
        ], { cls: 'cb-free' }));
        return;
      }
      if (!day || !(day.Hours || []).length) {
        body.appendChild(h('div', { class: 'state' }, h('p', null, t('Žádné položky'))));
        return;
      }
      var merged = BK.setting('classbook.merged', false) === true;
      var lessons = groupLessons(day.Hours);
      lessons.forEach(function (recs) {
        var r0 = recs[0];
        var cap = hourCaption(r0);
        var now = isNow(date, r0.Start, r0.Duration);
        var col = h('div', { class: 'cb-hour' + (now ? ' now' : '') },
          h('span', { class: 'cb-hour-cap' }, empty(cap) ? '' : String(cap)),
          h('span', { class: 'cb-hour-time' }, u.minutesTime(r0.Start)),
          h('span', { class: 'cb-hour-time' }, u.minutesTime(r0.Start + r0.Duration)));
        var pairs = pairsOf(recs);
        var cards = (merged || pairs.length <= 1)
          ? [lessonCard(recs, null, date)]
          : pairs.map(function (p) { return lessonCard(recs, p, date); });
        body.appendChild(h('div', { class: 'cb-slot' }, col, h('div', { class: 'cb-cards' }, cards)));
      });
    }

    drawHeader();
    BK.ui.swipe(body, function (dir) { setDate(u.addDays(date, dir)); });

    loadApiVersion().then(function () {
      BK.load(spec, function (data) {
        weekData = data;
        if (calOpen) drawHeader();
        drawBody();
      }, { el: body, skeleton: 'list' });
    });
    return function () { runCleanups(cleanups); };
  }

  function draftsGet() {
    var d = BK.setting('classbook.drafts', {});
    return d && typeof d === 'object' ? d : {};
  }

  function draftSet(key, values) {
    var all = Object.assign({}, draftsGet());
    if (values) all[key] = { v: values, ts: Date.now() };
    else delete all[key];
    Object.keys(all).forEach(function (k) {
      if (!all[k] || Date.now() - (all[k].ts || 0) > 30 * 86400000) delete all[k];
    });
    BK.setSetting('classbook.drafts', all);
  }

  function confirmLeave() {
    return BK.ui.dialog({
      title: 'Neuložené změny',
      body: 'Tato akce zruší všechny neuložené změny, přejete si pokračovat?',
      actions: [{ label: 'Ne', value: false }, { label: 'Ano', value: true }]
    });
  }

  function guardedWrite(opts) {
    var pending = null;
    var settled = true;
    function done(p) {
      if (p !== pending) return;
      settled = true;
      document.body.classList.remove('cb-writing');
    }
    var o = Object.assign({}, opts, {
      run: function () {
        settled = false;
        document.body.classList.add('cb-writing');
        var p = pending = Promise.resolve().then(opts.run);
        p.then(function () { done(p); }, function () { done(p); });
        return p;
      }
    });
    return BK.ui.confirmWrite(o).then(function (res) {
      if (res || !pending || settled) return res;
      return pending.then(function (r) {
        return r === undefined ? true : r;
      }, function (err) {
        BK.ui.toast(BK.ui.errorText(err));
        return null;
      });
    });
  }

  function guardLeave(isDirty, onDiscard, cleanups) {
    var origBack = BK.onBack;
    var asking = false;
    function ask() {
      if (asking) return;
      asking = true;
      confirmLeave().then(function (yes) {
        asking = false;
        if (yes) {
          onDiscard();
          BK.back();
        }
      });
    }
    BK.onBack = function () {
      if (BK.ui.closeTop()) return true;
      if (isDirty()) {
        ask();
        return true;
      }
      return BK.back();
    };
    var bar = document.getElementById('appbar');
    var capture = function (e) {
      var btn = e.target.closest ? e.target.closest('.bar-row > .icon-btn:first-child') : null;
      if (!btn || !isDirty()) return;
      e.preventDefault();
      e.stopPropagation();
      ask();
    };
    if (bar) bar.addEventListener('click', capture, true);
    cleanups.push(function () {
      BK.onBack = origBack;
      if (bar) bar.removeEventListener('click', capture, true);
    });
  }

  function renderLesson(el, params, query) {
    var cleanups = [];
    BK.ui.setTitle(t('Zápis hodiny'));
    if (!BK.user.data) {
      waitForUser(el, cleanups);
      return function () { runCleanups(cleanups); };
    }
    if (!gateOk(el)) return null;
    var lessonId = params.lessonId;
    var date = parseQueryDate(query.date);
    var spec = weekSpec(date);
    var token = BK.router.token();
    var state = { dirty: function () { return false; }, discard: function () {} };
    guardLeave(function () { return state.dirty(); }, function () { state.discard(); }, cleanups);

    var built = false;
    function pick(data) {
      var day = findDay(data, date);
      var recs = ((day && day.Hours) || []).filter(function (r) { return r.LessonId === lessonId; });
      if (!recs.length) return null;
      var rec;
      var groups;
      if (query.rec) {
        rec = recs.filter(function (r) { return r.Id === query.rec; })[0] || recs[0];
        groups = (rec.Groups || []).filter(function (g) { return !query.group || g.Id === query.group; });
      } else {
        rec = mergedRecord(recs);
        groups = rec.Groups || [];
      }
      return { day: day, rec: rec, groups: groups };
    }

    loadApiVersion().then(function () {
      if (token !== BK.router.token()) return;
      BK.load(spec, function (data) {
        if (token !== BK.router.token()) return;
        var p = pick(data);
        if (built) {
          if (p && state.serverUpdate) state.serverUpdate(p.rec);
          return;
        }
        el.textContent = '';
        if (!p) {
          el.appendChild(h('div', { class: 'state' }, h('p', null, t('Hodina v třídní knize nebyla nalezena.'))));
          return;
        }
        built = true;
        buildLesson(el, p.rec, p.groups, p.day, query, state, cleanups);
      }, { el: el, skeleton: 'list' });
    });
    return function () { runCleanups(cleanups); };
  }

  function buildLesson(el, rec, groups, day, query, state, cleanups) {
    var cap = hourCaption(rec);
    var timeStr = u.minutesTime(rec.Start) + '-' + u.minutesTime(rec.Start + rec.Duration);
    var flexi = apiVersion && versionAtLeast(apiVersion, '3.50.0') && empty(cap);
    var hourStr = flexi ? timeStr : (empty(cap) ? timeStr : cap + ' (' + timeStr + ')');
    function headCard(r) {
      return BK.ui.card([
        h('div', { class: 'cb-dh-subject' + (r.Subject ? '' : ' sup') }, recordTitle(r)),
        h('div', { class: 'cb-dh-when' }, h('b', null, fmtDotDate(day.Date)), ' (' + u.fmtWeekday(day.Date, true) + '), ' + hourStr),
        groups.length ? h('div', { class: 'cb-groups' }, groups.map(function (g) { return groupTag(g, r.EditableGroups); })) : null,
        isComplete(r) ? h('div', { class: 'cb-dh-done' }, doneIcon(true), h('span', null, t('Hodina je zapsaná'))) : null
      ], { cls: 'cb-dhead' });
    }
    var head = headCard(rec);

    var lessonPane = h('div', { class: 'cb-pane' });
    var absencePane = h('div', { class: 'cb-pane' });
    el.append(head, lessonPane, absencePane);

    var tab = query.tab === 'absence' || query.tab === 'lesson' ? query.tab : BK.setting('classbook.tab', 'lesson');
    if (tab !== 'absence') tab = 'lesson';
    function showTab(id) {
      tab = id;
      lessonPane.hidden = id !== 'lesson';
      absencePane.hidden = id !== 'absence';
      document.body.classList.toggle('cb-abs-tab', id === 'absence');
      if (id === 'absence') revealHour(absencePane);
    }
    var tabs = BK.ui.tabs({
      items: [{ id: 'lesson', label: 'Zápis hodiny' }, { id: 'absence', label: 'Zápis absence' }],
      value: tab,
      panel: el,
      onChange: showTab
    });
    BK.ui.setTabs(tabs.el);
    showTab(tab);
    cleanups.push(function () { document.body.classList.remove('cb-abs-tab'); });

    buildRecordForm(lessonPane, rec, groups, state);
    var formUpdate = state.serverUpdate;
    state.serverUpdate = function (r) {
      var next = headCard(r);
      head.replaceWith(next);
      head = next;
      formUpdate(r);
    };
    buildAbsence(absencePane, rec, groups, day);
  }

  function revealHour(pane) {
    var scroller = pane.querySelector('.cb-table-scroll');
    if (!scroller) return;
    var current = scroller.querySelector('.cb-hcol.cur');
    var names = scroller.querySelector('.cb-name').offsetWidth;
    var visible = Math.floor((scroller.clientWidth - names) / current.offsetWidth);
    scroller.scrollLeft = current.offsetLeft - names - Math.floor(visible / 2) * current.offsetWidth;
  }

  function buildRecordForm(pane, rec, groups, state) {
    var level = rec.ClassBookLevel || 'NoClassbook';
    var first = level === 'FirstLevel';
    var showWeek = first && apiVersion && versionAtLeast(apiVersion, '3.41.1');
    var draftKey = rec.Id + '|' + groups.map(function (g) { return g.Id; }).join(',');
    var tagsSpec = G('/api/3/classbook/lessonTags');
    var pastSpec = G('/api/3/lesson/' + u.enc(rec.LessonId) + '/past');
    var built = false;
    var allTags = [];
    var past = {};

    function initialFrom(r) {
      return {
        weekTheme: r.WeekTheme === undefined ? null : r.WeekTheme,
        detail: first ? (!empty(r.Label) || !empty(r.Notice) || !empty(r.PrivateNotice) || !empty(r.Theme) || (r.Tags || []).length > 0) : true,
        label: r.Label === undefined ? null : r.Label,
        theme: r.Theme === undefined ? null : r.Theme,
        notice: r.Notice === undefined ? null : r.Notice,
        privateNotice: r.PrivateNotice === undefined ? null : r.PrivateNotice,
        tags: (r.Tags || []).map(function (x) { return { Id: x.Id, Notice: str(x.Notice), Abbreviation: x.Abbreviation === undefined ? null : x.Abbreviation, Title: x.Title === undefined ? null : x.Title }; })
      };
    }
    function clone(o) { return JSON.parse(JSON.stringify(o)); }
    var initial = initialFrom(rec);
    var values = clone(initial);
    var saving = false;
    var stale = false;

    function isDirty() { return built && JSON.stringify(values) !== JSON.stringify(initial); }
    state.dirty = isDirty;
    state.discard = function () { draftSet(draftKey, null); };
    state.serverUpdate = function (r) {
      var next = initialFrom(r);
      if (JSON.stringify(next) === JSON.stringify(initial)) return;
      rec = r;
      if (!built) {
        initial = next;
        values = clone(next);
        return;
      }
      if (!isDirty()) {
        initial = next;
        values = clone(next);
        stale = false;
        draftSet(draftKey, null);
        draw();
        BK.ui.toast(t('Zápis hodiny byl na serveru změněn, zobrazena aktuální verze.'));
        return;
      }
      initial = next;
      stale = true;
      draw();
    };

    var saveDraft = u.debounce(function () {
      if (!built) return;
      draftSet(draftKey, isDirty() ? values : null);
    }, 600);

    BK.load([tagsSpec, pastSpec], function (res) {
      ready(res[0], res[1]);
    }, { el: pane, skeleton: 'lines' });

    function ready(tags, p) {
      allTags = Array.isArray(tags) ? tags : [];
      past = p && typeof p === 'object' ? p : {};
      if (built) {
        if (!pane.contains(document.activeElement)) draw();
        return;
      }
      var d = draftsGet()[draftKey];
      if (d && d.v && JSON.stringify(d.v) !== JSON.stringify(initial)) {
        values = Object.assign(clone(initial), d.v);
        BK.ui.toast(t('Obnoven rozepsaný zápis'), { action: 'Zahodit', ms: 6000, onAction: function () {
          values = clone(initial);
          draftSet(draftKey, null);
          draw();
        } });
      }
      built = true;
      draw();
    }

    var saveBtn = null;
    var labelField = null;

    function labelError() {
      return str(values.label).length > 9 ? t('Maximální délka je 9 znaků.') : '';
    }

    function refreshSave() {
      if (!saveBtn) return;
      saveBtn.disabled = saving || !isDirty() || !!labelError();
    }

    function changed() {
      refreshSave();
      saveDraft();
    }

    function textField(key, label, opts) {
      opts = opts || {};
      var f = BK.ui.field({
        label: label,
        type: opts.multi ? 'textarea' : 'text',
        rows: opts.rows || 3,
        value: str(values[key]),
        onInput: function (v) {
          values[key] = v;
          if (opts.onInput) opts.onInput(v);
          changed();
        }
      });
      return f;
    }

    function tagsBox() {
      var box = h('div', { class: 'cb-tags' });
      function fill() {
        box.textContent = '';
        var chips = values.tags.map(function (tg) {
          return h('span', { class: 'cb-tagchip', title: tg.Title || '' },
            h('b', null, empty(tg.Abbreviation) ? '??' : tg.Abbreviation),
            !empty(tg.Notice) ? h('span', { class: 'cb-tagnote' }, tg.Notice) : null,
            h('button', { type: 'button', class: 'cb-tagx', 'aria-label': t('Odebrat') + ': ' + (tg.Title || tg.Abbreviation || ''), onclick: function () {
              values.tags = values.tags.filter(function (x) { return x.Id !== tg.Id; });
              fill();
              changed();
            } }, BK.ui.icon('x', 14)));
        });
        box.append(
          h('button', { type: 'button', class: 'cb-tags-label', onclick: function () {
            openTags(function () { fill(); changed(); });
          } }, t('Příznaky hodiny')),
          h('div', { class: 'cb-tags-list' }, chips.length ? chips : h('span', { class: 'cb-tags-ph' }, t('Bez příznaků'))),
          BK.ui.icon('chevron-down', 20, 'chev'));
      }
      fill();
      return box;
    }

    function openTags(done) {
      var sel = {};
      values.tags.forEach(function (x) { sel[x.Id] = x.Notice || ''; });
      var listEl = h('div', { class: 'cb-taglist' });
      function drawList() {
        listEl.textContent = '';
        if (!allTags.length) {
          listEl.appendChild(h('p', { class: 'sheet-text' }, t('Žádné položky')));
          return;
        }
        allTags.forEach(function (tg) {
          var on = Object.prototype.hasOwnProperty.call(sel, tg.Id);
          var item = h('button', { type: 'button', class: 'cb-tagitem' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: function () {
            if (on) delete sel[tg.Id];
            else sel[tg.Id] = '';
            drawList();
          } },
          h('span', { class: 'cb-tagitem-text' },
            h('b', null, tg.Title || tg.Abbreviation || '??'),
            !empty(tg.Abbreviation) ? h('span', { class: 'muted' }, ' ' + tg.Abbreviation) : null),
          on ? BK.ui.icon('check', 20, 'pick-check') : h('span', { class: 'cb-tagitem-box' }));
          listEl.appendChild(item);
          if (on) {
            var f = BK.ui.field({ label: 'Poznámka k příznaku', value: sel[tg.Id], onInput: function (v) { sel[tg.Id] = v; } });
            f.el.classList.add('cb-tagnote-field');
            listEl.appendChild(f.el);
          }
        });
      }
      drawList();
      var s = BK.ui.sheet({
        title: 'Příznaky hodiny',
        content: listEl,
        actions: [
          BK.ui.button({ label: 'Potvrdit', size: 'l', block: true, onClick: function () {
            values.tags = allTags.filter(function (tg) { return Object.prototype.hasOwnProperty.call(sel, tg.Id); }).map(function (tg) {
              return { Id: tg.Id, Notice: str(sel[tg.Id]), Abbreviation: tg.Abbreviation === undefined ? null : tg.Abbreviation, Title: tg.Title === undefined ? null : tg.Title };
            });
            s.close();
            done();
          } }),
          BK.ui.button({ label: 'Zrušit', kind: 'tertiary', onClick: function () { s.close(); } })
        ]
      });
    }

    function body() {
      var b = { Id: rec.Id, LessonId: rec.LessonId, ClassBookLevel: level };
      if (values.detail) {
        b.Label = str(values.label);
        b.Notice = str(values.notice);
        b.PrivateNotice = str(values.privateNotice);
      }
      b.Tags = values.tags.map(function (x) { return { Id: x.Id, Notice: str(x.Notice), Abbreviation: x.Abbreviation, Title: x.Title }; });
      if (values.detail) b.Theme = str(values.theme);
      b.WeekTheme = values.weekTheme;
      b.Groups = groups.map(function (g) { return { Id: g.Id, ClassId: g.ClassId }; });
      var ordered = {};
      ['Id', 'LessonId', 'ClassBookLevel', 'Label', 'Notice', 'PrivateNotice', 'Tags', 'Theme', 'WeekTheme', 'Groups'].forEach(function (k) {
        if (Object.prototype.hasOwnProperty.call(b, k)) ordered[k] = b[k];
      });
      return ordered;
    }

    function save() {
      if (saveBtn.disabled) return;
      var payload = body();
      var summary = [];
      if (showWeek) summary.push(['Týdenní téma', empty(values.weekTheme) ? '-' : values.weekTheme]);
      if (values.detail) {
        summary.push(['Téma hodiny', empty(values.theme) ? '-' : values.theme]);
        summary.push(['Číslo hodiny', empty(values.label) ? '-' : values.label]);
      }
      summary.push(['Příznaky', values.tags.length ? values.tags.map(function (x) { return x.Title || x.Abbreviation || '??'; }).join(', ') : '-']);
      summary.push(['Skupiny', groups.map(function (g) { return g.Abbrev || g.Name; }).join(', ') || '-']);
      saving = true;
      refreshSave();
      guardedWrite({
        title: 'Uložit zápis hodiny?',
        summary: summary,
        confirmLabel: 'Uložit',
        run: function () {
          BK.ui.toast(t('Ukládá se zápis do třídní knihy...'));
          return BK.api.post('/api/3/classbook/' + u.enc(rec.Id), payload);
        }
      }).then(function (res) {
        saving = false;
        if (!res) {
          refreshSave();
          return;
        }
        BK.ui.toast(t('Zápis do třídní knihy uložen'));
        initial = clone(values);
        stale = false;
        draftSet(draftKey, null);
        refreshSave();
        BK.back();
      });
    }

    function draw() {
      pane.textContent = '';
      var form = h('div', { class: 'stack' });
      if (stale) {
        pane.appendChild(h('div', { class: 'cb-stale', role: 'alert' },
          BK.ui.icon('alert-circle', 20),
          h('span', { class: 'cb-stale-text' }, t('Zápis hodiny byl mezitím na serveru změněn. Uložením přepíšete novější verzi.')),
          BK.ui.button({ label: 'Načíst ze serveru', kind: 'secondary', size: 's', onClick: function () {
            confirmLeave().then(function (yes) {
              if (!yes) return;
              values = clone(initial);
              stale = false;
              draftSet(draftKey, null);
              draw();
            });
          } })));
      }
      if (showWeek) {
        var wf = textField('weekTheme', 'Týdenní téma');
        wf.el.classList.add('cb-with-btn');
        wf.el.querySelector('.field').appendChild(h('button', { type: 'button', class: 'field-eye cb-info', 'aria-label': t('Informace'), onclick: function () {
          BK.ui.dialog({
            title: 'Týdenní téma',
            body: 'Téma týdne platí vždy pro celou třídu a není možné ho přiřadit jen pro konkrétní skupinu.',
            actions: [{ label: 'Rozumím', value: true }]
          });
        } }, BK.ui.icon('info-circle', 22)));
        wf.el.querySelector('.field').classList.add('has-trail');
        form.appendChild(wf.el);
      }
      if (first) {
        form.appendChild(h('div', { class: 'cb-switch' }, BK.ui.toggle({
          label: 'Detailní zápis hodiny',
          checked: values.detail,
          onChange: function (v) {
            values.detail = !!v;
            draw();
            changed();
          }
        }).el));
      }
      if (values.detail) {
        labelField = textField('label', 'Číslo hodiny', { onInput: function () { labelField.setError(labelError()); } });
        labelField.input.setAttribute('inputmode', 'text');
        var labelRow = h('div', { class: 'cb-inline' }, labelField.el);
        if (!empty(past.NextLabel)) {
          labelRow.appendChild(BK.ui.button({ label: '+1 Povýšit předchozí', kind: 'secondary', size: 's', cls: 'cb-copy', onClick: function () {
            values.label = String(past.NextLabel);
            labelField.value(values.label);
            labelField.setError(labelError());
            changed();
          } }));
        }
        form.appendChild(labelRow);
        if (labelError()) labelField.setError(labelError());
        form.appendChild(tagsBox());
        var themeField = textField('theme', 'Téma hodiny', { multi: true, rows: 2 });
        form.appendChild(themeField.el);
        if (!empty(past.LastTheme)) {
          form.appendChild(h('div', { class: 'cb-copyrow' },
            h('span', { class: 'label' }, t('Minule: {theme}', { theme: past.LastTheme })),
            BK.ui.button({ label: 'Přenést předchozí', kind: 'secondary', size: 's', icon: 'copy', onClick: function () {
              values.theme = String(past.LastTheme);
              themeField.value(values.theme);
              changed();
            } })));
        }
        form.appendChild(textField('notice', 'Poznámka', { multi: true, rows: 2 }).el);
        var pn = textField('privateNotice', 'Interní poznámka', { multi: true, rows: 2 });
        form.appendChild(pn.el);
      }
      saveBtn = BK.ui.button({ label: 'Uložit', size: 'l', block: true, onClick: save });
      pane.append(BK.ui.card(form, { cls: 'cb-form' }), h('div', { class: 'cb-savebar' }, saveBtn));
      refreshSave();
    }
  }

  function areMinutes(type) { return MINUTES_TYPES.indexOf(type) >= 0; }

  function orderOf(type) {
    var i = DISPLAY_ORDER.indexOf(type);
    return i < 0 ? DISPLAY_ORDER.length : i;
  }

  function absenceRequest(cell, type, kind, minutes, notice, dayDate) {
    return {
      AbsentKindId: kind === undefined || kind === '' ? null : kind,
      Minutes: areMinutes(type) ? (Number(minutes) || 0) : 0,
      Notice: empty(notice) ? null : notice,
      AbsentType: type,
      HourId: String(cell.abs.HourId),
      Start: cell.abs.Start,
      Duration: cell.abs.Duration,
      StudentId: cell.student.Id,
      Date: u.dateOnly(dayDate) + 'T00:00:00.000'
    };
  }

  function typeChip(type) {
    var c = typeVar(type);
    return h('span', { class: 'cb-tdot', style: c ? { '--c': c } : null });
  }

  function buildAbsence(pane, rec, groups, day) {
    var flexi = apiVersion && versionAtLeast(apiVersion, '3.50.0');
    var base = '/api/3/lesson/' + u.enc(rec.LessonId);
    var specs = [G(base + '/absence')];
    if (flexi) specs.push(G(base + '/studentsTimetable'));
    var data = null;
    var model = null;
    var picker = null;
    var selected = {};
    var busy = false;
    var loader;

    var content = h('div', { class: 'cb-abs-content' });
    var selBar = h('div', { class: 'cb-selbar', hidden: true });
    pane.append(content, selBar);

    loader = BK.load(specs, function (res) {
      data = res;
      build();
    }, { el: content, skeleton: 'list' });

    function build() {
      var abs = data[0] || {};
      var tts = flexi && data[1] && Array.isArray(data[1].StudentTimetables) ? data[1].StudentTimetables : null;
      var hours = (abs.Hours || []).slice().sort(function (a, b) { return a.Start - b.Start; });
      var cur = hours.filter(function (x) { return x.Id === rec.HourId; })[0] ||
        hours.filter(function (x) { return x.Start === rec.Start; })[0] || null;
      var groupIds = groups.map(function (g) { return g.Id; });
      var absGroups = (abs.AbsencesGroups || []);
      var filtered = absGroups.filter(function (g) { return g.Group && groupIds.indexOf(g.Group.Id) >= 0; });
      if (filtered.length) absGroups = filtered;
      var ttMap = {};
      (tts || []).forEach(function (s) { ttMap[s.Id] = (s.Hours || []).map(function (x) { return x.Id; }); });
      var options = [];
      var seenOpt = {};
      var serverFirst = null;
      var rows = [];
      absGroups.forEach(function (g) {
        (g.AbsentTypeOptions || []).forEach(function (o) {
          if (!seenOpt[o.AbsentType]) {
            seenOpt[o.AbsentType] = true;
            if (!serverFirst) serverFirst = o.AbsentType;
            options.push(o);
          }
        });
        var students = (g.StudentsAbsences || []).map(function (sa) {
          var cells = hours.map(function (hr) {
            var a = (sa.Absences || []).filter(function (x) { return String(x.HourId) === String(hr.Id) || (x.Start === hr.Start && x.HourId === undefined); })[0] || null;
            var has = !tts || !ttMap[sa.Student.Id] || ttMap[sa.Student.Id].indexOf(hr.Id) >= 0;
            return { hour: hr, abs: has ? a : null };
          });
          var ci = cur ? hours.indexOf(cur) : -1;
          var curCell = ci >= 0 && cells[ci].abs ? { student: sa.Student, abs: cells[ci].abs, hour: cur, options: g.AbsentTypeOptions || [], released: !!sa.StudentReleased } : null;
          var prev = null;
          for (var i = ci - 1; i >= 0; i--) {
            if (cells[i].abs) {
              prev = cells[i].abs;
              break;
            }
          }
          if (curCell) curCell.prev = prev;
          return { sa: sa, cells: cells, cur: curCell };
        });
        rows.push({ group: g.Group, students: students });
      });
      options.sort(function (a, b) { return orderOf(a.AbsentType) - orderOf(b.AbsentType); });
      model = { hours: hours, cur: cur, rows: rows, options: options, events: abs.SchoolEvents || [] };
      if (!picker || (picker.type && !seenOpt[picker.type])) picker = serverFirst ? { kind: 'type', type: serverFirst } : { kind: 'erase' };
      Object.keys(selected).forEach(function (k) { if (!cellById(k) || cellById(k).released) delete selected[k]; });
      draw();
    }

    function allCells() {
      var list = [];
      model.rows.forEach(function (r) { r.students.forEach(function (s) { if (s.cur) list.push(s.cur); }); });
      return list;
    }

    function cellById(id) {
      return allCells().filter(function (c) { return c.student.Id === id; })[0] || null;
    }

    function optionFor(cell, type) {
      return (cell.options || []).filter(function (o) { return o.AbsentType === type; })[0] || null;
    }

    function counters() {
      var c = { p: 0, m: 0, o: 0, n: 0 };
      allCells().forEach(function (cell) {
        var ty = cell.abs.AbsentType;
        c.n++;
        if (ty === 'NoAbsent') c.p++;
        else if (MISSING_TYPES.indexOf(ty) >= 0) c.m++;
        else c.o++;
      });
      return c;
    }

    function draw() {
      var previous = content.querySelector('.cb-table-scroll');
      var scroll = previous && previous.scrollLeft;
      content.textContent = '';
      if (!model.cur) {
        content.appendChild(BK.ui.empty('alert-circle', t('Hodina v rozvrhu absence chybí.')));
        selBar.hidden = true;
        return;
      }
      var c = counters();
      var stats = h('div', { class: 'cb-stats' },
        [['Přítomno', c.p, '--ok'], ['Chybí', c.m, '--danger'], ['Ostatní', c.o, '--warn'], ['Celkem', c.n, null]].map(function (x) {
          return h('div', { class: 'cb-stat', style: x[2] ? { '--c': 'var(' + x[2] + ')' } : null },
            h('span', { class: 'cb-stat-n' }, String(x[1])), h('span', { class: 'cb-stat-l' }, t(x[0])));
        }));
      stats.setAttribute('aria-label', [t('Přítomno') + ': ' + c.p, t('Chybí') + ': ' + c.m, t('Ostatní') + ': ' + c.o, t('Celkem') + ': ' + c.n].join(', '));
      content.appendChild(stats);
      visibleEvents().forEach(function (ev) { content.appendChild(eventTile(ev)); });
      var bar = pickerBar();
      content.append(bar, table());
      var active = bar.querySelector('.cb-types .on');
      if (active) active.parentNode.scrollLeft = active.offsetLeft - 6;
      var scroller = content.querySelector('.cb-table-scroll');
      if (previous && scroller) scroller.scrollLeft = scroll;
      else if (!pane.hidden) revealHour(pane);
      drawSelBar();
    }

    function visibleEvents() {
      var ids = {};
      allCells().forEach(function (cell) { ids[cell.student.Id] = true; });
      return model.events.filter(function (ev) {
        var affects = (ev.StudentIdSet || []).some(function (id) { return ids[id]; });
        var inHour = (ev.SchoolEventIntervalSet || []).some(function (iv) { return iv.AllDay || (iv.AffectedHours || []).indexOf(model.cur.Id) >= 0; });
        return affects && inHour;
      });
    }

    function eventTile(ev) {
      var iv = (ev.SchoolEventIntervalSet || [])[0] || {};
      var when = iv.AllDay ? t('Celý den') : (u.fmtTime(iv.EventBegin) + '-' + u.fmtTime(iv.EventEnd));
      var cells = allCells().filter(function (cell) { return (ev.StudentIdSet || []).indexOf(cell.student.Id) >= 0 && !cell.released; });
      return BK.ui.card([
        h('div', { class: 'cb-ev-head' }, BK.ui.icon('calendar-event', 20), h('b', null, ev.EventTitle || ''), h('span', { class: 'label' }, when)),
        h('div', { class: 'cb-ev-names' }, cells.map(function (cell) { return cell.student.Name; }).join(', ')),
        h('div', { class: 'label cb-ev-lab' }, t('Zadat všem absenci:')),
        h('div', { class: 'cb-ev-btns no-swipe' }, model.options.map(function (o) {
          return h('button', { type: 'button', class: 'cb-pick', onclick: function () {
            submit(cells, { kind: 'type', type: o.AbsentType });
          } }, typeChip(o.AbsentType), h('span', null, t(TYPE_LABEL[o.AbsentType] || o.AbsentType)));
        }))
      ], { cls: 'cb-event', dense: true });
    }

    function pickerBar() {
      var types = model.options.map(function (o) {
        return pickBtn({ kind: 'type', type: o.AbsentType }, cellView(o), TYPE_LABEL[o.AbsentType] || o.AbsentType);
      });
      types.push(pickBtn({ kind: 'erase' }, BK.ui.icon('trash', 16), 'Vymazat záznam'));
      return h('div', { class: 'cb-picker' },
        h('button', { type: 'button', class: 'cb-pick act', onclick: copyPrevious }, BK.ui.icon('copy', 16), h('span', null, t('Kopírovat z předchozí'))),
        pickBtn({ kind: 'edit' }, BK.ui.icon('pencil', 16), 'Upravit záznam'),
        h('div', { class: 'cb-types hscroll no-swipe' }, types));
    }

    function pickBtn(val, lead, label) {
      var on = picker.kind === val.kind && (val.kind !== 'type' || picker.type === val.type);
      return h('button', { type: 'button', class: 'cb-pick' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: function () {
        picker = val;
        draw();
      } }, lead, h('span', null, t(label)));
    }

    function cellView(a) {
      if (!a) return h('span', { class: 'cb-cell empty' });
      var ty = a.AbsentType;
      var c = typeVar(ty);
      var txt;
      if (ty === 'NoAbsent') txt = BK.ui.icon('check', 17);
      else if (areMinutes(ty)) txt = a.Minutes ? String(a.Minutes) + '′' : (ty === 'AbsentLate' ? 'P' : 'B');
      else txt = TYPE_LETTER[ty] || '';
      var title = t(TYPE_LABEL[ty] || ty) + (a.Subject ? ' | ' + (a.Subject.Abbrev || a.Subject.Name) : '') + (a.Notice ? ' | ' + a.Notice : '');
      return h('span', { class: 'cb-cell' + (ty === 'NoAbsent' ? ' ok' : ' abs'), style: c ? { '--c': c } : null, title: title, 'aria-label': title }, txt);
    }

    function table() {
      var hrs = model.hours;
      var legendTypes = {};
      var wrap = h('div', { class: 'cb-table card flush' });
      var headRow = h('div', { class: 'cb-tr cb-th' }, h('span', { class: 'cb-name' }, t('Žák')),
        hrs.map(function (hr) {
          return h('span', { class: 'cb-hcol' + (hr === model.cur ? ' cur' : '') }, h('b', null, hr.Caption), h('small', null, u.fmtTime(hr.BeginTime)));
        }));
      wrap.appendChild(headRow);
      var any = false;
      model.rows.forEach(function (r) {
        if (model.rows.length > 1 || (r.group && r.students.length)) {
          wrap.appendChild(h('div', { class: 'cb-grow' }, r.group ? (r.group.Name || r.group.Abbrev) : ''));
        }
        r.students.forEach(function (s) {
          any = true;
          var cell = s.cur;
          var released = !!s.sa.StudentReleased;
          var on = !!(cell && selected[cell.student.Id]);
          var name = h('button', { type: 'button', class: 'cb-name' + (on ? ' on' : '') + (released ? ' rel' : ''), 'aria-pressed': String(on), disabled: released || !cell, onclick: function () {
            if (!cell || released) return;
            if (selected[cell.student.Id]) delete selected[cell.student.Id];
            else selected[cell.student.Id] = true;
            draw();
          } },
          h('span', { class: 'cb-check' }, on ? BK.ui.icon('check', 14) : null),
          h('span', { class: 'cb-nmcol' },
            h('span', { class: 'cb-nm' }, s.sa.Student.Name),
            (s.sa.Student.IsAdult || released) ? h('span', { class: 'cb-nmtags' },
              s.sa.Student.IsAdult ? h('span', { class: 'cb-adult', title: t('Zletilý žák') }, '18+') : null,
              released ? h('span', { class: 'cb-reltag' }, t('Uvolněn')) : null) : null));
          var cols = s.cells.map(function (c) {
            var isCur = c.hour === model.cur;
            if (c.abs) legendTypes[c.abs.AbsentType] = c.abs.Minutes;
            var v = cellView(c.abs);
            if (isCur && cell && !released) {
              return h('button', { type: 'button', class: 'cb-hcell cur', 'aria-label': s.sa.Student.Name + ': ' + t(TYPE_LABEL[cell.abs.AbsentType] || ''), onclick: function () {
                submit([cell], picker);
              } }, v);
            }
            return h('span', { class: 'cb-hcell' + (isCur ? ' cur' : '') }, v);
          });
          wrap.appendChild(h('div', { class: 'cb-tr' + (released ? ' rel' : '') }, name, cols));
        });
      });
      if (!any) return h('div', { class: 'state' }, h('p', null, t('Žádní žáci k dispozici')));
      var key = Object.keys(legendTypes).map(function (ty) {
        var entry = { AbsentType: ty, Minutes: legendTypes[ty] };
        return h('span', null, cellView(entry), t(ty === 'NoAbsent' ? 'Přítomno' : TYPE_LABEL[ty] || ty));
      });
      return h('div', { class: 'cb-table-wrap' },
        key.length ? h('details', { class: 'cb-key' }, h('summary', null, t('Legenda')), h('div', { class: 'cb-legend' }, key)) : null,
        h('div', { class: 'hscroll no-swipe cb-table-scroll' }, wrap));
    }

    function selectableCells() {
      return allCells().filter(function (c) { return !c.released; });
    }

    function drawSelBar() {
      var ids = Object.keys(selected);
      selBar.hidden = !ids.length;
      selBar.textContent = '';
      if (!ids.length) return;
      selBar.append(
        BK.ui.button({ label: 'Vybrat vše', kind: 'tertiary', size: 's', onClick: function () {
          selectableCells().forEach(function (c) { selected[c.student.Id] = true; });
          draw();
        } }),
        BK.ui.button({ label: 'Zrušit', kind: 'tertiary', size: 's', onClick: function () {
          selected = {};
          draw();
        } }),
        BK.ui.button({ label: t('Uložit vybrané ({n})', { n: ids.length }), size: 'm', disabled: busy, onClick: function () {
          var cells = ids.map(cellById).filter(Boolean);
          submit(cells, picker);
        } }));
    }

    function submit(cells, val) {
      if (busy || !cells.length) return;
      if (val.kind === 'erase') {
        put(cells.map(function (c) { return absenceRequest(c, 'NoAbsent', null, 0, null, day.Date); }), cells, 'Vymazat záznam');
        return;
      }
      if (val.kind === 'edit') {
        detailForm(cells, null);
        return;
      }
      var needsForm = cells.some(function (c) {
        var o = optionFor(c, val.type);
        return o && (o.AbsentKindEnabled || o.AbsentKindRequired || o.AbsentNoteEnabled);
      });
      if (needsForm || areMinutes(val.type)) {
        detailForm(cells, val.type);
        return;
      }
      var usable = cells.filter(function (c) { return optionFor(c, val.type); });
      if (!usable.length) {
        BK.ui.toast(t('Tento typ absence nelze u vybraných žáků zadat.'));
        return;
      }
      put(usable.map(function (c) {
        var o = optionFor(c, val.type);
        var kind = o.AbsentKindRequired && (o.AbsentKinds || []).length ? o.AbsentKinds[0].Id : null;
        return absenceRequest(c, val.type, kind, areMinutes(val.type) ? c.abs.Minutes : 0, c.abs.Notice, day.Date);
      }), usable, TYPE_LABEL[val.type] || val.type);
    }

    function copyPrevious() {
      if (busy) return;
      var ids = Object.keys(selected);
      var cells = ids.length ? ids.map(cellById).filter(Boolean) : selectableCells();
      var wide = model.options.some(function (o) { return NON_CLASS_TEACHER.indexOf(o.AbsentType) < 0; });
      var reqs = [];
      var used = [];
      cells.forEach(function (c) {
        var p = c.prev;
        if (!p || !optionFor(c, p.AbsentType)) return;
        var minutes = wide && areMinutes(p.AbsentType) ? p.Minutes : 0;
        reqs.push(absenceRequest(c, p.AbsentType, wide ? p.AbsentKindId : null, minutes, wide ? p.Notice : null, day.Date));
        used.push(c);
      });
      if (!reqs.length) {
        BK.ui.toast(t('V předchozí hodině není co kopírovat.'));
        return;
      }
      put(reqs, used, 'Kopírovat z předchozí');
    }

    function put(reqs, cells, what) {
      busy = true;
      var names = cells.map(function (c) { return c.student.Name; });
      var types = {};
      reqs.forEach(function (r) { types[t(TYPE_LABEL[r.AbsentType] || r.AbsentType)] = true; });
      return guardedWrite({
        title: 'Uložit absenci?',
        summary: [
          ['Hodina', fmtDotDate(day.Date) + ', ' + (model.cur.Caption || '') + ' (' + u.fmtTime(model.cur.BeginTime) + '-' + u.fmtTime(model.cur.EndTime) + ')'],
          ['Akce', t(what)],
          ['Typ', Object.keys(types).join(', ')],
          [t('Žáci ({n})', { n: names.length }), names.join(', ')]
        ],
        confirmLabel: 'Uložit',
        successText: 'Absence uložena',
        run: function () {
          return BK.api.put(base + '/absence', reqs);
        }
      }).then(function (res) {
        busy = false;
        if (res) {
          selected = {};
          loader.reload(true);
        } else drawSelBar();
        return res;
      });
    }

    function detailForm(cells, preType) {
      var cards = [];
      var forms = cells.map(function (cell) {
        var opts = cell.options || [];
        var initOpt = (preType && optionFor(cell, preType)) || optionFor(cell, cell.abs.AbsentType) || opts[0];
        var f = {
          cell: cell,
          option: initOpt,
          kind: cell.abs.AbsentKindId || null,
          minutes: cell.abs.Minutes ? String(cell.abs.Minutes) : '',
          notice: str(cell.abs.Notice),
          box: h('div', { class: 'cb-dform' })
        };
        if (f.option && !(f.option.AbsentKinds || []).some(function (k) { return k.Id === f.kind; })) f.kind = null;
        return f;
      }).filter(function (f) { return f.option; });
      if (!forms.length) {
        BK.ui.toast(t('Tento typ absence nelze u vybraných žáků zadat.'));
        return;
      }
      var saveBtn = BK.ui.button({ label: 'Uložit', size: 'l', block: true, onClick: function () {
        if (!validAll(true)) return;
        var reqs = forms.map(function (f) {
          var o = f.option;
          var ty = o.AbsentType;
          var kind = (o.AbsentKindEnabled || o.AbsentKindRequired) ? f.kind : null;
          var note = o.AbsentNoteEnabled ? f.notice.trim() : null;
          return absenceRequest(f.cell, ty, kind, areMinutes(ty) ? parseInt(f.minutes, 10) : 0, note, day.Date);
        });
        put(reqs, forms.map(function (f) { return f.cell; }), 'Upravit záznam').then(function (res) {
          if (res) s.close();
        });
      } });

      function errors(f) {
        var e = {};
        var o = f.option;
        if (o.AbsentKindRequired && !f.kind) e.kind = t('Důvod absence je povinný');
        if (areMinutes(o.AbsentType)) {
          var v = f.minutes.trim();
          var max = f.cell.hour.Duration;
          if (!v) e.minutes = t('Minuty jsou povinné');
          else if (!/^-?\d+$/.test(v)) e.minutes = t('Musí být číslo');
          else if (parseInt(v, 10) < 1) e.minutes = t('Minuty musí být kladné číslo');
          else if (max && parseInt(v, 10) > max) e.minutes = t('Max. hodnota je {max} minut', { max: max });
        }
        return e;
      }

      function validAll(show) {
        var ok = true;
        forms.forEach(function (f) {
          var e = errors(f);
          if (Object.keys(e).length) ok = false;
          if (show && f.show) f.show(e);
        });
        saveBtn.disabled = !ok;
        return ok;
      }

      function drawForm(f) {
        f.box.textContent = '';
        var o = f.option;
        var opts = f.cell.options || [];
        var typeSel = BK.ui.select({
          label: 'Typ absence',
          value: o.AbsentType,
          options: opts.map(function (x) { return { value: x.AbsentType, label: TYPE_LABEL[x.AbsentType] || x.AbsentType }; }),
          onChange: function (v) {
            f.option = optionFor(f.cell, v);
            if (!(f.option.AbsentKinds || []).some(function (k) { return k.Id === f.kind; })) f.kind = null;
            if (f.option.AbsentKindRequired && !f.kind && (f.option.AbsentKinds || []).length === 1) f.kind = f.option.AbsentKinds[0].Id;
            drawForm(f);
            validAll(false);
          }
        });
        typeSel.el.insertBefore(typeChip(o.AbsentType), typeSel.el.firstChild);
        typeSel.el.classList.add('cb-typesel');
        f.box.append(h('div', { class: 'cb-dname' }, f.cell.student.Name), typeSel.el);
        var kindErr = h('div', { class: 'field-help' }, h('span', { class: 'field-msg err' }));
        var minField = null;
        if (o.AbsentKindEnabled || o.AbsentKindRequired) {
          var kindSel = BK.ui.select({
            label: 'Důvod absence',
            value: f.kind,
            placeholder: 'Nevybráno',
            options: (o.AbsentKindRequired ? [] : [{ value: null, label: 'Nevybráno' }]).concat((o.AbsentKinds || []).map(function (k) { return { value: k.Id, label: k.Name + (k.Abbrev ? ' (' + k.Abbrev + ')' : '') }; })),
            onChange: function (v) {
              f.kind = v;
              f.show(errors(f));
              validAll(false);
            }
          });
          f.box.append(kindSel.el, kindErr);
        }
        if (areMinutes(o.AbsentType)) {
          minField = BK.ui.field({
            label: 'Minut',
            value: f.minutes,
            inputmode: 'numeric',
            helper: t('1 až {n} minut', { n: f.cell.hour.Duration }),
            onInput: function (v) {
              f.minutes = v;
              f.show(errors(f));
              validAll(false);
            }
          });
          f.box.appendChild(minField.el);
        }
        if (o.AbsentNoteEnabled) {
          f.box.appendChild(BK.ui.field({ label: 'Poznámka', type: 'textarea', rows: 2, value: f.notice, onInput: function (v) { f.notice = v; } }).el);
        }
        f.show = function (e) {
          kindErr.firstChild.textContent = e.kind || '';
          kindErr.hidden = !e.kind;
          if (minField) minField.setError(e.minutes || '');
        };
        f.show({});
      }

      forms.forEach(function (f) {
        drawForm(f);
        cards.push(f.box);
      });
      var s = BK.ui.sheet({
        title: 'Zápis absence',
        cls: 'cb-dsheet',
        content: [
          h('p', { class: 'sheet-text' }, h('span', null, fmtDotDate(day.Date) + ' (' + u.fmtWeekday(day.Date, true) + '), '),
            h('b', null, model.cur.Caption), ' (' + u.fmtTime(model.cur.BeginTime) + ' - ' + u.fmtTime(model.cur.EndTime) + ')'),
          cards
        ],
        actions: [saveBtn, BK.ui.button({ label: 'Zrušit', kind: 'tertiary', onClick: function () { s.close(); } })]
      });
      validAll(true);
    }
  }

  BK.route('#/trida/hodina/:lessonId', {
    title: 'Zápis hodiny',
    subtitle: undefined,
    cls: 'classbook cb-detail',
    nav: 'classbook',
    render: renderLesson
  });

  BK.route('#/trida/*', {
    title: 'Třídní kniha',
    cls: 'classbook',
    nav: 'classbook',
    render: function (el, params, query) {
      if (params.rest) {
        BK.go(listRoute(parseQueryDate(query.date)), true);
        return null;
      }
      return renderList(el, query);
    }
  });
})();
