'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const view = readFileSync(join(__dirname, '../assets/js/views/teacher-stats.js'), 'utf8');

function marks(year, rows) {
  return { SchoolYear: year, SemesterId: '1', Subjects: [{ Subject: { Id: 'S', Name: 'Math' },
    Marks: rows.map((r, i) => ({ Id: `item-${i}`, TeacherId: 'T', ...r })) }] };
}

function render(current, { archive = [], role = 'student', rights = true, mods = ['teacherStats', 'schoolRecords'], stored = [], deferred } = {}) {
  const fields = {}, buttons = {}, selectors = {}, listeners = {}, out = { writes: [], reads: 0 };
  function h(tag, attrs, ...children) {
    return { tag, ...attrs, append(...cs) { children.push(...cs); }, prepend(c) { children.unshift(c); },
      replaceChildren(...cs) { children = cs; },
      get text() { return children.flat().map(c => c?.text ?? c).join(' '); } };
  }
  const BK = out.BK = {
    lang: 'en', I18N_DICT: {}, session: 1, profile: { id: 'local' }, Q: { marks: {} },
    t: (s, v) => (BK.I18N_DICT[s]?.en || s).replace(/\{(\w+)\}/g, (_, key) => v[key]),
    mod: id => !mods.includes('safeMode') && mods.includes(id),
    user: { isStudent: () => role === 'student', isParent: () => role === 'parent',
      hasRight: (_, right) => rights && right === 'ShowMarks', settingModule: () => ({}) },
    mods: { add(id, group, title, description, draw) { out.render = draw; },
      get() { out.reads++; return stored; }, async put(id, data) { out.writes.push({ id, data }); return true; } },
    events: { on(key, cb) { listeners[key] = cb; }, off(key) { delete listeners[key]; } },
    schoolRecords: { markSets: () => archive }, gradeMath: { numeric: s => s === '1-' ? 1.5 : /^[1-5]$/.test(s) ? +s : null },
    util: { h, parseDay: s => new Date(s), isoDate: d => Number.isFinite(+d) ? d.toISOString().slice(0, 10) : '',
      schoolYear: s => +s.slice(0, 4) - (+s.slice(5, 7) < 7 ? 1 : 0) },
    load(spec, cb) { out.update = cb; if (!deferred) cb(current); },
    ui: { section: s => h('h3', null, BK.t(s)), empty: (_, msg) => h('p', null, msg), toast() {}, dialog: async () => true,
      field(o) { let value = o.value; return fields[o.label] = { el: h('div'), input: {}, focus() {},
        value(v) { if (v !== undefined) value = v; return value; }, setError(s) { this.error = s; } }; },
      select(o) { selectors[o.label] = o; return { el: h('select') }; },
      button(o) { buttons[o.label] = o.onClick; return h('button'); } }
  };
  vm.runInNewContext(view, { window: { BK } });
  out.root = h('div');
  out.close = out.render(out.root);
  out.select = (k, name) => { const s = selectors[k]; s.onChange(s.options.find(o => o.label === name).value); };
  out.add = async (rows, scope = 'T · Math') => {
    out.select('Rozsah souhrnu', scope);
    const field = fields['Řádky souhrnu'];
    field.value(rows); field.error = '';
    buttons.Uložit();
    await Promise.resolve();
    return field.error;
  };
  Object.assign(out, { fields, buttons, listeners });
  return out;
}

test('personal means, population spread and leave-one-out flags use each available mark once', () => {
  const current = marks('2025/26', [
    { MarkText: '1', IsLate: true, LatePenaltyApplied: true, TestDate: '2025-10-02', GradePublishedDate: '2025-10-05' },
    { MarkText: '1', IsLate: true, LatePenaltyApplied: false, MarkDate: '2025-10-10', EditDate: '2025-10-20' },
    { MarkText: '1', IsLate: true }, { MarkText: '1' }, { MarkText: '5', ClassRankText: '5./24' },
    { MarkText: 'N' }, { PointsText: '8/4', IsPoints: true }, { PointsText: '8/10', IsPoints: true }
  ]);
  const app = render(current, { role: 'parent', archive: [current, marks(2024, [{ MarkText: '1-' }])] });
  assert.match(app.root.text, /2024\/25 · 1\.50/);
  app.select('Školní rok', '2025/26');
  assert.match(app.root.text, /1\.80 · σ 1\.60 · n 5/);
  assert.match(app.root.text, /1: 4 · 2: 0 · 3: 0 · 4: 0 · 5: 1/);
  assert.match(app.root.text, /Outlier \+4\.00/);
  assert.match(app.root.text, /5\/24/);
  assert.match(app.root.text, /80\.00% · σ 0\.00 · n 1/);
  assert.match(app.root.text, /Late penalties 1\/2 · 50\.00%/);
  assert.match(app.root.text, /Days to publication 3\.00 · n 1/);
  assert.doesNotMatch(app.root.text, /Percentile|2024\/25/);
});

test('same-test counts use midpoint ties, suppress small sensitive cells and flag a class outlier', async () => {
  const app = render(marks(2025, [
    { MarkText: '3', Caption: 'Private caption', MarkDate: '2025-10-12', ClassRankText: '7./20' },
    { MarkText: '5', MarkDate: '2025-10-13' }
  ]));
  const rows = ['2025-10-12 M 20 1 2,4,6,6,2 5/10 2 6 16 2025-10-15',
    '2025-10-13 M 20 1 19,0,0,0,1 - - - - 2025-10-20'];
  assert.equal(await app.add([app.fields['Sloupce ke zkopírování'].value(), ...rows].join('\n')), '');
  assert.match(app.root.text, /Better 6 · tied including me 6 · worse 8/);
  assert.match(app.root.text, /Percentile \(half credit for ties\) 55\.00/);
  assert.match(app.root.text, /Difference from mean -0\.10/);
  assert.match(app.root.text, /Outlier \+3\.80/);
  assert.match(app.root.text, /Modified conditions 6\/20/);
  assert.match(app.root.text, /Days to publication 5\.00 · n 2/);
  assert.deepEqual(JSON.parse(JSON.stringify(app.writes[0])), { id: 'teacherStats', data: [
    { teacher: 'T', subject: 'S', line: '2025-10-12 M 20 1 2,4,6,6,2 5/10 - 6 - 2025-10-15' },
    { teacher: 'T', subject: 'S', line: rows[1] }
  ] });
  const again = render(marks(2025, [{ MarkText: '3', MarkDate: '2025-10-12' }, { MarkText: '4', MarkDate: '2025-10-12' }]),
    { stored: app.writes[0].data });
  assert.doesNotMatch(again.root.text, /Percentile/);
  assert.match(again.root.text, /No unambiguous match/);
});

test('different point scales normalize within a series, annual comparisons keep scopes separate', async () => {
  const app = render(marks(2025, [{ MarkText: '1' }, { MarkText: '4', TeacherId: 'B' }]));
  assert.equal(await app.add(['2024-09-11 A 10 2 2:5,5,0', '2025-09-12 A 10 2 4:0,0,10,0,0',
    '2024 ALL 10 - 0,0,10,0,0', '2025 ALL 10 - 0,10,0,0,0', '2025 A 10 - 10,0,0,0,0', '2025 B 10 - 0,0,10,0,0'].join('\n')), '');
  assert.equal(await app.add('2024 ALL 10 - 10,0,0,0,0\n2025 ALL 10 - 0,0,0,0,10', 'School by subject · Math'), '');
  assert.match(app.root.text, /Δ \+25\.00/);
  assert.match(app.root.text, /Range of class means 1\.00 … 3\.00/);
  assert.match(app.root.text, /Δ -1\.00 · better grades \(inflation\)/);
  assert.match(app.root.text, /Δ \+4\.00 · worse grades \(deflation\)/);
  app.select('Učitel', 'B');
  assert.doesNotMatch(app.root.text, /Reports you supplied|inflation|Test series/);
});

test('no partial import of invalid dates, names, small cohorts, conflicting counts or duplicate reports', async () => {
  const app = render(marks(2025, [{ MarkText: '1' }]));
  const valid = '2025 ALL 10 - 1,1,1,2,5';
  for (const bad of [valid, '2025 Alice 10 - 1,1,1,2,5', '2025 A 9 - 0,0,0,0,12', '2025 A 10 - 1,1,1,1,5',
    '2025-11-31 A 10 3 1,1,1,2,5', '2025-09-01 A 10 3 1,1,1,2,6', '2025 A 10 - 0,0,10,0,0 11/10',
    '2025 A 10 - 0,0,10,0,0 - 11', '2025-09-01 A 10 1 4:0,0,0,10', '2025-09-01 A 10 1 1,1,1,2,5 - - - - 2025-08-31']) {
    assert.match(await app.add(valid + '\n' + bad), /Check row 2/);
  }
  assert.deepEqual(app.writes, []);
});

test('blocked roles, privacy and stale callbacks cannot read, reveal or modify reports', async () => {
  const current = marks(2025, [{ MarkText: '2', Caption: 'Private' }]);
  for (const options of [{ role: 'teacher' }, { rights: false }, { mods: [] }, { mods: ['teacherStats', 'privacy'] }, { mods: ['teacherStats', 'safeMode'] }]) {
    const app = render(current, options);
    assert.equal(app.reads, 0);
    assert.equal(app.update, undefined);
  }
  const stale = render(current, { deferred: true });
  stale.BK.session++;
  stale.update(current);
  assert.doesNotMatch(stale.root.text, /Private/);
  const mods = ['teacherStats'], app = render(current, { mods });
  assert.match(app.root.text, /Private/);
  mods.push('privacy');
  app.listeners.setting({ key: 'mod.privacy' });
  await app.add('2025 ALL 10 - 1,1,1,2,5');
  assert.doesNotMatch(app.root.text, /Private/);
  assert.deepEqual(app.writes, []);
});
