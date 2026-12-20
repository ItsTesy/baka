(function () {
  'use strict';
  var BK = window.BK;
  var ui = BK.ui, u = BK.util, h = u.h, t = BK.t;
  var labels = {
    'Bez akce': ['No action', 'Без дії', 'Không thao tác'],
    'Dvojité klepnutí': ['Double tap actions', 'Подвійний дотик', 'Nhấn đúp'],
    'Připnout nebo odepnout': ['Pin or unpin', 'Закріпити або відкріпити', 'Ghim hoặc bỏ ghim'],
    'Zapněte nejdřív: {name}': ['Enable first: {name}', 'Спершу ввімкніть: {name}', 'Bật trước: {name}'],
    'Jedním klepnutím pořád otevřete detail.': ['One tap still opens the details.', 'Один дотик, як і раніше, відкриває деталі.', 'Nhấn một lần vẫn mở chi tiết.'],
    'Bez zkratky': ['No shortcut', 'Без ярлика', 'Không có lối tắt'],
    'Zkratka {n}': ['Shortcut {n}', 'Ярлик {n}', 'Lối tắt {n}'],
    'Měnit můžete tři prostřední zkratky. Výběrem obsazené pozice zkratky prohodíte.': ['You can change the three middle tabs. Choose a tab already in use to swap positions.', 'Можна змінити три середні вкладки. Виберіть уже зайняту вкладку, щоб поміняти їх місцями.', 'Bạn có thể đổi ba thẻ ở giữa. Chọn một thẻ đang dùng để hoán đổi vị trí.'],
    'Hledat v aplikaci': ['Search Baka', 'Пошук у Baka', 'Tìm trong Baka'],
    'Název nebo klíčové slovo': ['Name or keyword', 'Назва або ключове слово', 'Tên hoặc từ khóa'],
    'Hledat i v datech uložených v zařízení': ['Include cached school data', 'Також шукати серед збережених шкільних даних', 'Tìm cả trong dữ liệu trường đã lưu'],
    'Použijte lupu na přehledu nebo Ctrl+K. V režimu pro snímky obrazovky se prohledávají jen nabídky.': ['Use the search button on Home or press Ctrl+K. Screenshot mode limits search to menus.', 'Натисніть лупу в огляді або Ctrl+K. У режимі знімків пошук обмежено меню.', 'Nhấn kính lúp trên trang chủ hoặc Ctrl+K. Chế độ chụp màn hình chỉ tìm trong menu.'],
    'Další výsledky': ['More results', 'Більше результатів', 'Xem thêm kết quả'],
    'Přejetí doleva': ['Swipe left', 'Провести ліворуч', 'Vuốt sang trái'],
    'Přejetí doprava': ['Swipe right', 'Провести праворуч', 'Vuốt sang phải'],
    'Dlouhé stisknutí': ['Long press', 'Довге натискання', 'Nhấn giữ'],
    'Gesta fungují na názvu stránky nebo na volném místě horní lišty.': ['Use the page title or the empty area of the top bar. Gestures inside pages stay unchanged.', 'Жести працюють на заголовку або вільному місці верхньої панелі.', 'Thao tác trên tiêu đề hoặc khoảng trống của thanh trên cùng.']
  };
  Object.keys(labels).forEach(function (key) {
    var a = labels[key];
    BK.I18N_DICT[key] = { en: a[0], uk: a[1], vi: a[2] };
  });

  function nativeModules() { return BK.visibleModules().filter(function (m) { return !m.web; }); }
  BK.navigationSlots = function () {
    var available = nativeModules().map(function (m) { return m.id; });
    var saved = BK.mods.get('navigation', ['timetable', available.includes('marks') ? 'marks' : 'classbook', 'komens']);
    return [0, 1, 2].map(function (i) {
      var id = saved[i];
      return available.includes(id) && saved.indexOf(id) === i ? id : '';
    });
  };

  function reactive(el, draw) {
    function paint() {
      el.replaceChildren();
      draw(el);
    }
    paint();
    BK.events.on('user', paint);
    return function () { BK.events.off('user', paint); };
  }

  function configureNavigation(el) {
    return reactive(el, function paint() {
      var slots = BK.navigationSlots();
      var options = [{ value: '', label: 'Bez zkratky' }].concat(nativeModules().map(function (m) {
        return { value: m.id, label: m.label };
      }));
      var fields = slots.map(function (value, index) {
        return ui.select({ label: t('Zkratka {n}', { n: index + 1 }), value: value, options: options, onChange: function (id) {
          if (id === slots[index]) return;
          var previous = id ? slots.indexOf(id) : -1;
          if (previous !== -1) {
            slots[previous] = slots[index];
            fields[previous].value(slots[previous]);
          }
          slots[index] = id;
          BK.mods.put('navigation', slots.slice());
        } });
      });
      el.append(h('p', { class: 'st-note' }, t('Měnit můžete tři prostřední zkratky. Výběrem obsazené pozice zkratky prohodíte.')),
        ui.list(fields.map(function (f) { return f.el; })),
        h('div', { class: 'st-actions' }, ui.button({ label: 'Obnovit výchozí', kind: 'secondary', onClick: function () {
          BK.mods.put('navigation', null);
          el.replaceChildren();
          paint();
        } })));
    });
  }

  var settings = [
    ['#/mods', 'Úpravy Baka'], ['#/nastaveni', 'Nastavení'], ['#/ucty', 'Účty'], ['#/vzhled', 'Vzhled'],
    ['#/vzhled/rozhrani', 'Přizpůsobit rozhraní'],
    ['#/vzhled/predmety', 'Předměty'], ['#/vzhled/css', 'Vlastní CSS'], ['#/nastaveni/potize', 'Řešení potíží'],
    ['#/nastaveni/uzivatelske', 'Uživatelské nastavení'], ['#/o-aplikaci', 'O aplikaci']
  ];

  function menus() {
    var list = [{ href: BK.home, title: t('Přehled') }];
    BK.visibleModules().forEach(function (m) {
      list.push({ href: m.route, title: t(m.label), icon: m.icon, keys: m.id + ' ' + m.label + (m.id === 'marks' ? ' ' + t('Známky') + ' grades' : '') });
    });
    settings.forEach(function (item) { list.push({ href: item[0], title: t(item[1]), keys: item[1] }); });
    if (!BK.profile.oneTime) list.push({ href: '#/nastaveni/notifikace', title: t('Notifikace') });
    BK.mods.list().forEach(function (mod) {
      list.push({ href: mod.href, title: t(mod.title), meta: t('Úpravy Baka'), keys: [mod.id, mod.name, t(mod.description)].join(' ') });
    });
    return list;
  }

  function searchable() {
    return BK.profile && BK.mod('quickSwitcher') && !BK.mod('privacy') && BK.mods.get('searchSchool', true);
  }

  function schoolResults(push, alive) {
    var Q = BK.Q;
    function read(spec, add) {
      BK.api.peek(spec.method, spec.path, spec.body).then(function (r) {
        if (alive() && searchable() && r && r.data) add(r.data);
      });
    }
    if (BK.user.hasRight('Marks', 'ShowMarks')) read(Q.marks, function (d) {
      (d.Subjects || []).forEach(function (s) {
        var name = (s.Subject || {}).Name || '';
        (s.Marks || []).forEach(function (m) {
          if (m.Id == null || (BK.gradeHidden && BK.gradeHidden((s.Subject || {}).Id, m))) return;
          push('#/znamky?mark=' + u.enc(m.Id), m.Caption || name, [t('Známky'), name, u.dateOnly(m.MarkDate)], m.MarkText);
        });
      });
    });
    if (BK.user.hasModule('Homeworks')) read(Q.homeworks(), function (d) {
      (d.Homeworks || []).forEach(function (hw) {
        if (hw.ID != null) push('#/ukoly?id=' + u.enc(hw.ID), hw.Content || hw.Notice,
          [t('Domácí úkoly'), (hw.Subject || {}).Name], [hw.Notice, (hw.Teacher || {}).Name].join(' '));
      });
    });
    if (BK.user.hasModule('Events')) [Q.events, Q.eventsMy].forEach(function (spec) {
      read(spec, function (d) {
        (d.Events || []).forEach(function (e) {
          if (e.Id != null) push('#/akce?id=' + u.enc(e.Id), e.Title, [t('Plán akcí')], e.Description);
        });
      });
    });
    [['ShowReceivedMessages', Q.komensReceived, 'prijate'], ['ShowSentMessages', Q.komensSent, 'odeslane'],
      ['ShowNoticeBoardMessages', Q.komensNoticeboard, 'nastenka']].forEach(function (box) {
      if (!BK.user.hasRight('Komens', box[0])) return;
      read(box[1], function (d) {
        (d.Messages || []).forEach(function (m) {
          if (m.Hidden || m.Id == null) return;
          var person = m.RelevantName || (m.Sender || {}).Name;
          push('#/komens/' + box[2] + '/' + u.enc(m.Id), m.Title || person || t('Zpráva Komens'),
            ['Komens', person, u.dateOnly(m.SentDate)], [m.Text, (m.Attachments || []).map(function (a) { return a.Name; }).join(' ')].join(' '));
        });
      });
    });
    if (BK.user.hasModule('Timetable')) [Q.timetableThisWeek(), Q.timetableNextWeek()].forEach(function (spec) {
      read(spec, function (d) {
        function index(items) { return new Map((items || []).map(function (item) { return [String(item.Id), item]; })); }
        var subjects = index(d.Subjects), rooms = index(d.Rooms), teachers = index(d.Teachers);
        (d.Days || []).forEach(function (day) {
          var date = u.dateOnly(day.Date);
          (day.Atoms || []).forEach(function (a, i) {
            var subject = (a.Change || {}).ChangeSubject || subjects.get(String(a.SubjectId)) || {};
            var room = rooms.get(String(a.RoomId)) || {};
            var alias = BK.teacherAlias && BK.teacherAlias(a.TeacherId);
            if (date && a.HourId != null) push('#/rozvrh?date=' + u.enc(date) + '&hour=' + u.enc(a.HourId) + '&atom=' + i,
              subject.Name || subject.Abbrev || (a.Change || {}).TypeName, [t('Rozvrh'), date, room.Abbrev || room.Name,
                (alias && alias.name) || (teachers.get(String(a.TeacherId)) || {}).Name], subject.Abbrev);
          });
        });
      });
    });
  }

  BK.quickSwitcher = function () {
    if (!BK.profile || !BK.mod('quickSwitcher') || document.body.classList.contains('locked')) return;
    var session = BK.session, user = BK.user.data, list = menus(), seen = new Set();
    var box = h('div', { class: 'pick-list' });
    var requested = false, limit = 20, queued = false;
    var field = ui.field({ label: 'Název nebo klíčové slovo', type: 'search', spellcheck: false, onInput: function () {
      limit = 20;
      if (box.isConnected) {
        sheet.body.scrollTop = 0;
        sheet.el.scrollTop = 0;
      }
      paint();
    }, onEnter: function () { var first = box.querySelector('a'); if (first) first.click(); } });
    var sheet = ui.sheet({ title: 'Hledat v aplikaci', cls: 'quick-switcher', content: [field.el, box],
      onClose: function () { BK.events.off('user', stale); } });
    function alive() { return !sheet.closed && session === BK.session && BK.user.data === user; }
    function stale() { sheet.close(); }
    BK.events.on('user', stale);
    function add(href, title, parts, keys) {
      if (!title || seen.has(href)) return;
      seen.add(href);
      var meta = parts.filter(Boolean).join(' · ');
      list.push({ href: href, title: String(title).slice(0, 150), meta: meta, school: true,
        match: u.fold([title, meta, keys].join(' ')) });
      if (!queued) {
        queued = true;
        requestAnimationFrame(function () { queued = false; if (alive()) paint(); });
      }
    }
    function paint() {
      var query = u.fold(field.value()).trim();
      if (query.length >= 2 && !requested && searchable()) {
        requested = true;
        schoolResults(add, alive);
      }
      var words = query.split(/\s+/), rows = [];
      for (var entry of list) {
        if (entry.school && (query.length < 2 || !searchable())) continue;
        var text = entry.match || u.fold([entry.title, entry.meta, entry.keys].join(' '));
        if (!words.every(function (word) { return text.includes(word); })) continue;
        if (rows.length === limit) {
          rows.push(ui.row({ title: t('Další výsledky'), onClick: function () { limit += 20; paint(); } }));
          break;
        }
        rows.push(ui.row({ href: entry.href, title: entry.title, meta: entry.meta, icon: entry.icon,
          onClick: function () { sheet.close(); } }));
      }
      box.replaceChildren.apply(box, rows.length ? rows : [h('p', { class: 'st-note', role: 'status' }, t('Žádné položky'))]);
    }
    paint();
    field.focus();
  };

  window.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.repeat || e.key.toLowerCase() !== 'k' || !BK.profile || !BK.mod('quickSwitcher')) return;
    e.preventDefault();
    BK.quickSwitcher();
  });

  function actions() {
    var a = [{ value: '', label: 'Bez akce' }, { value: 'home', label: 'Přehled', route: BK.home },
      { value: 'menu', label: 'Menu', run: ui.drawer.open }, { value: 'refresh', label: 'Obnovit data', run: BK.refresh },
      { value: 'mods', label: 'Úpravy Baka', route: '#/mods' }, { value: 'settings', label: 'Nastavení', route: '#/nastaveni' }];
    if (BK.mod('quickSwitcher')) a.push({ value: 'search', label: 'Hledat v aplikaci', run: BK.quickSwitcher });
    if (BK.mod('appLock')) a.push({ value: 'lock', label: 'Zamknout nyní', run: function () { BK.native.appLock('lock'); } });
    return a.concat(nativeModules().map(function (m) { return { value: m.id, label: m.label, route: m.route }; }));
  }
  function bindings() { return BK.mods.get('gestures', { left: 'mods', right: 'menu', hold: 'refresh' }); }
  function run(gesture) {
    if (!BK.profile || !BK.mod('customGestures') || document.body.classList.contains('locked')) return;
    var id = bindings()[gesture];
    var action = id && actions().find(function (a) { return a.value === id; });
    if (!action) return;
    if (action.run) action.run();
    else BK.go(action.route);
  }

  function enableGestures() {
    var bar = document.getElementById('appbar');
    if (!bar) return;
    var start, timer;
    function reset() { clearTimeout(timer); start = null; }
    bar.addEventListener('pointerdown', function (e) {
      reset();
      if (!e.isPrimary || e.button !== 0 || (BK.ios && e.clientX <= 32) || !BK.mod('customGestures') || !BK.profile || !e.target.closest('.bar-row') ||
          e.target.closest('button,a,input,select,textarea,[role="button"],.no-swipe')) return;
      start = { x: e.clientX, y: e.clientY, id: e.pointerId, token: BK.router.token() };
      bar.setPointerCapture(e.pointerId);
      if (bindings().hold) timer = setTimeout(function () {
        var active = start && start.token === BK.router.token();
        reset();
        if (active) run('hold');
      }, 550);
    });
    bar.addEventListener('pointermove', function (e) {
      if (!start || e.pointerId !== start.id) return;
      if (Math.abs(e.clientX - start.x) > 10 || Math.abs(e.clientY - start.y) > 10) clearTimeout(timer);
    });
    bar.addEventListener('pointerup', function (e) {
      if (!start || e.pointerId !== start.id) return;
      var dx = e.clientX - start.x, dy = e.clientY - start.y;
      var active = start.token === BK.router.token();
      reset();
      if (active && Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy) * 2) run(dx < 0 ? 'left' : 'right');
    });
    bar.addEventListener('lostpointercapture', reset);
    bar.addEventListener('pointercancel', reset);
    function syncBar() {
      reset();
      bar.classList.toggle('has-gestures', !!BK.profile && BK.mod('customGestures'));
    }
    BK.events.on('route', syncBar);
    BK.events.on('setting', function (e) {
      if (BK.router.current() && (e.key === 'mod.customGestures' || e.key === 'mod.safeMode')) syncBar();
    });
  }
  enableGestures();

  var tapDefaults = { lesson: 'customize', grade: 'impact', message: 'reply' };
  var pendingTap;
  function cancelTap() {
    if (pendingTap) clearTimeout(pendingTap.timer);
    pendingTap = null;
  }
  BK.events.on('pause', cancelTap);
  BK.events.on('route', cancelTap);
  document.addEventListener('visibilitychange', cancelTap);

  BK.doubleTap = function (kind, single, actions) {
    if (!BK.mod('doubleTap')) return single;
    var id = BK.mods.get('doubleTap', tapDefaults)[kind];
    var action = id && Object.prototype.hasOwnProperty.call(actions, id) && actions[id];
    if (!action) return single;
    var token = BK.router.token(), session = BK.session;
    function live(target) {
      return token === BK.router.token() && session === BK.session && BK.profile && BK.mod('doubleTap') &&
        BK.mods.get('doubleTap', tapDefaults)[kind] === id && target.isConnected &&
        !document.hidden && !document.body.classList.contains('locked');
    }
    return function tap(e) {
      var target = e.currentTarget;
      var twice = pendingTap && pendingTap.tap === tap && pendingTap.target === target;
      cancelTap();
      if (!e.detail || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !BK.mod('doubleTap')) return single.call(target, e);
      e.preventDefault();
      if (!live(target)) return;
      if (twice) return action.call(target, e);
      pendingTap = { tap: tap, target: target, timer: setTimeout(function () {
        pendingTap = null;
        if (live(target)) single.call(target, e);
      }, 270) };
    };
  };

  function configureDoubleTap(el) {
    var saved = BK.mods.get('doubleTap', tapDefaults);
    var fields = [], dependencies = new Map();
    function pick(kind, label, options) {
      options.unshift({ value: '', label: 'Bez akce' });
      options.forEach(function (o) {
        if (o.mod && !BK.mod(o.mod)) {
          o.meta = t('Zapněte nejdřív: {name}', { name: t(o.requires || o.label) });
          dependencies.set(o.value, o);
        }
      });
      var value = options.some(function (o) { return o.value === saved[kind]; }) ? saved[kind] : '';
      fields.push(ui.select({ label: label, options: options, value: value, onChange: function (v) {
        saved = Object.assign({}, saved, { [kind]: v });
        BK.mods.put('doubleTap', saved);
        links();
      } }).el);
    }
    var missing = h('div', { class: 'stack' });
    function links() {
      var rows = [];
      for (var id of Object.values(saved)) {
        var o = dependencies.get(id);
        if (o) rows.push(ui.row({ title: o.meta, href: '#/mods/' + o.mod }));
      }
      missing.replaceChildren();
      if (rows.length) missing.appendChild(ui.list(rows));
    }
    if (BK.user.hasModule('Timetable')) pick('lesson', 'Hodina', [
      { value: 'customize', label: 'Přezdívka a barva' },
      { value: 'upcoming', label: 'Další termíny', mod: 'nextBySubject', requires: 'Další hodiny podle předmětu' }
    ]);
    if (BK.user.hasRight('Marks', 'ShowMarks')) pick('grade', 'Známka', [
      { value: 'impact', label: 'Váhy a vliv známek', mod: 'gradeImpact' },
      { value: 'history', label: 'Historie změn známek', mod: 'gradeLogger' }
    ]);
    if (BK.user.hasModule('Komens')) {
      var messages = [{ value: 'pin', label: 'Připnout nebo odepnout', mod: 'pinMessages', requires: 'Připnuté zprávy' }];
      if (BK.user.hasRight('Komens', 'SendMessages')) messages.push({ value: 'reply', label: 'Odpovědět na zprávu' });
      pick('message', 'Zpráva Komens', messages);
    }
    if (!fields.length) return el.append(ui.empty('lock', t('Tato funkce není pro váš účet dostupná.')));
    el.append(ui.list(fields), missing, h('p', { class: 'st-note' }, t('Jedním klepnutím pořád otevřete detail.')));
    links();
  }

  BK.mods.add('doubleTap', 'tools', 'Dvojité klepnutí', [
    'Vyberte, co udělá dvojité klepnutí na hodinu, známku nebo zprávu v Komens.',
    'Choose what happens when you double tap a lesson, mark or Komens message.',
    'Виберіть дію для подвійного дотику до уроку, оцінки чи повідомлення Komens.',
    'Chọn thao tác khi nhấn đúp vào tiết học, điểm hoặc tin nhắn Komens.'
  ], function (el) { return reactive(el, configureDoubleTap); });

  BK.mods.add('customNavigation', 'appearance', 'CustomNavigation', [
    'Vyberte až tři školní moduly do spodní lišty tohoto účtu.', 'Put up to three school modules in this account’s bottom bar.',
    'Додайте до трьох шкільних модулів на нижню панель цього облікового запису.', 'Đặt tối đa ba mô-đun vào thanh dưới của tài khoản này.'
  ], configureNavigation, ['dashboard']);
  BK.mods.add('quickSwitcher', 'tools', 'QuickSwitcher', [
    'Najděte moduly, úpravy, zprávy, známky, úkoly, akce i hodiny bez připojení.',
    'Search modules, mods, messages, marks, homework, events and lessons offline.',
    'Шукайте модулі, моди, листи, оцінки, завдання, події й уроки офлайн.', 'Tìm mô-đun, bản mod, tin nhắn, điểm, bài tập, sự kiện và tiết học ngoại tuyến.'
  ], function (el) {
    el.append(h('p', { class: 'st-note' }, t('Použijte lupu na přehledu nebo Ctrl+K. V režimu pro snímky obrazovky se prohledávají jen nabídky.')),
      ui.list([ui.toggle({ label: 'Hledat i v datech uložených v zařízení', checked: BK.mods.get('searchSchool', true),
        onChange: function (on) { BK.mods.put('searchSchool', on); } }).el,
        ui.row({ title: t('Hledat v aplikaci'), icon: 'search', onClick: BK.quickSwitcher })]));
  }, ['customGestures', 'betterSearch']);
  BK.mods.add('customGestures', 'tools', 'CustomGestures', [
    'Přiřaďte akce přejetí a dlouhému stisknutí na horní liště.', 'Assign actions to swipes and long presses on the top bar.',
    'Призначте дії жестам і довгому натисканню на верхній панелі.', 'Gán hành động cho thao tác vuốt và nhấn giữ trên thanh trên cùng.'
  ], function (el) {
    return reactive(el, function () {
      var options = actions();
      var gestures = { left: 'Přejetí doleva', right: 'Přejetí doprava', hold: 'Dlouhé stisknutí' };
      el.append(h('p', { class: 'st-note' }, t('Gesta fungují na názvu stránky nebo na volném místě horní lišty.')),
        ui.list(Object.keys(gestures).map(function (key) {
          var id = bindings()[key];
          return ui.select({ label: gestures[key], options: options, value: options.some(function (a) { return a.value === id; }) ? id : '',
            onChange: function (value) { BK.mods.put('gestures', Object.assign({}, bindings(), { [key]: value })); } }).el;
        })));
    });
  }, ['quickSwitcher', 'appLock']);
})();
