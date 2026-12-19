'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function editor({ id = 'betterNotifications', privacy = false, oneTime = false, spoilers = false, cache, modules } = {}) {
  const context = vm.createContext({ window: {}, document: { addEventListener() {} } });
  function load(name) {
    vm.runInContext(readFileSync(join(__dirname, '../assets/js/' + name + '.js'), 'utf8'), context, { filename: name });
  }
  load('core'); load('i18n-dict'); load('i18n');
  const BK = context.window.BK;
  BK.uiStyle = { current: () => 'modern' };
  BK.profile = { id: 'alice', name: 'Student {count}', oneTime };
  BK.profiles = [BK.profile];
  BK.settings['mod.' + id] = true;
  BK.settings['mod.privacy'] = privacy;
  BK.settings['mod.gradeSpoilers'] = spoilers;
  BK.user.set({ EnabledModules: modules || ['Marks', 'Homeworks', 'Timetable'].map(Module => ({ Module })) });
  let render, picker, reset, sheet;
  const setting = 'pluginData.' + id + '.alice';
  BK.mods = {
    add(key, group, title, labels, view) { if (key === id) render = view; },
    get(key, fallback) { return BK.setting('pluginData.' + key, fallback); },
    put(key, value) {
      BK.settings['pluginData.' + key + '.' + BK.profile.id] = structuredClone(value);
      return Promise.resolve(true);
    }
  };
  function node(tag, attrs, ...items) {
    const children = items.flat().filter(x => x != null);
    return { tag, ...attrs, children,
      append(...xs) { children.push(...xs); }, appendChild(child) { children.push(child); },
      get textContent() { return children.map(c => c.textContent ?? c).join(''); },
      set textContent(value) { children.length = 0; if (value) children.push(value); },
      find(tag) { return children.flatMap(c => c.tag === tag ? [c] : c.find?.(tag) || []); }
    };
  }
  BK.util.h = node;
  const fields = [];
  BK.ui = {
    card: content => node('card', {}, content), list: rows => node('list', {}, rows), row: o => node('row', o),
    section: label => node('h3', {}, BK.t(label)), toggle: o => ({ el: node('toggle', o) }),
    select(o) { picker = o; return { el: node('select', o) }; }, button(o) { reset = o; return node('button', o); },
    sheet(o) {
      sheet = node('sheet', { close() { this.closed = true; } }, ...o.content, ...o.actions);
      return sheet;
    },
    empty(icon, text) { return node('empty', {}, text); },
    field(o) {
      let value = '', commit;
      const field = { el: node('field'), input: { addEventListener(name, fn) { if (name === 'change') commit = fn; } },
        value(v) { if (v !== undefined) value = v; return value; },
        enter(v) { value = v; o.onInput(value); commit(); }
      };
      fields.push(field);
      return field;
    }
  };
  BK.api.peek = cache || (async (_, path) => ({ data: path.endsWith('marks') ?
    { Subjects: [{ Subject: { Id: 'F2', Name: 'Fyzika' } }] } :
    { Subjects: [{ Id: 'M1', Name: 'Matematika' }, { Id: 'F2', Name: 'Fyzika' }] } }));
  load('views/alerts');
  const root = node('main');
  render(root);
  return { root, fields, picker, reset, BK, get saved() { return BK.settings[setting] ?? {}; },
    get sheet() { return sheet; },
    select(label) { return sheet.find('select').find(s => s.label === label); },
    click(label) { (sheet && !sheet.closed ? sheet : root).find('button').find(b => b.label === label).onClick(); }
  };
}

test('templates preview once, preserve literal braces and keep filters separate by feed', async () => {
  const view = editor();
  await new Promise(setImmediate);
  view.fields[0].enter('{profile}: {count} {title}');
  view.fields[1].enter('<b>{body}</b> {unknown}');
  assert.equal(view.root.find('strong')[0].textContent, 'Student {count}: 1 New mark');
  assert.match(view.root.textContent, /<b>Matematika: 1 \(Zlomky\)<\/b> \{unknown\}/);
  const rows = view.root.find('toggle');
  assert.deepEqual(rows.map(r => r.label), ['Fyzika', 'Matematika']);
  rows[1].onChange(false);
  view.picker.onChange('homework');
  assert.equal(view.fields[0].value(), '');
  assert.ok(view.root.find('toggle').every(r => r.checked));
  view.root.find('toggle')[0].onChange(false);
  view.picker.onChange('marks');
  assert.equal(view.root.find('toggle')[1].checked, false);
  assert.equal(view.fields[0].value(), '{profile}: {count} {title}');
  view.reset.onClick();
  assert.equal(view.root.find('strong')[0].textContent, 'New mark');
  assert.deepEqual(view.saved.marks.muted, ['M1']);
  assert.deepEqual(view.saved.homework.muted, ['F2']);
});

test('privacy hides previews, and a pending cache read cannot update a new session', async () => {
  let reads = 0;
  const cache = async () => { reads++; return { data: { Subjects: [{ Id: 'A', Name: 'Private' }] } }; };
  const hidden = editor({ privacy: true, cache });
  assert.match(hidden.root.textContent, /screenshot mode/);
  assert.equal(reads, 0);
  const view = editor({ cache });
  view.BK.session++;
  await new Promise(setImmediate);
  assert.deepEqual(view.root.find('toggle'), []);
  view.fields[1].enter('Late edit');
  assert.deepEqual(view.saved, {});
});

test('rule editor stores only IDs and thresholds, reorders exceptions and clears incompatible conditions', async () => {
  const view = editor({ id: 'notificationRules', cache: async (_, path) => ({ data: path.endsWith('marks')
    ? { Subjects: [{ Subject: { Id: 'F2', Name: 'Fyzika' }, Marks: [{ TeacherId: 'T7', MarkText: '5' }] }] }
    : { Teachers: [{ Id: 'T7', Name: 'Teacher Seven' }] } }) });
  await new Promise(setImmediate);
  view.click('Přidat pravidlo');
  assert.equal(view.select('Vyučující').options[1].label, 'Teacher Seven');
  view.select('Předmět').onChange('F2');
  view.select('Vyučující').onChange('T7');
  view.select('Známka').onChange(2.5);
  view.select('Porovnání').onChange('better');
  view.select('Zvuk a vibrace').onChange('double');
  view.click('Uložit');
  const first = { feed: 'marks', subject: 'F2', teacher: 'T7', grade: 2.5, comparison: 'better', preset: 'double' };
  assert.deepEqual(view.saved, [first]);

  view.click('Přidat pravidlo');
  view.select('Zvuk a vibrace').onChange('silent');
  view.select('Pořadí pravidla').onChange(0);
  view.click('Uložit');
  assert.deepEqual(view.saved, [{ feed: 'marks', preset: 'silent' }, first]);
  const rows = () => view.root.find('row').filter(r => r.onClick);
  rows()[1].onClick();
  view.select('Typ upozornění').onChange('homeworkReminder');
  assert.equal(view.select('Známka'), undefined);
  view.click('Uložit');
  assert.deepEqual(view.saved[1], { feed: 'homeworkReminder', preset: 'double' });
  rows()[0].onClick();
  view.click('Smazat');
  assert.deepEqual(view.saved, [{ feed: 'homeworkReminder', preset: 'double' }]);
  rows()[0].onClick();
  view.click('Smazat');
  assert.equal(view.BK.settings['pluginData.notificationRules.alice'], null);
});

test('sender conditions use only authorized mailboxes and stable IDs, including numeric IDs', async () => {
  const paths = [];
  const view = editor({ id: 'notificationRules', modules: [{ Module: 'Komens', Rights: ['ShowReceivedMessages'] }],
    cache: async (_, path) => {
      paths.push(path);
      return { data: { Messages: [{ Sender: { Id: 41, Name: 'A teacher' } }, { Sender: { Name: 'No ID' } }] } };
    } });
  await new Promise(setImmediate);
  assert.deepEqual(paths, ['/api/3/komens/messages/received']);
  view.click('Přidat pravidlo');
  assert.deepEqual(Array.from(view.select('Typ upozornění').options, o => o.value), ['komens']);
  assert.deepEqual(Array.from(view.select('Odesílatel').options, o => o.value), ['', '41']);
  view.select('Odesílatel').onChange('41');
  view.click('Uložit');
  assert.deepEqual(view.saved, [{ feed: 'komens', teacher: '41', preset: 'short' }]);
});

test('rule editor does not read masked or guest data or save stale sheets', async () => {
  let reads = 0;
  const opts = { id: 'notificationRules', cache: async () => { reads++; return null; } };
  assert.match(editor({ ...opts, privacy: true }).root.textContent, /screenshot mode/);
  assert.match(editor({ ...opts, oneTime: true }).root.textContent, /saved accounts/);
  editor({ ...opts, modules: [{ Module: 'Komens', Rights: ['ShowSentMessages'] }] });
  assert.equal(reads, 0);
  const stale = editor(opts);
  stale.BK.session++;
  await new Promise(setImmediate);
  assert.equal(stale.root.find('button')[0].disabled, true);
  for (const change of [bk => { bk.profile.id = 'bob'; }, bk => { bk.settings['mod.safeMode'] = true; },
    bk => { bk.router.token = () => 10; }, bk => { bk.settings['mod.privacy'] = true; }]) {
    const view = editor(opts);
    await new Promise(setImmediate);
    view.click('Přidat pravidlo');
    change(view.BK);
    view.click('Uložit');
    assert.deepEqual(view.saved, {});
    assert.equal(view.BK.settings['pluginData.notificationRules.bob'], undefined);
  }
});

test('mark template preview does not show values when spoilers are hidden', () => {
  const view = editor({ spoilers: true });
  view.fields[0].enter('{body}');
  assert.equal(view.root.find('strong')[0].textContent, 'Matematika');
  assert.doesNotMatch(view.root.textContent, /Zlomky/);
});
