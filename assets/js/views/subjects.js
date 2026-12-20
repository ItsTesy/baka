(function () {
  'use strict';
  var BK = window.BK;
  var h = BK.util.h;
  var t = function (s, v) { return BK.t(s, v); };
  var U = BK.util;

  var TYPES_PATH = '/api/3/komens/message-types?asDirector=false';
  var SEND_PATH = '/api/3/komens/message';

  function trim(s) { return String(s === undefined || s === null ? '' : s).trim(); }

  function cmp(a, b) {
    try { return a.localeCompare(b, 'cs', { sensitivity: 'base' }); } catch (e) { return a < b ? -1 : a > b ? 1 : 0; }
  }

  var aliases = 'teacherAliases';
  var dict = BK.I18N_DICT = BK.I18N_DICT || {};
  dict['Přezdívky učitelů'] = { en: 'Teacher aliases', uk: 'Псевдоніми вчителів', vi: 'Biệt danh giáo viên' };
  dict['Škola neuvedla žádné učitele s identifikátorem.'] = { en: 'The school didn’t list any teachers with an ID.', uk: 'Школа не вказала вчителів з ідентифікатором.', vi: 'Trường chưa liệt kê giáo viên nào có mã định danh.' };
  dict['Odebrat fotku'] = { en: 'Remove photo', uk: 'Видалити фото', vi: 'Xóa ảnh' };

  function photoUrl(url) {
    return typeof url === 'string' && url.length <= 131072 && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(url) ? url : '';
  }

  BK.teacherAlias = function (id) {
    if (!BK.mods || !BK.mod(aliases) || BK.mod('privacy')) return null;
    id = trim(id);
    if (!id) return null;
    var a = BK.mods.get(aliases, {})[id];
    if (!a || typeof a !== 'object') return null;
    var name = typeof a.name === 'string' ? a.name.trim().slice(0, 32) : '';
    var color = typeof a.color === 'string' && /^#[\da-f]{6}$/i.test(a.color) ? a.color : '';
    var picture = photoUrl(a.picture);
    return name || color || picture ? { name: name, color: color, picture: picture } : null;
  };

  function teacherMark(a) {
    if (!a || (!a.picture && !a.color)) return null;
    if (a.picture) return h('img', { class: 'teacher-photo', src: a.picture, alt: '', width: 32, height: 32,
      style: a.color ? { borderColor: a.color } : null });
    return h('span', { class: 'teacher-color', 'aria-hidden': 'true', style: { backgroundColor: a.color } });
  }

  BK.teacherLabel = function (id, fallback) {
    var a = BK.teacherAlias(id);
    return a ? h('span', { class: 'teacher-alias' }, teacherMark(a), a.name || fallback) : null;
  };

  async function pickTeacherPhoto() {
    if (window.Android || BK.ios || !window.createImageBitmap) return BK.native.pickImage();
    var file = await new Promise(function (resolve) {
      var input = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp' });
      input.oncancel = function () { resolve(null); };
      input.onchange = function () { resolve(input.files[0]); };
      input.click();
    });
    if (!file) return { cancelled: true };
    if (file.size > 8 * 1024 * 1024 || !/^image\/(?:jpeg|png|webp)$/.test(file.type)) return { ok: false };
    var image = await createImageBitmap(file);
    var size = Math.min(image.width, image.height);
    var canvas = h('canvas', { width: 256, height: 256 });
    canvas.getContext('2d').drawImage(image, (image.width - size) / 2, (image.height - size) / 2, size, size, 0, 0, 256, 256);
    image.close();
    return { ok: true, dataUrl: canvas.toDataURL('image/jpeg', 0.85) };
  }

  function editTeacher(id, name, current, draw) {
    var ui = BK.ui, a = BK.teacherAlias(id) || {};
    var nick = ui.field({ label: 'Přezdívka', maxlength: 32, value: a.name || '', onInput: preview });
    var color = a.color || '', picture = a.picture || '';
    var sample = h('div', { class: 'teacher-preview' });
    var picker = h('input', { type: 'color', value: color || '#0085b5', oninput: function () { color = picker.value; preview(); } });
    var clear = ui.button({ label: 'Bez barvy', kind: 'tertiary', onClick: function () { color = ''; preview(); } });
    var remove = ui.button({ label: 'Odebrat fotku', kind: 'tertiary', onClick: function () { picture = ''; preview(); } });
    var choose = ui.button({ label: 'Vybrat z galerie', kind: 'secondary', icon: 'camera', onClick: async function () {
      if (!current() || s.closed || choose.disabled) return;
      choose.disabled = save.disabled = true;
      try {
        var result = await pickTeacherPhoto();
        if (!current() || s.closed || result.cancelled) return;
        var url = result.ok && photoUrl(result.dataUrl);
        if (!url) return ui.toast(t('Obrázek se nepodařilo načíst'));
        picture = url;
        preview();
      } catch (e) {
        if (current() && !s.closed) ui.toast(t('Obrázek se nepodařilo načíst'));
      } finally {
        choose.disabled = save.disabled = false;
      }
    } });
    function preview() {
      sample.replaceChildren();
      var mark = teacherMark({ picture: picture, color: color });
      if (mark) sample.appendChild(mark);
      sample.append(nick.value().trim() || name);
      clear.disabled = !color;
      remove.disabled = !picture;
    }
    var reset = ui.button({ label: 'Obnovit výchozí', kind: 'tertiary', onClick: function () {
      nick.value('');
      color = picture = '';
      preview();
    } });
    var save = ui.button({ label: 'Uložit', size: 'l', block: true, onClick: function () {
      if (!current() || s.closed || save.disabled) return;
      var all = Object.assign(Object.create(null), BK.mods.get(aliases, {}));
      var value = nick.value().trim();
      if (value || color || picture) all[id] = { name: value, color: color, picture: picture };
      else delete all[id];
      BK.mods.put(aliases, Object.keys(all).length ? all : null);
      s.close();
      draw();
    } });
    preview();
    var s = ui.sheet({ title: name, cls: 'teacher-editor', content: [
      sample, nick.el,
      h('div', { class: 'teacher-controls' }, h('label', null, picker, t('Vlastní barva')), clear),
      h('div', { class: 'teacher-controls' }, choose, remove), reset
    ], actions: [save, ui.button({ label: 'Zrušit', kind: 'tertiary', onClick: function () { s.close(); } })] });
  }

  function teacherPage(el) {
    var session = BK.session, token = BK.router.token();
    if (BK.mod('privacy')) {
      el.appendChild(BK.ui.empty('lock', t('Skryto v režimu pro snímky obrazovky.')));
      return;
    }
    function current() {
      return session === BK.session && token === BK.router.token() && BK.mod(aliases) && !BK.mod('privacy');
    }
    gated(el, function () {
      return current() && (BK.user.hasRight('Subjects', 'ShowSubjects') || BK.user.hasModule('Timetable') || BK.user.hasModule('Substitutions'));
    }, function () {
      var list = h('div');
      el.appendChild(list);
      var sources = [], pending = 0;
      function draw() {
        if (!current()) return;
        var teachers = new Map();
        sources.forEach(function (source) {
          source.forEach(function (name, id) { if (!teachers.has(id) || !teachers.get(id)) teachers.set(id, name); });
        });
        Object.keys(BK.mods.get(aliases, {})).forEach(function (id) {
          if (!teachers.has(id) && BK.teacherAlias(id)) teachers.set(id, '');
        });
        if (!teachers.size && pending) return;
        var rows = Array.from(teachers).sort(function (a, b) { return cmp(a[1], b[1]); }).map(function (entry, i, entries) {
          var id = entry[0], name = entry[1] || id, a = BK.teacherAlias(id);
          var same = entry[1] && (i && entries[i - 1][1] === name || entries[i + 1] && entries[i + 1][1] === name);
          return BK.ui.row({ title: same ? name + ' (' + id + ')' : name, meta: a && a.name, lead: teacherMark(a), onClick: function () {
            if (current()) editTeacher(id, name, current, draw);
          } });
        });
        list.replaceChildren(rows.length ? BK.ui.list(rows) : BK.ui.empty('user', t('Škola neuvedla žádné učitele s identifikátorem.')));
      }
      function load(spec, collect) {
        var teachers = new Map(), status = h('div'), loaded = false;
        sources.push(teachers);
        pending++;
        el.appendChild(status);
        BK.load(spec, function (data) {
          if (!current()) return;
          if (!loaded) pending--;
          loaded = true;
          status.replaceChildren();
          teachers.clear();
          collect(data || {}, function (id, name) {
            id = trim(id);
            if (id && (!teachers.has(id) || !teachers.get(id))) teachers.set(id, trim(name));
          });
          draw();
        }, { el: status });
      }
      if (BK.user.hasRight('Subjects', 'ShowSubjects')) load(BK.Q.subjects, function (data, add) {
        (data.Subjects || []).forEach(function (r) { add(r.TeacherID, r.TeacherName || r.TeacherAbbrev); });
      });
      if (BK.user.hasModule('Timetable')) {
        function timetable(data, add) {
          var names = new Map();
          (data.Teachers || []).forEach(function (r) { names.set(trim(r.Id), r.Name || r.Abbrev); });
          (data.Days || []).forEach(function (day) {
            (day.Atoms || []).forEach(function (a) { add(a.TeacherId, names.get(trim(a.TeacherId))); });
          });
        }
        load(BK.Q.timetableThisWeek(), timetable);
        load(BK.Q.timetableNextWeek(), timetable);
      }
      if (BK.user.hasModule('Substitutions')) load(BK.Q.substitutions, function (data, add) {
        (data.Changes || []).forEach(function (change) {
          var info = change.ChangeLessonInfo || {}, teacher = change.ChangeTeacher || {};
          add(teacher.Id, teacher.Name || teacher.Abbrev);
          add(info.TeacherId || change.TeacherId, info.TeacherName || info.TeacherAbbrev);
        });
      });
    });
  }

  if (BK.mods && BK.mods.add) BK.mods.add(aliases, 'appearance', 'Přezdívky učitelů', [
    'Nastavte si pro každého učitele jméno, barvu a fotku. Změny uvidíte jen v tomto profilu.',
    'Choose a name, colour and photo for each teacher. Only this profile will show your changes.',
    'Виберіть ім’я, колір і фото для кожного вчителя. Зміни видно лише в цьому профілі.',
    'Chọn tên, màu và ảnh cho từng giáo viên. Chỉ hồ sơ này mới hiển thị các thay đổi.'
  ], teacherPage);

  function custom(id) {
    var all = BK.setting('subjects', {}) || {};
    return all[id] || all[trim(id)] || null;
  }

  function groupSubjects(data) {
    var rows = (data && data.Subjects) || [];
    var map = {};
    var out = [];
    rows.forEach(function (r) {
      if (!r) return;
      var id = r.SubjectID === undefined || r.SubjectID === null ? '' : String(r.SubjectID);
      var g = map[id];
      if (!g) {
        g = map[id] = { id: id, name: trim(r.SubjectName) || trim(r.SubjectAbbrev) || id, abbrev: trim(r.SubjectAbbrev), teachers: [] };
        out.push(g);
      }
      var seen = g.teachers.some(function (x) { return x.TeacherID && x.TeacherID === r.TeacherID; });
      if (!seen && (trim(r.TeacherName) || trim(r.TeacherID))) g.teachers.push(r);
    });
    out.sort(function (a, b) { return cmp(a.name, b.name); });
    return out;
  }

  function webUrl(v) {
    v = trim(v);
    if (!v) return '';
    if (/^https?:\/\//i.test(v)) return v;
    if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return '';
    return 'https://' + v;
  }

  function telUrl(v) {
    var d = trim(v).replace(/[^\d+]/g, '');
    return d ? 'tel:' + d : '';
  }

  function noAccess(el) {
    el.appendChild(BK.ui.empty('lock', t('Nemáte oprávnění k provedení této akce')));
  }

  function gated(el, allowed, run) {
    var started = false;
    function go() {
      if (started) return;
      started = true;
      el.textContent = '';
      if (!allowed()) noAccess(el);
      else run();
    }
    if (BK.user.data) return go();
    BK.load(BK.Q.user, function (u) {
      if (!BK.user.data && u && typeof u === 'object') BK.user.set(u);
      go();
    }, { el: el, skeleton: 'list' });
  }

  function searchBar(onInput, placeholder) {
    var f = BK.ui.field({ label: placeholder, type: 'search', inputmode: 'search', onInput: U.debounce(onInput, 150) });
    var clear = h('button', { type: 'button', class: 'subj-clear', 'aria-label': t('Vymazat'), onclick: function () {
      f.value('');
      onInput('');
      f.focus();
    } }, BK.ui.icon('x', 20));
    f.el.querySelector('.field').appendChild(clear);
    f.el.classList.add('subj-search');
    return f;
  }

  function nameBlock(g) {
    var c = custom(g.id);
    var nick = c && trim(c.nick);
    var title = h(BK.uiStyle.current() === 'modern' ? 'h2' : 'div', { class: 'subj-name' }, nick || g.name);
    var wrap = h('div', { class: 'subj-head-text' }, title);
    if (nick && nick !== g.name) wrap.appendChild(h('div', { class: 'subj-real' }, g.name));
    return { el: wrap, color: c && c.color };
  }

  function contactRow(label, value, iconName, url) {
    var v = trim(value);
    if (!v) return null;
    return h(url ? 'a' : 'div', {
      class: 'subj-contact' + (url ? ' tappable' : ''),
      href: url || null
    },
      h('span', { class: 'subj-ct' }, h('span', { class: 'subj-k' }, t(label)), h('span', { class: 'subj-v' }, v)),
      url ? BK.ui.icon(iconName, 20, 'subj-ic') : null);
  }

  function canMessage() {
    return BK.user.hasModule('Komens') && BK.user.hasRight('Komens', 'SendMessages');
  }

  function teacherBlock(r) {
    if (BK.mod && BK.mod('privacy')) return h('div', { class: 'subj-none' }, t('Skryto v režimu pro snímky obrazovky.'));
    var name = trim(r.TeacherName) || trim(r.TeacherAbbrev) || trim(r.TeacherID);
    var msg = canMessage() && trim(r.TeacherID)
      ? h('button', { type: 'button', class: 'subj-msg', 'aria-label': t('Zpráva pro:') + ' ' + name, title: t('Napsat zprávu'), onclick: function () { quickMessage(r); } }, BK.ui.icon('send', 20))
      : null;
    var head = h('div', { class: 'subj-teacher-head' },
      h('span', { class: 'subj-k' }, t('Učitel:')),
      h('span', { class: 'subj-tname' }, BK.teacherLabel(r.TeacherID, name) || name),
      msg);
    var rows = [
      contactRow('Email:', r.TeacherEmail, 'mail', trim(r.TeacherEmail) ? 'mailto:' + trim(r.TeacherEmail) : ''),
      contactRow('Web:', r.TeacherWeb, 'world', webUrl(r.TeacherWeb)),
      contactRow('Školní telefon:', r.TeacherSchoolPhone, 'phone', telUrl(r.TeacherSchoolPhone)),
      contactRow('Telefon domů:', r.TeacherHomePhone, 'phone', telUrl(r.TeacherHomePhone)),
      contactRow('Mobilní telefon:', r.TeacherMobilePhone, 'device-mobile', telUrl(r.TeacherMobilePhone))
    ].filter(Boolean);
    var box = h('div', { class: 'subj-teacher' }, head, rows);
    return box;
  }

  function subjectCard(g) {
    var nb = nameBlock(g);
    var head = h('div', { class: 'subj-head' }, nb.el, g.abbrev ? h('span', { class: 'subj-abbr' }, g.abbrev) : null);
    var modern = BK.uiStyle.current() === 'modern';
    var body = modern ? [] : [head];
    if (!g.teachers.length) body.push(h('div', { class: 'subj-none' }, t('Bez učitele')));
    g.teachers.forEach(function (r) { body.push(teacherBlock(r)); });
    if (BK.user.hasModule('teaching')) {
      body.push(h('button', { type: 'button', class: 'subj-link', onclick: function () { BK.go('#/vyuka?id=' + U.enc(g.id)); } },
        BK.ui.icon('book', 20), h('span', null, t('Výuka')), BK.ui.icon('chevron-right', 20, 'chev')));
    }
    var c = BK.ui.card(body, { flush: true, cls: 'subj-card' });
    if (modern) c = h('section', { class: 'subj-group' }, head, c);
    if (nb.color) {
      c.classList.add('tinted');
      c.style.setProperty('--subj-color', nb.color);
    }
    return c;
  }

  function matches(g, q) {
    if (!q) return true;
    var c = custom(g.id);
    var hay = [g.name, g.abbrev, c && c.nick];
    if (!BK.mod || !BK.mod('privacy')) g.teachers.forEach(function (r) {
      var alias = BK.teacherAlias(r.TeacherID);
      hay.push(r.TeacherName, alias && alias.name);
    });
    return U.fold(hay.join(' ')).indexOf(q) >= 0;
  }

  function renderSubjects(el) {
    gated(el, function () { return BK.user.hasRight('Subjects', 'ShowSubjects'); }, function () { subjectsPage(el); });
  }

  function subjectsPage(el) {
    var groups = [];
    var query = '';
    var listEl = h('div', { class: 'subj-list' });
    var search = null;

    function draw() {
      listEl.textContent = '';
      var shown = groups.filter(function (g) { return matches(g, query); });
      if (!groups.length) {
        listEl.appendChild(h('div', { class: 'state' }, h('p', null, t('Seznam předmětů je prázdný'))));
        return;
      }
      if (!shown.length) {
        listEl.appendChild(h('div', { class: 'state' }, h('p', null, t('Nic nenalezeno'))));
        return;
      }
      shown.forEach(function (g) { listEl.appendChild(subjectCard(g)); });
    }

    function toggleSearch() {
      if (search) {
        search.el.remove();
        search = null;
        query = '';
        draw();
        return;
      }
      search = searchBar(function (v) { query = U.fold(trim(v)); draw(); }, 'Hledat předmět nebo učitele');
      el.insertBefore(search.el, el.firstChild);
      search.focus();
    }

    BK.ui.setActions([{ icon: 'search', label: 'Vyhledat', onClick: toggleSearch }]);

    BK.load(BK.Q.subjects, function (data) {
      groups = groupSubjects(data);
      if (!listEl.parentNode) {
        el.textContent = '';
        if (search) el.appendChild(search.el);
        el.appendChild(listEl);
      }
      draw();
    }, { el: el, skeleton: 'list' });
  }

  function escText(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function toHtml(text) {
    var lines = String(text).replace(/\r/g, '').split('\n');
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    return lines.map(function (l) { return l.trim() ? '<p>' + escText(l) + '</p>' : '<p><br/></p>'; }).join('');
  }

  function findTarget(types, code) {
    var list = (types && types.MessageTypes) || [];
    var mt = list.filter(function (x) { return String(x.Abbreviation || '').toUpperCase() === 'OBECNA'; })[0];
    if (!mt) return null;
    var rt = (mt.RecipientsTypes || []).filter(function (x) { return x.Code === 'U'; })[0];
    if (!rt) return null;
    var rec = (rt.Recipients || []).filter(function (x) { return x.Code === code; })[0];
    if (!rec) return null;
    return { type: mt, recipient: rec };
  }

  function quickMessage(r) {
    var code = trim(r.TeacherID);
    var name = trim(r.TeacherName) || code;
    var token = BK.router.token();
    BK.api.get(TYPES_PATH).then(function (res) {
      if (token !== BK.router.token()) return;
      var target = findTarget(res.data, code);
      if (!target) {
        BK.ui.dialog({ title: 'Chyba', body: 'K tomuto typu zpráv vám škola neudělila přístup' });
        return;
      }
      openSheet(target, code, name);
    }, function (err) {
      if (token === BK.router.token()) BK.ui.toast(BK.ui.errorText(err));
    });
  }

  function openSheet(target, code, name) {
    var hasTitle = target.type.HasTitle !== false;
    var session = BK.session;
    var pid = BK.profile.id;
    var storage = !BK.profile.oneTime && 'komens.draft.' + pid;
    var key = 'subjects:' + code;
    var draft = storage && (BK.setting(storage) || {})[key] || {};
    function writeDraft(value) {
      if (!storage || (session !== BK.session && !BK.profiles.some(function (p) { return p.id === pid && !p.oneTime; }))) return;
      var all = Object.assign({}, BK.setting(storage));
      if (value && (trim(value.title) || trim(value.text))) all[key] = value;
      else if (all[key]) delete all[key];
      else return;
      BK.setSetting(storage, all);
    }
    var sent = false;
    var saveTimer = null;
    function saveNow() {
      clearTimeout(saveTimer);
      if (!sent) writeDraft({ title: titleF ? titleF.value() : '', text: textF.value() });
    }
    function save() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(saveNow, 600);
    }
    var titleF = hasTitle ? BK.ui.field({ label: 'Titulek', value: draft.title || '', maxlength: 255, counter: false, onInput: save }) : null;
    var textF = BK.ui.field({ label: 'Text zprávy', type: 'textarea', rows: 6, value: draft.text || '', placeholder: 'Začněte psát...', onInput: save });
    var errBox = h('div', { class: 'write-error', hidden: true, role: 'alert' });
    var who = h('div', { class: 'subj-to' }, h('span', { class: 'subj-k' }, t('Zpráva pro:')), h('span', { class: 'subj-to-name' }, trim(target.recipient.DisplayName) || trim(target.recipient.Name) || name));
    var sendBtn = BK.ui.button({ label: 'Odeslat', size: 'l', block: true, icon: 'send', onClick: submit });
    var actions = [sendBtn, BK.ui.button({ label: 'Celý formulář', kind: 'tertiary', onClick: function () {
      if (s.locked || s.closed || session !== BK.session) return;
      if (!BK.komens.compose({ type: 'OBECNA', rt: 'U', to: code }, { title: titleF ? titleF.value() : '', text: textF.value() })) return;
      clearTimeout(saveTimer);
      sent = true;
      writeDraft(null);
      s.close();
    } })];
    var s = BK.ui.sheet({
      title: 'Nová zpráva',
      cls: 'subj-quick',
      content: [who, titleF ? titleF.el : null, textF.el, errBox],
      actions: actions,
      onClose: function () { if (!sent) saveNow(); }
    });
    var wrap = s.el.parentNode;
    if (wrap) wrap.addEventListener('click', function (e) {
      if (s.locked && e.target.classList && e.target.classList.contains('scrim')) e.stopPropagation();
    }, true);

    function body() {
      return {
        MessageType: target.type.Abbreviation || 'OBECNA',
        Title: hasTitle ? titleF.value().trim() : null,
        Text: toHtml(textF.value()),
        RecipientType: 'U',
        Recipients: [code],
        Lifetime: null,
        DateFrom: null,
        DateTo: null,
        PreviousMessageId: null,
        CopyForClassTeacher: false,
        CopyForParent: false,
        CopyForStudent: false,
        CopyForDirector: false,
        EmailNotification: false,
        SendAsDirector: false,
        RequireConfirmation: false,
        TypeOfRatingType: null,
        TypeOfRatingId: null,
        Scale: null,
        Attachments: [],
        DraftDate: null
      };
    }

    function valid() {
      var ok = true;
      if (hasTitle && !titleF.value().trim()) {
        titleF.setError(t('Vyplňtě prosím titulek'));
        ok = false;
      }
      if (!textF.value().trim()) {
        textF.setError(t('Zpráva nesmí být prázdná'));
        ok = false;
      }
      return ok;
    }

    function done() {
      if (sent) return;
      sent = true;
      clearTimeout(saveTimer);
      writeDraft(null);
      s.close();
      BK.ui.toast(t('Zpráva byla odeslána'));
      if (BK.user.hasRight('Komens', 'ShowSentMessages')) BK.api.fetch(BK.Q.komensSent).catch(function () {});
    }

    function submit() {
      if (sendBtn.disabled || !valid()) return;
      var payload = body();
      if (BK.user.isTeacher()) {
        var summary = [['Komu', name]];
        if (payload.Title) summary.push(['Titulek', payload.Title]);
        var posted = false;
        var settled = false;
        BK.ui.confirmWrite({
          title: 'Odeslat zprávu?',
          summary: summary,
          confirmLabel: 'Odeslat',
          run: function () {
            return BK.api.post(SEND_PATH, payload).then(function (res) {
              posted = true;
              if (settled) done();
              return res;
            }, function (err) {
              if (settled) BK.ui.toast(BK.ui.errorText(err));
              throw err;
            });
          }
        }).then(function (res) {
          settled = true;
          if (res || posted) done();
        });
        return;
      }
      errBox.hidden = true;
      sendBtn.disabled = true;
      sendBtn.classList.add('busy');
      s.locked = true;
      BK.api.post(SEND_PATH, payload).then(function () {
        s.locked = false;
        done();
      }, function (err) {
        s.locked = false;
        sendBtn.disabled = false;
        sendBtn.classList.remove('busy');
        if (s.closed) {
          BK.ui.toast(BK.ui.errorText(err));
          return;
        }
        errBox.textContent = BK.ui.errorText(err);
        errBox.hidden = false;
      });
    }
  }

  function isDaily(th) {
    var label = String(th.LessonLabel === undefined || th.LessonLabel === null ? '' : th.LessonLabel).slice(0, 2).trim();
    return /^[+-]?\d+$/.test(label);
  }

  function hourLine(th) {
    var cap = trim(th.HourCaption);
    var s = typeof th.Start === 'number' ? th.Start : null;
    var d = typeof th.Duration === 'number' ? th.Duration : null;
    if (s !== null && d !== null) return (cap ? cap + ' ' : '') + '(' + U.minutesTime(s) + '-' + U.minutesTime(s + d) + ')';
    return cap;
  }

  function noteEl(th) {
    var n = trim(th.Note);
    if (!n) return null;
    return h('div', { class: 'teach-note' }, BK.ui.icon('info-circle', 16), h('span', null, n));
  }

  function dailyTile(th) {
    var d = U.parseDay(th.Date);
    var date = h('div', { class: 'teach-date' },
      h('span', { class: 'teach-day' }, d ? String(d.getDate()) : ''),
      h('span', { class: 'teach-wd' }, d ? U.fmtWeekday(d) : ''));
    var hl = hourLine(th);
    var main = h('div', { class: 'teach-main' },
      h('div', { class: 'teach-theme' }, trim(th.Theme) || t('Bez tématu')),
      noteEl(th),
      hl ? h('div', { class: 'teach-meta' }, BK.ui.icon('clock', 16), h('span', null, hl)) : null);
    var lbl = trim(th.LessonLabel);
    return h('div', { class: 'teach-tile' }, date, main,
      lbl ? h('span', { class: 'teach-label', title: t('Číslo hodiny') }, /^\d+$/.test(lbl) ? '#' + lbl : lbl) : null);
  }

  function weeklyTile(th) {
    var d = U.parseDay(th.Date);
    var hl = hourLine(th);
    var lbl = trim(th.LessonLabel);
    var week = !hl;
    var range = '';
    if (d) {
      range = week && d.getDay() === 1 ? U.fmtDate(d, false) + ' - ' + U.fmtDate(U.addDays(d, 4), false) : U.fmtDay(d);
    }
    var box = week
      ? h('div', { class: 'teach-date wk' }, BK.ui.icon('calendar', 22), h('span', { class: 'teach-wd' }, t('Týden')))
      : h('div', { class: 'teach-date wk' },
        h('span', { class: 'teach-day' }, d ? String(d.getDate()) : ''),
        h('span', { class: 'teach-wd' }, d ? U.fmtWeekday(d) : ''));
    return h('div', { class: 'teach-tile weekly' + (week ? '' : ' extra') }, box,
      h('div', { class: 'teach-main' },
        week ? h('div', { class: 'teach-over' }, h('span', null, t('Týdenní téma')), range ? h('span', { class: 'teach-range' }, range) : null) : null,
        h('div', { class: 'teach-theme' }, trim(th.Theme) || t('Bez tématu')),
        noteEl(th),
        hl ? h('div', { class: 'teach-meta' }, BK.ui.icon('clock', 16), h('span', null, hl)) : null),
      lbl ? h('span', { class: 'teach-label wide' }, lbl) : null);
  }

  function sortThemes(list) {
    return list.map(function (th, i) { return { th: th, i: i, d: U.parseDay(th.Date) }; }).sort(function (a, b) {
      var da = a.d ? a.d.getTime() : 0;
      var db = b.d ? b.d.getTime() : 0;
      if (da !== db) return db - da;
      var sa = typeof a.th.Start === 'number' ? a.th.Start : -1;
      var sb = typeof b.th.Start === 'number' ? b.th.Start : -1;
      if (sa !== sb) return sb - sa;
      return b.i - a.i;
    }).map(function (x) { return x.th; });
  }

  function renderThemes(box, data, q) {
    box.textContent = '';
    var themes = sortThemes(((data && data.Themes) || []).filter(Boolean));
    if (!themes.length) {
      box.appendChild(h('div', { class: 'state' }, h('p', null, t('Přehled výuky je prázdný'))));
      return;
    }
    var shown = q ? themes.filter(function (th) { return U.fold([th.Theme, th.Note, th.LessonLabel].join(' ')).indexOf(q) >= 0; }) : themes;
    if (!shown.length) {
      box.appendChild(h('div', { class: 'state' }, h('p', null, t('Nic nenalezeno'))));
      return;
    }
    var month = null;
    var card = null;
    shown.forEach(function (th) {
      var d = U.parseDay(th.Date);
      var key = d ? d.getFullYear() + '-' + d.getMonth() : '';
      if (key !== month) {
        month = key;
        var label = d ? U.fmtMonth(d) + ' ' + d.getFullYear() : '';
        box.appendChild(BK.ui.section(label ? label.charAt(0).toUpperCase() + label.slice(1) : ''));
        card = BK.ui.card([], { flush: true, cls: 'teach-card' });
        box.appendChild(card);
      }
      card.appendChild(isDaily(th) ? dailyTile(th) : weeklyTile(th));
    });
  }

  function renderTeaching(el, params, query) {
    gated(el, function () { return BK.user.hasModule('teaching'); }, function () { teachingPage(el, query); });
  }

  function teachingPage(el, query) {
    var q = '';
    var search = null;
    var head = h('div', { class: 'teach-head' });
    var themesBox = h('div', { class: 'teach-list' });
    var lastThemes = null;

    function toggleSearch() {
      if (search) {
        search.el.remove();
        search = null;
        q = '';
      } else {
        search = searchBar(function (v) {
          q = U.fold(trim(v));
          if (lastThemes) renderThemes(themesBox, lastThemes, q);
        }, 'Hledat v tématech');
        head.appendChild(search.el);
        search.focus();
      }
      if (lastThemes) renderThemes(themesBox, lastThemes, q);
    }

    BK.ui.setActions([{ icon: 'search', label: 'Vyhledat', onClick: toggleSearch }]);

    var loadedFor = null;

    BK.load(BK.Q.subjects, function (data) {
      var groups = groupSubjects(data);
      el.textContent = '';
      if (!groups.length) {
        el.appendChild(h('div', { class: 'state' }, h('p', null, t('Přehled výuky je prázdný'))));
        return;
      }
      var wanted = query.id !== undefined ? query.id : BK.setting('subjects.teachingLast', null);
      var sel = groups.filter(function (g) { return g.id === wanted; })[0] || groups.filter(function (g) { return wanted !== null && wanted !== undefined && trim(g.id) === trim(wanted); })[0] || groups[0];
      var picker = BK.ui.select({
        label: 'Vyberte předmět',
        title: 'Vyberte předmět',
        value: sel.id,
        options: groups.map(function (g) {
          var c = custom(g.id);
          return { value: g.id, label: (c && trim(c.nick)) || g.name, meta: g.abbrev || undefined };
        }),
        onChange: function (id) {
          BK.setSetting('subjects.teachingLast', id);
          BK.go('#/vyuka?id=' + U.enc(id), true);
        }
      });
      head.textContent = '';
      head.appendChild(picker.el);
      if (search) head.appendChild(search.el);
      el.appendChild(head);
      el.appendChild(themesBox);
      if (loadedFor === sel.id) {
        if (lastThemes) renderThemes(themesBox, lastThemes, q);
        return;
      }
      loadedFor = sel.id;
      BK.load(BK.Q.subjectThemes(sel.id), function (td) {
        lastThemes = td;
        renderThemes(themesBox, td, q);
      }, { el: themesBox, skeleton: 'list' });
    }, { el: el, skeleton: 'list' });
  }

  BK.route('#/predmety', { title: 'Předměty', nav: 'subjects', cls: 'subjects', render: renderSubjects });
  BK.route('#/vyuka', { title: 'Výuka', nav: 'teaching', cls: 'teaching', render: renderTeaching });
})();
