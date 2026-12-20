(function () {
  'use strict';
  var BK = window.BK;
  if (!BK.mods) return;
  var h = BK.util.h, ui = BK.ui, t = BK.t;
  var labels = {
    'Návrhy omluvenek': ['Absence note writer', 'Чернетки пояснювальних', 'Soạn giấy xin phép nghỉ học'],
    'Použijte uložený účet v mobilní aplikaci.': ['Use a saved account in the mobile app.', 'Використайте збережений обліковий запис у мобільному застосунку.', 'Hãy dùng tài khoản đã lưu trong ứng dụng di động.'],
    'Pro nastavení vypněte režim pro snímky obrazovky.': ['Turn off screenshot mode to change these settings.', 'Щоб змінити налаштування, вимкніть режим знімків екрана.', 'Tắt chế độ chụp màn hình để thay đổi cài đặt.'],
    'Ve výchozím nastavení použijete šablonu v telefonu. Na výběr máte 7 jazyků i bez AI.': [
      'Drafts use a template on your phone by default. All 7 languages work without AI.',
      'За замовчуванням Baka створює чернетку за шаблоном на телефоні. Усі 7 мов доступні без ШІ.',
      'Theo mặc định, Baka dùng mẫu trên điện thoại để soạn nháp. Bạn có thể dùng cả 7 ngôn ngữ mà không cần AI.'
    ],
    'Odeslání přes Komens není dostupné. Návrh můžete připravit v telefonu bez odeslání.': [
      'Sending through Komens is unavailable. You can still draft a note on this device.',
      'Надсилання через Komens недоступне. Ви можете підготувати чернетку на цьому пристрої.',
      'Không thể gửi qua Komens. Bạn vẫn có thể soạn bản nháp trên thiết bị này.'
    ],
    'Nastavení AI (volitelné)': ['AI settings (optional)', 'Налаштування ШІ (необов’язково)', 'Cài đặt AI (tùy chọn)'],
    'Bez poskytovatele': ['No provider connected', 'Постачальника не підключено', 'Chưa kết nối nhà cung cấp'],
    'Nastavení AI se nepodařilo načíst.': ['Could not load AI settings.', 'Не вдалося завантажити налаштування ШІ.', 'Không tải được cài đặt AI.'],
    'Po potvrzení dostane AI jen jazyk a údaj, za koho píšete (za sebe, dítě, syna nebo dceru). Termín, důvod ani text zprávy jí Baka nepošle.': [
      'If you confirm, AI gets only the language and who the note is for (yourself, your child, son or daughter). Baka never sends AI the dates, reason or message.',
      'Після підтвердження ШІ отримає лише мову й те, за кого ви пишете (за себе, дитину, сина чи доньку). Baka не надсилає ШІ дат, причини чи тексту повідомлення.',
      'Sau khi bạn xác nhận, AI chỉ nhận thông tin về ngôn ngữ và người xin nghỉ (bạn, con, con trai hoặc con gái). Baka không gửi ngày nghỉ, lý do hay nội dung tin nhắn cho AI.'
    ],
    'Baka pro tento účet uloží šifrovaně jedno připojení. Nové nahradí předchozí. Poskytovatel může účtovat poplatky.': [
      'Baka saves one encrypted connection per account. A new connection replaces the previous one. The provider may charge for use.',
      'Baka зберігає одне зашифроване підключення на обліковий запис. Нове замінює попереднє. Постачальник може стягувати плату.',
      'Baka mã hóa và lưu một kết nối cho mỗi tài khoản. Kết nối mới sẽ thay thế kết nối cũ. Nhà cung cấp có thể tính phí.'
    ],
    'Poskytovatel AI': ['AI provider', 'Постачальник ШІ', 'Nhà cung cấp AI'],
    'Vyberte poskytovatele': ['Choose a provider', 'Виберіть постачальника', 'Chọn nhà cung cấp'],
    'Vlastní API': ['Custom API', 'Власний API', 'API tùy chỉnh'],
    'Způsob připojení': ['Connection method', 'Спосіб підключення', 'Cách kết nối'],
    'Uložené přihlášení (OAuth)': ['Saved sign-in (OAuth)', 'Збережений вхід (OAuth)', 'Dùng lại đăng nhập (OAuth)'],
    'Přihlásit přes OAuth': ['Sign in with OAuth', 'Увійти через OAuth', 'Đăng nhập qua OAuth'],
    'Veřejné ID klienta': ['Public client ID', 'Публічний ID клієнта', 'ID ứng dụng công khai'],
    'Na Hugging Face vytvořte veřejnou aplikaci bez tajného klíče. Povolte jen oprávnění inference-api.': [
      'Create a public app on Hugging Face without a client secret. Select only the inference-api scope.',
      'Створіть публічний застосунок на Hugging Face без секретного ключа. Виберіть лише дозвіл inference-api.',
      'Tạo ứng dụng công khai trên Hugging Face, không dùng mã bí mật. Chỉ cấp quyền inference-api.'
    ],
    'Vytvořit aplikaci na Hugging Face': ['Create app on Hugging Face', 'Створити застосунок на Hugging Face', 'Tạo ứng dụng trên Hugging Face'],
    'Získat kód': ['Get code', 'Отримати код', 'Lấy mã'],
    'Zadejte tento kód na Hugging Face, potvrďte přístup a vraťte se sem.': [
      'Enter this code on Hugging Face, approve access and return here.',
      'Введіть цей код на Hugging Face, надайте доступ і поверніться сюди.',
      'Nhập mã này trên Hugging Face, cấp quyền rồi quay lại đây.'
    ],
    'Ověřit přihlášení': ['Check authorization', 'Перевірити авторизацію', 'Kiểm tra quyền truy cập'],
    'Čeká se na potvrzení. Další kontrola za {n} s.': ['Waiting for approval. Check again in {n} s.', 'Очікуємо підтвердження. Перевірте за {n} с.', 'Đang chờ xác nhận. Kiểm tra lại sau {n} giây.'],
    'Vložte jednorázový kód z OpenRouteru. Platí 10 minut.': ['Paste the single-use code from OpenRouter. It expires in 10 minutes.', 'Вставте одноразовий код з OpenRouter. Він дійсний 10 хвилин.', 'Dán mã dùng một lần từ OpenRouter. Mã có hiệu lực trong 10 phút.'],
    'Autorizační kód': ['Authorization code', 'Код авторизації', 'Mã ủy quyền'],
    'Dokončit přihlášení': ['Finish sign-in', 'Завершити вхід', 'Hoàn tất đăng nhập'],
    'Zadejte kód z OpenRouteru.': ['Enter the code from OpenRouter.', 'Введіть код з OpenRouter.', 'Nhập mã từ OpenRouter.'],
    'Zkontrolujte veřejné ID klienta a oprávnění inference-api.': ['Check the public client ID and inference-api scope.', 'Перевірте публічний ID клієнта й дозвіл inference-api.', 'Kiểm tra ID ứng dụng công khai và quyền inference-api.'],
    'Kód je neplatný. Přihlaste se znovu.': ['Invalid code. Sign in again.', 'Недійсний код. Увійдіть знову.', 'Mã không hợp lệ. Hãy đăng nhập lại.'],
    'Platnost kódu vypršela. Přihlaste se znovu.': ['Code expired. Sign in again.', 'Термін дії коду минув. Увійдіть знову.', 'Mã đã hết hạn. Hãy đăng nhập lại.'],
    'Poskytovatel přístup zamítl.': ['The provider denied access.', 'Постачальник відмовив у доступі.', 'Nhà cung cấp đã từ chối quyền truy cập.'],
    'Zkontrolujte připojení a přihlaste se znovu.': ['Check your connection and sign in again.', 'Перевірте з’єднання й увійдіть знову.', 'Kiểm tra kết nối rồi đăng nhập lại.'],
    'Přihlášení se nezdařilo. Zkuste to znovu.': ['Sign-in failed. Try again.', 'Не вдалося увійти. Спробуйте ще раз.', 'Đăng nhập không thành công. Hãy thử lại.'],
    'Prohlížeč se nepodařilo otevřít.': ['Could not open the browser.', 'Не вдалося відкрити браузер.', 'Không mở được trình duyệt.'],
    'Základní URL API': ['API base URL', 'Базова URL-адреса API', 'URL cơ sở của API'],
    'API kompatibilní s OpenAI, bez /chat/completions.': ['OpenAI-compatible API, without /chat/completions.', 'API, сумісний з OpenAI, без /chat/completions.', 'API tương thích với OpenAI, bỏ phần /chat/completions.'],
    'ID modelu': ['Model ID', 'Ідентифікатор моделі', 'ID mô hình'],
    'Klíč API': ['API key', 'Ключ API', 'Khóa API'],
    'Pokud poskytovatel klíč nevyžaduje, nechte pole prázdné.': ['Leave blank if the provider needs no key.', 'Залиште поле порожнім, якщо постачальник не вимагає ключа.', 'Để trống nếu nhà cung cấp không yêu cầu khóa.'],
    'Při stejné URL ponechte pole prázdné pro zachování klíče.': ['Leave blank to keep the saved key for this URL.', 'Якщо URL не змінилася, залиште поле порожнім, щоб зберегти поточний ключ.', 'Để trống để giữ khóa đã lưu cho URL này.'],
    'Pro jinou URL zadejte nový klíč nebo nejdřív odpojte poskytovatele.': ['For a different URL, enter a new key or disconnect the provider first.', 'Для іншої URL-адреси введіть новий ключ або спершу від’єднайте постачальника.', 'Để đổi URL, hãy nhập khóa mới hoặc ngắt kết nối nhà cung cấp trước.'],
    'Zadejte základní URL API s HTTPS.': ['Enter the HTTPS base URL of the API.', 'Введіть базову URL-адресу API з HTTPS.', 'Nhập URL cơ sở của API dùng HTTPS.'],
    'Zkontrolujte ID modelu.': ['Check the model ID.', 'Перевірте ідентифікатор моделі.', 'Kiểm tra ID mô hình.'],
    'Zkontrolujte klíč API.': ['Check the API key.', 'Перевірте ключ API.', 'Kiểm tra khóa API.'],
    'Odpojit': ['Disconnect', 'Від’єднати', 'Ngắt kết nối'],
    'Odpojit poskytovatele?': ['Disconnect provider?', 'Від’єднати постачальника?', 'Ngắt kết nối nhà cung cấp?'],
    'Baka smaže připojení jen z tohoto účtu v telefonu. Přístup nebo klíč zrušte přímo u poskytovatele.': [
      'Baka removes the connection only from this account on your phone. Revoke access or the key with the provider.',
      'Baka видалить підключення лише з цього облікового запису на телефоні. Відкличте доступ або ключ у постачальника.',
      'Baka chỉ xóa kết nối khỏi tài khoản này trên điện thoại. Hãy thu hồi quyền truy cập hoặc khóa tại nhà cung cấp.'
    ],
    'Poskytovatel odpojen': ['Provider disconnected', 'Постачальника від’єднано', 'Đã ngắt kết nối nhà cung cấp'],
    'Napsat omluvenku': ['Write an absence note', 'Написати пояснювальну', 'Viết giấy xin phép nghỉ học']
  };
  Object.keys(labels).forEach(function (key) {
    var a = labels[key];
    BK.I18N_DICT[key] = { en: a[0], uk: a[1], vi: a[2] };
  });

  var router = 'https://openrouter.ai/api/v1', hf = 'https://router.huggingface.co/v1';
  var providers = [
    { label: 'OpenAI', value: 'https://api.openai.com/v1' },
    { label: 'OpenRouter', value: router, meta: 'OAuth' },
    { label: 'Hugging Face', value: hf, meta: 'OAuth' },
    { label: 'Google Gemini', value: 'https://generativelanguage.googleapis.com/v1beta/openai' },
    { label: 'Groq', value: 'https://api.groq.com/openai/v1' },
    { label: 'Mistral', value: 'https://api.mistral.ai/v1' },
    { label: 'Vlastní API', value: '' }
  ];

  function unavailable() {
    if ((!window.Android && !BK.ios) || !BK.profile || BK.profile.oneTime) return 'Použijte uložený účet v mobilní aplikaci.';
    if (BK.mod('privacy')) return 'Pro nastavení vypněte režim pro snímky obrazovky.';
    var role = String((BK.user.data && BK.user.data.UserType) || BK.profile.userType || '').toLowerCase();
    if (!BK.mod('excuseWriter') || !(role === 'student' || (['parent', 'parents'].includes(role) && BK.komens.canWrite()))) {
      return 'Tato funkce není pro váš účet dostupná.';
    }
  }

  function render(el) {
    var reason = unavailable();
    if (reason) { el.append(ui.empty('lock', t(reason))); return; }
    var pid = BK.profile.id, session = BK.session, token = BK.router.token(), closed = false, dispose, closeNote;
    var role = BK.user.role(), canWrite = BK.komens.canWrite();
    var modern = BK.uiStyle && BK.uiStyle.current() === 'modern';
    function active() {
      return !closed && session === BK.session && token === BK.router.token() && BK.profile && BK.profile.id === pid &&
        role === BK.user.role() && canWrite === BK.komens.canWrite() && !unavailable();
    }
    function changed() {
      if (token === BK.router.token() && !active()) BK.router.refresh();
    }
    async function canSendNote() {
      if (!canWrite) return false;
      var path = '/api/3/komens/message-types';
      var response = await BK.api.get(path + '?asDirector=false', { pid: pid }).catch(function (e) {
        if (active() && e && e.status === 404) return BK.api.get(path, { pid: pid });
        throw e;
      });
      var types = response.data && response.data.MessageTypes;
      return Array.isArray(types) && types.some(function (type) { return type.Abbreviation === 'OMLUVENKA'; });
    }
    async function load() {
      var send = await canSendNote().catch(function (err) {
        if (role === 'student') return false;
        throw err;
      });
      if (!active()) return;
      if (!send && role !== 'student') {
        el.replaceChildren(ui.empty('lock', t('K tomuto typu zpráv vám škola neudělila přístup')));
        return;
      }
      var compose;
      if (send) {
        var note = t('Ve výchozím nastavení použijete šablonu v telefonu. Na výběr máte 7 jazyků i bez AI.');
        compose = ui.list([ui.row({ title: t('Napsat omluvenku'), icon: 'clipboard-check', href: '#/komens/nova?type=OMLUVENKA',
          meta: modern ? null : note })]);
        if (modern) compose = h('div', { class: 'k-note-link' }, compose, h('p', { class: 'st-note' }, note));
      } else {
        compose = h('div', { class: 'stack k-writer' }, h('p', { class: 'st-note' }, t('Odeslání přes Komens není dostupné. Návrh můžete připravit v telefonu bez odeslání.')));
        closeNote = BK.komens.localNote(compose);
      }
      el.replaceChildren(compose, ui.skeleton('lines'));
      var status = await BK.native.excuseWriter('status', pid, {}).catch(function () { return null; });
      if (!active()) return;
      if (!status || !status.ok) {
        el.replaceChildren(compose, ui.list([ui.row({ title: t('Zkusit znovu'), meta: t('Nastavení AI se nepodařilo načíst.'), onClick: BK.router.refresh })]));
        return;
      }
      var summary = h('span', { class: 'k-writer-account' }), arrow = h('span');
      var panel = h('div', { class: 'writer-settings k-provider', hidden: true });
      var toggle = ui.row({ title: t('Nastavení AI (volitelné)'), meta: summary, trailing: arrow, icon: modern ? 'adjustments' : null, onClick: function () {
        if (!active()) return;
        expand(panel.hidden);
      } });
      function expand(open) {
        if (dispose) dispose();
        panel.replaceChildren();
        panel.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        arrow.replaceChildren(ui.icon(open ? 'chevron-up' : 'chevron-down', 20, 'chev'));
        dispose = open ? form(panel, pid, active, toggle, status, saved) : null;
      }
      function saved(result) {
        status = result;
        var preset = providers.find(function (p) { return p.value === status.baseUrl; });
        var name = preset ? preset.label : status.baseUrl;
        summary.textContent = status.baseUrl ? [name, status.model, status.auth === 'oauth' ? 'OAuth' : status.hasKey ? t('Klíč API') : ''].filter(Boolean).join(' · ') : t('Bez poskytovatele');
        expand(false);
      }
      el.replaceChildren(compose, ui.list([toggle]), panel);
      saved(status);
    }
    el.append(ui.skeleton('lines'));
    BK.events.on('setting', changed);
    BK.events.on('user', changed);
    load().catch(function (e) {
      if (active()) el.replaceChildren(ui.errorState(e, BK.router.refresh));
    });
    return function () {
      closed = true;
      if (closeNote) closeNote();
      if (dispose) dispose();
      BK.events.off('setting', changed);
      BK.events.off('user', changed);
      el.replaceChildren();
    };
  }

  function form(panel, pid, active, toggle, status, saved) {
    var preset = providers.find(function (p) { return p.value === status.baseUrl; });
    var selected = status.baseUrl ? (preset ? preset.value : '') : null;
    var provider = ui.select({ label: 'Poskytovatel AI', placeholder: 'Vyberte poskytovatele', options: providers,
      value: selected, onChange: choose });
    var url = ui.field({ label: 'Základní URL API', type: 'url', inputmode: 'url', spellcheck: false,
      helper: 'API kompatibilní s OpenAI, bez /chat/completions.', onInput: showMethod });
    var model = ui.field({ label: 'ID modelu', spellcheck: false, onInput: edit });
    var key = secret('Klíč API'), code = secret('Autorizační kód');
    [url, model, key, code].forEach(function (field) { field.input.setAttribute('autocapitalize', 'none'); });
    var client = ui.field({ label: 'Veřejné ID klienta', spellcheck: false, onInput: edit,
      helper: 'Na Hugging Face vytvořte veřejnou aplikaci bez tajného klíče. Povolte jen oprávnění inference-api.' });
    var register = ui.button({ label: 'Vytvořit aplikaci na Hugging Face', kind: 'tertiary', onClick: function () {
      browse('https://huggingface.co/settings/applications/new', register);
    } });
    var error = h('div', { class: 'write-error', role: 'alert', hidden: true });
    var save = ui.button({ label: 'Uložit', onClick: function () { submit('save'); } });
    var signIn = ui.button({ label: 'Přihlásit přes OAuth', onClick: function () { submit('oauthStart'); } });
    var getCode = ui.button({ label: 'Získat kód', onClick: function () { submit('oauthStart'); } });
    var clear = ui.button({ label: 'Odpojit', kind: 'tertiary', cls: 'k-disconnect', onClick: async function () {
      if (!current()) return;
      var yes = await ui.dialog({ title: 'Odpojit poskytovatele?',
        body: 'Baka smaže připojení jen z tohoto účtu v telefonu. Přístup nebo klíč zrušte přímo u poskytovatele.',
        actions: [{ label: 'Zrušit' }, { label: 'Odpojit', kind: 'danger', value: true }] });
      if (yes) submit('clear');
    } });
    var method, attempt;
    var fields = h('div', { class: 'writer-settings' },
      h('p', { class: 'st-note' }, t('Po potvrzení dostane AI jen jazyk a údaj, za koho píšete (za sebe, dítě, syna nebo dceru). Termín, důvod ani text zprávy jí Baka nepošle.')),
      h('div', { class: 'writer-settings k-provider-fields' }, provider.el, url.el, model.el, key.el, client.el, register),
      h('p', { class: 'st-note' }, t('Baka pro tento účet uloží šifrovaně jedno připojení. Nové nahradí předchozí. Poskytovatel může účtovat poplatky.')),
      h('div', { class: 'st-actions col' }, save, signIn, getCode, clear));
    clear.hidden = !status.baseUrl;
    panel.append(fields, error);
    choose(selected);
    return function () {
      key.value('');
      cancel();
    };

    function current() { return active() && panel.contains(fields); }
    function edit() { error.hidden = true; }
    function secret(label) {
      var field = ui.field({ label: label, spellcheck: false, onInput: edit });
      field.input.type = 'password';
      return field;
    }
    function choose(value) {
      if (!current() || (method && selected === value)) return;
      selected = value;
      var custom = value === '';
      var same = status.baseUrl && (value === status.baseUrl || (custom && !preset));
      url.el.hidden = !custom;
      url.value(custom && same ? status.baseUrl : '');
      model.el.hidden = value === null;
      model.value(same ? status.model : '');
      client.value('');
      if (method) method.el.remove();
      var options = [{ label: 'Klíč API', value: 'key' }, { label: 'Přihlásit přes OAuth', value: 'oauth' }];
      if (same && status.auth === 'oauth') options.unshift({ label: 'Uložené přihlášení (OAuth)', value: 'saved' });
      method = ui.select({ label: 'Způsob připojení', options: options, value: options[0].value, onChange: showMethod });
      method.el.hidden = value !== router && value !== hf;
      model.el.after(method.el);
      showMethod();
    }
    function showMethod() {
      edit();
      key.value('');
      var oauth = method.value() === 'oauth';
      key.el.hidden = selected === null || method.value() !== 'key';
      var keep = status.hasKey && status.auth !== 'oauth' && (selected || url.value().trim()) === status.baseUrl;
      key.el.querySelector('.field-msg').textContent = keep ? t('Při stejné URL ponechte pole prázdné pro zachování klíče.') :
        selected === '' ? t('Pokud poskytovatel klíč nevyžaduje, nechte pole prázdné.') : '';
      client.el.hidden = register.hidden = getCode.hidden = !oauth || selected !== hf;
      signIn.hidden = !oauth || selected !== router;
      save.hidden = selected === null || oauth;
    }
    function fail(reason) {
      var messages = {
        invalid_url: 'Zadejte základní URL API s HTTPS.', invalid_model: 'Zkontrolujte ID modelu.', invalid_key: 'Zkontrolujte klíč API.',
        key_required: 'Pro jinou URL zadejte nový klíč nebo nejdřív odpojte poskytovatele.',
        disabled: 'Tato funkce není pro váš účet dostupná.', profile_changed: 'Tato funkce není pro váš účet dostupná.',
        invalid_client: 'Zkontrolujte veřejné ID klienta a oprávnění inference-api.', invalid_code: 'Kód je neplatný. Přihlaste se znovu.',
        empty_code: 'Zadejte kód z OpenRouteru.', denied: 'Poskytovatel přístup zamítl.', expired: 'Platnost kódu vypršela. Přihlaste se znovu.',
        network: 'Zkontrolujte připojení a přihlaste se znovu.', browser: 'Prohlížeč se nepodařilo otevřít.',
        auth: 'Přihlášení se nezdařilo. Zkuste to znovu.', provider: 'Přihlášení se nezdařilo. Zkuste to znovu.'
      };
      var field = { invalid_url: url, invalid_model: model, invalid_key: key, key_required: key, invalid_client: client, empty_code: code }[reason];
      error.textContent = t(messages[reason] || 'Změnu se nepodařilo uložit.');
      error.hidden = false;
      if (field && !field.el.hidden) field.focus();
    }
    async function browse(address, button) {
      if (!current() || button.disabled || !panel.contains(button)) return;
      edit();
      button.disabled = true;
      var opened = await BK.native.openExternal(address).catch(function () { return false; });
      if (!current() || !panel.contains(button)) return;
      button.disabled = false;
      if (!opened && !button.hidden && (button !== register || !attempt)) fail('browser');
    }
    function send(action, data) {
      return BK.native.excuseWriter(action, pid, data).catch(function () { return null; });
    }
    async function submit(action) {
      if (!current() || toggle.disabled || attempt) return;
      var data = {}, button = action === 'save' ? save : clear;
      if (action !== 'clear') {
        data = { baseUrl: selected || url.value().trim(), model: model.value().trim() };
        if (!data.baseUrl.startsWith('https://') || !url.input.validity.valid || /\/chat\/completions\/*$/i.test(data.baseUrl)) return fail('invalid_url');
        if (!data.model || /\s/.test(data.model)) return fail('invalid_model');
        if (action === 'oauthStart') {
          data.clientId = selected === hf ? client.value().trim() : '';
          if (selected === hf && !data.clientId) return fail('invalid_client');
          return start(data);
        }
        data.key = key.el.hidden ? '' : key.value().trim();
        if (!data.key && method.value() !== 'saved') {
          if (status.hasKey && data.baseUrl !== status.baseUrl) return fail('key_required');
          if ((selected && !status.hasKey) || status.auth === 'oauth') return fail('invalid_key');
        }
      }
      edit();
      button.classList.add('busy');
      toggle.disabled = true;
      var controls = fields.querySelectorAll('input, button');
      controls.forEach(function (control) { control.disabled = true; });
      var result = await send(action, data);
      if (!current()) return;
      toggle.disabled = false;
      button.classList.remove('busy');
      controls.forEach(function (control) { control.disabled = false; });
      if (!result || !result.ok) return fail(result && result.error);
      saved(result);
      toggle.focus();
      ui.toast(t(action === 'save' ? 'Uloženo' : 'Poskytovatel odpojen'));
    }

    function cancel() {
      if (!attempt) return;
      clearTimeout(attempt.timer);
      if (attempt.flow) send('oauthCancel', { flow: attempt.flow });
      attempt.box.remove();
      attempt = null;
      code.value('');
      code.input.disabled = false;
      fields.hidden = false;
      edit();
    }
    async function start(data) {
      edit();
      fields.hidden = true;
      var device = selected === hf;
      var stop = ui.button({ label: 'Zrušit', kind: 'tertiary', onClick: function () {
        cancel();
        (device ? getCode : signIn).focus();
      } });
      var box = h('div', { class: 'writer-settings' }, ui.skeleton('lines'), stop);
      var login = attempt = { box: box };
      panel.prepend(box);
      var result = await send('oauthStart', data);
      if (!current() || attempt !== login) {
        if (result && result.flow) send('oauthCancel', { flow: result.flow });
        return;
      }
      login.flow = result && result.flow;
      var prefix = device ? 'https://huggingface.co/' : 'https://openrouter.ai/auth?';
      if (!result || !result.ok || !login.flow || !result.url.startsWith(prefix)) {
        cancel();
        return fail((result && result.error) || 'provider');
      }
      var open = ui.button({ label: 'Otevřít v prohlížeči', kind: 'secondary', onClick: function () { browse(result.url, open); } });
      var finish = ui.button({ label: device ? 'Ověřit přihlášení' : 'Dokončit přihlášení', onClick: check });
      var wait = h('div', { class: 'st-note', role: 'status', hidden: true });
      var help = device ? 'Zadejte tento kód na Hugging Face, potvrďte přístup a vraťte se sem.' : 'Vložte jednorázový kód z OpenRouteru. Platí 10 minut.';
      box.replaceChildren(h('p', { class: 'st-note' }, t(help)), device ? h('strong', { class: 'writer-code' }, result.userCode) : code.el,
        open, wait, h('div', { class: 'st-actions col' }, finish, stop));
      if (device) {
        delay(result.interval);
        open.focus();
      } else {
        browse(result.url, open);
      }

      function delay(seconds) {
        finish.disabled = true;
        wait.textContent = t('Čeká se na potvrzení. Další kontrola za {n} s.', { n: seconds });
        wait.hidden = false;
        login.timer = setTimeout(function () {
          wait.hidden = true;
          finish.disabled = false;
        }, seconds * 1000);
      }
      async function check() {
        if (!current() || attempt !== login || finish.disabled) return;
        var value = device ? '' : code.value().trim();
        if (!device && !value) return fail('empty_code');
        edit();
        code.value('');
        finish.disabled = open.disabled = code.input.disabled = true;
        finish.classList.add('busy');
        var reply = await send('oauthFinish', { flow: login.flow, code: value });
        if (!current() || attempt !== login) return;
        finish.classList.remove('busy');
        open.disabled = code.input.disabled = false;
        if (device && reply && reply.error === 'pending') return delay(reply.interval);
        if (reply) login.flow = null;
        cancel();
        if (!reply || !reply.ok) return fail((reply && reply.error) || 'provider');
        saved(reply);
        toggle.focus();
        ui.toast(t('Uloženo'));
      }
    }
  }

  BK.mods.add('excuseWriter', 'komens', 'Návrhy omluvenek', [
    'Připravte omluvenku za sebe nebo své dítě. Odeslání přes Komens závisí na oprávnění od školy.',
    'Draft an absence note for yourself or your child. Your school decides who can send it through Komens.',
    'Підготуйте пояснювальну за себе чи свою дитину. Школа визначає, хто може надсилати її через Komens.',
    'Soạn giấy xin phép nghỉ học cho bạn hoặc con bạn. Nhà trường quyết định ai được gửi qua Komens.'
  ], render);
})();
