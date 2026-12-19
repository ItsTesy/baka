'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const view = readFileSync(join(__dirname, '../assets/js/views/marks.js'), 'utf8');
const absence = readFileSync(join(__dirname, '../assets/js/views/absence.js'), 'utf8');
const noop = () => {};

function render(marks, { mods = [], rights = ['ShowMarks'], pointsOnly = false, tab = 'by-subject', attendance, subjects,
  role = 'student', finals, term, delayFinal, style = 'modern', profile = 'student', storage = new Map(), seen = [],
  doubleTap, teacherAlias, peek } = {}) {
  const nodes = [], routes = {}, details = {}, listeners = {}, output = { fields: {}, buttons: {}, epoch: 0, token: 1 };
  function h(tag, attrs, ...children) {
    const el = { ...attrs, tag, classList: { add: noop, remove: noop }, dataset: {},
      appendChild(c) { children.push(c); }, append(...cs) { children.push(...cs); },
      setAttribute(k, v) { el[k] = v; },
      set textContent(v) { children = [v]; },
      get text() { return children.flat().map(c => c?.text ?? c).join(''); } };
    nodes.push(el);
    return el;
  }
  const marksData = { Subjects: subjects || [{ Subject: { Id: 'M', Name: 'Math' }, AverageText: '3,10', PointsOnly: pointsOnly, Marks: marks }] };
  Object.assign(marksData, term);
  const BK = {
    route(key, def) { routes[key] = def.render; }, mod: id => !mods.includes('safeMode') && mods.includes(id),
    session: 1, router: { token: () => output.token }, profile: { id: profile }, doubleTap, teacherAlias,
    events: {
      on(key, cb) { (listeners[key] ||= new Set()).add(cb); },
      off(key, cb) { listeners[key].delete(cb); },
      emit(key, data) { listeners[key]?.forEach(cb => cb(data)); }
    },
    mods: {
      add(id, group, title, description, draw) { details[id] = draw; },
      get: (key, fallback) => storage.get(profile + '.' + key) ?? fallback,
      epoch: () => String(output.epoch),
      async put(key, data) { storage.set(profile + '.' + key, data); return true; }
    },
    user: { data: { Students: [{ FullName: 'Test Student' }] }, module: () => ({ Rights: rights }),
      isStudent: () => role === 'student', isParent: () => role === 'parent', isTeacher: () => role === 'teacher',
      hasRight: (_, right) => rights.includes(right), settingModule: () => ({ RequiredClassificationConfirmation: true }) },
    maskedName: () => 'Account 1', t: (s, v) => s.replace(/\{(\w+)\}/g, (_, key) => v[key]),
    setting: (key, fallback) => key === 'marks.seen' ? seen : fallback,
    setSetting(key, value) { if (key === 'marks.seen') output.badge = seen = value; },
    Q: { marks: { path: '/api/3/marks' }, marksFinal: { path: '/api/3/marks/final' }, absence: {} },
    util: { h, fmtDate: s => s, fmtDateTime: ts => 'time:' + ts, schoolYear: () => 2026,
      parseDay: s => /^\d{4}-\d\d-\d\d$/.test(s) ? new Date(s) : null, isoDate: d => d.toISOString().slice(0, 10),
      mondayOf(s) { const d = new Date(s); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d; } },
    uiStyle: { current: () => style },
    api: { peek, post: (_, payload) => new Promise(resolve => { output.prediction = { payload, resolve }; }) },
    load(spec, show) {
      if (spec === BK.Q.marksFinal) {
        output.finalResponse = () => show({ CertificateTerms: finals });
        if (!delayFinal) output.finalResponse();
      } else {
        if (spec === BK.Q.marks) output.refresh = data => show(data, { fresh: true });
        show(spec === BK.Q.marks ? marksData : attendance);
      }
    },
    ui: { card: (children, o) => h('div', { class: o.cls, onClick: o.onClick }, children), icon: h, tag: h,
      tabs: () => ({ el: h() }), setTabs: noop, toggle: () => ({ el: h() }), section: h,
      button(o) { output.buttons[o.label] = o.onClick; if (o.label === 'Podepsat známky') output.sign = o.onClick; return h(); },
      field(o) {
        let v = o.value;
        return output.fields[o.label] = { el: h(), focus: noop, setError(s) { this.error = s; },
          value(x) { if (x != null) v = x; return v; }, type(x) { v = x; o.onInput?.(x); } };
      },
      select(o) {
        let v = o.value;
        (output.selects ||= {})[o.label] = output.choose = x => { v = x; o.onChange(x); };
        return { el: h(), value: () => v };
      },
      setActions: noop, text: s => h('span', null, s), empty: (_, msg) => h('p', null, msg), dialog: async () => true,
      async confirmWrite(o) { output.summary = o.summary; },
      sheet(o) { output.title = o.title; output.detail = o.content.map(c => c?.text).join(''); return o; } }
  };
  const context = { window: { BK }, document: { createElementNS: (namespaceURI, tag) => h(tag, { namespaceURI }) } };
  vm.runInNewContext(view, context);
  vm.runInNewContext(absence, context);
  output.math = BK.gradeMath;
  output.hidden = BK.gradeHidden;
  output.enableSpoilers = () => {
    mods.push('gradeSpoilers');
    BK.events.emit('setting', { key: 'mod.gradeSpoilers', value: true });
  };
  output.root = h();
  routes[attendance ? '#/absence' : '#/znamky'](output.root, {}, { tab });
  output.find = cls => nodes.filter(n => n.class?.split(' ').includes(cls));
  output.detailView = id => { const el = h(); details[id](el); return el; };
  output.response = (ts, data, overrides) => BK.events.emit('response',
    { method: 'GET', path: BK.Q.marks.path, pid: profile, body: '', ts, data, ...overrides });
  output.changeSession = () => { BK.session++; };
  return output;
}

test('local average keeps the school value and weights only supported numeric marks', () => {
  const marks = [
    { MarkText: '1-', Weight: '2' }, { MarkText: '2,5' }, { MarkText: '3−', Weight: null },
    { MarkText: '5', Weight: 0 }, { MarkText: '5', Weight: '0' }, { MarkText: '5', Weight: -1 },
    { MarkText: '5', Weight: 'invalid' }, { MarkText: '5', Weight: 'Infinity' }, { MarkText: '5', IsPoints: true },
    { MarkText: '2/5' }, { MarkText: 'N' }, { MarkText: 'constructor' }, { VerbalEvaluation: 'Good' }
  ];
  const result = render(marks, { mods: ['weightedAverage'] });
  assert.equal(result.find('zn-stat')[0].text, 'Školní průměr:3,10');
  assert.equal(result.find('zn-weighted')[0].text, 'Průměr v aplikaci:2,25');
  assert.equal(result.find('zn-val')[0].style.color, render(marks).find('zn-val')[0].style.color);
});

test('point prediction rejects truncated maxima, accepts Czech decimals and weights the local fallback', async () => {
  const r = render([{ MarkText: '7', MaxPoints: 10, Weight: '2' }], {
    rights: ['ShowMarks', 'PredictMarks'], tab: 'predictor', pointsOnly: true
  });
  r.fields.Body.type('2,5');
  r.fields.Max.type('5,1');
  r.buttons['Přidat body']();
  assert.match(r.root.text, /Zadejte body a maximum/);
  assert.equal(r.prediction, undefined);
  r.fields.Max.type('5');
  r.buttons['Přidat body']();
  assert.equal(r.prediction.payload[0].MarkText, '2.5');
  r.fields.Body.type('3,5');
  r.prediction.resolve({ data: null });
  await Promise.resolve();
  assert.match(r.root.text, /66,00 %/);
  assert.equal(r.fields.Body.value(), '3,5');
});

test('weight 10 reaches the school predictor and the local points calculation', async () => {
  for (const style of ['classic', 'modern']) {
    const r = render([{ MarkText: '7', MaxPoints: 10, Weight: 2 }], {
      rights: ['ShowMarks', 'PredictMarks'], tab: 'predictor', pointsOnly: true, style
    });
    r.fields.Body.type('2,5');
    r.fields.Max.type('5');
    r.find(style === 'classic' ? 'zn-chip' : 'seg-btn').find(b => b.text === '10').onclick();
    r.buttons['Přidat body']();
    assert.equal(r.prediction.payload[0].Weight, 10);
    r.prediction.resolve({ data: null });
    await Promise.resolve();
    assert.match(r.root.text, /55,71 %/);
  }
});

test('no local average without the right, numeric marks, or positive weights', () => {
  const mods = ['weightedAverage'];
  const marks = [{ MarkText: '2' }];
  assert.equal(render(marks, { mods, rights: ['ShowFinalMarks'] }).find('zn-weighted').length, 0);
  assert.equal(render(marks, { mods, pointsOnly: true }).find('zn-weighted').length, 0);
  assert.equal(render([{ MarkText: '2', Weight: 0 }, { MarkText: 'S' }], { mods }).find('zn-weighted').length, 0);
});

test('colors distinguish grades, retain half-step text and carry through to details independently', () => {
  const marks = ['1', '2', '3', '4', '5', '2-'].map(MarkText => ({ MarkText }));
  const stock = render(marks).find('zn-val');
  const output = render(marks, { mods: ['gradeColors'] });
  const chips = output.find('zn-val');
  chips.forEach((chip, i) => assert.notEqual(chip.style.color, stock[i].style.color));
  assert.equal(new Set(chips.slice(0, 5).map(c => c.style.color)).size, 5);
  assert.equal(chips[5].text, '2-');
  assert.equal(output.find('zn-weighted').length, 0);
  output.find('zn-shead')[0].onclick();
  output.find('zn-mrow')[5].onclick();
  assert.equal(output.find('big')[0].style.color, chips[5].style.color);
});

test('new marks never enter previews, colors, totals, study tools or signing until explicitly revealed', () => {
  const old = { Id: 'old', MarkText: '2', Caption: 'Known' };
  const secret = { Id: 'new', IsNew: true, MarkText: '5', PointsText: '13/47', IsPoints: true, CalculatedMarkText: '5',
    VerbalEvaluation: 'Private feedback', Theme: 'Private theme', ClassRankText: '29/32', MarkConfirmationState: 'Unconfirmed',
    TeacherId: 't', TeacherName: 'Official', Caption: 'Private caption' };
  const subjects = [{ Subject: { Id: 'M', Name: 'Math' }, AverageText: '3,73', TemporaryMark: 'Private interim',
    TemporaryMarkNote: 'Private note', SubjectNote: 'Private summary', Marks: [secret, old] }];
  const mods = ['gradeSpoilers', 'weightedAverage', 'gradeImpact', 'subjectGoals', 'gradeGraphs', 'gradeLab', 'gradeColors'];
  const options = { subjects, mods, rights: ['ShowMarks', 'PredictMarks', 'CanConfirmClassification'],
    teacherAlias: id => id === 't' ? { name: 'Local' } : null,
    doubleTap: (kind, open) => () => { throw new Error('reveal must not wait for a second tap'); } };
  const leaks = /Private|3,73|13\/47|29\/32|Official|Local|Vážený průměr|První známka/;
  for (const style of ['modern', 'classic']) {
    for (const tab of ['by-subject', 'by-date']) {
      const r = render([], { ...options, style, tab });
      assert.doesNotMatch(r.root.text, leaks);
      if (tab === 'by-subject') r.find('zn-shead')[0].onclick();
      assert.match(r.root.text, /Odhalit známku/);
      assert.match(r.root.text, /Known/);
      assert.doesNotMatch(r.root.text, leaks);
      assert.ok(r.find('zn-val').every(v => v.text === '2' && !v['aria-label']));
      assert.equal(r.sign, undefined);
      assert.equal(r.hidden('M'), true);
      const badge = r.badge;
      if (tab === 'by-subject') r.find('zn-mrow')[0].onclick();
      else r.find('zn-dc')[0].onClick();
      assert.match(r.detail, /13\/47/);
      assert.match(r.detail, /Private feedback/);
      assert.match(r.detail, /Local/);
      assert.doesNotMatch(r.detail, /Official/);
      assert.equal(secret.TeacherName, 'Official');
      assert.equal(r.hidden('M'), false);
      assert.equal(r.badge, badge);
      if (tab === 'by-subject') assert.match(r.root.text, /3,73/);
      else assert.equal(typeof r.sign, 'function');
    }
  }
  const r = render([], { ...options, tab: 'predictor' });
  assert.doesNotMatch(r.root.text, leaks);
  assert.match(r.root.text, /odhalte skryté známky/);
  for (const id of ['gradeImpact', 'gradeGraphs', 'subjectGoals', 'gradeLab']) {
    const panel = r.detailView(id);
    assert.doesNotMatch(panel.text, leaks);
    assert.match(panel.text, /odhalte skryté známky/);
  }
});

test('spoilers distinguish seen marks, newly arriving IDs, subjects and profiles across refresh and toggles', () => {
  const old = { Id: 31, IsNew: true, MarkText: '1' }, fresh = { Id: 'x', IsNew: true, MarkText: '4' };
  const later = { Id: 'y', IsNew: false, MarkText: '5' };
  const options = { tab: 'by-date', mods: ['gradeSpoilers'], storage: new Map(), seen: [31] };
  const r = render([old, fresh], options);
  assert.deepEqual(r.find('zn-val').map(m => m.text), ['1']);
  const before = r.find('zn-dc')[1];
  r.refresh({ Subjects: [{ Subject: { Id: 'M' }, Marks: [{ ...fresh, IsNew: false }, later] }] });
  before.onClick();
  assert.equal(r.detail, undefined);
  assert.equal(r.hidden('M', fresh), true);
  assert.equal(r.hidden('M', later), true);
  r.find('zn-dc').at(-2).onClick();
  const reopened = render([fresh, later], { ...options, seen: ['x', 'y'] });
  assert.deepEqual(reopened.find('zn-val').map(m => m.text), ['4']);
  assert.equal(reopened.hidden('F', fresh), true);
  reopened.refresh({ Subjects: ['M', 'F'].map(Id => ({ Subject: { Id }, Marks: [fresh] })) });
  assert.equal(reopened.hidden('M', fresh), false);
  assert.equal(reopened.hidden('F', fresh), true);
  const paused = render([fresh, later], { ...options, mods: ['safeMode', 'gradeSpoilers'] });
  assert.deepEqual(paused.find('zn-val').map(m => m.text), ['4', '5']);
  assert.equal(render([fresh, later], { ...options, mods: [] }).hidden('M'), false);
  assert.equal(render([fresh, later], options).hidden('M', later), true);
  assert.equal(render([fresh], { ...options, profile: 'second' }).hidden('M', fresh), true);
  for (const change of [r => r.changeSession(), r => r.token++]) {
    const stale = render([later], options);
    change(stale);
    stale.find('zn-dc')[0].onClick();
    assert.equal(stale.detail, undefined);
    assert.equal(stale.hidden('M', later), true);
  }
});

test('enabling spoilers uses cached IDs, not mark badges, and stale account reads cannot seed a baseline', async () => {
  const old = { Id: 'existing', MarkText: '2' }, extra = { Id: 'later', MarkText: '5' };
  const data = (...Marks) => ({ Subjects: [{ Subject: { Id: 'M' }, Marks }] });
  for (const stale of [false, true]) {
    const r = render([old], { peek: async () => ({ data: data(old) }) });
    r.enableSpoilers();
    if (stale) r.changeSession();
    await new Promise(resolve => setImmediate(resolve));
    r.response(1, data(old, extra), { pid: 'someone else' });
    r.response(2, data(old, extra));
    assert.equal(r.hidden('M', old), false);
    assert.equal(r.hidden('M', extra), !stale);
    assert.equal(r.badge, undefined);
  }
  for (const opts of [{ rights: ['ShowFinalMarks'] }, { role: 'teacher' }]) {
    const r = render([{ ...old, IsNew: true }], { ...opts, mods: ['gradeSpoilers'] });
    assert.equal(r.hidden('M'), false);
    assert.match(r.detailView('gradeSpoilers').text, /dostupná/);
  }
});

test('grade gestures show only this mark’s impact or history, and history withholds hidden changes', () => {
  const a = { Id: 'a', MarkText: '2', MarkDate: '2026-09-10' }, b = { Id: 'b', MarkText: '1', MarkDate: '2026-09-09' };
  const c = { Id: 'c', IsNew: true, MarkText: '5', Caption: 'Secret' };
  const data = (...Marks) => ({ Subjects: [{ Subject: { Id: 'M', Name: 'Math' }, Marks }] });
  function doubleTap(kind, single, actions) {
    return action => (kind === 'grade' && actions[action] || single)();
  }
  const r = render([a, b], { mods: ['gradeImpact', 'gradeLogger', 'gradeSpoilers'], doubleTap, tab: 'by-date' });
  r.response(1, data(a, b));
  r.response(2, data({ ...a, Caption: 'Only this change' }, { ...b, Caption: 'Other change' }, c));
  assert.doesNotMatch(r.detailView('gradeLogger').text, /Secret/);
  const click = r.find('zn-dc')[0].onClick;
  click('impact');
  assert.match(r.detail, /1,00 → 1,50/);
  click('history');
  assert.match(r.detail, /Only this change/);
  assert.doesNotMatch(r.detail, /Other change|Secret/);
  const off = render([a, b], { doubleTap, tab: 'by-date' });
  for (const action of ['history', 'impact']) {
    off.find('zn-dc')[0].onClick(action);
    assert.equal(off.title, 'Známka');
  }
});

test('privacy masks the signing preview and hides the signer without changing the record', () => {
  const marks = [{ Id: '1', MarkText: '2', MarkConfirmationState: 'Unconfirmed', Caption: 'Test', TypeNote: ' test ' },
    { Id: '2', MarkText: '3', ConfirmedWhen: '2026-02-01', ConfirmedBy: 'Test Student' }];
  for (const privacy of [true, false]) {
    const output = render(marks, { mods: privacy ? ['privacy'] : [], tab: 'by-date', rights: ['ShowMarks', 'CanConfirmClassification'] });
    assert.equal(output.find('zn-type').length, 0);
    assert.equal(output.find('zn-sign-scope')[0].text, (privacy ? 'Account 1' : 'Test Student') + 'Nepodepsané známky: 1');
    output.sign();
    assert.equal(output.summary[0][1], privacy ? 'Account 1' : 'Test Student');
    output.find('zn-dc')[1].onClick();
    assert.equal(output.detail.includes('Test Student'), !privacy);
    assert.match(output.detail, /2026-02-01/);
  }
});

test('chronological impact and end-of-day trend ignore points, invalid weights and nonnumeric marks', () => {
  const marks = [
    { MarkDate: '2026-09-10', MarkText: '3-', Weight: '2' },
    { MarkDate: '2026-09-01', MarkText: '1', Weight: 1 },
    { MarkDate: '2026-09-05', MarkText: '5', Weight: 0 },
    { MarkDate: '2026-09-06', MarkText: 'N' },
    { MarkDate: '2026-09-07', MarkText: '4', IsPoints: true },
    { MarkDate: '2026-09-01', MarkText: '2', Weight: 1, EditDate: '2026-09-01T10:00' }
  ];
  const output = render(marks, { mods: ['gradeGraphs', 'gradeImpact'], tab: 'by-date' });
  assert.deepEqual(output.find('zn-impact').map(n => n.text), [
    'Vážený průměr: 1,50 → 2,50 +1,00', 'Vážený průměr: 1,00 → 1,50 +0,50', 'První známka: 1,00'
  ]);
  assert.match(output.detailView('gradeGraphs').text, /2026-09-01: 1,502026-09-10: 2,50/);
  const turn = render(marks.concat({ MarkDate: '2026-09-11', MarkText: '1', Weight: 1 }), { mods: ['gradeGraphs', 'gradeImpact'], tab: 'by-date' });
  assert.equal(turn.find('zn-delta')[0].text, '−0,30');
  turn.detailView('gradeGraphs');
  assert.equal(turn.find('zn-point').length, 3);
  assert.match(turn.find('zn-endpoints')[0].text, /2026-09-10 2,50/);
  const sparse = render(marks.slice(1), { mods: ['gradeGraphs'] });
  sparse.find('zn-shead')[0].onclick();
  assert.match(sparse.root.text, /alespoň ze dvou dnů/);
});

test('targets accept Czech decimals, persist separately, track progress and reject stale edits', () => {
  const subjects = ['M', 'F'].map(Id => ({ Subject: { Id, Name: Id }, Marks: [{ MarkText: '2' }] }));
  const r = render([], { mods: ['subjectGoals'], subjects });
  const el = r.detailView('subjectGoals');
  const enter = value => { r.fields['Cílový průměr'].type(value); r.buttons['Uložit'](); };
  enter('5.1');
  assert.match(r.fields['Cílový průměr'].error, /1 do 5/);
  enter('1,75');
  assert.match(el.text, /Snižte průměr o 0,25 na 1,75/);
  r.choose('F');
  assert.doesNotMatch(el.text, /Snižte průměr/);
  enter('2');
  assert.match(el.text, /Cíl splněn/);
  r.choose('M');
  assert.match(el.text, /1,75/);
  r.buttons['Odebrat']();
  assert.doesNotMatch(el.text, /Snižte průměr/);
  r.changeSession();
  enter('1');
  assert.doesNotMatch(el.text, /Snižte průměr/);
});

test('mark history uses fresh snapshots, not flags, missing rows, truncated data or other scopes', async () => {
  const a = { Id: 'A', MarkText: '3', Weight: 1 }, b = { Id: 'B', MarkText: '2' };
  const data = (...Marks) => ({ Subjects: [{ Subject: { Id: 'M', Name: 'Math' }, Marks }] });
  const r = render([a, b], { mods: ['gradeLogger'] });
  const log = r.detailView('gradeLogger');
  r.response(1, data(a, b));
  r.response(2, data(b, { ...a, IsNew: true, ConfirmedBy: 'Teacher' }));
  r.response(3, data(a), { path: '/api/3/marks?page=1' });
  r.response(4, data(a), { pid: 'other' });
  r.response(5, { ...data(a), HasMore: true });
  r.response(6, data(a, { MarkText: '2' }));
  r.response(7, { Subjects: [] });
  assert.match(log.text, /Zatím žádné změny/);
  r.response(8, data(a, b, { Id: 'C', MarkText: '4' }));
  assert.match(log.text, /Přidáno · MathZjištěno: time:84/);
  r.response(9, data({ ...a, Weight: 2 }, b));
  assert.match(log.text, /Upraveno · MathZjištěno: time:93 · Váha: 2Před úpravou3 · Váha: 1/);
  assert.match(log.text, /Odebráno · MathZjištěno: time:94/);
  r.epoch++;
  r.response(10, data(b));
  r.response(11, { ...data(a), SemesterId: 2 });
  assert.doesNotMatch(log.text, /time:1[01]|Teacher/);
  r.buttons['Vymazat historii']();
  await new Promise(resolve => setImmediate(resolve));
  assert.doesNotMatch(log.text, /Math/);
  r.response(12, data(a, b));
  assert.match(log.text, /Zatím žádné změny/);
});

test('a missing subject and one transient empty list are not grade removals', () => {
  const subject = Id => ({ Subject: { Id, Name: Id }, Marks: [{ Id: 'mark:' + Id, MarkText: '2' }] });
  const a = subject('Math'), b = subject('History');
  const r = render([], { mods: ['gradeLogger'] });
  const log = r.detailView('gradeLogger');
  r.response(1, { Subjects: [a, b] });
  r.response(2, { Subjects: [a] });
  r.response(3, { Subjects: [a, b] });
  const empty = { Subjects: [a, { ...b, Marks: [] }] };
  r.response(4, empty);
  r.response(5, { Subjects: [a, b] });
  r.response(6, empty);
  assert.match(log.text, /Zatím žádné změny/);
  r.response(7, empty);
  assert.match(log.text, /Odebráno · HistoryZjištěno: time:72/);
});

test('history keeps long edits, editor and source time but never attributes a deletion', () => {
  const r = render([], { mods: ['gradeLogger'] });
  const a = { Id: 'a', MarkText: 'S', VerbalEvaluation: 'Good', TeacherName: 'Prior', Caption: 'x'.repeat(90) };
  const b = { Id: 'b', MarkText: '2' };
  const data = (...Marks) => ({ Subjects: [{ Subject: { Id: 'M', Name: 'Math' }, Marks }] });
  r.response(1, data(a, b));
  r.response(2, data({ ...a, VerbalEvaluation: 'Excellent' }, b));
  r.response(3, data({ ...a, VerbalEvaluation: 'Excellent', Caption: a.Caption + 'Y' }, b));
  const edited = { ...a, EditDate: '2026-09-10T12:11:10Z', EditedBy: { FullName: 'Editor' } };
  r.response(4, data(edited, b));
  r.response(6, data(edited, b));
  r.response(5, data(b));
  r.response(7, data(b));
  const log = r.detailView('gradeLogger');
  assert.match(log.text, /Excellent/);
  assert.match(log.text, /x{90}Y/);
  assert.match(log.text, /Čas úpravy ze školy: time:2026-09-10T12:11:10Z · Upravil\(a\): Editor/);
  assert.doesNotMatch(log.text, /time:5/);
  const removed = r.find('zn-change')[0].text;
  assert.match(removed, /Odebráno · MathZjištěno: time:7/);
  assert.doesNotMatch(removed, /Prior|Editor|Čas úpravy/);
});

test('older history stays available beyond 100 changes, repeated missing subjects do not reappear as new', () => {
  const r = render([], { mods: ['gradeLogger'] });
  const subject = Id => ({ Subject: { Id, Name: Id }, Marks: [{ Id, MarkText: '1' }] });
  const a = subject('Math'), b = subject('History');
  r.response(1, { Subjects: [a, b] });
  for (const ts of [2, 3]) r.response(ts, { Subjects: [a] });
  r.response(4, { Subjects: [a, b] });
  for (let ts = 5; ts <= 105; ts++) {
    r.response(ts, { Subjects: [{ ...a, Marks: [{ Id: 'Math', MarkText: ts % 2 ? '2' : '1' }] }, b] });
  }
  const log = r.detailView('gradeLogger');
  r.buttons['Starší změny']();
  r.buttons['Starší změny']();
  assert.match(log.text, /time:512/);
  assert.doesNotMatch(log.text, /Přidáno|Odebráno/);
});

test('grade math works with mods off and returns unrounded numeric totals', () => {
  const { math } = render([]);
  assert.equal(math.numeric('1-'), 1.5);
  assert.equal(math.numeric('6'), null);
  const result = math.weighted([{ MarkText: '1', Weight: 2 }, { MarkText: '2' },
    { MarkText: '5', IsPoints: true }, { MarkText: '5', Weight: '0x10' }, { MarkText: '3', Weight: -1 }]);
  assert.equal(result.value, 4 / 3);
  assert.equal(result.weight, 3);
  assert.equal(result.sum, 4);
  assert.equal(math.weighted([{ MarkText: '1', Weight: 0 }]), null);
});

test('grade lab applies half-up boundaries after weighting and matches only the right final', () => {
  const term = { SchoolYear: '2026/27', SemesterId: '1' };
  const final = { SchoolYear: term.SchoolYear, Semester: 1, Closed: true, FinalMarks: [{ SubjectId: 'M', MarkText: '2' }] };
  const subjects = [{ Subject: { Id: 'M', Name: 'Math' }, AverageText: '2,5', TemporaryMark: '5',
    Marks: [{ MarkText: '3', Weight: '1,5' }] }];
  const r = render([], { mods: ['gradeLab'], rights: ['ShowMarks', 'ShowFinalMarks'], subjects, term,
    finals: [{ ...final, SchoolYear: '2025/26', FinalMarks: [{ SubjectId: 'M', MarkText: '4' }] }, final] });
  const el = r.detailView('gradeLab');
  assert.match(el.text, /Konečná známka školy: 2/);
  assert.match(el.text, /Rozdíl oproti škole: 0,5/);
  r.fields['Zbývající váha celkem'].type('1,5');
  r.fields['Cílový průměr'].type('2');
  r.fields['Odhad dalšího průměru'].type('2');
  assert.match(el.text, /nejvýše 1 \(na setiny\)/);
  assert.match(el.text, /Váš odhad: 2 → ≈ 2,5/);
  r.selects['Zaokrouhlení výsledku'](1);
  assert.match(el.text, /nejvýše 1,99/);
  assert.match(el.text, /nejhůře 1-/);
  assert.match(el.text, /Váš odhad: 2 → 3/);
  assert.match(el.text, /Odhad minus konečná známka: 1/);
  r.fields['Zbývající váha celkem'].type('1e9');
  assert.doesNotMatch(el.text, /Váš odhad|nejvýše|NaN|Infinity/);
});

test('grade lab solves weighted remaining points to the cent, rejects invalid pairs and does not infer a mark', () => {
  const marks = [{ MarkText: '7', MaxPoints: 10, Weight: 2 }, { IsPoints: true, PointsText: '11/10' },
    { IsPoints: true, PointsText: '3/4', MaxPoints: 5 }, { IsPoints: true, PointsText: 'bad/4' }];
  const r = render(marks, { mods: ['gradeLab'], pointsOnly: true });
  const el = r.detailView('gradeLab');
  assert.match(el.text, /Mimo výpočet: 3/);
  assert.match(el.text, /100 × 14 ÷ 20 ≈ 70 %/);
  r.fields['Zbývající maximum'].type('10');
  r.fields['Váha zbývajících bodů'].type('2');
  r.fields['Cíl (%)'].type('80');
  r.fields['Odhad získaných bodů'].type('8,9');
  assert.match(el.text, /alespoň 9 z 10 bodů \(90 %\)/);
  r.selects['Zaokrouhlení výsledku'](1);
  assert.match(el.text, /alespoň 8,9 z 10 bodů \(89 %\)/);
  assert.match(el.text, /Váš odhad: 8,9 → 80 %/);
  r.fields['Cíl (%)'].type('100');
  assert.match(el.text, /nelze dosáhnout/);
  r.fields['Odhad získaných bodů'].type('10,01');
  assert.doesNotMatch(el.text, /Váš odhad|Konečná známka školy|nejhůře|NaN/);
});

test('correlation pairs only shared weeks, skips constant and sparse series', () => {
  const subject = (Id, values) => ({ Subject: { Id, Name: Id }, Marks: values.map((value, i) => ({
    MarkText: String(value), MarkDate: new Date(Date.UTC(2026, 8, 7 + i * 7 + (Id === 'A' ? 0 : 2))).toISOString().slice(0, 10)
  })) });
  const subjects = [subject('A', [1, 2, 3, 4, 5]), subject('B', [5, 4, 3, 2, 1, 5]),
    subject('C', [2, 2, 2, 2, 2]), subject('D', [1, 2, 3, 4])];
  const r = render([], { mods: ['gradeLab'], subjects });
  const el = r.detailView('gradeLab');
  assert.match(el.text, /B · r = -1,00Společné týdny: 5/);
  assert.doesNotMatch(el.text, /[CD] · r =/);
  r.selects['Předmět']('D');
  assert.match(el.text, /alespoň 5 společných týdnů/);
});

test('no lab data for staff or safe mode, no leaked late school final', () => {
  const marks = [{ Id: 'a', MarkText: '3' }];
  for (const opts of [{ role: 'teacher' }, { mods: ['gradeLab', 'gradeLogger', 'safeMode'] }]) {
    const r = render(marks, { mods: ['gradeLab', 'gradeLogger'], ...opts });
    assert.match(r.detailView('gradeLab').text, /dostupná/);
    assert.match(r.detailView('gradeLogger').text, /dostupná/);
    assert.equal(r.find('zn-val')[0].text, '3');
  }
  const r = render(marks, { role: 'parent', mods: ['gradeLab'], rights: ['ShowMarks', 'ShowFinalMarks'],
    term: { SchoolYear: '2026/27', SemesterId: 1 }, delayFinal: true,
    finals: [{ SchoolYear: '2026/27', Semester: 1, FinalMarks: [{ SubjectId: 'M', MarkText: '4' }] }] });
  const el = r.detailView('gradeLab');
  r.changeSession();
  r.finalResponse();
  assert.doesNotMatch(el.text, /Konečná známka školy/);
});

test('absence projection counts new lessons in the denominator and compares unrounded school thresholds', () => {
  const attendance = { PercentageThreshold: 0.25, AbsencesPerSubject: [
    { SubjectName: 'Math', Base: 1, LessonsCount: 7 }, { SubjectName: 'Physics', Base: 0, LessonsCount: 0, PercentageThreshold: 50 }
  ] };
  const r = render([], { mods: ['absenceCalculator'], rights: ['ShowAbsence'], attendance });
  const projection = r.find('abs-projection')[0];
  const missed = r.fields['Další zameškané hodiny'];
  missed.type('1');
  assert.match(projection.text, /2 \/ 8 · 25 %.*Na hranici/);
  missed.type('2');
  assert.match(projection.text, /3 \/ 9 · 33,3 %.*Nad hranicí/);
  r.fields['Další hodiny s účastí'].type('4');
  assert.match(projection.text, /3 \/ 13 · 23,1 %.*Pod hranicí/);
  r.choose(1);
  assert.match(projection.text, /2 \/ 6 · 33,3 %.*50 %/);
  missed.type('-1');
  assert.equal(projection.text, '');
  r.buttons['Vynulovat']();
  assert.match(projection.text, /0 \/ 0/);
  assert.doesNotMatch(projection.text, /NaN|Infinity|Pod hranicí/);
});

test('study mods expose no history, averages or calculations with privacy or missing rights', () => {
  const ids = ['gradeLogger', 'gradeLab', 'gradeGraphs', 'gradeImpact', 'subjectGoals', 'absenceCalculator'];
  for (const privacy of [false, true]) {
    const r = render([{ Id: 'A', MarkText: '3' }], {
      mods: privacy ? ids.concat('privacy') : ids, rights: privacy ? ['ShowMarks', 'ShowAbsence'] : ['ShowFinalMarks']
    });
    r.find('zn-shead')[0].onclick();
    assert.doesNotMatch(r.root.text, /První známka|Graf vyžaduje/);
    for (const id of ids) assert.match(r.detailView(id).text, privacy ? /Skryto/ : /dostupná|oprávnění/);
  }
});
