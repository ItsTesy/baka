(function () {
  'use strict';
  var BK = window.BK;
  if (!BK.mods) return;
  var h = BK.util.h, ui = BK.ui, t = BK.t;
  var sources = { received: 'Přijaté', noticeboard: 'Nástěnka', sent: 'Odeslané', rating: 'Hodnocení', apology: 'Omluvenky', homework: 'Domácí úkoly' };
  var labels = {
    'Uchovat offline': ['Keep offline', 'Зберегти офлайн', 'Lưu ngoại tuyến'],
    'Otevřít offline kopii': ['Open offline copy', 'Відкрити офлайн-копію', 'Mở bản ngoại tuyến'],
    'Ukládám přílohu…': ['Saving attachment…', 'Зберігаю вкладення…', 'Đang lưu tệp đính kèm…'],
    'Příloha je dostupná offline.': ['Attachment saved for offline use.', 'Вкладення доступне офлайн.', 'Đã lưu tệp để dùng ngoại tuyến.'],
    'Přílohu nelze stáhnout.': ['Could not download the attachment.', 'Не вдалося завантажити вкладення.', 'Không thể tải tệp đính kèm.'],
    'Připojte se k internetu a zkuste to znovu.': ['Connect to the internet and try again.', 'Підключіться до інтернету та повторіть спробу.', 'Hãy kết nối mạng rồi thử lại.'],
    'Přihlaste se znovu a opakujte stažení.': ['Sign in again and retry the download.', 'Увійдіть знову та повторіть завантаження.', 'Đăng nhập lại rồi thử tải xuống.'],
    'Uvolněte místo odebráním offline kopií.': ['Remove offline copies to free up space.', 'Видаліть офлайн-копії, щоб звільнити місце.', 'Xóa bản ngoại tuyến để giải phóng dung lượng.'],
    'Automatické stahování': ['Automatic downloads', 'Автоматичне завантаження', 'Tự động tải xuống'],
    'Při načtení vybraných složek ukládá Baka přílohy jen v aplikaci. Používá i mobilní data.': ['When Baka refreshes these folders, it saves attachments inside the app. This can use mobile data.', 'Під час оновлення вибраних папок Baka зберігає вкладення лише в застосунку. Можливе використання мобільних даних.', 'Khi làm mới các mục đã chọn, Baka chỉ lưu tệp trong ứng dụng. Quá trình này có thể dùng dữ liệu di động.'],
    'Offline přílohy': ['Offline attachments', 'Офлайн-вкладення', 'Tệp ngoại tuyến'],
    'Uložené soubory': ['Saved files', 'Збережені файли', 'Tệp đã lưu'],
    'Načítám offline přílohy…': ['Loading offline attachments…', 'Завантажую офлайн-вкладення…', 'Đang đọc tệp ngoại tuyến…'],
    'Zbývá stáhnout: {n}': ['Downloads left: {n}', 'Залишилось завантажити: {n}', 'Số tệp còn lại: {n}'],
    'Zatím tu nic není. U přílohy zvolte Uchovat offline.': ['No files yet. Select Keep offline on an attachment.', 'Файлів ще немає. Виберіть «Зберегти офлайн» для вкладення.', 'Chưa có tệp. Hãy chọn Lưu ngoại tuyến trên một tệp đính kèm.'],
    'Automatické stahování je pozastaveno. Vymazáním knihovny resetujete seznam výjimek.': ['Automatic downloads paused. Clear the library to reset excluded files.', 'Автоматичне завантаження призупинено. Очистьте бібліотеку для скидання винятків.', 'Đã tạm dừng tự động tải. Xóa thư viện để đặt lại danh sách loại trừ.'],
    'Odebrat offline kopii': ['Remove offline copy', 'Видалити офлайн-копію', 'Xóa bản ngoại tuyến'],
    'Odebrat ze seznamu': ['Remove from list', 'Вилучити зі списку', 'Xóa khỏi danh sách'],
    'Odstranit všechny offline kopie': ['Remove all offline copies', 'Видалити всі офлайн-копії', 'Xóa tất cả bản sao ngoại tuyến'],
    'Vymazat offline přílohy?': ['Clear offline attachments?', 'Видалити офлайн-вкладення?', 'Xóa tệp ngoại tuyến?'],
    'Vymažete místní kopie a výjimky tohoto účtu a vypnete automatické stahování.': ['This removes local copies and exclusions for this account and turns off automatic downloads.', 'Усі локальні копії та винятки для цього облікового запису буде видалено, а автоматичне завантаження вимкнено.', 'Thao tác này xóa bản sao cục bộ và danh sách loại trừ của tài khoản này, đồng thời tắt tự động tải xuống.'],
    'Použijte uložený účet.': ['Use a saved account.', 'Використайте збережений обліковий запис.', 'Hãy dùng tài khoản đã lưu.'],
    'V režimu soukromí nejsou přílohy dostupné.': ['Attachments are hidden in privacy mode.', 'У приватному режимі вкладення приховані.', 'Tệp bị ẩn trong chế độ riêng tư.'],
    'Nastavení se nepodařilo uložit.': ['Could not save your settings.', 'Не вдалося зберегти налаштування.', 'Không thể lưu cài đặt.']
  };
  Object.keys(labels).forEach(function (key) {
    var a = labels[key];
    if (!BK.I18N_DICT[key]) BK.I18N_DICT[key] = { en: a[0], uk: a[1], vi: a[2] };
  });

  function active(pid, session) {
    return BK.profile && BK.profile.id === pid && !BK.profile.oneTime && session === BK.session && BK.mod('offlineVault') && !BK.mod('privacy');
  }

  function attachment(a) {
    if (!a || !(typeof a.Id === 'string' || Number.isSafeInteger(a.Id))) return null;
    var id = String(a.Id);
    if (!id.trim() || id === '.' || id === '..' || /[\x00-\x1f\x7f-\x9f\\/%?#]/.test(id) || id.length > 512) return null;
    var path;
    try { path = BK.Q.attachment(id); } catch (e) { return null; }
    if (path.length > '/api/3/komens/attachment/'.length + 512) return null;
    return { path: path, name: typeof a.Name === 'string' && a.Name ? a.Name.slice(0, 256) : t('Příloha') };
  }

  function failure(code) {
    if (code === 'vault_full') return t('Uvolněte místo odebráním offline kopií.');
    if (code === 'offline') return t('Připojte se k internetu a zkuste to znovu.');
    if (code === 'authRequired') return t('Přihlaste se znovu a opakujte stažení.');
    if (['no_viewer', 'save_failed', 'read_failed'].includes(code)) return BK.fileError({ error: code });
    return t('Přílohu nelze stáhnout.');
  }

  async function call(action, pid, item) {
    try {
      var result = await BK.native.vault(action, pid, item ? item.path : '', item ? item.name : '');
      if (result && typeof result.ok === 'boolean') return result;
    } catch (e) { if (!e.bridge) console.error('OfflineVault', action); }
    return { ok: false, error: 'read_failed' };
  }

  var queue;
  function selected(source) { return BK.mods.get('offlineVault', {})[source] === true; }

  BK.events.on('setting', function (e) {
    if (queue && ((e.key === 'mod.offlineVault' && !e.value) || (e.value && (e.key === 'mod.safeMode' || e.key === 'mod.privacy')))) {
      queue = null;
      BK.events.emit('vaultProgress');
    }
  });

  async function drain(q) {
    q.running = true;
    for (var entry of q.items.values()) {
      if (queue !== q || !active(q.pid, q.session)) break;
      if (selected(entry.source)) {
        var r = await call(entry.source, q.pid, entry);
        if (queue !== q || !active(q.pid, q.session)) break;
        if (!r.ok && r.error === 'vault_full') {
          ui.toast(failure(r.error));
          break;
        }
      }
      q.items.delete(entry.path);
      BK.events.emit('vaultProgress');
    }
    if (queue === q) {
      queue = null;
      if (active(q.pid, q.session)) BK.events.emit('vaultChanged');
    }
  }

  BK.events.on('response', function (e) {
    if (!active(e.pid, BK.session) || !e.data) return;
    var source, rows;
    if (e.method === 'GET' && /^\/api\/3\/homeworks(?:\?|$)/.test(e.path)) {
      source = 'homework';
      rows = e.data.Homeworks;
    } else {
      var match = /^\/api\/3\/komens\/messages\/(received|noticeboard|sent|rating|apology)(\/[^/?#]+)?(?:\?.*)?$/.exec(e.path);
      if (!match || e.method !== (match[2] ? 'GET' : 'POST')) return;
      source = match[1];
      rows = match[2] ? [e.data.Message] : e.data.Messages;
    }
    if (!selected(source) || !Array.isArray(rows)) return;
    if (!queue || queue.session !== BK.session || queue.pid !== e.pid) queue = { pid: e.pid, session: BK.session, items: new Map() };
    for (var row of rows) {
      if (queue.items.size >= 128) break;
      if (!row || !Array.isArray(row.Attachments)) continue;
      for (var a of row.Attachments) {
        if (queue.items.size >= 128) break;
        var item = attachment(a);
        if (!item || queue.items.has(item.path)) continue;
        item.source = source;
        queue.items.set(item.path, item);
      }
    }
    if (!queue.items.size) {
      queue = null;
      return;
    }
    BK.events.emit('vaultProgress');
    if (!queue.running) drain(queue);
  });

  async function perform(action, item, pid, session, token) {
    if (!active(pid, session) || token !== BK.router.token()) return;
    if (action === 'save') ui.toast(t('Ukládám přílohu…'));
    var result = await call(action, pid, item);
    if (!active(pid, session)) return;
    if (result.ok && BK.schoolRecords && (action === 'save' || action === 'open')) {
      BK.schoolRecords.audit(action === 'save' ? 'download' : 'open', item.name);
    }
    if (action !== 'open') BK.events.emit('vaultChanged');
    if (token !== BK.router.token()) return;
    if (!result.ok) ui.toast(failure(result.error));
    else if (action === 'save') ui.toast(t('Příloha je dostupná offline.'));
  }

  BK.vaultRow = function (a) {
    if (!BK.profile || !active(BK.profile.id, BK.session)) return null;
    var item = attachment(a);
    if (!item) return null;
    var pid = BK.profile.id, session = BK.session, token = BK.router.token();
    var label = h('span', null, t('Uchovat offline')), saved = false;
    call('status', pid, item).then(function (r) {
      if (r.saved && active(pid, session) && token === BK.router.token()) {
        saved = true;
        label.textContent = t('Otevřít offline kopii');
      }
    });
    return ui.row({ title: label, onClick: function () {
      if (!active(pid, session) || token !== BK.router.token()) return;
      ui.closeTop();
      return perform(saved ? 'open' : 'save', item, pid, session, token);
    } });
  };

  function render(el) {
    if (!BK.profile || BK.profile.oneTime || BK.mod('privacy')) {
      el.append(ui.card(t(BK.mod('privacy') ? 'V režimu soukromí nejsou přílohy dostupné.' : 'Použijte uložený účet.')));
      return;
    }
    var pid = BK.profile.id, session = BK.session, token = BK.router.token(), request = 0, closed = false;
    var modern = BK.uiStyle.current() === 'modern';
    function current() { return !closed && active(pid, session) && token === BK.router.token(); }
    var toggles = Object.keys(sources).map(function (source) {
      var toggle = ui.toggle({ label: sources[source], checked: selected(source), onChange: async function (checked) {
        if (!current()) return;
        toggle.input.disabled = true;
        var settings = Object.assign({}, BK.mods.get('offlineVault', {}));
        settings[source] = checked;
        var ok = await BK.mods.put('offlineVault', settings);
        if (!current()) return;
        toggle.input.disabled = false;
        if (!ok) {
          toggle.input.checked = selected(source);
          ui.toast(t('Nastavení se nepodařilo uložit.'));
        }
        showFolders();
      } });
      return toggle;
    });
    var progress = h('div', { class: 'st-foot', role: 'status' });
    var library = h('div', { class: 'vault-library' }, ui.card(t('Načítám offline přílohy…')));
    var folders = h('small');
    function showFolders() {
      folders.textContent = Object.keys(sources).filter(selected).map(function (key) { return t(sources[key]); }).join(' · ');
    }
    el.append(h('details', { class: 'mod-disclosure' },
      h('summary', null, t('Automatické stahování'), folders),
      h('p', { class: 'st-note' }, t('Při načtení vybraných složek ukládá Baka přílohy jen v aplikaci. Používá i mobilní data.')),
      toggles.map(function (s) { return s.el; })),
      ui.section('Uložené soubory'), progress, library);

    function updateProgress() {
      var count = queue && queue.pid === pid && queue.session === session ? queue.items.size : 0;
      progress.hidden = !count;
      progress.textContent = count ? t('Zbývá stáhnout: {n}', { n: count }) : '';
    }
    function menu(item) {
      if (!current()) return;
      function row(label, action) {
        return ui.row({ title: t(label), onClick: function () {
          sheet.close();
          if (current() && action) return perform(action, item, pid, session, token);
        } });
      }
      var sheet = ui.sheet({ title: item.name, content: h('div', { class: 'pick-list' },
        item.error ? row('Zkusit znovu', 'save') : row('Otevřít offline kopii', 'open'),
        row(item.error ? 'Odebrat ze seznamu' : 'Odebrat offline kopii', 'remove'), row('Zrušit')) });
    }
    async function clear() {
      var yes = await ui.dialog({ title: 'Vymazat offline přílohy?',
        body: 'Vymažete místní kopie a výjimky tohoto účtu a vypnete automatické stahování.',
        actions: [{ label: 'Zrušit' }, { label: 'Smazat', kind: 'danger', value: true }] });
      if (!yes || !current()) return;
      queue = null;
      updateProgress();
      var ok = await BK.mods.put('offlineVault', null);
      if (!active(pid, session)) return;
      if (!ok) {
        if (current()) ui.toast(t('Nastavení se nepodařilo uložit.'));
        return;
      }
      toggles.forEach(function (s) { s.input.checked = false; });
      var result = await call('clear', pid);
      if (!active(pid, session)) return;
      if (!result.ok && current()) ui.toast(failure(result.error));
      BK.events.emit('vaultChanged');
    }
    async function refresh() {
      if (!current()) return;
      showFolders();
      updateProgress();
      var seq = ++request;
      var r = await call('list', pid);
      if (!current() || seq !== request) return;
      var rows = [];
      if (!r.ok) {
        rows.push(ui.row({ title: t('Zkusit znovu'), meta: failure(r.error), onClick: refresh }));
      } else {
        rows.push(ui.row({ title: BK.util.fileSize(r.total) + ' / ' + BK.util.fileSize(r.limit), cls: 'vault-usage',
          meta: r.paused ? t('Automatické stahování je pozastaveno. Vymazáním knihovny resetujete seznam výjimek.') : r.full ? failure('vault_full') : null }));
        if (!r.items.length) rows.push(ui.row({ title: t('Zatím tu nic není. U přílohy zvolte Uchovat offline.') }));
        r.items.forEach(function (item) {
          rows.push(ui.row({ title: item.name, icon: modern ? 'file-text' : null,
            meta: item.error ? failure(item.error) : BK.util.fileSize(item.size), onClick: function () { menu(item); } }));
        });
      }
      var remove = ui.row({ title: t('Odstranit všechny offline kopie'), cls: 'vault-clear', onClick: clear, chevron: false });
      if (modern) library.replaceChildren(ui.list(rows), ui.list([remove]));
      else {
        rows.push(remove);
        library.replaceChildren(ui.list(rows));
      }
    }
    BK.events.on('vaultProgress', updateProgress);
    BK.events.on('vaultChanged', refresh);
    refresh();
    return function () {
      closed = true;
      BK.events.off('vaultProgress', updateProgress);
      BK.events.off('vaultChanged', refresh);
    };
  }

  BK.mods.add('offlineVault', 'tools', 'OfflineVault', [
    'Uložte jednotlivé přílohy nebo je stahujte automaticky z vybraných složek Komens a domácích úkolů.',
    'Keep individual attachments offline or download them automatically from selected Komens folders and homework.',
    'Зберігайте вкладення окремо або автоматично завантажуйте їх із вибраних папок Komens та домашніх завдань.',
    'Lưu từng tệp đính kèm hoặc tự động tải từ thư mục Komens và bài tập đã chọn.'
  ], render);
})();
