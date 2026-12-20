(function () {
  'use strict';
  var BK = window.BK;
  if (!BK.mods) return;
  var ID = 'calendarExport', ui = BK.ui, u = BK.util, h = u.h, t = BK.t;
  var labels = {
    'Export do kalendáře': ['Export to calendar', 'Експорт у календар', 'Xuất sang lịch'],
    'Písemky z rozvrhu': ['Tests from the timetable', 'Контрольні з розкладу', 'Bài kiểm tra trong thời khóa biểu'],
    'Vlastní položky z plánu hodnocení': ['My assessment planner entries', 'Мої записи з плану оцінювання', 'Mục cá nhân trong kế hoạch đánh giá'],
    'Písemka': ['Test', 'Контрольна', 'Bài kiểm tra'],
    'Stáhnout .ics': ['Download .ics', 'Завантажити .ics', 'Tải tệp .ics'],
    'Vyberte alespoň jeden zdroj.': ['Choose at least one source.', 'Виберіть хоча б одне джерело.', 'Chọn ít nhất một nguồn.'],
    'Na tyto dny nemáte žádné události.': ['No events for these dates.', 'На ці дні немає подій.', 'Không có sự kiện trong những ngày này.'],
    'Export vyžaduje uložený žákovský účet.': ['Export requires a saved student account.', 'Для експорту потрібен збережений обліковий запис учня.', 'Cần tài khoản học sinh đã lưu để xuất lịch.'],
    'Vybrat kalendář': ['Choose calendar', 'Вибрати календар', 'Chọn lịch'],
    'Vybraný kalendář může údaje sdílet s dalšími lidmi nebo synchronizovat online.': ['The calendar you choose may share event details with others or sync them online.', 'Вибраний календар може показувати події іншим людям або синхронізувати їх онлайн.', 'Lịch bạn chọn có thể chia sẻ chi tiết sự kiện với người khác hoặc đồng bộ lên mạng.'],
    'Synchronizovat teď': ['Sync now', 'Синхронізувати зараз', 'Đồng bộ ngay'],
    'Při obnovení dat v aplikaci': ['Sync when Baka refreshes', 'Синхронізувати під час оновлення даних у Baka', 'Đồng bộ khi Baka làm mới dữ liệu'],
    'Synchronizace upraví i zruší dříve exportované události z vybraných zdrojů. Ostatní ponechá.': ['Sync updates or removes events previously exported from the selected sources. Other events stay in place.', 'Синхронізація оновить або видалить раніше експортовані події з вибраних джерел. Інші події залишаться.', 'Đồng bộ sẽ cập nhật hoặc xóa các sự kiện đã xuất từ nguồn đã chọn. Các sự kiện khác vẫn giữ nguyên.'],
    'Odstranit exportované události': ['Remove exported events', 'Видалити експортовані події', 'Xóa sự kiện đã xuất'],
    'Vypnout synchronizaci a odstranit z tohoto kalendáře všechny události tohoto profilu od dneška?': ['Stop syncing and remove all events exported by this profile from today onward in this calendar?', 'Вимкнути синхронізацію та видалити з цього календаря всі події, експортовані з цього профілю, від сьогодні?', 'Tắt đồng bộ và xóa khỏi lịch này mọi sự kiện hồ sơ này đã xuất từ hôm nay trở đi?'],
    'Uloženo: {n} · odstraněno: {r}': ['Saved: {n} · removed: {r}', 'Збережено: {n} · видалено: {r}', 'Đã lưu: {n} · đã xóa: {r}'],
    'Přístup ke kalendáři chybí. Povolte ho v nastavení Androidu.': ['Allow calendar access in Android settings.', 'Дозвольте доступ до календаря в налаштуваннях Android.', 'Cho phép truy cập lịch trong cài đặt Android.'],
    'Přidejte v Androidu kalendář, do kterého můžete zapisovat.': ['Add a writable calendar in Android.', 'Додайте в Android календар, який можна редагувати.', 'Thêm lịch có thể chỉnh sửa trong Android.'],
    'V nastavení iOS povolte aplikaci Baka plný přístup ke kalendářům.': ['In iOS Settings, give Baka full access to calendars.', 'У налаштуваннях iOS надайте Baka повний доступ до календарів.', 'Trong Cài đặt iOS, hãy cho phép Baka truy cập đầy đủ vào lịch.'],
    'V aplikaci Kalendář přidejte kalendář, do kterého můžete zapisovat.': ['In the Calendar app, add a calendar you can edit.', 'У програмі «Календар» додайте календар, який можна редагувати.', 'Trong ứng dụng Lịch, hãy thêm lịch mà bạn có thể chỉnh sửa.'],
    'Kalendář není dostupný. Vyberte jiný.': ['Calendar unavailable. Choose another one.', 'Календар недоступний. Виберіть інший.', 'Không thể dùng lịch này. Hãy chọn lịch khác.'],
    'Chybí aktuální data. Před exportem je znovu načtěte.': ['Some data is missing or out of date. Reload before exporting.', 'Частина даних відсутня або застаріла. Оновіть їх перед експортом.', 'Một số dữ liệu bị thiếu hoặc đã cũ. Hãy tải lại trước khi xuất.'],
    'Export se nezdařil. Zkuste to znovu.': ['Export failed. Try again.', 'Експорт не вдався. Спробуйте ще раз.', 'Không xuất được. Hãy thử lại.']
  };
  var dict = BK.I18N_DICT = BK.I18N_DICT || {};
  Object.keys(labels).forEach(function (key) {
    var a = labels[key];
    if (!dict[key]) dict[key] = { en: a[0], uk: a[1], vi: a[2] };
  });

  var types = { L: 'Rozvrh', T: 'Písemky z rozvrhu', H: 'Domácí úkoly', P: 'Vlastní položky z plánu hodnocení' };
  var DAY = 86400000, clock, panelRefresh, generation = 0;
  function deviceCalendar() { return (BK.ios || (window.Android && typeof window.Android.calendar === 'function')) && BK.native.calendar; }
  function access() {
    var user = BK.user;
    if (!BK.profile || !BK.profile.id || BK.profile.oneTime || !user.data || !(user.data.UserType || BK.profile.userType) ||
        !user.isStudent() || !BK.mod(ID) || BK.mod('privacy') || BK.setting('mod.safeMode')) return '';
    var allowed = (user.hasRight('Timetable', 'ShowTimetable') ? 'LT' : '') + (user.hasRight('Homeworks', 'ShowHomeworks') ? 'H' : '');
    return allowed && BK.mod('assessmentPlan') ? allowed + 'P' : allowed;
  }
  function config(rights) {
    var saved = BK.mods.get(ID, {}), selected = typeof saved.sources === 'string' ? saved.sources : 'LTH';
    var sources = rights.split('').filter(function (k) { return selected.includes(k); }).join('');
    return { sources: sources, calendar: saved.calendar, auto: !!saved.calendar && saved.auto === true && sources === selected };
  }
  function day(ms) { return new Date(ms).toISOString().slice(0, 10); }
  function date(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d(?:T|$)/.test(value)) return '';
    var s = value.slice(0, 10), time = Date.parse(s);
    return Number.isFinite(time) && day(time) === s && Number.isFinite(Date.parse(value)) ? s : '';
  }
  // Treat Bakaláři's lesson minutes as Prague wall time even when the phone is abroad.
  function wall(ms) {
    if (!clock) clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    var p = {};
    clock.formatToParts(ms).forEach(function (part) { p[part.type] = part.value; });
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
  }
  function instant(d, minute) {
    var target = Date.parse(d) + minute * 60000, ms = target;
    for (var i = 0; i < 3; i++) {
      var delta = target - wall(ms);
      if (!delta) return ms;
      ms += delta;
    }
    return NaN;
  }
  function minutes(value) {
    var m = /^(\d{1,2}):([0-5]\d)/.exec(value);
    return m ? +m[1] * 60 + +m[2] : NaN;
  }
  function yes(value) { return value === true || value === 'True' || value === 'true'; }
  function partial(x) {
    return !x || yes(x.IsPartial) || yes(x.Partial) || yes(x.HasMore) || yes(x.HasNextPage) || x.IsComplete === false ||
      x.NextPage || x.NextPageToken || x.PageNumber != null || x.Pagination || x.Error;
  }
  function text(s) {
    return typeof s === 'string' ? s.replace(/<\/?[a-z][^<>]*>/gi, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/\s+/g, ' ').trim() : '';
  }
  function ref(value) { return Number.isSafeInteger(value) ? String(value) : typeof value === 'string' ? value : ''; }
  function name(s) { return s ? text(s.Name) || text(s.Abbrev) : ''; }
  function personal(x) {
    var data = BK.user.data, student = (data.Students || [])[0] || {};
    var sid = ref(student.Id || student.StudentId || data.StudentId || BK.profile.studentId);
    var cid = ref((student.Class || data.Class || {}).Id);
    var owner = ref(x.StudentId || (x.Student || {}).Id), cls = ref(x.ClassId || (x.Class || {}).Id);
    return (!owner || owner === sid) && (!cls || !cid || cls === cid);
  }

  async function load(sources, active) {
    var today = day(wall(Date.now())), monday = u.mondayOf(today), until = u.isoDate(u.addDays(monday, 13));
    var result = { today: today, until: until, sources: sources, days: [], complete: true };
    var events = new Map(), requests = [];
    function add(source, key, d, title, room, start, end) {
      if (!key || !d || !title) { result.complete = false; return; }
      if (d < today || d > until) return;
      if (start == null) { start = Date.parse(d); end = start + DAY; }
      if (!(end > start)) { result.complete = false; return; }
      events.set(source + ':' + key, { source: source, key: key, date: d, title: title, location: room || '', start: start, end: end });
    }
    function fetch(spec, apply) {
      requests.push(BK.api.fetch(spec).then(function (r) {
        if (!active()) return;
        if (partial(r.data) || !personal(r.data)) { result.complete = false; return; }
        if (r.fromCache || r.offline) result.complete = false;
        apply(r.data);
      }, function () { result.complete = false; }));
    }
    if (/[LT]/.test(sources)) [0, 7].forEach(function (offset) {
      var first = u.addDays(monday, offset), last = u.isoDate(u.addDays(first, 6));
      fetch(BK.Q.timetable(first), function (week) {
        if (!Array.isArray(week.Days)) { result.complete = false; return; }
        function index(rows) { return new Map((rows || []).filter(Boolean).map(function (row) { return [ref(row.Id), row]; })); }
        var hours = index(week.Hours), rooms = index(week.Rooms), subjects = index(week.Subjects);
        week.Days.forEach(function (row) {
          var d = row && date(row.Date);
          if (!d || d < u.isoDate(first) || d > last || partial(row) || !personal(row)) { result.complete = false; return; }
          if (d < today) return;
          var free = ['Celebration', 'DirectorDay', 'Holiday', 'Weekend'].includes(row.DayType);
          if (!free && !Array.isArray(row.Atoms)) { result.complete = false; return; }
          result.days.push(d);
          if (free) return;
          row.Atoms.forEach(function (a) {
            if (partial(a) || !personal(a)) { result.complete = false; return; }
            var change = a.Change || {};
            if (/^Released/.test(a.LessonRelease) || ['Canceled', 'Cancelled', 'Removed', 'Absence'].includes(change.ChangeType)) return;
            var test = a.PlannedClasification;
            if (!sources.includes('L') && !test) return;
            var hour = hours.get(ref(a.HourId)) || {}, room = change.ChangeRoom || rooms.get(ref(a.RoomId));
            var subject = name(change.ChangeSubject) || name(subjects.get(ref((change.ChangeSubject || {}).Id || a.SubjectId))) || text(change.TypeName) || t('Předmět');
            var location = room && (text(room.Abbrev) || name(room));
            var from = a.Start > 0 ? +a.Start : hour.Start > 0 ? +hour.Start : minutes(hour.BeginTime);
            var duration = a.Duration > 0 ? +a.Duration : hour.Duration > 0 ? +hour.Duration : minutes(hour.EndTime) - from;
            if (!Number.isInteger(from) || from < 0 || !Number.isInteger(duration) || duration <= 0 || from + duration > 1440) { result.complete = false; return; }
            var start = instant(d, from), end = instant(d, from + duration);
            var slot = JSON.stringify([d, ref(a.HourId) || from, (a.GroupIds || []).slice().sort()]);
            if (sources.includes('L')) add('L', slot, d, subject, location, start, end);
            if (sources.includes('T') && test) {
              if (typeof test !== 'object' || Array.isArray(test) || partial(test) || !personal(test)) { result.complete = false; return; }
              add('T', ref(test.Id) || slot, d, [t('Písemka'), subject, text(test.Description)].filter(Boolean).join(' · '), location, start, end);
            }
          });
        });
      });
    });
    if (sources.includes('H')) fetch(BK.Q.homeworks(today), function (data) {
      if (!Array.isArray(data.Homeworks)) { result.complete = false; return; }
      var closed = new Set();
      data.Homeworks.forEach(function (hw) {
        if (partial(hw) || !personal(hw)) { result.complete = false; return; }
        var id = ref(hw.ID) || ref(hw.Id);
        if (yes(hw.Closed) || yes(hw.Finished) || yes(hw.Done)) { closed.add(id); events.delete('H:' + id); return; }
        if (closed.has(id) || !(hw.DateEnd || hw.DateControl)) return;
        add('H', id, date(hw.DateEnd || hw.DateControl), [t('Domácí úkol'), name(hw.Subject), text(hw.Content || hw.Text)].filter(Boolean).join(' · '));
      });
    });
    await Promise.all(requests);
    if (!active()) return;
    if (sources.includes('P')) {
      var plan = BK.mods.get('assessmentPlan', []);
      if (!Array.isArray(plan)) result.complete = false;
      else plan.forEach(function (entry) {
        if (entry && /^own:.+/.test(entry.key) && entry.date) add('P', entry.key, date(entry.date), text(entry.title));
      });
    }
    result.events = Array.from(events.values()).sort(function (a, b) { return a.start - b.start || a.title.localeCompare(b.title); });
    return result;
  }

  function stamp(ms) { return new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, ''); }
  function escaped(s) { return s.replace(/[\\,;]/g, '\\$&').replace(/\r\n?|\n/g, '\\n'); }
  function fold(line) {
    var bytes = 0, out = '';
    for (var ch of line) {
      var n = ch.codePointAt(0), length = n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
      if (bytes + length > 75) { out += '\r\n '; bytes = 1; }
      bytes += length;
      out += ch;
    }
    return out;
  }
  async function download(model, pid, active) {
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Baka//School//CS'], now = stamp(Date.now());
    var enc = new TextEncoder();
    var ids = await Promise.all(model.events.map(async function (event) {
      var bytes = await window.crypto.subtle.digest('SHA-256', enc.encode(JSON.stringify([pid, event.source, event.key])));
      return Array.from(new Uint8Array(bytes), function (v) { return v.toString(16).padStart(2, '0'); }).join('');
    }));
    if (!active()) return;
    model.events.forEach(function (e, i) {
      var allDay = 'HP'.includes(e.source);
      function when(ms) { return allDay ? ';VALUE=DATE:' + stamp(ms).slice(0, 8) : ':' + stamp(ms); }
      lines.push('BEGIN:VEVENT', 'UID:' + ids[i] + '@baka', 'DTSTAMP:' + now, 'CLASS:PRIVATE', 'DTSTART' + when(e.start),
        'DTEND' + when(e.end), 'SUMMARY:' + escaped(e.title));
      if (e.location) lines.push('LOCATION:' + escaped(e.location));
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR', '');
    var a = h('a', { download: 'baka-' + model.today + '.ics' });
    a.href = URL.createObjectURL(new Blob([lines.map(fold).join('\r\n')], { type: 'text/calendar;charset=utf-8' }));
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function guard(rights) {
    var pid = BK.profile.id, session = BK.session, token = BK.router.token(), uid = BK.user.data.UserUID;
    return function () {
      return session === BK.session && BK.profile && BK.profile.id === pid && token === BK.router.token() &&
        rights === access() && uid === BK.user.data.UserUID;
    };
  }
  function sync(settings, model, automatic) {
    var cal = settings.calendar;
    return BK.native.calendar('sync', BK.profile.id, { id: cal.id, token: cal.token, automatic: automatic,
      sources: model.sources, today: model.today, days: model.days, events: model.events });
  }
  BK.events.on('setting', function (e) {
    if (['mod.calendarExport', 'mod.assessmentPlan', 'mod.privacy', 'mod.safeMode', 'pluginData.calendarExport', 'pluginData.assessmentPlan'].includes(e.key)) generation++;
  });
  BK.events.on('refresh', async function () {
    if (panelRefresh) return panelRefresh();
    if (!deviceCalendar()) return;
    var rights = access();
    if (!rights) return;
    var settings = config(rights);
    if (!settings.auto || !settings.sources) return;
    var current = guard(rights), seq = ++generation;
    function active() { return seq === generation && current(); }
    try {
      var model = await load(settings.sources, active);
      if (active() && model && model.complete) await sync(settings, model, true);
    } catch (e) { if (active()) ui.toast(t('Export se nezdařil. Zkuste to znovu.')); }
  });

  function render(el) {
    var rights = access();
    function locked() { el.replaceChildren(ui.empty('lock', t(BK.mod('privacy') ? 'Skryto v režimu pro snímky obrazovky.' : 'Export vyžaduje uložený žákovský účet.'))); }
    if (!rights) { locked(); return; }
    var settings = config(rights), current = guard(rights), dead = false, native = !!deviceCalendar();
    var status = h('p', { class: 'st-note', role: 'status' }), preview = h('div', { class: 'stack' }), target = h('div', { class: 'stack' });
    var button = ui.button({ label: native ? 'Synchronizovat teď' : 'Stáhnout .ics', disabled: true, onClick: function () { run(native ? 'sync' : 'download'); } });
    var choices = rights.split('').map(function (key) {
      return ui.checkbox({ label: types[key], checked: settings.sources.includes(key), onChange: function () {
        if (!alive()) return;
        var sources = rights.split('').filter(function (_, i) { return choices[i].checked(); }).join('');
        model = null;
        preview.replaceChildren();
        return save({ sources: sources, auto: false });
      } });
    });
    var model, busy = false, choose, remove;
    function alive() { return !dead && current(); }
    function note(value) { return h('p', { class: 'st-note' }, value); }
    function action(label, fn) { return h('div', { class: 'st-actions' }, ui.button({ label: label, kind: 'secondary', onClick: fn })); }
    function enabled() {
      button.disabled = busy || !settings.sources || (native ? !settings.calendar : !model || !model.complete || !model.events.length);
      if (choose) choose.disabled = busy;
      if (remove) remove.disabled = busy;
    }
    function drawTarget() {
      if (!native) return;
      var cal = settings.calendar;
      choose = ui.row({ title: t('Vybrat kalendář'), meta: cal && cal.name, onClick: function () { run('choose'); } });
      var rows = [choose];
      if (cal) rows.push(ui.toggle({ label: 'Při obnovení dat v aplikaci', checked: settings.auto, disabled: !settings.sources,
        onChange: function (on) { return save({ auto: on }); } }).el);
      target.replaceChildren(note(t('Vybraný kalendář může údaje sdílet s dalšími lidmi nebo synchronizovat online.')), ui.list(rows));
      if (cal) {
        remove = ui.button({ label: 'Odstranit exportované události', kind: 'secondary', onClick: function () { run('remove'); } });
        target.append(note(t('Synchronizace upraví i zruší dříve exportované události z vybraných zdrojů. Ostatní ponechá.')),
          h('div', { class: 'st-actions' }, remove));
      }
    }
    function show(model) {
      preview.replaceChildren(ui.section('Náhled'), note(u.fmtDate(model.today) + ' – ' + u.fmtDate(model.until) + ' · Europe/Prague'));
      if (!model.complete) preview.append(note(t('Chybí aktuální data. Před exportem je znovu načtěte.')), action('Zkusit znovu', function () { run('preview'); }));
      if (!model.events.length && model.complete) preview.appendChild(note(t('Na tyto dny nemáte žádné události.')));
      if (model.events.length) preview.appendChild(ui.list(model.events.map(function (e) {
        function time(ms) { return new Date(wall(ms)).toISOString().slice(11, 16); }
        var when = u.fmtDate(e.date) + ('LT'.includes(e.source) ? ' ' + time(e.start) + '–' + time(e.end) : '');
        return ui.row({ title: e.title, meta: [when, e.location].filter(Boolean).join(' · ') });
      })));
    }
    async function save(change) {
      if (!alive()) return;
      settings = Object.assign({}, settings, change);
      var saving = settings;
      busy = true;
      enabled();
      var ok = await BK.mods.put(ID, settings);
      if (!alive() || saving !== settings) return;
      busy = false;
      drawTarget();
      enabled();
      if (!ok) {
        status.textContent = t('Změnu se nepodařilo uložit.');
        if ('sources' in change) preview.appendChild(action('Zkusit znovu', function () { save(change); }));
        return;
      }
      if ('sources' in change) run('preview');
      else status.textContent = '';
      return true;
    }
    function report(r) {
      if (!r || !r.ok) status.textContent = t(r && r.error === 'denied' ?
        (BK.ios ? 'V nastavení iOS povolte aplikaci Baka plný přístup ke kalendářům.' : 'Přístup ke kalendáři chybí. Povolte ho v nastavení Androidu.') :
        r && r.error === 'calendar_unavailable' ? 'Kalendář není dostupný. Vyberte jiný.' : 'Export se nezdařil. Zkuste to znovu.');
      else if (r.changed != null) status.textContent = t('Uloženo: {n} · odstraněno: {r}', { n: r.changed, r: r.removed });
      else status.textContent = '';
      return r && r.ok;
    }
    async function run(kind) {
      if (!alive() || (busy && kind !== 'preview')) return;
      var seq = ++generation, pid = BK.profile.id;
      function active() { return seq === generation && alive(); }
      busy = true;
      enabled();
      status.textContent = t('Načítám');
      try {
        if (kind === 'choose') {
          var permission = await BK.native.calendar('permission', pid, {});
          if (!active() || !report(permission)) return;
          var list = await BK.native.calendar('list', pid, {});
          if (!active() || !report(list)) return;
          if (!list.calendars.length) {
            status.textContent = t(BK.ios ? 'V aplikaci Kalendář přidejte kalendář, do kterého můžete zapisovat.' : 'Přidejte v Androidu kalendář, do kterého můžete zapisovat.');
            return;
          }
          var sheet = ui.sheet({ title: 'Vybrat kalendář', content: ui.list(list.calendars.map(function (c) {
            return ui.row({ title: c.name, onClick: function () { sheet.close(); if (alive()) save({ calendar: c, auto: false }); } });
          })) });
          return;
        }
        if (kind === 'remove') {
          var ok = await ui.dialog({ title: 'Odstranit exportované události', body: 'Vypnout synchronizaci a odstranit z tohoto kalendáře všechny události tohoto profilu od dneška?',
            actions: [{ label: 'Zrušit', value: false }, { label: 'Smazat', kind: 'danger', value: true }] });
          if (!active()) return;
          status.textContent = '';
          if (!ok) return;
          if (settings.auto) {
            if (!await save({ auto: false }) || !alive()) return;
            seq = ++generation;
            busy = true;
            enabled();
          }
          var removed = await BK.native.calendar('remove', pid, settings.calendar);
          if (active()) report(removed);
          return;
        }
        if (kind === 'download') {
          if (model && model.complete && model.events.length) await download(model, pid, active);
          if (active()) status.textContent = '';
          return;
        }
        model = null;
        preview.replaceChildren();
        if (!settings.sources) { status.textContent = t('Vyberte alespoň jeden zdroj.'); return; }
        var next = await load(settings.sources, active);
        if (!active()) return;
        model = next;
        status.textContent = '';
        show(model);
        if (kind !== 'preview' && model.complete && settings.calendar) {
          var r = await sync(settings, model, kind === 'auto');
          if (active()) report(r);
        }
      } catch (e) { if (active()) report(null); }
      finally { if (active()) { busy = false; enabled(); } }
    }
    function invalidate(e) {
      if (alive() && (!e || e.key !== 'pluginData.assessmentPlan')) return;
      cleanup();
      if (current()) BK.router.refresh(); else locked();
    }
    function cleanup() {
      dead = true;
      panelRefresh = null;
      BK.events.off('setting', invalidate);
      BK.events.off('user', invalidate);
      ui.closeAll();
      el.replaceChildren();
    }
    panelRefresh = function () { if (!busy) run(native && settings.auto ? 'auto' : 'preview'); };
    BK.events.on('setting', invalidate);
    BK.events.on('user', invalidate);
    el.append(ui.list(choices.map(function (choice) { return choice.el; })), target, h('div', { class: 'st-actions' }, button), status, preview);
    drawTarget();
    run('preview');
    return cleanup;
  }
  BK.mods.add(ID, 'tools', 'Export do kalendáře', [
    'Vyberte hodiny, písemky a úkoly od dneška do konce příštího týdne. Kalendář může údaje synchronizovat online.',
    'Choose lessons, tests and homework from today through next week. Your calendar may sync the details online.',
    'Виберіть уроки, контрольні та завдання від сьогодні до кінця наступного тижня. Календар може синхронізувати дані онлайн.',
    'Chọn tiết học, bài kiểm tra và bài tập từ hôm nay đến hết tuần sau. Lịch có thể đồng bộ dữ liệu lên mạng.'
  ], render, ['assessmentPlan']);
})();
