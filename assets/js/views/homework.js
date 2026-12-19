(function () {
  'use strict';
  var BK = window.BK;
  var u = BK.util;
  var h = u.h;
  var t = function (s, v) { return BK.t(s, v); };
  var DAY = 86400000;
  var FAIL = 'Akce se nezdařila, zkuste to prosím později';
  var DICT = BK.I18N_DICT = BK.I18N_DICT || {};
  DICT['Žádný úkol neodpovídá filtru'] = {
    en: 'No homework matches this filter', uk: 'Жодне завдання не відповідає фільтру', vi: 'Không có bài tập nào khớp với bộ lọc'
  };
  var LOGGER = 'homeworkLogger';
  var HISTORY = 'Historie změn úkolů';
  var labels = {
    'Historie změn úkolů': ['Homework logger', 'Історія змін домашніх завдань', 'Lịch sử thay đổi bài tập'],
    'Vymazat historii úkolů?': ['Clear homework history?', 'Очистити історію домашніх завдань?', 'Xóa lịch sử bài tập?'],
    'Zatím žádné změny úkolů.': ['No homework changes yet.', 'Домашні завдання поки не змінювалися.', 'Chưa có thay đổi nào về bài tập.'],
    'Chybí v úplném seznamu': ['Missing from the full list', 'Немає в повному списку', 'Không có trong danh sách đầy đủ'],
    'Znovu v seznamu': ['Back on the list', 'Знову в списку', 'Đã có lại trong danh sách'],
    'Dříve': ['Before', 'Раніше', 'Trước'],
    'Nyní': ['Now', 'Зараз', 'Hiện tại'],
    'Termín odevzdání': ['Due date', 'Термін здачі', 'Hạn nộp'],
    'Bez zadání': ['No description', 'Без опису', 'Không có mô tả']
  };
  Object.keys(labels).forEach(function (key) {
    var a = labels[key];
    if (!DICT[key]) DICT[key] = { en: a[0], uk: a[1], vi: a[2] };
  });

  var TABS = [
    { id: 'current', label: 'Aktuální' },
    { id: 'after', label: 'Po odevzdání' },
    { id: 'closed', label: 'Uzavřené' }
  ];

  var lastState;

  function startOf(hw) { return hw.DateStart || hw.DateAward || null; }
  function endOf(hw) { return hw.DateEnd || hw.DateControl || null; }

  function deadline(hw) {
    var end = endOf(hw);
    if (!end) return null;
    // A calendar date without a time includes that entire local day.
    if (/^\d{4}-\d\d-\d\d$/.test(end)) return u.addDays(u.parseDay(end), 1).getTime() - 1;
    var instant = u.parseInstant(end);
    return instant && instant.getTime();
  }

  function tabOf(hw, now) {
    if (hw.Done || hw.Closed) return 'closed';
    var due = deadline(hw);
    return due !== null && due < now ? 'after' : 'current';
  }

  function dayDiff(a, b) { return Math.round((b.getTime() - a.getTime()) / DAY); }

  function daysLeft(hw) {
    var end = u.parseDay(endOf(hw));
    return end ? dayDiff(u.today(), end) : null;
  }

  function dayWord(n) {
    if (n === 1) return t('Den');
    if (n >= 2 && n <= 4) return t('Dnů');
    return t('Dní');
  }

  function tone(hw, tab, n) {
    if (tab === 'closed' || n === null) return '';
    if (tab === 'after' || n < 0) return 'danger';
    if (n <= 3) return 'warn';
    if (n <= 8) return 'accent';
    return '';
  }

  function leftText(tab, n) {
    if (n === null) return '';
    if (tab === 'closed') return '';
    if (tab === 'after' || n < 0) return t('Po termínu');
    if (n === 0) return t('Dnes');
    return n + ' ' + dayWord(n);
  }

  function progress(hw) {
    var start = u.parseDay(startOf(hw));
    var end = u.parseDay(endOf(hw));
    if (!start || !end) return null;
    var span = dayDiff(start, end);
    var gone = dayDiff(start, u.today());
    return gone >= 0 && gone < span ? gone / span : null;
  }

  function subjectOf(hw) {
    var s = hw.Subject || {};
    var map = BK.setting('subjects', {}) || {};
    var m = map[s.Id] || {};
    return { id: s.Id || '', name: m.nick || s.Name || s.Abbrev || t('Předmět'), color: m.color || null };
  }

  function canLog() {
    var user = BK.user;
    return BK.mods && BK.mod(LOGGER) && !BK.mod('privacy') && !BK.setting('mod.safeMode') &&
      BK.profile && BK.profile.id && user.data && (user.data.UserType || BK.profile.userType) &&
      (user.isStudent() || user.isParent()) && user.hasRight('Homeworks', 'ShowHomeworks');
  }

  function owner() {
    var user = BK.user.data, student = (user.Students || [])[0] || {};
    return JSON.stringify([BK.profile.id, user.UserUID, student.Id || student.StudentId || user.StudentId, (student.Class || user.Class || {}).Id]);
  }

  function partial(row) {
    function yes(v) { return v === true || v === 'true' || v === 'True'; }
    return !row || yes(row.IsPartial) || yes(row.Partial) || yes(row.HasMore) || yes(row.HasNextPage) ||
      yes(row.IsFiltered) || yes(row.Filtered) || row.Filter || row.Filters || row.NextPage || row.NextPageToken ||
      row.Page != null || row.PageNumber != null || row.PageSize != null || row.Pagination || row.Error ||
      (row.IsComplete != null && !yes(row.IsComplete));
  }

  function snapshot(data, path) {
    if (partial(data) || !Array.isArray(data.Homeworks) || data.SubjectId || data.TeacherId ||
        data.TotalCount > data.Homeworks.length || data.HomeworksCount > data.Homeworks.length) return null;
    var from = data.From || data.DateFrom, to = data.To || data.DateTo;
    if ((from && !path.includes('from=' + u.dateOnly(from))) || (to && !path.includes('to=' + u.dateOnly(to)))) return null;
    var user = BK.user.data, student = (user.Students || [])[0] || {};
    var sid = student.Id || student.StudentId || user.StudentId;
    function foreign(row) {
      var id = row.StudentId || (row.Student || {}).Id;
      return id && sid && String(id) !== String(sid);
    }
    if (foreign(data)) return null;
    var items = new Map();
    for (var hw of data.Homeworks) {
      if (partial(hw) || foreign(hw) || !(typeof hw.ID === 'string' || Number.isSafeInteger(hw.ID)) ||
          !u.trim(hw.ID) || items.has(String(hw.ID)) || typeof hw.Content !== 'string' ||
          (hw.Notice != null && typeof hw.Notice !== 'string')) return null;
      var due = endOf(hw), day = u.parseDay(due);
      if (due && (typeof due !== 'string' || !day || u.isoDate(day) !== due.slice(0, 10) || !u.parseInstant(due))) return null;
      var subject = hw.Subject || {}, id = String(hw.ID);
      items.set(id, { id: id, subject: subject.Name || subject.Abbrev || '', due: due,
        text: hw.Content.trim(), note: (hw.Notice || '').trim() });
    }
    return items;
  }

  var observed;
  function logHomework(e) {
    if (e.method !== 'GET' || !/^\/api\/3\/homeworks\?/.test(e.path) || e.body || e.offline || e.fromCache || (e.status != null && e.status !== 200) ||
        !canLog() || e.pid !== BK.profile.id || e.path !== BK.Q.homeworks().path ||
        !Number.isSafeInteger(e.ts) || e.ts <= 0 || e.ts > 8640000000000000) return;
    var key = owner();
    if (observed && observed.session === BK.session && observed.owner === key && e.ts <= observed.ts) return;
    var prev = BK.mods.get(LOGGER, null);
    if (prev && prev.owner !== key) prev = null;
    if (prev && e.ts <= prev.ts) return;
    var items = snapshot(e.data, e.path);
    if (!items) return;
    observed = { session: BK.session, owner: key, ts: e.ts };
    var scope = JSON.stringify([e.path, e.data.SchoolYear, e.data.SemesterId, e.data.StudentId || (e.data.Student || {}).Id,
      e.data.ClassId || (e.data.Class || {}).Id, BK.mods.epoch(LOGGER), BK.mods.epoch('privacy')]);
    var compare = prev && prev.scope === scope;
    var changes = prev ? prev.changes : [], added = [];
    if (compare) {
      var old = new Map(prev.items.map(function (item) { return [item.id, item]; }));
      items.forEach(function (item, id) {
        var before = old.get(id);
        old.delete(id);
        if (before && before.text === item.text && before.note === item.note && before.due === item.due) return;
        // A disappearance before a pause or year change cannot establish a return.
        var missing = !before && changes.find(function (c) { return c.ts >= prev.since && !c.after && c.before.id === id; });
        added.push({ ts: e.ts, before: before || (missing && missing.before) || null, after: item, returned: !!missing });
      });
      old.forEach(function (item) { added.push({ ts: e.ts, before: item, after: null }); });
      if (!added.length) return;
    }
    BK.mods.put(LOGGER, { owner: key, scope: scope, ts: e.ts, since: compare ? prev.since : e.ts,
      items: Array.from(items.values()), changes: added.concat(changes).slice(0, 100) });
  }

  function homeworkHistory(el) {
    var ui = BK.ui, session = BK.session, token = BK.router.token(), key = canLog() && owner(), dead = false;
    function active() {
      return !dead && session === BK.session && token === BK.router.token() && canLog() && key === owner();
    }
    function clear() {
      if (!active()) return;
      ui.dialog({ title: 'Vymazat historii úkolů?', body: 'Při první aktualizaci se uloží výchozí stav.',
        actions: [{ label: 'Zrušit' }, { label: 'Vymazat', kind: 'danger', value: true }] }).then(function (ok) {
        if (ok && active()) BK.mods.put(LOGGER, null);
      });
    }
    function plain(s) { return /[<&]/.test(s) ? BK.sanitize.toText(s) : s; }
    function describe(item) {
      var due = item.due;
      var time = due && due.slice(11).replace(/^(\d\d:\d\d):00(?:\.0+)?(?=Z|[+-]|$)/, '$1').replace(/([+-]\d\d:\d\d)$/, ' $1');
      return [due ? t('Termín odevzdání') + ': ' + u.fmtDate(due) + (time ? ' ' + time : '') : t('Bez termínu'),
        plain(item.text) || t('Bez zadání'), item.note && t('Poznámka') + ': ' + plain(item.note)].filter(Boolean).join(' · ');
    }
    function changeRow(c) {
      var kind = !c.after ? 'Chybí v úplném seznamu' : c.returned ? 'Znovu v seznamu' : c.before ? 'Upraveno' : 'Přidáno';
      var meta = h('span', null, h('time', { datetime: new Date(c.ts).toISOString() }, t('Zjištěno') + ': ' + u.fmtDateTime(c.ts)));
      if (c.before) meta.append(h('br'), t('Dříve') + ': ' + describe(c.before));
      if (c.after) meta.append(h('br'), t('Nyní') + ': ' + describe(c.after));
      return ui.row({ title: t(kind) + ' · ' + ((c.after || c.before).subject || t('Domácí úkol')), meta: meta });
    }
    function draw() {
      if (!active()) {
        el.replaceChildren(ui.empty('lock', t(BK.mod('privacy') ? 'Skryto v režimu pro snímky obrazovky.' : 'Tato funkce není pro váš účet dostupná.')));
        return;
      }
      var state = BK.mods.get(LOGGER, null);
      if (state && state.owner !== key) state = null;
      el.replaceChildren(ui.list([ui.row({ title: t('Domácí úkoly'), href: '#/ukoly',
        meta: !state ? t('Při první aktualizaci se uloží výchozí stav.') : t('Aplikace porovnává úplné aktualizace na tomto zařízení. Změny mezi nimi nemusí zachytit.') })]));
      if (!state) return;
      el.appendChild(ui.button({ label: 'Vymazat historii', kind: 'tertiary', icon: 'trash', onClick: clear }));
      if (state.changes.length) el.appendChild(ui.list(state.changes.map(changeRow)));
      else el.appendChild(h('p', { class: 'st-note' }, t('Zatím žádné změny úkolů.')));
    }
    function setting(e) {
      if (e.key === 'pluginData.' + LOGGER || e.key === 'mod.' + LOGGER || e.key === 'mod.privacy' || e.key === 'mod.safeMode') draw();
    }
    draw();
    BK.events.on('setting', setting);
    BK.events.on('user', draw);
    return function () {
      dead = true;
      BK.events.off('setting', setting);
      BK.events.off('user', draw);
    };
  }

  if (BK.mods) {
    BK.events.on('response', logHomework);
    BK.mods.add(LOGGER, 'grades', HISTORY, [
      'Při aktualizaci úkolů zaznamená změny zadání a termínů i úkoly, které v seznamu chybí. Uchová posledních 100 změn.',
      'Keep the last 100 homework changes on this device. See edits to descriptions and due dates, and when tasks disappear or return.',
      'Під час оновлення завдань зберігає останні 100 змін описів і термінів, а також появу та зникнення завдань у списку.',
      'Mỗi lần tải lại bài tập, lưu 100 thay đổi gần nhất về nội dung, hạn nộp và các bài xuất hiện hoặc biến mất khỏi danh sách.'
    ], homeworkHistory);
  }

  function groupText(hw) {
    var c = hw.Class && (hw.Class.Abbrev || hw.Class.Name);
    var g = hw.Group && (hw.Group.Abbrev || hw.Group.Name);
    if (g && g !== c) return c ? c + ' | ' + g : g;
    return c || '';
  }

  function haystack(hw) {
    return u.fold([hw.Content, hw.Notice, subjectOf(hw).name, hw.Subject && hw.Subject.Name, hw.Subject && hw.Subject.Abbrev, hw.Teacher && hw.Teacher.Name].join(' '));
  }

  function deniedMap() { return BK.setting('homework.toggleDenied', {}) || {}; }

  function canToggle() {
    if (BK.user.isTeacher() || lastState.denied) return false;
    var pid = BK.profile && BK.profile.id;
    return !(pid && deniedMap()[pid]);
  }

  function markDenied(pid) {
    lastState.denied = true;
    if (BK.profile.oneTime) return;
    var m = Object.assign({}, deniedMap());
    m[pid] = true;
    BK.setSetting('homework.toggleDenied', m);
  }

  function fileIcon(a) {
    var n = String((a && a.Name) || '').toLowerCase();
    var m = String((a && a.Type) || '').toLowerCase();
    if (/\.(pdf|docx?|odt|rtf|txt)$/.test(n) || /pdf|msword|wordprocessing|text\//.test(m)) return 'file-text';
    return 'file';
  }

  function serverText(e) {
    var body = e && e.body;
    if (!body) return '';
    try {
      var p = JSON.parse(body);
      if (typeof p === 'string') return p;
      return (p && (p.Message || p.message)) || '';
    } catch (x) {
      return body.length < 400 && !/<html/i.test(body) ? body : '';
    }
  }

  function attachChip(a) {
    return h('button', { type: 'button', class: 'hw-att', title: a.Name || '', onclick: function (e) {
      e.stopPropagation();
      BK.showAttachment(a);
    } }, BK.ui.icon('paperclip', 16), h('span', { class: 'hw-att-name' }, a.Name || t('Příloha')));
  }

  function attachRow(a) {
    return h('button', { type: 'button', class: 'hw-file', onclick: function () { BK.showAttachment(a); } },
      h('span', { class: 'hw-file-ic' }, BK.ui.icon(fileIcon(a), 24)),
      h('span', { class: 'hw-file-text' },
        h('span', { class: 'hw-file-name' }, a.Name || t('Příloha')),
        a.Size ? h('span', { class: 'hw-file-size' }, u.fileSize(a.Size)) : null),
      h('span', { class: 'hw-file-dl' }, BK.ui.icon('download', 20)));
  }

  BK.route('#/ukoly', {
    title: 'Domácí úkoly',
    nav: 'homework',
    cls: 'homework',
    render: function (el, params, query) {
      var ui = BK.ui;
      var modern = BK.uiStyle.current() === 'modern';

      if (BK.user.data && !BK.user.hasModule('Homeworks')) {
        el.appendChild(ui.empty('lock', t('Nemáte oprávnění k provedení této akce')));
        return;
      }

      var pid = BK.profile.id;
      if (!lastState || lastState.pid !== pid || lastState.session !== BK.session) {
        lastState = { pid: pid, session: BK.session, tab: 'current', subject: null, query: '', search: false };
      }
      var state = lastState;
      var entry = BK.router.current ? BK.router.current().state : {};
      entry.tab = state.tab = entry.tab || state.tab;
      var inflight = Object.create(null);
      function active() { return !dead && state.session === BK.session && BK.profile && BK.profile.id === pid; }
      var items = [];
      var loaded = false;
      var boxes = Object.create(null);
      var sheet = null;
      var offline = navigator.onLine === false;
      var catalog = null;
      var catalogReq = null;
      var filtering = false;
      var dead = false;
      var focusId = query && query.id && !entry.focused ? String(query.id) : null;
      var listEl = h('div', { class: 'hw-list' });
      var tools = h('div', { class: 'hw-tools' });
      var searchField = null;
      var searchResults = u.debounce(function () {
        if (active() && state.search) drawList();
      }, 180);
      var loader = null;

      var tabs = ui.tabs({
        items: TABS.map(function (x) { return { id: x.id, label: x.label }; }),
        value: state.tab,
        swipe: el,
        onChange: function (id) {
          entry.tab = state.tab = id;
          drawList();
          window.scrollTo(0, 0);
        }
      });
      ui.setTabs(tabs.el);

      function setActions() {
        var actions = [
          { icon: 'search', label: 'Vyhledat', active: state.search, onClick: toggleSearch },
          { icon: 'filter', label: 'Filtr', badge: !!state.subject, active: !!state.subject, onClick: openFilter }
        ];
        if (canLog()) actions.push({ icon: 'history', label: HISTORY, onClick: function () {
          if (active() && canLog()) BK.go('#/mods/' + LOGGER);
        } });
        ui.setActions(actions);
      }

      function toggleSearch() {
        state.search = !state.search;
        if (!state.search) state.query = '';
        setActions();
        drawTools();
        drawList();
        if (searchField) {
          searchField.el.classList.add('bk-reveal');
          window.scrollTo(0, 0);
          searchField.focus();
        }
      }

      function subjects(countMatches) {
        var seen = Object.create(null);
        var now = Date.now();
        var q = countMatches && u.fold(u.trim(state.query));
        var out = [];
        var map = BK.setting('subjects', {}) || {};
        (catalog || []).forEach(function (x) {
          var id = x.SubjectID;
          if (!id || seen[id]) return;
          var m = map[id] || {};
          seen[id] = { id: id, name: m.nick || x.SubjectName || x.SubjectAbbrev || t('Předmět'), n: 0 };
          out.push(seen[id]);
        });
        items.forEach(function (hw) {
          var s = subjectOf(hw);
          if (!seen[s.id]) {
            seen[s.id] = { id: s.id, name: s.name, n: 0 };
            out.push(seen[s.id]);
          }
          if (countMatches && tabOf(hw, now) === state.tab && (!q || haystack(hw).includes(q))) seen[s.id].n++;
        });
        return out.sort(function (a, b) { return a.name.localeCompare(b.name, 'cs'); });
      }

      function loadCatalog() {
        if (catalogReq) return catalogReq;
        if (!BK.user.data || !BK.user.hasModule('Subjects') || !BK.user.hasRight('Subjects', 'ShowSubjects')) return Promise.resolve();
        catalogReq = BK.api.fetch(BK.Q.subjects).then(function (r) {
          var d = r && r.data;
          if (d && Array.isArray(d.Subjects)) catalog = d.Subjects;
        }).catch(function () {});
        return catalogReq;
      }

      function openFilter() {
        if (filtering || !active()) return;
        filtering = true;
        var list = subjects(true);
        var pick = function (id) {
          return function () {
            state.subject = id;
            s.close();
            setActions();
            drawTools();
            drawList();
            window.scrollTo(0, 0);
          };
        };
        var check = function (on) { return on ? ui.icon('check', 20, 'pick-check') : h('span'); };
        var total = list.reduce(function (n, x) { return n + x.n; }, 0);
        var rows = [ui.row({ title: t('Všechny'), value: String(total), trailing: check(!state.subject), onClick: pick(null) })]
          .concat(list.filter(function (x) { return x.id; }).map(function (x) {
            return ui.row({ title: x.name, value: String(x.n), trailing: check(state.subject === x.id), onClick: pick(x.id) });
          }));
        var s = ui.sheet({ title: 'Vyberte předmět', content: h('div', { class: 'pick-list hw-pick' }, rows),
          onClose: function () { filtering = false; } });
      }

      function drawTools() {
        if (!state.search) searchField = null;
        while (tools.lastChild && (!searchField || tools.lastChild !== searchField.el)) tools.lastChild.remove();
        if (state.search && !searchField) {
          searchField = ui.field({
            label: 'Hledat v úkolech',
            type: 'search',
            inputmode: 'search',
            value: state.query,
            onInput: function (v) {
              state.query = v;
              searchResults();
            }
          });
          searchField.el.classList.add('hw-search');
          tools.appendChild(searchField.el);
        }
        if (state.subject) {
          var name = '';
          subjects().forEach(function (x) { if (x.id === state.subject) name = x.name; });
          tools.appendChild(h('div', { class: 'hw-chips' },
            h('button', { type: 'button', class: 'chip on', 'aria-haspopup': 'dialog', onclick: openFilter },
              ui.icon('filter', 16), h('span', null, name || t('Předmět'))),
            h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('Odebrat') + ': ' + (name || t('Předmět')), onclick: function () {
              state.subject = null;
              setActions();
              drawTools();
              drawList();
            } }, ui.icon('x', 18))));
        }
        if (offline && canToggle()) {
          tools.appendChild(h('div', { class: 'hw-offline', role: 'status' }, ui.icon('cloud-off', 20), h('span', null, t('Offline, stav úkolu teď nejde změnit'))));
        }
        tools.hidden = !tools.firstChild;
      }

      function boxesOf(id) {
        var list = (boxes[id] || []).slice();
        if (sheet && sheet.cb && String(sheet.hw.ID) === String(id)) list.push(sheet.cb);
        return list;
      }

      function allBoxes() {
        var list = [];
        Object.keys(boxes).forEach(function (id) { list = list.concat(boxes[id]); });
        if (sheet && sheet.cb) list.push(sheet.cb);
        return list;
      }

      function byId(id) {
        return items.filter(function (x) { return String(x.ID) === String(id); })[0] || null;
      }

      function syncBoxes(id, value) {
        boxesOf(id).forEach(function (cb) { cb.input.checked = value; });
      }

      function setBusy(id, on) {
        boxesOf(id).forEach(function (cb) {
          cb.input.disabled = on || offline;
          cb.el.classList.toggle('busy', on);
        });
      }

      function setOffline(v) {
        v = !!v || navigator.onLine === false;
        if (v === offline) return;
        offline = v;
        allBoxes().forEach(function (cb) {
          cb.input.disabled = offline || cb.el.classList.contains('busy');
        });
        drawTools();
      }

      function dropSheetToggle() {
        if (!sheet || !sheet.done) return;
        sheet.done.remove();
        sheet.done = null;
        sheet.cb = null;
      }

      function toggle(old, value) {
        if (!active()) return;
        var hw = byId(old.ID) || old;
        if (inflight[hw.ID] !== undefined || offline || !canToggle()) {
          syncBoxes(hw.ID, !!hw.Finished);
          return;
        }
        inflight[hw.ID] = value;
        syncBoxes(hw.ID, value);
        setBusy(hw.ID, true);
        if (value) BK.native.haptic('tick').catch(function () {});
        var path = '/api/3/homeworks/' + u.enc(hw.ID) + '/student-done/' + (value ? 'true' : 'false');
        BK.api.put(path, '', { pid: pid }).then(function (r) {
          if (!active()) return;
          if (r && r.data === false) {
            var err = new Error(t(FAIL));
            err.body = r.body;
            throw err;
          }
          var current = byId(hw.ID) || hw;
          current.Finished = value;
          boxesOf(hw.ID).forEach(function (cb) {
            var row = cb.el.closest('.hw-card');
            if (row) row.classList.toggle('finished', value);
          });
          if (loader) loader.reload(true);
        }).catch(function (e) {
          if (!active()) return;
          syncBoxes(hw.ID, !!(byId(hw.ID) || hw).Finished);
          var msg = ui.errorText(e);
          if (e && e.status === 403) {
            markDenied(pid);
            dropSheetToggle();
            drawList();
            msg = serverText(e) || msg;
          }
          if (e && e.offline) setOffline(true);
          ui.toast(msg && msg !== t(FAIL) ? t(FAIL) + ': ' + msg : t(FAIL), { ms: 5000 });
        }).then(function () {
          delete inflight[hw.ID];
          if (active()) setBusy(hw.ID, false);
        });
      }

      function doneBox(hw, label) {
        var pending = inflight[hw.ID];
        var cb = ui.checkbox({
          label: label,
          checked: pending === undefined ? !!hw.Finished : pending,
          cls: 'hw-cb',
          onChange: function (v) { toggle(hw, v); }
        });
        cb.el.setAttribute('title', t('Hotovo'));
        if (!label) cb.input.setAttribute('aria-label', t('Hotovo') + ': ' + subjectOf(hw).name);
        cb.el.addEventListener('click', function (e) { e.stopPropagation(); });
        if (pending !== undefined) cb.el.classList.add('busy');
        cb.input.disabled = pending !== undefined || offline;
        return cb;
      }

      function listBox(hw) {
        var cb = doneBox(hw);
        (boxes[hw.ID] = boxes[hw.ID] || []).push(cb);
        return cb;
      }

      function bar(hw, tab) {
        if (tab !== 'current') return null;
        var p = progress(hw);
        if (p === null) return null;
        return h('div', { class: 'hw-prog', style: { '--p': String(p) } },
          h('span', { class: 'hw-today' }, t('Dnes')),
          h('span', { class: 'hw-track' }, h('span', { class: 'hw-fill' })));
      }

      function dates(hw, tn) {
        var s = startOf(hw);
        var e = endOf(hw);
        if (!s && !e) return null;
        var start = s && u.parseDay(s);
        var end = e && u.parseDay(e);
        return h('div', { class: 'hw-dates' },
          start ? h('span', { class: 'hw-date' }, ui.icon('calendar', 18),
            h('span', null, t('Začátek') + ': ', h('time', { datetime: u.isoDate(start) }, u.fmtDate(start)))) : null,
          end ? h('span', { class: 'hw-date hw-end' + (tn ? ' t-' + tn : '') }, ui.icon('clock', 18),
            h('span', null, t('Konec') + ': ', h('time', { datetime: u.isoDate(end) }, u.fmtDate(end, !start || start.getFullYear() !== end.getFullYear())))) : null);
      }

      function subjectHeading(subj, content) {
        return h('h2', {
          class: 'hw-subj' + (subj.color ? ' tinted' : ''),
          style: subj.color ? { '--hw-color': subj.color } : null
        }, content);
      }

      function card(hw, now) {
        var tab = tabOf(hw, now);
        var n = daysLeft(hw);
        var tn = tone(hw, tab, n);
        var subj = subjectOf(hw);
        var left = leftText(tab, n);
        var atts = Array.isArray(hw.Attachments) ? hw.Attachments : [];
        var title = subjectHeading(subj, h('button', { type: 'button', class: 'hw-open', onclick: function () { openDetail(hw); } }, subj.name));
        var box = canToggle() ? listBox(hw) : null;
        var date = modern && u.parseDay(endOf(hw) || startOf(hw));
        var foot = h('div', { class: 'hw-foot' },
          date ? h('time', { datetime: u.isoDate(date) }, endOf(hw) ? '' : t('Začátek') + ': ', u.fmtDate(date)) : null,
          left ? h('span', { class: 'hw-left' + (tn ? ' t-' + tn : '') }, left) : null,
          !(modern && box) ? h('span', { class: 'hw-flag hw-finished' }, ui.icon('circle-check', 16), h('span', null, t('Hotovo'))) : null,
          hw.Notice ? h('span', { class: 'hw-flag' }, ui.icon('info-circle', 16), h('span', null, t('Poznámka'))) : null);
        var text = h('div', { class: 'hw-text' }, ui.text(hw.Content || ''));
        var meta = foot.firstChild ? foot : null;
        var files = atts.length ? h('div', { class: 'hw-atts' }, atts.map(attachChip)) : null;
        return h('article', {
          class: 'card tappable hw-card' + (tab === 'closed' ? ' closed' : '') + (hw.Finished ? ' finished' : ''),
          dataset: { id: hw.ID },
          onclick: function (e) {
            if (!e.target.closest('a, button, label')) openDetail(hw);
          }
        }, modern
          ? [box && box.el, h('div', { class: 'hw-copy' }, title, text, meta, files)]
          : [h('div', { class: 'hw-head' }, title, box && box.el), meta, text, bar(hw, tab), dates(hw, tn), files]);
      }

      function visible(now) {
        var q = u.fold(u.trim(state.query));
        return items.filter(function (hw) {
          if (tabOf(hw, now) !== state.tab) return false;
          if (state.subject && subjectOf(hw).id !== state.subject) return false;
          if (q && haystack(hw).indexOf(q) < 0) return false;
          return true;
        }).sort(function (a, b) {
          var ea = deadline(a) || 0;
          var eb = deadline(b) || 0;
          var d = state.tab === 'current' ? ea - eb : eb - ea;
          if (d) return d;
          return subjectOf(a).name.localeCompare(subjectOf(b).name, 'cs');
        });
      }

      function drawList() {
        if (!loaded) return;
        boxes = Object.create(null);
        listEl.textContent = '';
        var now = Date.now();
        var rows = visible(now);
        if (!rows.length) {
          listEl.appendChild(h('div', { class: 'state', role: 'status' }, h('p', null, t(state.subject || u.trim(state.query) ? 'Žádný úkol neodpovídá filtru' : 'Žádné položky'))));
          return;
        }
        rows.forEach(function (hw) { listEl.appendChild(card(hw, now)); });
      }

      function kv(k, v) {
        if (!v) return null;
        return h('div', { class: 'kv' }, h('span', { class: 'k' }, t(k)), h('span', { class: 'v' }, v));
      }

      function detailContent(hw) {
        var now = Date.now();
        var tab = tabOf(hw, now);
        var n = daysLeft(hw);
        var tn = tone(hw, tab, n);
        var subj = subjectOf(hw);
        var atts = Array.isArray(hw.Attachments) ? hw.Attachments : [];
        var s = u.parseDay(startOf(hw));
        var e = u.parseDay(endOf(hw));
        var left = leftText(tab, n);
        var tabLabel = TABS.filter(function (x) { return x.id === tab; })[0].label;
        return h('div', { class: 'hw-detail' },
          h('div', { class: 'hw-d-head' },
            subjectHeading(subj, subj.name),
            h('span', { class: 'hw-d-state' + (tn ? ' t-' + tn : '') }, t(tabLabel) + (left ? ' | ' + left : ''))),
          h('div', { class: 'hw-d-text' }, ui.text(hw.Content || '')),
          hw.Notice ? h('div', { class: 'hw-note' }, h('div', { class: 'hw-note-k' }, ui.icon('info-circle', 16), h('span', null, t('Poznámka'))), ui.text(hw.Notice)) : null,
          bar(hw, tab),
          h('div', { class: 'kv-list hw-kv' },
            kv('Začátek', s ? u.fmtDay(s) + ' ' + s.getFullYear() : ''),
            kv('Konec', e ? u.fmtDay(e) + ' ' + e.getFullYear() : ''),
            kv('Hodina', hw.Hour ? t('{n}. hodina', { n: hw.Hour }) : ''),
            kv('Vyučující', hw.Teacher && hw.Teacher.Name),
            kv('Skupina', groupText(hw))),
          atts.length ? h('div', { class: 'hw-d-sec' }, h('h3', null, t('Přílohy')), h('div', { class: 'hw-files' }, atts.map(attachRow))) : null);
      }

      function openDetail(hw) {
        var mine = { hw: hw, content: detailContent(hw), cb: null, done: null };
        if (canToggle()) {
          mine.cb = doneBox(hw, 'Hotovo');
          mine.done = h('div', { class: 'hw-d-done' }, mine.cb.el);
        }
        sheet = mine;
        ui.sheet({
          title: 'Domácí úkol',
          cls: 'hw-sheet',
          content: [mine.content, mine.done],
          onClose: function () { if (sheet === mine) sheet = null; }
        });
      }

      function rebindSheet() {
        if (!sheet) return;
        var fresh = byId(sheet.hw.ID);
        if (!fresh) { dropSheetToggle(); return; }
        var content = detailContent(fresh);
        sheet.content.replaceWith(content);
        sheet.content = content;
        sheet.hw = fresh;
        if (sheet.cb && inflight[fresh.ID] === undefined) sheet.cb.input.checked = !!fresh.Finished;
      }

      function focusItem() {
        if (!focusId) return;
        var id = focusId;
        var hw = byId(id);
        if (!hw) return;
        focusId = null;
        entry.focused = true;
        state.subject = null;
        state.query = '';
        if (searchField) searchField.value('');
        entry.tab = state.tab = tabOf(hw, Date.now());
        tabs.set(state.tab);
        setActions();
        drawTools();
        drawList();
        var c = listEl.querySelector('[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
        if (c) {
          c.scrollIntoView({ block: 'center' });
          c.classList.add('hl');
          setTimeout(function () { c.classList.remove('hl'); }, 1600);
        }
        openDetail(hw);
      }

      function onFresh(st) {
        if (!st || st.loading) return;
        if (st.error) {
          if (st.error.offline) setOffline(true);
          return;
        }
        setOffline(st.offline);
      }

      function onNet() { setOffline(navigator.onLine === false); }

      BK.events.on('freshness', onFresh);
      window.addEventListener('online', onNet);
      window.addEventListener('offline', onNet);

      setActions();
      drawTools();
      el.appendChild(tools);
      el.appendChild(listEl);

      var date = query && query.id && query.date && BK.mod('catchUp') && !BK.mod('privacy') &&
        BK.user.hasRight('Homeworks', 'ShowHomeworks') && u.parseDay(query.date);
      loader = BK.load(BK.Q.homeworks(date && u.isoDate(date) === query.date ? date : undefined), function (data) {
        items = data && Array.isArray(data.Homeworks) ? data.Homeworks.filter(function (x) { return x && x.ID; }) : [];
        if (state.subject && !subjects().some(function (x) { return x.id === state.subject; })) {
          state.subject = null;
          setActions();
        }
        loaded = true;
        drawTools();
        drawList();
        rebindSheet();
        loadCatalog();
        focusItem();
      }, {
        el: listEl,
        skeleton: 'list'
      });

      return function () {
        BK.events.off('freshness', onFresh);
        window.removeEventListener('online', onNet);
        window.removeEventListener('offline', onNet);
        sheet = null;
        dead = true;
      };
    }
  });
})();
