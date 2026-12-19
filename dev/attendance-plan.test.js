'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const source = readFileSync(join(__dirname, '../assets/js/views/absence.js'), 'utf8');

function plan({ row = {}, days = [], archive = [], book = {}, mods = ['absenceCalculator', 'schoolRecords'], role = 'student', rights = ['ShowAbsence', 'ShowAbsencePercentage'], delayed = false } = {}) {
  const controls = {}, output = [];
  let render, history, load, reads = 0;
  function h(tag, props, ...children) {
    const el = { ...props, appendChild(c) { children.push(c); }, append(...cs) { children.push(...cs); },
      set textContent(s) { children = [s]; }, get text() { return children.flat().map(c => c?.text ?? c).join(''); } };
    if (el.ontoggle) history = el;
    if (el.class === 'abs-projection') output.push(el);
    return el;
  }
  function input(o) {
    let value = o.value;
    return controls[o.label] = { el: h(), value(v) { if (v !== undefined) value = v; return value; },
      setError(e) { this.error = e; }, set(v) { value = v; (o.onChange || o.onInput)(v); } };
  }
  const BK = {
    session: 1, profile: { id: 'local' }, setting: (_, fallback) => fallback, mod: id => mods.includes(id), route() {}, Q: { absence: {} },
    user: { data: { EnabledModules: [] }, role: () => role, hasRight: (_, right) => rights.includes(right), settingModule: k => k === 'ClassBook' ? book : {} },
    mods: { add(id, group, title, description, draw) { render = draw; } },
    schoolRecords: { attendance() { reads++; return archive; } },
    t: (s, vars) => s.replace(/\{(\w+)\}/g, (_, key) => vars[key]),
    util: { h, parseDay: s => new Date(s), today: () => new Date('2026-09-10'), isoDate: d => d.toISOString().slice(0, 10), fmtDate: s => s, fmtDateTime: ts => 'saved:' + ts },
    ui: { card: children => h('div', null, children), button: () => h(), empty: (_, msg) => h('p', null, msg), field: input, select: input },
    load(spec, show) { load = () => show({ AbsencesPerSubject: [{ SubjectName: 'Math', Base: 1, LessonsCount: 7, PercentageThreshold: '0,25', ...row }], Absences: days }, { ts: Date.parse('2026-09-10') }); if (!delayed) load(); }
  };
  vm.runInNewContext(source, { window: { BK } });
  const root = h();
  render(root);
  return { root, controls, output, BK, load, reads: () => reads, history() { history.open = true; history.ontoggle(); return history.text; } };
}

test('immediate and period allowances use distinct denominators and respect equality', () => {
  const { controls: f, output: [now, end, impact] } = plan();
  assert.match(now.text, /odteď < 25 %0.*odteď ≤ 25 %1/);
  f['Zbývající školní dny'].set('3');
  f['Zbývající hodiny předmětu'].set('5');
  assert.match(end.text, /vynechat < 25 %1.*vynechat ≤ 25 %2/);
  f['Další zameškané hodiny'].set('1');
  assert.equal(impact.text, '');
  f['Pravidlo školy'].set('strict');
  f['Dopad na výslednou známku'].set('penalty');
  f['Známka bez postihu'].set('2');
  f['Zhoršení o stupně'].set('2');
  assert.match(impact.text, /AktuálněBez postihu.*Po změně2 → 4.*Do konce obdobíBez postihu/);
  f['Pravidlo školy'].set('inclusive');
  assert.doesNotMatch(impact.text, /→/);
  f['Další zameškané hodiny'].set('6');
  assert.match(end.text, /přesahuje/);
  assert.equal(impact.text, '');
});

test('daily planning requires day counts, respects the current calendar and cannot invent lessons', () => {
  const book = { AbsenceCalculationType: 'Days', AbsenceCalculationPeriod: [{ From: '2026-09-01', To: '2026-09-11' }] };
  const { controls: f, output: [now, end] } = plan({ book });
  assert.doesNotMatch(now.text, /1 \/ 7/);
  f['Zameškané dny'].set('3');
  f['Dny výuky celkem'].set('8');
  f['Zbývající školní dny'].set('3');
  f['Zbývající dny předmětu'].set('2');
  assert.match(end.text, /Zkontrolujte/);
  f['Zbývající školní dny'].set('2');
  assert.match(end.text, /Ani při plné účasti/);
  f['Zbývající dny předmětu'].set('3');
  assert.match(end.text, /Zkontrolujte/);
  book.AbsenceCalculationPeriod[0].To = '2026-09-09';
  assert.match(plan({ book }).root.text, /Mimo období/);
});

test('invalid school inputs do not produce a window and 100% is not a finite limit', () => {
  for (const row of [{ Base: '' }, { LessonsCount: -1 }, { PercentageThreshold: true }, { PercentageThreshold: 'none' }]) {
    assert.doesNotMatch(plan({ row }).root.text, /odteď/);
  }
  assert.match(plan({ row: { PercentageThreshold: 100 } }).root.text, /Bez omezení procentem/);
});

test('history uses calendar dates, preserves reason changes and ignores duplicates and malformed dates', () => {
  const old = { Date: '2026-09-01T00:00:00+02:00', Missed: 2, Reason: 'old' };
  const archive = [old, old, { ...old, Reason: 'revised' }].map((item, i) => ({ ts: i + 1, data: { Absences: [item] } }));
  const r = plan({ archive, days: [{ Date: '2026-09-01', Ok: 2, Reason: 'approved' }, { Date: '2026-02-31', Ok: 1, Reason: 'bad' }] });
  assert.equal(r.reads(), 0);
  const text = r.history();
  assert.match(text, /2026-09-01 · Změněno.*saved:1.*Neomluvená absence: 2.*old.*saved:3.*revised.*Aktuálně.*Omluvená absence: 2.*approved/);
  assert.doesNotMatch(text, /saved:2|bad/);
  const disabled = plan({ archive, mods: ['absenceCalculator'] });
  assert.match(disabled.history(), /zapněte Školní záznamy/);
  assert.equal(disabled.reads(), 0);
});

test('privacy, missing rights, teachers and delayed profile switches cannot expose plans or archives', () => {
  for (const options of [{ mods: ['privacy', 'absenceCalculator'] }, { rights: [] }, { role: 'teacher' }]) {
    assert.match(plan(options).root.text, /Skryto|oprávnění/);
  }
  const r = plan({ delayed: true });
  r.BK.profile.id = 'other';
  r.load();
  assert.doesNotMatch(r.root.text, /Kalkulačka|Historie/);
  const stale = plan({ days: [{ Date: '2026-09-01', Ok: 1, Reason: 'private' }] });
  stale.BK.session++;
  assert.doesNotMatch(stale.history(), /private/);
  assert.equal(stale.reads(), 0);
});
