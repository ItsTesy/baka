'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const code = readFileSync(join(__dirname, '../assets/js/views/school-records.js'), 'utf8');
const marks = (...Marks) => ({ Subjects: [{ Subject: { Id: 'M', Name: 'Math' }, Marks }] });
const grade = (Id, MarkText) => ({ Id, MarkText, MarkDate: '2026-09-10', Weight: 2 });
const flush = () => new Promise(resolve => setImmediate(resolve));
function app(rights, role = 'student') {
  const listeners = {}, storage = new Map(), settings = {}, buttons = {}, toggles = {}, files = [];
  const get = path => ({ method: 'GET', path, body: '' });
  const h = () => ({ append() {}, replaceChildren() {} });
  const BK = {
    session: 1, profile: { id: 'one' }, router: { token: () => 1, refresh() {} },
    user: { data: { role }, isStudent: () => BK.user.data.role === 'student', role: () => BK.user.data.role,
      hasRight: (_, right) => rights.includes(right), settingModule: () => ({ ActualSchoolYear: { Id: '2026/27' }, ActualSemester: { SemesterId: '1' } }) },
    events: { on(key, cb) { (listeners[key] ||= new Set()).add(cb); }, off(key, cb) { listeners[key].delete(cb); },
      emit(key, data) { listeners[key]?.forEach(cb => cb(data)); } },
    mods: { add(id, group, title, description, draw) { BK.draw = () => draw(h()); },
      get: key => storage.get(BK.profile.id + key), async put(key, value) { storage.set(BK.profile.id + key, value); return true; } },
    setting: key => settings[key], mod: id => settings['mod.' + id],
    set(key, value) { settings[key] = value; BK.events.emit('setting', { key, value }); },
    Q: { marks: get('/api/3/marks'), marksFinal: get('/api/3/marks/final'), absence: get('/api/3/absence/student'),
      komensReceived: { method: 'POST', path: '/api/3/komens/messages/received', body: '' } },
    api: { peek: async () => null, fetch: async () => ({ offline: true }) }, native: { async transferFile(text) { files.push(text); return { ok: true }; } },
    sanitize: { toText: html => html.replace(/<[^>]*>/g, '') }, I18N_DICT: {}, t: s => s,
    util: { h, parseDay: s => new Date(s), isoDate: d => d.toISOString().slice(0, 10), fmtDate: s => s, fmtDateTime: String },
    ui: { card: h, row: h, toast() {}, list: h, select: h, section: h, dialog: async () => true,
      button(o) { buttons[o.label] = o.onClick; return h(); }, toggle(o) { toggles[o.label] = o.onChange; return h(); } },
    emit(key, ts, data, extra) { BK.events.emit('response', { ...BK.Q[key], pid: BK.profile.id, ts, data, ...extra }); },
    enable() { BK.set('mod.schoolRecords', true); }, click: label => buttons[label](), toggles, files,
    dump: () => JSON.stringify(BK.mods.get('schoolRecords') || null),
    async export() {
      await BK.click('Exportovat JSON');
      assert.ok(files.at(-1).startsWith('BAKARECORDS1:{'));
      return JSON.parse(files.at(-1).slice('BAKARECORDS1:'.length));
    }
  };
  vm.runInNewContext(code, { window: { BK } });
  return BK;
}

test('enabling an empty archive collects available grades and attendance without opening mail', async () => {
  const a = app(['ShowMarks', 'ShowAbsence', 'ShowReceivedMessages']);
  const fetched = [];
  a.api.fetch = async q => {
    const key = Object.keys(a.Q).find(k => q === a.Q[k]);
    fetched.push(key);
    const data = key === 'marks' ? marks(grade('first', '2')) : { Absences: [{ Date: '2026-09-11', Ok: 1 }] };
    a.emit(key, 1, data);
    return { data };
  };
  a.enable();
  await flush();
  assert.deepEqual(fetched.sort(), ['absence', 'marks']);
  assert.equal(a.schoolRecords.markSets()[0].Subjects[0].Marks[0].Id, 'first');
  assert.equal(a.schoolRecords.attendance()[0].data.Absences[0].Date, '2026-09-11');
});

test('cached marks, partial updates, revisions and past certificates stay separate across term changes', async () => {
  const a = app(['ShowMarks', 'ShowFinalMarks']);
  a.api.peek = async (_, path) => path === a.Q.marks.path ? { ts: 1, data: marks(grade('a', '1'), grade('b', '2')) } : null;
  a.enable();
  await flush();
  a.emit('marks', 3, { ...marks(grade('a', '4')), IsPartial: true });
  a.emit('marks', 4, marks(grade('a', '4')));
  a.emit('marks', 2, marks(grade('a', '3')));
  a.emit('marks', 5, { ...marks(grade('a', '5')), SchoolYear: '2027/28', SemesterId: '1' });
  a.emit('marksFinal', 6, { CertificateTerms: [{ SchoolYear: '2025/26', Semester: '2', FinalMarks: [{ SubjectId: 'M', MarkText: '2' }] }] });
  a.emit('marksFinal', 7, { CertificateTerms: [] });
  const sets = a.schoolRecords.markSets();
  assert.deepEqual(Array.from(sets, s => [s.SchoolYear, s.SemesterId, ...s.Subjects[0].Marks.map(m => m.MarkText)]),
    [['2026/27', '1', '4', '2'], ['2027/28', '1', '5']]);
  a.draw();
  const out = await a.export();
  assert.deepEqual(out.marks.find(r => r.kind === 'mark' && r.versions[0].data.Id === 'a').versions.map(v => [v.ts, v.data.MarkText]), [[3, '4'], [1, '1']]);
  assert.equal(out.marksFinal.find(r => r.kind === 'finalMark').versions[0].data.MarkText, '2');
});

test('attendance replays observed changes without losing other lessons on the same day or accepting impossible data', () => {
  const rights = ['ShowAbsence', 'ShowAbsencePercentage'], a = app(rights);
  a.enable();
  const first = { Date: '2026-09-01', HourId: '1', Unsolved: 1, Ok: 0 };
  const second = { ...first, HourId: '2' };
  a.emit('absence', 1, { Absences: [first, second], AbsencesPerSubject: [{ SubjectName: 'Math', Base: 2, LessonsCount: 6 }] });
  a.emit('absence', 2, { Absences: [second, first] });
  a.emit('absence', 3, { Absences: [{ ...first, Date: '2026-02-31' }, { ...first, Ok: -2 }, null] });
  a.emit('absence', 4, { Absences: [{ ...second, Unsolved: 0, Ok: 1, AbsenceReason: 'Test' }] });
  const rows = a.schoolRecords.attendance();
  assert.deepEqual(Array.from(rows, r => [r.ts, ...r.data.Absences.map(d => d.Ok)]), [[1, 0, 0], [4, 0, 1]]);
  assert.equal(rows[1].data.Absences[1].AbsenceReason, 'Test');
  assert.equal(rows[1].data.AbsencesPerSubject[0].LessonsCount, 6);
  rights.pop();
  assert.equal(a.schoolRecords.attendance()[0].data.AbsencesPerSubject.length, 0);
  rights.pop();
  assert.equal(a.schoolRecords.attendance().length, 0);
});

test('only the opted-in saved profile can collect, including when a cache read completes late', async () => {
  const rights = ['ShowMarks'], a = app(rights);
  const data = marks(grade('a', '4'));
  a.emit('marks', 1, data);
  assert.equal(a.dump(), 'null');
  let finish;
  a.api.peek = () => new Promise(resolve => { finish = resolve; });
  a.enable();
  a.profile = { id: 'two' };
  a.session++;
  finish({ ts: 1, data });
  await flush();
  a.emit('marks', 2, data);
  assert.equal(a.dump(), 'null');
  a.profile.id = 'one';
  a.session++;
  a.emit('marks', 3, data, { pid: 'two' });
  a.emit('marks', 4, data, { path: a.Q.marks.path + '?student=two' });
  a.emit('marks', 5, data, { method: 'POST' });
  a.profile.oneTime = true;
  a.emit('marks', 6, data);
  a.profile.oneTime = false;
  a.user.data.role = 'teacher';
  a.emit('marks', 7, data);
  a.user.data.role = 'student';
  for (const key of ['mod.privacy', 'mod.safeMode']) {
    a.set(key, true);
    a.emit('marks', 8, data);
    a.set(key, false);
  }
  assert.equal(a.schoolRecords.markSets().length, 0);
  a.emit('marks', 9, data);
  rights.pop();
  assert.equal(a.schoolRecords.markSets().length, 0);
  rights.push('ShowMarks');
  a.draw();
  await a.click('Smazat místní archiv');
  a.emit('marks', 10, data);
  assert.equal(a.dump(), 'null');
});

test('students opt in separately, even with no grade rights, and can clear only their own activity', async () => {
  const a = app([]);
  await a.mods.put('schoolRecords', { startedAt: 1, logging: true, log: [{ action: 'open', item: 'parent.pdf', ts: 1 }] });
  a.enable();
  a.draw();
  a.schoolRecords.audit('open', 'before.pdf');
  a.toggles['Zaznamenávat moje přístupy'](true);
  a.events.emit('route', { pattern: '#/rozvrh', query: { token: 'private' } });
  a.schoolRecords.audit('download', 'student.pdf?key=private');
  a.toggles['Zaznamenávat moje přístupy'](false);
  a.schoolRecords.audit('open', 'after.pdf');
  assert.doesNotMatch(a.dump(), /before.pdf|after.pdf|private/);
  assert.match(a.dump(), /student.pdf/);
  assert.match(a.dump(), /rozvrh/);
  a.draw();
  await a.click('Vymazat');
  assert.doesNotMatch(a.dump(), /student.pdf|rozvrh/);
  assert.match(a.dump(), /parent.pdf/);
  a.user.data.role = 'parent';
  a.schoolRecords.audit('open', 'retained.pdf');
  assert.match(a.dump(), /retained.pdf/);
});

test('student access history is private across account switches and excluded from school exports', async () => {
  const a = app(['ShowMarks']);
  a.enable();
  a.draw();
  a.toggles['Zaznamenávat moje přístupy'](true);
  a.emit('marks', 2, marks(grade('test', '3')));
  a.schoolRecords.audit('download', 'student.pdf');
  a.draw();
  const exported = await a.export();
  assert.ok(exported.marks.some(r => r.kind === 'mark'));
  assert.doesNotMatch(a.files[0], /student.pdf|"activity"/);
  a.profile = { id: 'two' };
  a.session++;
  a.enable();
  a.schoolRecords.audit('open', 'other.pdf');
  assert.doesNotMatch(a.dump(), /student.pdf|other.pdf/);
});

test('parent log omits URL parameters and prefetch, export excludes logs, credentials and revoked sources', async () => {
  const rights = ['ShowReceivedMessages', 'ShowMarks'], a = app(rights, 'parent');
  a.enable();
  a.draw();
  a.schoolRecords.audit('download', 'before.pdf');
  a.toggles['Zaznamenávat moje přístupy'](true);
  const message = { Id: '7', SentDate: '2026-10-10', Title: 'Notice', Text: '<p>First</p>', Password: 'excluded',
    Sender: { Name: 'Teacher', Token: 'excluded' }, Attachments: [{ Name: 'notice.pdf', Url: 'excluded' }] };
  a.emit('komensReceived', 1, { Messages: [message, { ...message, Id: '8' }], Token: 'excluded' });
  a.emit('komensReceived', 2, { Messages: [message] });
  a.emit('komensReceived', 3, { Message: { Id: '7', Text: 'Updated' } }, { method: 'GET', path: a.Q.komensReceived.path + '/7' });
  assert.doesNotMatch(a.dump(), /before.pdf|excluded|"action"/);
  a.events.emit('route', { pattern: '#/komens/:box/:id', params: { box: 'prijate', id: '7' }, query: { token: 'excluded' }, hash: 'excluded' });
  a.schoolRecords.audit('download', 'file.pdf?token=excluded');
  a.emit('marks', 4, marks(grade('a', '2')));
  rights.pop();
  a.ui.dialog = async () => false;
  await a.click('Exportovat JSON');
  assert.equal(a.files.length, 0);
  a.ui.dialog = async () => true;
  const out = await a.export();
  assert.deepEqual(out.komensReceived.map(r => r.versions.map(v => v.data.Text)), [['Updated', 'First'], ['First']]);
  assert.equal(out.komensReceived[0].versions[0].data.SentDate, message.SentDate);
  assert.doesNotMatch(a.files[0], /file.pdf|excluded|komens\/prijate|"marks"|"log"/);
  assert.match(a.dump(), /komens\/prijate\/7/);
  assert.match(a.dump(), /file.pdf/);
  assert.match(a.dump(), /"action":"export"/);
  assert.doesNotMatch(a.dump(), /excluded/);
  a.user.data.role = 'student';
  a.schoolRecords.audit('open', 'private.pdf');
  assert.doesNotMatch(a.dump(), /private.pdf/);
});

test('explicit refresh follows only authorized list pages and stops if the school repeats a page', async () => {
  const a = app(['ShowReceivedMessages']);
  a.enable();
  a.draw();
  const calls = [];
  a.api.fetch = async spec => {
    calls.push(spec);
    const data = { Messages: Array.from({ length: 10 }, (_, i) => ({ Id: String(i), Text: 'Message ' + i })) };
    a.emit('komensReceived', calls.length, data, spec);
    return { data };
  };
  await a.click('Obnovit data');
  assert.deepEqual(calls.map(s => [s.path, s.method, s.body?.Pagination?.PageNumber]),
    [undefined, 1, 2].map(n => [a.Q.komensReceived.path, 'POST', n]));
  assert.equal((await a.export()).komensReceived.length, 10);
});
