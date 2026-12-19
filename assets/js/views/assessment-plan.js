(function () {
  'use strict';
  var BK = window.BK;
  if (!BK.mods) return;
  var ui = BK.ui, u = BK.util, h = u.h, t = BK.t;
  var ID = 'assessmentPlan';
  var labels = {
    'Plán hodnocení': ['Assessment planner', 'План оцінювання', 'Kế hoạch đánh giá'],
    'Přidat do plánu': ['Add to plan', 'Додати до плану', 'Thêm vào kế hoạch'],
    'Zobrazení': ['View', 'Вигляд', 'Chế độ xem'],
    'Podle podílu na váze': ['By weight share', 'За часткою ваги', 'Theo tỷ trọng'],
    'Priorita podle možného zlepšení': ['Priority by potential improvement', 'За можливим покращенням', 'Ưu tiên theo mức cải thiện'],
    'Moje položky a úpravy': ['My entries and edits', 'Мої записи та зміни', 'Mục và chỉnh sửa của tôi'],
    'Bez odhadu': ['No estimate', 'Без оцінки впливу', 'Chưa thể ước tính'],
    'Bez termínu': ['No due date', 'Без терміну', 'Chưa có hạn'],
    'Bez předmětu': ['No subject', 'Без предмета', 'Chưa chọn môn'],
    'Vlastní položka': ['Personal entry', 'Власний запис', 'Mục cá nhân'],
    'Moje úprava': ['My edit', 'Моя зміна', 'Tôi đã sửa'],
    'Původní položka není v načtených datech.': ['Original item not in the loaded data.', 'Початкового запису немає в завантажених даних.', 'Dữ liệu đã tải không có mục gốc.'],
    'Škola: {date} · {weight}': ['School: {date} · {weight}', 'Школа: {date} · {weight}', 'Trường: {date} · {weight}'],
    'Neznámá váha': ['Weight unknown', 'Вага невідома', 'Chưa biết hệ số'],
    'Podíl: {w}/{total} ≈ {pct} %': ['Share: {w}/{total} ≈ {pct}%', 'Частка: {w}/{total} ≈ {pct} %', 'Tỷ trọng: {w}/{total} ≈ {pct}%'],
    'Se známkou 1: zlepšení o {n}': ['With a 1: improve by {n}', 'З оцінкою 1: покращення на {n}', 'Nếu đạt điểm 1: cải thiện {n}'],
    'Bodové hodnocení': ['Points-based assessment', 'Бальна система', 'Đánh giá theo điểm tích lũy'],
    'Mimo aktuální pololetí': ['Outside the current semester', 'Поза поточним семестром', 'Ngoài học kỳ hiện tại'],
    'Chybí váha známky': ['Recorded mark missing a weight', 'Бракує ваги наявної оцінки', 'Thiếu hệ số của điểm đã ghi'],
    'Bez číselného průměru': ['No numeric average', 'Немає числового середнього', 'Chưa có điểm trung bình'],
    'Odhad pro předmět není dostupný': ['Estimate unavailable for this subject', 'Для цього предмета немає прогнозу', 'Không thể ước tính cho môn này'],
    'Jen známé váhy. Nejde o konečnou známku.': ['Known weights only. This is not a final grade.', 'Лише відомі ваги. Це не підсумкова оцінка.', 'Chỉ tính các hệ số đã biết. Đây không phải điểm cuối kỳ.'],
    'Jak počítáme pořadí': ['How ranking works', 'Як визначаємо порядок', 'Cách xếp thứ tự'],
    'Podíl = váha práce / (váha číselných známek + známé váhy zbývajících prací v předmětu). Práce bez termínu nebo váhy nepočítáme.': ['Share = item weight / (recorded numeric weight + known remaining weight in this subject). We skip work without a date or weight.', 'Частка = вага роботи / (сума ваг числових оцінок і відомих ваг майбутніх робіт з предмета). Роботи без дати чи ваги не враховуємо.', 'Tỷ trọng = hệ số của bài / (tổng hệ số điểm số đã ghi và hệ số đã biết của các bài còn lại trong môn). Bỏ qua bài thiếu ngày hoặc hệ số.'],
    'Zlepšení = (vážený průměr − 1) × podíl. Počítáme s jedničkou a s dosavadním průměrem u ostatních prací. Škola může hodnotit jinak.': ['Improvement = (weighted average − 1) × share. This assumes a 1 here and your current average on other work. School rules may differ.', 'Покращення = (зважене середнє − 1) × частка. Припускаємо 1 за цю роботу й поточне середнє за інші. Школа може оцінювати інакше.', 'Mức cải thiện = (trung bình có trọng số − 1) × tỷ trọng. Giả sử bài này được 1 và các bài khác bằng trung bình hiện tại. Trường có thể tính khác.'],
    'Bez hranic pololetí počítáme s tím, že práce v tomto školním roce patří do aktuálního pololetí.': ['Without semester dates we assume work in this school year belongs to the current semester.', 'Без дат семестру вважаємо, що роботи цього навчального року належать до поточного семестру.', 'Khi thiếu ngày học kỳ, giả định các bài trong năm học này thuộc học kỳ hiện tại.'],
    'Průměr {avg} · váha známek {past} + plán {next}': ['Average {avg} · recorded weight {past} + planned {next}', 'Середнє {avg} · вага оцінок {past} + план {next}', 'Trung bình {avg} · tổng hệ số đã ghi {past} + dự kiến {next}'],
    'Zatím žádné nadcházející práce. Přidejte vlastní termín.': ['No upcoming work here. Add a date to your plan.', 'Поки немає майбутніх робіт. Додайте власну дату.', 'Chưa có bài sắp tới. Hãy thêm ngày vào kế hoạch.'],
    'Zatím žádné vlastní položky ani úpravy.': ['No personal entries or edits yet.', 'Власних записів чи змін ще немає.', 'Chưa có mục hoặc chỉnh sửa cá nhân.'],
    'Změny zůstanou v tomto profilu. Škole je neposíláme.': ['Edits stay in this profile. We do not send them to school.', 'Зміни залишаються в цьому профілі. Ми не надсилаємо їх до школи.', 'Chỉnh sửa chỉ lưu trong hồ sơ này và không gửi đến trường.'],
    'Neznámou váhu nechte prázdnou.': ['Leave blank if unknown.', 'Якщо вага невідома, залиште поле порожнім.', 'Để trống nếu chưa biết.'],
    'Zadejte kladnou váhu, nejvýše 6 desetinných míst.': ['Enter a positive weight with up to 6 decimal places.', 'Введіть додатну вагу, до 6 знаків після коми.', 'Nhập hệ số dương, tối đa 6 chữ số thập phân.'],
    'Zadejte název práce.': ['Enter a title.', 'Введіть назву роботи.', 'Nhập tên bài.'],
    'Vyberte dnešní nebo pozdější datum.': ['Choose today or a later date.', 'Виберіть сьогодні або пізнішу дату.', 'Chọn hôm nay hoặc một ngày sau đó.'],
    'Zrušit mou úpravu': ['Undo my edit', 'Скасувати мою зміну', 'Hoàn tác chỉnh sửa'],
    'Smazat z plánu?': ['Delete from your plan?', 'Видалити з плану?', 'Xóa khỏi kế hoạch?'],
    'Dostupné zdroje': ['Available sources', 'Доступні джерела', 'Nguồn có sẵn'],
    'Bez přístupu ke známkám nelze určit vliv na průměr.': ['Without access to marks, we cannot estimate the impact on your average.', 'Без доступу до оцінок неможливо розрахувати вплив на середнє.', 'Không thể ước tính ảnh hưởng đến điểm trung bình khi không có quyền xem điểm.'],
    'Uložená data': ['Cached data', 'Збережені дані', 'Dữ liệu đã lưu']
  };
  var dict = BK.I18N_DICT = BK.I18N_DICT || {};
  Object.keys(labels).forEach(function (key) {
    var a = labels[key];
    if (!dict[key]) dict[key] = { en: a[0], uk: a[1], vi: a[2] };
  });

  function list(value) { return Array.isArray(value) ? value : []; }
  function text(value) { return typeof value === 'string' ? value.trim() : ''; }
  function id(value) { return text(value) || Number.isSafeInteger(value) ? String(value) : ''; }
  function yes(value) { return value === true || value === 'True' || value === 'true'; }
  function day(value) {
    var s = text(value), date = u.parseDay(s);
    return date && u.isoDate(date) === s.slice(0, 10) && (s.length === 10 || (s[10] === 'T' && u.parseInstant(s))) ? s.slice(0, 10) : '';
  }
  // integer units keep decimal weight fractions readable without rounding the ranking
  var SCALE = 1000000;
  function units(value) {
    var raw = typeof value === 'number' ? String(value) : text(value).replace(',', '.');
    if (!/^\d+(?:\.\d{1,6})?$/.test(raw)) return null;
    var n = Math.round(Number(raw) * SCALE);
    return Number.isSafeInteger(n) && n > 0 ? n : null;
  }
  function number(n) { return String(n).replace('.', BK.lang === 'en' ? '.' : ','); }
  function weight(n) { return n ? t('Váha: {w}', { w: number(n / SCALE) }) : t('Neznámá váha'); }
  function points(row) { return yes(row.IsPoints) || yes(row.PointsOnly) || Number(row.MaxPoints) > 0 || !!text(row.PointsText); }
  function partial(row) {
    return yes(row.IsPartial) || yes(row.Partial) || yes(row.HasMore) || yes(row.HasNextPage) || row.IsComplete === false ||
      row.NextPage || row.NextPageToken || row.PageNumber != null || row.Pagination || row.Error;
  }

  function term(marks) {
    var common = BK.user.settingModule('Common') || {}, sem = common.ActualSemester || {};
    var from = day(sem.From), to = day(sem.To), year = u.schoolYear();
    var current = id(sem.SemesterId) || id(sem.Id) || id(BK.profile.semesterId) || id((marks || {}).SemesterId);
    var student = list(BK.user.data.Students)[0] || {};
    var studentId = id(student.Id) || id(student.StudentId) || id(BK.user.data.StudentId);
    var classId = id((student.Class || BK.user.data.Class || {}).Id);
    function personal(row) {
      var owner = id(row.StudentId) || id((row.Student || {}).Id);
      var group = id((row.Class || {}).Id);
      return (!owner || !studentId || owner === studentId) && (!group || !classId || group === classId);
    }
    function includes(date) {
      return (!from || date >= from) && (!to || date <= to) && ((from && to) || u.schoolYear(date) === year);
    }
    function matches(row) {
      var y = id(row.SchoolYear), s = id(row.SemesterId);
      return (!s || s === current) && (!y || y === id((common.ActualSchoolYear || {}).Id) ||
        [String(year), year + '/' + String(year + 1).slice(-2), year + '/' + (year + 1)].includes(y));
    }
    return { includes: includes, matches: matches, personal: personal, bounded: !!(from && to) };
  }

  function standing(row, sid, scope, today) {
    if (BK.gradeHidden && BK.gradeHidden(sid)) return { reason: 'Skrytá známka' };
    if (points(row)) return { reason: 'Bodové hodnocení' };
    if (partial(row) || !scope.matches(row) || !Array.isArray(row.Marks) || row.MarksCount > row.Marks.length) return null;
    var numeric = [], ids = new Set(), past = 0;
    for (var m of row.Marks) {
      if (!m || points(m) || BK.gradeMath.numeric(m.MarkText) == null) continue;
      var date = day(m.MarkDate);
      if (yes(m.IsInvalidDate) || !scope.personal(m) || !scope.matches(m) || (m.SubjectId != null && id(m.SubjectId) !== sid) ||
          (m.MarkDate && (!date || !scope.includes(date) || date > today))) return null;
      var key = id(m.Id);
      if (key && ids.has(key)) return null;
      if (key) ids.add(key);
      var w = units(m.Weight);
      if (!w) return { reason: 'Chybí váha známky' };
      past += w;
      numeric.push(m);
    }
    if (!row.Marks.length) return { avg: null, past: 0, next: 0 };
    if (!numeric.length) return { reason: 'Bez číselného průměru' };
    var avg = BK.gradeMath.weighted(numeric);
    if (!avg || !Number.isFinite(avg.value) || !Number.isSafeInteger(past)) return null;
    return { avg: avg.value, past: past, next: 0, predict: row.MarkPredictionEnabled !== false };
  }

  function collect(data, saved, rights) {
    var today = u.isoDate(), scope = term(data.marks), subjects = new Map(), grades = new Map(), items = new Map();
    function subject(s) {
      var sid = s && id(s.Id);
      if (sid && !subjects.has(sid)) subjects.set(sid, text(s.Name) || text(s.Abbrev) || sid);
      return sid || '';
    }
    var marks = data.marks;
    if (marks && !partial(marks) && scope.personal(marks) && scope.matches(marks) && scope.includes(today)) {
      marks.Subjects.forEach(function (row) {
        var sid = row && scope.personal(row) && subject(row.Subject);
        if (sid) grades.set(sid, grades.has(sid) ? null : standing(row, sid, scope, today));
      });
    }
    function add(key, kind, title, sid, date, source) {
      if (!scope.personal(source)) return;
      var isPoints = points(source) || (grades.get(sid) || {}).reason === 'Bodové hodnocení';
      items.set(key, { key: key, kind: kind, title: title || t(kind), sid: sid, date: date,
        weight: isPoints ? null : units(source.Weight), points: isPoints, wrongTerm: !scope.matches(source) });
    }
    var homework = new Set();
    function addHomework(hw, sid) {
      var ref = hw && (id(hw.ID) || id(hw.Id));
      if (!ref || homework.has(ref) || !scope.personal(hw)) return;
      homework.add(ref);
      if (yes(hw.Closed) || yes(hw.Finished) || yes(hw.Done)) return;
      add('hw:' + ref, 'Domácí úkol', text(hw.Content) || text(hw.Text), subject(hw.Subject) || sid,
        day(hw.DateEnd) || day(hw.DateControl), hw);
    }
    var showHomework = data.hw && scope.personal(data.hw);
    if (showHomework) data.hw.Homeworks.forEach(function (hw) { addHomework(hw, ''); });
    [data.week, data.next].forEach(function (tt) {
      if (!tt || !scope.personal(tt)) return;
      list(tt.Subjects).forEach(subject);
      tt.Days.forEach(function (d) {
        var date = d && day(d.Date);
        if (!date || ['Celebration', 'DirectorDay', 'Holiday', 'Weekend'].includes(d.DayType)) return;
        list(d.Atoms).forEach(function (a, index) {
          if (!a || !scope.personal(a) || /^Released/.test(a.LessonRelease) || ['Canceled', 'Removed', 'Absence'].includes((a.Change || {}).ChangeType)) return;
          var sid = subject((a.Change || {}).ChangeSubject) || id(a.SubjectId);
          var p = a.PlannedClasification;
          if (p && typeof p === 'object' && !Array.isArray(p)) {
            var key = 'test:' + JSON.stringify([date, sid, id(p.Id), id(a.HourId) || id(a.Start) || index]);
            add(key, 'Plánovaná klasifikace', text(p.Description), sid, date, p);
          }
          // the lesson date need not be the homework deadline
          if (showHomework && date >= today) list(a.Homeworks).forEach(function (hw) { addHomework(hw, sid); });
        });
      });
    });
    saved.forEach(function (edit) {
      if ((edit.key.startsWith('hw:') && !rights.includes('h')) || (edit.key.startsWith('test:') && !rights.includes('t'))) return;
      var row = items.get(edit.key);
      if (!row) {
        var own = edit.key.startsWith('own:');
        row = { key: edit.key, kind: own ? 'Vlastní položka' : 'Moje úprava', title: own ? text(edit.title) : t('Původní položka není v načtených datech.'),
          sid: '', date: '', weight: null, own: own, unmatched: !own };
        items.set(row.key, row);
      } else row.school = { date: row.date, weight: row.weight, sid: row.sid };
      row.edited = true;
      if (edit.date) row.date = day(edit.date);
      if (edit.sid && !row.sid) row.sid = id(edit.sid);
      if ('weight' in edit && !row.points) row.weight = units(edit.weight);
    });
    var rows = Array.from(items.values());
    rows.forEach(function (row) {
      row.subject = subjects.get(row.sid) || t('Bez předmětu');
      row.upcoming = !row.unmatched && (!row.date || row.date >= today);
      if (!row.upcoming) return;
      var grade = grades.get(row.sid);
      if (row.points || (grade && grade.reason === 'Bodové hodnocení')) row.reason = 'Bodové hodnocení';
      else if (!row.date) row.reason = 'Bez termínu';
      else if (row.wrongTerm || !scope.includes(row.date)) row.reason = 'Mimo aktuální pololetí';
      else if (!row.weight) row.reason = 'Neznámá váha';
      else if (!grade || grade.reason) row.reason = grade ? grade.reason : 'Odhad pro předmět není dostupný';
      else {
        row.grade = grade;
        grade.next += row.weight;
      }
    });
    rows.forEach(function (row) {
      var grade = row.grade;
      if (!grade) return;
      var total = grade.past + grade.next;
      if (!Number.isSafeInteger(total)) { row.reason = 'Bez odhadu'; return; }
      row.total = total;
      row.share = row.weight / total;
      if (grade.avg == null) row.reason = 'Bez číselného průměru';
      else if (grade.predict) row.gain = (grade.avg - 1) * row.share;
      else row.reason = 'Odhad pro předmět není dostupný';
    });
    return { rows: rows, subjects: subjects, bounded: scope.bounded };
  }

  function access() {
    var user = BK.user;
    if (!BK.profile || !id(BK.profile.id) || !user.data || !(user.data.UserType || BK.profile.userType) ||
        !BK.mod(ID) || BK.mod('privacy') || BK.setting('mod.safeMode') ||
        !(user.isStudent() || user.isParent())) return '';
    var rights = (user.hasRight('Homeworks', 'ShowHomeworks') ? 'h' : '') +
      (user.hasRight('Timetable', 'ShowTimetable') ? 't' : '') + (user.hasRight('Marks', 'ShowMarks') ? 'm' : '');
    return rights;
  }

  function render(el) {
    var rights = access();
    if (!rights) {
      el.appendChild(ui.empty('lock', t(BK.mod('privacy') ? 'Skryto v režimu pro snímky obrazovky.' : 'Tato funkce není pro váš účet dostupná.')));
      return;
    }
    var session = BK.session, pid = BK.profile.id, token = BK.router.token(), generation = 0, dead = false;
    var data, model, saved, mode = 'date', writing = false;
    var user = BK.user.data;
    var sources = [];
    if (rights.includes('h')) sources.push(['hw', 'Domácí úkoly', BK.Q.homeworks(), 'Homeworks']);
    if (rights.includes('t')) sources.push(['week', 'Tento týden', BK.Q.timetableThisWeek(), 'Days'], ['next', 'Příští týden', BK.Q.timetableNextWeek(), 'Days']);
    if (rights.includes('m')) sources.push(['marks', 'Známky', BK.Q.marks, 'Subjects']);
    function active() {
      return !dead && session === BK.session && BK.profile && pid === BK.profile.id && user === BK.user.data &&
        token === BK.router.token() && rights === access();
    }
    function invalidate() {
      if (active() || dead) return;
      cleanup();
      if (session === BK.session && pid === (BK.profile && BK.profile.id) && user !== BK.user.data && access()) BK.router.refresh();
      else el.replaceChildren(ui.empty('lock', t(BK.mod('privacy') ? 'Skryto v režimu pro snímky obrazovky.' : 'Tato funkce není pro váš účet dostupná.')));
    }
    function cleanup() {
      dead = true;
      ui.closeAll();
      el.replaceChildren();
      BK.events.off('setting', invalidate);
      BK.events.off('user', invalidate);
      BK.events.off('refresh', reload);
    }
    function note(value) { return h('p', { class: 'st-note' }, value); }
    function when(date) { return date ? u.fmtWeekday(date) + ' ' + u.fmtDate(date) : t('Bez termínu'); }
    function explain() {
      if (!active()) return;
      ui.sheet({ title: 'Jak počítáme pořadí', content: [
        h('p', { class: 'sheet-text' }, t('Podíl = váha práce / (váha číselných známek + známé váhy zbývajících prací v předmětu). Práce bez termínu nebo váhy nepočítáme.')),
        h('p', { class: 'sheet-text' }, t('Zlepšení = (vážený průměr − 1) × podíl. Počítáme s jedničkou a s dosavadním průměrem u ostatních prací. Škola může hodnotit jinak.')),
        !model.bounded ? h('p', { class: 'sheet-text' }, t('Bez hranic pololetí počítáme s tím, že práce v tomto školním roce patří do aktuálního pololetí.')) : null,
        note(t('Dostupné zdroje') + ': ' + sources.filter(function (s) { return data[s[0]]; }).map(function (s) { return t(s[1]); }).join(' · '))
      ] });
    }
    function summary(row) {
      var bits = [t(row.kind)];
      if (row.school) bits.push(t('Moje úprava'));
      if (!row.points) bits.push(weight(row.weight));
      if (row.total) bits.push(t('Podíl: {w}/{total} ≈ {pct} %', { w: number(row.weight / SCALE), total: number(row.total / SCALE), pct: number((100 * row.share).toFixed(2)) }));
      if (row.gain != null) bits.push(t('Se známkou 1: zlepšení o {n}', { n: number(row.gain.toFixed(3)) }));
      if (row.reason && !['Neznámá váha', 'Bez termínu'].includes(row.reason)) bits.push(t(row.reason));
      return bits.join(' · ');
    }
    function draw(focusSort) {
      if (!active()) return;
      var rows = model.rows.filter(function (row) { return mode === 'mine' ? row.edited : row.upcoming; });
      var ranked = mode === 'gain' || mode === 'share';
      rows.sort(function (a, b) {
        if (ranked) {
          var diff = (b[mode] == null ? -1 : b[mode]) - (a[mode] == null ? -1 : a[mode]);
          if (diff) return diff;
        }
        return (a.date || 'z').localeCompare(b.date || 'z') || a.subject.localeCompare(b.subject);
      });
      var groups = new Map();
      rows.forEach(function (row) {
        var heading = ranked ? (row[mode] == null ? t('Bez odhadu') : '') : when(row.date);
        if (!groups.has(heading)) groups.set(heading, []);
        groups.get(heading).push(ui.row({ cls: 'mod-assessment', title: row.title,
          meta: [ranked ? when(row.date) : '', row.subject, summary(row)].filter(Boolean).join(' · '),
          onClick: function () { edit(row); } }));
      });
      var controls = [{ value: 'date', label: 'Kalendář' }];
      if (rights.includes('m')) controls.push({ value: 'gain', label: 'Priorita podle možného zlepšení' }, { value: 'share', label: 'Podle podílu na váze' });
      controls.push({ value: 'mine', label: 'Moje položky a úpravy' });
      var sort = ui.select({ label: 'Zobrazení', options: controls, value: mode, onChange: function (v) { mode = v; draw(true); } });
      el.replaceChildren(h('div', { class: 'mod-actions' }, sort.el,
        ui.button({ label: 'Přidat do plánu', size: 'l', onClick: function () { edit(); } })));
      if (focusSort) sort.el.focus({ preventScroll: true });
      if (rights.includes('m')) el.appendChild(ui.list([ui.row({ title: t('Jak počítáme pořadí'), meta: t('Jen známé váhy. Nejde o konečnou známku.'), onClick: explain })]));
      else el.appendChild(note(t('Bez přístupu ke známkám nelze určit vliv na průměr.')));
      if (data.cached.length) el.appendChild(note(t('Uložená data') + ': ' + data.cached.join(' · ')));
      if (data.errors.length) el.appendChild(ui.list([ui.row({ title: t('Zkusit znovu'), meta: t('Načítání se nezdařilo') + ': ' + data.errors.join(' · '), onClick: reload })]));
      if (!rows.length) el.appendChild(note(t(mode === 'mine' ? 'Zatím žádné vlastní položky ani úpravy.' : 'Zatím žádné nadcházející práce. Přidejte vlastní termín.')));
      groups.forEach(function (entries, heading) {
        if (heading) el.appendChild(ui.section(heading));
        el.appendChild(ui.list(entries));
      });
    }
    function update() {
      saved = list(BK.mods.get(ID, [])).filter(function (x) { return x && /^(own|hw|test):./.test(text(x.key)); });
      model = collect(data, saved, rights);
      draw();
    }
    function edit(row) {
      if (!active() || writing) return;
      var current = model, fresh = !row, own = fresh || row.own;
      if (fresh) row = { date: '', sid: '', title: '', weight: null };
      var original = row.school || row;
      var title = own && ui.field({ label: 'Název', value: row.title, maxlength: 160, counter: false });
      var subject;
      if (!row.unmatched && (own || !original.sid)) {
        var options = [{ value: '', label: 'Bez předmětu' }];
        model.subjects.forEach(function (name, sid) { options.push({ value: sid, label: name, literal: true }); });
        if (row.sid && !model.subjects.has(row.sid)) options.push({ value: row.sid, label: t('Bez odhadu') });
        subject = ui.select({ label: 'Předmět', value: row.sid, options: options });
      }
      var date = !row.unmatched && ui.dateField({ label: 'Datum', value: row.date });
      var w = !row.unmatched && !row.points && ui.field({ label: 'Váha', inputmode: 'decimal', value: row.weight ? number(row.weight / SCALE) : '', helper: 'Neznámou váhu nechte prázdnou.' });
      function valid() { return active() && current === model && !sheet.closed && !writing; }
      function store(change) {
        if (!valid()) return;
        writing = true;
        var next = saved.filter(function (e) { return e.key !== row.key; });
        if (change) next.push(change);
        sheet.close();
        BK.mods.put(ID, next).then(function () {
          writing = false;
          if (active() && model) update();
        });
      }
      function save() {
        if (!valid()) return;
        var name = own && title.value().trim(), due = day(date.value()), raw = w && w.value().trim(), value = units(raw);
        if (own && !name) { title.setError(t('Zadejte název práce.')); title.focus(); return; }
        if ((!due && (own || date.value() || original.date)) || (due && due < u.isoDate())) {
          date.setError(t('Vyberte dnešní nebo pozdější datum.')); date.focus(); return;
        }
        if (raw && !value) { w.setError(t('Zadejte kladnou váhu, nejvýše 6 desetinných míst.')); w.focus(); return; }
        var change = { key: row.key || 'own:' + Date.now() };
        if (own) change.title = name;
        if (subject) change.sid = subject.value();
        if (own || (due && due !== original.date)) change.date = due;
        if (!row.points && (own || value !== original.weight)) change.weight = value ? value / SCALE : null;
        store(own || change.date || change.sid || 'weight' in change ? change : null);
      }
      function remove() {
        if (!valid()) return;
        ui.dialog({ title: 'Smazat z plánu?', actions: [{ label: 'Zrušit', value: false }, { label: 'Smazat', kind: 'danger', value: true }] })
          .then(function (ok) { if (ok) store(null); });
      }
      var sheet = ui.sheet({ title: fresh ? 'Přidat do plánu' : 'Upravit', content: h('div', { class: 'sheet-links', style: { overflowWrap: 'anywhere' } },
        own ? title.el : h('strong', null, row.title),
        !own && !row.unmatched ? note(t('Škola: {date} · {weight}', { date: when(original.date), weight: row.points ? t('Bodové hodnocení') : weight(original.weight) })) : null,
        row.total ? note(t('Průměr {avg} · váha známek {past} + plán {next}', { avg: row.grade.avg == null ? '?' : number(row.grade.avg.toFixed(3)), past: number(row.grade.past / SCALE), next: number(row.grade.next / SCALE) })) : null,
        subject ? subject.el : null, date ? date.el : null, w ? w.el : null,
        note(t('Změny zůstanou v tomto profilu. Škole je neposíláme.')),
        row.edited ? ui.button({ label: own ? 'Smazat' : 'Zrušit mou úpravu', size: 'l', kind: 'danger', onClick: remove }) : null),
        actions: row.unmatched ? [] : [ui.button({ label: 'Uložit', size: 'l', onClick: save })] });
    }
    function reload() {
      if (!active()) return;
      var gen = ++generation, next = { errors: [], cached: [] };
      if (model) ui.closeAll();
      model = null;
      el.replaceChildren(h('p', { class: 'st-note', role: 'status' }, t('Načítám')), ui.skeleton('list'));
      Promise.all(sources.map(function (source) {
        return BK.api.fetch(source[2]).then(function (r) {
          if (!active() || gen !== generation) return;
          if (!r.data || !Array.isArray(r.data[source[3]])) { next.errors.push(t(source[1])); return; }
          if (r.offline || r.fromCache) next.cached.push(t(source[1]));
          next[source[0]] = r.data;
        }, function () { next.errors.push(t(source[1])); });
      })).then(function () {
        if (!active() || gen !== generation) return;
        data = next;
        update();
      });
    }
    BK.events.on('setting', invalidate);
    BK.events.on('user', invalidate);
    BK.events.on('refresh', reload);
    reload();
    return cleanup;
  }

  BK.mods.add(ID, 'grades', 'Plán hodnocení', [
    'Seřaďte úkoly a plánovaná hodnocení podle termínu nebo vlivu na průměr. Rozvrh zahrnuje tento a příští týden.',
    'Sort homework and assessments by date or impact on your average. The timetable covers this week and next.',
    'Сортуйте завдання й оцінювання за датою або впливом на середнє. Розклад охоплює цей і наступний тиждень.',
    'Sắp xếp bài tập và bài kiểm tra theo ngày hoặc ảnh hưởng đến điểm trung bình. Thời khóa biểu gồm tuần này và tuần sau.'
  ], render, ['gradeImpact', 'gradeLab']);
})();
