'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const noop = () => {};
function app(now = '2026-09-29T08:45:00', timers = {}) {
  const doc = { readyState: 'loading', addEventListener: noop, getElementById: () => null };
  const context = vm.createContext({ window: { addEventListener: noop }, document: doc, URLSearchParams, requestAnimationFrame: f => f(),
    console, navigator: { onLine: false }, setInterval: noop, clearInterval: noop, clearTimeout: noop, ...timers,
    Date: class extends Date { constructor(...args) { super(...(args.length ? args : [now])); } }
  });
  function load(name) {
    vm.runInContext(readFileSync(join(__dirname, '../assets/js/' + name + '.js'), 'utf8'), context, { filename: name });
  }
  load('core');
  const BK = context.window.BK;
  BK.profile = { id: 'alice', userType: 'Student' };
  BK.profiles = [BK.profile, { id: 'bob' }];
  BK.ui = { toast: noop, skeleton: noop, setActions: noop, avatar: noop, closeAll: noop };
  BK.uiStyle = { current: () => 'modern' };
  BK.themes = { family: () => BK.uiStyle.current() === 'modern' ? 'apple' : 'classic' };
  BK.native.setSetting = async () => true;
  load('i18n-dict');
  load('i18n');
  load('daybook');
  load('main');
  BK.user.set({ EnabledModules: [{ Module: 'Timetable' }, { Module: 'Marks', Rights: ['ShowMarks'] }] });
  return { BK, load, doc, win: context.window };
}

test('changing accounts invalidates replies, pending badge reads and an old editor', async () => {
  const { BK } = app();
  const replies = [];
  BK.native.call = (name, ...args) => new Promise(resolve => {
    const pid = name === 'peek' ? args[3] : JSON.parse(args[3]).pid;
    assert.equal(pid, 'alice');
    replies.push(resolve);
  });
  const user = BK.api.get('/api/3/user');
  const badges = BK.updateBadges(false);
  BK.beginSession();
  BK.profile = BK.profiles[1];
  replies.forEach(resolve => resolve({ ok: true, body: '{"Subjects":[{"Marks":[{"Id":"1","IsNew":true}]}]}' }));
  await assert.rejects(user, /profile_changed/);
  await badges;
  assert.equal(BK.badges.marks, undefined);
  await assert.rejects(BK.api.post('/api/3/komens/concept', {}, { pid: 'alice' }), /profile_changed/);
});

test('marks count only unseen new work, independently for each profile', async () => {
  const { BK } = app();
  BK.native.call = async () => ({ body: JSON.stringify({ Subjects: [{ Marks: [{ Id: 'old' }, { Id: 'a', IsNew: true }] }] }) });
  await BK.setSetting('marks.seen', ['a']);
  await BK.updateBadges(false);
  assert.equal(BK.badges.marks, 0);
  BK.beginSession();
  BK.profile = BK.profiles[1];
  await BK.updateBadges(false);
  assert.equal(BK.badges.marks, 1);
  BK.profile = { id: 'guest', oneTime: true };
  BK.native.setSetting = () => assert.fail('temporary data persisted');
  await BK.setSetting('marks.seen', ['a']);
  assert.deepEqual(BK.setting('marks.seen'), ['a']);
});

test('reauthentication retries the inbox read, never the concurrent send', async () => {
  const { BK } = app();
  const attempts = [];
  let prompts = 0;
  BK.reloginHandler = async () => { prompts++; return true; };
  BK.native.call = async (_, method, path) => {
    attempts.push(path);
    if (attempts.length <= 2) return { ok: false, authRequired: true, status: 401 };
    return { ok: true, status: 204, body: '' };
  };
  const inbox = BK.Q.komensReceived.path;
  const send = '/api/3/komens/message';
  const [read, write] = await Promise.allSettled([BK.api.post(inbox, {}), BK.api.post(send, {})]);
  assert.equal(read.value.status, 204);
  assert.equal(write.reason.status, 401);
  assert.equal(prompts, 1);
  assert.deepEqual(attempts, [inbox, send, inbox]);
});

test('a stale widget cannot open the same lesson under a different account', () => {
  const { BK } = app();
  const opened = [];
  BK.go = route => opened.push(route);
  BK.switchProfile = (pid, route) => opened.push([pid, route]);
  const target = '#/rozvrh?date=2026-09-29&hour=4&atom=1';
  for (const id of ['gone', '', 'bob', 'alice', 'alice']) BK.openRoute(target + '&pid=' + id);
  assert.deepEqual(opened, [['bob', target], target, target]);
});

test('a fresh client opens classic, while saved themes and switches survive loading preferences', async () => {
  const { BK } = app();
  BK.native.settings = async () => ({});
  await BK.loadSettings();
  assert.equal(BK.setting('theme'), 'bakalari-dark');
  assert.equal(BK.mod('privacy'), false);
  BK.native.settings = async () => ({ theme: 'baka-light', 'mod.privacy': true, 'mod.compact': 'false' });
  await BK.loadSettings();
  assert.equal(BK.setting('theme'), 'baka-light');
  assert.equal(BK.mod('privacy'), true);
  assert.equal(BK.mod('compact'), false);
});

test('search and edit dashboard mods without changing account permissions or the full menu', () => {
  const { BK, load } = app();
  const switches = new Map(), checks = new Map(), writes = [], buttons = [];
  let search, reset;
  const rows = new Map();
  BK.native.setSetting = async (key, value) => { writes.push([key, JSON.parse(value)]); return { ok: true }; };
  function node(tag, attrs, ...items) {
    const el = { ...attrs, tag, children: items.flat(), hidden: false,
      append: noop, appendChild: noop, replaceChildren(...rows) { this.children = rows; },
      querySelectorAll(tag) { return this.children.filter(n => n.tag === tag); }
    };
    if (el.class === 'mod-item') rows.set(items.find(item => item.tag === 'label'), el);
    return el;
  }
  function control(o, map) {
    const c = { el: node('label'), input: { focus: noop }, checked: () => !!o.checked,
      set(value) { o.checked = value; o.onChange(value); } };
    map.set(BK.t(o.label), c);
    return c;
  }
  BK.util.h = node;
  Object.assign(BK.ui, {
    field: o => search = { value: () => search.text, set(text) { search.text = text; o.onInput(text); } },
    section: noop, list: items => node('section', null, items), icon: noop, row: o => node('a', o),
    button: o => reset = o.onClick,
    toggle: o => control(o, switches), checkbox: o => control(o, checks),
    iconButton(icon, label, click) {
      const button = node('button', { icon, label, click, focus: noop });
      buttons.push(button);
      return button;
    }
  });
  load('views/mods');
  const render = path => BK.router.match(path).route.def.render(node('main'));
  render('#/mods');
  search.set('room TIMETABLE');
  const visible = () => [...switches.keys()].filter(name => rows.get(switches.get(name).el)?.hidden === false);
  assert.deepEqual(visible(), ['Room first']);
  switches.get('Room first').set(true);
  search.set('');
  checks.get('Enabled only').set(true);
  assert.deepEqual(visible(), ['Room first']);
  switches.get('Room first').set(false);
  assert.deepEqual(visible(), []);
  checks.get('Enabled only').set(false);
  const dashboard = switches.get('Custom dashboard');
  const edit = rows.get(dashboard.el).children.find(item => item.href);
  assert.equal(edit['aria-label'], 'Configure Custom dashboard');
  dashboard.set(true);
  const close = render(edit.href);
  const ids = () => Array.from(BK.dashboardModules(), m => m.id);
  assert.deepEqual(ids(), ['timetable', 'marks']);
  assert.equal(buttons[0].disabled, true);
  buttons[1].click();
  assert.deepEqual(ids(), ['marks', 'timetable']);
  checks.get('Timetable').set(false);
  assert.deepEqual(ids(), ['marks']);
  assert.deepEqual(Array.from(BK.visibleModules(), m => m.id), ['timetable', 'marks']);
  assert.equal(writes.at(-1)[0], 'mod.layout.alice');
  BK.profile = BK.profiles[1];
  assert.deepEqual(ids(), ['timetable', 'marks']);
  BK.profile = BK.profiles[0];
  dashboard.set(false);
  assert.deepEqual(ids(), ['timetable', 'marks']);
  dashboard.set(true);
  assert.deepEqual(ids(), ['marks']);
  BK.user.set({ EnabledModules: [{ Module: 'Timetable' }] });
  assert.deepEqual(ids(), [], 'saved order cannot restore a revoked module');
  reset();
  assert.deepEqual(ids(), ['timetable']);
  close();
  BK.profile = { id: 'guest', oneTime: true };
  const persisted = writes.length;
  dashboard.set(true);
  assert.equal(BK.mod('dashboard'), true);
  assert.equal(writes.length, persisted);
});

test('tracking excludes cache, writes and login retries and resets its baseline across pauses', async () => {
  const { BK, load } = app();
  load('views/mods');
  const seen = [];
  BK.events.on('response', e => seen.push([e.pid, e.data.id]));
  let reply;
  BK.native.call = async () => reply;
  for (const opts of [{}, { fromCache: true }, { offline: true }]) {
    reply = { ok: true, status: 200, body: '{"id":"grade"}', ...opts };
    await BK.api.fetch(BK.Q.marks);
  }
  reply = { ok: true, status: 200, body: '{"id":"message"}' };
  await BK.api.post('/api/3/komens/message', {});
  await BK.api.fetch(BK.Q.komensReceived);
  assert.deepEqual(seen, [['alice', 'grade'], ['alice', 'message']]);
  await BK.setSetting('mod.gradeLogger', true);
  const old = BK.mods.epoch('gradeLogger');
  await BK.setSetting('mod.safeMode', true);
  assert.equal(BK.mod('gradeLogger'), false);
  await BK.setSetting('mod.safeMode', false);
  assert.equal(BK.mod('gradeLogger'), true);
  assert.notEqual(BK.mods.epoch('gradeLogger'), old);
});

test('navigation skips inaccessible shortcuts and guest data never reaches another account or disk', async () => {
  const { BK, load } = app();
  load('views/mods');
  load('views/shortcuts');
  await BK.mods.put('navigation', ['marks', 'timetable', 'marks']);
  assert.deepEqual(Array.from(BK.navigationSlots()), ['marks', 'timetable', '']);
  BK.user.set({ EnabledModules: [{ Module: 'Timetable' }] });
  assert.deepEqual(Array.from(BK.navigationSlots()), ['', 'timetable', '']);
  await BK.mods.put('lessonNotes', 'private');
  BK.profile = BK.profiles[1];
  assert.equal(BK.mods.get('lessonNotes', null), null);
  BK.profile = { id: 'guest', oneTime: true };
  BK.native.setSetting = () => assert.fail('guest data persisted');
  await BK.mods.put('lessonNotes', 'guest');
  assert.equal(BK.mods.get('lessonNotes'), 'guest');
  await BK.mods.put('lessonNotes', null);
  assert.equal(BK.mods.get('lessonNotes', 'none'), 'none');
  BK.profile = BK.profiles[0];
  assert.equal(BK.mods.get('lessonNotes'), 'private');
});

test('QuickSwitcher links to offline results without reading hidden or unauthorized records', async () => {
  const { BK, load, doc } = app();
  doc.body = { classList: { contains: () => false } };
  let input, box;
  BK.util.h = () => ({ replaceChildren(...rows) { this.rows = rows; } });
  BK.ui.row = o => o;
  BK.ui.field = o => input = { focus: noop, value: () => input.text, set(text) { input.text = text; o.onInput(); } };
  BK.ui.sheet = o => { box = o.content[1]; return { close: o.onClose }; };
  load('views/mods');
  load('views/shortcuts');
  await BK.setSetting('mod.quickSwitcher', true);
  const reads = [];
  BK.api.peek = async (_, path) => {
    reads.push(path);
    if (path === BK.Q.marks.path) return { data: { Subjects: [
      { Subject: { Name: 'Čeština' }, Marks: [{ Id: 'h/a', Caption: 'Příběh' }] }
    ] } };
    return null;
  };
  BK.quickSwitcher();
  input.set('pribeh');
  await Promise.resolve();
  assert.equal(box.rows[0].href, '#/znamky?mark=h%2Fa');
  assert.equal(reads.some(path => path.includes('komens')), false);
  const n = reads.length;
  await BK.setSetting('mod.privacy', true);
  BK.quickSwitcher();
  input.set('pribeh');
  assert.equal(box.rows.some(row => row.href), false);
  assert.equal(reads.length, n);
  for (const query of ['gestures', 'CustomGestures']) {
    input.set(query);
    assert.equal(box.rows[0].href, '#/mods/customGestures');
  }
});

test('swipes and long presses follow current rights, gesture bindings and safe mode', async () => {
  let hold;
  const { BK, load, doc } = app(undefined, { setTimeout: f => { hold = f; }, clearTimeout: () => { hold = null; } });
  const listeners = {}, paths = [];
  doc.body = { classList: { contains: () => false } };
  doc.getElementById = id => id === 'appbar' ? {
    addEventListener: (type, f) => listeners[type] = f, setPointerCapture: noop
  } : null;
  BK.ui.drawer = { open: noop };
  BK.go = route => paths.push(route);
  load('views/mods');
  load('views/shortcuts');
  await BK.setSetting('mod.customGestures', true);
  await BK.mods.put('gestures', { left: 'marks', right: 'home', hold: 'timetable' });
  const start = () => listeners.pointerdown({ target: { closest: s => s === '.bar-row' }, button: 0,
    isPrimary: true, pointerId: 3, clientX: 120, clientY: 10 });
  const end = x => listeners.pointerup({ pointerId: 3, clientX: x, clientY: 11 });
  start(); end(35);
  start(); hold(); end(50);
  start(); listeners.pointercancel(); end(195);
  BK.user.set({ EnabledModules: [{ Module: 'Timetable' }] });
  start(); end(35);
  start(); end(195);
  start(); await BK.setSetting('mod.safeMode', true); end(195);
  assert.deepEqual(paths, ['#/znamky', '#/rozvrh', BK.home]);
});

test('clean share draws changed subjects and actual starts, without names, rooms, notes or cancelled lessons', async () => {
  const { BK, load } = app();
  const drawn = [];
  const pen = { fillText: v => drawn.push(v), fillRect: noop, measureText: () => ({ width: 50 }) };
  BK.util.h = (tag, attrs) => ({ ...attrs, getContext: () => pen, append: noop, replaceChildren: noop });
  Object.assign(BK.ui, { select: () => ({ el: {} }), list: noop, button: noop });
  load('views/mods');
  load('views/share-timetable');
  await BK.setSetting('mod.cleanShare', true);
  BK.load = (_, render) => render({
    School: 'Private', Class: { Name: 'Private' }, Subjects: [{ Id: 'F', Name: 'Physics', Abbrev: 'Fyz' }],
    Hours: [{ Id: 2, BeginTime: '8:45' }], Rooms: [{ Id: 1, Abbrev: 'Private' }], Teachers: [{ Id: 2, Name: 'Private' }],
    Days: [{ Date: '2026-09-29', DayType: 'WorkDay', Atoms: [
      { HourId: 2, SubjectId: 'F', TeacherId: 2, RoomId: 1, Theme: 'Private', Change: { ChangeType: 'Substitution',
        Description: 'Private', ChangeSubject: { Abbrev: 'ČJ' } } },
      { SubjectId: 'F', Start: 490 }, { SubjectId: 'F', Start: 615, Change: { ChangeType: 'Canceled' } },
      { SubjectId: 'F', Start: 650, LessonRelease: 'Released' }
    ] }]
  });
  BK.mods.list().find(m => m.id === 'cleanShare').render({ append: noop });
  assert.deepEqual(drawn.slice(-4), ['Fyz', '8:10', 'ČJ', '8:45']);
  assert.doesNotMatch(drawn.join(' '), /Private|10:15|10:50/);
});

test('a second tap replaces the open action, while keyboard and stale taps never trigger a shortcut', async () => {
  let timer;
  const { BK, doc, load } = app(undefined, { setTimeout: fn => { timer = fn; return 1; }, clearTimeout: () => { timer = null; } });
  doc.body = { classList: { contains: () => false } };
  load('views/mods');
  load('views/shortcuts');
  await BK.setSetting('mod.doubleTap', true);
  await BK.mods.put('doubleTap', { lesson: 'upcoming' });
  const calls = [], single = () => calls.push('open');
  const tap = BK.doubleTap('lesson', single, { upcoming: () => calls.push('next') });
  const pointer = { detail: 1, currentTarget: { isConnected: true }, preventDefault: noop };
  tap(pointer);
  assert.deepEqual(calls, []);
  tap(pointer);
  assert.equal(timer, null);
  tap({ ...pointer, detail: 0 });
  assert.deepEqual(calls, ['next', 'open']);
  tap(pointer);
  timer();
  tap(pointer);
  BK.events.emit('pause');
  assert.equal(timer, null);
  tap(pointer);
  BK.beginSession();
  timer();
  await BK.setSetting('mod.safeMode', true);
  BK.doubleTap('lesson', single, { upcoming: () => calls.push('next') })(pointer);
  assert.deepEqual(calls, ['next', 'open', 'open', 'open']);
});

test('cancelling Android authentication keeps AppLock on and safe mode off', async () => {
  const { BK, load, win } = app();
  win.Android = {};
  const actions = [], controls = {};
  BK.settings['mod.appLock'] = true;
  BK.native.appLock = async action => { actions.push(action); return { ok: false, cancelled: true }; };
  BK.native.setSetting = () => assert.fail('unauthenticated settings write');
  BK.util.h = () => ({ append: noop, appendChild: noop });
  Object.assign(BK.ui, {
    list: noop, section: noop, icon: noop, field: () => ({ value: () => '' }), checkbox: () => ({ checked: () => false }),
    toggle(o) {
      const input = { checked: o.checked };
      controls[BK.t(o.label)] = o.onChange;
      return { input, el: {}, checked: () => input.checked };
    }
  });
  load('views/mods');
  BK.router.match('#/mods').route.def.render(BK.util.h());
  controls.AppLock(false);
  controls['Mod safe mode'](true);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(actions, ['disable', 'pause']);
  assert.equal(BK.mod('appLock'), true);
  assert.equal(BK.setting('mod.safeMode', false), false);
});

function renderDay(now, { classic = false, mods = [], hour = { Start: 535, Duration: 45 }, atoms } = {}) {
  const { BK, load } = app(now);
  BK.uiStyle.current = () => classic ? 'classic' : 'modern';
  for (const id of mods) BK.settings['mod.' + id] = true;
  BK.profile.name = 'Private student';
  const node = (tag, attrs, ...children) => ({ ...attrs, tag, children, hidden: false,
    append(...items) { children.push(...items); }, appendChild(item) { children.push(item); }, contains: () => false,
    set textContent(value) { children.length = 0; if (value) children.push(value); } });
  const find = (el, cls) => el && (el.class === cls ? el : el.children?.flat().map(x => find(x, cls)).find(Boolean));
  BK.util.h = node;
  BK.ui.iconButton = noop;
  BK.ui.icon = noop;
  BK.ui.tileGrid = () => node('div');
  BK.ui.tag = label => node('span', { class: 'tag' }, BK.t(label));
  BK.api.peek = async () => null;
  load('views/mods');
  BK.load = (spec, render) => render({ Hours: [{ Id: 4, ...hour }],
    Rooms: [{ Id: 'R', Abbrev: '107' }], Subjects: [{ Id: 'M', Name: 'Matematika' }],
    Days: [ { Date: '2026-09-29', Atoms: atoms || [
      { HourId: 4, Change: { ChangeType: 'Canceled' } }, { HourId: 4, SubjectId: 'M', RoomId: 'R' }] },
    { Date: '2026-09-30', DayDescription: 'Volno', DayType: 'Holiday' },
    { Date: '2026-10-01', Atoms: [{ HourId: 4, SubjectId: 'M' }] } ] });
  let render;
  BK.route = (_, def) => { render = def.render; };
  load('views/home');
  const root = node('main');
  render(root);
  return cls => find(root, cls);
}

test('the next lesson skips cancellations and preserves the original overlapping atom index', () => {
  const find = renderDay('2026-09-29T08:45:00');
  assert.equal(find('db-next').href, '#/rozvrh?date=2026-09-29&hour=4&atom=1');
  assert.equal(find('db-subject').children[1].children[0], '107');
  assert.equal(find('db-when').children[1].children[0], 'In 10 min');
  const button = find('db-days').children[2];
  button.onclick({ currentTarget: { dataset: { date: button['data-date'] } } });
  assert.equal(find('db-next'), undefined);
  assert.equal(find('db-empty').children[0], 'Volno');
});

test('home shows lesson progress in either layout and hides the link in safe mode', () => {
  const now = '2026-09-29T09:10:00';
  for (const classic of [false, true]) {
    const link = renderDay(now, { classic, mods: ['schoolProgress'] })('hd-school');
    assert.equal(link.href, '#/mods/schoolProgress');
    assert.equal(link.children[1], '33% · 15 of 45 min elapsed');
    assert.equal(renderDay(now, { classic, mods: ['schoolProgress', 'safeMode'] })('hd-school'), undefined);
  }
});

test('a school week without weekend atoms still allows browsing Saturday and returning to the live lesson', () => {
  const find = renderDay('2026-09-29T09:10:00');
  const pick = i => {
    const button = find('db-days').children[i];
    button.onclick({ currentTarget: { dataset: { date: button['data-date'] } } });
  };
  pick(5);
  assert.equal(find('db-day-name').datetime, '2026-10-03');
  assert.equal(find('db-empty').children[0], 'No lessons');
  pick(1);
  assert.equal(find('db-next')['data-live'], 'true');
  assert.equal(find('db-progress').max, 45);
  assert.equal(find('db-progress').value, 15);
});

test('a named cancellation spans consecutive periods without canceling the event itself', () => {
  const change = { ChangeType: 'Canceled', TypeName: 'Exkurze', Description: 'Exkurze: Planetárium Praha' };
  const atoms = [5, 6, 7].map((HourId, i) => ({ HourId, Start: 600 + 55 * i, Duration: 45, Change: change }));
  const find = renderDay('2026-09-29T11:10:00', { atoms });
  const row = find('db-row');
  assert.equal(row.children[0]['aria-label'], '10:00 – 12:35');
  assert.equal(row.children[1].children[0].children[0], 'Exkurze');
  assert.equal(row.children[1].children[1].children[0], 'No regular class · Planetárium Praha');
  assert.equal(find('db-next'), undefined);
  const masked = renderDay('2026-09-29T11:10:00', { atoms, mods: ['privacy'] });
  assert.equal(masked('db-row').children[1].children[1].children[0], 'No regular class');
  const classic = renderDay('2026-09-29T11:10:00', { atoms, classic: true });
  assert.equal(classic('hd-num').children[0], '5–7');
  assert.equal(classic('hd-meta ch').children[0], 'Planetárium Praha');
});

test('a room change names the new room only once and keeps real cancellations struck out', () => {
  const atoms = [
    { HourId: 4, SubjectId: 'M', RoomId: 'R', Change: { ChangeType: 'RoomChanged', Description: 'Změna místnosti: 107' } },
    { HourId: 5, SubjectId: 'M', Start: 600, Change: { ChangeType: 'Canceled' } }
  ];
  const find = renderDay('2026-09-29T09:10:00', { atoms });
  assert.equal(find('db-subject').children[1].children[0], '107');
  assert.equal(find('db-change').children[0], 'Room changed');
  assert.equal(find('db-row off').children[1].children[0].children[0], 'Matematika');
});

test('an ongoing lesson ends on the minute and the next day skips a holiday', () => {
  const now = renderDay('2026-09-29T09:39:00');
  assert.equal(now('db-when').children[1].children[0], '1 min left');
  const later = renderDay('2026-09-29T09:40:00');
  assert.match(later('db-next').href, /2026-10-01/);
});

test('stock cards respect a shortened period and mask the account without changing the timetable', () => {
  const hour = { BeginTime: '08:55', EndTime: '09:25' };
  const stock = renderDay('2026-09-29T09:24:00', { classic: true, hour });
  assert.equal(stock('home-name').children[0], 'Private student');
  assert.equal(stock('hd-subj').children[0], 'Matematika');
  const mods = ['countdown', 'roomFirst', 'privacy'];
  const changed = renderDay('2026-09-29T09:24:00', { classic: true, hour, mods });
  assert.equal(changed('home-name').children[0], 'Account 1');
  assert.equal(changed('hd-subj').children[0], '107 · Matematika');
  assert.equal(changed('tag').children[0], '1 min left');
  assert.equal(renderDay('2026-09-29T09:25:00', { classic: true, hour, mods })('tag'), undefined);
  const daybook = renderDay('2026-09-29T09:24:00', { hour, mods });
  assert.equal(daybook('db-subject').children[0].children[0], '107');
});
