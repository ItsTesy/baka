'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const views = ['marks', 'assessment-plan'].map(name => readFileSync(join(__dirname, '../assets/js/views/' + name + '.js'), 'utf8'));
const tick = () => new Promise(resolve => setImmediate(resolve));
const rights = ['ShowMarks', 'ShowTimetable', 'ShowHomeworks'];
const subject = (Id, Marks, extra) => ({ Subject: { Id, Name: Id }, Marks, ...extra });
const homework = (ID, Id, DateEnd, Weight, extra) => ({ ID, Content: ID, Subject: { Id }, DateEnd, Weight, ...extra });
const lessons = (Date, ...Atoms) => ({ Days: [{ Date, Atoms }] });
const planned = (SubjectId, Description, Weight, extra) => ({ SubjectId, HourId: 1, PlannedClasification: { Description, Weight }, ...extra });

function render({ marks = { Subjects: [] }, hw = [], week = { Days: [] }, next = { Days: [] }, enabled = true, role = 'student',
  grants = rights, privacy = false, safe = false, entries = [] } = {}) {
  const listeners = {}, details = {}, buttons = {}, fields = {}, selects = {}, requests = [], writes = [];
  const responses = { week, next, marks, hw: { Homeworks: hw } };
  function h(tag, props, ...children) {
    return { tag, ...props, focus() {}, append(...more) { children.push(...more); }, appendChild(child) { children.push(child); },
      replaceChildren(...more) { children = more; }, get text() { return children.flat().map(n => n?.text ?? n).join(''); },
      get rows() { return children.flat().flatMap(c => c?.tag === 'row' ? [c] : c?.rows || []); } };
  }
  function input(o) {
    let value = o.value;
    return { el: h(), focus() {}, setError(s) { this.error = s; }, value: () => value, type(v) { value = v; o.onChange?.(v); } };
  }
  const BK = {
    route() {}, router: { token: () => 1 }, session: 1, profile: { id: 'a' }, lang: 'en',
    user: { data: { UserType: role }, isStudent: () => role === 'student', isParent: () => role === 'parent',
      hasRight: (_, right) => grants.includes(right), settingModule: () => ({ ActualSemester: { SemesterId: 1, From: '2026-09-01', To: '2027-01-31' } }) },
    events: { on(key, cb) { (listeners[key] ||= new Set()).add(cb); }, off(key, cb) { listeners[key].delete(cb); },
      emit(key, data) { listeners[key]?.forEach(cb => cb(data)); } },
    mod: id => (id === 'assessmentPlan' && enabled) || (id === 'privacy' && privacy), setting: key => key === 'mod.safeMode' && safe,
    mods: { add(id, group, title, description, draw) { details[id] = draw; }, get: () => entries,
      async put(id, value) { writes.push({ id, value }); entries = value; return true; } },
    Q: { timetableThisWeek: () => 'week', timetableNextWeek: () => 'next', homeworks: () => 'hw', marks: 'marks' },
    api: { async fetch(key) { requests.push(key); return { data: await responses[key] }; } },
    t: (s, vars) => (BK.I18N_DICT?.[s]?.en || s).replace(/\{(\w+)\}/g, (_, key) => vars[key]),
    util: { h, parseDay: s => /^\d{4}-\d\d-\d\d/.test(s) && Number.isFinite(Date.parse(s)) ? new Date(s.slice(0, 10)) : null,
      parseInstant: s => Number.isFinite(Date.parse(s)) ? new Date(s) : null, isoDate: d => d ? d.toISOString().slice(0, 10) : '2026-10-01',
      schoolYear: () => 2026, fmtDate: s => s, fmtWeekday: () => 'Thu' },
    ui: { skeleton: () => h(), empty: (_, s) => h('p', null, s), section: s => h('h3', null, s), list: rows => h('list', null, rows),
      row: o => h('row', o, o.title, o.meta), select: o => selects[o.label] = input(o),
      field: o => fields[o.label] = input(o), dateField: o => fields[o.label] = input(o),
      button(o) { buttons[o.label] = o.onClick; return h('button', null, o.label); }, dialog: async () => true,
      sheet: () => ({ close() { this.closed = true; } }), closeAll() {} }
  };
  const context = vm.createContext({ window: { BK } });
  views.forEach(view => vm.runInContext(view, context));
  const root = h();
  BK.user.data.Students = [{ Id: 'one' }];
  details.assessmentPlan(root);
  return { BK, requests, writes, buttons, fields, root, choose: mode => selects['Zobrazení'].type(mode),
    subject: sid => selects['Předmět'].type(sid), row: title => root.rows.find(row => row.title.includes(title)) };
}

test('priority uses the current weighted standing and all known remaining weights, not just the largest share', async () => {
  const r = render({ role: 'parent', marks: { Subjects: [subject('M', [{ MarkText: '4', Weight: 4 }, { MarkText: '5', Weight: 8, IsPoints: true }]),
    subject('F', [{ MarkText: '1-', Weight: 2 }])] }, hw: [homework('Worksheet', 'M', '2026-10-01T00:00:00+02:00', 1)],
    week: lessons('2026-10-03', planned('M', 'Midterm', 3, { Homeworks: [{ Id: 'Worksheet', Text: 'Dupe' }] })),
    next: lessons('2026-10-08', planned('F', 'Essay', 6)) });
  await tick();
  assert.doesNotMatch(r.root.text, /Dupe/);
  assert.match(r.root.text, /Worksheet.*Midterm.*Essay/);
  assert.match(r.row('Midterm').meta, /3\/8 ≈ 37.50%.*1.125/);
  assert.match(r.row('Essay').meta, /6\/8 ≈ 75.00%.*0.375/);
  r.choose('share');
  assert.match(r.root.text, /Essay.*Midterm.*Worksheet/);
  r.choose('gain');
  assert.match(r.root.text, /Midterm.*Worksheet.*Essay/);
});

test('unknown weights, invalid dates, point scales, disabled predictions and other terms stay out of improvement ranking', async () => {
  const r = render({ marks: { Subjects: [subject('M', [{ MarkText: '3', Weight: '0,1' }]), subject('P', [{ MarkText: '5', Weight: 1 }], { PointsOnly: true }),
    subject('U', [{ MarkText: '4' }]), subject('D', [{ MarkText: '3', Weight: 2 }], { MarkPredictionEnabled: false })] },
    hw: [homework('Good', 'M', '2026-10-02', '0,2'), homework('Missing', 'M', '2026-10-02'), homework('Invalid', 'M', '2026-10-03', '1kg'),
      homework('Undated', 'M', '2026-11-31', 9), homework('Later', 'M', '2027-02-01', 10), homework('Wrong', 'M', '2026-10-01', 10, { SemesterId: 2 }),
      homework('Points', 'P', '2026-10-04', 1), homework('Incomplete', 'U', '2026-10-04', 4), homework('Disabled', 'D', '2026-10-04', 2)] });
  await tick();
  assert.match(r.row('Good').meta, /0.2\/0.3 ≈ 66.67%.*1.333/);
  for (const name of ['Missing', 'Invalid', 'Undated', 'Later', 'Wrong', 'Points', 'Incomplete']) assert.doesNotMatch(r.row(name).meta, /Share:/);
  assert.match(r.row('Missing').meta, /Weight unknown/);
  assert.doesNotMatch(r.row('Disabled').meta, /improve by/);
});

test('known future fractions need no invented first mark and a mismatched semester never contributes', async () => {
  const hw = [homework('Essay', 'M', '2026-10-02', 3), homework('Quiz', 'M', '2026-10-03', 1)];
  const empty = render({ hw, marks: { Subjects: [subject('M', [])] } });
  const stale = render({ hw, marks: { SemesterId: 2, Subjects: [subject('M', [{ MarkText: '5', Weight: 1 }])] } });
  await tick();
  assert.match(empty.row('Essay').meta, /3\/4 ≈ 75.00%.*No numeric average/);
  assert.doesNotMatch(empty.root.text, /improve by/);
  assert.doesNotMatch(stale.root.text, /Share:|improve by/);
});

test('closed and finished homework never reappears via a lesson; planned cancellations and old dates are excluded', async () => {
  const r = render({ hw: [homework('Closed', 'M', '2026-10-02', 1, { Closed: true }), homework('Finished', 'M', '2026-10-02', 1, { Finished: true }),
    homework('Old', 'M', '2026-09-30', 1)], week: lessons('2026-10-03', planned('M', 'Quiz', null,
      { Homeworks: [{ Id: 'Closed', Text: 'Closed' }, { Id: 'Finished', Text: 'Finished' }, { Id: 'X', Text: 'Inline' }] }),
    planned('F', 'Cancelled', 2, { Change: { ChangeType: 'Canceled' } })) });
  await tick();
  assert.doesNotMatch(r.root.text, /Closed|Finished|Cancelled|Old/);
  assert.match(r.root.text, /Quiz.*No due date.*Inline/);
});

test('local edits recalculate shares, undo independently, and never store homework text or send plan changes', async () => {
  const r = render({ marks: { Subjects: [subject('M', [{ MarkText: '2', Weight: 4 }])] }, hw: [homework('A', 'M', null, null, { Content: 'Private task' })] });
  await tick();
  r.row('Private task').onClick();
  r.fields.Datum.type('2026-10-05');
  r.fields['Váha'].type('-1');
  r.buttons['Uložit']();
  assert.match(r.fields['Váha'].error, /positive/);
  assert.equal(r.writes.length, 0);
  r.fields['Váha'].type('2,5');
  r.buttons['Uložit']();
  await tick();
  assert.doesNotMatch(JSON.stringify(r.writes), /Private task/);
  assert.match(r.row('Private task').meta, /2.5\/6.5/);
  r.buttons['Přidat do plánu']();
  r.fields['Název'].type('My test');
  r.subject('M');
  r.fields.Datum.type('2026-10-25');
  r.fields['Váha'].type('1,5');
  r.buttons['Uložit']();
  await tick();
  assert.match(r.row('Private task').meta, /2.5\/8/);
  r.row('My test').onClick();
  r.buttons.Smazat();
  await tick();
  assert.doesNotMatch(r.root.text, /My test/);
  assert.match(r.row('Private task').meta, /2.5\/6.5/);
  r.row('Private task').onClick();
  r.buttons['Zrušit mou úpravu']();
  await tick();
  assert.match(r.row('Private task').meta, /Weight unknown/);
  assert.equal(r.writes.at(-1).value.length, 0);
  assert.deepEqual(r.requests, ['hw', 'week', 'next', 'marks']);
});

test('mismatched student data is excluded and privacy immediately clears the planner and rejects open edits', async () => {
  const r = render({ role: 'parent', hw: [homework('Mine', 'M', '2026-10-02', 3), homework('Unrelated', 'M', '2026-10-02', 2, { StudentId: 'two' })],
    marks: { StudentId: 'two', Subjects: [subject('M', [{ MarkText: '5', Weight: 1 }])] } });
  await tick();
  assert.doesNotMatch(r.root.text, /Unrelated|Share:/);
  r.row('Mine').onClick();
  r.fields['Váha'].type('4');
  r.BK.mod = id => id === 'assessmentPlan' || id === 'privacy';
  r.BK.events.emit('setting', { key: 'mod.privacy', value: true });
  assert.doesNotMatch(r.root.text, /Mine/);
  r.buttons['Uložit']();
  assert.equal(r.writes.length, 0);
});

test('disabled, private and unauthorized profiles never load the plan; delayed results and stale saves cannot cross profiles', async () => {
  for (const opts of [{ enabled: false }, { privacy: true }, { safe: true }, { role: 'teacher' }, { grants: [] }]) {
    const r = render({ ...opts, entries: [{ key: 'own:A', title: 'Private', date: '2026-10-02' }] });
    await tick();
    assert.deepEqual(r.requests, []);
    assert.doesNotMatch(r.root.text, /Private/);
  }
  const limited = render({ grants: ['ShowHomeworks'], hw: [homework('Essay', 'M', '2026-10-02', 3)] });
  await tick();
  assert.deepEqual(limited.requests, ['hw']);
  limited.row('Essay').onClick();
  limited.BK.profile = { id: 'b' };
  limited.buttons['Uložit']();
  assert.equal(limited.writes.length, 0);
  const pending = render({ hw: [homework('Secret', 'M', '2026-10-02', 2)] });
  pending.BK.session++;
  await tick();
  assert.doesNotMatch(pending.root.text, /Secret/);
});
