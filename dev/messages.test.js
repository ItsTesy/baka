'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const tick = () => new Promise(setImmediate);
const noop = () => {};

// Run the registered routes with synthetic controls. No native bridge, network or real timers.
function app(android) {
  const routes = {}, settings = {}, controls = new Map(), errors = [], writes = [];
  let cleanup, token = 0, interval, hidden;
  function node(tag, attrs, ...children) {
    if (attrs?.role === 'alert') errors.push(tag);
    const events = {};
    const el = {
      children, attrs, append(...xs) { children.push(...xs); }, appendChild(child) { children.push(child); },
      replaceChildren(...xs) { children.splice(0, children.length, ...xs); },
      addEventListener(k, fn) { events[k] = fn; }, dispatchEvent(e) { events[e.type](e); },
      setAttribute: noop, classList: { toggle: noop, remove: noop, add: noop }, scrollIntoView: noop, focus: noop,
      querySelector: () => null, querySelectorAll: () => [], textContent: '',
      get firstChild() { return this.innerHTML && { nodeType: 3, nodeValue: this.innerHTML }; }
    };
    if (attrs?.contenteditable) controls.set('editor', el);
    if (attrs?.onclick && attrs['aria-label']) controls.set(attrs['aria-label'], { onClick: attrs.onclick });
    return el;
  }
  function control(o) {
    controls.set(o.label, o);
    return Object.assign(node(), { el: node(), input: node(), value(v) { if (v !== undefined) o.value = v; return o.value || ''; },
      setError(s) { o.error = s; } });
  }
  const profiles = [{ id: 'a' }, { id: 'b' }];
  const BK = {
    profile: profiles[0], profiles, session: 0, route(k, opts) { routes[k] = opts.render; },
    uiStyle: { current: () => 'classic' },
    router: { token: () => token, current: () => token, refresh: noop }, events: { on: noop, off: noop, emit: noop },
    user: {
      data: { EnabledModules: [{ Rights: ['SendMessages', 'ShowTimetable'] }] }, role: () => 'student',
      hasModule: () => true, hasRight: (_, r) => ['CanAccessEmergency', 'CanBeEmergencyParticipant'].includes(r),
      name: () => '', settingModule: () => ({})
    },
    setting: (k, fallback) => settings[k] ?? fallback, setSetting(k, v) { settings[k] = v; },
    mod: key => settings['mod.' + key] === true,
    util: { h: node, enc: encodeURIComponent, isoDate: d => d || '2026-01-05', mondayOf: d => d,
      dateOnly: s => s.slice(0, 10), parseInstant: s => s ? new Date(s) : null,
      fmtTime: () => '', fmtDateTime: s => s || '', debounce: () => noop },
    ui: { button: control, field: control, select: control, checkbox: control, icon: node, dateField: control,
      segmented(o) {
        for (const item of o.items) controls.set(item.label, { onClick: () => o.onChange(item.id) });
        return { el: node() };
      },
      toast: noop, dialog: async () => true, tag: text => text, card: node, skeleton: node, list: node, row: node, section: node, setActions: noop, setTabs: noop,
      errorText: e => e.message || String(e.status), empty: (_, msg) => controls.set(msg, true),
      errorState: e => { throw e; }, confirmWrite: o => o.run().catch(e => { errors.push(e); return null; }) },
    Q: { timetable: () => ({ path: 'timetable' }), komensConcepts: {} },
    load: noop, refresh: noop, sanitize: Object.assign(s => s, { toText: s => s }),
    api: {
      get: async () => ({ data: { MessageTypes: [{ Abbreviation: 'OMLUVENKA', HasTitle: true }] } }),
      post: async (_, body, opts) => { writes.push({ body, pid: opts.pid }); return { data: 1 }; },
      put: async (_, body, opts) => { writes.push({ body, pid: opts.pid }); return {}; }
    }
  };
  const context = vm.createContext({ window: { BK, Android: android }, URL, Event, navigator: { onLine: true },
    setInterval(fn) { interval = fn; }, clearInterval: noop, MutationObserver: class { observe() {} },
    document: { createElementNS: node, visibilityState: 'hidden', addEventListener(name, fn) { if (name === 'visibilitychange') hidden = fn; },
      removeEventListener: noop, querySelector: () => null } });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../assets/js/i18n.js'), 'utf8'), context);
  BK.lang = 'cs';
  for (const view of ['komens', 'emergency']) {
    const file = path.join(__dirname, '../assets/js/views', view + '.js');
    vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: file });
  }
  async function render(route, query = {}, params = {}) {
    if (cleanup) cleanup();
    token++;
    controls.clear();
    errors.length = 0;
    const root = node();
    cleanup = routes[route](root, params, query);
    await tick();
    return root;
  }
  return { BK, settings, controls, errors, writes, render, context, navigator: context.navigator, background() { interval(); hidden(); } };
}

test('screenshot mode removes names and previews from inbox, sent items and drafts, not the messages', async () => {
  const { BK, settings, render } = app();
  BK.user.data.EnabledModules[0].Rights.push('ShowReceivedMessages', 'ShowSentMessages');
  const message = { Id: '42', Sender: { Name: 'Private sender' }, RelevantName: 'Private recipient',
    Read: false, Title: 'Private subject', Text: 'Private text', SentDate: '2026-09-10', Modified: '2026-09-10' };
  BK.load = (_, done) => done({ Messages: [message] });
  for (const box of ['prijate', 'odeslane', 'koncepty']) {
    settings['mod.privacy'] = true;
    const masked = JSON.stringify(await render('#/komens/:box', {}, { box }));
    assert.doesNotMatch(masked, /Private/);
    assert.match(masked, /Náhled .* je skrytý/);
    assert.match(masked, /2026-09-10/);
    settings['mod.privacy'] = false;
    const plain = JSON.stringify(await render('#/komens/:box', {}, { box }));
    assert.match(plain, /Private subject/);
    assert.match(plain, /Private text/);
  }
});

test('Komens retains rejected drafts for manual review and stops the queue on profile change', async () => {
  const { BK, settings, render } = app();
  function draft(id) { return { localId: id, body: { ConceptData: { Text: id } }, state: { html: id } }; }
  settings['komens.conceptQueue'] = [draft('unknown')];
  settings['komens.conceptQueue.a'] = [draft('first'), draft('second'), draft('third')];
  settings['komens.conceptQueue.b'] = [draft('second')];
  const calls = [];
  let finish;
  BK.api.post = async (_, body, opts) => {
    calls.push([opts.pid, body.ConceptData.Text]);
    if (calls.length === 1) throw { status: 422, message: 'invalid' };
    return new Promise(resolve => { finish = resolve; });
  };
  await render('#/komens');
  assert.deepEqual(calls, [['a', 'first'], ['a', 'second']]);
  BK.profile = BK.profiles[1];
  finish({});
  await tick();
  assert.equal(settings['komens.conceptQueue.b'][0].state.html, 'second');
  assert.equal(settings['komens.conceptQueue'][0].state.html, 'unknown');
  assert.equal(calls.length, 2);
  BK.profile = BK.profiles[0];
  await render('#/komens');
  assert.deepEqual(calls[2], ['a', 'third']);
  finish({});
  await tick();
  assert.equal(settings['komens.conceptQueue.a'].find(x => x.localId === 'first').state.html, 'first');
  assert.equal(calls.length, 3);
});

test('an editor leaving during a switch flushes only its own draft, never a one-time draft', async () => {
  const { BK, controls, settings, render } = app();
  settings['komens.draft'] = { key: 'new:::', state: { title: 'unowned' } };
  await render('#/komens/nova');
  assert.equal(controls.get('Titulek').value, '');
  controls.get('Titulek').onInput('private');
  BK.profile = { id: 'b', oneTime: true };
  await render('#/komens/nova');
  assert.equal(controls.get('Titulek').value, '');
  controls.get('Titulek').onInput('temporary');
  BK.profile = BK.profiles[0];
  await render('#/komens/nova');
  assert.equal(controls.get('Titulek').value, 'private');
  assert.equal(JSON.stringify(settings).includes('temporary'), false);
});

test('full form handoff keeps the original draft, escapes text and never puts guest content in settings', async () => {
  const { BK, settings, controls, render, background, writes } = app();
  const query = { type: 'OBECNA', rt: 'U', to: 'teacher' };
  const draft = { title: 'Private question', text: 'one\n<b>literal</b>' };
  const urls = [];
  BK.go = hash => urls.push(hash);
  BK.api.get = async () => ({ data: { MessageTypes: [{ Abbreviation: 'OBECNA', HasTitle: true,
    RecipientsTypes: [{ Code: 'U', TypeOfSelection: 'ONE', Recipients: [{ Code: 'teacher', Name: 'Teacher' }] }] }] } });
  BK.komens.compose(query, draft);
  BK.komens.compose(query, { title: 'Other question', text: 'other' });
  assert.deepEqual(urls, ['#/komens/nova?type=OBECNA&rt=U&to=teacher']);
  await render('#/komens/nova', query);
  assert.equal(controls.get('Titulek').value, draft.title);
  assert.equal(controls.get('editor').innerHTML, 'one<br>&lt;b&gt;literal&lt;&#x2F;b&gt;');
  background();
  await tick();
  assert.equal(writes.length, 0);
  BK.profile = { id: 'guest', oneTime: true };
  BK.komens.compose(query, { title: 'temporary', text: 'guest body' });
  await render('#/komens/nova', query);
  assert.equal(controls.get('Titulek').value, 'temporary');
  await render('#/komens/nova', query);
  assert.equal(controls.get('Titulek').value, '');
  assert.doesNotMatch(JSON.stringify(settings), /temporary|guest body/);
});

test('bulk recipient selection respects search, cancel and explicitly cleared defaults on restore', async () => {
  const { BK, settings, controls, render, writes } = app();
  const recipients = [{ Code: 'a', Name: 'Alice', IsDefault: true }, { Code: 'b', Name: 'Bob' }, { Code: 'c', Name: 'Carol' }];
  BK.api.get = async () => ({ data: { MessageTypes: [{ Abbreviation: 'OBECNA', HasTitle: true,
    RecipientsTypes: [{ Code: 'U', TypeOfSelection: 'MULTI', Recipients: recipients }] }] } });
  BK.ui.chip = BK.ui.row = BK.ui.button;
  BK.util.fold = s => s.toLowerCase();
  let selectAll;
  BK.ui.sheet = o => { selectAll = o.headAction.attrs.onclick; return { body: {}, close: noop }; };
  function toggle(query, action = 'Ok') {
    controls.get('Přidat').onClick();
    controls.get('Vyhledat').onInput(query);
    selectAll();
    controls.get(action).onClick();
  }
  const picked = () => Array.from(Object.values(settings['komens.draft.a'])[0].state.recips);
  await render('#/komens/nova');
  toggle('bob');
  toggle('carol', 'Zrušit');
  await render('#/komens/nova');
  assert.deepEqual(picked(), ['a', 'b']);
  toggle('alice');
  toggle('bob');
  await render('#/komens/nova');
  controls.get('Titulek').onInput('edited');
  await render('#/komens');
  assert.deepEqual(picked(), []);
  assert.equal(writes.length, 0);
});

test('a refused save remains editable without an automatic retry', async () => {
  const { BK, controls, render, settings } = app();
  BK.api.peek = async () => ({ data: { Messages: [] } });
  let attempts = 0;
  BK.api.post = async () => { attempts++; throw { status: 403, message: 'refused' }; };
  await render('#/komens/nova');
  controls.get('Titulek').onInput('unsent');
  controls.get('Uložit koncept').onClick();
  await tick();
  await render('#/komens');
  const draft = settings['komens.conceptQueue.a'][0];
  await render('#/komens/nova', { mode: 'concept', local: draft.localId });
  assert.equal(controls.get('Titulek').value, 'unsent');
  assert.equal(attempts, 1);
  BK.api.post = async () => ({ data: 42 });
  controls.get('Uložit koncept').onClick();
  await tick();
  assert.equal(settings['komens.conceptQueue.a'].length, 0);
});

test('apology concepts match exact lesson boundaries and never substitute the entire day', async () => {
  const { BK, render, controls, writes } = app();
  const Message = { Id: 2, MessageType: 'OMLUVENKA', DateFrom: '2026-01-05T08:00:00+01:00', DateTo: '2026-01-05T09:45:00+01:00' };
  const Hours = [7, 8, 9, 10].map(i => ({ Id: i, BeginTime: i + ':00', EndTime: i + ':45' }));
  BK.api.fetch = async q => ({ data: q.path === 'timetable' ? { Hours } : { Message } });
  await render('#/komens/nova', { mode: 'concept', id: '2' });
  assert.equal(controls.get('Hodina od').value, '8');
  assert.equal(controls.get('Hodina do').value, '9');
  controls.get('Uložit koncept').onClick();
  await tick();
  assert.equal(writes[0].body.ConceptData.DateFrom, '2026-01-05T08:00:00.000');
  assert.equal(writes[0].body.ConceptData.DateTo, '2026-01-05T09:45:00.000');
  Hours.splice(2, 1);
  await render('#/komens/nova', { mode: 'concept', id: '2' });
  controls.get('Uložit koncept').onClick();
  await tick();
  assert.equal(writes.length, 1);
});

function composeApp() {
  const a = app();
  const { BK, context, controls, settings } = a;
  const events = new EventTarget();
  let now = 0, pending, countdown;
  const data = {};
  BK.mods = { get: (key, fallback) => data[key] ?? fallback };
  BK.events.on = events.addEventListener.bind(events);
  BK.events.off = events.removeEventListener.bind(events);
  const emit = key => events.dispatchEvent(new Event(key));
  for (const target of [context.window, context.document]) {
    target.addEventListener = BK.events.on;
    target.removeEventListener = BK.events.off;
  }
  context.document.visibilityState = 'visible';
  context.performance = { now: () => now };
  context.setTimeout = (fn, delay) => (pending = { fn, at: now + delay });
  context.clearTimeout = id => { if (pending === id) pending = null; };
  function advance(ms) {
    now += ms;
    while (pending && pending.at <= now) {
      const { fn } = pending;
      pending = null;
      fn();
    }
  }
  BK.ui.sheet = o => {
    if (o.content?.attrs?.role === 'timer') countdown = o.content;
    return { close() { if (!this.closed) { this.closed = true; o.onClose?.(); } } };
  };
  BK.ui.iconButton = BK.ui.text = BK.util.h;
  BK.ui.row = o => BK.ui.button({ ...o, label: o.title });
  BK.updateBadges = BK.back = noop;
  BK.util.fileSize = BK.util.fmtDay = String;
  BK.user.data.EnabledModules[0].Rights.push('ShowReceivedMessages');
  BK.api.get = async () => ({ data: { MessageTypes: [{ Abbreviation: 'OBECNA', HasTitle: true, RecipientsTypes: [
    { Name: 'Teacher', Code: 'U', TypeOfSelection: 'ONE', Recipients: [{ Name: 'Teacher', Code: '123' }] }
  ] }] } });
  settings['mod.undoSend'] = true;
  data.undoSend = { seconds: 5 };
  function type(text) {
    const editor = controls.get('editor');
    editor.innerHTML = text;
    editor.dispatchEvent(new Event('input'));
  }
  return { ...a, advance, data, emit, type, click: key => controls.get(key).onClick(), countdown: () => countdown?.textContent };
}

test('Undo send waits for approval and the entire window, keeps attachments and submits the edited draft once', async () => {
  const { BK, render, controls, type, click, advance, countdown, writes } = composeApp();
  BK.user.hasRight = (_, right) => right === 'SendAttachments';
  BK.user.settingModule = () => ({ UploadFolderVerified: true });
  BK.native = { pickAndUpload: async () => ({ ok: true, body: '"file-id"', name: 'file.txt' }) };
  let approved = false, confirmations = 0;
  BK.ui.confirmWrite = async o => { confirmations++; return approved ? o.run() : null; };
  await render('#/komens/nova');
  click('Odeslat');
  assert.equal(confirmations, 0);
  controls.get('Titulek').onInput('Before');
  type('Private body');
  click('Přiložit soubor');
  await tick();
  click('Odeslat');
  await tick();
  advance(6000);
  assert.equal(countdown(), undefined);
  assert.equal(writes.length, 0);
  approved = true;
  click('Odeslat');
  click('Odeslat');
  await tick();
  assert.equal(confirmations, 2);
  assert.match(countdown(), /5 s/);
  advance(4999);
  assert.match(countdown(), /1 s/);
  assert.equal(writes.length, 0);
  click('Zrušit odeslání');
  await tick();
  advance(5000);
  assert.equal(writes.length, 0);
  assert.equal(controls.get('editor').innerHTML, 'Private body');
  controls.get('Titulek').onInput('After');
  click('Odeslat');
  await tick();
  advance(5000);
  click('Odeslat');
  await tick();
  advance(30000);
  assert.equal(writes.length, 1);
  assert.equal(writes[0].pid, 'a');
  const body = writes[0].body;
  assert.equal(body.Title, 'After');
  assert.deepEqual([...body.Attachments], ['file-id']);
  assert.deepEqual([...body.Recipients], ['123']);
  assert.equal(body.EmailNotification, false);
});

test('Pending absence notes stop on pause, background, route or account change, and lost rights', async () => {
  for (const event of ['pause', 'hidden', 'route', 'profile', 'permission', 'off']) {
    const { BK, controls, settings, context, emit, type, render, click, advance, countdown, writes } = composeApp();
    BK.api.get = async () => ({ data: { MessageTypes: [{ Abbreviation: 'OMLUVENKA' }] } });
    await render('#/komens/nova');
    type('Private absence');
    click('Odeslat');
    await tick();
    assert.match(countdown(), /5 s/);
    if (event === 'pause') emit('pause');
    if (event === 'hidden') {
      context.document.visibilityState = 'hidden';
      emit('visibilitychange');
      context.document.visibilityState = 'visible';
    }
    if (event === 'route') await render('#/komens');
    if (event === 'profile') BK.profile = BK.profiles[1];
    if (event === 'permission') BK.user.data.EnabledModules[0].Rights = [];
    if (event === 'off') settings['mod.undoSend'] = false;
    advance(30000);
    await tick();
    assert.equal(writes.length, 0, event);
    if (event === 'pause' || event === 'hidden') assert.equal(controls.get('editor').innerHTML, 'Private absence');
  }
});

test('Quick messages use the same undo window and do not send on dismissal', async () => {
  const { BK, controls, click, advance, countdown, writes } = composeApp();
  const sheet = BK.komens.quickMessage({ name: 'Teacher', code: '123' });
  await tick();
  controls.get('Titulek').value = 'Title';
  controls.get('Text zprávy').value = 'First';
  click('Odeslat');
  await tick();
  assert.match(countdown(), /5 s/);
  assert.equal(writes.length, 0);
  click('Zrušit odeslání');
  await tick();
  assert.ok(!sheet.closed);
  controls.get('Text zprávy').value = 'Second';
  click('Odeslat');
  await tick();
  advance(5000);
  await tick();
  assert.equal(writes.length, 1);
  assert.equal(writes[0].body.Text, '<p>Second</p>');
  assert.ok(sheet.closed);
});

test('Reply templates insert plain, editable text with the current name and date, never recipients or sends', async () => {
  const { BK, context, controls, data, settings, render, click, type, advance, writes } = composeApp();
  settings['mod.messageTemplates'] = true;
  data.messageTemplates = [{ name: 'Signature', text: '<hello> {name} {date}' }];
  BK.user.name = () => 'Alex $&';
  BK.util.fmtDate = () => '19. 12. 2026';
  BK.Q.komensDetail = () => ({});
  BK.api.fetch = async () => ({ data: { Message: { Id: 2, Title: 'Question', Text: 'Original', CanAnswer: true } } });
  context.NodeFilter = { SHOW_TEXT: 4 };
  context.document.createTreeWalker = () => ({ nextNode: () => false });
  context.window.getSelection = () => ({ rangeCount: 0 });
  context.document.execCommand = (command, _, value) => {
    assert.equal(command, 'insertText');
    type(controls.get('editor').innerHTML + value);
    return true;
  };
  const query = { mode: 'reply', box: 'prijate', id: '2' };
  await render('#/komens/nova', query);
  type('Intro ');
  click('Vložit šablonu');
  click('Signature');
  assert.equal(controls.get('editor').innerHTML, 'Intro <hello> Alex $& 19. 12. 2026');
  type('My edited reply');
  advance(60000);
  assert.equal(writes.length, 0);
  click('Odeslat');
  await tick();
  advance(4999);
  assert.equal(writes.length, 0);
  advance(1);
  await tick();
  assert.equal(writes.length, 1);
  assert.deepEqual([...writes[0].body.Recipients], ['123']);
  assert.match(writes[0].body.Text, /My edited reply.*Original/);
  assert.equal(writes[0].body.EmailNotification, false);
  settings['mod.privacy'] = true;
  await render('#/komens/nova', query);
  assert.ok(!controls.has('Vložit šablonu'));
});

function writer(role = 'student') {
  const a = app({});
  const { BK, settings, controls } = a;
  const provider = { baseUrl: 'https://writer.invalid/v1', model: 'personal' };
  const requests = [];
  BK.user.data.UserType = role;
  BK.user.role = () => role;
  BK.mods = { add(id, group, title, description, draw) { BK.showWriter = draw; } };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../assets/js/views/excuse-writer.js'), 'utf8'), { window: { BK, Android: {} } });
  settings['mod.excuseWriter'] = true;
  BK.util.fmtDate = String;
  BK.ui.sheet = () => ({ body: {}, close() { this.closed = true; } });
  BK.native = { async excuseWriter(action, pid, data) {
    if (action === 'status') return { ok: true, ...provider, hasKey: true };
    requests.push({ pid, ...data });
    return { ok: true, note: 'AI draft\n{period}\n{reason}', lessons: 'Lessons',
      reasons: ['illness', 'appointment', 'family reasons', 'transport delay'] };
  } };
  function choose(label, v) {
    const field = controls.get(label);
    field.value = v;
    field.onChange?.(v);
  }
  return { ...a, requests, choose, click: label => controls.get(label).onClick(), provider };
}

const startWriter = 'Návrh omluvenky';
const generate = 'Použít moji AI';
const local = 'Vytvořit v zařízení';

test('students without Komens, send rights or the excuse type can review local and AI notes without school writes', async () => {
  for (const limit of ['no module', 'no send', 'ordinary only', 'offline']) {
    const { BK, controls, requests, writes, settings, click, choose } = writer();
    if (limit === 'no module') BK.user.hasModule = () => false;
    if (limit === 'no send') BK.user.data.EnabledModules[0].Rights = [];
    let reads = 0;
    BK.api.get = async () => {
      reads++;
      if (limit === 'offline') throw { offline: true };
      return { data: { MessageTypes: [{ Abbreviation: 'OBECNA' }] } };
    };
    const close = BK.showWriter(BK.util.h('div'));
    await tick();
    assert.equal(reads, ['no send', 'no module'].includes(limit) ? 0 : 1);
    assert.equal(controls.has('Odeslat'), false);
    assert.equal(controls.has('Uložit koncept'), false);
    click('Konkrétní čas');
    controls.get('Čas od').onInput('08:15');
    controls.get('Čas do').onInput('09:30');
    await click(startWriter);
    assert.equal(controls.has('Koho omlouvám'), false);
    assert.equal(controls.has('Vložit návrh'), false);
    choose('Jazyk omluvenky', 'English');
    choose('Důvod', 'other');
    choose('Jiný důvod', 'private appointment');
    await click(local);
    assert.match(controls.get('Text omluvenky').value, /my absence[\s\S]*08:15 - 09:30[\s\S]*private appointment/);
    assert.equal(requests.length, 0);
    click('Upravit zadání');
    await click(generate);
    assert.equal(requests[0].subject, 'self');
    assert.doesNotMatch(JSON.stringify(requests), /appointment|08:15|09:30/);
    click('Zavřít návrh');
    close();
    assert.equal(writes.length, 0);
    assert.doesNotMatch(JSON.stringify(settings), /appointment|komens\.draft|conceptQueue/);
  }
});

test('offline templates work without a provider and keep student and parent wording separate', async () => {
  for (const role of ['student', 'parent']) {
    const { provider, controls, render, click, choose, requests, writes } = writer(role);
    provider.baseUrl = '';
    await render('#/komens/nova');
    await click(startWriter);
    assert.equal(controls.has(generate), false);
    choose('Důvod', 'Medical appointment');
    if (role === 'parent') choose('Koho omlouvám', 'daughter');
    for (const lang of ['Czech', 'Slovak', 'English', 'German', 'Polish', 'Ukrainian', 'Vietnamese']) {
      choose('Jazyk omluvenky', lang);
      await click(local);
      const note = controls.get('Text omluvenky').value;
      assert.match(note, /2026/);
      assert.doesNotMatch(note, /undefined|\{\w+\}/);
      if (lang === 'Czech') assert.match(note, role === 'parent' ? /mé dcery/ : /mé nepřítomnosti/);
      if (lang === 'English') assert.match(note, role === 'parent' ? /my daughter’s absence/ : /my absence/);
      await click('Upravit zadání');
    }
    assert.equal(requests.length, 0);
    assert.equal(writes.length, 0);
  }
});

test('absence drafts stay local on timeout, backgrounding, type change and reconnect until explicitly approved', async () => {
  const { BK, controls, render, click, choose, background, settings, writes, navigator } = writer();
  BK.api.peek = async () => ({ data: { Messages: [] } });
  BK.api.get = async () => ({ data: { MessageTypes: [{ Abbreviation: 'OMLUVENKA', HasTitle: true }, { Abbreviation: 'OBECNA', HasTitle: true }] } });
  await render('#/komens/nova');
  controls.get('Titulek').onInput('private reason');
  background();
  choose('Typ zprávy', 'OBECNA');
  background();
  await tick();
  assert.equal(writes.length, 0);
  assert.match(JSON.stringify(settings['komens.draft.a']), /private reason/);
  navigator.onLine = false;
  click('Uložit koncept');
  await tick();
  navigator.onLine = true;
  const queued = settings['komens.conceptQueue.a'];
  queued.push({ localId: 'old', body: { ConceptData: { MessageType: 'OMLUVENKA', Text: 'legacy' } } });
  await render('#/komens');
  BK.load = (_, done) => done({ Messages: [] });
  const drafts = JSON.stringify(await render('#/komens/:box', {}, { box: 'koncepty' }));
  assert.match(drafts, /Uloženo v zařízení/);
  assert.doesNotMatch(drafts, /Čeká na uložení na server/);
  assert.equal(writes.length, 0);
  await render('#/komens/nova', { mode: 'concept', local: queued[0].localId });
  BK.ui.dialog = async () => false;
  click('Uložit koncept');
  await tick();
  assert.equal(writes.length, 0);
  BK.ui.dialog = async () => true;
  click('Uložit koncept');
  await tick();
  assert.equal(writes.length, 1);
  assert.equal(writes[0].body.ConceptData.Title, 'private reason');
});

test('a student drafts only for themselves with actual lesson boundaries, never the existing message or account details', async () => {
  const { BK, controls, requests, writes, choose, click, render, provider } = writer();
  BK.profile.name = 'private name';
  BK.api.fetch = async () => ({ data: { Hours: [
    { Id: 57, Caption: '0', BeginTime: '7:10', EndTime: '7:55' },
    { Id: 89, Caption: '2', BeginTime: '9:00', EndTime: '9:45' }
  ] } });
  await render('#/komens/nova');
  const editor = controls.get('editor');
  editor.innerHTML = 'private text';
  click('Vyučovací hodina');
  await tick();
  await click(startWriter);
  assert.equal(controls.has(generate), false);
  choose('Hodina od', '57');
  choose('Hodina do', '89');
  await click(startWriter);
  assert.equal(controls.has('Koho omlouvám'), false);
  choose('Jazyk omluvenky', 'English');
  choose('Důvod', 'Medical appointment');
  BK.ui.dialog = async o => { assert.match(o.body, /writer\.invalid/); return false; };
  await click(generate);
  assert.equal(requests.length, 0);
  BK.ui.dialog = async () => true;
  await click(generate);
  assert.deepEqual(requests, [{ pid: 'a', ...provider, language: 'English', subject: 'self', consent: true }]);
  const text = controls.get('Text omluvenky').value;
  assert.match(text, /07:10 - 09:45\nLessons: 0–2\nappointment/);
  assert.equal(editor.innerHTML, 'private text');
  choose('Text omluvenky', 'Reviewed <b>text</b>');
  BK.ui.dialog = async () => false;
  await click('Vložit návrh');
  assert.equal(editor.innerText, undefined);
  BK.ui.dialog = async () => true;
  await click('Vložit návrh');
  assert.equal(editor.innerText, 'Reviewed <b>text</b>');
  assert.equal(writes.length, 0);
});

test('a parent can use child, daughter or son wording and a custom language and reason for a date range', async () => {
  const { BK, controls, requests, writes, choose, click, render } = writer('parent');
  BK.user.data.Students = [{ FullName: 'not sent' }];
  await render('#/komens/nova');
  choose('Od', '2026-02-02');
  choose('Do', '2026-02-04');
  await click(startWriter);
  assert.deepEqual(Array.from(controls.get('Koho omlouvám').options, x => x.value), ['child', 'daughter', 'son']);
  await click(generate);
  choose('Jazyk omluvenky', 'other');
  choose('Důvod', 'other');
  await click(generate);
  choose('Jiný jazyk', ' Français ');
  choose('Jiný důvod', '    ');
  await click(generate);
  assert.equal(requests.length, 0);
  choose('Jiný důvod', '  Sportovní soutěž $& {period}  ');
  for (const subject of ['child', 'daughter', 'son']) {
    if (subject !== 'child') choose('Koho omlouvám', subject);
    await click(generate);
    assert.equal(controls.get('Text omluvenky').value, 'AI draft\n2026-02-02 - 2026-02-04\nSportovní soutěž $& {period}');
    await click('Upravit zadání');
  }
  assert.deepEqual(requests.map(r => [r.subject, r.language]), ['child', 'daughter', 'son'].map(s => [s, 'Français']));
  assert.doesNotMatch(JSON.stringify(requests), /not sent|Sportovní|2026|reason|lesson/);
  assert.equal(writes.length, 0);
});

test('a closed or superseded note never receives a late provider response', async () => {
  for (const cancel of ['close', 'switch']) {
    const { BK, controls, writes, choose, click, render } = writer('parent');
    BK.user.settingModule = () => ({ DisplayType: 'flexi' });
    await render('#/komens/nova');
    click('Konkrétní čas');
    controls.get('Čas od').onInput('10:20');
    controls.get('Čas do').onInput('11:30');
    await click(startWriter);
    choose('Důvod', 'Transport delay');
    await click(local);
    assert.match(controls.get('Text omluvenky').value, /10:20 - 11:30/);
    await click('Upravit zadání');
    const previous = controls.get('Text omluvenky').value;
    let complete;
    BK.native.excuseWriter = async (_, pid, data) => {
      assert.doesNotMatch(JSON.stringify(data), /10:20|11:30|Transport/);
      return new Promise(resolve => { complete = resolve; });
    };
    const pending = click(generate);
    await tick();
    if (cancel === 'close') await click('Zrušit');
    else BK.profile = BK.profiles[1];
    complete({ ok: true, text: 'late' });
    await pending;
    assert.equal(controls.get('Text omluvenky').value, previous);
    assert.equal(writes.length, 0);
  }
});

test('a link cannot enable the writer for another message type, a teacher, a guest, or a hidden account', async () => {
  for (const denied of ['type', 'teacher', 'controller', 'guest', 'privacy', 'off', 'director']) {
    const { BK, controls, render, settings } = writer(['teacher', 'controller'].includes(denied) ? denied : 'student');
    if (denied === 'type') BK.api.get = async () => ({ data: { MessageTypes: [{ Abbreviation: 'OBECNA' }] } });
    if (denied === 'guest') BK.profile.oneTime = true;
    if (denied === 'privacy') settings['mod.privacy'] = true;
    if (denied === 'off') settings['mod.excuseWriter'] = false;
    if (denied === 'director') BK.user.data.EnabledModules[0].Rights = ['SendMessageAsDirector'];
    await render('#/komens/nova', { type: 'OMLUVENKA' });
    assert.equal(controls.has(startWriter), false, denied);
  }
});

test('Emergency distinguishes service failures from idle and scopes confirmed safety by incident and participant', async () => {
  const { BK, controls, errors, render, settings, writes } = app();
  const idle = 'Žádný poplach není vyhlášen.';
  for (const err of [{ authRequired: true }, { status: 401 }, { status: 403 }, { offline: true }]) {
    BK.api.get = async () => { throw err; };
    await render('#/krizove');
    assert.equal(controls.has(idle), false);
    assert.equal(errors.length, 1);
  }
  BK.api.get = async () => { throw { status: 404 }; };
  await render('#/krizove');
  assert.ok(controls.has(idle));
  let id = 'drill';
  settings['emergency.safe'] = { id, self: true };
  BK.api.get = async () => ({ data: { EmergencyId: id, IncidentType: 'EvacuationDrill' } });
  const safe = 'Jsem mimo nebezpečí';
  await render('#/krizove');
  assert.equal(controls.get(safe).disabled, false);
  controls.get(safe).onClick();
  await tick();
  assert.equal(writes[0].pid, 'a');
  await render('#/krizove');
  assert.equal(controls.get(safe).disabled, true);
  BK.profile = BK.profiles[1];
  await render('#/krizove');
  assert.equal(controls.get(safe).disabled, false);
  BK.profile = BK.profiles[0];
  id = 'next';
  await render('#/krizove');
  assert.equal(controls.get(safe).disabled, false);
  BK.user.role = () => 'parent';
  const child = 'Potvrdit mimo nebezpečí';
  let participant = 'one';
  BK.api.get = async () => ({ data: { EmergencyId: id, Children: [participant] } });
  await render('#/krizove');
  controls.get(child).onClick();
  await tick();
  assert.equal(writes[1].body.IdOfSafeParticipant, 'one');
  await render('#/krizove');
  assert.equal(controls.has(child), false);
  participant = 'two';
  await render('#/krizove');
  assert.equal(controls.has(child), true);
  controls.get(child).onClick();
  BK.profile = BK.profiles[1];
  await tick();
  assert.equal(writes.length, 2);
});
