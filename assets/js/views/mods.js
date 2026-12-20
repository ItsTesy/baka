(function () {
  'use strict';
  var BK = window.BK;
  var ui = BK.ui;
  var h = BK.util.h;
  var t = BK.t;
  var labels = {
    'Úpravy Baka': ['Baka Mods', 'Моди Baka', 'Bản mod Baka'],
    'Skrytá známka': ['Hidden mark', 'Прихована оцінка', 'Điểm đã ẩn'],
    'Nástroje': ['Tools', 'Інструменти', 'Công cụ'],
    'Nouzový režim úprav': ['Mod safe mode', 'Безпечний режим модів', 'Chế độ an toàn cho bản mod'],
    'Pozastaví všechny úpravy. Nastavení zůstane uložené.': ['Pause all mods without losing their settings.', 'Призупинити всі моди, зберігши їхні налаштування.', 'Tạm dừng tất cả bản mod và giữ nguyên cài đặt.'],
    'Pozastaví se i zámek aplikace. Telefon vyžádá ověření.': ['This also pauses AppLock. Your phone will ask you to authenticate.', 'Блокування також буде призупинено. Телефон попросить підтвердити особу.', 'Khóa ứng dụng cũng sẽ tạm dừng. Điện thoại sẽ yêu cầu xác thực.'],
    'Úpravy jsou pozastavené.': ['Mods are paused.', 'Моди призупинено.', 'Các bản mod đang tạm dừng.'],
    'Volitelné doplňky': ['Optional integrations', 'Додаткові інтеграції', 'Tiện ích tùy chọn'],
    'Používat úpravu': ['Enable mod', 'Увімкнути мод', 'Bật bản mod'],
    'Vývoj průměru': ['Average over time', 'Динаміка середнього бала', 'Biến động điểm trung bình'],
    'Poznámky k hodinám': ['Lesson notes', 'Нотатки до уроків', 'Ghi chú tiết học'],
    'Zkratky na liště': ['Navigation shortcuts', 'Ярлики на панелі', 'Lối tắt điều hướng'],
    'Vlastní gesta': ['Custom gestures', 'Власні жести', 'Cử chỉ tùy chỉnh'],
    'Vlastní písma': ['Custom fonts', 'Власні шрифти', 'Phông chữ tùy chỉnh'],
    'Galerie motivů': ['Theme gallery', 'Галерея тем', 'Bộ sưu tập chủ đề'],
    'Vlastní upozornění': ['Custom notifications', 'Власні сповіщення', 'Thông báo tùy chỉnh'],
    'Zámek aplikace': ['AppLock', 'Блокування застосунку', 'Khóa ứng dụng'],
    'Nastavení: {name}': ['Configure {name}', 'Налаштувати {name}', 'Cấu hình {name}'],
    'Změnu se nepodařilo uložit.': ['Could not save this change.', 'Не вдалося зберегти зміни.', 'Không lưu được thay đổi.'],
    'Zamknout nyní': ['Lock now', 'Заблокувати зараз', 'Khóa ngay'],
    'Zámek lze nastavit jen v mobilní aplikaci s uloženým účtem.': ['Set up AppLock in the mobile app with a saved account.', 'Налаштуйте блокування в мобільному застосунку зі збереженим обліковим записом.', 'Thiết lập khóa trong ứng dụng di động với tài khoản đã lưu.'],
    'Zámek skryje obsah oznámení a náhled aplikace. Snímkům obrazovky nezabrání.': ['AppLock hides notification details and the app switcher preview. It can’t block screenshots.', 'Блокування приховує вміст сповіщень і попередній перегляд застосунку. Воно не блокує знімки екрана.', 'Khóa ứng dụng ẩn nội dung thông báo và bản xem trước ứng dụng. Tính năng này không chặn ảnh chụp màn hình.'],
    'Nejdřív v nastavení iPhonu zapněte kód zámku.': ['Set a passcode in iPhone Settings first.', 'Спочатку налаштуйте код допуску в параметрах iPhone.', 'Trước tiên hãy đặt mật mã trong Cài đặt iPhone.'],
    'Widgety a oznámení zůstávají mimo zámek aplikace.': ['AppLock does not hide widgets or notifications.', 'Блокування не приховує віджети й сповіщення.', 'Khóa ứng dụng không ẩn tiện ích và thông báo.'],
    'Hledat úpravy': ['Search mods', 'Шукати моди', 'Tìm bản mod'],
    'Jen zapnuté': ['Enabled only', 'Лише ввімкнені', 'Chỉ mục đang bật'],
    'Zapnuto: {n} z {total}': ['{n} of {total} enabled', 'Увімкнено: {n} з {total}', 'Đã bật {n}/{total}'],
    'Žádné úpravy neodpovídají filtru.': ['No mods match these filters.', 'За цими фільтрами нічого не знайдено.', 'Không có bản mod phù hợp.'],
    'Změny platí jen do odhlášení.': ['Changes last until you sign out.', 'Зміни діють до виходу з облікового запису.', 'Thay đổi chỉ có hiệu lực đến khi đăng xuất.'],
    'Změna se neuložila. Platí jen v této relaci.': ['Could not save this change. It only applies to this session.', 'Зберегти зміни не вдалося. Вони діють лише в цьому сеансі.', 'Không lưu được thay đổi. Thay đổi chỉ có hiệu lực trong phiên này.'],
    'Vlastní přehled': ['Custom dashboard', 'Власний огляд', 'Tùy chỉnh tổng quan'],
    'Skryjte moduly nebo změňte jejich pořadí pro tento účet.': ['Hide or reorder modules for this account.', 'Приховуйте модулі або змінюйте їх порядок для цього облікового запису.', 'Ẩn hoặc sắp xếp các mục cho tài khoản này.'],
    'Zaškrtnuté moduly se zobrazí na přehledu. V nabídce zůstanou všechny.': ['Checked modules appear on your dashboard. The menu still lists every module.', 'Позначені модулі з’являться в огляді. Усі модулі залишаться в меню.', 'Các mục đã chọn hiện trên trang tổng quan. Trình đơn vẫn liệt kê mọi mục.'],
    'Posunout výš: {name}': ['Move up: {name}', 'Перемістити вище: {name}', 'Đưa lên: {name}'],
    'Posunout níž: {name}': ['Move down: {name}', 'Перемістити нижче: {name}', 'Đưa xuống: {name}'],
    'Odpočet hodiny': ['Lesson countdown', 'Відлік часу уроку', 'Đếm ngược tiết học'],
    'Kolik minut zbývá do konce hodiny nebo do začátku další.': ['See minutes until the current lesson ends or the next one starts.', 'Хвилини до кінця уроку або до початку наступного.', 'Số phút đến khi hết tiết hoặc bắt đầu tiết tiếp theo.'],
    'Kompaktní rozvrh': ['Compact timetable', 'Компактний розклад', 'Thời khóa biểu gọn'],
    'Zmenší mezery mezi hodinami v denním i týdenním rozvrhu.': ['Fit more lessons in the day and week views.', 'Більше уроків на екрані в розкладі на день і тиждень.', 'Xem thêm tiết học trong chế độ ngày và tuần.'],
    'Učebna na prvním místě': ['Room first', 'Спочатку кабінет', 'Phòng học trước'],
    'Zobrazí učebnu před názvem předmětu.': ['Show the room before the subject.', 'Показувати кабінет перед назвою предмета.', 'Hiện phòng học trước tên môn.'],
    'Barevné známky': ['Grade colours', 'Кольорові оцінки', 'Màu điểm số'],
    'Rozliší číselné známky od 1 do 5 barvou.': ['Colour numeric grades from 1 to 5.', 'Розрізняйте оцінки від 1 до 5 за кольором.', 'Tô màu cho điểm số từ 1 đến 5.'],
    'Vlastní vážený průměr': ['Weighted average', 'Зважене середнє', 'Trung bình có trọng số'],
    'Spočítá průměr ze známek a jejich vah. Školní průměr nezmění.': ['Calculate an average from your marks and their weights. The school average stays unchanged.', 'Середнє за оцінками та їхньою вагою. Шкільне середнє не зміниться.', 'Tính trung bình theo điểm và trọng số. Điểm trung bình của trường không thay đổi.'],
    'Soukromí': ['Privacy', 'Приватність', 'Quyền riêng tư'],
    'Režim pro snímky obrazovky': ['Screenshot mode', 'Режим знімків екрана', 'Chế độ chụp màn hình'],
    'Skryje údaje o účtech a náhledy v Komens. Otevřené zprávy a formuláře zůstanou čitelné.': ['Hide account details and Komens previews. Open messages and forms stay readable.', 'Приховати дані облікових записів і попередній перегляд у Komens. Відкриті листи та форми залишаться видимими.', 'Ẩn thông tin tài khoản và xem trước trong Komens. Tin nhắn và biểu mẫu đã mở vẫn đọc được.'],
    'Účet {n}': ['Account {n}', 'Обліковий запис {n}', 'Tài khoản {n}'],
    'Pro úpravy a přenos účtů vypněte tento režim.': ['Turn off screenshot mode to manage or transfer accounts.', 'Вимкніть режим знімків екрана для керування обліковими записами або їх перенесення.', 'Tắt chế độ chụp màn hình để quản lý hoặc chuyển tài khoản.'],
    'Náhled zprávy je skrytý': ['Message preview hidden', 'Попередній перегляд приховано', 'Đã ẩn xem trước tin nhắn'],
    'Náhled konceptu je skrytý': ['Draft preview hidden', 'Попередній перегляд чернетки приховано', 'Đã ẩn xem trước bản nháp']
  };
  Object.keys(labels).forEach(function (key) {
    var a = labels[key];
    BK.I18N_DICT[key] = { en: a[0], uk: a[1], vi: a[2] };
  });

  var groups = { home: 'Přehled', grades: 'Známky', timetable: 'Rozvrh', komens: 'Komens',
    appearance: 'Vzhled', tools: 'Nástroje', privacy: 'Soukromí' };
  var titles = {
    GradeLab: 'Výpočet známky', GradeLogger: 'Historie změn známek', GradeImpact: 'Váhy a vliv známek',
    GradeGraphs: 'Vývoj průměru', SubjectGoals: 'Cílový průměr', AbsenceCalculator: 'Kalkulačka absence',
    SchoolProgress: 'Dnešní výuka', TomorrowBriefing: 'Přehled na zítřek', BetterSuplování: 'Změny rozvrhu',
    FreeRoomFinder: 'Odhad volných místností', LessonNotes: 'Poznámky k hodinám',
    MessageLogger: 'Historie zpráv', PinMessages: 'Připnuté zprávy', BetterSearch: 'Filtry zpráv',
    MessageFolders: 'Složky zpráv', MuteSenders: 'Ztlumení odesílatelé',
    CustomCSS: 'Vlastní CSS', CustomNavigation: 'Zkratky na liště', ThemeStore: 'Galerie motivů',
    CustomBackgrounds: 'Tapeta', FontSwitcher: 'Vlastní písma', CustomGestures: 'Vlastní gesta',
    QuickSwitcher: 'Hledat v aplikaci', BetterNotifications: 'Vlastní upozornění',
    OfflineVault: 'Offline přílohy', AppLock: 'Zámek aplikace'
  };
  var catalog = new Map();

  function saved(session, key, value, result) {
    var ok = result === true || !!(result && result.ok);
    if (!ok && session === BK.session && BK.setting(key) === value) ui.toast(t('Změna se neuložila. Platí jen v této relaci.'));
    return ok;
  }

  function store(key, value) {
    return BK.setSetting(key, value).then(saved.bind(null, BK.session, key, value));
  }

  BK.mods = {
    add: function (id, group, title, description, render, optional) {
      if (Array.isArray(description)) {
        BK.I18N_DICT[description[0]] = { en: description[1], uk: description[2], vi: description[3] };
        description = description[0];
      }
      var mod = { id: id, group: group, title: titles[title] || title, name: title, description: description, author: 'Baka', version: '1.0',
        render: render, optional: optional || [], href: '#/mods/' + id };
      catalog.set(id, mod);
      BK.route(mod.href, { title: mod.title, cls: 'st mods', subtitle: false, render: function (el) { return detail(el, mod); } });
    },
    list: function () { return Array.from(catalog.values()); },
    get: function (key, fallback) {
      var value = BK.profile && BK.setting('pluginData.' + key);
      return value == null ? fallback : value;
    },
    put: function (key, value) {
      if (!BK.profile) return Promise.resolve(false);
      return store('pluginData.' + key, value);
    },
    epoch: function (id) {
      return BK.setting('epoch.safeMode', 0) + ':' + BK.setting('epoch.' + id, 0);
    }
  };

  BK.events.on('setting', function (e) {
    if (!e.value || !['mod.safeMode', 'mod.privacy', 'mod.gradeLogger', 'mod.homeworkLogger', 'mod.messageLogger', 'mod.betterSubstitutions'].includes(e.key)) return;
    var stamp = 'epoch.' + e.key.slice(4);
    store(stamp, BK.setting(stamp, 0) + 1);
  });

  function save(id, value) { return store('mod.' + id, value); }

  function change(id, on, control, done) {
    var mobile = window.Android || BK.ios;
    if ((id !== 'safeMode' && id !== 'appLock') || !mobile || BK.profile.oneTime) {
      var pending = save(id, on);
      if (id === 'tomorrowBriefing' && on && mobile && !BK.profile.oneTime) {
        pending.then(function (saved) {
          if (saved && BK.mod(id)) return BK.native.notificationsAllowed().then(function (allowed) {
            if (allowed === false) return BK.native.requestNotificationPermission();
          });
        }).catch(function (e) { ui.toast(ui.errorText(e)); });
      }
      done();
      return;
    }
    var session = BK.session;
    var action = id === 'safeMode' ? (on ? 'pause' : 'resume') : (on ? 'enable' : 'disable');
    control.input.disabled = true;
    control.input.checked = !on;
    BK.native.appLock(action).catch(function () { return null; }).then(function (r) {
      if (session !== BK.session) return;
      control.input.disabled = false;
      if (!r || !r.ok) {
        if (!r || !r.cancelled) ui.toast(t(r && r.error === 'no_passcode' ? 'Nejdřív v nastavení iPhonu zapněte kód zámku.' : 'Změnu se nepodařilo uložit.'));
        return;
      }
      control.input.checked = on;
      var key = 'mod.' + id;
      BK.settings[key] = on;
      BK.events.emit('setting', { key: key, value: on });
      done();
    });
  }

  function unavailable(mod) {
    return mod.id === 'appLock' && ((!window.Android && !BK.ios) || BK.profile.oneTime);
  }

  function description(mod) {
    return t(unavailable(mod) ? 'Zámek lze nastavit jen v mobilní aplikaci s uloženým účtem.' : mod.description);
  }

  function toggle(mod, done, label) {
    var control = ui.toggle({ label: label || mod.title,
      disabled: unavailable(mod) || BK.setting('mod.safeMode') === true, checked: BK.mod(mod.id), onChange: function (on) {
        change(mod.id, on, control, done);
      } });
    return control;
  }

  function configure(panel, mod) {
    var needsUser = ['grades', 'timetable', 'komens'].includes(mod.group) ||
      ['betterNotifications', 'notificationRules', 'calendarExport', 'teacherAliases', 'doubleTap'].includes(mod.id);
    if (!needsUser || BK.user.data) return mod.render(panel);
    function ready(user) { if (user) BK.router.refresh(); }
    function failed(state) {
      if (state && state.error) panel.replaceChildren(ui.errorState(state.error, BK.reloadHome));
    }
    panel.append(ui.skeleton('list'), h('div', { class: 'st-actions' },
      ui.button({ label: 'Obnovit data', kind: 'secondary', onClick: BK.reloadHome })));
    BK.events.on('user', ready);
    BK.events.on('freshness', failed);
    return function () {
      BK.events.off('user', ready);
      BK.events.off('freshness', failed);
    };
  }

  function setting(control, text) {
    var note = h('p', { class: 'mod-description' }, text);
    if (BK.uiStyle.current() === 'modern') return h('div', { class: 'mod-setting' }, ui.list([control.el]), note);
    return ui.list([control.el, note]);
  }

  function group(title, rows) {
    return h('section', { class: 'mod-group' }, ui.section(title), ui.list(rows));
  }

  function detail(el, mod) {
    var control = toggle(mod, function () {
      var view = el.parentElement;
      if (!view) return;
      BK.router.refresh();
      var input = view.querySelector('.sw-input');
      if (input) input.focus({ preventScroll: true });
      var panel = view.querySelector('.mod-content');
      if (panel) panel.classList.add('bk-reveal');
    }, 'Používat úpravu');
    el.appendChild(setting(control, description(mod)));
    if (BK.setting('mod.safeMode')) {
      el.appendChild(ui.list([ui.row({ title: t('Úpravy jsou pozastavené.'), href: '#/mods' })]));
      return;
    }
    var cleanup;
    if (BK.mod(mod.id) && mod.render) {
      var panel = h('div', { class: 'mod-content' });
      el.appendChild(panel);
      cleanup = configure(panel, mod);
    }
    var links = mod.optional.map(function (id) { return catalog.get(id); }).filter(Boolean);
    if (links.length) el.appendChild(group('Volitelné doplňky', links.map(function (other) {
      return ui.row({ title: t(other.title), href: other.href, trailing: BK.mod(other.id) ? ui.icon('check', 20) : null, chevron: true });
    })));
    el.appendChild(h('p', { class: 'mod-version' }, mod.author + ' · ' + mod.version));
    return cleanup;
  }

  function render(el) {
    var route = BK.router.current();
    var state = route ? route.state : {};
    var search = ui.field({ type: 'search', label: 'Hledat úpravy', value: state.search, spellcheck: false, onInput: filter });
    var enabled = ui.checkbox({ label: 'Jen zapnuté', checked: state.enabled, onChange: filter });
    var count = h('span', { class: 'label', role: 'status' });
    var empty = h('p', { class: 'st-note', role: 'status' }, t('Žádné úpravy neodpovídají filtru.'));
    var paused = BK.setting('mod.safeMode') === true;
    var safe = ui.toggle({ label: 'Nouzový režim úprav', checked: paused,
      onChange: function (on) { change('safeMode', on, safe, function () { BK.router.refresh(); }); } });
    function notice() {
      return t(paused ? 'Úpravy jsou pozastavené.' : BK.mod('appLock') ? 'Pozastaví se i zámek aplikace. Telefon vyžádá ověření.' : 'Pozastaví všechny úpravy. Nastavení zůstane uložené.');
    }
    var tools = h('div', { class: 'mods-tools' }, search.el, h('div', null, enabled.el, count));
    var safety = setting(safe, notice());
    if (BK.uiStyle.current() === 'modern') el.append(tools, safety);
    else el.append(safety, tools);
    if (BK.profile.oneTime) el.appendChild(h('p', { class: 'st-note' }, t('Změny platí jen do odhlášení.')));
    var mods = BK.mods.list();
    var sections = Object.keys(groups).map(function (key) {
      var items = mods.filter(function (mod) { return mod.group === key; }).map(function (mod) {
        var control = toggle(mod, function () {
          filter();
          if (enabled.checked() && !control.checked()) enabled.input.focus();
          if (mod.id === 'appLock') safety.querySelector('.mod-description').textContent = notice();
        });
        var title = t(mod.title);
        var edit = h('a', { class: 'mod-edit', href: mod.href, 'aria-label': t('Nastavení: {name}', { name: title }) },
          h('span', null, title), ui.icon('chevron-right', 20));
        var note = h('p', { class: 'mod-description' }, description(mod));
        // Keep storage and privacy consequences visible before the first switch.
        var explain = ['schoolRecords', 'messageLogger', 'gradeLogger', 'homeworkLogger', 'betterSubstitutions',
          'calendarExport', 'privacy', 'appLock'].includes(mod.id);
        return { control: control, row: h('div', { class: 'mod-item' }, edit, control.el, note), note: note, explain: explain,
          text: BK.util.fold([mod.id, mod.name, t(groups[key]), title, t(mod.description)].join(' ')) };
      });
      var section = group(groups[key], items.map(function (item) { return item.row; }));
      el.appendChild(section);
      return { el: section, items: items };
    });
    el.appendChild(empty);
    function filter() {
      state.search = search.value();
      state.enabled = enabled.checked();
      var words = BK.util.fold(state.search).trim().split(/\s+/);
      var active = 0, visible = 0;
      sections.forEach(function (section) {
        var before = visible;
        section.items.forEach(function (item) {
          var on = item.control.checked();
          if (on) active++;
          var show = (on || !state.enabled) && words.every(function (s) { return item.text.includes(s); });
          item.row.hidden = !show;
          if (show) {
            item.note.hidden = !item.explain && !words[0];
            visible++;
          }
        });
        section.el.hidden = before === visible;
      });
      count.textContent = t('Zapnuto: {n} z {total}', { n: active, total: catalog.size });
      empty.hidden = visible !== 0;
    }
    filter();
  }

  function dashboard(el) {
    var list = ui.list([]);
    var reset = ui.button({ label: 'Obnovit výchozí', kind: 'secondary', onClick: function () {
      save('layout', null);
      paint();
      if (first) first.focus();
    } });
    var first;
    el.append(h('p', { class: 'st-note' }, t('Zaškrtnuté moduly se zobrazí na přehledu. V nabídce zůstanou všechny.')),
      list, h('div', { class: 'st-actions' }, reset));
    function paint(moved, step) {
      var mods = BK.dashboardModules(true);
      var layout = BK.setting('mod.layout');
      var hidden = new Set(layout && layout.hidden);
      reset.disabled = !layout;
      first = null;
      if (!mods.length) {
        list.replaceChildren(BK.user.data ? ui.empty('layout-board', t('Žádné položky')) : ui.skeleton('grid'));
        return;
      }
      function commit() {
        save('layout', { order: mods.map(function (m) { return m.id; }), hidden: Array.from(hidden) });
        reset.disabled = false;
      }
      var rows = mods.map(function (m, i) {
        var name = t(m.label);
        var show = ui.checkbox({ label: name, checked: !hidden.has(m.id), onChange: function (on) {
          if (on) hidden.delete(m.id); else hidden.add(m.id);
          commit();
        } });
        if (!i) first = show.input;
        function move(step) {
          var target = i + step;
          var up = step < 0;
          var button = ui.iconButton(up ? 'chevron-up' : 'chevron-down',
            t(up ? 'Posunout výš: {name}' : 'Posunout níž: {name}', { name: name }), function () {
              mods[i] = mods[target];
              mods[target] = m;
              commit();
              paint(target, step);
              var buttons = list.children[target].querySelectorAll('button');
              var next = buttons[up ? 0 : 1];
              (next.disabled ? buttons[up ? 1 : 0] : next).focus();
            });
          button.disabled = target < 0 || target >= mods.length;
          return button;
        }
        var motion = moved === i ? (step < 0 ? ' moved-up' : ' moved-down') : '';
        return h('div', { class: 'mod-tile' + motion }, show.el, move(-1), move(1));
      });
      list.replaceChildren.apply(list, rows);
    }
    function onFreshness(state) {
      if (!BK.user.data && state && state.error) list.replaceChildren(ui.errorState(state.error, BK.reloadHome));
    }
    paint();
    if (!BK.user.data) BK.reloadHome();
    BK.events.on('user', paint);
    BK.events.on('modules', paint);
    BK.events.on('freshness', onFreshness);
    return function () {
      BK.events.off('user', paint);
      BK.events.off('modules', paint);
      BK.events.off('freshness', onFreshness);
    };
  }

  BK.route('#/mods', { title: 'Úpravy Baka', cls: 'st mods', subtitle: false, render: render });
  function visit(id) {
    return function (el) {
      var m = BK.visibleModules().find(function (item) { return item.id === id; });
      if (m) el.appendChild(ui.list([ui.row({ href: m.route, title: t(m.label), icon: m.icon })]));
    };
  }
  var add = BK.mods.add;
  add('dashboard', 'home', 'Vlastní přehled', 'Skryjte moduly nebo změňte jejich pořadí pro tento účet.', dashboard, ['customNavigation']);
  add('countdown', 'timetable', 'Odpočet hodiny', 'Kolik minut zbývá do konce hodiny nebo do začátku další.', visit('timetable'), ['schoolProgress']);
  add('compact', 'timetable', 'Kompaktní rozvrh', 'Zmenší mezery mezi hodinami v denním i týdenním rozvrhu.', visit('timetable'), ['roomFirst']);
  add('roomFirst', 'timetable', 'Učebna na prvním místě', 'Zobrazí učebnu před názvem předmětu.', visit('timetable'), ['freeRoomFinder']);
  add('gradeColors', 'grades', 'Barevné známky', 'Rozliší číselné známky od 1 do 5 barvou.', visit('marks'), ['gradeGraphs']);
  add('weightedAverage', 'grades', 'Vlastní vážený průměr', 'Spočítá průměr ze známek a jejich vah. Školní průměr nezmění.', visit('marks'), ['gradeImpact', 'subjectGoals']);
  add('privacy', 'privacy', 'Režim pro snímky obrazovky', 'Skryje údaje o účtech a náhledy v Komens. Otevřené zprávy a formuláře zůstanou čitelné.',
    function (el) { el.appendChild(ui.list([ui.row({ title: t('Účty'), href: '#/ucty' })])); });
  add('appLock', 'privacy', 'AppLock', BK.ios ? [
    'Při otevření a návratu do aplikace vyžaduje Face ID, Touch ID nebo kód zařízení.',
    'Require Face ID, Touch ID or your passcode when opening or returning to Baka.',
    'Під час відкриття та повернення потрібні Face ID, Touch ID або код пристрою.',
    'Yêu cầu Face ID, Touch ID hoặc mật mã khi mở hay quay lại Baka.'
  ] : [
    'Při otevření a návratu do aplikace vyžaduje biometrii nebo zámek obrazovky. Blokuje snímky obrazovky.',
    'Require biometrics or your device credential when opening or returning to Baka. Blocks screenshots.',
    'Під час відкриття та повернення потрібні біометрія чи код пристрою. Знімки екрана заблоковано.',
    'Yêu cầu sinh trắc học hoặc mã khóa thiết bị khi mở hay quay lại Baka. Chặn ảnh chụp màn hình.'
  ], function (el) {
    el.append(h('p', { class: 'st-note' }, t(BK.ios ? 'Zámek skryje obsah oznámení a náhled aplikace. Snímkům obrazovky nezabrání.' : 'Widgety a oznámení zůstávají mimo zámek aplikace.')),
      ui.list([ui.row({ title: t('Zamknout nyní'), onClick: function () {
        BK.native.appLock('lock').catch(function () { ui.toast(t('Změnu se nepodařilo uložit.')); });
      } })]));
  }, ['privacy']);
})();
