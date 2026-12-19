'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const noop = () => {};
const date = '2026-09-29';
const lesson = { HourId: 2, RoomId: 'R', SubjectId: 'M' };
const data = {
  Hours: [{ Id: 1, Caption: '1', BeginTime: '8:00', EndTime: '8:45' },
    { Id: 2, Caption: '2', BeginTime: '8:55', EndTime: '9:40' },
    { Id: 3, Caption: '3', BeginTime: '9:50', EndTime: '10:35' }],
  Subjects: [{ Id: 'M', Name: 'Matematika', Abbrev: 'M' }, { Id: 'B', Name: 'Biologie', Abbrev: 'Bi' }],
  Rooms: [{ Id: 'R', Name: '107' }],
  Days: [{ Date: date, Atoms: [
    { HourId: 1, Change: { ChangeType: 'Canceled' } },
    { HourId: 1, LessonRelease: 'Released', Change: { ChangeType: 'RoomChanged' } },
    { HourId: 2, Change: { ChangeType: 'Removed' } }, lesson,
    { HourId: 3, Change: { ChangeType: 'Absence' } }
  ] }, { Date: '2026-09-30', Atoms: [lesson] }]
};

async function timetable({ query = {}, mods = ['countdown'], modern = false, schedule = data, doubleTap, values = {} } = {}) {
  let now = new Date(date + 'T08:30:25').getTime();
  let render, timer, sheet, interval;
  const pages = {}, routes = {};
  const doc = { documentElement: { dataset: { ui: modern ? 'modern' : 'classic' } }, addEventListener: noop };
  function node(tag, attrs, ...items) {
    const children = items.flat().filter(x => x != null);
    return { dataset: {}, ...attrs, tag, children, classList: { add: noop, toggle: noop }, style: { setProperty: noop }, addEventListener: noop,
      setAttribute(k, v) { this[k] = v; },
      append(...xs) { children.push(...xs.filter(x => x != null)); },
      appendChild(x) {
        if (x.tag) x.previousElementSibling = children.findLast(child => child.tag);
        children.push(x);
      },
      replaceChildren(...xs) { children.length = 0; this.append(...xs); },
      set textContent(s) { children.length = 0; if (s) children.push(s); },
      get textContent() { return children.map(x => x.textContent ?? x).join(''); },
      contains(x) { return this === x || children.some(c => c.contains?.(x)); },
      focus() { doc.activeElement = this; },
      querySelector(selector) { return this.querySelectorAll(selector)[0]; },
      querySelectorAll(selector) {
        return children.flatMap(c => {
          if (!c.tag) return [];
          const match = selector.startsWith('.') ? c.class?.split(' ').includes(selector.slice(1)) : selector.split(', ').includes(c.tag);
          return [...(match ? [c] : []), ...c.querySelectorAll(selector)];
        });
      }
    };
  }
  const context = vm.createContext({ window: { addEventListener: noop, removeEventListener: noop }, document: doc,
    console, navigator: { onLine: false }, requestAnimationFrame: noop, cancelAnimationFrame: noop,
    setTimeout(fn, delay) { return timer = { fn, delay }; }, clearTimeout(id) { if (timer === id) timer = null; },
    setInterval(fn) { return interval = fn; }, clearInterval(id) { if (interval === id) interval = null; },
    Date: class extends Date { constructor(...args) { super(...(args.length ? args : [now])); } static now() { return now; } }
  });
  function load(name) {
    vm.runInContext(readFileSync(join(__dirname, '../assets/js/' + name + '.js'), 'utf8'), context, { filename: name });
  }
  load('core');
  const BK = context.window.BK;
  BK.mod = id => mods.includes(id) && !mods.includes('safeMode');
  BK.doubleTap = doubleTap;
  if (doubleTap) BK.user.data = { EnabledModules: [{ Module: 'Timetable' }] };
  BK.mods = { add(id, group, title, description, draw) { pages[id] = draw; },
    get: (id, fallback) => values[id] ?? fallback,
    async put(id, value) { values[id] = value; return true; }, epoch: () => '1' };
  BK.util.h = node;
  BK.ui = { tabs: () => ({}), setTabs: noop, setActions: noop, swipe: noop, icon: noop,
    button: o => node('button', { onclick: o.onClick }, BK.t(o.label)), iconButton: (icon, label, onclick) => node('button', { icon, onclick }), tag: noop,
    toast: noop, dialog: async () => true,
    list: items => node('ul', {}, items), card: items => node('article', {}, items),
    section: label => node('h3', {}, BK.t(label)), skeleton: () => node('div'),
    row: o => node(o.href ? 'a' : 'li', { href: o.href, onclick: o.onClick }, o.title, o.meta),
    empty: (_, text) => node('p', {}, text),
    select: o => ({ el: node('select', { ...o, onchange: o.onChange }) }),
    dateField: o => ({ el: node('input', { ...o, onchange: o.onChange }) }),
    field(o) {
      const input = node('textarea', { value: o.value, oninput: o.onInput });
      return { input, el: input, value(v = input.value) { return input.value = v; }, setError(v) { input.error = v; } };
    },
    sheet({ title, content, actions }) {
      return sheet = { title, body: node('div', {}, content), foot: node('div', {}, actions),
        el: { querySelector: () => node('h2') }, close() { this.closed = true; } };
    },
    errorState(e) { throw e; } };
  BK.api.peek = async () => null;
  BK.api.fetch = async () => ({ data: schedule });
  BK.route = (path, def) => { routes[path] = def.render; if (path === '#/rozvrh') render = def.render; };
  load('i18n-dict');
  load('i18n');
  load('daybook');
  load('views/home');
  load('views/substitutions');
  load('views/timetable');
  load('views/subjects');
  const root = node('main');
  const close = render(root, {}, query);
  await new Promise(setImmediate);
  return { BK, root, close, doc, values, mods, routes, get timer() { return timer; }, get sheet() { return sheet; },
    async detail(id, query = {}) {
      const route = { state: {}, query };
      BK.router.current = () => route;
      const el = node('div');
      const cleanup = pages[id](el);
      await new Promise(setImmediate);
      return { el, cleanup };
    },
    minute(time) { now = new Date(date + 'T' + time).getTime(); interval(); },
    get countdown() { return root.querySelector('.tt-countdown')?.textContent; },
    tick(time) { now = new Date(date + 'T' + time).getTime(); timer.fn(); } };
}

test('today skips canceled, released and absent periods, updates on the minute and stops on exit', async () => {
  const app = await timetable({ query: { view: 'day' }, mods: ['countdown', 'roomFirst', 'compact'] });
  assert.equal(app.countdown, '107 · Matematika · In 25 min');
  assert.equal(app.timer.delay, 35000);
  const row = app.root.querySelector('.d-normal');
  assert.equal(row.querySelector('.tt-dmain').textContent, '107Matematika');
  row.focus();
  app.tick('08:31:00');
  assert.equal(app.countdown, '107 · Matematika · In 24 min');
  assert.equal(app.doc.activeElement, row);
  app.tick('08:55:00');
  assert.equal(app.countdown, '107 · Matematika · 45 min left');
  assert.equal(app.doc.activeElement, app.root.querySelector('.d-ongoing'));
  app.tick('09:40:00');
  assert.equal(app.countdown, '');
  app.close();
  assert.equal(app.timer, null);
});

test('an overlapping week keeps both cards and opens the linked atom with the room first', async () => {
  const app = await timetable({ modern: true, query: { date, hour: '2', atom: '3' }, mods: ['countdown', 'compact', 'roomFirst'] });
  assert.equal(app.sheet.title, 'Matematika');
  assert.match(app.sheet.body.textContent, /107/);
  assert.equal(app.root.querySelector('.tt-corner').querySelector('.tt-nowbubble').textContent, '8:30');
  const removed = app.root.querySelector('.v-removed');
  const active = app.root.querySelector('.v-normal');
  assert.match(active['aria-label'], /^Room: 107, Matematika/);
  assert.equal(active.querySelector('.tt-top').children[0].textContent, '107');
  removed.onclick();
  assert.notEqual(app.sheet.title, 'Matematika');
  active.onclick();
  assert.equal(app.sheet.title, 'Matematika');
  app.close();
});

test('a timetable with only start and end times keeps the clock current through breaks', async () => {
  const app = await timetable({ mods: ['countdown', 'compact', 'roomFirst'] });
  const stamp = () => app.root.querySelector('.tt-headtrack').querySelector('.tt-nowbubble')?.textContent;
  assert.equal(stamp(), '8:30');
  app.tick('08:46:00');
  assert.equal(stamp(), '8:46');
  app.tick('08:47:00');
  assert.equal(stamp(), '8:47');
  app.tick('10:35:00');
  assert.equal(stamp(), undefined);
  app.close();
});

test('a later start does not preempt an ongoing lesson, even if listed first', async () => {
  const app = await timetable({ schedule: { ...data, Days: [{ Date: date, Atoms: [
    { ...lesson, Start: 515, Duration: 30 }, { HourId: 1, SubjectId: 'B' }
  ] }] } });
  assert.equal(app.countdown, 'Biologie · 15 min left');
  app.tick('08:45:00');
  assert.equal(app.countdown, 'Matematika · 20 min left');
  app.close();
});

test('merged changes count each actual period, including the break between them', async () => {
  const change = { ChangeType: 'Substitution', Hours: '1-2' };
  const app = await timetable({ schedule: { ...data, Days: [{ Date: date, Atoms: [
    { ...lesson, Change: change }, { HourId: 1, SubjectId: 'B', Change: change }
  ] }] } });
  assert.equal(app.countdown, 'Biologie · 15 min left');
  app.tick('08:45:00');
  assert.equal(app.countdown, 'Matematika · In 10 min');
  app.tick('09:39:59');
  assert.equal(app.countdown, 'Matematika · 1 min left');
  app.close();
});

test('no countdown on another day or permanent timetable; privacy covers students in rows and sheets', async () => {
  const schedule = { ...data, Students: [{ Id: 's', Name: 'Private Student' }], Days: [data.Days[0],
    { Date: '2026-09-30', DayOfWeek: 3, AssistanceAtoms: [{ ...lesson, StudentId: 's' }] }] };
  const app = await timetable({ schedule, query: { view: 'day', date: '2026-09-30' }, mods: ['countdown', 'privacy'] });
  assert.equal(app.countdown, '');
  const row = app.root.querySelector('.d-assist');
  assert.doesNotMatch(row.textContent, /Student/);
  row.onclick();
  assert.doesNotMatch(app.sheet.body.textContent, /Student/);
  app.close();
  const perm = await timetable({ schedule, query: { tab: 'perm' } });
  assert.equal(perm.countdown, undefined);
  perm.close();
});

function modules(app) {
  app.BK.user.data = { Class: { Id: 'A', Abbrev: '1.A' },
    EnabledModules: ['Timetable', 'Substitutions', 'Homeworks'].map(Module => ({ Module })) };
}

test('lesson shortcuts open the replacement subject, keep single tap and skip unavailable actions', async () => {
  const schedule = { ...data, Days: [{ Date: date, Atoms: [
    { ...lesson, Change: { ChangeType: 'Substitution', ChangeSubject: data.Subjects[1] } }, { HourId: 3 }
  ] }] };
  const doubleTap = (kind, single, actions) => action => {
    assert.equal(kind, 'lesson');
    return (actions[action] || single)();
  };
  for (const view of ['day', 'week']) {
    const app = await timetable({ schedule, query: { view }, mods: ['nextBySubject'], doubleTap });
    let route;
    app.BK.go = url => { route = url; };
    const row = app.root.querySelector(view === 'day' ? '.d-substitution' : '.v-substitution');
    row.onclick('upcoming');
    assert.equal(route, '#/mods/nextBySubject?subject=B');
    row.onclick('customize');
    assert.equal(app.sheet.title, 'Biologie');
    assert.ok(app.sheet.body.querySelector('.tt-swatches'));
    row.onclick();
    assert.ok(app.sheet.body.querySelector('.tt-detail-page'));
    route = null;
    app.root.querySelector(view === 'day' ? '.d-normal' : '.v-normal').onclick('upcoming');
    assert.equal(route, null);
    app.close();
  }
  const app = await timetable({ doubleTap });
  app.root.querySelector('.v-normal').onclick('upcoming');
  assert.equal(app.sheet.title, 'Matematika');
  app.close();
});

test('personal timetable tools open without classroom or lesson parameters', async () => {
  const mods = ['cleanShare', 'catchUp', 'calendarExport'];
  const app = await timetable({ mods });
  app.root.querySelector('.tt-bar').children.find(b => b.icon === 'dots-vertical').onclick();
  assert.deepEqual(app.sheet.body.querySelectorAll('a').map(a => a.href), mods.map(id => '#/mods/' + id));
  app.close();
});

const picture = 'data:image/jpeg;base64,/9j/2Q==';
const scheduleWithTeachers = { ...data, Teachers: [{ Id: 'T', Name: 'School Name', Abbrev: 'SN' },
  { Id: 'Other', Name: 'Unrelated' }], Days: [{ Date: date, Atoms: [{ ...lesson, TeacherId: 'T' }] }] };

test('teacher customizations follow stable IDs in both timetables and sheets without changing school data', async () => {
  const values = { teacherAliases: { T: { name: 'Local Name', color: '#113355', picture } } };
  for (const view of ['day', 'week']) {
    const app = await timetable({ query: { view }, schedule: scheduleWithTeachers, mods: ['teacherAliases'], values });
    const row = app.root.querySelector(view === 'day' ? '.d-normal' : '.v-normal');
    assert.match(row.textContent, /Local Name/);
    assert.equal(row.querySelector('img').src, picture);
    row.onclick();
    assert.match(app.sheet.body.textContent, /Local Name/);
    assert.equal(app.sheet.body.querySelector('img').src, picture);
    app.mods.push('privacy');
    row.onclick();
    assert.doesNotMatch(app.sheet.body.textContent, /Local Name|School Name/);
    assert.equal(app.sheet.body.querySelector('img'), undefined);
    app.close();
  }
  assert.equal(scheduleWithTeachers.Teachers[0].Name, 'School Name');
});

test('teacher picker limits sources, removes single properties and discards late or unsafe photos', async () => {
  const app = await timetable({ schedule: scheduleWithTeachers, mods: ['teacherAliases'] });
  const { BK, values } = app;
  BK.user.data = { EnabledModules: [{ Module: 'Subjects', Rights: [] }, { Module: 'Timetable' }] };
  const paths = [];
  BK.api.fetch = async spec => { paths.push(spec.path); return { data: scheduleWithTeachers }; };
  const { el } = await app.detail('teacherAliases');
  assert.ok(paths.every(path => path.startsWith('/api/3/timetable/actual?date=')));
  assert.equal(el.textContent, 'School Name');
  const open = () => el.querySelector('li').onclick();
  const save = () => app.sheet.foot.querySelector('button').onclick();
  const choose = () => app.sheet.body.querySelectorAll('button')[1].onclick();
  open();
  app.sheet.body.querySelector('textarea').value = ' Local Name ';
  const picker = app.sheet.body.querySelector('input');
  picker.value = '#113355';
  picker.oninput();
  BK.native.pickImage = async () => ({ ok: true, dataUrl: picture });
  await choose();
  save();
  assert.deepEqual({ ...BK.teacherAlias(' T ') }, { name: 'Local Name', color: '#113355', picture });
  assert.doesNotMatch(JSON.stringify(values), /School Name|Unrelated/);
  assert.equal(BK.teacherAlias('Other'), null);
  for (const mod of ['privacy', 'safeMode']) {
    app.mods.push(mod);
    assert.equal(BK.teacherAlias('T'), null);
    app.mods.pop();
  }
  open();
  app.sheet.body.querySelectorAll('button')[2].onclick();
  save();
  assert.deepEqual({ ...BK.teacherAlias('T') }, { name: 'Local Name', color: '#113355', picture: '' });
  open();
  for (const dataUrl of ['https://school.invalid/pic', 'data:image/svg+xml;base64,AAAA', picture.repeat(9000)]) {
    BK.native.pickImage = async () => ({ ok: true, dataUrl });
    await choose();
    assert.equal(app.sheet.body.querySelector('img'), undefined);
  }
  app.sheet.body.querySelectorAll('button')[3].onclick();
  save();
  assert.equal(BK.teacherAlias('T'), null);
  open();
  BK.native.pickImage = async () => ({ ok: true, dataUrl: picture });
  const pending = choose();
  BK.session++;
  await pending;
  assert.equal(app.sheet.body.querySelector('img'), undefined);
  app.sheet.body.querySelector('textarea').value = 'stale';
  save();
  assert.equal(values.teacherAliases, null);
  app.close();
});

test('subject cards show local aliases but the message composer keeps the official recipient', async () => {
  const values = { teacherAliases: { T: { name: 'Local Name' } } };
  const app = await timetable({ mods: ['teacherAliases'], values });
  const { BK } = app;
  BK.user.data = { EnabledModules: [
    { Module: 'Subjects', Rights: ['ShowSubjects'] }, { Module: 'Komens', Rights: ['SendMessages'] }
  ] };
  BK.profile = { id: 'guest', oneTime: true };
  BK.uiStyle = { current: () => 'classic' };
  const record = Object.freeze({ SubjectID: 'M', SubjectName: 'Matematika', TeacherID: 'T', TeacherName: 'School Name' });
  BK.api.fetch = async () => ({ data: { Subjects: [record] } });
  BK.api.get = async () => ({ data: { MessageTypes: [{ Abbreviation: 'OBECNA',
    RecipientsTypes: [{ Code: 'U', Recipients: [{ Code: 'T', Name: 'School Name' }] }] }] } });
  const el = BK.util.h('div');
  app.routes['#/predmety'](el);
  await new Promise(setImmediate);
  assert.equal(el.querySelector('.subj-tname').textContent, 'Local Name');
  el.querySelector('.subj-msg').onclick();
  await new Promise(setImmediate);
  assert.equal(app.sheet.body.querySelector('.subj-to-name').textContent, 'School Name');
  app.mods.push('privacy');
  app.routes['#/predmety'](el);
  await new Promise(setImmediate);
  assert.doesNotMatch(el.textContent, /Local Name|School Name/);
  app.close();
});

test('changing an alias never produces a timetable diff or replaces the teacher in history', async () => {
  const values = { teacherAliases: { T: { name: 'Nickname' } } };
  const app = await timetable({ mods: ['teacherAliases', 'betterSubstitutions'], values });
  modules(app);
  const event = { method: 'GET', path: '/api/3/timetable/actual?date=2026-09-28', data: scheduleWithTeachers, ts: Date.now() };
  app.BK.events.emit('response', event);
  values.teacherAliases.T.name = 'New nickname';
  app.BK.events.emit('response', event);
  const { el, cleanup } = await app.detail('betterSubstitutions');
  assert.match(el.textContent, /No changes/);
  app.BK.events.emit('response', { ...event, data: { ...scheduleWithTeachers, Days: [{ Date: date, Atoms: [] }] } });
  await new Promise(setImmediate);
  assert.match(el.textContent, /New nickname/);
  assert.doesNotMatch(JSON.stringify(values.betterSubstitutions), /nickname/i);
  cleanup();
  app.close();
});

test('teaching progress unions overlapping minutes, pauses over breaks and ignores cancellations', async () => {
  const app = await timetable({ mods: ['schoolProgress'], schedule: { ...data, Days: [{ Date: date, Atoms: [
    { ...lesson, HourId: 1 }, { ...lesson, HourId: 1, Start: 490, Duration: 35 }, lesson,
    { HourId: 3, Change: { ChangeType: 'Canceled' } }, { HourId: 3, LessonRelease: 'Released' }
  ] }] } });
  modules(app);
  const { el, cleanup } = await app.detail('schoolProgress');
  assert.match(el.textContent, /33% · 30 of 90 min/);
  app.minute('08:51:00');
  assert.match(el.textContent, /50% · 45 of 90 min/);
  app.minute('11:00:00');
  assert.match(el.textContent, /100% · 90 of 90 min/);
  cleanup();
  app.close();
});

test('an evening briefing counts only tomorrow’s outstanding work and keeps the configured local hour', async () => {
  const app = await timetable({ mods: ['tomorrowBriefing'] });
  modules(app);
  const due = { DateControl: '2026-09-30T12:00:00', Subject: { Name: 'Čeština' }, ID: 'cs' };
  const cancel = { ...lesson, Change: { ChangeType: 'Canceled', TypeName: 'Odpadá' } };
  app.BK.api.fetch = async spec => ({ data: spec.path.includes('homeworks')
    ? { Homeworks: [due, { ...due, Closed: true }, { ...due, Finished: true }, { ...due, DateEnd: date }] }
    : { ...data, Days: [{ Date: '2026-09-30', Atoms: [cancel, lesson] }] } });
  const { el, cleanup } = await app.detail('tomorrowBriefing');
  assert.match(el.textContent, /Lessons: 1 · Changes: 1/);
  assert.match(el.textContent, /Odpadá/);
  assert.match(el.textContent, /due tomorrow: 1/);
  assert.ok(el.querySelectorAll('a').some(x => x.href === '#/ukoly?id=cs'));
  const hour = el.querySelector('select');
  assert.equal(hour.value, 18);
  hour.onchange(21);
  assert.equal(app.values.briefing.hour, 21);
  cleanup();
  app.close();
});

test('next by subject follows replacements, keeps parallel links distinct and filters across weeks', async () => {
  const app = await timetable({ mods: ['nextBySubject', 'privacy'] });
  modules(app);
  const current = { Date: date, Atoms: [
    { ...lesson, HourId: 1 }, { ...lesson, Change: { ChangeType: 'Removed' } },
    { ...lesson, Change: { ChangeType: 'Substitution', ChangeSubject: { Id: 'B' }, Description: 'Private' } },
    lesson, { ...lesson, HourId: 3 }
  ] };
  const monday = { Date: '2026-10-05', Atoms: [lesson] };
  app.BK.api.fetch = async spec => ({ data: { ...data, Days: [spec.path.endsWith(monday.Date) ? monday : current] } });
  const { el, cleanup } = await app.detail('nextBySubject', { subject: 'M' });
  const lessons = () => el.querySelectorAll('a').map(x => x.href);
  assert.deepEqual(lessons(), ['#/rozvrh?date=' + date + '&hour=2&atom=3',
    '#/rozvrh?date=' + date + '&hour=3&atom=4', '#/rozvrh?date=2026-10-05&hour=2&atom=0']);
  el.querySelector('select').onchange('');
  assert.deepEqual(lessons(), ['#/rozvrh?date=' + date + '&hour=2&atom=2', '#/rozvrh?date=' + date + '&hour=2&atom=3']);
  assert.match(el.textContent, /Biologie.*Matematika/);
  assert.doesNotMatch(el.textContent, /Private/);
  app.minute('08:55:00');
  assert.deepEqual(lessons(), ['#/rozvrh?date=' + date + '&hour=3&atom=4']);
  cleanup();
  app.close();
});

test('private notes stay with each overlapping lesson across reopen, deletion, and privacy', async () => {
  const app = await timetable({ mods: ['lessonNotes'], query: { view: 'day' }, schedule: { ...data,
    Days: [{ Date: date, Atoms: [lesson, { ...lesson, RoomId: 'R2' }] }] } });
  let rows = app.root.querySelectorAll('.d-normal');
  rows[0].onclick();
  const input = app.sheet.body.querySelector('textarea');
  input.value = 'sešit';
  app.sheet.body.querySelector('.tt-note-actions').children[0].onclick();
  await new Promise(setImmediate);
  rows = app.root.querySelectorAll('.d-normal');
  assert.ok(rows[0].querySelector('.f-note'));
  assert.equal(rows[1].querySelector('.f-note'), undefined);
  assert.doesNotMatch(app.root.textContent, /sešit/);
  const status = app.sheet.body.querySelector('.tt-note-status');
  assert.equal(status.textContent, app.BK.t('Uloženo'));
  input.value = 'sešit a pera';
  input.oninput(input.value);
  assert.equal(status.textContent, '');
  rows[1].onclick();
  assert.equal(app.sheet.body.querySelector('textarea').value, '');
  rows[0].onclick();
  assert.equal(app.sheet.body.querySelector('textarea').value, 'sešit');
  app.mods.push('privacy');
  assert.doesNotMatch((await app.detail('lessonNotes')).el.textContent, /sešit/);
  rows[0].onclick();
  assert.equal(app.sheet.body.querySelector('textarea'), undefined);
  app.mods.pop();
  rows[0].onclick();
  app.sheet.body.querySelector('.tt-note-actions').children[1].onclick();
  await new Promise(setImmediate);
  assert.equal(app.root.querySelector('.f-note'), undefined);
  app.root.querySelector('.d-normal').onclick();
  assert.equal(app.sheet.body.querySelector('textarea').value, '');
  app.close();
});

test('room estimates exclude partial overlaps and released pupils, and only query a class after selection', async () => {
  const app = await timetable({ mods: ['freeRoomFinder'] });
  modules(app);
  const calls = [];
  app.BK.api.fetch = async spec => {
    calls.push(spec.path);
    const Atoms = spec.path.includes('/class/') ? [{ ...lesson, RoomId: 'C', HourId: 1 }] : [
      { ...lesson, Start: 524, Duration: 11 },
      { ...lesson, RoomId: 'B', HourId: 1, LessonRelease: 'Released' },
      { ...lesson, RoomId: 'C', HourId: 1, Change: { ChangeType: 'Canceled' } }
    ];
    return { data: { ...data, Rooms: [...data.Rooms, { Id: 'B', Name: '202' }, { Id: 'C', Name: '303' }], Days: [{ Date: date, Atoms }] } };
  };
  const { el, cleanup } = await app.detail('freeRoomFinder');
  assert.equal(el.querySelector('article').textContent, '303');
  assert.deepEqual(calls, ['/api/3/timetable/actual?date=2026-09-28']);
  const cls = el.querySelector('select');
  cls.onchange(cls.options[1].value);
  await new Promise(setImmediate);
  assert.match(el.textContent, /No candidate rooms/);
  assert.match(el.textContent, /1\.A/);
  assert.deepEqual(calls.filter(s => s.includes('/class/')), ['/api/3/timetable/actual/class/A?date=2026-09-28']);
  cleanup();
  app.close();
});

test('substitution history compares only overlapping dates, preserves parallel lessons and resets after a safe mode break', async () => {
  const app = await timetable({ mods: ['betterSubstitutions'] });
  modules(app);
  const id = 'betterSubstitutions';
  const path = '/api/3/timetable/actual?date=2026-09-28';
  const other = { ...lesson, SubjectId: 'B' };
  let ts = Date.now();
  function observe(atoms, day = date, url = path) {
    app.BK.events.emit('response', { path: url, ts: ts++, method: 'GET', data: { ...data, Days: [{ Date: day, Atoms: atoms }] } });
  }
  observe([lesson, other]);
  observe([other, lesson]);
  observe([], '2026-09-30');
  observe([], date, path.replace('actual', 'actual/class/A'));
  const { el, cleanup } = await app.detail(id);
  assert.match(el.textContent, /No changes/);
  observe([{ ...lesson, RoomId: '409' }, other]);
  await new Promise(setImmediate);
  assert.match(el.textContent, /Before: [^]*107Now: [^]*409/);
  assert.doesNotMatch(el.textContent, /Bi ·/);
  assert.ok(el.querySelectorAll('a').some(x => x.href === '#/rozvrh?view=day&date=' + date));
  app.BK.mods.epoch = () => '2';
  observe([other]);
  await new Promise(setImmediate);
  assert.match(el.textContent, /No changes/);
  cleanup();
  app.close();
});
