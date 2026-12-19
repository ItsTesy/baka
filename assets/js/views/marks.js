(function () {
  'use strict';
  var BK = window.BK;
  var h = BK.util.h;
  var t = function (s, v) { return BK.t(s, v); };

  var EXTRA = {
    "Nástroje pro známky": { en: "Mark tools", uk: "Інструменти оцінок", vi: "Công cụ điểm" },
    "Opatření": { en: "Behaviour", uk: "Заходи", vi: "Kỷ luật" },
    "Neomluveno": { en: "Unexcused", uk: "Без поважної причини", vi: "Không phép" },
    "Tato funkce není pro váš účet dostupná.": { en: "This feature is not available for your account.", uk: "Ця функція недоступна для вашого облікового запису.", vi: "Tính năng này không khả dụng cho tài khoản của bạn." },
    "Váha: {w}": { en: "Weight: {w}", uk: "Вага: {w}", vi: "Hệ số: {w}" },
    "Vážený průměr v aplikaci": { en: "Weighted average in app", uk: "Зважене середнє в застосунку", vi: "Trung bình có trọng số trong ứng dụng" },
    "První známka: {avg}": { en: "First mark: {avg}", uk: "Перша оцінка: {avg}", vi: "Điểm đầu tiên: {avg}" },
    "Vážený průměr": { en: "Weighted average", uk: "Зважене середнє", vi: "Trung bình có trọng số" },
    "Školní průměr": { en: "School avg.", uk: "Середнє в школі", vi: "TB ở trường" },
    "Průměr v aplikaci": { en: "App avg.", uk: "У застосунку", vi: "TB trong ứng dụng" },
    "Vývoj váženého průměru v pololetí": { en: "Semester weighted average by date", uk: "Зміна зваженого середнього за семестр", vi: "Điểm trung bình có trọng số theo ngày trong học kỳ" },
    "Zobrazit hodnoty podle data": { en: "Show values by date", uk: "Показати значення за датами", vi: "Xem giá trị theo ngày" },
    "Graf vyžaduje známky alespoň ze dvou dnů.": { en: "The chart needs marks on at least two dates.", uk: "Для графіка потрібні оцінки принаймні за два дні.", vi: "Cần điểm của ít nhất hai ngày để vẽ biểu đồ." },
    "Žádné číselné známky s kladnou váhou.": { en: "No numeric marks with positive weights.", uk: "Немає числових оцінок із додатною вагою.", vi: "Chưa có điểm số có trọng số dương." },
    "Cílový průměr": { en: "Target average", uk: "Цільове середнє", vi: "Điểm trung bình mục tiêu" },
    "Můžete uložit až 128 cílů.": { en: "You can save up to 128 goals.", uk: "Можна зберегти до 128 цілей.", vi: "Bạn có thể lưu tối đa 128 mục tiêu." },
    "Cíl splněn": { en: "Goal met", uk: "Мети досягнуто", vi: "Đã đạt mục tiêu" },
    "Snižte průměr o {n} na {goal}.": { en: "Lower your average by {n} to reach {goal}.", uk: "Знизьте середній бал на {n}, щоб досягти {goal}.", vi: "Giảm điểm trung bình đi {n} để đạt {goal}." },
    "Zadejte průměr od 1 do 5, nejvýše dvě desetinná místa.": { en: "Enter an average from 1 to 5 with up to two decimals.", uk: "Введіть середнє від 1 до 5, до двох знаків після коми.", vi: "Nhập điểm trung bình từ 1 đến 5, tối đa hai chữ số thập phân." },
    "Historie změn známek": { en: "Mark history", uk: "Історія змін оцінок", vi: "Lịch sử thay đổi điểm" },
    "Přidáno": { en: "Added", uk: "Додано", vi: "Đã thêm" },
    "Odebráno": { en: "Removed", uk: "Вилучено", vi: "Đã xóa" },
    "Vymazat historii známek?": { en: "Clear mark history?", uk: "Очистити історію оцінок?", vi: "Xóa lịch sử điểm?" },
    "Vymazat historii": { en: "Clear history", uk: "Очистити історію", vi: "Xóa lịch sử" },
    "Při první aktualizaci se uloží výchozí stav.": { en: "The first refresh sets a baseline.", uk: "Перше оновлення зберігає початковий стан.", vi: "Lần cập nhật đầu sẽ lưu dữ liệu ban đầu." },
    "Zatím žádné změny známek.": { en: "No mark changes yet.", uk: "Змін оцінок поки немає.", vi: "Chưa có thay đổi điểm." },
    "Aplikace porovnává úplné aktualizace na tomto zařízení. Změny mezi nimi nemusí zachytit.": { en: "The app compares complete updates on this device. It can miss changes between updates.", uk: "Застосунок порівнює повні оновлення на цьому пристрої. Зміни між ними можуть залишитися непоміченими.", vi: "Ứng dụng so sánh các lần cập nhật đầy đủ trên thiết bị này. Có thể bỏ sót thay đổi giữa các lần cập nhật." },
    "Zjištěno": { en: "Observed", uk: "Виявлено", vi: "Phát hiện" },
    "Před úpravou": { en: "Before edit", uk: "До зміни", vi: "Trước khi sửa" },
    "Čas úpravy ze školy": { en: "School edit time", uk: "Час зміни за даними школи", vi: "Thời gian sửa do trường cung cấp" },
    "Upravil(a)": { en: "Edited by", uk: "Редактор", vi: "Người sửa" },
    "Starší změny": { en: "Older changes", uk: "Попередні зміни", vi: "Thay đổi cũ hơn" },
    "Výpočet známky": { en: "Grade calculator", uk: "Розрахунок оцінки", vi: "Tính điểm" },
    "Pouze známky tohoto účtu. Škola může používat jiná pravidla.": { en: "Only this account’s marks are included. The school may use different rules.", uk: "Лише оцінки цього облікового запису. Школа може застосовувати інші правила.", vi: "Chỉ gồm điểm của tài khoản này. Trường có thể dùng quy tắc khác." },
    "Známky a body počítáme zvlášť.": { en: "Marks and points are calculated separately.", uk: "Оцінки й бали рахуємо окремо.", vi: "Điểm theo thang và điểm tích lũy được tính riêng." },
    "Součet (známka × váha) ÷ součet vah. Mínus přidá 0,5.": { en: "Sum of (mark × weight) ÷ total weight. A minus adds 0.5.", uk: "Сума (оцінка × вага) ÷ сума ваг. Мінус додає 0,5.", vi: "Tổng (điểm × hệ số) ÷ tổng hệ số. Dấu trừ cộng thêm 0,5." },
    "100 × součet (body × váha) ÷ součet (maximum × váha).": { en: "100 × sum of (points × weight) ÷ sum of (maximum × weight).", uk: "100 × сума (бали × вага) ÷ сума (максимум × вага).", vi: "100 × tổng (điểm × hệ số) ÷ tổng (điểm tối đa × hệ số)." },
    "Chybějící váha se počítá jako 1. Mimo výpočet: {n}": { en: "Missing weights count as 1. Excluded marks: {n}", uk: "Відсутню вагу рахуємо як 1. Виключено оцінок: {n}", vi: "Nếu thiếu hệ số, dùng 1. Số điểm bị loại: {n}" },
    "Konečná známka školy": { en: "School final mark", uk: "Підсумкова оцінка школи", vi: "Điểm cuối kỳ của trường" },
    "Rozdíl oproti škole": { en: "App minus school", uk: "Застосунок мінус школа", vi: "Ứng dụng trừ trường" },
    "Rozdíl v procentních bodech": { en: "App minus school (percentage points)", uk: "Різниця у відсоткових пунктах", vi: "Chênh lệch theo điểm phần trăm" },
    "Odhad minus konečná známka": { en: "Estimate minus school final", uk: "Прогноз мінус підсумкова оцінка", vi: "Ước tính trừ điểm cuối kỳ" },
    "Zaokrouhlení výsledku": { en: "Round the result", uk: "Округлення результату", vi: "Làm tròn kết quả" },
    "Bez zaokrouhlení": { en: "No rounding", uk: "Без округлення", vi: "Không làm tròn" },
    "Na celé číslo": { en: "Nearest whole number", uk: "До цілого", vi: "Đến số nguyên gần nhất" },
    "Na desetiny": { en: "Nearest tenth", uk: "До десятих", vi: "Đến một chữ số thập phân" },
    "Na setiny": { en: "Nearest hundredth", uk: "До сотих", vi: "Đến hai chữ số thập phân" },
    "Při shodě nahoru. Cíl se porovnává až po zaokrouhlení.": { en: "Ties round up. The target applies after rounding.", uk: "На половині округлюємо вгору. Ціль порівнюємо після округлення.", vi: "Nếu ở chính giữa thì làm tròn lên. So sánh với mục tiêu sau khi làm tròn." },
    "Odhad podle vašeho pravidla": { en: "Estimate with your rule", uk: "Оцінка за вашим правилом", vi: "Ước tính theo quy tắc của bạn" },
    "Váhy a vliv známek": { en: "Weights and impact", uk: "Ваги та вплив оцінок", vi: "Hệ số và ảnh hưởng của điểm" },
    "Vývoj bodů v pololetí (%)": { en: "Semester points by date (%)", uk: "Зміна балів за семестр (%)", vi: "Điểm theo ngày trong học kỳ (%)" },
    "Zbývající práce": { en: "Remaining work", uk: "Решта робіт", vi: "Bài còn lại" },
    "Zbývající váha celkem": { en: "Total remaining weight", uk: "Загальна вага решти робіт", vi: "Tổng hệ số còn lại" },
    "Zbývající maximum": { en: "Remaining points available", uk: "Залишок можливих балів", vi: "Điểm tối đa còn lại" },
    "Váha zbývajících bodů": { en: "Weight per remaining point", uk: "Вага кожного наступного бала", vi: "Hệ số mỗi điểm còn lại" },
    "Cíl (%)": { en: "Target (%)", uk: "Ціль (%)", vi: "Mục tiêu (%)" },
    "Odhad získaných bodů": { en: "Expected points earned", uk: "Очікувані бали", vi: "Điểm dự kiến" },
    "Odhad dalšího průměru": { en: "Expected average on remaining work", uk: "Очікуване середнє за решту робіт", vi: "Điểm trung bình dự kiến cho bài còn lại" },
    "Zadejte kladnou hodnotu, nejvýše dvě desetinná místa.": { en: "Enter a positive number with up to two decimals.", uk: "Введіть додатне число з не більш ніж двома десятковими знаками.", vi: "Nhập số dương với tối đa hai chữ số thập phân." },
    "Zadejte 0 až {max}, nejvýše dvě desetinná místa.": { en: "Enter 0 to {max} with up to two decimals.", uk: "Введіть від 0 до {max}, до двох знаків після коми.", vi: "Nhập từ 0 đến {max} với tối đa hai chữ số thập phân." },
    "Potřebujete alespoň {n} z {max} bodů ({pct} %).": { en: "You need at least {n} of {max} points ({pct}%).", uk: "Потрібно щонайменше {n} з {max} балів ({pct} %).", vi: "Bạn cần ít nhất {n} trên {max} điểm ({pct}%)." },
    "Průměr zbývající práce nejvýše {n} (na setiny).": { en: "Remaining average at most {n} (in hundredths).", uk: "Середнє за решту робіт не вище {n} (до сотих).", vi: "Điểm trung bình phần còn lại tối đa {n} (đến hai chữ số thập phân)." },
    "Při jedné další známce nejhůře {n}.": { en: "For one remaining mark: {n} or better.", uk: "Якщо залишилась одна оцінка: {n} або краще.", vi: "Nếu chỉ còn một điểm: {n} hoặc tốt hơn." },
    "S touto váhou už cíle nelze dosáhnout.": { en: "The target is out of reach with this weight.", uk: "З цією вагою мета недосяжна.", vi: "Không thể đạt mục tiêu với hệ số này." },
    "Možné výsledky": { en: "Possible outcomes", uk: "Можливі результати", vi: "Kết quả có thể đạt" },
    "Váš odhad": { en: "Your estimate", uk: "Ваш прогноз", vi: "Ước tính của bạn" },
    "Souvislost s dalšími předměty": { en: "Correlation with other subjects", uk: "Кореляція з іншими предметами", vi: "Tương quan với các môn khác" },
    "Pearsonovo r z týdenních průměrů stejného typu. Kladné r znamená podobný pohyb, záporné opačný. Neurčuje příčinu.": { en: "Pearson’s r compares weekly averages on the same scale. Positive means they move together, negative means opposite directions. It does not show cause.", uk: "Коефіцієнт Пірсона порівнює тижневі середні за однією шкалою. Додатний означає спільний напрямок, від’ємний протилежний. Причину він не показує.", vi: "Hệ số Pearson so sánh trung bình tuần cùng thang điểm. Số dương là cùng chiều, số âm là ngược chiều. Không cho biết nguyên nhân." },
    "Je potřeba alespoň 5 společných týdnů s proměnlivými výsledky.": { en: "Both subjects need varying results over at least 5 shared weeks.", uk: "Потрібні різні результати з обох предметів щонайменше за 5 спільних тижнів.", vi: "Cần kết quả thay đổi ở cả hai môn trong ít nhất 5 tuần chung." },
    "Společné týdny: {n}": { en: "Shared weeks: {n}", uk: "Спільних тижнів: {n}", vi: "Số tuần chung: {n}" },
    "Skryto v režimu pro snímky obrazovky.": { en: "Hidden in screenshot mode.", uk: "Приховано в режимі знімків екрана.", vi: "Đã ẩn trong chế độ chụp màn hình." },
    "Upraveno": { en: "Edited", uk: "Змінено", vi: "Đã chỉnh sửa" },
    "Přepočet na známku": { en: "Converted to mark", uk: "Перерахунок на оцінку", vi: "Quy đổi sang điểm" },
    "Pořadí ve třídě": { en: "Class rank", uk: "Місце в класі", vi: "Thứ hạng trong lớp" },
    "Datum známky je mimo platné období": { en: "The mark date is outside the valid period", uk: "Дата оцінки поза дійсним періодом", vi: "Ngày của điểm nằm ngoài kỳ hợp lệ" },
    "Podepsáno {date}": { en: "Signed {date}", uk: "Підписано {date}", vi: "Đã ký {date}" },
    "Jen nepodepsané známky": { en: "Unsigned marks only", uk: "Лише непідписані оцінки", vi: "Chỉ điểm chưa ký" },
    "Nepodepsané známky": { en: "Unsigned marks", uk: "Непідписані оцінки", vi: "Điểm chưa ký" },
    "Offline": { en: "Offline", uk: "Офлайн", vi: "Ngoại tuyến" },
    "Nové známky": { en: "New marks", uk: "Нові оцінки", vi: "Điểm mới" },
    "Známky bez spoilerů": { en: "Grade spoilers", uk: "Оцінки без спойлерів", vi: "Ẩn điểm mới" },
    "Odhalit známku": { en: "Reveal mark", uk: "Показати оцінку", vi: "Hiện điểm" },
    "Skrytá známka": { en: "Hidden mark", uk: "Прихована оцінка", vi: "Điểm đã ẩn" },
    "Nejdřív v předmětu odhalte skryté známky.": { en: "Reveal the hidden marks in this subject first.", uk: "Спочатку відкрийте приховані оцінки з цього предмета.", vi: "Hãy hiện các điểm đã ẩn của môn này trước." },
    "Před podpisem odhalte všechny nepodepsané známky.": { en: "Reveal all unsigned marks before signing.", uk: "Перед підписанням відкрийте всі непідписані оцінки.", vi: "Hãy hiện tất cả điểm chưa ký trước khi ký." },
    "Při prvním načtení skryjeme jen známky, které škola označila jako nové a v aplikaci jste je ještě neviděli.": { en: "On the first load, only marks flagged as new by the school and not yet seen in the app are hidden.", uk: "Під час першого завантаження сховаємо лише ті оцінки, які школа позначила як нові і які ви ще не бачили в застосунку.", vi: "Lần tải đầu chỉ ẩn điểm trường đánh dấu là mới và bạn chưa xem trong ứng dụng." },
    "Zadejte body a maximum": { en: "Enter points and maximum", uk: "Введіть бали та максимум", vi: "Nhập số điểm và điểm tối đa" },
    "Odebrat": { en: "Remove", uk: "Вилучити", vi: "Gỡ bỏ" },
    "Obnovit": { en: "Reset", uk: "Скинути", vi: "Đặt lại" },
    "Cíl splněn. Ještě můžete dostat:": { en: "Goal met. You can still get:", uk: "Мету досягнуто. Ще можете отримати:", vi: "Đã đạt mục tiêu. Bạn vẫn có thể nhận:" },
    "Kolik známek s váhou {w} potřebujete:": { en: "How many marks with weight {w} you need:", uk: "Скільки оцінок з вагою {w} вам потрібно:", vi: "Số điểm với hệ số {w} bạn cần:" },
    "více než 50×": { en: "more than 50×", uk: "понад 50×", vi: "hơn 50×" },
    "ani jednu": { en: "not a single one", uk: "жодної", vi: "không điểm nào" },
    "Váha dalších známek": { en: "Weight of next marks", uk: "Вага наступних оцінок", vi: "Hệ số của các điểm tiếp theo" },
    "Cíl": { en: "Goal", uk: "Мета", vi: "Mục tiêu" },
    "Ročník: {g}": { en: "Grade: {g}", uk: "Клас: {g}", vi: "Khối: {g}" },
    "Pololetí {s}": { en: "Semester {s}", uk: "Семестр {s}", vi: "Học kỳ {s}" },
    "{s}. pol.": { en: "S{s}", uk: "{s} сем.", vi: "HK{s}" },
    "Neuzavřeno": { en: "Not closed", uk: "Не закрито", vi: "Chưa đóng" },
    "Opakovaný ročník": { en: "Repeated grade", uk: "Повторний рік навчання", vi: "Học lại lớp" }
  };
  var DICT = BK.I18N_DICT = BK.I18N_DICT || {};
  Object.keys(EXTRA).forEach(function (k) { if (!DICT[k]) DICT[k] = EXTRA[k]; });

  var MARK_VALUES = ['1', '1-', '2', '2-', '3', '3-', '4', '4-', '5'];
  var MARK_CHOICES = MARK_VALUES.slice().sort(function (a, b) { return a.length - b.length; });
  var WEIGHTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  var NUM = { '1': 1, '1-': 1.5, '2': 2, '2-': 2.5, '3': 3, '3-': 3.5, '4': 4, '4-': 4.5, '5': 5 };
  var TABS = ['by-date', 'by-subject', 'predictor'];

  function str(v) { return v === undefined || v === null ? '' : String(v); }
  function trim(v) { return str(v).trim(); }
  function yes(v) { return v === true || v === 'True' || v === 'true'; }
  function dec(n, d) { return n.toFixed(d === undefined ? 2 : d).replace('.', ','); }

  function locked(el) {
    el.textContent = '';
    el.appendChild(BK.ui.empty('lock', t('Tato funkce není pro váš účet dostupná.')));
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

  function subjectPrefs(id) {
    var all = BK.setting('subjects', {}) || {};
    return all[id] || all[trim(id)] || null;
  }

  function subjectName(subj) {
    var p = subjectPrefs(subj.Id);
    return (p && trim(p.nick)) || trim(subj.Name) || trim(subj.Abbrev);
  }

  function unsigned(m) {
    return m.MarkConfirmationState === 'Unconfirmed' || m.MarkConfirmationState === 'UnconfirmedAfterChange';
  }

  function markLabel(m) {
    var mt = trim(m.MarkText);
    if (yes(m.IsPoints)) {
      var pt = trim(m.PointsText);
      if (pt) return pt;
      if (mt) return m.MaxPoints ? mt + '/' + m.MaxPoints : mt;
    }
    if (mt) return mt;
    if (trim(m.VerbalEvaluation)) return 'S';
    return '?';
  }

  function numericGrade(text) {
    if (typeof text !== 'number' && typeof text !== 'string') return null;
    var v = NUM[trim(text).replace(/(?:[.,]5|[\u2013\u2212])$/, '-')];
    return typeof v === 'number' ? v : null;
  }

  function gradeStyle(text) {
    if (!BK.mod('gradeColors')) return null;
    var v = numericGrade(text);
    return v ? { color: 'var(--zn-grade-' + Math.floor(v) + ')' } : null;
  }

  function markStyle(m) {
    var mt = yes(m.IsPoints) ? m.CalculatedMarkText : m.MarkText;
    var style = gradeStyle(mt);
    if (style) return style;
    var c = trim(mt).charAt(0);
    var tone = c === 'N' ? '--mark-5' : c >= '1' && c <= '5' ? '--mark-' + c : '--accent';
    return { color: m.IsNew ? 'var(--zn-new, var(--danger))' : 'var(--zn-mark, var(' + tone + '))' };
  }

  function newLabel(m) {
    return m.IsNew ? h('span', { class: 'zn-fresh' }, t('Nová')) : null;
  }

  function markValue(m, cls) {
    var label = markLabel(m);
    return h('span', {
      class: 'zn-val' + (label.length > 3 ? ' long' : '') + (cls ? ' ' + cls : ''),
      style: markStyle(m),
      'aria-label': m.IsNew ? t('Nová známka') + ': ' + label : null
    }, label);
  }

  function weightText(m) {
    if (m.Weight === null || m.Weight === undefined || yes(m.IsPoints)) return '';
    return t('Váha: {w}', { w: m.Weight });
  }

  function decimal(value) {
    if (typeof value !== 'number' && typeof value !== 'string') return null;
    var text = trim(value).replace(',', '.');
    return /^\d{1,9}(?:\.\d{1,6})?$/.test(text) ? Number(text) : null;
  }

  function isPointScore(m, pointsOnly) {
    return yes(m.IsPoints) || (m.IsPoints == null && (pointsOnly || !!trim(m.PointsText)));
  }

  function score(m, points, pointsOnly) {
    if (!m || !!points !== isPointScore(m, pointsOnly)) return null;
    var weight = m.Weight == null ? 1 : decimal(m.Weight);
    if (!(weight > 0)) return null;
    if (!points) {
      var mark = numericGrade(m.MarkText);
      return mark && { got: mark, max: 1, weight: weight };
    }
    var parts = trim(m.PointsText).split('/');
    var max = decimal(m.MaxPoints);
    if (parts.length === 2) {
      var total = decimal(parts[1]);
      if (!total || (trim(m.MaxPoints) && max !== total)) return null;
      max = total;
    }
    var got = decimal(trim(m.PointsText) ? parts[0] : m.MarkText);
    if (parts.length > 2 || got === null || !max || got > max) return null;
    return { got: got, max: max, weight: weight };
  }

  function studyAverage(marks, points, onMark, pointsOnly) {
    var sum = 0, weight = 0, factor = points ? 100 : 1;
    // marks arrive newest first; impacts run forward in time
    for (var i = marks.length - 1; i >= 0; i--) {
      var m = marks[i], part = score(m, points, pointsOnly);
      if (!part) continue;
      var before = onMark && weight ? factor * sum / weight : null;
      sum += part.got * part.weight;
      weight += part.max * part.weight;
      if (onMark) onMark(m, before, factor * sum / weight, part);
    }
    var value = weight ? factor * sum / weight : null;
    return weight ? { value: value, text: dec(value) + (points ? ' %' : ''), sum: sum, weight: weight } : null;
  }

  BK.gradeMath = {
    numeric: numericGrade,
    weighted: function (marks) { return Array.isArray(marks) ? studyAverage(marks, false) : null; }
  };

  function canReadMarks() {
    return BK.profile && BK.user.data && BK.user.hasRight('Marks', 'ShowMarks') && (BK.user.isStudent() || BK.user.isParent());
  }

  function studiesEnabled(id) {
    return BK.mod(id) && !BK.mod('privacy') && canReadMarks();
  }

  function spoilersEnabled() {
    return BK.mod('gradeSpoilers') && BK.mods && canReadMarks();
  }

  function hidden(book, sid, m) {
    var row = book && book['s:' + sid];
    if (!m) return !!row && Object.values(row).includes(true);
    var value = row && row['m:' + recordId(m.Id)];
    if (typeof value === 'boolean') return value;
    if (!yes(m.IsNew)) return false;
    if (book && book.baseline) return true;
    var seen = BK.setting('marks.seen', []);
    return !Array.isArray(seen) || !seen.some(function (id) { return str(id) === str(m.Id); });
  }

  BK.gradeHidden = function (sid, mark) {
    return !!spoilersEnabled() && hidden(BK.mods.get('gradeSpoilers', null), sid, mark);
  };

  // Keep the first decision for each ID. Opening Marks clears the badge independently,
  // and a later response may no longer include the school's IsNew flag.
  function observeMarks(data) {
    if (!spoilersEnabled()) return null;
    var book = BK.mods.get('gradeSpoilers', null) || {};
    if (!data || !Array.isArray(data.Subjects)) return book;
    var next, seen;
    var complete = data.Subjects.length && !partial(data) && !(data.SubjectsCount > data.Subjects.length);
    data.Subjects.forEach(function (s) {
      if (!s || !s.Subject || !recordId(s.Subject.Id) || !Array.isArray(s.Marks)) {
        complete = false;
        return;
      }
      if (partial(s) || s.MarksCount > s.Marks.length || s.TotalCount > s.Marks.length) complete = false;
      var sid = 's:' + s.Subject.Id, row = book[sid], updated;
      s.Marks.forEach(function (m) {
        var id = m && recordId(m.Id);
        if (!id || (row && typeof row['m:' + id] === 'boolean')) return;
        if (!updated) updated = Object.assign({}, row);
        if (!book.baseline && !seen) {
          var ids = BK.setting('marks.seen', []);
          seen = new Set(Array.isArray(ids) ? ids.map(str) : []);
        }
        updated['m:' + id] = !!book.baseline || (yes(m.IsNew) && !seen.has(id));
      });
      if (updated) {
        if (!next) next = Object.assign({}, book);
        next[sid] = updated;
      }
    });
    if (complete && !book.baseline) {
      if (!next) next = Object.assign({}, book);
      next.baseline = true;
    }
    if (next) BK.mods.put('gradeSpoilers', next);
    return next || book;
  }

  var cachedSession;
  function cachedBaseline() {
    if (!spoilersEnabled() || !BK.api.peek) return;
    var session = cachedSession = BK.session, pid = BK.profile.id, spec = BK.Q.marks;
    BK.api.peek(spec.method, spec.path, spec.body).then(function (r) {
      if (r && session === BK.session && BK.profile && pid === BK.profile.id) observeMarks(r.data);
    });
  }

  function model(data, revealed) {
    var book = observeMarks(data);
    var weighted = studiesEnabled('weightedAverage');
    var impact = studiesEnabled('gradeImpact');
    var goals = studiesEnabled('subjectGoals');
    var subjects = [];
    var all = [];
    (data && Array.isArray(data.Subjects) ? data.Subjects : []).forEach(function (s) {
      if (!s) return;
      var subj = s.Subject || {};
      var marks = Array.isArray(s.Marks) ? s.Marks.filter(Boolean).sort(byDate) : [];
      var item = {
        id: str(subj.Id),
        subject: subj,
        name: subjectName(subj),
        avg: trim(s.AverageText),
        temp: trim(s.TemporaryMark),
        tempNote: trim(s.TemporaryMarkNote),
        note: trim(s.SubjectNote),
        pointsOnly: yes(s.PointsOnly),
        predict: s.MarkPredictionEnabled !== false,
        marks: marks
      };
      if (book) marks.forEach(function (m) {
        if (!(revealed && revealed.has(m)) && hidden(book, item.id, m)) {
          if (!item.hidden) item.hidden = new Set();
          item.hidden.add(m);
        }
      });
      if (item.hidden) {
        item.avg = item.temp = item.tempNote = item.note = '';
      } else if (!item.pointsOnly) {
        if (impact) item.impact = new Map();
        if (impact || goals) {
          item.local = studyAverage(marks, false, function (m, before, after) {
            if (!impact) return;
            item.impact.set(m, { before: before, after: after });
          });
        }
        if (weighted) item.weighted = impact || goals ? item.local : studyAverage(marks, false);
      }
      subjects.push(item);
      marks.forEach(function (m) { all.push({ m: m, s: item }); });
    });
    all.sort(function (a, b) { return byDate(a.m, b.m); });
    return { subjects: subjects, all: all };
  }

  function byDate(a, b) {
    var da = str(a.MarkDate);
    var db = str(b.MarkDate);
    if (da !== db) return da < db ? 1 : -1;
    var ea = str(a.EditDate);
    var eb = str(b.EditDate);
    return ea === eb ? 0 : (ea < eb ? 1 : -1);
  }

  function impactLine(s, m, labelled) {
    var change = s.impact && s.impact.get(m);
    if (!change) return null;
    if (change.before === null) return h('span', { class: 'zn-impact' }, t('První známka: {avg}', { avg: dec(change.after) }));
    var diff = Math.round((change.after - change.before) * 100) / 100;
    return h('span', { class: 'zn-impact' },
      !labelled ? h('span', { class: 'zn-impact-label' }, t('Vážený průměr') + ': ') : null,
      h('span', null, dec(change.before) + ' → ' + dec(change.after) + ' '),
      h('b', { class: 'zn-delta' + (diff < 0 ? ' better' : diff > 0 ? ' worse' : '') },
        (diff < 0 ? '−' : diff > 0 ? '+' : '') + dec(Math.abs(diff))));
  }

  function validMarkDate(m) {
    var day = str(m.MarkDate).slice(0, 10);
    var d = BK.util.parseDay(day);
    return !yes(m.IsInvalidDate) && d && isFinite(d.getTime()) && BK.util.isoDate(d) === day;
  }

  function trend(s, asPoints) {
    var points = [];
    studyAverage(s.marks.filter(validMarkDate), asPoints, function (m, before, avg) {
      var day = m.MarkDate.slice(0, 10);
      var prev = points[points.length - 1];
      if (prev && prev.day === day) prev.avg = avg;
      else points.push({ day: day, stamp: Date.parse(day), avg: avg });
    }, s.pointsOnly);
    var title = t(asPoints ? 'Vývoj bodů v pololetí (%)' : 'Vývoj váženého průměru v pololetí');
    var fig = h('figure', { class: 'zn-trend' }, h('figcaption', null, title));
    if (points.length < 2) {
      fig.appendChild(h('span', null, t('Graf vyžaduje známky alespoň ze dvou dnů.')));
      return fig;
    }
    var first = points[0], last = points[points.length - 1];
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    var line = document.createElementNS(svg.namespaceURI, 'polyline');
    svg.appendChild(line);
    var plot = h('div', { class: 'zn-line', 'aria-hidden': 'true' }, svg);
    var middle;
    line.setAttribute('points', points.map(function (p) {
      p.x = 100 * (p.stamp - first.stamp) / (last.stamp - first.stamp);
      p.date = BK.util.fmtDate(p.day, false);
      var y = asPoints ? 100 - p.avg : 25 * (p.avg - 1);
      plot.appendChild(h('span', { class: 'zn-point', style: { left: p.x + '%', top: y + '%' } }));
      if (p !== first && p !== last && (!middle || Math.abs(p.x - 50) < Math.abs(middle.x - 50))) middle = p;
      return p.x.toFixed(2) + ',' + y.toFixed(2);
    }).join(' '));
    function tick(p) {
      return h('span', null, h('time', { datetime: p.day }, p.date), ' ', h('b', null, dec(p.avg)));
    }
    fig.appendChild(h('div', { class: 'zn-plot' },
      h('div', { class: 'zn-scale', 'aria-hidden': 'true' }, (asPoints ? [100, 75, 50, 25, 0] : [1, 2, 3, 4, 5]).map(function (n) { return h('span', null, n); })),
      plot,
      h('div', { class: 'zn-endpoints', style: middle ? {
        gridTemplateColumns: 'minmax(28%, ' + middle.x + 'fr) auto minmax(28%, ' + (100 - middle.x) + 'fr)'
      } : null }, tick(first), middle ? tick(middle) : null, tick(last))));
    fig.appendChild(h('details', null, h('summary', null, t('Zobrazit hodnoty podle data')),
      h('ol', null, points.map(function (p) { return h('li', null, p.date + ': ' + dec(p.avg)); }))));
    return fig;
  }

  function goalFor(s) {
    return BK.mods.get('subjectGoals', {})['s:' + s.id];
  }

  function goalStatus(s) {
    var goal = goalFor(s);
    var gap = s.local && s.local.value - goal;
    return h('span', { class: 'zn-goal-progress' },
      !s.local ? t('Cíl') + ': ' + dec(goal) + ' · ' + t('Žádné číselné známky s kladnou váhou.') :
        gap <= 1e-10 ? t('Cíl splněn') + ': ' + dec(goal) :
          t('Snižte průměr o {n} na {goal}.', { n: gap < .01 ? '< 0,01' : dec(gap), goal: dec(goal) }));
  }

  function goalForm(s, redraw) {
    var session = BK.session, token = BK.router.token();
    var goal = goalFor(s);
    var field = BK.ui.field({ label: 'Cílový průměr', inputmode: 'decimal', value: goal ? dec(goal) : '', onEnter: save });
    function update(value) {
      if (session !== BK.session || token !== BK.router.token() || !studiesEnabled('subjectGoals')) return;
      var goals = Object.assign(Object.create(null), BK.mods.get('subjectGoals', {}));
      var key = 's:' + s.id;
      if (value) goals[key] = value;
      else delete goals[key];
      var count = Object.keys(goals).length;
      if (count > 128) {
        field.setError(t('Můžete uložit až 128 cílů.'));
        return;
      }
      BK.mods.put('subjectGoals', count ? goals : null);
      redraw();
    }
    function save() {
      var v = trim(field.value()).replace(',', '.');
      if (!/^[1-5](?:\.\d{1,2})?$/.test(v) || Number(v) > 5) {
        field.setError(t('Zadejte průměr od 1 do 5, nejvýše dvě desetinná místa.'));
        field.focus();
        return;
      }
      update(Number(v));
    }
    return h('div', { class: 'zn-goal-form' },
      h('span', null, t('Vážený průměr v aplikaci') + ': ' + (s.local ? s.local.text : t('Žádné číselné známky s kladnou váhou.'))),
      field.el,
      h('div', { class: 'zn-goal-actions' },
        BK.ui.button({ label: 'Uložit', onClick: save }),
        goal ? BK.ui.button({ label: 'Odebrat', kind: 'secondary', onClick: function () { update(null); } }) : null));
  }

  function marksButton() {
    return BK.ui.button({ label: 'Známky', kind: 'secondary', block: true, onClick: function () { BK.go('#/znamky?tab=by-subject'); } });
  }

  function schoolFinal(certificates, data, subject) {
    var common = BK.user.settingModule('Common') || {};
    var year = common.ActualSchoolYear || {};
    var key = trim(data.SchoolYear || year.Id || year.Name);
    var semester = trim(data.SemesterId || currentSemesterId());
    if (!key || !semester || !Array.isArray(certificates)) return '';
    var matching = certificates.filter(function (term) {
      return term && trim(term.SchoolYear) === key && trim(term.Semester) === semester;
    });
    if (matching.length !== 1 || (matching[0].Closed != null && !yes(matching[0].Closed)) ||
        !Array.isArray(matching[0].FinalMarks)) return '';
    var marks = matching[0].FinalMarks.filter(function (m) {
      return m && trim(m.SubjectId) === trim(subject.id) && !yes(m.IsTemporary);
    });
    return marks.length === 1 ? trim(marks[0].MarkText) : '';
  }

  function weekly(subject, points) {
    var weeks = new Map();
    subject.marks.forEach(function (m) {
      if (!validMarkDate(m)) return;
      var part = score(m, points, subject.pointsOnly);
      if (!part) return;
      var key = BK.util.isoDate(BK.util.mondayOf(m.MarkDate));
      var w = weeks.get(key);
      if (!w) weeks.set(key, w = { sum: 0, weight: 0 });
      w.sum += part.got * part.weight;
      w.weight += part.max * part.weight;
    });
    return weeks;
  }

  function correlations(subject, subjects, points) {
    var weeks = weekly(subject, points);
    var box = h('div', { class: 'zn-change' }, h('strong', null, t('Souvislost s dalšími předměty')),
      h('span', null, t('Pearsonovo r z týdenních průměrů stejného typu. Kladné r znamená podobný pohyb, záporné opačný. Neurčuje příčinu.')));
    var found = false;
    if (weeks.size >= 5) subjects.forEach(function (other) {
      if (subject === other || other.hidden || (!points && other.pointsOnly)) return;
      var n = 0, x = 0, y = 0, xx = 0, yy = 0, xy = 0;
      weekly(other, points).forEach(function (b, week) {
        var a = weeks.get(week);
        if (!a) return;
        var dx = a.sum / a.weight - x, dy = b.sum / b.weight - y;
        n++;
        x += dx / n;
        y += dy / n;
        xx += dx * dx * (n - 1) / n;
        yy += dy * dy * (n - 1) / n;
        xy += dx * dy * (n - 1) / n;
      });
      if (n < 5 || xx < 1e-20 || yy < 1e-20) return;
      found = true;
      box.appendChild(h('div', { class: 'zn-change' }, h('b', null, other.name + ' · r = ' + dec(xy / Math.sqrt(xx * yy))),
        t('Společné týdny: {n}', { n: n })));
    });
    if (!found) box.appendChild(h('span', null, t('Je potřeba alespoň 5 společných týdnů s proměnlivými výsledky.')));
    return box;
  }

  function compact(n) {
    return String(n && Math.abs(n) < .000001 ? n.toExponential(3) : Number(n.toFixed(6))).replace('.', ',');
  }

  function gradeLab(box, s, list, active) {
    var hasPoints = s.pointsOnly || s.marks.some(function (m) { return isPointScore(m); });
    var hasMarks = !s.pointsOnly && s.marks.some(function (m) { return !isPointScore(m); });
    var points = hasPoints && !hasMarks;
    var finalMark, compareFinal;
    var panel = h('div', { class: 'zn-study zn-lab' });
    var finalRow = h('div', { class: 'zn-lab-final', role: 'status' });
    box.appendChild(h('span', null, t('Pouze známky tohoto účtu. Škola může používat jiná pravidla.')));
    if (s.avg) box.appendChild(h('strong', null, t('Školní průměr') + ': ' + s.avg));
    box.appendChild(finalRow);
    if (hasPoints && hasMarks) {
      box.appendChild(h('span', null, t('Známky a body počítáme zvlášť.')));
      box.appendChild(BK.ui.select({ label: 'Výpočet známky', value: points,
        options: [{ value: false, label: 'Známky' }, { value: true, label: 'Body' }],
        onChange: function (v) { if (active()) { points = v; draw(); } } }).el);
    }
    box.appendChild(panel);
    draw();
    return function (value) {
      finalMark = numericGrade(value);
      finalRow.textContent = value ? t('Konečná známka školy') + ': ' + value : '';
      if (compareFinal) compareFinal();
    };

    function draw() {
      panel.textContent = '';
      compareFinal = null;
      var breakdown = h('details', null, h('summary', null, t('Váhy a vliv známek')));
      // use exact decimal products for ties and for the last attainable hundredth
      function units(n) { return BigInt(n.toFixed(6).replace('.', '')); }
      var sum = BigInt(0), weight = BigInt(0), included = 0;
      var suffix = points ? ' %' : '';
      var local = studyAverage(s.marks, points, function (mark, before, after, part) {
        included++;
        sum += units(part.got) * units(part.weight);
        weight += units(part.max) * units(part.weight);
        var label = compact(part.got) + (points ? '/' + compact(part.max) : '') + ' × ' + compact(part.weight);
        breakdown.appendChild(h('div', { class: 'zn-change' },
          h('span', null, [BK.util.fmtDate(mark.MarkDate), trim(mark.Caption)].filter(Boolean).join(' · ')),
          h('b', null, label), h('span', null, (before === null ? '' : dec(before) + suffix + ' → ') + dec(after) + suffix)));
      }, s.pointsOnly);
      panel.appendChild(h('span', null, t(points ? '100 × součet (body × váha) ÷ součet (maximum × váha).' :
        'Součet (známka × váha) ÷ součet vah. Mínus přidá 0,5.')));
      panel.appendChild(h('span', null, t('Chybějící váha se počítá jako 1. Mimo výpočet: {n}', { n: s.marks.length - included })));
      if (!local) {
        panel.appendChild(BK.ui.empty('mark-1', t(points ? 'Žádné známky k zobrazení' : 'Žádné číselné známky s kladnou váhou.')));
        return;
      }
      var factor = points ? 100 : 1;
      panel.appendChild(h('strong', { class: 'zn-lab-average' }, t('Průměr v aplikaci') + ': ' +
        (points ? '100 × ' : '') + compact(local.sum) + ' ÷ ' + compact(local.weight) + ' ≈ ' + compact(local.value) + suffix));
      var school = points ? (/%$/.test(s.avg) ? decimal(s.avg.slice(0, -1)) : null) : decimal(s.avg);
      if (school !== null && school >= (points ? 0 : 1) && school <= (points ? 100 : 5)) {
        var delta = local.value - school;
        panel.appendChild(h('span', null, t(points ? 'Rozdíl v procentních bodech' : 'Rozdíl oproti škole') + ': ' +
          compact(Math.abs(delta) < 1e-12 ? 0 : delta)));
      }
      panel.appendChild(breakdown);
      var rounding = BK.ui.select({ label: 'Zaokrouhlení výsledku', value: 0, options: [
        { value: 0, label: 'Bez zaokrouhlení' }, { value: 1, label: 'Na celé číslo' },
        { value: 10, label: 'Na desetiny' }, { value: 100, label: 'Na setiny' }
      ], onChange: update });
      var estimate = h('div', { class: 'zn-change', role: 'status' });
      var difference = h('span', { class: 'zn-lab-final', role: 'status' });
      var result = h('div', { class: 'zn-study zn-lab-result', role: 'status' });
      function field(label, value) {
        return BK.ui.field({ label: label, inputmode: 'decimal', value: value || '', onInput: update });
      }
      var target = field(points ? 'Cíl (%)' : 'Cílový průměr');
      var remaining = field(points ? 'Zbývající maximum' : 'Zbývající váha celkem');
      var multiplier = points ? field('Váha zbývajících bodů', '1') : null;
      var future = field(points ? 'Odhad získaných bodů' : 'Odhad dalšího průměru');
      panel.append(rounding.el, estimate, difference, h('strong', null, t('Zbývající práce')),
        h('div', { class: 'zn-lab-fields' }, remaining.el, multiplier && multiplier.el, target.el, future.el), result,
        trend(s, points), correlations(s, list, points));
      update();

      function input(f, min, max) {
        var text = trim(f.value()), value = /^\d{1,9}([,.]\d{1,2})?$/.test(text) ? decimal(text) : null;
        if (!points && min === 1 && value === null) value = numericGrade(text);
        if (value !== null && value >= min && value <= max) {
          f.setError('');
          return value;
        }
        f.setError(!text ? '' : min === 1 ? t('Zadejte průměr od 1 do 5, nejvýše dvě desetinná místa.') :
          min > 0 ? t('Zadejte kladnou hodnotu, nejvýše dvě desetinná místa.') :
            t('Zadejte 0 až {max}, nejvýše dvě desetinná místa.', { max: compact(max) }));
        return null;
      }

      function update() {
        if (!active()) return;
        result.textContent = '';
        estimate.textContent = '';
        var round = rounding.value();
        function ratio(num, den) {
          if (!round) return Number(num) / Number(den);
          return Number((num * BigInt(2 * round) + den) / (den * BigInt(2))) / round;
        }
        function display(num, den) {
          return (round ? '' : '≈ ') + compact(ratio(num, den)) + suffix;
        }
        compareFinal = function () {
          difference.textContent = !points && finalMark && round ?
            t('Odhad minus konečná známka') + ': ' + compact(ratio(sum, weight) - finalMark) : '';
        };
        compareFinal();
        if (round) {
          estimate.appendChild(h('b', null, t('Odhad podle vašeho pravidla') + ': ' + display(sum * BigInt(factor), weight)));
          estimate.appendChild(h('span', null, t('Při shodě nahoru. Cíl se porovnává až po zaokrouhlení.')));
        }
        var rest = input(remaining, .01, 999999999.99);
        var wt = points ? input(multiplier, .01, 999999999.99) : rest;
        var min = points ? 0 : 1;
        var goal = input(target, min, points ? 100 : 5);
        var scenario = input(future, min, points ? (rest || 999999999.99) : 5);
        if (!rest || !wt) return;
        var max = points ? rest : 5;
        var nextWeight = units(wt);
        var den = weight + units(points ? rest : 1) * nextWeight;
        function numerator(v) { return (sum + units(v) * nextWeight) * BigInt(factor); }
        function outcome(v) { return display(numerator(v), den); }
        if (goal !== null) {
          function meets(value) {
            var num = numerator(value);
            if (round) return points ? ratio(num, den) >= goal : ratio(num, den) <= goal;
            var diff = num * units(1) - den * units(goal);
            return points ? diff >= 0 : diff <= 0;
          }
          var best = points ? max : min;
          if (!meets(best)) result.appendChild(h('strong', null, t('S touto váhou už cíle nelze dosáhnout.')));
          else {
            // search from worst to best, in hundredths of a point or mark
            var direction = points ? 1 : -1;
            var lo = points ? 0 : -500, hi = Math.round(direction * best * 100);
            while (lo < hi) {
              var mid = Math.floor((lo + hi) / 2);
              if (meets(direction * mid / 100)) hi = mid;
              else lo = mid + 1;
            }
            var need = direction * lo / 100;
            if (points) result.appendChild(h('strong', null, t('Potřebujete alespoň {n} z {max} bodů ({pct} %).',
              { n: compact(need), max: compact(max), pct: compact(100 * need / max) })));
            else {
              result.appendChild(h('strong', null, t('Průměr zbývající práce nejvýše {n} (na setiny).', { n: compact(need) })));
              result.appendChild(h('span', null, t('Při jedné další známce nejhůře {n}.', { n: MARK_VALUES[Math.floor((need - 1) * 2)] })));
            }
          }
        }
        result.appendChild(h('div', { class: 'zn-change' }, h('b', null, t('Možné výsledky')),
          h('span', null, compact(min) + ' → ' + outcome(min) + ' · ' + compact(max) + ' → ' + outcome(max)),
          scenario === null ? null : h('strong', null, t('Váš odhad') + ': ' + compact(scenario) + ' → ' + outcome(scenario))));
      }
    }
  }

  function studiesDetail(id) {
    return function (el) {
      return whenUser(el, function () {
        if (!studiesEnabled(id)) {
          if (BK.mod('privacy')) el.appendChild(BK.ui.empty('lock', t('Skryto v režimu pro snímky obrazovky.')));
          else locked(el);
          return;
        }
        if (id === 'gradeSpoilers') {
          el.append(h('p', { class: 'mod-description' }, t('Při prvním načtení skryjeme jen známky, které škola označila jako nové a v aplikaci jste je ještě neviděli.')), marksButton());
          return;
        }
        el.appendChild(marksButton());
        if (id === 'gradeLogger') return historyDetail(el);
        var box = h('div', { class: 'zn-study' });
        el.appendChild(box);
        var selected, certificates, showFinal;
        var session = BK.session, token = BK.router.token(), pid = BK.profile.id;
        function active() {
          return session === BK.session && token === BK.router.token() && studiesEnabled(id) && pid === BK.profile.id;
        }
        if (id === 'gradeLab' && BK.user.hasRight('Marks', 'ShowFinalMarks')) {
          BK.load(BK.Q.marksFinal, function (response) {
            if (!active() || !BK.user.hasRight('Marks', 'ShowFinalMarks')) return;
            certificates = response && response.CertificateTerms;
            if (showFinal) showFinal();
          }, { skeleton: false });
        }
        BK.load(BK.Q.marks, function (data) {
          if (!active()) return;
          var list = model(data).subjects.filter(function (s) { return (id === 'gradeLab' || !s.pointsOnly) && recordId(s.id); });
          if (!list.length) {
            box.textContent = '';
            box.appendChild(BK.ui.empty('mark-1', t('Žádné číselné známky s kladnou váhou.')));
            return;
          }
          function draw() {
            if (!active()) return;
            box.textContent = '';
            var s = list.find(function (item) { return item.id === selected; }) || list[0];
            selected = s.id;
            var pick = BK.ui.select({ label: 'Předmět', title: 'Vyberte předmět', value: selected,
              options: list.map(function (item) { return { value: item.id, label: item.name, literal: true }; }),
              onChange: function (v) { if (selected !== v) { selected = v; draw(); } } });
            box.appendChild(pick.el);
            showFinal = null;
            if (s.hidden) {
              box.appendChild(h('p', null, t('Nejdřív v předmětu odhalte skryté známky.')));
            } else if (id === 'gradeLab') {
              var setFinal = gradeLab(box, s, list, active);
              showFinal = function () {
                setFinal(BK.user.hasRight('Marks', 'ShowFinalMarks') ? schoolFinal(certificates, data, s) : '');
              };
              showFinal();
            } else if (id === 'gradeGraphs') box.appendChild(trend(s));
            else if (id === 'subjectGoals') {
              if (goalFor(s)) box.appendChild(goalStatus(s));
              box.appendChild(goalForm(s, draw));
            } else if (s.impact.size) {
              s.marks.forEach(function (m) {
                if (!s.impact.has(m)) return;
                box.appendChild(h('div', { class: 'zn-change' },
                  h('strong', null, [BK.util.fmtDate(m.MarkDate), markLabel(m), weightText(m)].filter(Boolean).join(' · ')),
                  impactLine(s, m)));
              });
            } else box.appendChild(h('p', null, t('Žádné číselné známky s kladnou váhou.')));
          }
          draw();
        }, { el: box, skeleton: 'list' });
      });
    };
  }

  function partial(row) {
    return !row || yes(row.IsPartial) || yes(row.Partial) || yes(row.HasMore) || yes(row.HasNextPage) ||
      (row.IsComplete != null && !yes(row.IsComplete)) || row.NextPage || row.NextPageToken || row.Page != null ||
      row.PageNumber != null || row.PageSize != null || row.Pagination || row.Error;
  }

  function recordId(id) {
    if (typeof id !== 'string' && !Number.isSafeInteger(id)) return '';
    return trim(id) && str(id).length <= 128 ? str(id) : '';
  }

  function gradeSnapshot(data) {
    if (partial(data) || !Array.isArray(data.Subjects) || !data.Subjects.length ||
        Number(data.SubjectsCount) > data.Subjects.length) return null;
    var subjects = new Map(), count = 0;
    for (var row of data.Subjects) {
      if (partial(row) || !row.Subject || !Array.isArray(row.Marks) || Number(row.MarksCount) > row.Marks.length ||
          Number(row.TotalCount) > row.Marks.length) return null;
      var sid = recordId(row.Subject.Id);
      count += row.Marks.length;
      if (!sid || subjects.has(sid)) return null;
      var marks = new Map();
      for (var m of row.Marks) {
        var id = m && recordId(m.Id);
        if (!id || marks.has(id) || partial(m) || !(trim(m.MarkText) || trim(m.PointsText) || trim(m.VerbalEvaluation))) return null;
        var editor = m.EditedBy || m.EditorName || m.ModifiedBy || m.LastModifiedBy || m.EditorId;
        if (editor && typeof editor === 'object') editor = editor.FullName || editor.Name || editor.Id;
        marks.set(id, { id: id, value: markLabel(m), weight: trim(m.Weight), day: trim(m.MarkDate).slice(0, 10),
          caption: trim(m.Caption), edit: trim(m.EditDate), editor: trim(editor), teacher: trim(m.TeacherName),
          teacherId: trim(m.TeacherId), theme: trim(m.Theme), type: trim(m.Type), typeNote: trim(m.TypeNote),
          verbal: trim(m.VerbalEvaluation), invalid: yes(m.IsInvalidDate), date: trim(m.MarkDate),
          points: yes(m.IsPoints), pointsText: trim(m.PointsText), max: trim(m.MaxPoints),
          mark: trim(m.MarkText), calculated: trim(m.CalculatedMarkText) });
      }
      subjects.set(sid, { id: sid, name: trim(row.Subject.Name) || trim(row.Subject.Abbrev), marks: Array.from(marks.values()) });
    }
    if (Number(data.MarksCount) > count || Number(data.TotalCount) > Math.max(count, subjects.size)) return null;
    return subjects;
  }

  function gradeEdited(before, after) {
    if (before.mark === undefined) {
      // older snapshots only kept short labels
      return before.value !== after.value.slice(0, 40) || before.weight !== (after.points ? '' : after.weight.slice(0, 12)) ||
        before.day !== after.day || before.caption !== after.caption.slice(0, 80) || before.edit !== after.edit;
    }
    return Object.keys(after).some(function (key) { return before[key] !== after[key]; });
  }

  var lastSession, lastObservation;
  function logGrades(e) {
    if (e.method !== 'GET' || e.path !== BK.Q.marks.path || e.body || !BK.profile || BK.profile.id !== e.pid ||
        !studiesEnabled('gradeLogger') || !Number.isSafeInteger(e.ts) || e.ts <= 0 || e.ts > 8640000000000000 ||
        (lastSession === BK.session && e.ts <= lastObservation)) return;
    var subjects = gradeSnapshot(e.data);
    if (!subjects) return;
    lastSession = BK.session;
    lastObservation = e.ts;
    var term = (BK.user.settingModule('Common') || {}).ActualSemester || {};
    var scope = JSON.stringify([BK.mods.epoch('gradeLogger'), BK.mods.epoch('privacy'), e.data.SchoolYear,
      e.data.SemesterId, currentSemesterId(), term.SemesterId, term.Id, term.From, term.To, BK.util.schoolYear()]);
    var prev = BK.mods.get('gradeLogger', null);
    var changes = prev ? prev.changes : [];
    var compare = prev && prev.scope === scope;
    if (prev && e.ts <= prev.ts) return;
    var added = [];
    function change(subject, before, after) {
      added.push({ ts: e.ts, sid: subject.id, name: subject.name, before: before, after: after });
    }
    if (compare) {
      // missing subjects cannot establish deletions, even after repeated omissions
      var complete = prev.subjects.every(function (s) { return s.missing || subjects.has(s.id); });
      if (!complete && !prev.incomplete) {
        BK.mods.put('gradeLogger', Object.assign({}, prev, { ts: e.ts, incomplete: true }));
        return;
      }
      var known = new Set(prev.subjects.map(function (s) { return s.id; }));
      subjects.forEach(function (subject) {
        if (!known.has(subject.id)) subject.marks.forEach(function (m) { change(subject, null, m); });
      });
      prev.subjects.forEach(function (old) {
        var subject = subjects.get(old.id);
        if (!subject) {
          subjects.set(old.id, Object.assign({}, old, { missing: true, empty: false }));
          return;
        }
        var prior = new Map(old.marks.map(function (m) { return [m.id, m]; }));
        subject.marks.forEach(function (m) {
          var p = prior.get(m.id);
          if (!p || gradeEdited(p, m)) change(subject, p, m);
          prior.delete(m.id);
        });
        if (!complete) {
          prior.forEach(function (p) { subject.marks.push(p); });
          return;
        }
        // require a second fresh empty list
        if (old.marks.length && !subject.marks.length && !old.empty) {
          subject.marks = old.marks;
          subject.empty = true;
        } else prior.forEach(function (p) { change(subject, p, null); });
      });
      if (!added.length && complete && !prev.incomplete && prev.subjects.length === subjects.size &&
          prev.subjects.every(function (s) {
            var next = subjects.get(s.id);
            return !!s.empty === !!next.empty && !!s.missing === !!next.missing && (!s.marks.length || s.marks[0].mark !== undefined);
          })) return;
    }
    BK.mods.put('gradeLogger', { scope: scope, ts: e.ts, subjects: Array.from(subjects.values()),
      changes: added.length ? added.concat(changes) : changes });
    BK.events.emit('gradeHistory');
  }

  function localTeacher(id, name) {
    var alias = id && BK.teacherAlias && BK.teacherAlias(id);
    return alias && alias.name || name;
  }

  function loggedMark(m, deleted) {
    return [m.value, m.weight ? t('Váha: {w}', { w: m.weight }) : '', BK.util.fmtDate(m.day), m.caption,
      m.theme, m.type, m.typeNote, m.verbal, m.points && t('Body'), m.mark && m.mark !== m.value && m.mark,
      m.pointsText && m.pointsText !== m.value && m.pointsText, m.points && m.max && ('/ ' + m.max),
      m.calculated && (t('Přepočet na známku') + ': ' + m.calculated), m.invalid && t('Datum známky je mimo platné období'),
      !deleted && (m.teacher || m.teacherId) && (t('Učitel') + ': ' + [localTeacher(m.teacherId, m.teacher), m.teacherId].filter(Boolean).join(' ')),
      !deleted && m.edit && (t('Čas úpravy ze školy') + ': ' + (BK.util.fmtDateTime(m.edit) || m.edit)),
      !deleted && m.editor && (t('Upravil(a)') + ': ' + m.editor)].filter(Boolean).join(' · ');
  }

  function historyDetail(el, subject, mark) {
    var box = h('div', { class: 'zn-study' });
    var session = BK.session, token = BK.router.token(), limit = 50;
    el.appendChild(box);
    function draw() {
      box.textContent = '';
      if (session !== BK.session || token !== BK.router.token() || !studiesEnabled('gradeLogger')) return;
      var state = BK.mods.get('gradeLogger', null);
      if (!state) {
        box.appendChild(h('p', null, t('Při první aktualizaci se uloží výchozí stav.')));
        return;
      }
      box.appendChild(h('p', null, t('Aplikace porovnává úplné aktualizace na tomto zařízení. Změny mezi nimi nemusí zachytit.')));
      if (!mark) box.appendChild(BK.ui.button({ label: 'Vymazat historii', kind: 'tertiary', size: 's', cls: 'zn-clear', icon: 'trash', onClick: function () {
        BK.ui.dialog({ title: 'Vymazat historii známek?', body: 'Při první aktualizaci se uloží výchozí stav.',
          actions: [{ label: 'Zrušit' }, { label: 'Smazat', kind: 'danger', value: true }] }).then(function (ok) {
          if (!ok || session !== BK.session || token !== BK.router.token() || !studiesEnabled('gradeLogger')) return;
          BK.mods.put('gradeLogger', null);
          draw();
        });
      } }));
      var changes = mark ? state.changes.filter(function (entry) {
        return (entry.after || entry.before).id === str(mark.Id) &&
          (entry.sid ? entry.sid === subject.id : entry.name === (trim(subject.subject.Name) || trim(subject.subject.Abbrev)));
      }) : state.changes;
      if (!changes.length) box.appendChild(h('p', null, t('Zatím žádné změny známek.')));
      var book = spoilersEnabled() && BK.mods.get('gradeSpoilers', null);
      changes.slice(0, limit).forEach(function (entry) {
        var id = 'm:' + (entry.after || entry.before).id;
        if (book && (entry.sid ? (book['s:' + entry.sid] || {})[id] : Object.keys(book).some(function (key) { return book[key][id]; }))) {
          box.appendChild(h('div', { class: 'zn-change' }, entry.name + ' · ' + t('Skrytá známka')));
          return;
        }
        var kind = !entry.before ? 'Přidáno' : !entry.after ? 'Odebráno' : 'Upraveno';
        var edited = entry.before && entry.after;
        var delta = edited && entry.before.value !== entry.after.value ? ' · ' + entry.before.value + ' → ' + entry.after.value : '';
        box.appendChild(h('div', { class: 'zn-change' },
          h('strong', null, t(kind) + ' · ' + (entry.name || t('Známka')) + delta),
          h('time', { datetime: new Date(entry.ts).toISOString() }, t('Zjištěno') + ': ' + BK.util.fmtDateTime(entry.ts)),
          h('span', null, loggedMark(entry.after || entry.before, !entry.after)),
          edited ? h('details', null, h('summary', null, t('Před úpravou')), loggedMark(entry.before)) : null));
      });
      if (changes.length > limit) box.appendChild(BK.ui.button({ label: 'Starší změny', kind: 'secondary',
        onClick: function () { limit += 50; draw(); } }));
    }
    draw();
    BK.events.on('gradeHistory', draw);
    return function () { BK.events.off('gradeHistory', draw); };
  }

  if (BK.mods) {
    BK.events.on('setting', function (e) {
      if ((e.key === 'mod.gradeSpoilers' && e.value) || (e.key === 'mod.safeMode' && !e.value)) cachedBaseline();
    });
    BK.events.on('user', function () { if (cachedSession !== BK.session) cachedBaseline(); });
    BK.events.on('response', function (e) {
      if (e.method === 'GET' && e.path === BK.Q.marks.path && !e.body && e.status !== 206 &&
          BK.profile && BK.profile.id === e.pid) observeMarks(e.data);
    });
    BK.events.on('response', logGrades);
    BK.mods.add('gradeSpoilers', 'grades', 'Známky bez spoilerů', [
      'Novou známku odhalíte klepnutím. Do té doby zůstane skrytý i průměr předmětu.',
      'Tap a new mark to reveal it. The subject average stays hidden until you do.',
      'Торкніться нової оцінки, щоб побачити її. До того часу середній бал із предмета теж буде приховано.',
      'Chạm để hiện điểm mới. Điểm trung bình của môn cũng ẩn cho đến khi bạn xem điểm.'
    ], studiesDetail('gradeSpoilers'));
    BK.mods.add('gradeLab', 'grades', 'GradeLab', [
      'Porovnejte výpočet se školou a zkuste, jak zbývající práce změní průměr. Odhady zůstanou v aplikaci.',
      'Compare your calculation with school results and see how remaining work could change your average. Estimates stay in the app.',
      'Порівняйте розрахунок зі шкільними даними та подивіться, як решта робіт змінить середнє. Оцінки залишаться в застосунку.',
      'So sánh phép tính với kết quả của trường và xem bài còn lại ảnh hưởng đến điểm trung bình ra sao. Ước tính chỉ ở trong ứng dụng.'
    ], studiesDetail('gradeLab'), ['gradeLogger', 'teacherStats', 'assessmentPlan', 'schoolRecords']);
    BK.mods.add('gradeLogger', 'grades', 'GradeLogger', [
      'Po první aktualizaci zaznamená nové, změněné a odebrané známky na tomto zařízení.',
      'After the first refresh, keep a local history of added, edited and removed marks.',
      'Після першого оновлення зберігайте на пристрої історію доданих, змінених та вилучених оцінок.',
      'Sau lần cập nhật đầu tiên, lưu lịch sử thêm, sửa và xóa điểm trên thiết bị.'
    ], studiesDetail('gradeLogger'));
    BK.mods.add('gradeImpact', 'grades', 'GradeImpact', [
      'U každé číselné známky uvidíte změnu váženého průměru v pořadí podle data.',
      'See how each numeric mark changed the weighted average, in date order.',
      'Переглядайте, як кожна числова оцінка змінювала зважене середнє, за датою.',
      'Xem từng điểm số thay đổi điểm trung bình có trọng số như thế nào theo thứ tự ngày.'
    ], studiesDetail('gradeImpact'), ['weightedAverage', 'gradeGraphs']);
    BK.mods.add('gradeGraphs', 'grades', 'GradeGraphs', [
      'V grafu nebo seznamu sledujte vážený průměr předmětu po dnech v tomto pololetí.',
      'Track each subject’s weighted average this semester with a chart and daily values.',
      'Стежте за зваженим середнім з кожного предмета за семестр на графіку та за днями.',
      'Theo dõi điểm trung bình có trọng số của từng môn trong học kỳ này qua biểu đồ và dữ liệu từng ngày.'
    ], studiesDetail('gradeGraphs'), ['gradeImpact']);
    BK.mods.add('subjectGoals', 'grades', 'SubjectGoals', [
      'Nastavte si cílový průměr pro každý předmět a porovnejte ho s váženým průměrem v aplikaci.',
      'Set a target for each subject and compare it with the app’s weighted average.',
      'Встановіть мету для кожного предмета й порівнюйте її зі зваженим середнім у застосунку.',
      'Đặt mục tiêu cho từng môn và so sánh với điểm trung bình có trọng số trong ứng dụng.'
    ], studiesDetail('subjectGoals'), ['weightedAverage', 'gradeGraphs']);
  }

  function confirmRequired() {
    var cfg = BK.user.settingModule('Marking');
    if (!cfg || !cfg.RequiredClassificationConfirmation) return false;
    var list = cfg.ClassificationConfirmationClassesList || [];
    if (!list.length) return true;
    var d = BK.user.data || {};
    var st = (d.Students || [])[0];
    var c = (st && st.Class) || d.Class;
    var cls = c ? c.Id : null;
    if (cls === null || cls === undefined) return false;
    return list.indexOf(cls) >= 0;
  }

  function signingEnabled() {
    return BK.user.hasRight('Marks', 'CanConfirmClassification') && confirmRequired();
  }

  function localStamp(d) {
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return BK.util.isoDate(d) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }

  function teacherName(id) {
    if (!id) return Promise.resolve('');
    return BK.api.peek(BK.Q.subjects.method, BK.Q.subjects.path, BK.Q.subjects.body).then(function (r) {
      var list = (r && r.data && r.data.Subjects) || [];
      for (var i = 0; i < list.length; i++) {
        if (trim(list[i].TeacherID) === trim(id) && list[i].TeacherName) return trim(list[i].TeacherName);
      }
      return '';
    });
  }

  function markSheet(m, s, opts) {
    opts = opts || {};
    var modern = BK.uiStyle.current() === 'modern';
    var kv = function (k, v) {
      if (v === undefined || v === null || v === '') return null;
      return h('div', { class: 'kv' }, h('span', { class: 'k' }, t(k)), h('span', { class: 'v' }, v));
    };
    var signed = null;
    if (m.ConfirmedWhen) signed = BK.util.fmtDate(m.ConfirmedWhen) + (!BK.mod('privacy') && trim(m.ConfirmedBy) ? ', ' + trim(m.ConfirmedBy) : '');
    else if (unsigned(m)) signed = h('span', { class: 'zn-warn' }, t('nepodepsáno'));
    var points = null;
    if (yes(m.IsPoints)) points = trim(m.PointsText) || (trim(m.MarkText) + (m.MaxPoints ? ' / ' + m.MaxPoints : ''));
    var teacher = localTeacher(m.TeacherId, trim(m.TeacherName));
    var teacherRow = h('div', { class: 'kv', hidden: !teacher }, h('span', { class: 'k' }, t('Učitel')), h('span', { class: 'v' }, teacher));
    var edited = m.EditDate && BK.util.dateOnly(m.EditDate) !== BK.util.dateOnly(m.MarkDate) ? BK.util.fmtDateTime(m.EditDate) : null;
    var verbal = trim(m.VerbalEvaluation);
    var caption = trim(m.Caption);
    var content = [
      h('div', { class: 'zn-dhead' },
        markValue(m, 'big'),
        h('div', { class: 'zn-dtitle' },
          h('div', { class: 'zn-dcap' }, caption || (modern ? s.name : t('Známka'))),
          modern && !caption ? null : h('div', { class: 'zn-dsub' }, s.name),
          modern ? newLabel(m) : m.IsNew ? BK.ui.tag('Nová', '--danger') : null)),
      h('div', { class: 'kv-list' },
        modern ? null : kv('Předmět', s.name),
        kv('Téma', trim(m.Theme) ? BK.ui.text(trim(m.Theme)) : null),
        kv('Datum', m.MarkDate ? BK.util.fmtDate(m.MarkDate) : null),
        kv('Upraveno', edited),
        kv('Váha', yes(m.IsPoints) || m.Weight === null || m.Weight === undefined ? null : String(m.Weight)),
        kv('Typ', trim(m.TypeNote) || trim(m.Type)),
        modern && points === markLabel(m) ? null : kv('Body', points),
        kv('Přepočet na známku', trim(m.CalculatedMarkText)),
        kv('Vážený průměr v aplikaci', impactLine(s, m, true)),
        kv('Pořadí ve třídě', trim(m.ClassRankText) ? h('span', { class: 'zn-rank' }, BK.ui.icon('star', 16), trim(m.ClassRankText)) : null),
        teacherRow,
        kv('Podepsáno', signed),
        yes(m.IsInvalidDate) ? kv('Upozornění', t('Datum známky je mimo platné období')) : null),
      verbal ? h('div', { class: 'zn-verbal' }, h('div', { class: 'zn-verbal-h' }, t('Slovní hodnocení')), BK.ui.text(verbal)) : null
    ];
    var actions = [];
    if (opts.onPredict) {
      actions.push(BK.ui.button({ label: 'Předvídač', kind: modern ? 'tertiary' : 'secondary', block: true, onClick: function () {
        sh.close();
        opts.onPredict();
      } }));
    }
    var sh = BK.ui.sheet({ title: modern ? 'Známka' : null, content: content, actions: actions, cls: 'zn-sheet' });
    var session = BK.session;
    if (!teacher) teacherName(m.TeacherId).then(function (n) {
      if (!n || session !== BK.session || sh.closed) return;
      teacherRow.lastChild.textContent = n;
      teacherRow.hidden = false;
    });
    return sh;
  }

  function flash(root, id) {
    if (!id) return;
    var els = root.querySelectorAll('[data-mid]');
    for (var i = 0; i < els.length; i++) {
      if (els[i].dataset.mid === id) {
        var el = els[i];
        el.scrollIntoView({ block: 'center' });
        el.classList.add('zn-flash');
        setTimeout(function () { el.classList.remove('zn-flash'); }, 1400);
        return true;
      }
    }
    return false;
  }

  function markSeen(mod) {
    var ids = [];
    mod.all.forEach(function (x) { if (x.m.IsNew && x.m.Id) ids.push(x.m.Id); });
    if (!ids.length) return;
    var seen = BK.setting('marks.seen', []);
    if (!Array.isArray(seen)) seen = [];
    var add = ids.filter(function (id) { return seen.indexOf(id) < 0; });
    if (!add.length) return;
    BK.setSetting('marks.seen', seen.concat(add).slice(-400));
  }

  function renderMarks(el, params, query) {
    return whenUser(el, function () {
      var rights = (BK.user.module('Marks') || {}).Rights || [];
      if (!BK.user.module('Marks') || !rights.length) {
        if (!BK.user.hasModule('Marking')) {
          locked(el);
          return;
        }
        el.textContent = '';
        el.appendChild(BK.ui.empty(null, null,
          BK.ui.button({ label: 'Přejít na klasifikaci', kind: 'secondary', onClick: function () { BK.go('#/klasifikace'); } })));
        return;
      }
      var modern = BK.uiStyle.current() === 'modern';
      var canPredict = BK.user.hasRight('Marks', 'PredictMarks');
      var canSign = signingEnabled();
      var showSigned = canSign || confirmRequired();
      var tabIds = canPredict ? TABS : TABS.slice(0, 2);
      var entry = BK.router.current ? BK.router.current().state : {};
      var tab = entry.tab || query.tab || query['initial-tab'] || BK.setting('marks.tab', 'by-subject');
      if (tabIds.indexOf(tab) < 0) tab = 'by-subject';
      entry.tab = tab;
      var open = BK.setting('marks.open', []);
      if (!Array.isArray(open)) open = [];
      var state = { mod: null, unsignedOnly: !!entry.unsignedOnly, pred: Object.create(null), predSubject: null, signed: null };
      var session = BK.session, token = BK.router.token && BK.router.token(), pid = BK.profile && BK.profile.id;
      var source, revealed;
      var updateAverage, updateGoal;
      var body = h('div', { class: 'zn-body' });
      el.appendChild(body);

      var tb = BK.ui.tabs({
        items: tabIds.map(function (id) {
          if (id === 'predictor') return { id: id, label: 'Předvídač' };
          if (modern) return { id: id, label: id === 'by-date' ? 'Datum' : 'Předmět' };
          return { id: id, label: id === 'by-date' ? 'Podle data' : 'Podle předmětu' };
        }),
        value: tab,
        swipe: el,
        onChange: function (id) {
          entry.tab = tab = id;
          BK.setSetting('marks.tab', id);
          draw();
          window.scrollTo(0, 0);
        }
      });
      tb.el.classList.add('zn-tabs');
      BK.ui.setTabs(tb.el);

      var loader = BK.load(BK.Q.marks, function (data, meta) {
        if (meta && meta.fresh) state.signed = null;
        source = data;
        state.mod = model(data, revealed);
        applySigned(state.mod);
        var target = query.mark && !entry.flashed && state.mod.all.find(function (x) { return str(x.m.Id) === query.mark; });
        if (target) {
          if (tab === 'by-subject' && open.indexOf(target.s.id) < 0) open.push(target.s.id);
          if (tab === 'predictor') {
            entry.tab = tab = 'by-date';
            tb.set(tab);
          }
        }
        draw();
        markSeen(state.mod);
        if (target) entry.flashed = flash(body, query.mark);
      }, { el: body, skeleton: 'list' });

      function applySigned(mod) {
        if (!state.signed) return;
        mod.all.forEach(function (x) {
          if (state.signed.ids[str(x.m.Id)] && unsigned(x.m)) {
            x.m.MarkConfirmationState = 'Confirmed';
            x.m.ConfirmedWhen = state.signed.when;
          }
        });
      }

      function studyMenu(lab, history) {
        function item(label, id) {
          return BK.ui.row({ title: t(label), onClick: function () {
            sheet.close();
            BK.go('#/mods/' + id);
          } });
        }
        var sheet = BK.ui.sheet({ title: 'Nástroje pro známky', content: [
          lab ? item('Výpočet známky', 'gradeLab') : null,
          history ? item('Historie změn známek', 'gradeLogger') : null
        ] });
      }

      var showLab, showHistory;
      function draw(changed) {
        if (!state.mod) return;
        body.textContent = '';
        body.className = 'zn-body zn-' + tab;
        var lab = studiesEnabled('gradeLab'), history = tab !== 'predictor' && studiesEnabled('gradeLogger');
        if (modern) {
          if (showLab !== lab || showHistory !== history) {
            showLab = lab;
            showHistory = history;
            BK.ui.setActions(lab || history ? [{ icon: 'dots-vertical', label: 'Nástroje pro známky', onClick: function () {
              studyMenu(lab, history);
            } }] : []);
          }
        } else if (lab || history) body.appendChild(h('div', { class: 'zn-study-links' },
          lab ? BK.ui.button({ label: 'Výpočet známky', kind: 'secondary', onClick: function () { BK.go('#/mods/gradeLab'); } }) : null,
          history ? BK.ui.button({ label: 'Historie změn známek', kind: 'secondary', onClick: function () { BK.go('#/mods/gradeLogger'); } }) : null));
        if (tab === 'by-date') drawByDate();
        else if (tab === 'by-subject') drawBySubject();
        else drawPredictor(changed);
      }

      function current(s) {
        return session === BK.session && (!BK.router.token || token === BK.router.token()) &&
          pid === (BK.profile && BK.profile.id) && state.mod.subjects.includes(s);
      }

      function markClick(s, m) {
        if (s.hidden && s.hidden.has(m)) return function () {
          if (!current(s) || !spoilersEnabled()) return;
          var id = recordId(m.Id);
          if (id && recordId(s.id)) {
            var book = Object.assign({}, BK.mods.get('gradeSpoilers', {}));
            var sid = 's:' + s.id;
            book[sid] = Object.assign({}, book[sid]);
            book[sid]['m:' + id] = false;
            BK.mods.put('gradeSpoilers', book);
          } else {
            // Without a stable ID the reveal is limited to this copy of the mark.
            if (!revealed) revealed = new WeakSet();
            revealed.add(m);
          }
          var index = state.mod.subjects.indexOf(s);
          var focus = this && document.activeElement === this ? Array.prototype.indexOf.call(body.querySelectorAll('[data-mid]'), this) : -1;
          state.mod = model(source, revealed);
          draw();
          if (focus >= 0) body.querySelectorAll('[data-mid]')[focus].focus({ preventScroll: true });
          openDetail(state.mod.subjects[index], m);
        };
        function open() { if (current(s)) openDetail(s, m); }
        return BK.doubleTap ? BK.doubleTap('grade', open, {
          impact: s.impact && s.impact.has(m) ? function () {
            if (!current(s) || !studiesEnabled('gradeImpact')) return;
            BK.ui.sheet({ title: 'Váhy a vliv známek', content: [
              h('strong', null, [s.name, BK.util.fmtDate(m.MarkDate), markLabel(m), weightText(m)].filter(Boolean).join(' · ')),
              impactLine(s, m)
            ] });
          } : null,
          history: recordId(m.Id) && studiesEnabled('gradeLogger') ? function () {
            if (!current(s) || !studiesEnabled('gradeLogger')) return;
            var box = h('div', null, h('strong', null, [s.name, BK.util.fmtDate(m.MarkDate), markLabel(m)].filter(Boolean).join(' · ')));
            BK.ui.sheet({ title: 'Historie změn známek', content: [box], onClose: historyDetail(box, s, m) });
          } : null
        }) : open;
      }

      function openDetail(s, m) {
        markSheet(m, s, {
          onPredict: canPredict && s.predict && !s.hidden ? function () {
            state.predSubject = s.id;
            entry.tab = tab = 'predictor';
            tb.set(tab);
            draw();
            window.scrollTo(0, 0);
          } : null
        });
      }

      function markRow(s, m, dated) {
        if (s.hidden && s.hidden.has(m)) return [
          h('span', { class: 'zn-mcol' }, BK.ui.icon('lock', 20)),
          h('span', { class: 'zn-mtext' },
            h('span', { class: 'zn-cap' }, dated ? s.name : BK.util.fmtDate(m.MarkDate), newLabel(m)),
            h('span', { class: 'zn-reveal' }, t('Odhalit známku')),
            dated && unsigned(m) && showSigned ? h('span', { class: 'zn-warn' }, t('nepodepsáno')) : null)
        ];
        var caption = trim(m.Caption) || trim(m.Theme) || trim(m.TypeNote) || trim(m.VerbalEvaluation);
        var weight = weightText(m);
        return [
          h('span', { class: 'zn-mcol' }, markValue(m)),
          h('span', { class: 'zn-mtext' },
            h('span', { class: 'zn-cap' }, dated ? s.name : caption || t('Známka'), newLabel(m)),
            dated && caption ? h('span', { class: 'zn-theme' }, caption) : null,
            h('span', { class: 'zn-mside' },
              dated ? null : h('span', { class: 'zn-date' }, BK.util.fmtDate(m.MarkDate)),
              weight ? h('span', { class: 'zn-weight' }, weight) : null,
              dated && showSigned && unsigned(m) ? h('span', { class: 'zn-warn' }, t('nepodepsáno')) : null,
              dated && showSigned && !unsigned(m) && m.ConfirmedWhen ? h('span', { class: 'zn-signed' }, t('Podepsáno {date}', { date: BK.util.fmtDate(m.ConfirmedWhen) })) : null),
            impactLine(s, m)),
          BK.ui.icon('chevron-right', 16, 'zn-chev')
        ];
      }

      function drawByDate() {
        var mod = state.mod;
        var unsignedList = mod.all.filter(function (x) { return unsigned(x.m); });
        if (canSign) body.appendChild(signCard(unsignedList));
        else if (showSigned && (unsignedList.length || state.unsignedOnly)) body.appendChild(filterCard(unsignedList));
        var list = state.unsignedOnly && showSigned ? unsignedList : mod.all;
        var lastDate;
        if (!list.length) {
          body.appendChild(BK.ui.empty('mark-1', t(state.unsignedOnly ? 'Všechny známky máte podepsané' : 'V tomto pololetí prozatím není zadaná žádná klasifikace.')));
          return;
        }
        var records = h('div', { class: 'zn-records' });
        body.appendChild(records);
        list.forEach(function (x) {
          var m = x.m;
          var isUnsigned = showSigned && unsigned(m);
          if (modern || (x.s.hidden && x.s.hidden.has(m))) {
            var date = BK.util.fmtDate(m.MarkDate);
            if (modern && date && date !== lastDate) records.appendChild(h('h3', { class: 'zn-day' }, date));
            lastDate = date;
            var row = BK.ui.card(modern ? markRow(x.s, m, true) : [
              h('div', { class: 'zn-dc-main' }, markRow(x.s, m, true)), h('span', { class: 'zn-date' }, date)
            ], { cls: 'zn-dc', onClick: markClick(x.s, m) });
            row.dataset.mid = str(m.Id);
            records.appendChild(row);
            return;
          }
          var foot = [h('span', { class: 'zn-date' }, BK.util.fmtDate(m.MarkDate))];
          if (showSigned) {
            if (isUnsigned) foot.push(h('span', { class: 'zn-warn' }, t('nepodepsáno')));
            else if (m.ConfirmedWhen) foot.push(h('span', { class: 'zn-signed' }, t('Podepsáno {date}', { date: BK.util.fmtDate(m.ConfirmedWhen) })));
          }
          if (weightText(m)) foot.push(h('span', { class: 'zn-weight' }, weightText(m)));
          var verbal = trim(m.VerbalEvaluation);
          var type = trim(m.TypeNote);
          var c = BK.ui.card([
            h('div', { class: 'zn-dc-main' },
              h('div', { class: 'zn-dc-mark' }, markValue(m)),
              h('div', { class: 'zn-dc-text' },
                h('div', { class: 'zn-subj' }, x.s.name, newLabel(m)),
                impactLine(x.s, m),
                trim(m.Caption) ? h('div', { class: 'zn-cap' }, trim(m.Caption)) : null,
                trim(m.Theme) ? h('div', { class: 'zn-theme' }, trim(m.Theme)) : null,
                type && type.toLowerCase() !== trim(m.Caption).toLowerCase() ? h('div', { class: 'zn-type' }, type) : null,
                verbal ? h('div', { class: 'zn-verb' }, verbal) : null,
                trim(m.ClassRankText) ? h('div', { class: 'zn-rank' }, BK.ui.icon('star', 14), trim(m.ClassRankText)) : null)),
            h('div', { class: 'zn-dc-foot' }, foot)
          ], { cls: 'zn-dc' + (isUnsigned ? ' unsigned' : '') + (m.IsNew ? ' new' : ''), onClick: markClick(x.s, m) });
          c.dataset.mid = str(m.Id);
          records.appendChild(c);
        });
      }

      function unsignedToggle(n) {
        return BK.ui.toggle({
          label: t('Jen nepodepsané známky') + (canSign ? '' : ' (' + n + ')'),
          checked: state.unsignedOnly,
          onChange: function (v) {
            entry.unsignedOnly = state.unsignedOnly = v;
            draw();
          }
        });
      }

      function filterCard(list) {
        return BK.ui.card([unsignedToggle(list.length).el], { cls: 'zn-signcard readonly' });
      }

      function signCard(list) {
        var n = list.length;
        if (!n && !state.unsignedOnly) {
          return BK.ui.card([BK.ui.icon('circle-check', 22), h('span', null, t('Všechny známky máte podepsané'))], { cls: 'zn-allsigned' });
        }
        var sw = unsignedToggle(n);
        var profile = BK.profile || {};
        var st = (BK.user.data.Students || [])[0];
        var who = BK.mod('privacy') ? BK.maskedName(profile) :
          trim((profile.students || [])[0]) || (st && trim(st.FullName)) || profile.name || BK.user.name();
        var scope = h('div', { class: 'zn-sign-scope' },
          h('strong', null, who), h('span', null, t('Nepodepsané známky') + ': ' + n));
        if (list.some(function (x) { return x.s.hidden && x.s.hidden.has(x.m); })) {
          return BK.ui.card([sw.el, scope, h('span', null, t('Před podpisem odhalte všechny nepodepsané známky.'))], { cls: 'zn-signcard' });
        }
        var btn = BK.ui.button({ label: 'Podepsat známky', icon: 'pencil', kind: 'primary', block: true, disabled: !n, onClick: function () { sign(list, who); } });
        return BK.ui.card([sw.el, scope, btn], { cls: 'zn-signcard' });
      }

      function sign(list, who) {
        var ids = list.map(function (x) { return x.m.Id; });
        if (!ids.length) return;
        var preview = h('div', { class: 'zn-signlist' }, list.map(function (x) {
          return h('div', { class: 'zn-signrow' }, h('span', { class: 'zn-signmark', style: markStyle(x.m) }, markLabel(x.m)),
            h('span', { class: 'zn-signsubj' }, x.s.name), h('span', { class: 'zn-signdate' }, BK.util.fmtDate(x.m.MarkDate, false)));
        }));
        BK.ui.confirmWrite({
          title: 'Podepsat všechny známky',
          text: 'Tuto akci nelze vzít zpět. Podpisem dáváte najevo, že jste se seznámili se známkami.',
          summary: [['Žák', who], ['Počet známek', String(ids.length)], ['Známky', preview]],
          confirmLabel: 'Podepsat',
          successText: t('Známky podepsány') + '. ' + t('Podepsáno') + ' (' + ids.length + ')',
          run: function () { return BK.api.post('/api/3/marks/SetClassificationConfirmation', ids); }
        }).then(function (res) {
          if (!res) return;
          var done = {};
          ids.forEach(function (id) { done[str(id)] = true; });
          state.signed = { ids: done, when: localStamp(new Date()) };
          entry.unsignedOnly = state.unsignedOnly = false;
          if (state.mod) {
            applySigned(state.mod);
            draw();
          }
          loader.reload(true);
        });
      }

      function subjectPreview(s) {
        if (!s.marks.length) return h('span', { class: 'zn-theme' }, t('Žádné známky k zobrazení'));
        var latest = s.marks[0];
        if (s.hidden && s.hidden.has(latest)) return h('span', { class: 'zn-theme' }, t('Skrytá známka'));
        var caption = trim(latest.Caption) || trim(latest.Theme) || trim(latest.TypeNote);
        if (caption) return h('span', { class: 'zn-latest' }, markValue(latest), h('span', null, caption));
        return h('span', { class: 'zn-recent' }, s.marks.slice(0, 6).map(function (m) {
          return s.hidden && s.hidden.has(m) ? h('span', null, t('Skrytá známka')) : markValue(m);
        }));
      }

      function drawBySubject() {
        var mod = state.mod;
        if (!mod.subjects.length) {
          body.appendChild(BK.ui.empty('mark-1', t('V tomto pololetí prozatím není zadaná žádná klasifikace.')));
          return;
        }
        var records = h('div', { class: 'zn-records' });
        body.appendChild(records);
        if (modern) records.appendChild(h('div', { class: 'zn-columns', 'aria-hidden': 'true' },
          h('span', null, t('Průměr')), h('span', null, t('Předmět'))));
        mod.subjects.forEach(function (s) {
          var isOpen = open.indexOf(s.id) >= 0;
          var goals = !s.hidden && !s.pointsOnly && studiesEnabled('subjectGoals') && recordId(s.id);
          var extra = h('span', { class: 'zn-stats zn-extra' });
          var panel = h('div', { hidden: !isOpen });
          var average = h('span', { class: 'zn-stat zn-school' }, h('span', { class: 'k' }, t(s.weighted ? 'Školní průměr' : 'Průměr') + ':'),
            h('b', { class: s.avg.length > 5 ? 'long' : null }, s.avg || '-'));
          var stats = modern ? [] : [average];
          if (s.weighted) stats.push(h('span', { class: 'zn-stat zn-weighted', title: t('Vážený průměr v aplikaci') },
            h('span', { class: 'k' }, t('Průměr v aplikaci') + ':'), h('b', null, s.weighted.text)));
          extra.appendChild(h('span', { class: 'zn-stat' }, h('span', { class: 'k' }, t('Známky') + ':'), h('b', null, String(s.marks.length))));
          if (s.temp) extra.appendChild(h('span', { class: 'zn-stat' }, h('span', { class: 'k' }, t('Čtvrtletní') + ':'), h('b', { style: gradeStyle(s.temp) }, s.temp)));
          var progress = goals && h('span', { class: 'zn-progress-slot' }, goalFor(s) ? goalStatus(s) : null);
          var newCount = s.marks.reduce(function (n, m) { return m.IsNew ? n + 1 : n; }, 0);
          var head = h('button', { type: 'button', class: 'zn-shead', 'aria-expanded': String(isOpen), onclick: function () {
            isOpen = !isOpen;
            if (isOpen) open.push(s.id);
            else open.splice(open.indexOf(s.id), 1);
            BK.setSetting('marks.open', open);
            head.setAttribute('aria-expanded', String(isOpen));
            panel.hidden = !isOpen;
            if (isOpen && !panel.firstChild) fillPanel();
            if (isOpen) {
              panel.classList.add('bk-reveal');
              if (head.isConnected) head.scrollIntoView({ block: 'nearest' });
            }
          } },
            modern ? average : null,
            h('span', { class: 'zn-shead-text' },
              h('span', { class: 'zn-sname' }, s.name,
                newCount ? h('span', { class: 'zn-new', title: t('Nové známky') }, modern && newCount === 1 ? t('Nová') : t('Nové') + ': ' + newCount) : null),
              modern ? h('span', { class: 'zn-preview' }, subjectPreview(s)) : null,
              stats.length ? h('span', { class: 'zn-stats' }, stats) : null,
              extra, progress),
            h('span', { class: 'zn-shead-trail' },
              s.note ? h('span', { class: 'zn-noteic', title: t('Poznámka k předmětu') }, BK.ui.icon('messages', modern ? 16 : 20)) : null,
              BK.ui.icon('chevron-down', modern ? 18 : 24, 'zn-chev')));
          function drawGoal() {
            progress.textContent = '';
            if (goalFor(s)) progress.appendChild(goalStatus(s));
            goalSlot.textContent = '';
            goalSlot.appendChild(goalForm(s, drawGoal));
          }
          var goalSlot;
          function fillPanel() {
            var graphs = !s.hidden && !s.pointsOnly && studiesEnabled('gradeGraphs');
            if (goals) {
              goalSlot = h('div', null, goalForm(s, drawGoal));
              if (!modern) panel.appendChild(goalSlot);
            }
            if (!modern && graphs) panel.appendChild(trend(s));
            var rows = s.marks.map(function (m) {
              var r = h('button', { type: 'button', class: 'zn-mrow' + (m.IsNew ? ' new' : ''), onclick: markClick(s, m) },
                modern || (s.hidden && s.hidden.has(m)) ? markRow(s, m, false) : [h('span', { class: 'zn-mcol' }, markValue(m)),
                h('span', { class: 'zn-mtext' },
                  h('span', { class: 'zn-cap' }, trim(m.Caption) || t('Známka'), newLabel(m)),
                  impactLine(s, m),
                  trim(m.Theme) ? h('span', { class: 'zn-theme' }, trim(m.Theme)) : null,
                  trim(m.VerbalEvaluation) ? h('span', { class: 'zn-verb' }, trim(m.VerbalEvaluation)) : null,
                  trim(m.ClassRankText) ? h('span', { class: 'zn-rank' }, BK.ui.icon('star', 14), trim(m.ClassRankText)) : null),
                h('span', { class: 'zn-mside' },
                  h('span', { class: 'zn-date' }, BK.util.fmtDate(m.MarkDate)),
                  weightText(m) ? h('span', { class: 'zn-weight' }, weightText(m)) : null)]);
              r.dataset.mid = str(m.Id);
              return r;
            });
            if (!rows.length) rows.push(h('div', { class: 'zn-none' }, t('Žádné známky k zobrazení')));
            panel.appendChild(h('div', { class: 'zn-mlist' }, rows));
            if (modern && graphs) panel.appendChild(trend(s));
            if (modern && goals) panel.appendChild(h('details', { class: 'zn-disclosure' },
              h('summary', null, t('Cílový průměr'), BK.ui.icon('chevron-down', 18)), goalSlot));
            if (s.note || s.tempNote) panel.appendChild(h('div', { class: 'zn-sfoot' },
              s.note ? h('div', { class: 'zn-snote' }, h('div', { class: 'zn-snote-h' }, t('Poznámka k předmětu')), BK.ui.text(s.note)) : null,
              s.tempNote ? h('div', { class: 'zn-snote' }, h('div', { class: 'zn-snote-h' }, t('Čtvrtletní hodnocení') + (s.temp ? ': ' + s.temp : '')), BK.ui.text(s.tempNote)) : null));
          }
          if (isOpen) fillPanel();
          var pref = subjectPrefs(s.id);
          var c = BK.ui.card([head, panel], { flush: true, cls: 'zn-scard' });
          if (pref && pref.color) {
            c.style.setProperty('--zn-subj', pref.color);
            c.classList.add('tinted');
          }
          records.appendChild(c);
        });
      }

      function drawPredictor(changed) {
        var mod = state.mod;
        if (!mod.subjects.length) {
          body.appendChild(BK.ui.empty('mark-1', t('V tomto pololetí prozatím není zadaná žádná klasifikace.')));
          return;
        }
        var s = mod.subjects.filter(function (x) { return x.id === state.predSubject; })[0];
        if (!s) {
          s = mod.subjects.filter(function (x) { return x.predict; })[0] || mod.subjects[0];
          state.predSubject = s.id;
        }
        var pick = BK.ui.select({
          label: 'Předmět',
          title: 'Vyberte předmět',
          placeholder: 'Vyberte předmět',
          value: s.id,
          options: mod.subjects.map(function (x) {
            return { value: x.id, label: x.name, literal: true, meta: x.predict ? (x.avg ? t('Průměr') + ': ' + x.avg : null) : t('Nepodporováno') };
          }),
          onChange: function (v) {
            if (state.predSubject === v) return;
            state.predSubject = v;
            draw();
          }
        });
        body.appendChild(BK.ui.card(pick.el, { cls: 'zn-pick' }));
        if (s.hidden) {
          body.appendChild(BK.ui.empty('lock', t('Nejdřív v předmětu odhalte skryté známky.'), marksButton()));
          return;
        }
        if (!s.predict) {
          body.appendChild(BK.ui.empty('lock', t('Předvídač není na škole povolen')));
          return;
        }
        var ps = state.pred[s.id] || (state.pred[s.id] = {
          list: [], seq: 0, result: null, busy: false, error: null, local: false, nextId: 0,
          edit: null, form: { mark: '1', points: '', max: '', weight: 1 }, goal: null, goalWeight: 1
        });
        updateGoal = null;
        body.appendChild(resultBar(s, ps));
        body.appendChild(predForm(s, ps));
        if (modern && !s.pointsOnly) body.appendChild(goalCard(s, ps));
        body.appendChild(predList(s, ps, changed));
        if (!modern && !s.pointsOnly) body.appendChild(goalCard(s, ps));
      }

      function currentLocal(s, ps) {
        return studyAverage(s.marks.concat(ps.list), s.pointsOnly, null, s.pointsOnly);
      }

      function resultBar(s, ps) {
        var before = s.avg || (studyAverage(s.marks, s.pointsOnly, null, s.pointsOnly) || {}).text || '-';
        var value = h('span', { class: 'v big' });
        var bar = h('div', { class: 'zn-avgbar', role: 'status', 'aria-atomic': 'true' },
          h('div', { class: 'zn-avg' }, h('span', { class: 'k' }, t('Průměr')), h('span', { class: 'v' }, before)),
          BK.ui.icon('chevron-right', 20, 'zn-avg-arrow'),
          h('div', { class: 'zn-avg' }, h('span', { class: 'k' }, t('Nový průměr')), value));
        var note = h('div', { class: 'zn-avgnote' });
        updateAverage = function (resolved) {
          bar.className = 'zn-avgbar' + (ps.busy ? ' busy' : '');
          if (resolved) value.classList.add('bk-reveal');
          value.textContent = !ps.list.length ? (modern ? '-' : before) : ps.busy ? t('Počítám...') : ps.result;
          note.textContent = ps.local ? t('Průměr v aplikaci') + (ps.error ? ' · ' + (ps.error.offline ? t('Offline') : BK.ui.errorText(ps.error)) : '') : '';
        };
        updateAverage();
        return h('div', { class: 'zn-avgwrap' }, bar, note);
      }

      function choices(label, values, selected, onSelect) {
        var segmented = modern && values === WEIGHTS;
        var group = h('div', { class: segmented ? 'seg no-swipe zn-weights' : 'zn-chips no-swipe' + (values === WEIGHTS ? ' weights' : ''), role: 'group', 'aria-label': t(label) });
        var current;
        values.forEach(function (v) {
          var button = h('button', {
            type: 'button', class: (segmented ? 'seg-btn' : 'zn-chip') + (v === selected ? ' on' : ''),
            style: values === MARK_CHOICES ? gradeStyle(v) : null,
            'aria-pressed': String(v === selected),
            onclick: function () {
              if (current === button) return;
              current.classList.remove('on');
              current.setAttribute('aria-pressed', 'false');
              current = button;
              current.classList.add('on');
              current.setAttribute('aria-pressed', 'true');
              onSelect(v);
            }
          }, String(v));
          if (v === selected) current = button;
          group.appendChild(button);
        });
        return group;
      }

      function predForm(s, ps) {
        var f = ps.form;
        var editing = ps.edit !== null;
        var parts = [];
        if (s.pointsOnly) {
          var pf = BK.ui.field({ label: 'Body', inputmode: 'decimal', value: f.points, onInput: function (v) { f.points = v; err.hidden = true; } });
          var mf = BK.ui.field({ label: 'Max', inputmode: 'numeric', value: f.max, onInput: function (v) { f.max = v; err.hidden = true; } });
          parts.push(h('div', { class: 'zn-pts' }, pf.el, mf.el));
        } else {
          parts.push(h('div', { class: 'zn-flabel' }, t('Známka')));
          parts.push(choices('Známka', MARK_CHOICES, f.mark, function (v) { f.mark = v; }));
        }
        parts.push(h('div', { class: 'zn-flabel' }, t('Váha')));
        parts.push(choices('Váha', WEIGHTS, f.weight, function (w) { f.weight = w; }));
        var err = h('div', { class: 'zn-ferr', role: 'alert', hidden: true });
        var submit = BK.ui.button({
          label: editing ? 'Upravit' : (s.pointsOnly ? 'Přidat body' : 'Přidat známku'),
          icon: editing ? 'check' : 'plus',
          kind: 'primary',
          block: true,
          onClick: function () {
            var mt;
            var max = 0;
            if (s.pointsOnly) {
              var p = decimal(f.points);
              max = decimal(f.max);
              if (p === null || !Number.isInteger(max) || max <= 0 || p > max) {
                err.textContent = t('Zadejte body a maximum');
                err.hidden = false;
                return;
              }
              mt = String(p);
            } else {
              mt = f.mark;
              if (!mt) {
                err.textContent = t('Vyberte známku');
                err.hidden = false;
                return;
              }
            }
            if (!f.weight) {
              err.textContent = t('Vyberte váhu');
              err.hidden = false;
              return;
            }
            var entry = { key: editing ? ps.edit : 'p' + (ps.nextId++), MarkText: mt, MaxPoints: max, Weight: f.weight };
            if (editing) ps.list = ps.list.map(function (x) { return x.key === entry.key ? entry : x; });
            else ps.list.push(entry);
            ps.edit = null;
            predict(s, ps, entry.key);
          }
        });
        var row = [submit];
        if (editing) {
          row.push(BK.ui.button({ label: 'Zrušit', kind: 'tertiary', onClick: function () {
            ps.edit = null;
            draw();
          } }));
        }
        parts.push(err, h('div', { class: 'zn-fbtns' }, row));
        return BK.ui.card(parts, { cls: 'zn-form' });
      }

      function predList(s, ps, changed) {
        var rows = [];
        ps.list.slice().reverse().forEach(function (p) {
          var fake = { MarkText: p.MarkText, Weight: p.Weight, IsPoints: s.pointsOnly, MaxPoints: p.MaxPoints, PointsText: s.pointsOnly ? p.MarkText + '/' + p.MaxPoints : '' };
          rows.push(h('div', { class: 'zn-prow pred' + (ps.edit === p.key ? ' editing' : '') + (changed === p.key ? ' bk-reveal' : '') },
            h('button', { type: 'button', class: 'zn-prow-main', onclick: function (e) {
              ps.edit = p.key;
              ps.form.weight = p.Weight;
              if (s.pointsOnly) {
                ps.form.points = p.MarkText;
                ps.form.max = String(p.MaxPoints);
              } else ps.form.mark = p.MarkText;
              draw();
              var form = body.querySelector('.zn-form');
              form.scrollIntoView({ block: 'center' });
              if (e.detail === 0) form.querySelector('input, .zn-chip.on').focus({ preventScroll: true });
            } },
              h('span', { class: 'zn-mcol' }, markValue(fake)),
              h('span', { class: 'zn-mtext' }, modern ? [t('Předvídač'), h('span', { class: 'zn-edit' }, t('Upravit'))] : BK.ui.tag('Předvídač', '--accent')),
              h('span', { class: 'zn-mside' }, h('span', { class: 'zn-weight' }, t('Váha: {w}', { w: p.Weight })))),
            h('button', { type: 'button', class: 'icon-btn zn-prow-x', 'aria-label': t('Odebrat'), title: t('Odebrat'), onclick: function () {
              ps.list = ps.list.filter(function (x) { return x.key !== p.key; });
              if (ps.edit === p.key) ps.edit = null;
              predict(s, ps);
            } }, BK.ui.icon('trash', 20))));
        });
        s.marks.forEach(function (m) {
          rows.push(h('div', { class: 'zn-prow' },
            h('span', { class: 'zn-mcol' }, markValue(m)),
            h('span', { class: 'zn-mtext' }, h('span', { class: 'zn-cap' }, trim(m.Caption) || t('Známka')), h('span', { class: 'zn-theme' }, BK.util.fmtDate(m.MarkDate))),
            h('span', { class: 'zn-mside' }, weightText(m) ? h('span', { class: 'zn-weight' }, weightText(m)) : null)));
        });
        if (!rows.length) rows.push(h('div', { class: 'zn-none' }, t('Žádné známky k zobrazení')));
        var reset = ps.list.length ? h('button', { type: 'button', class: 'zn-reset', onclick: function () {
          ps.list = [];
          ps.result = null;
          ps.local = false;
          ps.error = null;
          ps.seq++;
          ps.busy = false;
          ps.edit = null;
          draw();
        } }, BK.ui.icon('history', 16), t('Obnovit')) : null;
        return h('div', { class: 'zn-plist-wrap' },
          BK.ui.section('Známky', reset),
          BK.ui.card(h('div', { class: 'zn-plist' }, rows), { flush: true, cls: 'zn-pcard' }));
      }

      function predict(s, ps, changed) {
        var seq = ++ps.seq;
        ps.result = null;
        ps.error = null;
        ps.local = false;
        if (!ps.list.length) {
          ps.busy = false;
          draw();
          return;
        }
        ps.busy = true;
        draw(changed);
        function showResult() {
          if (tab !== 'predictor' || state.predSubject !== s.id || !s.predict) return;
          updateAverage(true);
          if (updateGoal) updateGoal();
        }
        var payload = ps.list.map(function (p) {
          return { Id: null, MarkText: p.MarkText, MaxPoints: p.MaxPoints || 0, SubjectId: s.id, Weight: p.Weight };
        });
        BK.api.post('/api/3/marks/what-if', payload).then(function (r) {
          if (seq !== ps.seq) return;
          ps.busy = false;
          var d = r && r.data && typeof r.data === 'object' ? r.data : null;
          var other = d && d.Subject && d.Subject.Id !== undefined && trim(d.Subject.Id) !== trim(s.id);
          var avg = d && !other ? trim(d.AverageText) : '';
          if (avg) ps.result = avg;
          else {
            ps.local = true;
            ps.result = (currentLocal(s, ps) || {}).text || '-';
          }
          showResult();
        }, function (e) {
          if (seq !== ps.seq) return;
          ps.busy = false;
          if (e.status === 403) {
            s.predict = false;
            if (tab === 'predictor' && state.predSubject === s.id) draw();
          } else {
            ps.error = e;
            ps.local = true;
            ps.result = (currentLocal(s, ps) || {}).text || '-';
          }
          showResult();
        });
      }

      function goalBase(s, ps) {
        var loc = currentLocal(s, ps);
        var text = '';
        if (!ps.list.length) text = s.avg;
        else if (!ps.busy && !ps.local && ps.result) text = ps.result;
        var v = decimal(text);
        if (v >= 1 && v <= 5) {
          var w = loc ? loc.weight : 1;
          return { value: v, text: trim(text), sum: v * w, weight: w, server: true };
        }
        return loc;
      }

      function goalCard(s, ps) {
        var base = goalBase(s, ps);
        var target = ps.goal === null ? (base ? Math.round((base.value - 0.25) * 4) / 4 : 1.5) : ps.goal;
        target = Math.min(4.5, Math.max(1, target));
        var out = h('div', { class: 'zn-goal-out' });
        function fill() {
          out.textContent = '';
          if (!base) {
            out.appendChild(h('p', { class: 'zn-goal-msg' }, t('Žádné známky k zobrazení')));
            return;
          }
          var w = ps.goalWeight;
          if (target === 1 && base.value > 1) {
            out.appendChild(h('p', { class: 'zn-goal-msg' }, t('S touto váhou už cíle nelze dosáhnout.')));
            return;
          }
          var met = base.value <= target + 1e-9;
          out.appendChild(h('p', { class: 'zn-goal-msg' + (met ? ' ok' : '') },
            met ? t('Cíl splněn. Ještě můžete dostat:') : t('Kolik známek s váhou {w} potřebujete:', { w: w })));
          var rows = [];
          MARK_VALUES.forEach(function (mv) {
            var v = NUM[mv];
            var text;
            var cls = '';
            if (met) {
              if (v <= target) return;
              var k = Math.floor((target * base.weight - base.sum) / (w * (v - target)) + 1e-9);
              if (k < 1) {
                text = t('ani jednu');
                cls = 'bad';
              } else text = k > 50 ? t('více než 50×') : k + '×';
            } else {
              if (v >= target - 1e-9) return;
              var n = Math.ceil((base.sum - target * base.weight) / (w * (target - v)) - 1e-9);
              if (n < 1) n = 1;
              text = n > 50 ? t('více než 50×') : n + '×';
              if (n > 50) cls = 'bad';
            }
            rows.push(h('div', { class: 'zn-goal-row ' + cls },
              h('span', { class: 'zn-goal-mark', style: gradeStyle(mv) }, mv),
              h('span', { class: 'zn-goal-n' }, text)));
          });
          if (rows.length) out.appendChild(h('div', { class: 'zn-goal-list' }, rows));
        }
        var sl = BK.ui.slider({
          label: t('Cílový průměr'),
          value: target,
          min: 1,
          max: 4.5,
          step: 0.05,
          format: function (v) { return dec(v); },
          onInput: function (v) {
            target = v;
            ps.goal = v;
            fill();
          }
        });
        sl.el.classList.add('no-swipe');
        var wsel = choices('Váha dalších známek', WEIGHTS, ps.goalWeight, function (w) {
          ps.goalWeight = w;
          fill();
        });
        var now = h('b', null, base ? base.text : '-');
        updateGoal = function () {
          base = goalBase(s, ps);
          now.textContent = base ? base.text : '-';
          fill();
        };
        fill();
        var controls = [
          h('div', { class: 'zn-goal-now' }, ps.list.length ? t('Nový průměr') : t('Průměr'), now),
          sl.el,
          h('div', { class: 'zn-flabel' }, t('Váha dalších známek')),
          wsel,
          out
        ];
        if (modern) return h('details', { class: 'zn-disclosure zn-target', open: ps.showTarget,
          ontoggle: function () { if (this.isConnected) ps.showTarget = this.open; } },
          h('summary', null, t('Cílový průměr'), BK.ui.icon('chevron-down', 18)),
          h('div', { class: 'zn-goal' }, controls));
        return h('div', { class: 'zn-goal-wrap' }, BK.ui.section('Cíl'), BK.ui.card(controls, { cls: 'zn-goal' }));
      }

    });
  }

  function currentSemesterId() {
    var p = BK.profile || {};
    if (p.semesterId) return String(p.semesterId);
    var c = BK.user.settingModule('Common');
    var a = c && c.ActualSemester;
    if (!a) return '';
    return String(a.SemesterId !== undefined && a.SemesterId !== null ? a.SemesterId : (a.Id !== undefined && a.Id !== null ? a.Id : ''));
  }

  function termKey(tm) { return str(tm.SchoolYear) + '|' + str(tm.Semester); }

  function sortTerms(terms) {
    return terms.slice().sort(function (a, b) {
      if (a.SchoolYear !== b.SchoolYear) return str(a.SchoolYear) < str(b.SchoolYear) ? -1 : 1;
      return str(a.Semester) < str(b.Semester) ? -1 : str(a.Semester) > str(b.Semester) ? 1 : 0;
    });
  }

  function isCurrentTerm(tm, terms) {
    var last = terms[terms.length - 1];
    if (!last || str(tm.SchoolYear) !== str(last.SchoolYear)) return false;
    var sid = currentSemesterId();
    if (sid) return str(tm.Semester) === sid;
    return tm === last && !tm.Closed;
  }

  function failing(mt) {
    var v = trim(mt);
    return v === '5' || v === 'N' || v === 'nehodnocen' || v === 'nehodnocena';
  }

  function finalTable(terms) {
    var subjects = [];
    var seen = {};
    terms.slice().reverse().forEach(function (tm) {
      (tm.Subjects || []).forEach(function (sb) {
        var k = trim(sb.Id);
        if (seen[k]) return;
        seen[k] = true;
        subjects.push(sb);
      });
    });
    if (!subjects.length) return BK.ui.empty('semester', t('Žádné známky k zobrazení'));
    var marks = terms.map(function (tm) {
      var map = {};
      (tm.FinalMarks || []).forEach(function (fm) { map[trim(fm.SubjectId)] = trim(fm.MarkText); });
      return map;
    });
    var modern = BK.uiStyle.current() === 'modern';
    var head = h('tr', null, h('th', { class: 'zn-ft-subj', scope: 'col' }, t('Předmět')), terms.map(function (tm) {
      var name = trim(tm.SemesterName) || str(tm.Semester);
      var full = t('Pololetí {s}', { s: name });
      var short = /^[12]\.?$/.test(name) ? t('{s}. pol.', { s: name[0] }) : full;
      var current = isCurrentTerm(tm, terms);
      return h('th', { class: current ? 'cur' : null, scope: 'col', 'aria-current': current ? 'true' : null },
        h('span', { class: 'zn-ft-grade' }, t('Ročník: {g}', { g: tm.Grade })),
        h('span', { class: 'zn-ft-sem', 'aria-label': full, title: full }, short),
        h('span', { class: 'zn-ft-year' }, str(tm.SchoolYear)));
    }));
    var rows = subjects.map(function (sb) {
      var name = subjectName(sb);
      return h('tr', null, h('th', { class: 'zn-ft-subj', scope: 'row' }, name), terms.map(function (tm, i) {
        var v = marks[i][trim(sb.Id)];
        var has = v !== undefined;
        var style = has && v ? gradeStyle(v) : null;
        return h('td', { class: (isCurrentTerm(tm, terms) ? 'cur' : '') + (!has ? ' na' : '') },
          has && v ? h('span', { class: 'zn-fm' + (!style && failing(v) ? ' fail' : ''), style: style }, v) : h('span', { class: 'zn-fm empty' }, '-'));
      }));
    });
    var scroller = h('div', { class: 'zn-ft-scroll hscroll no-swipe', tabindex: modern ? '0' : null },
      h('table', { class: 'zn-ft', 'aria-label': t('Pololetí') }, h('thead', null, head), h('tbody', null, rows)));
    setTimeout(function () { scroller.scrollLeft = scroller.scrollWidth; }, 0);
    return BK.ui.card(scroller, { flush: true, cls: 'zn-ftcard' });
  }

  function summary(terms) {
    var modern = BK.uiStyle.current() === 'modern';
    if (!terms.length) return BK.ui.empty('semester', t('Žádné známky k zobrazení'));
    return h('div', { class: 'zn-sum-list' }, terms.slice().reverse().map(function (tm) {
      var cur = isCurrentTerm(tm, terms);
      var tags = [];
      if (cur) tags.push(BK.ui.tag('Aktuální', '--accent'));
      if (!tm.Closed) tags.push(BK.ui.tag('Neuzavřeno', '--warn'));
      if (tm.Repeated) tags.push(BK.ui.tag('Opakovaný ročník', '--danger'));
      var has = tm.MarksAverage !== null && tm.MarksAverage !== undefined || tm.AbsentHours !== null && tm.AbsentHours !== undefined || tm.AchievementText || tm.CertificateDate;
      var cells = [];
      if (tm.MarksAverage !== null && tm.MarksAverage !== undefined) {
        cells.push(h('div', { class: 'zn-sum-avg' }, h('span', { class: 'k' }, t('Průměr')), h('span', { class: 'v' }, dec(Number(tm.MarksAverage)))));
      }
      var rows = [];
      if (tm.AbsentHours !== null && tm.AbsentHours !== undefined) {
        if (modern) {
          rows.push(h('div', { class: 'kv' }, h('span', { class: 'k' }, t('Absence')), h('span', { class: 'v zn-abs' }, String(tm.AbsentHours))),
            h('div', { class: 'kv' }, h('span', { class: 'k' }, t('Neomluveno')),
              h('span', { class: 'v zn-abs' + (tm.NotExcusedHours ? ' bad' : '') }, String(tm.NotExcusedHours || 0))));
        } else rows.push(h('div', { class: 'kv' }, h('span', { class: 'k' }, t('Absence')),
          h('span', { class: 'v' }, h('span', { class: 'zn-abs' }, String(tm.AbsentHours)), h('span', { class: 'zn-abs-sep' }, ' | '),
            h('span', { class: 'zn-abs' + (tm.NotExcusedHours ? ' bad' : '') }, String(tm.NotExcusedHours || 0)),
            h('span', { class: 'zn-abs-l' }, t('Celkem | Neomluveno')))));
      }
      if (tm.AchievementText) rows.push(h('div', { class: 'kv' }, h('span', { class: 'k' }, t('Hodnocení')), h('span', { class: 'v zn-ach' }, BK.ui.icon('certificate', 18), str(tm.AchievementText))));
      if (tm.CertificateDate) rows.push(h('div', { class: 'kv' }, h('span', { class: 'k' }, t('Vysvědčení')), h('span', { class: 'v' }, BK.util.fmtDate(tm.CertificateDate))));
      return BK.ui.card([
        h('div', { class: 'zn-sum-head' },
          h('div', { class: 'zn-sum-title' },
            h('span', { class: 'zn-sum-t' }, t('Pololetí {s}', { s: trim(tm.SemesterName) || tm.Semester }) + ' ' + str(tm.SchoolYear)),
            h('span', { class: 'zn-sum-sub' }, t('Ročník: {g}', { g: trim(tm.GradeName) || tm.Grade }))),
          cells),
        tags.length ? h('div', { class: 'zn-tags' }, tags) : null,
        rows.length ? h('div', { class: 'kv-list' }, rows) : null,
        !has && tm.Closed ? h('p', { class: 'zn-sum-empty' }, t('Žádné položky')) : null
      ], { cls: 'zn-sum' + (cur ? ' cur' : '') });
    }));
  }

  function measureTone(m) {
    var s = (str(m.TypeId) + ' ' + str(m.TypeLabel)).toLowerCase();
    if (/pochval|^p/.test(s)) return '--ok';
    if (/důtk|dutk|^d/.test(s)) return '--danger';
    return '--warn';
  }

  function measuresList(data) {
    var list = ((data && data.PedagogicalMeasures) || []).slice().sort(function (a, b) {
      return str(a.Date) < str(b.Date) ? 1 : str(a.Date) > str(b.Date) ? -1 : 0;
    });
    if (!list.length) return h('div', { class: 'state' }, h('p', null, t('Žádné položky')));
    var out = [];
    var last = null;
    list.forEach(function (m) {
      var key = str(m.SchoolYear) + '|' + str(m.Semester);
      if (key !== last) {
        last = key;
        out.push(BK.ui.section(str(m.SchoolYear) + ' · ' + t('Pololetí {s}', { s: str(m.Semester) })));
      }
      var tone = measureTone(m);
      out.push(BK.ui.card([
        h('div', { class: 'zn-ms-head' },
          h('span', { class: 'zn-ms-ic', style: { color: 'var(' + tone + ')' } }, BK.ui.icon(tone === '--ok' ? 'thumb-up' : 'alert-triangle', 20)),
          h('span', { class: 'zn-ms-type' }, str(m.TypeLabel)),
          h('span', { class: 'zn-ms-date' }, BK.util.fmtDate(m.Date))),
        trim(m.Text) ? h('div', { class: 'zn-ms-text' }, BK.ui.html(str(m.Text))) : null,
        trim(m.ActualGradeName) ? h('div', { class: 'zn-ms-grade' }, t('Ročník: {g}', { g: trim(m.ActualGradeName) })) : null
      ], { cls: 'zn-ms' }));
    });
    return h('div', { class: 'zn-ms-list' }, out);
  }

  function renderSemester(el, params, query) {
    return whenUser(el, function () {
      if (!BK.user.hasRight('Marks', 'ShowFinalMarks')) {
        locked(el);
        return;
      }
      var manners = BK.user.hasRight('Marks', 'ShowManners');
      var items = [{ id: 'znamky', label: 'Známky' }, { id: 'prehled', label: 'Přehled' }];
      if (manners) items.push({ id: 'opatreni', label: BK.uiStyle.current() === 'modern' ? 'Opatření' : 'Výchovná opatření' });
      var ids = items.map(function (x) { return x.id; });
      var entry = BK.router.current ? BK.router.current().state : {};
      var tab = entry.tab || query.tab || BK.setting('marks.semesterTab', 'znamky');
      if (ids.indexOf(tab) < 0) tab = 'znamky';
      entry.tab = tab;
      var st = { terms: null, termsErr: null, measures: null, measuresErr: null };
      var body = h('div', { class: 'zn-body zn-sem' });
      el.appendChild(body);
      var tb = BK.ui.tabs({
        items: items,
        value: tab,
        swipe: el,
        onChange: function (id) {
          entry.tab = tab = id;
          BK.setSetting('marks.semesterTab', id);
          draw();
          window.scrollTo(0, 0);
        }
      });
      tb.el.classList.add('zn-tabs');
      BK.ui.setTabs(tb.el);
      var finals = BK.load(BK.Q.marksFinal, function (data) {
        st.terms = sortTerms((data && data.CertificateTerms) || []);
        st.termsErr = null;
        if (tab !== 'opatreni') draw();
      }, { el: body, skeleton: 'list', error: function (err, rendered) {
        if (rendered) {
          if (!err.bridge) BK.ui.toast(BK.ui.errorText(err));
          return;
        }
        st.termsErr = err;
        if (tab !== 'opatreni') draw();
      } });
      if (manners) {
        BK.load(BK.Q.measures, function (data) {
          st.measures = data;
          st.measuresErr = null;
          if (tab === 'opatreni') draw();
        }, { skeleton: false, error: function (err, rendered) {
          if (rendered) return;
          st.measuresErr = err;
          if (tab === 'opatreni') draw();
        } });
      }
      function draw() {
        body.textContent = '';
        if (tab === 'opatreni') {
          if (!st.measures && !st.measuresErr) return body.appendChild(BK.ui.skeleton('list'));
          body.appendChild(st.measuresErr ? BK.ui.errorState(st.measuresErr, function () { BK.refresh(); }) : measuresList(st.measures));
          return;
        }
        if (!st.terms && !st.termsErr) return body.appendChild(BK.ui.skeleton('list'));
        if (st.termsErr) {
          body.appendChild(BK.ui.errorState(st.termsErr, function () { finals.reload(true); }));
          return;
        }
        body.appendChild(tab === 'znamky' ? finalTable(st.terms) : summary(st.terms));
      }
    });
  }

  function renderMeasures(el) {
    return whenUser(el, function () {
      if (!BK.user.hasRight('Marks', 'ShowManners')) {
        locked(el);
        return;
      }
      var body = h('div', { class: 'zn-body zn-sem' });
      el.appendChild(body);
      BK.load(BK.Q.measures, function (data) {
        body.textContent = '';
        body.appendChild(measuresList(data));
      }, { el: body, skeleton: 'list' });
    });
  }

  BK.route('#/znamky', { title: 'Známky', nav: 'marks', cls: 'marks', render: renderMarks });
  BK.route('#/pololeti', { title: 'Pololetí', nav: 'semester', cls: 'marks', render: renderSemester });
  BK.route('#/opatreni', { title: 'Výchovná opatření', nav: 'semester', cls: 'marks', render: renderMeasures });
})();
