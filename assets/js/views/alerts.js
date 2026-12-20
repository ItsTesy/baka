(function () {
  'use strict';
  var BK = window.BK;
  if (!BK.mods) return;
  var ui = BK.ui, h = BK.util.h, t = BK.t;
  var key = 'betterNotifications';
  var rulesKey = 'notificationRules';
  var limit = 32;
  var labels = {
    'Typ upozornění': ['Notification type', 'Тип сповіщення', 'Loại thông báo'],
    'Pravidla upozornění': ['Notification rules', 'Правила сповіщень', 'Quy tắc thông báo'],
    'Tento typ upozornění je vypnutý.': ['This notification type is off.', 'Цей тип сповіщень вимкнено.', 'Loại thông báo này đang tắt.'],
    'Přidat pravidlo': ['Add rule', 'Додати правило', 'Thêm quy tắc'],
    'Upravit pravidlo': ['Edit rule', 'Змінити правило', 'Sửa quy tắc'],
    'Pořadí pravidla': ['Rule position', 'Позиція правила', 'Thứ tự quy tắc'],
    'Vyučující': ['Teacher', 'Учитель', 'Giáo viên'],
    'Odesílatel': ['Sender', 'Відправник', 'Người gửi'],
    'Bez omezení': ['Any', 'Без обмежень', 'Bất kỳ'],
    'Porovnání': ['Comparison', 'Порівняння', 'So sánh'],
    'Přesně': ['Exactly', 'Точно', 'Bằng'],
    'Nebo lepší': ['Or better', 'Або краще', 'Hoặc tốt hơn'],
    'Nebo horší': ['Or worse', 'Або гірше', 'Hoặc kém hơn'],
    'Připomenutí úkolů': ['Homework reminders', 'Нагадування про завдання', 'Nhắc nhở bài tập'],
    'Připomenutí akcí': ['Event reminders', 'Нагадування про події', 'Nhắc nhở sự kiện'],
    'Zvuk a vibrace': ['Sound and vibration', 'Звук і вібрація', 'Âm thanh và rung'],
    'Zvuk': ['Sound', 'Звук', 'Âm thanh'],
    'Bez zvuku': ['Silent', 'Без звуку', 'Im lặng'],
    'Podle nastavení iOS': ['Use iOS settings', 'За налаштуваннями iOS', 'Theo cài đặt iOS'],
    'Zatím nemáte žádná pravidla. Upozornění používají nastavení iOS.': [
      'No rules yet. Notifications use your iOS settings.', 'Правил ще немає. Сповіщення використовують налаштування iOS.', 'Chưa có quy tắc. Thông báo dùng cài đặt iOS.'],
    'Podle typu upozornění': ['Use notification type settings', 'За типом сповіщення', 'Theo loại thông báo'],
    'Výchozí tón a krátká vibrace': ['Default tone and short vibration', 'Стандартний звук і коротка вібрація', 'Âm mặc định và rung ngắn'],
    'Jiný tón a dvě vibrace': ['Alternate tone and two vibrations', 'Інший звук і дві вібрації', 'Âm khác và rung hai lần'],
    'Pouze vibrace': ['Vibration only', 'Лише вібрація', 'Chỉ rung'],
    'Bez zvuku a vibrací': ['No sound or vibration', 'Без звуку й вібрації', 'Không âm thanh hoặc rung'],
    'Pro úpravu pravidel vypněte režim pro snímky obrazovky.': ['Turn off screenshot mode to edit rules.', 'Щоб змінити правила, вимкніть режим знімків екрана.', 'Tắt chế độ chụp màn hình để sửa quy tắc.'],
    'Zatím nemáte žádná pravidla. Upozornění používají nastavení Androidu.': [
      'No rules yet. Notifications use your Android settings.', 'Правил ще немає. Сповіщення використовують налаштування Android.', 'Chưa có quy tắc. Thông báo dùng cài đặt Android.'],
    'Pro celé upozornění platí první pravidlo, které splní alespoň jedna položka.': [
      'The first rule matching any item applies to the whole notification.',
      'Перше правило, якому відповідає хоча б один запис, діє на все сповіщення.',
      'Quy tắc đầu tiên khớp với bất kỳ mục nào sẽ áp dụng cho cả thông báo.'],
    'Android může zvuk i vibrace změnit nebo vypnout. Pokud jiný tón není dostupný, použije se výchozí.': [
      'Android can change or silence sounds and vibrations. If no alternate tone is available, Android uses the default.',
      'Android може змінити чи вимкнути звук і вібрацію. Якщо іншого звуку немає, Android використає стандартний.',
      'Android có thể thay đổi hoặc tắt âm thanh và rung. Nếu không có âm khác, Android sẽ dùng âm mặc định.'],
    'Při skrytých známkách se pravidla podle hodnoty známky nepoužijí.': [
      'Rules based on mark values are paused while marks are hidden.',
      'Коли оцінки приховано, правила за значенням оцінки не діють.',
      'Quy tắc theo giá trị điểm sẽ tạm dừng khi ẩn điểm.'],
    'Výběr vychází z načtených dat školy. Chybí-li položka, otevřete příslušnou část aplikace a vraťte se sem.': [
      'Choices come from school data already loaded. If an option is missing, open that part of the app and come back.',
      'Варіанти взято із завантажених шкільних даних. Якщо чогось бракує, відкрийте відповідний розділ і поверніться сюди.',
      'Các mục lấy từ dữ liệu trường đã tải. Nếu thiếu, hãy mở phần tương ứng trong ứng dụng rồi quay lại đây.'],
    'Můžete mít nejvýše 32 pravidel.': ['You can have up to 32 rules.', 'Можна додати до 32 правил.', 'Bạn có thể thêm tối đa 32 quy tắc.'],
    'Nadpis upozornění': ['Notification title', 'Заголовок сповіщення', 'Tiêu đề thông báo'],
    'Text upozornění': ['Notification body', 'Текст сповіщення', 'Nội dung thông báo'],
    'Ukázka upozornění': ['Example notification', 'Приклад сповіщення', 'Thông báo mẫu'],
    'Obnovit šablonu': ['Reset template', 'Скинути шаблон', 'Đặt lại mẫu'],
    'Původní nadpis {title}, text {body}, počet položek {count}, jméno {profile}, datum {date}.': [
      'Use {title} and {body} for the original text, {count} for the item count, {profile} for the name and {date} for the date.',
      'Початковий заголовок {title}, текст {body}, кількість записів {count}, ім’я {profile}, дата {date}.',
      'Tiêu đề gốc {title}, nội dung gốc {body}, số mục {count}, tên {profile}, ngày {date}.'],
    'Upozornit na tyto předměty': ['Notify me about these subjects', 'Сповіщати про ці предмети', 'Thông báo về các môn này'],
    'Filtr platí i pro připomínky.': ['The filter also applies to reminders.', 'Фільтр також діє для нагадувань.', 'Bộ lọc cũng áp dụng cho lời nhắc.'],
    'Pro jeden typ upozornění lze ztlumit až 100 předmětů.': ['You can mute up to 100 subjects per notification type.', 'Можна вимкнути до 100 предметів для кожного типу сповіщень.', 'Bạn có thể tắt tối đa 100 môn cho mỗi loại thông báo.'],
    'Načítám předměty…': ['Loading subjects…', 'Завантаження предметів…', 'Đang tải môn học…'],
    'Škola zatím neposkytla seznam předmětů.': ['The school has not listed any subjects yet.', 'Школа ще не надала список предметів.', 'Trường chưa cung cấp danh sách môn học.'],
    'Nastavení upozornění a doby klidu': ['Notifications and quiet hours', 'Сповіщення й тихі години', 'Thông báo và giờ yên tĩnh'],
    'Pro úpravu šablon vypněte režim pro snímky obrazovky.': ['Turn off screenshot mode to edit templates.', 'Щоб редагувати шаблони, вимкніть режим знімків екрана.', 'Tắt chế độ chụp màn hình để sửa mẫu.'],
    'Upozornění chodí jen pro uložené účty.': ['Only saved accounts receive notifications.', 'Сповіщення надходять лише для збережених акаунтів.', 'Chỉ tài khoản đã lưu mới nhận được thông báo.'],
    'Změny se ukládají po opuštění pole.': ['Changes are saved when you leave a field.', 'Зміни зберігаються після виходу з поля.', 'Thay đổi được lưu khi bạn rời khỏi ô.'],
    'Nový úkol': ['New homework', 'Нове домашнє завдання', 'Bài tập mới'],
    'Změna rozvrhu': ['Timetable change', 'Зміна розкладу', 'Thay đổi thời khóa biểu'],
    'Nová akce': ['New event', 'Нова подія', 'Sự kiện mới'],
    'Nové výchovné opatření': ['New educational measure', 'Новий виховний захід', 'Biện pháp giáo dục mới'],
    'Nová platba': ['New payment', 'Новий платіж', 'Khoản thanh toán mới']
  };
  Object.keys(labels).forEach(function (cs) {
    var a = labels[cs];
    if (!BK.I18N_DICT[cs]) BK.I18N_DICT[cs] = { en: a[0], uk: a[1], vi: a[2] };
  });

  function expand(source, vars, fallback, max) {
    if (!source.trim()) return fallback;
    var out = source.trim().replace(/\{(title|body|count|profile|date)\}/g, function (_, name) { return vars[name]; });
    var chars = Array.from(out);
    return chars.length > max ? chars.slice(0, max - 1).join('').trimEnd() + '…' : out;
  }

  function availableFeeds(rules) {
    var feeds = [
      { value: 'marks', label: 'Známky', module: 'Marks', title: 'Nová známka', sample: 'Matematika: 1 (Zlomky)', subjects: true },
      { value: 'homework', label: 'Úkoly', module: 'Homeworks', title: 'Nový úkol', sample: 'Fyzika, 6. 10.', subjects: true },
      { value: 'timetable', label: 'Rozvrh', module: 'Timetable', title: 'Změna rozvrhu', sample: '08:00 Český jazyk (204)', subjects: true },
      { value: 'komens', label: 'Komens', module: 'Komens', title: 'Komens', sample: 'Školní výlet' },
      { value: 'events', label: 'Plán akcí', module: 'Events', title: 'Nová akce', sample: 'Divadlo, 21. 10.' },
      { value: 'measures', label: 'Výchovná opatření', module: 'Marks', right: 'ShowManners', title: 'Nové výchovné opatření', sample: 'Pochvala, 7. 10.' },
      { value: 'payments', label: 'Pravidelné platby', module: 'Payments', right: 'RegularPaymentsEnabled', title: 'Nová platba', sample: 'Sport: 120 CZK' }
    ];
    if (rules) feeds.push(
      { value: 'classification', label: 'Plánovaná klasifikace', module: 'Timetable', subjects: true },
      { value: 'homeworkReminder', label: 'Připomenutí úkolů', module: 'Homeworks', subjects: true },
      { value: 'eventReminder', label: 'Připomenutí akcí', module: 'Events' }
    );
    return feeds.filter(function (feed) {
      if (!BK.user.data) return !rules;
      if (rules && feed.value === 'komens') return BK.user.hasRight('Komens', 'ShowReceivedMessages') ||
        BK.user.hasRight('Komens', 'ShowNoticeBoardMessages');
      if (feed.value === 'payments' && !BK.user.isStudent() && !BK.user.isParent()) return false;
      return feed.right ? BK.user.hasRight(feed.module, feed.right) : BK.user.hasModule(feed.module);
    });
  }

  function notificationsLink() {
    return ui.list([ui.row({ title: t('Nastavení upozornění a doby klidu'),
      href: BK.uiStyle.current() === 'modern' && !BK.profile.oneTime ? '#/nastaveni/notifikace' : '#/nastaveni' })]);
  }

  function sources(mail) {
    var specs = [];
    function add(module, spec) { if (!BK.user.data || BK.user.hasModule(module)) specs.push(spec); }
    add('Subjects', BK.Q.subjects);
    add('Timetable', BK.Q.timetableThisWeek());
    add('Timetable', BK.Q.timetableNextWeek());
    add('Marks', BK.Q.marks);
    add('Homeworks', BK.Q.homeworks());
    if (mail && BK.user.hasRight('Komens', 'ShowReceivedMessages')) specs.push(BK.Q.komensReceived);
    if (mail && BK.user.hasRight('Komens', 'ShowNoticeBoardMessages')) specs.push(BK.Q.komensNoticeboard);
    return specs;
  }

  function remember(map, id, label) {
    if (typeof id !== 'string' && !Number.isSafeInteger(id)) return;
    id = String(id);
    if (!id.trim() || id.length > 128 || /[\x00-\x1f\x7f]/.test(id)) return;
    if (!map.has(id) || map.get(id) === id) map.set(id, typeof label === 'string' && label.trim() || id);
  }

  function collect(result, subjects, teachers, senders) {
    if (!result || !result.data) return;
    var data = result.data;
    function subject(row) {
      if (!row) return;
      var s = row.Subject || row;
      remember(subjects, s.SubjectID == null ? s.Id : s.SubjectID, s.SubjectName || s.Name || s.SubjectAbbrev || s.Abbrev);
      if (!teachers) return;
      remember(teachers, row.TeacherID, row.TeacherName || row.TeacherAbbrev);
      if (row.Teacher) remember(teachers, row.Teacher.Id, row.Teacher.Name || row.Teacher.Abbrev);
      if (Array.isArray(row.Marks)) row.Marks.forEach(function (m) {
        if (m) remember(teachers, m.TeacherId, m.TeacherName);
      });
    }
    if (Array.isArray(data.Subjects)) data.Subjects.forEach(subject);
    if (Array.isArray(data.Homeworks)) data.Homeworks.forEach(subject);
    if (teachers && Array.isArray(data.Teachers)) data.Teachers.forEach(function (x) {
      if (x) remember(teachers, x.Id, x.Name || x.Abbrev);
    });
    if (senders && Array.isArray(data.Messages)) data.Messages.forEach(function (m) {
      if (m && m.Sender) remember(senders, m.Sender.Id, m.Sender.Name);
    });
  }

  function render(el) {
    if (BK.mod('privacy')) {
      el.appendChild(ui.card(h('p', null, t('Pro úpravu šablon vypněte režim pro snímky obrazovky.'))));
      return;
    }
    var session = BK.session, token = BK.router.token();
    function live() {
      return session === BK.session && token === BK.router.token() && BK.mod(key) && !BK.mod('privacy');
    }
    var feeds = availableFeeds(false), modern = BK.uiStyle.current() === 'modern', settingsLink = notificationsLink();
    if (!feeds.length) {
      el.append(ui.empty('lock', t('Tato funkce není pro váš účet dostupná.')), settingsLink);
      return;
    }
    var feed = feeds[0], subjects = new Map(), pending = true, error = '';
    var title = ui.field({ label: 'Nadpis upozornění', placeholder: t('Výchozí') + ': {title}', maxlength: 120, onInput: preview });
    var body = ui.field({ label: 'Text upozornění', placeholder: t('Výchozí') + ': {body}', type: 'textarea', rows: 3, maxlength: 600, onInput: preview });
    var heading = h('strong'), message = h('div');
    var list = h('div', { class: 'notification-subjects' });
    var reset = ui.button({ label: 'Obnovit šablonu', kind: 'tertiary', onClick: function () {
      title.value(''); body.value(''); saveTemplate(); preview();
    } });
    var picker = ui.select({ label: 'Typ upozornění', options: feeds, value: feed.value, onChange: function (id) {
      feed = feeds.find(function (item) { return item.value === id; });
      draw();
    } });
    function rule() { return BK.mods.get(key, {})[feed.value] || {}; }
    function update(fields) {
      if (!live()) return;
      var next = Object.assign({}, BK.mods.get(key, {}));
      next[feed.value] = Object.assign({}, rule(), fields);
      BK.mods.put(key, next);
    }
    function saveTemplate() { update({ title: title.value().trim(), body: body.value().trim() }); }
    title.input.addEventListener('change', saveTemplate);
    body.input.addEventListener('change', saveTemplate);
    function preview() {
      if (!live()) return;
      var name = BK.profile.name || '';
      var sample = { title: t(feed.title), body: feed.sample, profile: name, count: '1', date: BK.util.isoDate() };
      if (feed.value === 'marks' && BK.mod('gradeSpoilers')) sample.body = 'Matematika';
      if (BK.profiles.length > 1) sample.title += ' (' + name + ')';
      heading.textContent = expand(title.value(), sample, sample.title, 180).replace(/[\r\n]/g, ' ');
      message.textContent = expand(body.value(), sample, sample.body, 4000);
      reset.disabled = !title.value() && !body.value();
    }
    function drawSubjects() {
      list.textContent = '';
      if (!feed.subjects) return;
      list.appendChild(ui.section('Upozornit na tyto předměty'));
      if (feed.value !== 'marks') list.appendChild(h('p', { class: 'st-note' }, t('Filtr platí i pro připomínky.')));
      var saved = rule().muted;
      var muted = new Set(Array.isArray(saved) ? saved : []);
      var ids = Array.from(new Set(Array.from(subjects.keys()).concat(Array.from(muted))));
      function name(id) { return subjects.get(id) || id; }
      if (ids.length) {
        ids.sort(function (a, b) { return name(a).localeCompare(name(b), 'cs'); });
        list.appendChild(ui.list(ids.map(function (id) {
          var toggle = ui.toggle({ label: name(id), checked: !muted.has(id), onChange: function (on) {
            if (!on && muted.size >= 100) {
              toggle.input.checked = true;
              ui.toast(t('Pro jeden typ upozornění lze ztlumit až 100 předmětů.'));
              return;
            }
            if (on) muted.delete(id); else muted.add(id);
            update({ muted: Array.from(muted) });
          } });
          return toggle.el;
        })));
      }
      if (error) list.appendChild(ui.errorState(error, loadSubjects));
      else if (pending || !ids.length) list.appendChild(h('p', { class: 'st-note', role: 'status' },
        t(pending ? 'Načítám předměty…' : 'Škola zatím neposkytla seznam předmětů.')));
    }
    function draw() {
      var r = rule();
      title.value(r.title || ''); body.value(r.body || '');
      preview(); drawSubjects();
    }
    if (BK.profile.oneTime) el.appendChild(h('p', { class: 'st-note' }, t('Upozornění chodí jen pro uložené účty.')));
    var fields = ui.card([modern ? null : picker.el, title.el, body.el,
      h('p', { class: 'muted' }, t('Původní nadpis {title}, text {body}, počet položek {count}, jméno {profile}, datum {date}.')),
      h('p', { class: 'muted' }, t('Změny se ukládají po opuštění pole.')), reset], { cls: 'notification-template' });
    var sample = ui.card(h('div', { class: 'notification-sample', role: 'status' }, heading, message));
    if (modern) el.append(picker.el, ui.section('Ukázka upozornění'), sample, fields);
    else el.append(fields, ui.section('Ukázka upozornění'), sample);
    el.append(list, settingsLink);
    draw();
    if (!feeds.some(function (item) { return item.subjects; })) return;
    var specs = sources(false);
    function load(result) { collect(result, subjects); }
    function loadSubjects() {
      if (!live()) return;
      if (error) { error = ''; pending = true; drawSubjects(); }
      Promise.all(specs.map(function (s) { return BK.api.peek(s.method, s.path, s.body); })).then(function (cached) {
        if (!live()) return;
        cached.forEach(load);
        if (!subjects.size) return BK.api.fetch(specs[0]).then(load);
      }).catch(function (e) { error = e; }).then(function () {
        pending = false;
        if (live()) drawSubjects();
      });
    }
    loadSubjects();
  }

  var presets = BK.ios ? [
    { value: 'silent', label: 'Bez zvuku' },
    { value: 'default', label: 'Podle nastavení iOS' }
  ] : [
    { value: 'short', label: 'Výchozí tón a krátká vibrace' },
    { value: 'double', label: 'Jiný tón a dvě vibrace' },
    { value: 'vibrate', label: 'Pouze vibrace' },
    { value: 'silent', label: 'Bez zvuku a vibrací' },
    { value: 'default', label: 'Podle typu upozornění' }
  ];
  var comparisons = [
    { value: 'eq', label: 'Přesně' },
    { value: 'better', label: 'Nebo lepší' },
    { value: 'worse', label: 'Nebo horší' }
  ];
  var grades = [{ value: 0, label: 'Bez omezení' }];
  for (var n = 1; n <= 5; n += 0.5) grades.push({ value: n, label: String(n).replace('.5', '-'), literal: true });

  function option(list, value) { return list.find(function (item) { return item.value === value; }); }

  function presetValue(rule) {
    if (BK.ios && rule.preset === 'vibrate') return 'silent';
    if (BK.ios && (rule.preset === 'short' || rule.preset === 'double')) return 'default';
    return rule.preset;
  }

  function choices(map, selected) {
    var items = Array.from(map, function (pair) { return { value: pair[0], label: pair[1], literal: true }; });
    if (selected && !map.has(selected)) items.push({ value: selected, label: selected, literal: true });
    items.sort(function (a, b) { return a.label.localeCompare(b.label, 'cs'); });
    items.unshift({ value: '', label: 'Bez omezení' });
    return items;
  }

  function renderRules(el) {
    function note(label) { return h('p', { class: 'st-note' }, t(label)); }
    if (BK.mod('privacy') || BK.profile.oneTime) {
      el.appendChild(note(BK.profile.oneTime ? 'Upozornění chodí jen pro uložené účty.' : 'Pro úpravu pravidel vypněte režim pro snímky obrazovky.'));
      return;
    }
    var feeds = availableFeeds(true);
    if (!feeds.length) {
      el.appendChild(ui.empty('lock', t('Tato funkce není pro váš účet dostupná.')));
      return;
    }
    var session = BK.session, token = BK.router.token(), pid = BK.profile.id;
    function live() {
      return session === BK.session && token === BK.router.token() && BK.profile && BK.profile.id === pid &&
        BK.mod(rulesKey) && !BK.mod('privacy');
    }
    var prefs = Object.assign({}, BK.SETTING_DEFAULTS.notify, BK.setting('notify'), BK.setting('notify.' + pid));
    feeds.forEach(function (feed) {
      if (!prefs[feed.value]) feed.meta = t('Tento typ upozornění je vypnutý.');
    });
    var subjects = new Map(), teachers = new Map(), senders = new Map();
    var saved = BK.mods.get(rulesKey, []);
    var rules = Array.isArray(saved) ? saved.slice(0, limit) : [];
    var list = h('div', { class: 'notification-rules stack' });
    var add = ui.button({ label: 'Přidat pravidlo', disabled: true, onClick: function () { edit(rules.length); } });
    el.append(note('Pro celé upozornění platí první pravidlo, které splní alespoň jedna položka.'), list,
      h('div', { class: 'st-actions' }, add));
    if (!BK.ios) el.appendChild(note('Android může zvuk i vibrace změnit nebo vypnout. Pokud jiný tón není dostupný, použije se výchozí.'));
    el.appendChild(notificationsLink());

    function draw() {
      list.textContent = '';
      add.disabled = rules.length >= limit;
      var rows = [];
      rules.forEach(function (rule, i) {
        var feed = rule && option(feeds, rule.feed), preset = rule && option(presets, presetValue(rule));
        if (!feed || !preset) return;
        var conditions = feed.meta ? [feed.meta] : [];
        var grade = option(grades, rule.grade), comparison = option(comparisons, rule.comparison || 'eq');
        if (grade && grade.value && comparison) conditions.push(t('Známka') + ': ' + grade.label +
          (comparison.value === 'eq' ? '' : ' ' + t(comparison.label).toLocaleLowerCase()));
        if (rule.subject) conditions.push(subjects.get(rule.subject) || rule.subject);
        if (rule.teacher) conditions.push((rule.feed === 'komens' ? senders : teachers).get(rule.teacher) || rule.teacher);
        rows.push(ui.row({ title: (i + 1) + '. ' + t(feed.label) + ' · ' + t(preset.label),
          meta: conditions.join(' · '), onClick: function () { edit(i); } }));
      });
      list.appendChild(rows.length ? ui.list(rows) : note(BK.ios ? 'Zatím nemáte žádná pravidla. Upozornění používají nastavení iOS.' :
        'Zatím nemáte žádná pravidla. Upozornění používají nastavení Androidu.'));
      if (rules.length >= limit) list.appendChild(note('Můžete mít nejvýše 32 pravidel.'));
      if (BK.mod('gradeSpoilers') && option(feeds, 'marks')) {
        list.appendChild(note('Při skrytých známkách se pravidla podle hodnoty známky nepoužijí.'));
      }
    }

    function edit(index) {
      if (!live()) return;
      var old = rules[index];
      if (!old && rules.length >= limit) return;
      var draft = old ? Object.assign({}, old) : { feed: feeds[0].value, preset: presets[0].value };
      var position = index, fields = h('div', { class: 'stack' });
      function select(label, options, value, change) {
        return ui.select({ label: label, options: options, value: value, onChange: change }).el;
      }
      function condition(label, key, values) {
        if (!values.size && !draft[key]) return;
        fields.appendChild(select(label, choices(values, draft[key]), draft[key] || '', function (id) {
          if (id) draft[key] = id; else delete draft[key];
        }));
      }
      function drawFields() {
        fields.textContent = '';
        var feed = option(feeds, draft.feed);
        if (feed.subjects) {
          condition('Předmět', 'subject', subjects);
          condition('Vyučující', 'teacher', teachers);
        } else if (feed.value === 'komens') condition('Odesílatel', 'teacher', senders);
        if (feed.value === 'marks') {
          fields.appendChild(select('Známka', grades, draft.grade || 0, function (grade) {
            if (grade) { draft.grade = grade; draft.comparison = draft.comparison || 'eq'; }
            else { delete draft.grade; delete draft.comparison; }
            drawFields();
          }));
          if (draft.grade) fields.appendChild(select('Porovnání', comparisons, draft.comparison || 'eq',
            function (value) { draft.comparison = value; }));
        }
        if (feed.subjects || feed.value === 'komens') {
          fields.appendChild(note('Výběr vychází z načtených dat školy. Chybí-li položka, otevřete příslušnou část aplikace a vraťte se sem.'));
        }
      }
      function commit(remove) {
        if (!live() || sheet.closed || !option(availableFeeds(true), draft.feed)) return;
        var next = rules.slice();
        if (old) next.splice(index, 1);
        if (!remove) next.splice(position, 0, draft);
        BK.mods.put(rulesKey, next.length ? next : null);
        rules = next;
        sheet.close();
        draw();
      }
      var content = [
        select('Typ upozornění', feeds, draft.feed, function (feed) {
          if (feed === draft.feed) return;
          draft = { feed: feed, preset: draft.preset };
          drawFields();
        }), fields,
        select(BK.ios ? 'Zvuk' : 'Zvuk a vibrace', presets, presetValue(draft), function (preset) { draft.preset = preset; })
      ];
      var total = rules.length + (old ? 0 : 1);
      if (total > 1) content.push(select('Pořadí pravidla', Array.from({ length: total }, function (_, i) {
        return { value: i, label: String(i + 1), literal: true };
      }), position, function (i) { position = i; }));
      if (old) content.push(ui.button({ label: 'Smazat', kind: 'tertiary', onClick: function () { commit(true); } }));
      drawFields();
      var sheet = ui.sheet({ title: old ? 'Upravit pravidlo' : 'Přidat pravidlo',
        content: [h('div', { class: 'stack', style: { overflowWrap: 'anywhere' } }, content)], actions: [
        ui.button({ label: 'Zrušit', kind: 'secondary', onClick: function () { sheet.close(); } }),
        ui.button({ label: 'Uložit', onClick: function () { commit(false); } })
      ] });
    }

    function load() {
      if (!live()) return;
      list.textContent = '';
      list.appendChild(h('p', { class: 'st-note', role: 'status' }, t('Načítám') + '…'));
      Promise.all(sources(true).map(function (s) { return BK.api.peek(s.method, s.path, s.body); })).then(function (cached) {
        if (!live()) return;
        cached.forEach(function (result) { collect(result, subjects, teachers, senders); });
        if (BK.teacherAlias) teachers.forEach(function (_, id) {
          var alias = BK.teacherAlias(id);
          if (alias && alias.name) teachers.set(id, alias.name);
        });
        draw();
      }, function (error) {
        if (!live()) return;
        list.textContent = '';
        list.appendChild(ui.errorState(error, load));
      });
    }
    load();
  }

  BK.mods.add(key, 'tools', 'BetterNotifications', [
    'Upravte nadpis a text upozornění. Pro známky, úkoly a rozvrh vyberte předměty.',
    'Edit notification titles and text. Choose which subjects trigger marks, homework and timetable alerts.',
    'Змініть заголовок і текст сповіщень. Виберіть предмети для сповіщень про оцінки, домашні завдання та розклад.',
    'Sửa tiêu đề và nội dung thông báo. Chọn môn học để nhận thông báo về điểm, bài tập và thời khóa biểu.'
  ], render, [rulesKey, 'muteSenders', 'tomorrowBriefing']);

  BK.mods.add(rulesKey, 'tools', 'Pravidla upozornění', BK.ios ? [
    'Ztište upozornění podle známky, vyučujícího nebo předmětu. Pravidla platí jen pro zapnutá upozornění tohoto účtu.',
    'Silence alerts by mark, teacher or subject. Rules apply only to notifications enabled for this account.',
    'Вимикайте звук за оцінкою, учителем або предметом. Правила діють лише для ввімкнених сповіщень цього акаунта.',
    'Tắt âm thông báo theo điểm, giáo viên hoặc môn học. Quy tắc chỉ áp dụng cho thông báo đã bật của tài khoản này.'
  ] : [
    'Vyberte zvuk a vibrace podle známky, vyučujícího nebo předmětu. Pravidla platí jen pro zapnutá upozornění tohoto účtu.',
    'Choose sounds and vibrations by mark, teacher or subject. Rules apply only to notifications enabled for this account.',
    'Виберіть звук і вібрацію за оцінкою, учителем або предметом. Правила діють лише для ввімкнених сповіщень цього акаунта.',
    'Chọn âm thanh và rung theo điểm, giáo viên hoặc môn học. Quy tắc chỉ áp dụng cho thông báo đã bật của tài khoản này.'
  ], renderRules, [key, 'muteSenders', 'gradeSpoilers']);
})();
