(function () {
  'use strict';
  var BK = window.BK;
  var h = BK.util.h;
  var ui = BK.ui;
  var t = function (key, vars) { return BK.t(key, vars); };
  var labels = {
    'Více': ['More', 'Ще', 'Thêm'],
    'Domů': ['Home', 'Головна', 'Trang chủ'],
    'Změna': ['Change', 'Зміна', 'Thay đổi'],
    '{n} otevřených': ['{n} open', 'Відкритих: {n}', '{n} đang mở'],
    'Učení': ['Learning', 'Навчання', 'Học tập'],
    'Novinky': ['Updates', 'Оновлення', 'Cập nhật'],
    'Příští hodina': ['Next up', 'Наступний урок', 'Tiết tiếp theo'],
    'První hodina': ['First lesson', 'Перший урок', 'Tiết đầu'],
    'Právě teď': ['Now', 'Зараз', 'Bây giờ'],
    'Začíná za {n} min': ['In {n} min', 'За {n} хв', 'Sau {n} phút'],
    'Zbývá {n} min': ['{n} min left', 'Залишилось {n} хв', 'Còn {n} phút'],
    'Hodina {n}': ['Lesson {n}', 'Урок {n}', 'Tiết {n}'],
    'Ještě dnes': ['Later today', 'Пізніше сьогодні', 'Còn lại hôm nay'],
    'Celý týden': ['Full week', 'Увесь тиждень', 'Cả tuần'],
    'Žádné hodiny': ['No lessons', 'Немає уроків', 'Không có tiết học'],
    'Bez novinek': ['No updates', 'Без оновлень', 'Không có cập nhật'],
    '{n} nepřečteno': ['{n} unread', 'Непрочитаних: {n}', '{n} chưa đọc'],
    '{n} nových': ['{n} new', 'Нових: {n}', '{n} mới'],
    'Přidat widget rozvrhu': ['Add timetable widget', 'Додати віджет розкладу', 'Thêm tiện ích thời khóa biểu'],
    'Přidejte widget z domovské obrazovky.': ['Add the widget from your home screen.', 'Додайте віджет із головного екрана.', 'Thêm tiện ích từ màn hình chính.'],
    'Uložit do Stažených': ['Save to Downloads', 'Зберегти в Завантаження', 'Lưu vào Tải xuống'],
    'Uloženo do Stažených': ['Saved to Downloads', 'Збережено в Завантаження', 'Đã lưu vào Tải xuống'],
    'Chybí aplikace k otevření souboru.': ['No app can open this file.', 'Немає програми для цього файлу.', 'Không có ứng dụng để mở tệp này.'],
    'Fotoaparát není dostupný.': ['Camera unavailable.', 'Камера недоступна.', 'Không có máy ảnh.'],
    'Výběr souboru není dostupný.': ['File picker unavailable.', 'Вибір файлів недоступний.', 'Không thể chọn tệp.'],
    'Soubor nelze uložit.': ['Could not save the file.', 'Не вдалося зберегти файл.', 'Không thể lưu tệp.'],
    'Soubor nelze načíst.': ['Could not read the file.', 'Не вдалося прочитати файл.', 'Không thể đọc tệp.'],
    'Účet byl přepnut.': ['Account changed.', 'Обліковий запис змінено.', 'Đã đổi tài khoản.'],
    'Soubor je příliš velký.': ['File too large.', 'Файл завеликий.', 'Tệp quá lớn.']
  };
  Object.keys(labels).forEach(function (key) {
    var a = labels[key];
    if (!BK.I18N_DICT[key]) BK.I18N_DICT[key] = { en: a[0], uk: a[1], vi: a[2] };
  });

  function dock() {
    var nav = document.getElementById('dock');
    var cur = BK.router.current();
    if (!nav || !cur) return;
    var page = cur.hash.split('?')[0];
    var custom = BK.mod('customNavigation');
    var modern = BK.uiStyle.current() === 'modern';
    var folder = cur.pattern === '#/komens/:box';
    var section = page === '#/vzhled/rozhrani' || modern && (folder || ['#/nastaveni', '#/vzhled', '#/ucty', '#/mods', '#/moduly', '#/o-aplikaci'].includes(page));
    var show = BK.profile && (custom || modern || document.documentElement.hasAttribute('data-navigation')) &&
      (section || page === BK.home || page === '#/more' || BK.modules.some(function (m) { return m.route === page; }));
    nav.hidden = !show;
    document.body.classList.toggle('docked', !!show);
    if (!show) return;
    nav.setAttribute('aria-label', t('Menu'));
    var family = BK.themes.family();
    var apple = family === 'apple';
    var links = [[BK.home, modern && family !== 'baka' ? 'Dnes' : 'Domů', apple ? 'day-clock' : 'home']];
    var glyphs = { timetable: 'day-week', marks: 'day-marks', komens: 'day-mail' };
    var modules = BK.visibleModules();
    var slots = custom ? BK.navigationSlots() : ['timetable', 'marks', 'komens'];
    slots.forEach(function (id) {
      var m = modules.find(function (item) { return item.id === id; });
      if (!custom && !m && id === 'marks') m = modules.find(function (item) { return item.id === 'classbook'; });
      if (!m) return;
      var glyph = apple && glyphs[m.id] || (m.id === 'marks' ? 'clipboard-check' : m.icon);
      var label = m.id === 'timetable' ? 'Týden' : m.label;
      if (m.id === 'marks') label = 'Známky';
      if (m.id === 'classbook') label = 'Třída';
      links.push([m.route, label, glyph]);
    });
    links.push(['#/more', modern ? 'Škola' : 'Více', apple ? 'day-library' : modern ? 'school' : 'menu-2']);
    var tab = links.find(function (link) { return link[0] === (folder ? '#/komens' : page); });
    var bar = document.getElementById('appbar');
    bar.classList.toggle('day-root', modern && !!tab && !folder && page !== BK.home);
    bar.classList.toggle('day-large', modern && (folder || ['#/mods', '#/nastaveni', '#/ucty'].includes(page)));
    var changed = nav.children.length !== links.length || links.some(function (item, i) {
      var link = nav.children[i];
      return link.getAttribute('href') !== item[0] || link.dataset.icon !== item[2] || link.lastElementChild.textContent !== t(item[1]);
    });
    if (changed) {
      nav.replaceChildren.apply(nav, links.map(function (item) {
        return h('a', { href: item[0], 'data-icon': item[2], 'aria-label': t(item[1]), onclick: function (e) {
          if (e.ctrlKey || e.metaKey || e.shiftKey) return;
          e.preventDefault();
          var hash = BK.router.current().hash;
          if (hash === item[0]) {
            if (hash === BK.home) BK.events.emit('today');
            window.scrollTo({ top: 0, behavior: ui.reducedMotion() ? 'instant' : 'smooth' });
          } else BK.go(item[0], hash.split('?')[0] !== BK.home);
        } }, ui.icon(item[2], modern ? 25 : 23, item[2].startsWith('day-') ? 'day-symbol' : ''), h('span', null, t(item[1])));
      }));
    }
    var old = nav.querySelector('[aria-current]');
    var next = tab ? nav.children[links.indexOf(tab)] : nav.lastElementChild;
    if (old === next) return;
    if (old) old.removeAttribute('aria-current');
    next.setAttribute('aria-current', 'page');
  }
  ['route', 'user', 'theme', 'modules'].forEach(function (name) { BK.events.on(name, dock); });
  BK.events.on('setting', function (event) {
    if (event && ['mod.customNavigation', 'pluginData.navigation', 'mod.safeMode'].includes(event.key)) dock();
  });

  BK.route('#/more', {
    title: function () { return BK.uiStyle.current() === 'modern' ? 'Škola' : 'Více'; }, cls: 'db-more', subtitle: false,
    render: function (el) {
      function paint() {
        el.replaceChildren();
        var mods = BK.visibleModules();
        var study = ['timetable', 'substitutions', 'marks', 'semester', 'teaching', 'subjects', 'homework', 'classbook', 'marking'];
        function group(label, list) {
          if (!list.length) return;
          el.append(ui.section(label), ui.list(list.map(function (m) {
            return ui.row({ href: m.route, title: t(m.id === 'marks' ? 'Známky' : m.label), icon: m.icon, badge: BK.badges[m.badge] });
          })));
        }
        var modern = BK.uiStyle.current() === 'modern';
        if (modern) {
          var name = BK.mod('privacy') ? BK.maskedName(BK.profile) : BK.user.name();
          el.append(ui.list([
            ui.row({ href: '#/ucty', lead: ui.profileAvatar(BK.profile, 48), title: name || t('Účty'),
              meta: !BK.mod('privacy') && BK.profile.schoolName, cls: 'school-profile' }),
            ui.row({ href: '#/nastaveni', icon: 'settings', title: t('Nastavení') }),
            ui.row({ href: '#/mods', icon: 'adjustments', title: t('Úpravy Baka') }),
            ui.row({ href: '#/vzhled', icon: 'palette', title: t('Vzhled') })
          ]));
        }
        group('Učení', mods.filter(function (m) { return study.includes(m.id); }));
        if (BK.mods && !BK.mod('privacy')) {
          var tools = { lessonNotes: 'notebook', gradeLab: 'clipboard-check', teacherStats: 'users', gradeLogger: 'history',
            assessmentPlan: 'calendar-event', absenceCalculator: 'clock', schoolRecords: 'books', excuseWriter: 'pencil',
            catchUp: 'books', homeworkLogger: 'history', calendarExport: 'calendar', messageTemplates: 'pencil' };
          group('Nástroje', BK.mods.list().filter(function (m) { return tools[m.id] && BK.mod(m.id); })
            .map(function (m) { return { id: m.id, label: m.title, route: m.href, icon: tools[m.id] }; }));
        }
        group('Škola', mods.filter(function (m) { return !study.includes(m.id); }));
        if (modern) {
          el.append(ui.list([ui.row({ href: '#/o-aplikaci', icon: 'info-circle', title: t('O aplikaci') })]));
          return;
        }
        el.append(ui.section('Baka'), ui.list([
          ui.row({ href: '#/mods', icon: 'adjustments', title: t('Úpravy Baka') }),
          ui.row({ href: '#/ucty', icon: 'user-circle', title: t('Účty'), meta: BK.mod('privacy') ? BK.maskedName(BK.profile) : BK.user.name() }),
          ui.row({ href: '#/vzhled', icon: 'palette', title: t('Vzhled') }),
          ui.row({ href: '#/nastaveni', icon: 'settings', title: t('Nastavení') }),
          ui.row({ href: '#/o-aplikaci', icon: 'info-circle', title: t('O aplikaci') })
        ]));
      }
      paint();
      var events = ['user', 'modules', 'badges'];
      events.forEach(function (e) { BK.events.on(e, paint); });
      BK.events.on('refresh', BK.reloadHome);
      return function () {
        events.forEach(function (e) { BK.events.off(e, paint); });
        BK.events.off('refresh', BK.reloadHome);
      };
    }
  });

  var errors = {
    no_viewer: 'Chybí aplikace k otevření souboru.', camera_unavailable: 'Fotoaparát není dostupný.',
    picker_unavailable: 'Výběr souboru není dostupný.', picker_busy: 'Výběr souboru není dostupný.',
    too_large: 'Soubor je příliš velký.', profile_changed: 'Účet byl přepnut.',
    save_failed: 'Soubor nelze uložit.', read_failed: 'Soubor nelze načíst.'
  };
  BK.fileError = function (r) {
    var key = r && (r.error || r.message);
    return errors[key] ? t(errors[key]) : ui.errorText(r || new Error(t('Soubor nelze načíst.')));
  };
  BK.showAttachment = function (a) {
    var name = a.Name || t('Příloha');
    var pid = BK.profile.id;
    var session = BK.session;
    function action(label, mode) {
      return ui.row({ title: t(label), onClick: function () {
        sheet.close();
        BK.native.download(BK.Q.attachment(a.Id), name, mode, pid).then(function (r) {
          if (session !== BK.session || (r && r.cancelled)) return;
          if (!r || !r.ok) return ui.toast(BK.fileError(r));
          if (BK.schoolRecords) BK.schoolRecords.audit(mode === 'false' ? 'download' : 'open', name);
          if (mode === 'false') ui.toast(t(BK.ios ? 'Soubor byl uložen.' : 'Uloženo do Stažených'));
          if (mode === 'share') return BK.native.shareUri(r.uri, r.mime).then(function (ok) {
            if (!ok) ui.toast(t('Chybí aplikace k otevření souboru.'));
          });
        }).catch(function (e) { if (session === BK.session) ui.toast(BK.fileError(e)); });
      } });
    }
    var sheet = ui.sheet({ title: name, content: h('div', { class: 'pick-list' },
      action('Otevřít', 'true'), action(BK.ios ? 'Uložit do souboru' : 'Uložit do Stažených', 'false'), action('Sdílet', 'share'),
      BK.vaultRow ? BK.vaultRow(a) : null,
      ui.row({ title: t('Zrušit'), onClick: function () { sheet.close(); } })) });
  };
})();
