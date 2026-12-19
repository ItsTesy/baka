'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const scripts = ['core', 'i18n-dict', 'i18n', 'views/mods', 'views/homework', 'views/catch-up'].map(name =>
  new vm.Script(readFileSync(join(__dirname, '../assets/js/' + name + '.js'), 'utf8'), { filename: name + '.js' }));
const year = '/api/3/homeworks?from=2026-06-30&to=2027-09-01';
const week = date => '/api/3/timetable/actual?date=' + date;
const homework = (ID, Content, extra) => ({ ID, Content, DateEnd: '2026-10-06', Subject: { Name: 'Math' }, ...extra });

function node(tag, props, ...children) {
  return { tag, ...props, append(...cs) { children.push(...cs); }, appendChild(c) { children.push(c); },
    replaceChildren(...cs) { children = cs; }, get text() { return children.flat().map(n => n?.text ?? n).join(' '); },
    all(name) { return children.flat().flatMap(c => c?.tag === name ? [c] : c?.all?.(name) || []); } };
}

function app({ role = 'student', grants = ['Homeworks', 'Timetable'], replies = {} } = {}) {
  const context = vm.createContext({ window: { addEventListener() {} }, document: { addEventListener() {} }, console,
    Date: class extends Date { constructor(...args) { super(...(args.length ? args : ['2026-10-12T13:00:00'])); } } });
  scripts[0].runInContext(context);
  const BK = context.window.BK, state = {}, fields = {}, calls = [], writes = [];
  BK.profile = { id: 'local', oneTime: true };
  BK.user.set({ UserType: role, Students: [{ Id: 'child' }], EnabledModules: grants.map(Module => ({ Module, Rights: ['Show' + Module] })) });
  BK.settings['mod.homeworkLogger'] = BK.settings['mod.catchUp'] = true;
  BK.router.current = () => ({ state });
  BK.util.h = node;
  BK.sanitize = { toText: s => s.replace(/<[^>]+>/g, '') };
  BK.ui = { empty: (_, msg) => node('p', null, msg), toast() {}, dialog: async () => true,
    list: rows => node('ul', null, rows), row: o => node('row', o, o.title, o.meta), section: title => node('h3', null, title),
    button: o => node('button', o, BK.t(o.label)), dateField(o) {
      let value = o.value;
      return fields[o.label] = { el: node('input'), type(v) { value = v; o.onChange(v); }, value: () => value,
        setError(message) { this.error = message; }, focus() {} };
    } };
  BK.api.fetch = async q => {
    calls.push(q.path);
    if (!replies[q.path]) throw new Error('unavailable');
    return replies[q.path];
  };
  scripts.slice(1).forEach(s => s.runInContext(context));
  BK.events.on('setting', e => { if (e.key === 'pluginData.homeworkLogger') writes.push(e.value); });
  const root = node('main');
  return { BK, calls, fields, root, writes,
    open(id) { return BK.mods.list().find(m => m.id === id).render(root); },
    push(ts, Homeworks, extra, meta) { BK.events.emit('response', { method: 'GET', path: year, pid: 'local', ts,
      data: { Homeworks, ...extra }, ...meta }); },
    show(from, to = '') {
      fields.Od.type(from);
      fields['Do (včetně)'].type(to);
      return root.all('button')[0].onClick();
    } };
}

test('only complete fresh annual snapshots can change history; a missing task is not a deletion', () => {
  const a = app();
  const row = homework('task', 'Before', { Notice: 'Read page 3', Teacher: { Name: 'Private name' } });
  a.push(10, [row]);
  a.push(20, [{ ...row, Finished: true }]);
  a.push(15, []);
  for (const meta of [{ pid: 'other' }, { method: 'POST' }, { path: year + '&subject=M' }, { status: 206 }, { offline: true }, { fromCache: true }]) a.push(30, [], {}, meta);
  for (const extra of [{ HasMore: true }, { IsFiltered: true }, { IsComplete: false }, { StudentId: 'other' }, { TotalCount: 2 },
    { PageNumber: 1 }, { From: '2026-10-01', To: '2026-10-05' }]) a.push(31, [], extra);
  for (const rows of [[row, row], [null], [{ ID: 'bad' }], [{ ...row, DateEnd: '2026-02-31' }]]) a.push(32, rows);
  assert.equal(a.writes.length, 1);
  a.push(40, [{ ...row, Content: 'After', DateEnd: '2026-10-10T18:00:00+02:00', Notice: '' }]);
  a.push(50, []);
  a.push(60, []);
  a.push(70, [row]);
  const state = a.writes.at(-1);
  assert.equal(state.changes.length, 3);
  assert.doesNotMatch(JSON.stringify(state), /Private name/);
  a.open('homeworkLogger');
  assert.match(a.root.text, /Back on the list.*Missing from the full list.*Before.*06\/10\/2026.*Before.*Read page 3.*10\/10\/2026 18:00 \+02:00.*After/);
  assert.doesNotMatch(a.root.text, /deleted/i);
});

test('pauses and changes of scope restart comparisons; history stays bounded and clear is session-safe', async () => {
  const a = app({ role: 'parents' });
  const push = (ts, extra) => a.push(ts, [homework('task', 'step ' + ts)], extra);
  push(1);
  for (const key of ['mod.safeMode', 'mod.privacy']) {
    await a.BK.setSetting(key, true);
    push(2);
    await a.BK.setSetting(key, false);
    push(a.writes.length + 2);
  }
  await a.BK.setSetting('mod.homeworkLogger', false);
  push(6);
  await a.BK.setSetting('mod.homeworkLogger', true);
  push(7);
  push(8, { SchoolYear: 'different' });
  push(9);
  assert.equal(a.writes.at(-1).changes.length, 0);
  for (let i = 10; i <= 115; i++) push(i);
  assert.equal(a.writes.at(-1).changes.length, 100);
  a.open('homeworkLogger');
  a.root.all('button')[0].onClick();
  await new Promise(setImmediate);
  assert.equal(a.writes.at(-1), null);
  push(116);
  assert.equal(a.writes.at(-1).changes.length, 0);
  a.root.all('button')[0].onClick();
  a.BK.beginSession();
  await new Promise(setImmediate);
  assert.notEqual(a.writes.at(-1), null);
});

test('a different child on the same account cannot inherit or see the previous baseline', () => {
  const a = app({ role: 'parents' });
  a.push(10, [homework('one', 'Private text')]);
  a.push(20, []);
  const close = a.open('homeworkLogger');
  assert.match(a.root.text, /Private text/);
  a.BK.user.set({ ...a.BK.user.data, Students: [{ Id: 'sibling' }] });
  assert.doesNotMatch(a.root.text, /Private text/);
  close();
  a.push(30, [homework('one', 'Same ID')]);
  a.open('homeworkLogger');
  assert.doesNotMatch(a.root.text, /Private text|Back on the list/);
  assert.equal(a.writes.at(-1).changes.length, 0);
});

test('an inclusive range joins actual weeks, skips cancelled periods and deduplicates tasks and tests', async () => {
  const first = { HourId: 'A/B', SubjectId: 'M', Theme: 'Vectors', WeekTheme: 'Geometry', HomeworkIds: ['one /1'],
    Homeworks: [{ Id: 'one /1', Text: 'Stale copy' }], PlannedClasification: { Id: 'quiz', Description: 'Quiz' } };
  const blocked = { ...first, Theme: 'not taught', PlannedClasification: { Description: 'not scheduled' } };
  const a = app({ replies: {
    [week('2026-09-28')]: { data: { Subjects: [{ Id: 'M', Name: 'Math' }], Days: [
      { Date: '2026-10-01', Atoms: [blocked] },
      { Date: '2026-10-02', Atoms: [{ ...blocked, Change: { ChangeType: 'Canceled' } }, { ...blocked, LessonRelease: 'Released' }, first, first] },
      { Date: '2026-10-03', DayType: 'Weekend', Atoms: [blocked] }] } },
    [week('2026-10-05')]: { data: { Days: [{ Date: '2026-10-05', Atoms: [{ HourId: 2, SubjectId: 'F',
      Change: { ChangeSubject: { Id: 'A', Name: 'Art' } }, Theme: 'Painting', HomeworkIds: ['one /1'] }] }] } },
    [year]: { data: { Homeworks: [homework('one /1', 'Official'), homework('due', 'Due only', { DateEnd: null, DateControl: '2026-10-05' }),
      homework('other', 'Irrelevant'), homework('private', 'Another child', { StudentId: 'other', DateEnd: '2026-10-02' })] } }
  } });
  a.open('catchUp');
  await a.show('2026-10-02', '2026-10-05');
  assert.deepEqual(a.calls, [week('2026-09-28'), week('2026-10-05'), year]);
  assert.match(a.root.text, /Vectors.*Geometry.*Quiz.*Official.*Art.*Painting.*Due only/);
  assert.doesNotMatch(a.root.text, /not taught|not scheduled|Stale copy|Irrelevant|Another child/);
  assert.deepEqual(a.root.all('row').map(r => r.href), ['#/rozvrh?date=2026-10-02&hour=A%2FB&atom=2',
    '#/rozvrh?date=2026-10-02&hour=A%2FB&atom=2', '#/ukoly?id=one%20%2F1', '#/rozvrh?date=2026-10-05&hour=2&atom=0', '#/ukoly?id=due']);
});

test('a failed source leaves cached lessons and inline work usable; a previous school year opens the right homework list', async () => {
  const replies = { [week('2026-06-29')]: { fromCache: true, data: { Days: [{ Date: '2026-06-30', Atoms: [
    { HourId: 4, SubjectId: 'S', Theme: 'Map reading', Homeworks: [{ Id: 'X', Text: 'Inline' }] }] }] } } };
  const a = app({ replies });
  a.open('catchUp');
  await a.show('2026-06-30', '2026-07-01');
  const prior = '/api/3/homeworks?from=2025-06-30&to=2026-09-01';
  assert.deepEqual(a.calls, [week('2026-06-29'), prior, year]);
  assert.match(a.root.text, /Try again.*Some data is missing.*Map reading.*Inline/);
  replies[prior] = { data: { Homeworks: [homework('X', 'Full text', { DateEnd: '2026-06-30' })] } };
  replies[year] = { data: { Homeworks: [] } };
  await a.root.all('row')[0].onClick();
  assert.doesNotMatch(a.root.text, /Try again|Inline/);
  assert.equal(a.root.all('row').at(-1).href, '#/ukoly?id=X&date=2026-06-30');
});

test('disabled, masked and unauthorized profiles cannot record or request work, including inline homework', async () => {
  for (const opts of [{ role: 'teacher' }, { grants: [] }, { mode: 'privacy' }, { mode: 'safeMode' }, { mode: 'off' }]) {
    const a = app(opts);
    if (opts.mode === 'off') a.BK.settings['mod.homeworkLogger'] = a.BK.settings['mod.catchUp'] = false;
    else if (opts.mode) a.BK.settings['mod.' + opts.mode] = true;
    a.push(1, [homework('A', 'private')]);
    a.open('catchUp');
    assert.deepEqual([a.writes, a.calls, a.root.all('button')], [[], [], []]);
  }
  const a = app({ grants: ['Timetable'], replies: { [week('2026-09-28')]: { data: { Days: [{ Date: '2026-10-01', Atoms: [
    { HourId: 3, SubjectId: 'S', Theme: 'Chemistry', Homeworks: [{ Id: 'private', Text: 'restricted' }] }] }] } } } });
  a.open('catchUp');
  await a.show('2026-10-01');
  assert.deepEqual(a.calls, [week('2026-09-28')]);
  assert.match(a.root.text, /Chemistry/);
  assert.doesNotMatch(a.root.text, /restricted/);
  await a.BK.setSetting('mod.privacy', true);
  assert.doesNotMatch(a.root.text, /Chemistry/);
});

test('invalid date ranges do not fetch, and responses cannot overwrite a newer selection or a closed view', async () => {
  let finish;
  const a = app({ replies: { [week('2026-09-28')]: new Promise(resolve => { finish = resolve; }), [year]: { data: { Homeworks: [] } } } });
  const close = a.open('catchUp');
  for (const dates of [['2026-10-01', '2026-09-29'], ['2026-10-13'], ['2026-02-31'], ['2024-01-01', '2026-10-01']]) await a.show(...dates);
  assert.deepEqual(a.calls, []);
  const pending = a.show('2026-10-02');
  await a.show('2026-10-06');
  finish({ data: { Days: [{ Date: '2026-10-02', Atoms: [{ HourId: 2, Theme: 'Stale' }] }] } });
  await pending;
  assert.doesNotMatch(a.root.text, /Stale/);
  const next = a.show('2026-10-02');
  close();
  await next;
  assert.doesNotMatch(a.root.text, /Stale/);
});
