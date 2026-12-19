'use strict';

const assert = require('node:assert/strict');
const { webcrypto } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const script = readFileSync(join(__dirname, '../assets/js/views/calendar-export.js'), 'utf8');
const tick = () => new Promise(resolve => setImmediate(resolve));
const calendar = { id: '42', token: 'chosen', name: 'Selected calendar' };
const enabled = { auto: true, calendar, sources: 'LTHP' };
const atom = { HourId: 1, SubjectId: 'math', RoomId: 'R', PlannedClasification: { Description: 'Quiz' } };
const day = (Date, ...Atoms) => ({ Date, Atoms });
const week = (...Days) => ({ Days, Subjects: [{ Id: 'math', Name: 'Math' }], Rooms: [{ Id: 'R', Abbrev: '204' }],
  Hours: [{ Id: 1, BeginTime: '8:00', EndTime: '8:45' }] });
const hw = { ID: 'private-id', DateEnd: '2026-03-30T00:00:00+02:00', Content: 'Exercises' };

function app({ settings = enabled, android = true, role = 'student', guest = false, rights = ['ShowHomeworks', 'ShowTimetable'],
  privacy = false, safe = false, on = true, permission = true, mounted = true } = {}) {
  const actions = [], requests = [], listeners = {}, buttons = {}, checks = {}, rows = {}, files = [];
  const data = {
    '2026-03-23': week(day('2026-03-27', atom, atom)),
    '2026-03-30': week(day('2026-03-30', { ...atom, Start: 500, Duration: 30, PlannedClasification: null })),
    homework: { Homeworks: [hw, hw] }
  };
  const plan = [{ key: 'own:1', date: '2026-03-28', title: 'My test' }, { key: 'test:2', title: 'Not mine', date: '2026-03-28' }];
  let draw, cleanup, token = 1, fileReady;
  const download = new Promise(resolve => { fileReady = resolve; });
  function h(tag, props, ...children) {
    return { tag, ...props, append(...more) { children.push(...more); }, appendChild(child) { children.push(child); },
      replaceChildren(...more) { children = more; }, get text() { return this.textContent || children.flat().map(n => n?.text ?? n).join(''); },
      click() { if (tag === 'a') fileReady(files.at(-1).text()); }, remove() {} };
  }
  const panel = h();
  function check(o) {
    const input = { checked: o.checked };
    checks[o.label] = on => { input.checked = on; return o.onChange(on); };
    return { input, el: h('label', null, o.label), checked: () => input.checked };
  }
  const BK = {
    profile: { id: 'student-a', oneTime: guest }, session: 1, router: { token: () => token },
    user: { data: { UserType: role, Students: [{ Id: 'mine' }] }, isStudent: () => role === 'student', hasRight: (_, k) => rights.includes(k) },
    mod: key => ({ assessmentPlan: true, calendarExport: on, privacy })[key], setting: key => key === 'mod.safeMode' && safe,
    mods: { add(id, group, title, labels, render) { draw = render; }, get: key => key === 'assessmentPlan' ? plan : settings,
      async put(key, value) { settings = value; BK.events.emit('setting', { key: 'pluginData.' + key }); return true; } },
    events: { on(key, fn) { (listeners[key] ||= new Set()).add(fn); }, off(key, fn) { listeners[key].delete(fn); },
      emit(key, value) { return Promise.all(Array.from(listeners[key] || [], fn => fn(value))); } },
    Q: { timetable: d => d.toISOString().slice(0, 10), homeworks: () => 'homework' },
    api: { async fetch(key) { requests.push(key); return { data: await data[key], fromCache: !!data[key]?.cached }; } },
    native: { async calendar(action, pid, payload) {
      actions.push({ action, pid, payload });
      if (action === 'permission' && !permission) return { ok: false, error: 'denied' };
      if (action === 'list') return { ok: true, calendars: [calendar] };
      return { ok: true, changed: 0, removed: 0 };
    } },
    util: { h, fmtDate: s => s, isoDate: d => d.toISOString().slice(0, 10),
      mondayOf: s => new Date(Date.parse(s) - ((new Date(s).getUTCDay() + 6) % 7) * 86400000),
      addDays: (d, n) => new Date(+d + n * 86400000) },
    t: (s, vars) => (BK.I18N_DICT?.[s]?.en || s).replace(/\{(\w+)\}/g, (_, key) => vars[key]),
    ui: { checkbox: check, toggle: check, empty: (_, msg) => h('p', null, msg), list: rows => h('div', null, rows),
      section: label => h('h3', null, label), button(o) { buttons[o.label] = o.onClick; return h('button', null, o.label); },
      row(o) { rows[o.title] = o.onClick; return h('span', null, o.title, o.meta); }, sheet: () => ({ close() {} }),
      dialog: async () => true, closeAll() {}, toast: assert.fail }
  };
  vm.runInNewContext(script, { window: { BK, Android: android ? { calendar() {} } : null, crypto: webcrypto },
    Date: class extends Date { static now() { return Date.parse('2026-03-26T23:30:00Z'); } },
    document: { body: h() }, TextEncoder, Blob, setTimeout() {}, URL: { createObjectURL(blob) { files.push(blob); return 'blob:calendar'; } } });
  if (mounted) cleanup = draw(panel);
  return { BK, panel, actions, requests, checks, rows, buttons, data, download, refresh: () => BK.events.emit('refresh'),
    get settings() { return settings; }, close() { token++; cleanup?.(); }, hide() { privacy = true; BK.events.emit('setting', { key: 'mod.privacy' }); } };
}

test('Prague dates survive the DST change; stable keys update moved deadlines, substitutions and cancelled slots', async () => {
  const a = app({ mounted: false });
  await a.refresh();
  const first = a.actions[0].payload;
  assert.equal(first.today, '2026-03-27');
  assert.deepEqual(Array.from(first.events, e => [e.source, e.title, new Date(e.start).toISOString()]), [
    ['L', 'Math', '2026-03-27T07:00:00.000Z'], ['T', 'Test · Math · Quiz', '2026-03-27T07:00:00.000Z'],
    ['P', 'My test', '2026-03-28T00:00:00.000Z'], ['H', 'Domácí úkol · Exercises', '2026-03-30T00:00:00.000Z'],
    ['L', 'Math', '2026-03-30T06:20:00.000Z']
  ]);
  assert.equal(first.events[4].end - first.events[4].start, 1800000);
  a.data.homework.Homeworks = [{ ...hw, DateEnd: '2026-04-01' }];
  a.data['2026-03-23'].Days[0].Atoms = [{ ...atom, Change: { ChangeSubject: { Name: 'Physics' }, ChangeRoom: { Abbrev: 'Gym' } } }];
  a.data['2026-03-30'].Days[0].Atoms = [{ ...atom, Change: { ChangeType: 'Canceled' } }, { ...atom, LessonRelease: 'Released' }];
  await a.refresh();
  const update = a.actions[1].payload;
  assert.equal(update.events[0].key, first.events[0].key);
  assert.equal(update.events[0].title, 'Physics');
  assert.equal(update.events[0].location, 'Gym');
  assert.equal(update.events.at(-1).key, first.events[3].key);
  assert.equal(update.events.at(-1).date, '2026-04-01');
  assert.ok(update.days.includes('2026-03-30'));
  assert.ok(!update.events.some(e => e.date === '2026-03-30'));
  a.data.homework.Homeworks = [hw, { ...hw, Finished: true }];
  await a.refresh();
  assert.ok(!a.actions[2].payload.events.some(e => e.source === 'H'));
});

test('automatic writes stop on failed, incomplete, cached or foreign sources and stale requests', async () => {
  for (const bad of [null, { Days: [], HasMore: true }, { Days: [], cached: true }, week(day('2026-03-30', { ...atom, StudentId: 'theirs' })),
    week(day('2026-03-30', { ...atom, Start: 1445 })), week(day('2026-03-20', atom))]) {
    const a = app({ mounted: false });
    a.data['2026-03-30'] = bad;
    await a.refresh();
    assert.deepEqual(a.actions, []);
  }
  for (const interrupt of [a => a.hide(), a => a.BK.session++, a => a.close(), a => { a.BK.profile.id = 'other'; }]) {
    const a = app({ mounted: false });
    const pending = a.refresh();
    interrupt(a);
    await pending;
    assert.deepEqual(a.actions, []);
  }
});

test('only saved student profiles and authorized sources can load; automatic sync requires its own opt-in', async () => {
  for (const opts of [{ guest: true }, { on: false }, { safe: true }, { privacy: true }, { role: 'teacher' }, { rights: [] },
    { mounted: false, settings: { ...enabled, auto: false } }, { mounted: false, android: false }]) {
    const a = app(opts);
    await a.refresh();
    assert.deepEqual(a.requests, []);
    assert.deepEqual(a.actions, []);
  }
  const a = app({ rights: ['ShowHomeworks'], settings: {} });
  await tick();
  assert.deepEqual(a.requests, ['homework']);
  assert.match(a.panel.text, /Exercises/);
  a.hide();
  assert.doesNotMatch(a.panel.text, /Exercises/);
});

test('permission only follows a tap; choosing a calendar does not automatically sync, removing stops updates', async () => {
  const denied = app({ settings: {}, permission: false });
  await tick();
  denied.rows['Choose calendar']();
  await tick();
  assert.deepEqual(denied.actions.map(x => x.action), ['permission']);
  const a = app({ settings: {} });
  await tick();
  assert.deepEqual(a.actions, []);
  a.rows['Choose calendar']();
  await tick();
  a.rows[calendar.name]();
  await tick();
  await a.refresh();
  await tick();
  assert.deepEqual(a.actions.map(x => x.action), ['permission', 'list']);
  a.buttons['Synchronizovat teď']();
  await tick();
  assert.equal(a.actions.at(-1).payload.id, calendar.id);
  assert.equal(a.actions.at(-1).payload.automatic, false);
  assert.ok(!a.actions.at(-1).payload.events.some(e => e.source === 'P'));
  await a.checks['Při obnovení dat v aplikaci'](true);
  a.buttons['Odstranit exportované události']();
  await tick();
  assert.equal(a.settings.auto, false);
  assert.equal(a.actions.at(-1).action, 'remove');
});

test('browser exports an escaped, byte-folded private ICS without raw IDs or Android calls', async () => {
  const a = app({ android: false });
  a.data.homework.Homeworks = [{ ...hw, Content: 'Škola, Z; ' + 'č'.repeat(90) + '\r\nBEGIN:VEVENT' }];
  await tick();
  a.buttons['Stáhnout .ics']();
  const file = await a.download;
  assert.deepEqual(a.actions, []);
  assert.doesNotMatch(file, /student-a|private-id/);
  assert.ok(file.split('\r\n').every(line => Buffer.byteLength(line) <= 75));
  assert.match(file, /DTSTART:20260330T062000Z/);
  assert.match(file, /DTSTART;VALUE=DATE:20260330\r\nDTEND;VALUE=DATE:20260331/);
  assert.match(file, /Škola\\, Z\\;/);
  assert.equal(file.match(/\r\nBEGIN:VEVENT/g).length, 5);
});
