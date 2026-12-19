(function () {
  'use strict';
  var BK = window.BK;
  if (!BK.mods) return;
  var ui = BK.ui, u = BK.util, t = BK.t, h = u.h;
  var ID = 'catchUp';
  var labels = {
    'Dohnat učivo': ['Catch-up', 'Пропущені уроки', 'Học bù'],
    'Do (včetně)': ['To (inclusive)', 'До (включно)', 'Đến (tính cả ngày này)'],
    'Pro jeden den stačí vyplnit první datum.': ['For one day, enter just the first date.', 'Для одного дня вкажіть лише першу дату.', 'Nếu chỉ nghỉ một ngày, hãy nhập ngày đầu tiên.'],
    'Vyberte dnešní nebo dřívější datum.': ['Choose today or an earlier date.', 'Виберіть сьогоднішню або ранішу дату.', 'Chọn hôm nay hoặc một ngày trước đó.'],
    'Konec nesmí být před začátkem.': ['The end date cannot be before the start.', 'Кінцева дата не може передувати початковій.', 'Ngày kết thúc không thể trước ngày bắt đầu.'],
    'Vyberte nejvýše 366 dní.': ['Choose up to 366 days.', 'Виберіть до 366 днів.', 'Chọn tối đa 366 ngày.'],
    'Zobrazit zameškanou výuku': ['Show missed lessons', 'Показати пропущені уроки', 'Xem tiết học đã nghỉ'],
    'Část údajů chybí': ['Some data is missing', 'Деякі дані відсутні', 'Thiếu một số dữ liệu'],
    'V tomto období nejsou žádné hodiny ani úkoly.': ['No lessons or homework in this period.', 'За цей період немає уроків чи завдань.', 'Không có tiết học hay bài tập trong khoảng thời gian này.'],
    'Zadáno {date}': ['Assigned {date}', 'Задано {date}', 'Giao ngày {date}'],
    'Odevzdat do {date}': ['Due {date}', 'Здати до {date}', 'Hạn nộp {date}']
  };
  var dict = BK.I18N_DICT = BK.I18N_DICT || {};
  Object.keys(labels).forEach(function (key) {
    var a = labels[key];
    if (!dict[key]) dict[key] = { en: a[0], uk: a[1], vi: a[2] };
  });

  function access() {
    var user = BK.user;
    if (!BK.mod(ID) || BK.mod('privacy') || BK.setting('mod.safeMode') || !BK.profile || !BK.profile.id ||
        !user.data || !(user.data.UserType || BK.profile.userType) || !(user.isStudent() || user.isParent()) ||
        !user.hasRight('Timetable', 'ShowTimetable')) return '';
    return user.hasRight('Homeworks', 'ShowHomeworks') ? 'th' : 't';
  }

  function list(value) { return Array.isArray(value) ? value : []; }
  function id(value) { return Number.isSafeInteger(value) || (typeof value === 'string' && value.trim()) ? String(value) : ''; }
  function text(value) {
    if (typeof value !== 'string') return '';
    return /[<&]/.test(value) ? BK.sanitize.toText(value) : value.trim();
  }
  function day(value) {
    var date = u.parseDay(value);
    return date && typeof value === 'string' && u.isoDate(date) === value.slice(0, 10) ? value.slice(0, 10) : '';
  }
  function subject(s) { return s && (text(s.Name) || text(s.Abbrev)); }
  function index(rows) {
    var map = new Map();
    list(rows).forEach(function (r) { if (r && id(r.Id)) map.set(id(r.Id), r); });
    return map;
  }

  function sources(from, to, homework) {
    var queries = [];
    for (var mon = u.mondayOf(from); u.isoDate(mon) <= to; mon = u.addDays(mon, 7)) {
      queries.push({ spec: BK.Q.timetable(mon), date: u.isoDate(mon), key: 'Days', label: t('Rozvrh') + ' · ' + u.fmtDate(mon) });
    }
    function year(date) {
      var y = u.schoolYear(date);
      queries.push({ spec: BK.Q.homeworks(date), date: date, key: 'Homeworks', label: t('Domácí úkoly') + ' · ' + y + '/' + (y + 1) });
    }
    if (homework) {
      year(from);
      if (u.schoolYear(from) !== u.schoolYear(to)) year(to);
    }
    return queries;
  }

  function collect(queries, from, to, homework, personal) {
    var days = new Map(), lessons = new Set(), tests = new Set(), links = new Map(), assignments = new Map();
    function selected(date) { return date >= from && date <= to; }
    function add(date, row) {
      if (!days.has(date)) days.set(date, []);
      days.get(date).push(row);
    }
    function lesson(date, a, i, subjects, hours) {
      if (!a || !personal(a) || /^Released/.test(a.LessonRelease) ||
          ['Canceled', 'Cancelled', 'Removed', 'Absence'].includes((a.Change || {}).ChangeType)) return;
      var changed = (a.Change || {}).ChangeSubject;
      var sid = id(changed && changed.Id) || id(a.SubjectId);
      var name = subject(changed) || subject(subjects.get(sid)) || subject(a.Subject) || sid;
      var hour = id(a.HourId), hr = hours.get(hour) || {};
      var start = a.Start == null ? hr.Start : a.Start;
      var time = Number.isFinite(start) ? u.minutesTime(start) : text(hr.BeginTime);
      if (!name && !hour && !time) return;
      var href = '#/rozvrh?date=' + date + '&hour=' + u.enc(hour) + '&atom=' + i;
      var theme = text(a.Theme), week = text(a.WeekTheme);
      var title = [time || (hr.Caption && t('{n}. hodina', { n: hr.Caption })), name || t('Hodina')].filter(Boolean).join(' · ');
      var key = JSON.stringify([date, hour, start, sid || name, theme, week]);
      if (!lessons.has(key)) {
        lessons.add(key);
        var topic = [theme, week && week !== theme && t('Týdenní téma') + ': ' + week].filter(Boolean).join(' · ');
        add(date, { title: title, meta: topic || t('Bez tématu'), href: href });
      }
      var plan = a.PlannedClasification || a.PlannedClassification;
      if (plan && typeof plan === 'object' && !Array.isArray(plan) && personal(plan)) {
        var description = text(plan.Description);
        var test = JSON.stringify([date, sid, id(plan.Id) || [hour, start, description]]);
        if (!tests.has(test)) {
          tests.add(test);
          add(date, { title: t('Plánovaná klasifikace') + ' · ' + title, meta: description, href: href });
        }
      }
      if (!homework) return;
      function link(ref, inline) {
        if (!ref) return;
        var old = links.get(ref);
        if (!old || (inline && !old.inline)) links.set(ref, { date: date, href: href, name: name, inline: inline });
      }
      list(a.Homeworks).forEach(function (hw) {
        if (hw && personal(hw)) link(id(hw.ID) || id(hw.Id), hw);
      });
      list(a.HomeworkIds).forEach(function (ref) { link(id(ref)); });
    }
    queries.forEach(function (q) {
      if (!q.data) return;
      if (q.key === 'Homeworks') {
        q.data.Homeworks.forEach(function (hw) {
          var ref = hw && id(hw.ID);
          if (ref && personal(hw)) assignments.set(ref, { hw: hw, date: q.date });
        });
        return;
      }
      var subjects = index(q.data.Subjects), hours = index(q.data.Hours);
      q.data.Days.forEach(function (d) {
        var date = d && day(d.Date);
        if (!date || !selected(date) || u.isoDate(u.mondayOf(date)) !== q.date || !personal(d) ||
            ['Celebration', 'DirectorDay', 'Holiday', 'Weekend'].includes(d.DayType)) return;
        list(d.Atoms).forEach(function (a, i) { lesson(date, a, i, subjects, hours); });
      });
    });
    // One task can appear in the full list and in several lessons, even on different dates.
    links.forEach(function (link, ref) {
      if (!assignments.has(ref)) assignments.set(ref, { hw: link.inline || {} });
    });
    assignments.forEach(function (item, ref) {
      var hw = item.hw, link = links.get(ref), inline = (link && link.inline) || {};
      var assigned = day(hw.DateStart || hw.DateAward), due = day(hw.DateEnd || hw.DateControl);
      var date = selected(assigned) ? assigned : link ? link.date : due;
      if (!selected(date)) return;
      var name = subject(hw.Subject) || (link && link.name);
      var content = text(hw.Content) || text(hw.Text) || text(inline.Text);
      var meta = [content, assigned && t('Zadáno {date}', { date: u.fmtDate(assigned) }),
        due && t('Odevzdat do {date}', { date: u.fmtDate(due) }), hw.Finished ? t('Hotovo') : (hw.Done || hw.Closed) && t('Uzavřené')];
      var href = item.date ? '#/ukoly?id=' + u.enc(ref) : link.href;
      if (item.date && u.schoolYear(item.date) !== u.schoolYear()) href += '&date=' + item.date;
      add(date, { title: [t('Domácí úkol'), name].filter(Boolean).join(' · '), meta: meta.filter(Boolean).join(' · '), href: href });
    });
    return days;
  }

  function render(el) {
    var rights = access();
    function locked() {
      el.replaceChildren(ui.empty('lock', t(BK.mod('privacy') ? 'Skryto v režimu pro snímky obrazovky.' : 'Tato funkce není pro váš účet dostupná.')));
    }
    if (!rights) { locked(); return; }
    var pid = BK.profile.id, session = BK.session, user = BK.user.data, token = BK.router.token(), generation = 0, dead = false;
    var state = BK.router.current().state, saved = state.catchUp;
    var student = (user.Students || [])[0] || {}, sid = id(student.Id) || id(student.StudentId) || id(user.StudentId);
    var today = u.today(), previous = u.addDays(today, today.getDay() === 1 ? -3 : today.getDay() === 0 ? -2 : -1);
    var start = ui.dateField({ label: 'Od', value: saved ? saved.from : u.isoDate(previous), max: u.isoDate(today), onChange: changed });
    var end = ui.dateField({ label: 'Do (včetně)', value: saved ? saved.to : '', max: u.isoDate(today), onChange: changed });
    var button = ui.button({ label: 'Zobrazit zameškanou výuku', size: 'l', onClick: show });
    var result = h('div', { class: 'mod-plan', 'aria-live': 'polite' });
    el.append(h('div', { class: 'mod-filters' }, start.el, end.el), note(t('Pro jeden den stačí vyplnit první datum.')),
      h('div', { class: 'st-actions' }, button), result);

    function active() {
      return !dead && token === BK.router.token() && session === BK.session && BK.profile && BK.profile.id === pid &&
        user === BK.user.data && rights === access();
    }
    function personal(row) {
      var owner = id(row.StudentId) || id((row.Student || {}).Id);
      return !owner || !sid || owner === sid;
    }
    function note(value) { return h('p', { class: 'st-note' }, value); }
    function changed() {
      if (!active()) return;
      generation++;
      delete state.catchUp;
      start.setError('');
      end.setError('');
      result.replaceChildren();
      button.disabled = false;
    }
    function error(field, message) { field.setError(t(message)); field.focus(); }
    async function show() {
      if (!active() || button.disabled) return;
      changed();
      var from = start.value(), to = end.value() || from;
      if (!from || day(from) !== from || from > u.isoDate()) return error(start, 'Vyberte dnešní nebo dřívější datum.');
      if (day(to) !== to || to > u.isoDate()) return error(end, 'Vyberte dnešní nebo dřívější datum.');
      if (to < from) return error(end, 'Konec nesmí být před začátkem.');
      if (to > u.isoDate(u.addDays(from, 365))) return error(end, 'Vyberte nejvýše 366 dní.');
      state.catchUp = { from: from, to: end.value() };
      var homework = rights === 'th', queries = sources(from, to, homework), next = 0, gen = generation;
      button.disabled = true;
      result.replaceChildren(note(t('Načítám')));
      function current() { return gen === generation && active(); }
      async function load() {
        while (current() && next < queries.length) {
          var q = queries[next++], r;
          try { r = await BK.api.fetch(q.spec); } catch (e) { continue; }
          if (!current() || !r.data || !personal(r.data) || !Array.isArray(r.data[q.key])) continue;
          q.cached = r.offline || r.fromCache;
          q.partial = r.status === 206 || r.data.IsPartial || r.data.HasMore || r.data.IsComplete === false ||
            r.data.TotalCount > r.data[q.key].length;
          q.data = r.data;
        }
      }
      await Promise.all([load(), load(), load()]);
      if (!current()) return;
      button.disabled = false;
      result.replaceChildren();
      var errors = queries.filter(function (q) { return !q.data || q.partial; });
      var cached = queries.filter(function (q) { return q.cached; });
      function names(list) { return list.map(function (q) { return q.label; }).join(', '); }
      if (errors.length) result.appendChild(ui.list([ui.row({ title: t('Zkusit znovu'),
        meta: t(queries.some(function (q) { return q.data; }) ? 'Část údajů chybí' : 'Načítání se nezdařilo') + ': ' + names(errors), onClick: show })]));
      if (cached.length) result.appendChild(note(t('Uložená data') + ': ' + names(cached)));
      var days = collect(queries, from, to, homework, personal);
      if (!days.size && !errors.length) result.appendChild(note(t(homework ? 'V tomto období nejsou žádné hodiny ani úkoly.' : 'Žádné hodiny')));
      Array.from(days.keys()).sort().forEach(function (date) {
        result.append(ui.section(u.fmtWeekday(date, true) + ' · ' + u.fmtDate(date)), ui.list(days.get(date).map(ui.row)));
      });
    }
    function refresh() { if (state.catchUp) show(); }
    function invalidate() {
      if (dead || active()) return;
      cleanup();
      if (session === BK.session && pid === (BK.profile && BK.profile.id) && token === BK.router.token() && access()) BK.router.refresh();
      else locked();
    }
    function cleanup() {
      dead = true;
      BK.events.off('setting', invalidate);
      BK.events.off('user', invalidate);
      BK.events.off('refresh', refresh);
      result.replaceChildren();
    }
    BK.events.on('setting', invalidate);
    BK.events.on('user', invalidate);
    BK.events.on('refresh', refresh);
    refresh();
    return cleanup;
  }

  BK.mods.add(ID, 'timetable', 'Dohnat učivo', [
    'Vyberte den nebo období absence. Uvidíte témata hodin, úkoly a plánovaná hodnocení z rozvrhu.',
    'Choose a day or date range to see lesson topics, homework and scheduled tests you missed.',
    'Виберіть день або період відсутності, щоб переглянути теми уроків, домашні завдання та заплановані перевірочні роботи.',
    'Chọn ngày hoặc khoảng thời gian nghỉ học để xem chủ đề bài học, bài tập và bài kiểm tra đã lên lịch.'
  ], render);
})();
