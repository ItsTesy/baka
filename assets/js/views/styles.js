(function () {
  'use strict';
  var BK = window.BK;
  if (!BK.mods) return;
  var ui = BK.ui;
  var h = BK.util.h;
  var t = function (s, v) { return BK.t(s, v); };
  var themes = BK.themes;
  var labels = {
    'Kódy od ostatních': ['Shared themes', 'Спільні теми', 'Chủ đề được chia sẻ'],
    'Uložit do galerie': ['Save to gallery', 'Зберегти до галереї', 'Lưu vào thư viện'],
    'Odebrat z galerie': ['Remove from gallery', 'Видалити з галереї', 'Xóa khỏi thư viện'],
    'Galerie je plná. Odeberte některý motiv.': ['The gallery is full. Remove a theme first.', 'Галерея заповнена. Спочатку видаліть тему.', 'Thư viện đã đầy. Hãy xóa một chủ đề trước.'],
    'Tento motiv už máte v galerii.': ['This theme is already in your gallery.', 'Ця тема вже є в галереї.', 'Chủ đề này đã có trong thư viện.'],
    'Zatím tu nemáte žádné motivy. Vložte kód od někoho jiného nebo si uložte vlastní motiv.': ['Your gallery is empty. Paste a shared code or save your current theme.', 'Галерея порожня. Вставте отриманий код або збережіть поточну тему.', 'Thư viện trống. Dán mã được chia sẻ hoặc lưu chủ đề hiện tại.'],
    'Náhled aktuálního motivu': ['Preview current theme', 'Переглянути поточну тему', 'Xem trước chủ đề hiện tại'],
    'Místní písmo': ['Local font', 'Локальний шрифт', 'Phông chữ cục bộ'],
    'Náhled barev bez vlastního CSS': ['Palette preview without custom CSS', 'Попередній перегляд кольорів без власного CSS', 'Xem trước màu không có CSS tùy chỉnh'],
    'Nahradit moje CSS tímto kódem': ['Replace my CSS with this code', 'Замінити мій CSS цим кодом', 'Thay CSS của tôi bằng mã này'],
    'Tapeta': ['Wallpaper', 'Шпалери', 'Hình nền'],
    'Vybrat tapetu': ['Choose wallpaper', 'Вибрати шпалери', 'Chọn hình nền'],
    'Rozmazání': ['Blur', 'Розмиття', 'Độ mờ'],
    'Krytí': ['Opacity', 'Непрозорість', 'Độ đục'],
    'Odstranit tapetu': ['Remove wallpaper', 'Видалити шпалери', 'Xóa hình nền'],
    'Přidat písmo': ['Import font', 'Імпортувати шрифт', 'Nhập phông chữ'],
    'Místní písmo {n}': ['Local font {n}', 'Локальний шрифт {n}', 'Phông chữ cục bộ {n}'],
    'Odebrat písmo': ['Remove font', 'Видалити шрифт', 'Xóa phông chữ'],
    'Nejvýše čtyři písma. Nejdřív některé odeberte.': ['You can keep four fonts. Remove one to import another.', 'Можна зберігати чотири шрифти. Спочатку видаліть один.', 'Bạn có thể lưu bốn phông chữ. Hãy xóa một phông trước.'],
    'Toto písmo nelze načíst. Vyberte platný soubor TTF, OTF, WOFF nebo WOFF2.': ['Cannot load this font. Choose a valid TTF, OTF, WOFF or WOFF2 file.', 'Шрифт не завантажено. Виберіть дійсний файл TTF, OTF, WOFF або WOFF2.', 'Không thể tải phông chữ. Chọn tệp TTF, OTF, WOFF hoặc WOFF2 hợp lệ.'],
    'Tento obrázek nelze načíst. Zkuste jiný.': ['Cannot load this picture. Try another image.', 'Не вдалося завантажити зображення. Спробуйте інше.', 'Không thể tải hình này. Hãy thử hình khác.'],
    'Zvolte soubor do 2 MB.': ['Choose a file up to 2 MB.', 'Виберіть файл розміром до 2 МБ.', 'Chọn tệp tối đa 2 MB.'],
    'Soubor nelze uložit. Uvolněte místo nebo vyberte menší soubor.': ['Cannot save the file. Free up space or choose a smaller file.', 'Не вдалося зберегти файл. Звільніть місце або виберіть менший файл.', 'Không thể lưu tệp. Hãy giải phóng dung lượng hoặc chọn tệp nhỏ hơn.'],
    'Soubory budou dostupné jen po dobu této relace.': ['Files will only be available for this session.', 'Файли будуть доступні лише протягом цього сеансу.', 'Tệp chỉ có trong phiên này.'],
    'Skryto v režimu soukromí.': ['Hidden in privacy mode.', 'Приховано в режимі приватності.', 'Đã ẩn trong chế độ riêng tư.']
  };
  Object.keys(labels).forEach(function (key) {
    var v = labels[key];
    if (!BK.I18N_DICT[key]) BK.I18N_DICT[key] = { en: v[0], uk: v[1], vi: v[2] };
  });

  function note(text) { return h('p', { class: 'style-note' }, t(text)); }
  function controls() { return h('div', { class: 'style-controls' }, Array.from(arguments)); }
  function stillHere(id) {
    var session = BK.session, token = BK.router.token();
    return function () { return session === BK.session && token === BK.router.token() && BK.mod(id); };
  }

  function gallery(el) {
    if (BK.mod('privacy')) { el.appendChild(note('Skryto v režimu soukromí.')); return; }
    var current = stillHere('themeStore');
    var saved = BK.mods.get('themeStore', []);
    var entries = [];
    if (Array.isArray(saved)) saved.slice(0, 12).forEach(function (item) {
      try { entries.push(themes.cleanTheme(item)); } catch (e) { ui.toast(e.message); }
    });
    var code = ui.field({ label: 'Kód motivu', type: 'textarea', mono: true, spellcheck: false, rows: 3,
      helper: 'Vložte kód motivu, který začíná BAKATHEME1:' });
    var cards = h('div', { class: 'vz-presets hscroll no-swipe' });
    var empty = note('Zatím tu nemáte žádné motivy. Vložte kód od někoho jiného nebo si uložte vlastní motiv.');
    function draw() {
      cards.textContent = '';
      entries.forEach(function (entry, i) {
        cards.appendChild(BK.themeUi.presetCard({ id: String(i), custom: true, label: entry.name, vars: entry.vars }, function () { preview(entry, i); }));
      });
      empty.hidden = !!entries.length;
      cards.hidden = !entries.length;
    }
    function preview(item, index) {
      var base = themes.basePreset(item.vars.base || themes.defaultBase(item.vars['color-scheme']));
      var families = themes.families;
      var panel = h('div', { class: 'style-demo' });
      var family = base.family;
      if (families.length && !families.some(function (f) { return f.id === family; })) family = families[0].id;
      var styles = families.length && ui.select({ label: 'Styl rozhraní', options: families.map(function (s) { return { value: s.id, label: s.label }; }),
        value: family, onChange: function (v) {
          if (v === family) return;
          family = v;
          paint(true);
        } });
      function selectedBase() {
        return families.length ? themes.resolve(themes.forFamily(family, base.id)) : base.id;
      }
      function paint(changed) {
        var frame = BK.uiStyle.preview(family, selectedBase());
        BK.themeUi.applyVarsTo(frame.getAttribute('data-theme') ? frame : frame.firstChild, item.vars);
        if (changed) frame.classList.add('bk-reveal');
        panel.replaceChildren(frame);
      }
      paint();
      var size = window.ResizeObserver && new ResizeObserver(function () {
        var frame = panel.firstElementChild;
        panel.style.setProperty('--preview-scale', frame.clientWidth / frame.firstElementChild.offsetWidth);
      });
      if (size) size.observe(panel);
      var content = styles ? [styles.el, panel] : [panel];
      var css;
      if (item.css.trim()) {
        var error = themes.cssError(item.css);
        content.push(note('Náhled barev bez vlastního CSS'), ui.field({ type: 'textarea', label: 'Vlastní CSS', rows: 3,
          mono: true, readonly: true, value: item.css }).el);
        if (error) content.push(note(t('CSS v kódu nelze použít: {error}', { error: error })));
        else {
          css = ui.checkbox({ label: 'Nahradit moje CSS tímto kódem' });
          content.push(css.el);
        }
      }
      function chosen() { return themes.encodeCode(item.name, item.vars, item.css, selectedBase()); }
      var store = ui.button({ label: index == null ? 'Uložit do galerie' : 'Odebrat z galerie', kind: 'secondary', onClick: function () {
        var next = entries.slice();
        if (index == null) {
          var value = chosen();
          if (entries.some(function (e) { return themes.encodeCode(e.name, e.vars, e.css) === value; })) return ui.toast(t('Tento motiv už máte v galerii.'));
          next.unshift(themes.parseCode(value));
          if (next.length > 12 || JSON.stringify(next).length > 384000) return ui.toast(t('Galerie je plná. Odeberte některý motiv.'));
        } else next.splice(index, 1);
        store.disabled = true;
        BK.mods.put('themeStore', next.length ? next : null).then(function () {
          if (!current()) return;
          store.disabled = false;
          entries = next;
          draw();
          sheet.close();
        });
      } });
      content.push(controls(store, ui.button({ label: 'Sdílet kód', kind: 'tertiary', icon: 'share', onClick: function () {
        BK.themeUi.shareCode(null, chosen());
      } })));
      var sheet = ui.sheet({ cls: 'style-preview', title: item.name, content: content,
        onClose: function () { if (size) size.disconnect(); }, actions: [
        ui.button({ label: 'Použít', size: 'l', block: true, onClick: function () {
          if (!current()) return;
          var imported = themes.importCode(chosen(), { reuse: true });
          if (css && css.checked()) themes.setCustomCss(item.css);
          themes.apply(imported.id, { restore: true });
          sheet.close();
          ui.toast(t('Motiv {name} byl uložen a použit', { name: imported.name }));
        } }),
        ui.button({ label: 'Zrušit', kind: 'tertiary', onClick: function () { sheet.close(); } })
      ] });
    }
    el.append(ui.section('Kódy od ostatních'), cards, empty, ui.card([code.el, controls(
      ui.button({ label: 'Náhled', onClick: function () {
        var item;
        try { item = themes.parseCode(code.value()); } catch (e) { code.setError(e.message); return; }
        preview(item);
      } }),
      ui.button({ label: 'Náhled aktuálního motivu', kind: 'secondary', onClick: function () { preview(themes.parseCode(themes.exportCode())); } })
    )], { cls: 'style-import' }), ui.list([ui.row({ title: t('Sdílet kód'), icon: 'share', onClick: function () { BK.themeUi.shareCode(); } }),
      ui.row({ title: t('Upravit motiv'), icon: 'palette', onClick: function () { BK.go('#/vzhled/editor'); } })]));
    draw();
  }

  var slots = ['font0', 'font1', 'font2', 'font3'];
  var prefix = 'baka.style.';
  var cache = {}, guest = {}, guestSession = -1, temporary = false;
  var limit = 2 * 1024 * 1024;
  var fontError = 'Toto písmo nelze načíst. Vyberte platný soubor TTF, OTF, WOFF nebo WOFF2.';
  var imageError = 'Tento obrázek nelze načíst. Zkuste jiný.';
  function isGuest() { return BK.profile && BK.profile.oneTime; }
  function memory() {
    if (guestSession !== BK.session) { guest = {}; guestSession = BK.session; }
    return isGuest() ? guest : cache;
  }
  function validData(key, data) {
    return typeof data === 'string' && data.length <= 4 * Math.ceil(limit / 3) + 40 &&
      (key === 'image' ? /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/ :
        /^data:font\/(?:ttf|otf|woff2?);base64,[A-Za-z0-9+/]+={0,2}$/).test(data);
  }
  function readAsset(key) {
    var assets = memory();
    if (!(key in assets) && !isGuest() && !temporary) {
      var text;
      try { text = window.localStorage.getItem(prefix + key); } catch (e) { temporary = true; }
      var value;
      if (text) {
        try { value = JSON.parse(text); } catch (e) { value = null; }
      }
      assets[key] = value && validData(key, value.data) ? value : null;
    }
    return assets[key];
  }
  function storeAsset(key, value) {
    if (!isGuest() && !temporary) {
      try {
        if (value) window.localStorage.setItem(prefix + key, JSON.stringify(value));
        else window.localStorage.removeItem(prefix + key);
      } catch (e) {
        if (e.name !== 'SecurityError') {
          ui.toast(t('Soubor nelze uložit. Uvolněte místo nebo vyberte menší soubor.'));
          return false;
        }
        temporary = true;
      }
    }
    memory()[key] = value;
    return true;
  }
  function fileNotice() { return (isGuest() || temporary) ? note('Soubory budou dostupné jen po dobu této relace.') : null; }

  function pick(kind) {
    if (window.Android || BK.ios) return BK.native.pickStyle(kind);
    var font = kind === 'font';
    return new Promise(function (resolve, reject) {
      var input = h('input', { type: 'file', accept: font ? '.ttf,.otf,.woff,.woff2' : 'image/jpeg,image/png,image/webp' });
      input.oncancel = function () { resolve({ cancelled: true }); };
      input.onchange = function () {
        var file = input.files[0];
        if (!file) return input.oncancel();
        if (file.size > limit) return resolve({ error: 'large' });
        var reader = new FileReader();
        reader.onerror = reject;
        reader.onload = function () {
          var data = reader.result;
          if (font) data = data.replace(/^data:[^;]*;/, 'data:font/' + file.name.split('.').pop().toLowerCase() + ';');
          resolve({ ok: true, data: data, name: file.name });
        };
        reader.readAsDataURL(file);
      };
      input.click();
    });
  }

  function loadFont(value) {
    return new FontFace('BakaLocal', 'url("' + value.data + '")').load();
  }
  function picker(kind, onPick) {
    var font = kind === 'font';
    var current = stillHere(font ? 'fontSwitcher' : 'customBackgrounds');
    var button = ui.button({ label: font ? 'Přidat písmo' : 'Vybrat tapetu', block: true, onClick: async function () {
      button.disabled = true;
      button.classList.add('busy');
      try {
        var r = await pick(kind);
        if (!current() || r.cancelled) return;
        if (r.error === 'large') return ui.toast(t('Zvolte soubor do 2 MB.'));
        if (!r.ok || !validData(kind, r.data)) throw new Error();
        var file = { data: r.data, name: font ? String(r.name || '').replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, 96) : '' };
        var face;
        if (font) face = await loadFont(file);
        else {
          var image = new Image();
          image.src = file.data;
          await image.decode();
        }
        if (current()) onPick(file, face);
      } catch (e) {
        if (current()) ui.toast(t(font ? fontError : imageError));
      } finally {
        button.disabled = false;
        button.classList.remove('busy');
      }
    } });
    return button;
  }

  var wallpaper, activeImage;
  function opacity() { return Math.min(100, Math.max(0, +BK.setting('style.opacity', 20) || 0)); }
  function blur() { return Math.min(32, Math.max(0, +BK.setting('style.blur', 0) || 0)); }
  function effects(el, alpha, radius) {
    el.style.opacity = String(alpha / 100);
    el.style.filter = radius ? 'blur(' + radius + 'px)' : '';
  }
  function syncImage() {
    var image = BK.mod('customBackgrounds') && !BK.mod('privacy') && readAsset('image');
    if (!image) {
      if (wallpaper) {
        wallpaper.remove();
        document.body.classList.remove('has-style-wallpaper');
        wallpaper = activeImage = null;
      }
      return;
    }
    if (!wallpaper) {
      wallpaper = h('img', { class: 'style-wallpaper', alt: '', 'aria-hidden': 'true' });
      document.body.classList.add('has-style-wallpaper');
      document.body.prepend(wallpaper);
    }
    if (activeImage !== image) wallpaper.src = image.data;
    activeImage = image;
    effects(wallpaper, opacity(), blur());
  }
  function background(el) {
    if (BK.mod('privacy')) { el.appendChild(note('Skryto v režimu soukromí.')); return; }
    var box = h('div', { class: 'style-assets' });
    function draw() {
      box.textContent = '';
      var image = readAsset('image');
      var choose = picker('image', function (value) {
        if (storeAsset('image', value)) { syncImage(); draw(); }
      });
      if (!image) {
        box.appendChild(choose);
        var notice = fileNotice();
        if (notice) box.appendChild(notice);
        return;
      }
      var sample = h('img', { alt: '', src: image.data });
      function paint() {
        effects(sample, +alpha.input.value, +radius.input.value);
        if (wallpaper) effects(wallpaper, +alpha.input.value, +radius.input.value);
      }
      var alpha = ui.slider({ label: 'Krytí', min: 0, max: 100, value: opacity(), format: function (v) { return v + ' %'; },
        onInput: paint, onChange: function (v) { BK.setSetting('style.opacity', v); } });
      var radius = ui.slider({ label: 'Rozmazání', min: 0, max: 32, value: blur(), format: function (v) { return v + ' px'; },
        onInput: paint, onChange: function (v) { BK.setSetting('style.blur', v); } });
      function reset() {
        BK.setSetting('style.opacity', 20);
        BK.setSetting('style.blur', 0);
        syncImage();
        draw();
      }
      paint();
      box.appendChild(ui.card([h('div', { class: 'style-photo' }, sample), choose, alpha.el, radius.el,
        controls(ui.button({ label: 'Obnovit', kind: 'secondary', onClick: reset }),
          ui.button({ label: 'Odstranit tapetu', kind: 'tertiary', onClick: function () { if (storeAsset('image', null)) reset(); } })), fileNotice()], { cls: 'vz-fontcard' }));
    }
    el.append(ui.section('Tapeta'), box);
    draw();
    return syncImage;
  }

  var activeFace, loading;
  function selected() {
    var key = BK.setting('style.font', null);
    return BK.mod('fontSwitcher') && slots.indexOf(key) >= 0 ? key : null;
  }
  function syncFont(loaded) {
    var slot = selected();
    var file = slot && readAsset(slot);
    if (file && loading && loading.file === file && loading.session === BK.session) return;
    if (activeFace) {
      document.fonts.delete(activeFace);
      document.body.style.removeProperty('--font');
      activeFace = null;
    }
    loading = null;
    if (!file) return;
    var request = loading = { file: file, session: BK.session };
    (loaded ? Promise.resolve(loaded) : loadFont(file)).then(function (face) {
      if (request !== loading || request.session !== BK.session || slot !== selected()) return;
      activeFace = face;
      document.fonts.add(face);
      document.body.style.setProperty('--font', '"BakaLocal", "Source Sans 3", system-ui, sans-serif');
    }, function () {
      if (request !== loading || request.session !== BK.session) return;
      loading = null;
      BK.setSetting('style.font', null);
      ui.toast(t(fontError));
    });
  }
  function fonts(el) {
    var box = h('div', { class: 'style-assets' });
    function draw() {
      box.textContent = '';
      var available = slots.filter(function (key) { return readAsset(key); });
      var slot = available.includes(selected()) ? selected() : null;
      var stock = themes.FONTS.find(function (f) { return f.id === BK.setting('font'); }) || themes.FONTS[0];
      var options = themes.FONTS.map(function (f) { return { value: f.id, label: f.label }; });
      available.forEach(function (key) {
        var name = !BK.mod('privacy') && readAsset(key).name;
        options.push({ value: key, label: name || t('Místní písmo {n}', { n: slots.indexOf(key) + 1 }) });
      });
      var select = ui.select({ label: 'Písmo', value: slot || stock.id, options: options, onChange: function (id) {
        var imported = slots.includes(id);
        BK.setSetting('style.font', imported ? id : null);
        syncFont();
        if (!imported) themes.setFont(id);
        draw();
      } });
      var free = slots.find(function (key) { return !readAsset(key); });
      var choose = free ? picker('font', function (file, face) {
        if (!storeAsset(free, file)) return;
        BK.setSetting('style.font', free);
        syncFont(face);
        draw();
      }) : note('Nejvýše čtyři písma. Nejdřív některé odeberte.');
      var remove = slot && ui.button({ label: 'Odebrat písmo', kind: 'tertiary', onClick: function () {
        if (!storeAsset(slot, null)) return;
        BK.setSetting('style.font', null);
        syncFont();
        draw();
      } });
      box.appendChild(ui.card([select.el, h('p', { class: 'vz-sample' }, t('Matematika | Test z goniometrie | Váha 3')), choose,
        free && note('TTF, OTF, WOFF, WOFF2 · ' + t('Max') + ' 2 MB'), remove, fileNotice()], { cls: 'vz-fontcard style-fonts' }));
    }
    el.append(ui.section('Písmo'), box);
    draw();
  }

  var owner;
  function sync() {
    owner = BK.profile;
    memory();
    syncImage();
    syncFont();
  }
  BK.events.on('settingsLoaded', sync);
  BK.events.on('route', function () { if (owner !== BK.profile) sync(); });
  BK.events.on('setting', function (e) {
    if (['mod.safeMode', 'mod.privacy', 'mod.customBackgrounds', 'mod.fontSwitcher'].includes(e.key)) sync();
  });

  BK.mods.add('customCss', 'appearance', 'CustomCSS', [
    'Zkoušejte změny CSS při psaní a vraťte se k uložené verzi.', 'Preview CSS as you type and restore your saved version.',
    'Переглядайте зміни CSS під час введення та відновлюйте збережену версію.', 'Xem trước CSS khi nhập và khôi phục bản đã lưu.'
  ], function (el) { return BK.themeUi.renderCss(el); }, ['themeStore']);
  BK.mods.add('themeStore', 'appearance', 'ThemeStore', [
    'Prohlédněte si sdílené kódy BAKATHEME1 a uložte motivy do místní galerie.', 'Preview shared BAKATHEME1 codes and save themes to a local gallery.',
    'Переглядайте спільні коди BAKATHEME1 і зберігайте теми в локальній галереї.', 'Xem trước mã BAKATHEME1 được chia sẻ và lưu chủ đề vào thư viện cục bộ.'
  ], gallery, ['customCss']);
  BK.mods.add('customBackgrounds', 'appearance', 'CustomBackgrounds', [
    'Vyberte tapetu z telefonu a nastavte krytí a rozmazání.', 'Choose a wallpaper from your phone and adjust opacity and blur.',
    'Виберіть шпалери з телефона й налаштуйте непрозорість і розмиття.', 'Chọn hình nền trên điện thoại rồi chỉnh độ đục và độ mờ.'
  ], background);
  BK.mods.add('fontSwitcher', 'appearance', 'FontSwitcher', [
    'Přidejte vlastní písma a přepínejte mezi nimi.', 'Import fonts from your phone and switch between them.',
    'Додавайте власні шрифти та перемикайтеся між ними.', 'Nhập phông chữ từ điện thoại và chuyển đổi giữa chúng.'
  ], fonts);
})();
