(function () {
  'use strict';
  var BK = window.BK;
  var h = BK.util.h;
  var U = BK.util;
  var t = function (s, v) { return BK.t(s, v); };
  var labels = {
    'Kalkulačka absence': ['Absence calculator', 'Калькулятор пропусків', 'Tính số tiết nghỉ'],
    'Další zameškané hodiny': ['More lessons missed', 'Ще пропущених уроків', 'Số tiết nghỉ thêm'],
    'Další hodiny s účastí': ['More lessons attended', 'Ще відвіданих уроків', 'Số tiết tham dự thêm'],
    'Zadejte celé číslo od 0 do 999.': ['Enter a whole number from 0 to 999.', 'Введіть ціле число від 0 до 999.', 'Nhập số nguyên từ 0 đến 999.'],
    'Aktuálně': ['Now', 'Зараз', 'Hiện tại'],
    'Po změně': ['Projected', 'Після зміни', 'Dự kiến'],
    'Školní hranice: {pct}': ['School threshold: {pct}', 'Шкільна межа: {pct}', 'Ngưỡng của trường: {pct}'],
    'Škola hranici neuvedla.': ['No school threshold available.', 'Шкільна межа недоступна.', 'Chưa có ngưỡng của trường.'],
    'Pravidlo školy': ['School rule', 'Правило школи', 'Quy định của trường'],
    'Porovnat obě možnosti': ['Compare both', 'Порівняти обидва варіанти', 'So sánh cả hai'],
    'Pod hranicí (<)': ['Stay below (<)', 'Нижче межі (<)', 'Dưới ngưỡng (<)'],
    'Včetně hranice (≤)': ['At or below (≤)', 'До межі включно (≤)', 'Không vượt ngưỡng (≤)'],
    'Další zameškané dny': ['More days missed', 'Ще пропущених днів', 'Số ngày nghỉ thêm'],
    'Další dny s účastí': ['More days attended', 'Ще відвіданих днів', 'Số ngày đi học thêm'],
    'Zameškané dny': ['Days missed', 'Пропущено днів', 'Số ngày đã nghỉ'],
    '{n} den': ['{n} day', '{n} день', '{n} ngày'],
    '{n} dny': ['{n} days', '{n} дні', '{n} ngày'],
    '{n} dnů': ['{n} days', '{n} днів', '{n} ngày'],
    'Dny výuky celkem': ['Teaching days so far', 'Навчальних днів минуло', 'Số ngày đã học'],
    'Škola počítá dny. Potvrďte počty pro tento předmět.': ['Your school counts days. Confirm the day totals for this subject.', 'Школа рахує дні. Підтвердьте кількість днів для цього предмета.', 'Trường tính theo ngày. Xác nhận số ngày của môn này.'],
    'Zkontrolujte počty dnů.': ['Check the day counts.', 'Перевірте кількість днів.', 'Kiểm tra số ngày.'],
    'Zbývající školní dny': ['School days left', 'Залишилось навчальних днів', 'Ngày học còn lại'],
    'Zbývající hodiny předmětu': ['Subject lessons left', 'Залишилось уроків з предмета', 'Tiết môn này còn lại'],
    'Zbývající dny předmětu': ['Subject days left', 'Залишилось днів з предметом', 'Ngày có môn này còn lại'],
    'Do konce období': ['By period end', 'До кінця періоду', 'Đến cuối kỳ'],
    'Zadejte počty z rozvrhu bez prázdnin a zrušené výuky. Zbytek po simulaci se počítá jako účast.': ['Enter scheduled counts excluding holidays and cancellations. The estimate assumes you attend everything after the simulated lessons.', 'Введіть кількість за розкладом без канікул і скасованих занять. Розрахунок передбачає відвідування решти занять після симуляції.', 'Nhập số buổi theo lịch, trừ ngày nghỉ và buổi bị hủy. Ước tính coi như bạn tham dự đủ các buổi còn lại sau mô phỏng.'],
    'Simulace přesahuje zbývající výuku.': ['The scenario exceeds the remaining schedule.', 'Сценарій перевищує залишок занять.', 'Mô phỏng vượt số buổi còn lại.'],
    'Lze vynechat v řadě odteď': ['Can miss in a row from now', 'Можна пропустити поспіль відтепер', 'Có thể nghỉ liên tiếp từ bây giờ'],
    'Celkem lze ještě vynechat': ['Can still miss in total', 'Усього можна ще пропустити', 'Tổng số có thể nghỉ thêm'],
    'Ani při plné účasti': ['Not even with full attendance', 'Навіть повної відвідуваності недостатньо', 'Đi học đủ vẫn vượt mức'],
    'Bez omezení procentem': ['No percentage cap', 'Без обмеження за відсотком', 'Không giới hạn theo tỷ lệ'],
    'Mimo období nebo neplatné údaje. Obnovte absenci.': ['Outside the period or invalid data. Refresh attendance.', 'Поза періодом або дані недійсні. Оновіть відвідуваність.', 'Ngoài kỳ hoặc dữ liệu không hợp lệ. Tải lại điểm danh.'],
    'Dopad na výslednou známku': ['Final grade impact', 'Вплив на підсумкову оцінку', 'Ảnh hưởng tới điểm cuối kỳ'],
    'Neznámý': ['Unknown', 'Невідомий', 'Chưa rõ'],
    'Nutné přezkoumání': ['Review required', 'Потрібен перегляд', 'Cần xem xét'],
    'Zhoršení známky (1 až 5)': ['Grade penalty (1 to 5 scale)', 'Погіршення оцінки (шкала 1–5)', 'Hạ điểm (thang 1 đến 5)'],
    'Známka bez postihu': ['Grade before penalty', 'Оцінка без штрафу', 'Điểm trước khi phạt'],
    'Zhoršení o stupně': ['Penalty in grade steps', 'Кількість ступенів зниження', 'Số bậc hạ điểm'],
    'Zadejte platný stupeň známky.': ['Enter a valid grade step.', 'Введіть дійсний ступінь оцінки.', 'Nhập bậc điểm hợp lệ.'],
    'Jen odhad podle vámi zadaného pravidla při nesplnění hranice. O známce rozhoduje škola.': ['Estimate only. Choose the school’s rule for exceeding the allowed rate. The school decides the grade.', 'Лише оцінка. Виберіть правило школи при порушенні межі. Оцінку визначає школа.', 'Chỉ là ước tính. Chọn quy định của trường khi vượt mức cho phép. Trường quyết định điểm.'],
    'Bez postihu podle zadání': ['No penalty under your rule', 'Без штрафу за вашим правилом', 'Không phạt theo quy định đã nhập'],
    'Vyberte jednu hranici.': ['Choose one threshold rule.', 'Виберіть одне правило межі.', 'Chọn một quy định về ngưỡng.'],
    'Historie omluvenek': ['Absence justification history', 'Історія виправдань пропусків', 'Lịch sử lý do nghỉ học'],
    'Pro historii za více let zapněte Školní záznamy.': ['Enable School records to keep history across years.', 'Увімкніть шкільні записи для історії за кілька років.', 'Bật Hồ sơ trường học để lưu lịch sử nhiều năm.'],
    'Jen dostupné záznamy. Čas označuje uložení, ne okamžik změny.': ['Available records only. Times show when the app saved each version, not when the school changed it.', 'Лише доступні записи. Час показує збереження, а не момент зміни в школі.', 'Chỉ hiển thị hồ sơ có sẵn. Thời gian là lúc lưu, không phải lúc trường sửa.'],
    'Změněno': ['Changed', 'Змінено', 'Đã thay đổi'],
    'Důvod: {reason}': ['Reason: {reason}', 'Причина: {reason}', 'Lý do: {reason}'],
    'Jen v archivu': ['Archive only', 'Лише в архіві', 'Chỉ có trong kho lưu trữ'],
    'Nad hranicí': ['Above threshold', 'Вище межі', 'Vượt ngưỡng'],
    'Na hranici': ['At threshold', 'На межі', 'Đạt ngưỡng'],
    'Pod hranicí': ['Below threshold', 'Нижче межі', 'Dưới ngưỡng'],
    'Chybí údaje o hodinách.': ['Lesson counts are unavailable.', 'Немає даних про кількість уроків.', 'Chưa có dữ liệu số tiết học.'],
    'Vynulovat': ['Reset', 'Скинути', 'Đặt lại'],
    'Skryto v režimu pro snímky obrazovky.': ['Hidden in screenshot mode.', 'Приховано в режимі знімків екрана.', 'Đã ẩn trong chế độ chụp màn hình.']
  };
  var dict = BK.I18N_DICT = BK.I18N_DICT || {};
  Object.keys(labels).forEach(function (key) {
    var a = labels[key];
    if (!dict[key]) dict[key] = { en: a[0], uk: a[1], vi: a[2] };
  });

  var TYPES = [
    { id: 'Absent', f: 'Unsolved', label: 'Absence žáka', l: '?' },
    { id: 'AbsentOk', f: 'Ok', label: 'Omluvená absence', l: 'O' },
    { id: 'AbsentSchool', f: 'School', label: 'Nezapočtená absence', l: 'Š' },
    { id: 'AbsentSoon', f: 'Soon', label: 'Brzký odchod', l: 'B' },
    { id: 'AbsentLate', f: 'Late', label: 'Pozdní příchod', l: 'P' },
    { id: 'AbsentMiss', f: 'Missed', label: 'Neomluvená absence', l: 'N' },
    { id: 'DistanceTeaching', f: 'DistanceTeaching', label: 'Distanční výuka', l: 'D' },
    { id: 'NoAbsent', f: null, label: 'Žádná absence', l: '' }
  ];
  var COUNTED = TYPES.filter(function (x) { return x.f; });
  var SUBJECT_EXTRA = ['AbsentLate', 'AbsentSoon', 'AbsentSchool', 'DistanceTeaching'];
  var SUBJECT_FIELD = { AbsentLate: 'Late', AbsentSoon: 'Soon', AbsentSchool: 'School', DistanceTeaching: 'DistanceTeaching' };
  var MISSING = ['Absent', 'AbsentOk', 'AbsentMiss'];
  var MINUTES = ['AbsentLate', 'AbsentSoon'];
  var TABS = [
    { id: 'subject', label: 'Zameškanost' },
    { id: 'daily', label: 'Po dnech' },
    { id: 'monthly', label: 'Po měsících' }
  ];

  function type(id) {
    for (var i = 0; i < TYPES.length; i++) if (TYPES[i].id === id) return TYPES[i];
    return { id: id, f: null, label: id, l: '' };
  }

  function num(v) { return Number(v) || 0; }

  var plurals = {};
  function plural(n, one, few, many) {
    var rules = plurals[BK.lang] || (plurals[BK.lang] = new Intl.PluralRules(BK.lang));
    var form = rules.select(n);
    return t(form === 'one' ? one : form === 'few' ? few : many, { n: n });
  }

  function pct(part, whole) {
    if (!whole) return '0 %';
    var v = Math.round(part / whole * 1000) / 10;
    return String(v).replace('.', ',') + ' %';
  }

  function swatch(id, cls) {
    return h('span', { class: 'abs-sw abs-t-' + id + (cls ? ' ' + cls : ''), 'aria-hidden': 'true' });
  }

  function pill(id, count) {
    var ty = type(id);
    return h('span', { class: 'abs-pill abs-t-' + id },
      h('span', null, t(ty.label)), h('strong', null, String(count)));
  }

  function legend(withNone) {
    var list = withNone ? TYPES : COUNTED;
    return BK.ui.card([
      h('div', { class: 'abs-legend-head' }, BK.ui.icon('info-circle', 18), h('span', null, t('Legenda'))),
      h('div', { class: 'abs-legend' }, list.map(function (ty) {
        return h('span', { class: 'abs-legend-item' },
          h('span', { class: 'abs-legend-dot abs-t-' + ty.id }, ty.l ? t(ty.l) : ''),
          h('span', null, t(ty.label)));
      }))
    ], { dense: true, cls: 'abs-legend-card' });
  }

  function sumDays(days) {
    var tot = {};
    COUNTED.forEach(function (ty) { tot[ty.id] = 0; });
    days.forEach(function (d) {
      COUNTED.forEach(function (ty) { tot[ty.id] += num(d[ty.f]); });
    });
    return tot;
  }

  function missing(tot) {
    return MISSING.reduce(function (a, id) { return a + num(tot[id]); }, 0);
  }

  function totalsCard(tot) {
    var miss = missing(tot);
    var grid = COUNTED.map(function (ty) {
      var n = num(tot[ty.id]);
      return h('div', { class: 'abs-tot-item' + (n ? '' : ' zero') },
        swatch(ty.id), h('span', { class: 'abs-tot-label' }, t(ty.label)), h('span', { class: 'abs-tot-n' }, String(n)));
    });
    var modern = BK.uiStyle.current() === 'modern';
    var head = h('span', { class: 'abs-tot-head' },
      h('span', { class: 'abs-tot-big' },
        h('span', { class: 'abs-tot-cap' }, t('Celkem')),
        h('span', { class: 'abs-big' }, String(miss))),
      h('span', { class: 'abs-tot-big' },
        h('span', { class: 'abs-tot-cap' }, t(modern ? 'Neomluveno' : 'Neomluvená absence')),
        h('span', { class: 'abs-big' + (tot.AbsentMiss ? ' bad' : '') }, String(num(tot.AbsentMiss)))));
    var counts = h('div', { class: 'abs-tot-grid' }, grid);
    if (modern) return h('details', { class: 'abs-totals' },
      h('summary', null, head, BK.ui.icon('chevron-down', 18)), counts);
    return BK.ui.card([head, counts], { cls: 'abs-totals' });
  }

  function whenUser(el, fn) {
    if (BK.user.data) return fn();
    el.appendChild(BK.ui.skeleton('list'));
    var on = function () {
      BK.events.off('user', on);
      BK.router.refresh();
    };
    BK.events.on('user', on);
    return function () { BK.events.off('user', on); };
  }

  function emptyState() {
    return h('div', { class: 'state' }, h('p', null, t('Přehled absence je prázdný.')));
  }

  function threshold(data, subject) {
    var v = subject.PercentageThreshold == null ? data.PercentageThreshold : subject.PercentageThreshold;
    if (typeof v !== 'number' && typeof v !== 'string') return 0;
    var decimal = String(v).trim().replace(',', '.');
    if (!/^\d*\.?\d+$/.test(decimal)) return 0;
    var n = Number(decimal);
    if (!(n > 0) || n > 100) return 0;
    return n > 1 ? n / 100 : n;
  }

  function canPlan() {
    return BK.profile && BK.profile.id && BK.mod('absenceCalculator') && !BK.mod('privacy') &&
      !BK.setting('mod.safeMode', false) && (!BK.user.role || ['student', 'parent', 'controller'].includes(BK.user.role())) &&
      BK.user.hasRight('Absence', 'ShowAbsence');
  }

  function dayKey(value) {
    var day = typeof value === 'string' && /^\d{4}-\d\d-\d\d(?:T|$)/.test(value) && Number.isFinite(Date.parse(value)) && U.parseDay(value.slice(0, 10));
    return day && U.isoDate(day) === value.slice(0, 10) ? value.slice(0, 10) : '';
  }

  function planPeriod(data, book, ts) {
    var common = BK.user.settingModule('Common') || {};
    var term = common.ActualSemester || {}, year = common.ActualSchoolYear || {};
    var id = term.SemesterId || term.Id || BK.profile.semesterId;
    if ((data.SemesterId && id && String(data.SemesterId) !== String(id)) ||
        (data.SchoolYear && year.Id && String(data.SchoolYear).slice(0, 4) !== String(year.Id).slice(0, 4))) return null;
    var periods = book.AbsenceCalculationPeriod;
    var period = Array.isArray(periods) && periods.length ? periods.find(function (p) {
      if (!p) return false;
      if (data.SemesterId || id) return String(p.SemesterId) === String(data.SemesterId || id);
      var today = U.isoDate(U.today());
      return dayKey(p.From) <= today && dayKey(p.To) >= today;
    }) : term;
    if (!period) return null;
    var from = period.From || year.EffectiveStartDate, to = period.To || year.EffectiveEndDate;
    if (!from && !to) return {};
    var start = dayKey(from), end = dayKey(to), now = U.isoDate(U.today());
    if (!start || !end || now < start || now > end || (ts && U.isoDate(new Date(ts)) < start)) return null;
    return { end: end, days: (Date.parse(end) - Date.parse(now)) / 86400000 + 1 };
  }

  function count(v) {
    return (typeof v === 'number' || typeof v === 'string') && /^\d+$/.test(v) && Number.isSafeInteger(+v) ? +v : null;
  }

  // compare the actual ratio, not the rounded percentage on screen
  function allowance(b, n, limit, strict, remaining) {
    function allowed(x) {
      var total = n + (remaining == null ? x : remaining);
      if (!total) return true;
      return strict ? (b + x) / total < limit : (b + x) / total <= limit;
    }
    if (!allowed(0)) return -1;
    if (remaining == null && limit === 1) return strict && b === n ? 0 : Infinity;
    var lo = 0, hi = remaining == null ? Math.min(Number.MAX_SAFE_INTEGER - n, Math.ceil(n / (1 - limit))) : remaining;
    while (lo < hi) {
      var mid = lo + Math.ceil((hi - lo) / 2);
      if (allowed(mid)) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  }

  function calculator(data, ts, compact) {
    if (BK.user.data.EnabledModules && !BK.user.hasRight('Absence', 'ShowAbsencePercentage')) return null;
    var rows = Array.isArray(data.AbsencesPerSubject) && data.AbsencesPerSubject.filter(function (r) {
      return r && typeof r.SubjectName === 'string' && r.SubjectName.trim();
    });
    if (!rows || !rows.length) return null;
    var book = BK.user.settingModule('ClassBook') || {};
    var period = planPeriod(data, book, ts);
    var unit = String(book.AbsenceCalculationType || 'Lessons').toLowerCase();
    var daily = /^(days?|daily)$/.test(unit);
    if (!period || (!daily && !/^lessons?$/.test(unit))) return h('p', null, t('Mimo období nebo neplatné údaje. Obnovte absenci.'));
    var profile = BK.profile.id, session = BK.session;
    var policy = BK.ui.select({ label: 'Pravidlo školy', value: 'both', options: [
      { value: 'both', label: 'Porovnat obě možnosti' }, { value: 'strict', label: 'Pod hranicí (<)' },
      { value: 'inclusive', label: 'Včetně hranice (≤)' }
    ], onChange: update });
    var rule = BK.ui.select({ label: 'Dopad na výslednou známku', value: '', options: [
      { value: '', label: 'Neznámý' }, { value: 'review', label: 'Nutné přezkoumání' },
      { value: 'penalty', label: 'Zhoršení známky (1 až 5)' }
    ], onChange: update });
    var subjectIndex = 0;
    var pick = BK.ui.select({ label: 'Předmět', title: 'Vyberte předmět', value: subjectIndex,
      options: rows.map(function (row, i) { return { value: i, label: row.SubjectName, literal: true }; }), onChange: function (i) {
        if (i === subjectIndex) return;
        subjectIndex = i;
        reset(true);
      } });
    function field(label, value) {
      return BK.ui.field({ label: label, inputmode: 'numeric', value: value || '', onInput: update });
    }
    var dayMissed = daily && field('Zameškané dny'), dayTotal = daily && field('Dny výuky celkem');
    var missed = field(daily ? 'Další zameškané dny' : 'Další zameškané hodiny', '0');
    var attended = field(daily ? 'Další dny s účastí' : 'Další hodiny s účastí', '0');
    var school = field('Zbývající školní dny'), left = field(daily ? 'Zbývající dny předmětu' : 'Zbývající hodiny předmětu');
    var grade = field('Známka bez postihu'), penalty = field('Zhoršení o stupně');
    var grades = h('div', { class: 'abs-calc', hidden: true }, grade.el, penalty.el);
    var output = h('div', { class: 'abs-projection', role: 'status', 'aria-atomic': 'true' });
    var plan = h('div', { class: 'abs-projection', role: 'status' });
    var impact = h('div', { class: 'abs-projection', role: 'status' });
    function extra(input) {
      var v = input.value().trim();
      var ok = /^\d{1,3}$/.test(v);
      input.setError(ok ? '' : t('Zadejte celé číslo od 0 do 999.'));
      return ok ? Number(v) : null;
    }
    function line(label, value) {
      return h('div', { class: 'abs-calc-line' }, h('span', null, t(label)), h('strong', null, String(value)));
    }
    function result(label, b, n) {
      return line(label, b + ' / ' + n + (n ? ' · ' + pct(b, n) : ''));
    }
    function update() {
      output.textContent = plan.textContent = impact.textContent = '';
      if (!canPlan() || BK.profile.id !== profile || BK.session !== session) return;
      var row = rows[pick.value()];
      var add = extra(missed), present = extra(attended);
      var b = daily ? extra(dayMissed) : count(row.Base), n = daily ? extra(dayTotal) : count(row.LessonsCount);
      var limit = threshold(data, row);
      grades.hidden = rule.value() !== 'penalty' || !limit;
      if (add === null || present === null) return;
      if (b === null || n === null || n < b || !Number.isSafeInteger(n + add + present)) {
        output.textContent = t(daily ? 'Zkontrolujte počty dnů.' : 'Chybí údaje o hodinách.');
        return;
      }
      var absent = b + add, total = n + add + present;
      output.append(result('Aktuálně', b, n), result('Po změně', absent, total));
      var note = limit ? t('Školní hranice: {pct}', { pct: pct(limit, 1) }) : t('Škola hranici neuvedla.');
      if (limit && total) {
        var ratio = absent / total;
        note += ' · ' + t(ratio > limit ? 'Nad hranicí' : ratio === limit ? 'Na hranici' : 'Pod hranicí');
      }
      output.appendChild(h('span', { class: limit && total && absent / total > limit ? 'abs-over' : '' }, note));
      if (!limit) { impact.textContent = plan.textContent = t('Škola hranici neuvedla.'); return; }
      var remaining = null;
      if (school.value().trim() || left.value().trim()) {
        var daysLeft = extra(school);
        remaining = extra(left);
        if (daysLeft === null || remaining === null) remaining = null;
        else if (!Number.isSafeInteger(n + remaining) || (period.days != null && daysLeft > period.days) || ((!daysLeft || daily) && remaining > daysLeft)) {
          plan.textContent = t('Zkontrolujte počty dnů.');
          remaining = null;
        }
      } else {
        school.setError('');
        left.setError('');
      }
      function windowFor(strict) {
        var now = allowance(b, n, limit, strict);
        if (remaining != null) now = Math.min(now, remaining);
        var sign = strict ? ' < ' : ' ≤ ';
        output.appendChild(line(t('Lze vynechat v řadě odteď') + sign + pct(limit, 1), now === Infinity ? t('Bez omezení procentem') : Math.max(0, now)));
        if (remaining != null) {
          var max = allowance(b, n, limit, strict, remaining);
          plan.appendChild(line(t('Celkem lze ještě vynechat') + sign + pct(limit, 1), max < 0 ? t('Ani při plné účasti') : max));
        }
      }
      if (policy.value() !== 'inclusive') windowFor(true);
      if (policy.value() !== 'strict') windowFor(false);
      if (remaining != null) {
        if (add + present > remaining) {
          plan.appendChild(h('span', { class: 'abs-over' }, t('Simulace přesahuje zbývající výuku.')));
          return;
        }
        plan.appendChild(result('Do konce období', absent, n + remaining));
      }
      if (!rule.value()) return;
      if (policy.value() === 'both') { impact.textContent = t('Vyberte jednu hranici.'); return; }
      if (!grades.hidden) {
        var before = count(grade.value().trim()), steps = count(penalty.value().trim());
        grade.setError(before >= 1 && before <= 5 ? '' : t('Zadejte platný stupeň známky.'));
        penalty.setError(steps >= 1 && steps <= 4 ? '' : t('Zadejte platný stupeň známky.'));
        if (!(before >= 1 && before <= 5 && steps >= 1 && steps <= 4)) return;
      }
      function effect(label, missedCount, all) {
        if (!all) return;
        var hit = policy.value() === 'strict' ? missedCount / all >= limit : missedCount / all > limit;
        impact.appendChild(line(label, !hit ? t('Bez postihu podle zadání') :
          grades.hidden ? t('Nutné přezkoumání') : before + ' → ' + Math.min(5, before + steps)));
      }
      effect('Aktuálně', b, n);
      effect('Po změně', absent, total);
      if (remaining != null) effect('Do konce období', absent, n + remaining);
    }
    function reset(changedSubject) {
      var row = rows[pick.value()];
      if (!changedSubject || daily) { missed.value('0'); attended.value('0'); }
      if (daily) {
        dayMissed.value(count(row.DaysCount) != null && count(row.Base) != null ? String(row.Base) : '');
        dayTotal.value(count(row.DaysCount) != null ? String(row.DaysCount) : '');
      }
      [school, left, grade, penalty].forEach(function (f) { f.value(''); f.setError(''); });
      policy.value('both');
      rule.value('');
      update();
    }
    reset(false);
    var tools = [
      compact ? null : h('strong', null, t('Kalkulačka absence')), pick.el,
      daily ? h('div', { class: 'abs-calc' }, t('Škola počítá dny. Potvrďte počty pro tento předmět.'), dayMissed.el, dayTotal.el) : null,
      missed.el, attended.el, policy.el, output,
      h('details', null, h('summary', null, t('Do konce období') + (period.end ? ' · ' + U.fmtDate(period.end) : '')),
        h('div', { class: 'abs-calc' }, t('Zadejte počty z rozvrhu bez prázdnin a zrušené výuky. Zbytek po simulaci se počítá jako účast.'), school.el, left.el, plan)),
      h('details', null, h('summary', null, t('Dopad na výslednou známku')),
        h('div', { class: 'abs-calc' }, t('Jen odhad podle vámi zadaného pravidla při nesplnění hranice. O známce rozhoduje škola.'), rule.el, grades, impact)),
      BK.ui.button({ label: 'Vynulovat', kind: 'secondary', onClick: function () { reset(false); } })
    ];
    return compact ? h('details', null,
      h('summary', null, t('Kalkulačka absence'), BK.ui.icon('chevron-down', 18)),
      h('div', { class: 'abs-calc' }, tools)) : BK.ui.card(tools, { cls: 'abs-calc' });
  }

  function historyList(data, ts) {
    var snapshots = BK.mod('schoolRecords') && BK.schoolRecords ? BK.schoolRecords.attendance() : [];
    var records = new Map();
    function collect(report, stamp, current) {
      if (!report || !Array.isArray(report.Absences)) return;
      var entries = new Map();
      report.Absences.forEach(function (item) {
        var date = item && dayKey(item.Date);
        if (!date) return;
        var key = JSON.stringify([date, item.Id, item.HourId, item.SubjectId]);
        var parts = [];
        COUNTED.forEach(function (ty) {
          var n = count(item[ty.f]);
          if (n) parts.push(t(ty.label) + ': ' + n);
        });
        var kind = item.AbsenceType || item.Type;
        if (!parts.length && typeof kind === 'string') parts.push(t(type(kind).label));
        if (!parts.length && !MISSING.every(function (id) { return count(item[type(id).f]) === 0; })) return;
        if (!parts.length) parts.push(t('Žádná absence'));
        var reason = item.Reason || item.AbsenceReason || item.Justification;
        if (typeof reason === 'string' && reason.trim()) parts.push(t('Důvod: {reason}', { reason: reason.trim() }));
        if (!entries.has(key)) entries.set(key, { date: date, rows: [] });
        entries.get(key).rows.push(parts.join(' · '));
      });
      entries.forEach(function (entry, key) {
        var rec = records.get(key);
        if (!rec) {
          rec = { date: entry.date, versions: [] };
          records.set(key, rec);
        }
        var text = entry.rows.sort().join('\n'), prev = rec.versions[rec.versions.length - 1];
        if (!prev || prev.text !== text) rec.versions.push({ text: text, ts: stamp });
        rec.current = current;
      });
    }
    snapshots.forEach(function (s) {
      if (s && Number.isFinite(s.ts) && s.ts > 0 && s.ts <= (ts || Date.now())) collect(s.data, s.ts, false);
    });
    collect(data, ts, true);
    var list = Array.from(records.values()).sort(function (a, b) { return b.date.localeCompare(a.date); });
    return h('div', { class: 'abs-calc' },
        !BK.mod('schoolRecords') ? t('Pro historii za více let zapněte Školní záznamy.') : t('Jen dostupné záznamy. Čas označuje uložení, ne okamžik změny.'),
        list.length ? list.map(function (rec) {
          var changed = rec.versions.length > 1;
          return h('div', { class: 'abs-history-day' },
            h('strong', null, U.fmtDate(rec.date, true), changed ? ' · ' + t('Změněno') : '', rec.current ? '' : ' · ' + t('Jen v archivu')),
            rec.versions.map(function (v, i) {
              var latest = rec.current && i === rec.versions.length - 1;
              return h('div', null, latest ? t('Aktuálně') + ': ' : U.fmtDateTime(v.ts) + ': ', v.text);
            }));
        }) : emptyState());
  }

  function showPlan(el, data, ts, compact) {
    if (!canPlan()) return;
    var calc = calculator(data, ts, compact);
    if (!compact && calc) el.appendChild(calc);
    var profile = BK.profile.id, session = BK.session, slot = h('div');
    var details = h('details', { ontoggle: function () {
      slot.textContent = '';
      if (details.open && canPlan() && profile === BK.profile.id && session === BK.session) slot.appendChild(historyList(data, ts));
    } }, h('summary', null, t('Historie omluvenek'), compact ? BK.ui.icon('chevron-down', 18) : null), slot);
    el.appendChild(BK.ui.card(compact ? [calc, details] : [details], { cls: compact ? 'abs-calc abs-tools' : 'abs-calc' }));
  }

  if (BK.mods) BK.mods.add('absenceCalculator', 'grades', 'AbsenceCalculator', [
    'Porovnejte absenci se školní hranicí, odhadněte vliv na známku podle vlastního zadání a projděte historii omluvenek.',
    'Check your absence limit, estimate the grade impact using a rule you enter and review changes to absence reasons.',
    'Перевірте межу пропусків, оцініть вплив на оцінку за введеним правилом і перегляньте історію причин.',
    'Kiểm tra ngưỡng nghỉ học, ước tính ảnh hưởng tới điểm theo quy định bạn nhập và xem lịch sử lý do nghỉ.'
  ], function (el) {
    return whenUser(el, function () {
      if (!canPlan()) {
        el.appendChild(BK.ui.empty('lock', t(BK.mod('privacy') ? 'Skryto v režimu pro snímky obrazovky.' : 'Nemáte oprávnění k provedení této akce')));
        return;
      }
      var box = h('div', { class: 'abs-col' }), profile = BK.profile.id, session = BK.session;
      el.appendChild(box);
      el.appendChild(BK.ui.button({ label: 'Absence', kind: 'secondary', block: true, onClick: function () { BK.go('#/absence?tab=subject'); } }));
      BK.load(BK.Q.absence, function (data, meta) {
        box.textContent = '';
        if (BK.profile && profile === BK.profile.id && session === BK.session) showPlan(box, data || {}, meta && meta.ts);
      }, { el: box, skeleton: 'list' });
    });
  });

  function subjectTab(data) {
    var rows = Array.isArray(data.AbsencesPerSubject) ? data.AbsencesPerSubject.filter(Boolean) : [];
    if (!rows.length) return emptyState();
    var base = 0, lessons = 0;
    var simulate = canPlan();
    var modern = BK.uiStyle.current() === 'modern';
    var common = threshold(data, {});
    function markerLabel(value) {
      return h('span', { class: 'abs-marker-label' }, t('Školní hranice: {pct}', { pct: pct(value, 1) }));
    }
    var list = rows.map(function (s) {
      var thr = simulate ? threshold(data, s) : common;
      var b = num(s.Base);
      var n = num(s.LessonsCount);
      base += b;
      lessons += n;
      var ratio = n ? b / n : 0;
      var over = thr > 0 && ratio > thr;
      var extras = SUBJECT_EXTRA.filter(function (id) { return num(s[SUBJECT_FIELD[id]]) > 0; })
        .map(function (id) { return pill(id, num(s[SUBJECT_FIELD[id]])); });
      var fill = Math.min(100, ratio * 100);
      return h('div', { class: 'abs-srow' + (over ? ' over' : '') },
        h('div', { class: 'abs-sname' },
          h('span', { class: 'abs-sname-t' }, s.SubjectName || ''),
          modern && over ? h('span', { class: 'abs-over' }, t('Nad hranicí')) : null,
          extras.length ? h('span', { class: 'abs-pills' }, extras) : null,
          thr !== common ? (thr ? markerLabel(thr) : h('span', { class: 'abs-no-limit' }, t('Škola hranici neuvedla.'))) : null,
          h('span', { class: 'abs-bar', 'aria-hidden': 'true' },
            h('span', { class: 'abs-bar-fill', style: { width: fill + '%' } }),
            thr > 0 ? h('span', { class: 'abs-bar-thr', style: { left: thr * 100 + '%' } }) : null)),
        h('div', { class: 'abs-scount' }, h('span', { class: 'b' }, String(b)), h('span', { class: 'sep' }, '/'), h('span', null, String(n))),
        h('div', { class: 'abs-spct' }, pct(b, n)));
    });
    if (modern) return h('div', { class: 'abs-col' },
      h('div', { class: 'abs-overview' },
        h('div', { class: 'abs-overview-total' },
          h('span', { class: 'abs-tot-cap' }, t('Celkem')),
          h('strong', { class: 'abs-big' }, pct(base, lessons))),
        h('div', { class: 'abs-overview-count' }, base + ' / ' + lessons)),
      h('div', { class: 'abs-subjects' },
        h('div', { class: 'abs-scale' }, common ? markerLabel(common) : null, h('span', null, '0–100 %')),
        BK.ui.card(list, { flush: true, cls: 'abs-slist' })));
    var head = h('div', { class: 'abs-shead' },
      h('span', null, t('Předměty')),
      h('div', { class: 'abs-scale' }, h('span', null, '0–100 %'), common ? markerLabel(common) : null));
    var foot = h('div', { class: 'abs-srow abs-sfoot' },
      h('div', { class: 'abs-sname' }, h('span', { class: 'abs-sname-t' }, t('Celkem'))),
      h('div', { class: 'abs-scount' }, h('span', { class: 'b' }, String(base)), h('span', { class: 'sep' }, '/'), h('span', null, String(lessons))),
      h('div', { class: 'abs-spct' }, pct(base, lessons)));
    return BK.ui.card([head, h('div', { class: 'abs-slist' }, list), foot], { flush: true, cls: 'abs-subjects' });
  }

  function days(data) {
    return (data.Absences || []).filter(function (d) { return d && dayKey(d.Date); }).sort(function (a, b) {
      return b.Date.localeCompare(a.Date);
    });
  }

  function typeCells(tot) {
    var cells = [];
    COUNTED.forEach(function (ty) {
      var n = num(tot[ty.id]);
      if (n) cells.push(h('span', { class: 'abs-dn abs-t-' + ty.id },
        swatch(ty.id), h('span', null, t(ty.label)), h('strong', null, String(n))));
    });
    return h('span', { class: 'abs-counts' }, cells.length ? cells : t('Žádná absence'));
  }

  function typeHead(first, onLegend) {
    return h('button', { type: 'button', class: 'abs-dhead', onclick: onLegend },
      h('span', { class: 'abs-dh-first' }, t(first)),
      h('span', { class: 'abs-dh-t' }, BK.ui.icon('info-circle', 18), t('Legenda')));
  }

  function dayRow(d) {
    return h('div', { class: 'abs-drow' },
      h('span', { class: 'abs-dlabel' },
        h('span', { class: 'abs-dwd' }, U.fmtWeekday(d.Date)),
        h('span', { class: 'abs-ddate' }, U.fmtDate(d.Date, false))),
      typeCells(sumDays([d])));
  }

  function attendanceList(list, first, onLegend, rows) {
    var modern = BK.uiStyle.current() === 'modern';
    return h('div', { class: 'abs-col' },
      totalsCard(sumDays(list)),
      BK.ui.card([modern ? null : typeHead(first, onLegend), rows], { flush: true, cls: 'abs-days' }));
  }

  function dailyTab(data, onLegend) {
    var list = days(data);
    if (!list.length) return emptyState();
    return attendanceList(list, 'Den', onLegend, h('div', { class: 'abs-dlist' }, list.map(dayRow)));
  }

  function monthlyTab(data, onLegend, openMonths) {
    var list = days(data);
    if (!list.length) return emptyState();
    var groups = [];
    var byKey = {};
    list.forEach(function (d) {
      var x = U.parseDay(d.Date);
      var key = x.getFullYear() + '-' + U.pad(x.getMonth() + 1);
      if (!byKey[key]) {
        byKey[key] = { key: key, date: x, days: [] };
        groups.push(byKey[key]);
      }
      byKey[key].days.push(d);
    });
    var rows = groups.map(function (g) {
      var tot = sumDays(g.days);
      var open = !!openMonths[g.key];
      var inner = h('div', { class: 'abs-mdays', hidden: !open }, g.days.map(dayRow));
      var btn = h('button', { type: 'button', class: 'abs-mrow', 'aria-expanded': open ? 'true' : 'false', onclick: function () {
        openMonths[g.key] = !openMonths[g.key];
        inner.hidden = !openMonths[g.key];
        if (!inner.hidden) inner.classList.add('bk-reveal');
        btn.setAttribute('aria-expanded', openMonths[g.key] ? 'true' : 'false');
        btn.classList.toggle('open', openMonths[g.key]);
        if (!inner.hidden) btn.scrollIntoView({ block: 'nearest' });
      } },
        h('span', { class: 'abs-mlabel' },
          h('span', { class: 'abs-mname' }, U.fmtMonth(g.date)),
          h('span', { class: 'abs-myear' }, String(g.date.getFullYear()) + ' | ' + plural(g.days.length, '{n} den', '{n} dny', '{n} dnů'))),
        typeCells(tot),
        BK.ui.icon('chevron-down', 20, 'abs-mchev'));
      if (open) btn.classList.add('open');
      return h('div', { class: 'abs-month' }, btn, inner);
    });
    return attendanceList(list, 'Měsíc', onLegend, h('div', { class: 'abs-mlist' }, rows));
  }

  function initialTab(query) {
    var ids = TABS.map(function (x) { return x.id; });
    if (query && ids.indexOf(query.tab) >= 0) return query.tab;
    var s = BK.setting('absence.tab', null);
    if (ids.indexOf(s) >= 0) return s;
    var p = BK.setting('personalisation', null);
    if (p && ids.indexOf(p.absence) >= 0) return p.absence;
    return 'subject';
  }

  function overview(el, params, query) {
    return whenUser(el, function () { overviewFor(el, query); });
  }

  function overviewFor(el, query) {
    if (!BK.user.hasRight('Absence', 'ShowAbsence')) {
      var apologies = BK.user.isTeacher() && BK.user.hasModule('Komens') && BK.user.hasRight('Komens', 'ShowApologyMessages');
      el.appendChild(BK.ui.empty('lock', t('Nemáte oprávnění k provedení této akce'),
        apologies ? BK.ui.button({ label: 'Omluvenky', kind: 'secondary', onClick: function () { BK.go('#/komens/omluvenky'); } }) : null));
      return;
    }
    var entry = BK.router.current ? BK.router.current().state : {};
    var tab = entry.tab || initialTab(query);
    entry.tab = tab;
    var openMonths = entry.openMonths || (entry.openMonths = {});
    var modern = BK.uiStyle.current() === 'modern';
    var showLegend = !!BK.setting('absence.legend', false);
    var last = null, ts, session = BK.session, profile = BK.profile && BK.profile.id;
    var body = h('div', { class: 'abs-body' });
    var legendSlot = h('div', { class: 'abs-legend-slot' });

    function drawLegend() {
      legendSlot.textContent = '';
      if (showLegend) legendSlot.appendChild(legend(false));
    }

    function toggleLegend() {
      showLegend = !showLegend;
      BK.setSetting('absence.legend', showLegend);
      actions();
      drawLegend();
      if (showLegend && legendSlot.isConnected) {
        legendSlot.firstChild.classList.add('bk-reveal');
        legendSlot.scrollIntoView({ block: 'nearest' });
      }
    }

    function actions() {
      BK.ui.setActions([{ icon: 'info-circle', label: 'Legenda', active: showLegend, onClick: toggleLegend }]);
    }

    function draw() {
      body.textContent = '';
      if (!last || session !== BK.session || profile !== (BK.profile && BK.profile.id) || !BK.user.hasRight('Absence', 'ShowAbsence')) return;
      if (tab === 'subject') {
        if (!modern) showPlan(body, last, ts);
        body.appendChild(subjectTab(last));
        if (modern) showPlan(body, last, ts, true);
      } else if (tab === 'daily') body.appendChild(dailyTab(last, toggleLegend));
      else body.appendChild(monthlyTab(last, toggleLegend, openMonths));
    }

    var tb = BK.ui.tabs({
      items: modern ? [{ id: 'subject', label: 'Předmět' }, { id: 'daily', label: 'Den' }, { id: 'monthly', label: 'Měsíc' }] : TABS,
      value: tab,
      swipe: el,
      onChange: function (id) {
        entry.tab = tab = id;
        BK.setSetting('absence.tab', id);
        draw();
        window.scrollTo(0, 0);
      }
    });
    BK.ui.setTabs(tb.el);
    actions();
    drawLegend();

    var content = h('div', { class: 'abs-content' });
    el.appendChild(content);
    BK.load(BK.Q.absence, function (data, meta) {
      ts = meta && meta.ts;
      last = data && typeof data === 'object' ? data : {};
      content.textContent = '';
      content.append(legendSlot, body);
      draw();
    }, { el: content, skeleton: 'list' });
  }

  BK.route('#/absence', {
    title: 'Absence',
    nav: 'absence',
    cls: 'absence',
    render: overview
  });

  // teacher excuse from apology

  var bulkMode = false;

  function ymd(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

  function dartDate(d) {
    var x = U.parseDay(d);
    return U.isoDate(x) + 'T00:00:00.000';
  }

  function sundayOf(d) { return U.addDays(U.mondayOf(d), 6); }

  function rangeFor(mode, msg) {
    var now = U.today();
    if (mode === 'lastWeek') {
      var m = U.addDays(U.mondayOf(now), -7);
      return { from: m, to: U.addDays(m, 6) };
    }
    if (mode === 'currentMonth') return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: new Date(now.getFullYear(), now.getMonth() + 1, 0) };
    if (mode === 'lastMonth') return { from: new Date(now.getFullYear(), now.getMonth() - 1, 1), to: new Date(now.getFullYear(), now.getMonth(), 0) };
    if (mode === 'fromMessage' && msg) {
      return { from: U.mondayOf(msg.DateFrom ? U.parseDay(msg.DateFrom) : now), to: sundayOf(msg.DateTo ? U.parseDay(msg.DateTo) : now) };
    }
    return { from: U.mondayOf(now), to: sundayOf(now) };
  }

  function excuseHash(student, apology, q) {
    var parts = [];
    var base = apology ? '#/absence/omluvenka/' + U.enc(apology) : '#/absence/omluvit/' + U.enc(student);
    if (apology) q.student = student;
    Object.keys(q).forEach(function (k) {
      if (q[k] !== undefined && q[k] !== null && q[k] !== '') parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(q[k]));
    });
    return base + (parts.length ? '?' + parts.join('&') : '');
  }

  function msgOf(data) {
    if (!data || typeof data !== 'object') return null;
    return data.Message || data;
  }

  function excuse(el, params, query) {
    return whenUser(el, function () { excuseFor(el, params, query); });
  }

  function excuseFor(el, params, query) {
    var apologyId = params.apology || query.apology || '';
    var student = params.student || query.student || '';
    if (!BK.user.isTeacher() || !student) {
      el.appendChild(BK.ui.empty('lock', t('Nemáte oprávnění k provedení této akce')));
      return;
    }
    var st = { tt: null, hours: {}, msg: null, can: null, canErr: null, sel: {}, mode: query.mode || (apologyId ? 'fromMessage' : 'currentWeek') };
    var range = null;
    if (query.from && query.to && U.parseDay(query.from) && U.parseDay(query.to)) {
      range = { from: U.parseDay(query.from), to: U.parseDay(query.to) };
      if (!query.mode) st.mode = 'custom';
    }
    var flexi = /flex/i.test(String((BK.user.settingModule('Timetable') || {}).DisplayType || ''));

    var msgSlot = h('div', { class: 'abs-col' });
    var rangeSlot = h('div', { class: 'abs-col' });
    var bannerSlot = h('div', { class: 'abs-col abs-banner-slot' });
    var gridSlot = h('div', { class: 'abs-col' });
    var barSlot = h('div', { class: 'abs-xbar-slot' });
    el.append(msgSlot, rangeSlot, bannerSlot, gridSlot, legend(true), barSlot);
    var loader = null;
    var canLoader = null;
    var gridScroll;
    var cellButtons = new Map();

    function allowed() { return st.can === true; }

    function drawBanner() {
      bannerSlot.textContent = '';
      if (st.can === false) {
        bannerSlot.appendChild(h('div', { class: 'abs-banner' }, BK.ui.icon('lock', 18), h('span', null, t('Absenci tohoto žáka nemůžete omlouvat.'))));
      } else if (st.can === null && st.canErr) {
        bannerSlot.appendChild(h('div', { class: 'abs-banner warn' }, BK.ui.icon('alert-triangle', 18),
          h('span', { class: 'abs-banner-t' }, t('Načítání se nezdařilo'),
            h('span', { class: 'abs-banner-e' }, BK.ui.errorText(st.canErr))),
          BK.ui.button({ label: 'Opakovat', kind: 'tertiary', size: 's', onClick: function () { if (canLoader) canLoader.reload(true); } })));
      }
    }

    function drawCan() {
      drawBanner();
      drawRange();
      drawGrid();
    }

    function go(mode, r) {
      var q = { mode: mode };
      if (mode === 'custom' && r) {
        q.from = U.isoDate(r.from);
        q.to = U.isoDate(r.to);
      }
      BK.go(excuseHash(student, apologyId, q), true);
    }

    function drawMsg() {
      msgSlot.textContent = '';
      var m = st.msg;
      if (!m) return;
      var from = m.DateFrom ? U.fmtDate(m.DateFrom) : '';
      var to = m.DateTo ? U.fmtDate(m.DateTo) : '';
      var text = BK.ui.html(m.Text || '');
      text.classList.add('abs-msg-text', 'clamp');
      var more = h('button', { type: 'button', class: 'abs-more', 'aria-expanded': 'false', onclick: function () {
        var c = text.classList.toggle('clamp');
        more.setAttribute('aria-expanded', String(!c));
        more.textContent = t(c ? 'Zobrazit více' : 'Zobrazit méně');
      } }, t('Zobrazit více'));
      msgSlot.appendChild(BK.ui.card([
        h('div', { class: 'abs-msg-head' },
          BK.ui.avatar(m.RelevantName || (m.Sender && m.Sender.Name) || '', 40),
          h('div', { class: 'abs-msg-who' },
            h('span', { class: 'abs-msg-name' }, m.RelevantName || (m.Sender && m.Sender.Name) || ''),
            h('span', { class: 'abs-msg-date' }, m.SentDate ? U.fmtDateTime(m.SentDate) : '')),
          BK.ui.tag('Omluvenka', '--accent')),
        from || to ? h('div', { class: 'abs-msg-range' },
          BK.ui.icon('calendar', 18),
          h('span', null, t('Od') + ' ' + from),
          h('span', null, t('Do') + ' ' + (to || from))) : null,
        text,
        more
      ], { cls: 'abs-msg' }));
      requestAnimationFrame(function () {
        if (text.scrollHeight <= text.clientHeight + 1) more.hidden = true;
      });
    }

    function drawRange() {
      rangeSlot.textContent = '';
      if (!range) return;
      var opts = [
        { value: 'currentWeek', label: 'Tento týden' },
        { value: 'lastWeek', label: 'Minulý týden' },
        { value: 'currentMonth', label: 'Tento měsíc' },
        { value: 'lastMonth', label: 'Minulý měsíc' }
      ];
      if (apologyId) opts.unshift({ value: 'fromMessage', label: 'Zadané období' });
      if (st.mode === 'custom') opts.push({ value: 'custom', label: 'Vlastní období' });
      var sel = BK.ui.select({ label: 'Období', options: opts, value: st.mode, onChange: function (v) { go(v); } });
      var fromF = BK.ui.dateField({ label: 'Od', value: U.isoDate(range.from), onChange: function (v) {
        var f = U.parseDay(v);
        if (!f) return;
        go('custom', { from: f, to: range.to < f ? f : range.to });
      } });
      var toF = BK.ui.dateField({ label: 'Do', value: U.isoDate(range.to), onChange: function (v) {
        var d = U.parseDay(v);
        if (!d) return;
        go('custom', { from: range.from > d ? d : range.from, to: d });
      } });
      var tg = BK.ui.toggle({ label: 'Hromadný zápis absence', checked: bulkMode, onChange: function (on) {
        bulkMode = on;
        st.sel = {};
        drawGrid();
      } });
      rangeSlot.appendChild(BK.ui.card([
        sel.el,
        h('div', { class: 'abs-dates' }, fromF.el, toF.el),
        allowed() ? tg.el : null
      ], { cls: 'abs-range' }));
    }

    function hourCaption(a) {
      var hr = st.hours[String(a.HourId)];
      if (hr) return hr.Caption;
      return a.HourIndex !== undefined && a.HourIndex !== null ? String(a.HourIndex) : String(a.HourId);
    }

    function hourText(a) {
      var hr = st.hours[String(a.HourId)];
      var cap = t('{n}. hod', { n: hourCaption(a) });
      var b = hr ? hr.BeginTime : U.minutesTime(num(a.Start));
      var e = hr ? hr.EndTime : U.minutesTime(num(a.Start) + num(a.Duration));
      return cap + ' (' + U.fmtTime(b) + '-' + U.fmtTime(e) + ')';
    }

    function cells() {
      var out = [];
      ((st.tt && st.tt.Days) || []).forEach(function (d) {
        (d.Absences || []).forEach(function (a) { out.push({ day: d, a: a, key: U.dateOnly(d.Date) + '|' + a.HourId }); });
      });
      return out;
    }

    function options() { return (st.tt && st.tt.AbsentTypeOptions) || []; }

    function option(id) {
      var o = options();
      for (var i = 0; i < o.length; i++) if (o[i].AbsentType === id) return o[i];
      return null;
    }

    function selected() {
      return cells().filter(function (c) { return st.sel[c.key]; });
    }

    function drawGrid() {
      barSlot.textContent = '';
      el.classList.toggle('abs-has-bar', false);
      if (!st.tt) return;
      var left = gridScroll ? gridScroll.scrollLeft : 0;
      cellButtons.clear();
      gridSlot.textContent = '';
      var all = cells();
      var cols = {};
      all.forEach(function (c) {
        var k = String(c.a.HourId);
        if (!cols[k]) cols[k] = { id: k, start: num(c.a.Start), idx: num(c.a.HourIndex), a: c.a };
      });
      var colList = Object.keys(cols).map(function (k) { return cols[k]; }).sort(function (x, y) { return x.start - y.start || x.idx - y.idx; });
      var hasAbs = all.some(function (c) { return c.a.AbsentType !== 'NoAbsent'; });
      if (!colList.length || !hasAbs) {
        gridSlot.appendChild(BK.ui.card(h('div', { class: 'state' }, h('p', null, t('Žádné absence k omluvení'))), { cls: 'abs-grid-empty' }));
        if (!colList.length) return;
      }
      var grid = h('div', { class: 'abs-grid', style: { '--cols': String(colList.length) } });
      grid.appendChild(h('span', { class: 'abs-gh abs-gcorner' }));
      colList.forEach(function (c) {
        var hr = st.hours[c.id];
        grid.appendChild(h('span', { class: 'abs-gh' },
          h('span', { class: 'abs-gh-n' }, hourCaption(c.a)),
          h('span', { class: 'abs-gh-t' }, hr ? U.fmtTime(hr.BeginTime) : U.minutesTime(c.start))));
      });
      (st.tt.Days || []).forEach(function (d) {
        grid.appendChild(h('span', { class: 'abs-gday' },
          h('span', { class: 'abs-gday-w' }, U.fmtWeekday(d.Date)),
          h('span', { class: 'abs-gday-d' }, U.fmtDate(d.Date, false))));
        var map = {};
        (d.Absences || []).forEach(function (a) { map[String(a.HourId)] = a; });
        if (!(d.Absences || []).length) {
          grid.appendChild(h('span', { class: 'abs-gfree', style: { gridColumn: 'span ' + colList.length } }, t('Volno')));
          return;
        }
        colList.forEach(function (c) {
          var a = map[c.id];
          if (!a) {
            grid.appendChild(h('span', { class: 'abs-gc empty' }));
            return;
          }
          var key = U.dateOnly(d.Date) + '|' + a.HourId;
          var ty = type(a.AbsentType);
          var on = !!st.sel[key];
          var subj = a.Subject ? (a.Subject.Abbrev || a.Subject.Name || '') : '';
          var label = [U.fmtDay(d.Date), hourText(a), subj, t(ty.label)].filter(Boolean).join(', ');
          var cell = h('button', {
            type: 'button',
            class: 'abs-gc abs-t-' + ty.id + (on ? ' sel' : ''),
            'aria-label': label,
            'aria-pressed': bulkMode ? (on ? 'true' : 'false') : null,
            title: label,
            disabled: !allowed(),
            onclick: function () { tapCell({ day: d, a: a, key: key }); }
          }, h('span', { class: 'abs-gc-s' }, subj), h('span', { class: 'abs-gc-l' }, ty.l ? t(ty.l) : ''),
            bulkMode ? h('span', { class: 'abs-gc-check', 'aria-hidden': 'true' }, BK.ui.icon('check', 12)) : null);
          if (bulkMode) cellButtons.set(key, cell);
          grid.appendChild(cell);
        });
      });
      gridScroll = h('div', { class: 'abs-grid-scroll hscroll', tabindex: '0' }, grid);
      gridSlot.appendChild(BK.ui.card(gridScroll, { flush: true, cls: 'abs-grid-card' }));
      gridScroll.scrollLeft = left;
      if (bulkMode && allowed()) drawBar();
    }

    function paintSelection(key) {
      var button = cellButtons.get(key);
      var on = !!st.sel[key];
      button.classList.toggle('sel', on);
      button.setAttribute('aria-pressed', String(on));
    }

    function drawBar() {
      barSlot.textContent = '';
      var n = Object.keys(st.sel).length;
      el.classList.add('abs-has-bar');
      barSlot.appendChild(h('div', { class: 'abs-xbar' },
        h('div', { class: 'abs-xbar-row' },
          BK.ui.button({ label: 'Zrušit', kind: 'tertiary', size: 's', disabled: !n, onClick: clearSelection }),
          BK.ui.button({ label: 'Vybrat vše', kind: 'tertiary', size: 's', onClick: function () {
            st.sel = {};
            var list = cells();
            var open = list.filter(function (c) { return c.a.AbsentType === 'Absent'; });
            (open.length ? open : list.filter(function (c) { return c.a.AbsentType !== 'NoAbsent'; }))
              .forEach(function (c) { st.sel[c.key] = true; });
            cellButtons.forEach(function (_, key) { paintSelection(key); });
            drawBar();
          } }),
          BK.ui.button({ label: 'Vymazat vybrané', kind: 'danger', size: 's', disabled: !n, onClick: function () { erase(selected()); } })),
        BK.ui.button({ label: t('Zapsat vybrané') + (n ? ' (' + n + ')' : ''), kind: 'primary', size: 'm', block: true, disabled: !n, onClick: function () { pickType(selected()); } })));
    }

    function clearSelection() {
      st.sel = {};
      if (!bulkMode || !allowed()) return;
      cellButtons.forEach(function (_, key) { paintSelection(key); });
      drawBar();
    }

    function tapCell(c) {
      if (!allowed()) return;
      if (bulkMode) {
        if (st.sel[c.key]) delete st.sel[c.key];
        else st.sel[c.key] = true;
        paintSelection(c.key);
        drawBar();
        return;
      }
      var cur = c.a.AbsentType;
      var initial = cur === 'Absent' && option('AbsentOk') ? 'AbsentOk' : cur;
      detailForm({ cells: [c], typeId: initial, changeType: true, title: 'Omluvení absence', button: 'Uložit' });
    }

    function record(c, typeId, kind, minutes, notice) {
      var a = c.a;
      var r = {
        AbsentKindId: kind === undefined ? null : kind,
        Minutes: MINUTES.indexOf(typeId) >= 0 ? num(minutes) : 0,
        Notice: notice ? notice : null,
        AbsentType: typeId,
        HourId: a.HourId === undefined || a.HourId === null ? null : String(a.HourId),
        StudentId: a.StudentId || (st.tt && st.tt.Student && st.tt.Student.Id) || student,
        Date: dartDate(c.day.Date),
        ApologyId: apologyId || null,
        Start: num(a.Start),
        Duration: num(a.Duration)
      };
      if (flexi && a.Subject) r.Subject = { Id: a.Subject.Id, Abbrev: a.Subject.Abbrev === undefined ? null : a.Subject.Abbrev, Name: a.Subject.Name };
      return r;
    }

    function kindName(typeId, id) {
      if (!id) return '';
      var o = option(typeId);
      var k = o && (o.AbsentKinds || []).filter(function (x) { return x.Id === id; })[0];
      return k ? k.Name : id;
    }

    function submit(pairs, opts) {
      var records = pairs.map(function (p) { return p.r; });
      var summary = pairs.map(function (p) {
        var r = p.r;
        var bits = [t(type(r.AbsentType).label)];
        var kn = kindName(r.AbsentType, r.AbsentKindId);
        if (kn) bits.push(kn);
        if (r.Minutes) bits.push(t('{n} min', { n: r.Minutes }));
        if (r.Notice) bits.push(r.Notice);
        var subj = p.c.a.Subject ? ' ' + (p.c.a.Subject.Abbrev || p.c.a.Subject.Name || '') : '';
        return [U.fmtDay(p.c.day.Date) + ', ' + t('{n}. hod', { n: hourCaption(p.c.a) }) + subj, bits.join(', ')];
      });
      var who = (st.tt && st.tt.Student && st.tt.Student.Name) || '';
      if (who) summary.unshift(['Žák', who]);
      return BK.ui.confirmWrite({
        title: opts.title || 'Omluvení absence',
        text: opts.text || plural(records.length, 'Zapíše se {n} záznam absence.', 'Zapíšou se {n} záznamy absence.', 'Zapíše se {n} záznamů absence.'),
        summary: summary,
        confirmLabel: opts.confirmLabel || 'Zapsat',
        danger: !!opts.danger,
        successText: 'Úspěch',
        run: function () {
          return BK.api.put('/api/3/absence', records).catch(function (e) {
            var err = new Error(t('Omlouvání absence se nezdařilo') + ': ' + BK.ui.errorText(e));
            err.offline = e.offline;
            throw err;
          });
        }
      }).then(function (res) {
        if (!res) return null;
        clearSelection();
        if (loader) loader.reload(true);
        return res;
      });
    }

    function erase(list) {
      if (!list.length) return;
      submit(list.map(function (c) { return { c: c, r: record(c, 'NoAbsent', null, 0, null) }; }), {
        title: 'Vymazat záznam',
        text: plural(list.length, 'Smaže se {n} záznam absence.', 'Smažou se {n} záznamy absence.', 'Smaže se {n} záznamů absence.'),
        confirmLabel: 'Vymazat vybrané',
        danger: true
      });
    }

    function needsForm(o, typeId) {
      return !!(o && (o.AbsentKindEnabled || o.AbsentKindRequired || o.AbsentNoteEnabled)) || MINUTES.indexOf(typeId) >= 0;
    }

    function pickType(list) {
      if (!list.length) return;
      var s;
      var rows = options().filter(function (o) { return o.AbsentType !== 'NoAbsent'; }).map(function (o) {
        var ty = type(o.AbsentType);
        return BK.ui.row({
          lead: h('span', { class: 'abs-legend-dot abs-t-' + ty.id }, ty.l ? t(ty.l) : ''),
          title: t(ty.label),
          onClick: function () {
            s.close();
            if (needsForm(o, o.AbsentType)) detailForm({ cells: list, typeId: o.AbsentType, changeType: false, title: 'Omluvení absence', button: 'Uložit' });
            else submit(list.map(function (c) { return { c: c, r: record(c, o.AbsentType, null, 0, null) }; }), {});
          }
        });
      });
      var extra = [
        BK.ui.row({ icon: 'copy', title: t('Kopírovat z předchozí'), onClick: function () { s.close(); copyPrevious(list); } }),
        BK.ui.row({ icon: 'pencil', title: t('Upravit záznam'), onClick: function () {
          s.close();
          var withAbs = list.filter(function (c) { return c.a.AbsentType !== 'NoAbsent'; });
          if (!withAbs.length) {
            BK.ui.toast(t('Vybrané hodiny nemají žádnou absenci.'));
            return;
          }
          editForm(withAbs);
        } }),
        BK.ui.row({ icon: 'trash', title: t('Vymazat záznam'), onClick: function () { s.close(); erase(list); } })
      ];
      s = BK.ui.sheet({
        title: t('Zapsat vybrané') + ' (' + list.length + ')',
        content: h('div', { class: 'pick-list abs-pick' }, rows, h('div', { class: 'abs-pick-sep' }), extra)
      });
    }

    function previousOf(c) {
      var abs = (c.day.Absences || []).slice().sort(function (x, y) { return num(x.Start) - num(y.Start); });
      var prev = null;
      for (var i = 0; i < abs.length; i++) {
        if (String(abs[i].HourId) === String(c.a.HourId)) return prev;
        prev = abs[i];
      }
      return null;
    }

    function copyPrevious(list) {
      var pairs = [];
      list.forEach(function (c) {
        var p = previousOf(c);
        if (!p || !option(p.AbsentType)) return;
        pairs.push({ c: c, r: record(c, p.AbsentType, p.AbsentKindId || null, p.Minutes, p.Notice || null) });
      });
      if (!pairs.length) {
        BK.ui.toast(t('V předchozí hodině není co kopírovat.'));
        return;
      }
      submit(pairs, { text: t('Vybráno hodin: {n}', { n: pairs.length }) });
    }

    function kindSelect(o, value) {
      var kinds = (o && o.AbsentKinds) || [];
      var opts = kinds.map(function (k) { return { value: k.Id, label: k.Name, meta: k.Abbrev || null }; });
      if (!o.AbsentKindRequired) opts.unshift({ value: null, label: 'Bez udání důvodu' });
      var v = value && kinds.some(function (k) { return k.Id === value; }) ? value : null;
      if (!v && o.AbsentKindRequired && kinds.length) v = kinds[0].Id;
      return BK.ui.select({ label: 'Důvod', title: 'Důvod absence', options: opts, value: v, placeholder: 'Vyberte důvod' });
    }

    function detailForm(cfg) {
      var list = cfg.cells;
      var single = list.length === 1 ? list[0].a : null;
      var typeId = cfg.typeId;
      var box = h('div', { class: 'abs-form' });
      var err = h('div', { class: 'write-error', hidden: true, role: 'alert' });
      var kindSel = null, minF = null, noteF = null;
      var maxMin = Math.max(1, list.reduce(function (m, c) { return Math.min(m, num(c.a.Duration) || 45); }, 999));

      function head() {
        if (single) {
          var c = list[0];
          var subj = c.a.Subject ? c.a.Subject.Name : '';
          return h('div', { class: 'abs-form-head' },
            h('span', { class: 'abs-form-when' }, U.fmtDay(c.day.Date) + ', ' + hourText(c.a)),
            subj ? h('span', { class: 'abs-form-subj' }, subj) : null,
            h('span', { class: 'abs-form-cur' }, swatch(c.a.AbsentType), t(type(c.a.AbsentType).label)));
        }
        return h('div', { class: 'abs-form-head' }, h('span', { class: 'abs-form-when' }, t('Vybráno hodin: {n}', { n: list.length })));
      }

      function fields() {
        box.textContent = '';
        box.appendChild(head());
        var o = option(typeId);
        if (cfg.changeType) {
          var tsel = BK.ui.select({
            label: 'Typ absence',
            options: options().map(function (x) { return { value: x.AbsentType, label: type(x.AbsentType).label }; }),
            value: typeId,
            onChange: function (v) {
              if (v === typeId) return;
              typeId = v;
              err.hidden = true;
              fields();
            }
          });
          box.appendChild(tsel.el);
        }
        var keep = single && single.AbsentType === typeId;
        kindSel = null;
        minF = null;
        noteF = null;
        if (o && (o.AbsentKindEnabled || o.AbsentKindRequired)) {
          kindSel = kindSelect(o, keep ? single.AbsentKindId || null : undefined);
          box.appendChild(kindSel.el);
        }
        if (MINUTES.indexOf(typeId) >= 0) {
          minF = BK.ui.field({ label: 'Minut', type: 'text', inputmode: 'numeric', value: keep && single.Minutes ? String(single.Minutes) : '', helper: t('1 až {max}', { max: maxMin }) });
          box.appendChild(minF.el);
        }
        if (o && o.AbsentNoteEnabled) {
          noteF = BK.ui.field({ label: 'Poznámka', type: 'textarea', rows: 3, maxlength: 255, value: keep ? single.Notice || '' : '' });
          box.appendChild(noteF.el);
        }
        box.appendChild(err);
      }

      fields();
      var save = BK.ui.button({ label: cfg.button || 'Uložit', kind: 'primary', size: 'l', block: true, onClick: function () {
        err.hidden = true;
        var o = option(typeId);
        var kind = kindSel ? kindSel.value() : null;
        if (o && o.AbsentKindRequired && !kind) {
          err.textContent = t('Důvod absence je povinný');
          err.hidden = false;
          return;
        }
        var minutes = 0;
        if (minF) {
          var raw = U.trim(minF.value());
          if (!raw) { minF.setError(t('Minuty jsou povinné')); return; }
          if (!/^\d+$/.test(raw)) { minF.setError(t('Musí být číslo')); return; }
          minutes = parseInt(raw, 10);
          if (minutes < 1) { minF.setError(t('Minuty musí být kladné číslo')); return; }
          if (minutes > maxMin) { minF.setError(t('Max. hodnota je {max} minut', { max: maxMin })); return; }
        }
        var note = noteF ? U.trim(noteF.value()) : '';
        var pairs = list.map(function (c) { return { c: c, r: record(c, typeId, kind || null, minutes, note || null) }; });
        submit(pairs, {}).then(function (res) { if (res) s.close(); });
      } });
      var s = BK.ui.sheet({ title: cfg.title, content: box, actions: [save], cls: 'abs-sheet' });
    }

    function editForm(list) {
      var groups = {};
      list.forEach(function (c) { groups[c.a.AbsentType] = true; });
      var ids = Object.keys(groups);
      if (ids.length > 1) {
        BK.ui.toast(t('Upravit lze najednou jen záznamy stejného typu.'));
        return;
      }
      var o = option(ids[0]);
      if (!needsForm(o, ids[0])) {
        BK.ui.toast(t('U tohoto typu absence nelze nic upravit.'));
        return;
      }
      detailForm({ cells: list, typeId: ids[0], changeType: false, title: 'Úprava záznamu', button: 'Uložit úpravy' });
    }

    function startTimetable() {
      if (loader || !range) return;
      drawRange();
      var path = '/api/3/timetable/student/' + U.enc(student) + '?fromDate=' + ymd(range.from) + '&toDate=' + ymd(range.to);
      loader = BK.load({ method: 'GET', path: path, body: '' }, function (data) {
        st.tt = data && typeof data === 'object' ? data : { Days: [] };
        if (st.tt.Student && st.tt.Student.Name) BK.ui.setSubtitle(st.tt.Student.Name);
        var keep = {};
        cells().forEach(function (c) { if (st.sel[c.key]) keep[c.key] = true; });
        st.sel = keep;
        drawGrid();
      }, { el: gridSlot, skeleton: 'list' });
    }

    BK.ui.setSubtitle(false);
    canLoader = BK.load({ method: 'GET', path: '/api/3/absence/canexcuse/' + U.enc(student), body: '' }, function (v) {
      st.can = v === true || v === 'true';
      st.canErr = null;
      drawCan();
    }, { skeleton: false, error: function (e, rendered) {
      if (e && e.status === 403) {
        st.can = false;
        st.canErr = null;
      } else if (!rendered) {
        st.can = null;
        st.canErr = e || new Error('');
      } else return;
      drawCan();
    } });
    BK.load(BK.Q.permanent, function (p) {
      st.hours = {};
      ((p && p.Hours) || []).forEach(function (hr) { st.hours[String(hr.Id)] = hr; });
      if (st.tt) drawGrid();
    }, { skeleton: false, error: function () {} });

    if (apologyId) {
      var boxes = query.box ? [query.box] : ['apology', 'received'];
      var loadMsg = function (i) {
        BK.load(BK.Q.komensDetail(boxes[i], apologyId), function (data) {
          st.msg = msgOf(data);
          drawMsg();
          if (!range) {
            range = rangeFor(st.mode, st.msg);
            startTimetable();
          }
        }, { skeleton: false, error: function () {
          if (st.msg) return;
          if (i + 1 < boxes.length) { loadMsg(i + 1); return; }
          if (!range) {
            if (st.mode === 'fromMessage') st.mode = 'currentWeek';
            range = rangeFor(st.mode, null);
            startTimetable();
          }
        } });
      };
      loadMsg(0);
    } else if (!range) {
      range = rangeFor(st.mode, null);
    }
    if (range) startTimetable();
  }

  BK.route('#/absence/omluvenka/:apology', {
    title: 'Omluvení absence',
    nav: 'absence',
    cls: 'absence absence-excuse',
    render: excuse
  });

  BK.route('#/absence/omluvit/:student', {
    title: 'Omluvení absence',
    nav: 'absence',
    cls: 'absence absence-excuse',
    render: excuse
  });
})();
