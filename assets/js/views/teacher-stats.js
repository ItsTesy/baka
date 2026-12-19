(function () {
  'use strict';
  var BK = window.BK, ui = BK.ui, h = BK.util.h, t = BK.t;
  var labels = {
    'Statistiky učitelů': ['Teacher statistics', 'Статистика вчителів', 'Thống kê giáo viên'],
    'Porovná známky tohoto účtu. Pro srovnání tříd můžete přidat anonymní souhrny.': ['Compare marks on this account. Add anonymous summaries to compare classes.', 'Порівнюйте оцінки цього облікового запису. Додайте анонімні підсумки для порівняння класів.', 'So sánh điểm của tài khoản này. Thêm số liệu ẩn danh để so sánh các lớp.'],
    'Všichni učitelé': ['All teachers', 'Усі вчителі', 'Tất cả giáo viên'],
    'Všechny předměty': ['All subjects', 'Усі предмети', 'Tất cả môn học'],
    'Všechny roky': ['All years', 'Усі роки', 'Tất cả các năm'],
    'Školní rok': ['School year', 'Навчальний рік', 'Năm học'],
    'Učitel neuveden': ['Teacher not listed', 'Учителя не вказано', 'Không rõ giáo viên'],
    'Rok neuveden': ['Year not listed', 'Рік не вказано', 'Không rõ năm'],
    'Jen tento účet': ['This account only', 'Лише цей обліковий запис', 'Chỉ tài khoản này'],
    'Každá známka se počítá jednou. Nižší známka je lepší, u bodů je lepší vyšší procento. σ je populační směrodatná odchylka.': ['Each mark counts once. Lower grades and higher point percentages are better. σ is the population standard deviation.', 'Кожна оцінка враховується один раз. Нижча оцінка та вищий відсоток балів кращі. σ означає стандартне відхилення генеральної сукупності.', 'Mỗi điểm được tính một lần. Điểm xếp loại càng thấp càng tốt, tỷ lệ điểm số càng cao càng tốt. σ là độ lệch chuẩn tổng thể.'],
    'Odlehlá známka': ['Outlier', 'Нетипова оцінка', 'Điểm bất thường'],
    'Jak se výsledky počítají': ['How results are calculated', 'Як обчислюються результати', 'Cách tính kết quả'],
    'Rozdíl od průměru': ['Difference from mean', 'Різниця від середнього', 'Chênh lệch so với trung bình'],
    'Odlehlé: rozdíl alespoň 2σ a 1 známka nebo 20 procentních bodů oproti alespoň 4 dalším výsledkům v předmětu za rok nebo oproti třídě v testu.': ['Outliers differ by at least 2σ and one grade or 20 percentage points from four or more other results in the same subject and year, or from the class on that test.', 'Нетипові оцінки відрізняються на 2σ і щонайменше на одну оцінку чи 20 відсоткових пунктів від чотирьох або більше інших результатів із предмета за рік чи від класу за тест.', 'Điểm bất thường lệch ít nhất 2σ và một bậc hoặc 20 điểm phần trăm so với ít nhất 4 kết quả khác cùng môn và năm, hoặc so với lớp trong bài kiểm tra đó.'],
    'Bez výsledků pro tento výběr.': ['No results for this selection.', 'Немає результатів за цим вибором.', 'Không có kết quả phù hợp.'],
    'Počet žáků': ['Students', 'Кількість учнів', 'Số học sinh'],
    'Body v %': ['Points as %', 'Бали у %', 'Tỷ lệ điểm %'],
    'Půlstupně': ['Half grades', 'Півоцінки', 'Điểm lẻ nửa bậc'],
    'Srážka za zpoždění': ['Late penalties', 'Штрафи за запізнення', 'Phạt nộp muộn'],
    'Do zveřejnění (dny)': ['Days to publication', 'Днів до публікації', 'Số ngày đến khi công bố'],
    'Jen známé srážky z pozdních odevzdání a doba od odevzdání či testu do zveřejnění. Pořadí neukazuje shody.': ['Rates use late submissions with known penalty status. Timing needs submission or test and publication dates. Rank alone cannot show ties.', 'Частка штрафів враховує лише відомі випадки запізнення. Потрібні дати здачі або тесту й публікації. Місце не показує однакові результати.', 'Tỷ lệ phạt chỉ tính bài muộn có thông tin phạt. Cần ngày nộp hoặc thi và ngày công bố. Thứ hạng không cho biết số người bằng điểm.'],
    'Lepší {b} · shoda včetně mě {e} · horší {w}': ['Better {b} · tied including me {e} · worse {w}', 'Краще {b} · однаково зі мною {e} · гірше {w}', 'Cao hơn {b} · bằng điểm kể cả tôi {e} · thấp hơn {w}'],
    'Percentil (polovina shod)': ['Percentile (half credit for ties)', 'Перцентиль (половина збігів)', 'Phân vị (tính nửa số trường hợp bằng điểm)'],
    'Předchozí rozdělení': ['Previous distribution', 'Попередній розподіл', 'Phân bố trước đó'],
    'Souhrny od vás': ['Reports you supplied', 'Додані вами звіти', 'Báo cáo bạn cung cấp'],
    'Škola celkem': ['Whole school', 'Уся школа', 'Toàn trường'],
    'Škola podle předmětu': ['School by subject', 'Школа за предметом', 'Toàn trường theo môn'],
    'Všechny třídy': ['All classes', 'Усі класи', 'Tất cả các lớp'],
    'Moje třída': ['My class', 'Мій клас', 'Lớp của tôi'],
    'Čas navíc': ['Extra time', 'Додатковий час', 'Thêm thời gian'],
    'Upravené podmínky': ['Modified conditions', 'Змінені умови', 'Điều kiện điều chỉnh'],
    'Upravené váhy': ['Modified weights', 'Змінені ваги', 'Trọng số điều chỉnh'],
    'Rozpětí průměrů tříd': ['Range of class means', 'Діапазон середніх оцінок класів', 'Khoảng điểm trung bình các lớp'],
    'Oproti {when}': ['Compared with {when}', 'Порівняно з {when}', 'So với {when}'],
    'lepší známky (inflace)': ['better grades (inflation)', 'кращі оцінки (інфляція)', 'điểm tốt hơn (lạm phát điểm)'],
    'horší známky (deflace)': ['worse grades (deflation)', 'гірші оцінки (дефляція)', 'điểm kém hơn (giảm phát điểm)'],
    'Série testů': ['Test series', 'Серія тестів', 'Nhóm bài kiểm tra'],
    'Rozdíly popisují výsledky, ne příčinu ani významnost. Souhrny se nesčítají.': ['Differences describe results, not cause or statistical significance. Reports stay separate.', 'Відмінності описують результати, а не причини чи статистичну значущість. Звіти не об’єднуються.', 'Chênh lệch chỉ mô tả kết quả, không cho biết nguyên nhân hay ý nghĩa thống kê. Các báo cáo được tính riêng.'],
    'Třídu nelze spolehlivě přiřadit ke známce.': ['No unambiguous match to a mark on this account.', 'Не вдалося однозначно зіставити з оцінкою цього облікового запису.', 'Không thể xác định duy nhất điểm tương ứng trong tài khoản này.'],
    'Škola neposkytla rozdělení známek. Přidejte souhrn, pokud ho máte.': ['No school distribution available here. Add a report if you have one.', 'Розподіл оцінок школи недоступний. Додайте звіт, якщо він у вас є.', 'Chưa có phân bố điểm của trường. Hãy thêm báo cáo nếu có.'],
    'Přidat anonymní souhrny': ['Add anonymous reports', 'Додати анонімні звіти', 'Thêm báo cáo ẩn danh'],
    'Rozsah souhrnu': ['Report scope', 'Обсяг звіту', 'Phạm vi báo cáo'],
    'Sloupce ke zkopírování': ['Copyable columns', 'Стовпці для копіювання', 'Các cột có thể sao chép'],
    'Jeden řádek na souhrn. Bez jmen, ID a jednotlivých výsledků. N = alespoň 10 různých žáků.': ['One line per report. No names, IDs or individual records. N = at least 10 distinct students.', 'Один рядок на звіт. Без імен, ID та індивідуальних результатів. N = принаймні 10 різних учнів.', 'Mỗi báo cáo một dòng. Không nhập tên, ID hoặc dữ liệu cá nhân. N = ít nhất 10 học sinh khác nhau.'],
    'Roční: počáteční rok, ALL nebo písmeno třídy, N, pomlčka, počty známek 1 až 5 oddělené čárkami. Pro školu jen ALL.': ['Annual: start year, ALL or a class letter, N, a dash, then counts of grades 1 to 5 separated by commas. School reports use ALL.', 'За рік: початковий рік, ALL або літера класу, N, дефіс, далі кількість оцінок від 1 до 5 через кому. Для школи лише ALL.', 'Cả năm: năm bắt đầu, ALL hoặc chữ cái chỉ lớp, N, dấu gạch ngang, rồi số lượng điểm từ 1 đến 5 cách nhau bằng dấu phẩy. Trường dùng ALL.'],
    'Test: datum YYYY-MM-DD, A až Z (M = můj test včetně mě v tento den), N, číslo série 1 až 99 pro podobné testy, počty známek nebo maximum:počty od 0 do maxima. Celkem N.': ['Test: YYYY-MM-DD, A to Z (M = my test on that date, including me), N, series number 1 to 99 for similar tests, grade counts or max:counts from 0 to max. Total N.', 'Тест: YYYY-MM-DD, A до Z (M = мій тест цього дня зі мною), N, номер серії 1 до 99 для схожих тестів, кількість оцінок або максимум:кількості від 0 до максимуму. Усього N.', 'Bài kiểm tra: YYYY-MM-DD, A đến Z (M = bài của tôi ngày đó, gồm cả tôi), N, số nhóm từ 1 đến 99 cho bài tương tự, số lượng điểm hoặc tối đa:số lượng từ 0 đến tối đa. Tổng bằng N.'],
    'Volitelně: srážky/pozdní odevzdání, počty žáků s časem navíc, úpravou podmínek a vah, datum zveřejnění testu. Neznámé = pomlčka. Citlivé skupiny pod 5 skryjeme.': ['Optional: penalties/late submissions, student counts for extra time, changed conditions and weights, then test results publication date. Use a dash for unknowns. Sensitive groups under 5 are suppressed.', 'Необов’язково: штрафи/запізнення, кількість учнів із додатковим часом, зміною умов та ваг, дата публікації результатів тесту. Дефіс для невідомих. Чутливі групи до 5 приховано.', 'Tùy chọn: số bị phạt/số bài muộn, số học sinh được thêm giờ, điều chỉnh điều kiện và trọng số, rồi ngày công bố kết quả. Dùng dấu gạch ngang nếu chưa biết. Ẩn nhóm nhạy cảm dưới 5 người.'],
    'Řádky souhrnu': ['Report rows', 'Рядки звіту', 'Các dòng báo cáo'],
    'Zkontrolujte řádek {n}, počty a případné duplicity. Limit je 128 souhrnů.': ['Check row {n}, totals and duplicates. Limit: 128 reports.', 'Перевірте рядок {n}, суми й дублікати. Ліміт: 128 звітів.', 'Kiểm tra dòng {n}, tổng và dữ liệu trùng. Giới hạn 128 báo cáo.'],
    'Přidáno souhrnů: {n}': ['Reports added: {n}', 'Додано звітів: {n}', 'Đã thêm báo cáo: {n}'],
    'Smazat souhrn?': ['Delete this report?', 'Видалити цей звіт?', 'Xóa báo cáo này?']
  };
  Object.keys(labels).forEach(function (k) {
    var a = labels[k];
    BK.I18N_DICT[k] = { en: a[0], uk: a[1], vi: a[2] };
  });

  function text(v) { return typeof v === 'string' || Number.isSafeInteger(v) ? String(v).trim() : ''; }
  function yes(v) { return v === true || v === 'true' || v === 'True'; }
  function list(v) { return Array.isArray(v) ? v : []; }
  function yearOf(v) {
    var m = /^(19\d\d|20\d\d)(?:\/(\d\d|\d{4}))?$/.exec(text(v));
    return m && (!m[2] || String(+m[1] + 1).endsWith(m[2])) ? +m[1] : 0;
  }
  function day(v) {
    var raw = text(v), d = raw.split('T')[0];
    if (raw !== d && !Number.isFinite(Date.parse(raw))) return '';
    return /^(19|20)\d\d-\d\d-\d\d$/.test(d) && BK.util.isoDate(BK.util.parseDay(d)) === d ? d : '';
  }
  function elapsed(start, end) {
    return start && end && end >= start ? (Date.parse(end) - Date.parse(start)) / 86400000 : null;
  }
  function yearLabel(y) { return y ? y + '/' + String(+y + 1).slice(-2) : t('Rok neuveden'); }
  function num(v) { return v.toFixed(2).replace('.', BK.lang === 'en' ? '.' : ','); }
  function signed(v) { return (v > 0 ? '+' : '') + num(v); }
  function by(rows, key) {
    var groups = new Map();
    rows.forEach(function (r) {
      var k = key(r);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(r);
    });
    return groups;
  }

  function score(m, points) {
    if (!points) return BK.gradeMath.numeric(text(m.MarkText));
    var pair = /^(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)$/.exec(text(m.PointsText));
    if (!pair && text(m.PointsText).includes('/')) return null;
    var got = pair ? pair[1] : text(m.MarkText), max = pair ? pair[2] : text(m.MaxPoints);
    if (![got, max].every(function (s) { return /^\d{1,6}(?:[.,]\d{1,4})?$/.test(s); })) return null;
    got = +got.replace(',', '.'); max = +max.replace(',', '.');
    if (pair && Number(m.MaxPoints) > 0 && Number(m.MaxPoints) !== max) return null;
    return max > 0 && got <= max ? { got: got, max: max } : null;
  }

  function personal(current, archive, common) {
    var rows = [], seen = new Set(), terms = new Set();
    var active = common.ActualSchoolYear || {}, semester = common.ActualSemester || {};
    [current].concat(archive).forEach(function (data, index) {
      if (!data || !Array.isArray(data.Subjects)) return;
      var year = yearOf(data.SchoolYear) || (!index && yearOf(active.Id || active.Name));
      var term = text(data.SemesterId) || (!index && text(BK.profile.semesterId || semester.SemesterId));
      if (year && term) {
        var scope = JSON.stringify([year, term]);
        if (terms.has(scope)) return;
        terms.add(scope);
      }
      var occurrences = new Map();
      data.Subjects.forEach(function (s) {
        if (!s || !s.Subject) return;
        var subject = text(s.Subject.Id), name = text(s.Subject.Name) || text(s.Subject.Abbrev) || subject;
        if (!subject) return;
        list(s.Marks).forEach(function (m) {
          if (!m || (text(m.SubjectId) && text(m.SubjectId) !== subject)) return;
          if (BK.gradeHidden && BK.gradeHidden(subject, m)) return;
          var date = yes(m.IsInvalidDate) ? '' : day(m.AssessmentDate || m.TestDate || m.MarkDate);
          var y = yearOf(data.SchoolYear) || (date ? BK.util.schoolYear(date) : year || 0);
          var teacher = text(m.TeacherId), points = yes(s.PointsOnly) || yes(m.IsPoints), v = score(m, points);
          var caption = text(m.Caption) || text(m.Theme), id = text(m.Id);
          var key = JSON.stringify(id ? [subject, y, id] : [subject, y, teacher, date, caption, points, v]);
          if (!id) {
            var n = (occurrences.get(key) || 0) + 1;
            occurrences.set(key, n);
            key += ':' + n;
          }
          if (seen.has(key)) return;
          seen.add(key);
          var rank = /^(\d{1,4})\.?\s*(?:\/|z|of)\s*(\d{1,4})$/i.exec(text(m.ClassRankText));
          if (rank && (!+rank[1] || +rank[1] > +rank[2] || +rank[2] < 10)) rank = null;
          var start = day(m.SubmittedDate || m.AssessmentDate || m.TestDate);
          rows.push({ teacher: teacher, subject: subject, name: name, year: y, date: date, caption: caption, points: points,
            value: points && v ? v.got / v.max * 100 : v, max: points && v ? v.max : null,
            rank: rank && +rank[1], ranked: rank && +rank[2], size: Number.isInteger(m.ClassSize) && m.ClassSize >= 10 ? m.ClassSize : null,
            penalty: m.IsLate === true && typeof m.LatePenaltyApplied === 'boolean' ? m.LatePenaltyApplied : null,
            days: elapsed(start, day(m.GradePublishedDate || m.PublishedDate)) });
        });
      });
    });
    return rows.sort(function (a, b) { return b.year - a.year || b.date.localeCompare(a.date); });
  }

  // keep counts, not one row per pupil
  function distribution(rows, points) {
    var bins = new Map(), n = 0, sum = 0, squares = 0;
    rows.forEach(function (r) {
      if (!Number.isFinite(r.value)) return;
      var count = r.count == null ? 1 : r.count;
      if (!count) return;
      bins.set(r.value, (bins.get(r.value) || 0) + count);
      n += count; sum += count * r.value; squares += count * r.value * r.value;
    });
    return { points: points, bins: bins, n: n, sum: sum, squares: squares, mean: n ? sum / n : null,
      sd: n ? Math.sqrt(Math.max(0, squares / n - Math.pow(sum / n, 2))) : null };
  }
  function difference(v, d, exclude) {
    var n = d.n - (exclude ? 1 : 0);
    if (n < 4 || !Number.isFinite(v)) return null;
    var mean = exclude ? (d.sum - v) / n : d.mean;
    var sd = exclude ? Math.sqrt(Math.max(0, (d.squares - v * v) / n - mean * mean)) : d.sd;
    return { delta: v - mean, outlier: Math.abs(v - mean) >= Math.max(2 * sd, d.points ? 20 : 1) };
  }
  function uniqueTest(r, rows) {
    var found = rows.filter(function (m) {
      return m.teacher === r.teacher && m.subject === r.subject && m.year === r.year && m.date === r.date;
    });
    var m = found[0];
    if (found.length !== 1 || m.max !== r.max || m.points !== r.stats.points || !r.stats.bins.has(m.value) ||
        (m.ranked && m.ranked !== r.students) || (m.size && m.size !== r.students)) return null;
    var better = 0, equal = r.stats.bins.get(m.value);
    r.stats.bins.forEach(function (count, value) { if (m.points ? value > m.value : value < m.value) better += count; });
    var worse = r.students - better - equal;
    if (m.rank && (m.rank <= better || m.rank > better + equal)) return null;
    return { mark: m, b: better, e: equal, w: worse, percentile: (worse + equal / 2) / r.students * 100 };
  }

  var header = 'YYYY|YYYY-MM-DD GROUP N SERIES COUNTS PEN/LATE EXTRA CONDITIONS WEIGHTS POSTED';
  function count(s) { return /^(0|[1-9]\d{0,5})$/.test(s) ? +s : NaN; }
  function disclose(n, total) { return n === 0 || (n >= 5 && total - n >= 5); }
  function parseReport(scope, line) {
    if (!scope || typeof line !== 'string' || line.length > 4096) return null;
    var f = line.trim().split(/\s+/);
    if (f.length < 5 || f.length > 10) return null;
    var date = day(f[0]), year = date ? BK.util.schoolYear(date) : yearOf(f[0]);
    var group = f[1], students = count(f[2]), series = date ? count(f[3]) : 0;
    if (!year || (date || String(year)) !== f[0] || !(students >= 10) || !/^(ALL|[A-Z])$/.test(group)) return null;
    if (date ? group === 'ALL' || !(series >= 1 && series <= 99) : f[3] !== '-') return null;
    if (!scope.teacher && group !== 'ALL') return null;
    var parts = f[4].split(':'), max = parts.length === 2 ? count(parts[0]) : null;
    if (parts.length > 2 || (max !== null && (!date || !(max > 0 && max <= 500)))) return null;
    var bins = parts[parts.length - 1].split(',').map(count);
    if (bins.length !== (max ? max + 1 : 5) || !bins.every(Number.isFinite)) return null;
    var stats = distribution(bins.map(function (c, i) { return { value: max ? i / max * 100 : i + 1, count: c }; }), !!max);
    if (date ? stats.n !== students : stats.n < students) return null;
    var penalty = null;
    if (f[5] && f[5] !== '-') {
      var p = f[5].split('/').map(count);
      if (p.length !== 2 || !(p[0] <= p[1] && p[1] > 0 && p[1] <= stats.n)) return null;
      if (p[1] >= 10 && disclose(p[0], p[1])) penalty = p;
      else f[5] = '-';
    }
    for (var i = 6; i <= 8 && i < f.length; i++) {
      if (f[i] === '-') continue;
      var a = count(f[i]);
      if (!(a <= students)) return null;
      if (!disclose(a, students)) f[i] = '-';
    }
    var posted = f[9];
    if (posted && posted !== '-' && (!date || day(posted) !== posted || posted < date)) return null;
    return { teacher: scope.teacher, subject: scope.subject, year: year, date: date, group: group, series: series,
      key: JSON.stringify([scope.teacher, scope.subject, group, f[0]]), line: f.join(' '), students: students,
      stats: stats, max: max, penalty: penalty, support: f.slice(6, 9), days: elapsed(date, day(posted)) };
  }

  function note(s) { return h('p', { class: 'st-note' }, t(s)); }
  function block() { return h('div', { class: 'zn-study' }); }
  function fold(title, body) { return h('details', null, h('summary', null, title), body); }
  function line(title, value) { return h('div', { class: 'zn-impact' }, h('span', null, t(title)), h('strong', null, value)); }
  function mean(d) { return num(d.mean) + (d.points ? '%' : '') + ' · σ ' + num(d.sd) + ' · n ' + d.n; }
  function statsLine(d) {
    var box = block();
    box.append(line(d.points ? 'Body v %' : 'Průměr', mean(d)));
    if (!d.points) {
      var counts = [1, 2, 3, 4, 5].map(function (v) { return v + ': ' + (d.bins.get(v) || 0); });
      box.append(note(counts.join(' · ')));
    }
    var other = Array.from(d.bins.keys()).filter(function (v) { return d.points || !Number.isInteger(v); }).sort(function (a, b) { return a - b; });
    if (other.length) {
      var more = other.map(function (v) { return (d.points ? num(v) + '%' : v) + ': ' + d.bins.get(v); }).join(' · ');
      box.append(d.points ? fold(t('Body v %') + ' · n ' + d.n, note(more)) : line('Půlstupně', more));
    }
    return box;
  }
  function delta(diff) {
    return line(diff.outlier ? 'Odlehlá známka' : 'Rozdíl od průměru', signed(diff.delta));
  }
  function rate(pair) { return line('Srážka za zpoždění', pair[0] + '/' + pair[1] + ' · ' + num(pair[0] / pair[1] * 100) + '%'); }
  function timing(rows) {
    var times = rows.filter(function (r) { return r.days != null; });
    return times.length ? line('Do zveřejnění (dny)', num(times.reduce(function (a, r) { return a + r.days; }, 0) / times.length) + ' · n ' + times.length) : null;
  }
  function assessmentTitle(r) {
    return [r.date, r.caption, r.value == null ? '' : r.points ? num(r.value) + '%' : String(r.value)].filter(Boolean).join(' · ');
  }
  function ownView(rows, all, names) {
    var view = block();
    var baseline = by(all, function (r) { return JSON.stringify([r.subject, r.year, r.points]); });
    var compare = new Map();
    baseline.forEach(function (group) {
      var d = distribution(group, group[0].points);
      group.forEach(function (r) { if (r.year) compare.set(r, difference(r.value, d, true)); });
    });
    by(rows, function (r) { return r.teacher; }).forEach(function (group, id) {
      var box = h('div', { class: 'zn-change' }, h('strong', null, names.teacher(id)));
      [false, true].forEach(function (points) {
        var d = distribution(group.filter(function (r) { return r.points === points; }), points);
        if (d.n) box.append(statsLine(d));
      });
      var late = group.filter(function (r) { return r.penalty != null; });
      if (late.length) box.append(rate([late.filter(function (r) { return r.penalty; }).length, late.length]));
      var speed = timing(group);
      if (speed) box.append(speed);
      var years = new Map();
      by(group, function (r) { return JSON.stringify([r.subject, r.points, r.year]); }).forEach(function (items, key) {
        var r = items[0], d = distribution(items, r.points);
        var body = block();
        if (d.n) body.append(statsLine(d));
        var sizes = Array.from(new Set(items.map(function (m) { return m.size; }).filter(Boolean)));
        if (sizes.length === 1) body.append(line('Počet žáků', sizes[0]));
        var before = years.get(JSON.stringify([r.subject, r.points, r.year + 1]));
        if (id && before && d.n && before.stats.n) before.body.append(line(t('Oproti {when}', { when: yearLabel(r.year) }), signed(before.stats.mean - d.mean)));
        years.set(key, { stats: d, body: body });
        var flagged = 0;
        items.forEach(function (m) {
          var diff = compare.get(m);
          if (diff && diff.outlier) flagged++;
          body.append(h('div', { class: 'zn-change' }, h('strong', null, assessmentTitle(m)),
            diff && diff.outlier ? delta(diff) : null, m.ranked ? line('Pořadí ve třídě', m.rank + '/' + m.ranked) : null,
            sizes.length > 1 && m.size ? line('Počet žáků', m.size) : null));
        });
        var title = [r.name, yearLabel(r.year), d.n ? mean(d) : '', flagged ? t('Odlehlá známka') + ': ' + flagged : ''].filter(Boolean).join(' · ');
        box.append(fold(title, body));
      });
      view.append(box);
    });
    return view;
  }

  function reportView(rows, all, marks, names, remove) {
    var view = block();
    var ordered = all.slice().sort(function (a, b) { return b.year - a.year || b.date.localeCompare(a.date); });
    function groupLabel(r) { return r.group === 'ALL' ? t('Všechny třídy') : r.group === 'M' ? t('Moje třída') : t('Skupina') + ' ' + r.group; }
    ordered.forEach(function (r) {
      if (!rows.includes(r)) return;
      var body = block();
      body.append(statsLine(r.stats), line('Počet žáků', r.students));
      if (r.penalty) body.append(rate(r.penalty));
      r.support.forEach(function (c, i) { if (c !== '-') body.append(line(['Čas navíc', 'Upravené podmínky', 'Upravené váhy'][i], c + '/' + r.students)); });
      var comparable = ordered.filter(function (p) {
        return p.teacher === r.teacher && p.subject === r.subject && p.series === r.series && p.stats.points === r.stats.points;
      });
      var peers = comparable.filter(function (p) { return p.year === r.year && p.date === r.date && p.group !== 'ALL'; });
      if (r.group !== 'ALL' && peers.length > 1) {
        var means = peers.map(function (p) { return p.stats.mean; });
        body.append(line('Rozpětí průměrů tříd', num(Math.min.apply(null, means)) + ' … ' + num(Math.max.apply(null, means))));
      }
      var previous = comparable.find(function (p) { return p.group === r.group && (r.date ? p.date < r.date : p.year === r.year - 1); });
      if (!previous && r.date) previous = comparable.find(function (p) { return p.date < r.date; });
      if (previous) {
        var diff = r.stats.mean - previous.stats.mean;
        var trend = r.date || !diff ? '' : ' · ' + t(diff < 0 ? 'lepší známky (inflace)' : 'horší známky (deflace)');
        body.append(line(t('Oproti {when}', { when: previous.date ? previous.date + ' · ' + groupLabel(previous) : yearLabel(previous.year) }),
          num(previous.stats.mean) + ' · Δ ' + signed(diff) + trend));
        body.append(fold(t('Předchozí rozdělení'), statsLine(previous.stats)));
      }
      if (r.date && r.group === 'M') {
        var placement = uniqueTest(r, marks);
        if (placement) body.append(h('strong', null, assessmentTitle(placement.mark)), delta(difference(placement.mark.value, r.stats, false)),
          line('Percentil (polovina shod)', num(placement.percentile)), note(t('Lepší {b} · shoda včetně mě {e} · horší {w}', placement)));
        else body.append(note('Třídu nelze spolehlivě přiřadit ke známce.'));
      }
      if (r.days != null) body.append(line('Do zveřejnění (dny)', r.days));
      body.append(ui.button({ label: 'Smazat', kind: 'tertiary', cls: 'zn-clear', onClick: function () { remove(r); } }));
      var title = [names.scope(r), r.date || yearLabel(r.year), r.teacher ? groupLabel(r) : '', r.series ? t('Série testů') + ' ' + r.series : '', mean(r.stats)];
      view.append(fold(title.filter(Boolean).join(' · '), body));
    });
    by(rows.filter(function (r) { return r.days != null; }), function (r) { return JSON.stringify([r.teacher, r.subject, r.group]); }).forEach(function (items) {
      if (items.length > 1) view.append(h('strong', null, names.scope(items[0]) + ' · ' + groupLabel(items[0])), timing(items));
    });
    return view;
  }

  function allowed() {
    return BK.profile && BK.profile.id && BK.mod('teacherStats') && !BK.mod('privacy') &&
      (BK.user.isStudent() || BK.user.isParent()) && BK.user.hasRight('Marks', 'ShowMarks');
  }
  function render(el) {
    var session = BK.session, pid = BK.profile && BK.profile.id, active = true;
    function live() { return active && BK.session === session && allowed() && BK.profile.id === pid; }
    function lock() {
      active = false;
      el.replaceChildren(ui.empty('lock', t(BK.mod('privacy') ? 'Skryto v režimu pro snímky obrazovky.' : 'Tato funkce není pro váš účet dostupná.')));
    }
    if (!live()) return lock();
    var reports = [], subjects = new Map(), teachers = new Map(), pairs = new Map(), marks = [];
    var filters = { teacher: '', subject: '', year: '' }, scope = '', saving = false;
    var head = block(), controls = h('div', { class: 'mod-filters' }), results = h('div', { class: 'mod-statistics' });
    var pick = block(), input = ui.field({ label: 'Řádky souhrnu', type: 'textarea', rows: 4, spellcheck: false });
    var fields = ui.field({ label: 'Sloupce ke zkopírování', type: 'textarea', rows: 3, readonly: true, value: header });
    var save = ui.button({ label: 'Uložit', onClick: add });
    var editor = fold(t('Přidat anonymní souhrny'), h('div', { class: 'zn-study' }, pick,
      note('Jeden řádek na souhrn. Bez jmen, ID a jednotlivých výsledků. N = alespoň 10 různých žáků.'), fields.el,
      note('Roční: počáteční rok, ALL nebo písmeno třídy, N, pomlčka, počty známek 1 až 5 oddělené čárkami. Pro školu jen ALL.'),
      note('Test: datum YYYY-MM-DD, A až Z (M = můj test včetně mě v tento den), N, číslo série 1 až 99 pro podobné testy, počty známek nebo maximum:počty od 0 do maxima. Celkem N.'),
      note('Volitelně: srážky/pozdní odevzdání, počty žáků s časem navíc, úpravou podmínek a vah, datum zveřejnění testu. Neznámé = pomlčka. Citlivé skupiny pod 5 skryjeme.'),
      input.el, save));
    var names = {
      teacher: function (id) {
        var alias = id && BK.teacherAlias && BK.teacherAlias(id);
        return id ? (alias && alias.name) || teachers.get(id) || id : t('Učitel neuveden');
      },
      scope: function (r) {
        if (!r.subject) return t('Škola celkem');
        return (r.teacher ? names.teacher(r.teacher) : t('Škola podle předmětu')) + ' · ' + (subjects.get(r.subject) || r.subject);
      }
    };
    editor.className = 'mod-disclosure';
    editor.hidden = true;
    var keys = new Set();
    list(BK.mods.get('teacherStats', [])).slice(0, 128).forEach(function (entry) {
      if (!entry || typeof entry.teacher !== 'string' || typeof entry.subject !== 'string' ||
          entry.teacher.length > 128 || entry.subject.length > 128 || (entry.teacher && !entry.subject)) return;
      var report = parseReport(entry, entry.line);
      if (report && !keys.has(report.key)) { reports.push(report); keys.add(report.key); }
    });
    function persist(next, added) {
      if (!live() || saving) return;
      saving = save.disabled = input.input.disabled = true;
      BK.mods.put('teacherStats', next.map(function (r) { return { teacher: r.teacher, subject: r.subject, line: r.line }; })).then(function (ok) {
        if (!live()) return;
        saving = save.disabled = input.input.disabled = false;
        reports = next;
        if (added) {
          input.value(''); editor.open = false;
          filters = { teacher: '', subject: '', year: '' };
          if (ok) ui.toast(t('Přidáno souhrnů: {n}', { n: added }));
        }
        draw();
      });
    }
    function add() {
      if (!live() || saving) return;
      var lines = input.value().trim().split(/\r?\n/), next = reports.slice();
      if (lines[0] === header) lines.shift();
      for (var i = 0; i < Math.max(lines.length, 1); i++) {
        var r = parseReport(pairs.get(scope), lines[i]);
        if (!r || next.length >= 128 || next.some(function (p) { return p.key === r.key; })) {
          input.setError(t('Zkontrolujte řádek {n}, počty a případné duplicity. Limit je 128 souhrnů.', { n: i + 1 }));
          input.focus(); return;
        }
        next.push(r);
      }
      persist(next, lines.length);
    }
    function remove(r) {
      if (!live() || saving) return;
      ui.dialog({ title: 'Smazat souhrn?', actions: [{ label: 'Zrušit' }, { label: 'Smazat', value: true }] }).then(function (yes) {
        if (yes && live()) persist(reports.filter(function (p) { return p !== r; }));
      });
    }
    function matches(r) {
      return (!filters.teacher || r.teacher === filters.teacher) && (!filters.subject || r.subject === filters.subject) &&
        (!filters.year || String(r.year) === filters.year);
    }
    function show() {
      if (!live()) return;
      var mine = marks.filter(matches), selected = reports.filter(matches);
      results.replaceChildren();
      if (!mine.length && !selected.length) results.append(note('Bez výsledků pro tento výběr.'));
      if (mine.length) results.append(ui.section('Jen tento účet'),
        fold(t('Jak se výsledky počítají'), h('div', { class: 'zn-study' },
          note('Každá známka se počítá jednou. Nižší známka je lepší, u bodů je lepší vyšší procento. σ je populační směrodatná odchylka.'),
          note('Odlehlé: rozdíl alespoň 2σ a 1 známka nebo 20 procentních bodů oproti alespoň 4 dalším výsledkům v předmětu za rok nebo oproti třídě v testu.'),
          note('Jen známé srážky z pozdních odevzdání a doba od odevzdání či testu do zveřejnění. Pořadí neukazuje shody.'))), ownView(mine, marks, names));
      if (selected.length) results.append(ui.section('Souhrny od vás'), note('Rozdíly popisují výsledky, ne příčinu ani významnost. Souhrny se nesčítají.'), reportView(selected, reports, marks, names, remove));
      else if (!reports.length) results.prepend(note('Škola neposkytla rozdělení známek. Přidejte souhrn, pokud ho máte.'));
    }
    function draw() {
      if (!live()) return;
      var all = marks.concat(reports);
      controls.replaceChildren();
      function filter(key, label, title, display) {
        var values = Array.from(new Set(all.map(function (r) { return String(r[key]); }).filter(Boolean)));
        if (!values.includes(filters[key])) filters[key] = '';
        if (!values.length) return;
        if (key === 'year') values.sort().reverse();
        var options = [{ value: '', label: title }].concat(values.map(function (v) { return { value: v, label: display(v), literal: true }; }));
        controls.append(ui.select({ label: label, value: filters[key], options: options,
          onChange: function (v) { filters[key] = v; show(); } }).el);
      }
      filter('teacher', 'Učitel', 'Všichni učitelé', names.teacher);
      filter('subject', 'Předmět', 'Všechny předměty', function (id) { return subjects.get(id) || id; });
      filter('year', 'Školní rok', 'Všechny roky', function (y) { return yearLabel(+y); });
      if (!pairs.has(scope)) { scope = ''; input.value(''); }
      var options = Array.from(pairs, function (p) { return { value: p[0], label: names.scope(p[1]) }; });
      pick.replaceChildren(ui.select({ label: 'Rozsah souhrnu', value: scope, options: options,
        onChange: function (v) { if (live() && pairs.has(v)) scope = v; } }).el);
      editor.hidden = false;
      show();
    }
    function update(data) {
      if (!live()) return;
      var archive = BK.mod('schoolRecords') ? BK.schoolRecords.markSets() : [];
      marks = personal(data, archive, BK.user.settingModule('Common') || {});
      subjects.clear(); pairs.clear();
      pairs.set('', { teacher: '', subject: '' });
      marks.forEach(function (m) {
        if (!subjects.has(m.subject)) subjects.set(m.subject, m.name);
        if (m.subject.length > 128 || m.teacher.length > 128) return;
        pairs.set(JSON.stringify(['', m.subject]), { subject: m.subject, teacher: '' });
        if (m.teacher) pairs.set(JSON.stringify([m.teacher, m.subject]), { subject: m.subject, teacher: m.teacher });
      });
      head.replaceChildren();
      draw();
    }
    function guard(e) {
      if (!live()) lock();
      else if (e && e.key === 'mod.schoolRecords') BK.router.refresh();
      else if (!BK.user.hasRight('Subjects', 'ShowSubjects') && teachers.size) { teachers.clear(); draw(); }
    }
    el.append(head, controls, editor, results);
    BK.events.on('setting', guard); BK.events.on('user', guard);
    if (BK.user.hasRight('Subjects', 'ShowSubjects')) {
      BK.load(BK.Q.subjects, function (catalog) {
        if (!live() || !BK.user.hasRight('Subjects', 'ShowSubjects')) return;
        teachers.clear();
        list(catalog && catalog.Subjects).forEach(function (s) {
          if (s && text(s.TeacherID) && text(s.TeacherName)) teachers.set(text(s.TeacherID), text(s.TeacherName));
        });
        if (marks.length) draw();
      });
    }
    BK.load(BK.Q.marks, update, { el: head, skeleton: 'list', error: function (err, rendered) {
      if (!live()) return;
      if (!rendered) update(null);
      head.replaceChildren(ui.errorState(err, function () { if (live()) BK.router.refresh(); }));
    } });
    return function () {
      active = false; BK.events.off('setting', guard); BK.events.off('user', guard);
      el.replaceChildren();
    };
  }

  BK.mods.add('teacherStats', 'grades', 'Statistiky učitelů', 'Porovná známky tohoto účtu. Pro srovnání tříd můžete přidat anonymní souhrny.', render, ['schoolRecords']);
})();
