'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const tick = () => new Promise(setImmediate);
const noop = () => {};
const received = '/api/3/komens/messages/received';
const sample = { Id: 2, Title: 'Třídní schůzky', Text: 'V úterý', Sender: { Id: 0, Name: 'Nováková' },
  SentDate: '2026-10-10T12:00:00', Attachments: [{ Name: 'Přihláška.pdf' }] };
const other = { ...sample, Id: '3', Title: 'Výlet', SentDate: '2026-10-11T12:00:00', Sender: { Id: 1, Name: 'Nováková' }, Attachments: [] };

// Exercise the real route, manager panels and sheets with no WebView or school API.
function app(...enabled) {
  const routes = {}, listeners = {}, fields = {}, data = new Map(), mods = new Set(enabled);
  const rights = ['ShowReceivedMessages'];
  let token = 0, view, sheet, actions;
  function node(tag, attrs, ...children) {
    return { tag, attrs, children, append(...xs) { children.push(...xs); }, appendChild(x) { children.push(x); },
      setAttribute(key, value) { attrs[key] = value; },
      set textContent(s) { children.length = 0; if (s) children.push(s); }, classList: { add: noop }, addEventListener: noop };
  }
  function field(o) {
    let value = o.value || '';
    return fields[o.label] = { el: node('field'), value(v) { if (v !== undefined) value = v; return value; },
      setError(s) { this.error = s; }, focus: noop };
  }
  function nodes(root) {
    if (!root || typeof root !== 'object') return [];
    if (Array.isArray(root)) return root.flatMap(nodes);
    return [root, ...root.children.flatMap(nodes)];
  }
  const BK = {
    profile: { id: 'a' }, session: 0, user: { data: { EnabledModules: [{ Rights: rights }] }, hasModule: () => true, isTeacher: () => false },
    router: { token: () => token, current: () => token }, route: (id, opts) => { routes[id] = opts.render; },
    mod: id => mods.has(id), mods: { add(id, group, title, description, render) { routes[id] = render; },
      get: (key, fallback) => data.get(BK.profile.id + key) ?? fallback,
      async put(key, value) { data.set(BK.profile.id + key, value); return true; } },
    events: { on(event, fn) { listeners[event] = fn; } },
    util: { h: node, enc: encodeURIComponent, fmtDateTime: String, fileSize: String, parseInstant: v => v ? new Date(v) : null,
      isoDate: d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'),
      fold: s => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase() },
    ui: { field, select: field, dateField: field, button: o => node('button', o), icon: name => node('icon', { name }),
      iconButton: (_, label, onClick) => node('button', { label, onClick }), row: o => node('row', o),
      list: rows => node('list', null, rows), card: items => node('card', null, items), section: title => node('section', { title }),
      empty: (_, msg) => node('empty', null, msg), toast: noop, text: s => node('text', null, s),
      setActions(a) { actions = a; }, dialog: async () => true,
      sheet(o) { sheet = node('sheet', null, o.content, o.actions); return { close() { sheet = null; } }; } },
    sanitize: { toText: s => s }, Q: { komensReceived: { path: received }, komensDetail: () => ({ detail: true }) },
    messages: [sample, other], load(spec, done) { done(spec.detail ? { Message: sample } : { Messages: BK.messages }); },
    api: { peek: async () => ({ data: { Messages: BK.messages } }) }
  };
  const ctx = vm.createContext({ window: { BK }, NodeFilter: { SHOW_TEXT: 4 }, document: { createTreeWalker: () => ({ nextNode: () => false }) } });
  for (const file of ['i18n', 'i18n-dict', 'views/komens']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../assets/js', file + '.js'), 'utf8'), ctx, { filename: file });
  BK.lang = 'en';
  function render(route = '#/komens/:box', query = {}, box = 'prijate') {
    token++;
    sheet = null;
    view = node('root');
    routes[route](view, { box, id: '2' }, query);
  }
  function find(label) {
    const n = nodes(sheet || view).find(x => x.attrs && (x.attrs['aria-label'] === label || x.attrs.title === label || x.attrs.label === label || BK.t(x.attrs.label) === label));
    assert.ok(n, 'Missing control: ' + label);
    return n.attrs;
  }
  return { BK, mods, fields, render, rights, find, click: label => find(label).onClick(), detailMenu: () => actions[0].onClick(),
    links: () => nodes(view).filter(x => x.tag === 'a').map(x => x.attrs.href), text: () => JSON.stringify(sheet || view),
    response: (messages, options) => listeners.response({ pid: 'a', ts: Date.now(), method: 'POST', path: received, data: { Messages: messages }, ...options }) };
}

test('history requires opt-in and current rights, ignores missing rows and read flags, retains edited text and clears locally', async () => {
  const { BK, mods, response, render, click, text, rights } = app();
  const history = () => BK.mods.get('messageHistory', []);
  response([sample]);
  mods.add('messageLogger');
  response([sample], { pid: 'b' });
  response([sample], { path: '/api/3/komens/messages/sent' });
  assert.equal(history().length, 0);
  response([sample]);
  response([other]);
  response([{ ...sample, Read: true }]);
  response([], { method: 'GET', path: received + '/2', data: { Message: { ...sample, Text: 'Ve středu' } } });
  render('messageLogger');
  click(sample.Title);
  assert.match(text(), /V úterý/);
  assert.match(text(), /Ve středu/);
  assert.equal(history().find(x => x.id === '2').versions.length, 2);
  rights.pop();
  render('messageLogger');
  assert.doesNotMatch(text(), /Nováková/);
  rights.push('ShowReceivedMessages');
  render('messageLogger');
  click('Clear history');
  await tick();
  assert.equal(history().length, 0);
  assert.doesNotMatch(text(), /Nováková/);
});

test('old pages cannot replace the newest 50 messages and each keeps only three versions', () => {
  const { BK, response } = app('messageLogger');
  response(Array.from({ length: 60 }, (_, i) => ({ ...sample, SentDate: 1000 + i, Id: i })));
  for (const Text of ['one', 'two', 'three']) response([{ ...sample, Id: 59, Text, SentDate: 1059 }]);
  response([{ ...sample, Id: 1, SentDate: 1001 }]);
  const items = BK.mods.get('messageHistory');
  assert.equal(items.length, 50);
  assert.deepEqual(Array.from(items[0].versions, v => v.text), ['three', 'two', 'one']);
  assert.equal(items.at(-1).id, '10');
});

test('pinning reorders the list, preserves a shortcut outside loaded pages and supports unpinning from detail', () => {
  const { BK, render, click, links, find, detailMenu } = app('pinMessages');
  render();
  assert.equal(links()[0], '#/komens/prijate/3');
  click('More actions: ' + sample.Title);
  click('Pin message');
  assert.equal(links()[0], '#/komens/prijate/2');
  BK.messages = [other];
  render('pinMessages');
  assert.equal(find(sample.Title).href, '#/komens/prijate/2');
  render('#/komens/:box/:id');
  detailMenu();
  click('Unpin message');
  assert.equal(BK.mods.get('pinnedMessages').length, 0);
});

test('filters combine accent-insensitive person, title, file, presence and inclusive date bounds', () => {
  const { BK, render, fields, click, links } = app('betterSearch');
  BK.messages = [sample, other, { ...sample, Id: 4, Attachments: [], AttachmentsCount: 1 },
    { ...sample, Id: 5, Title: 'Přihláška' }, { ...sample, Id: 6, Sender: { Name: 'Jana' } }, { ...sample, Id: 7, SentDate: other.SentDate }];
  render('#/komens/:box', { filters: '1' });
  fields['Učitel nebo odesílatel'].value('novak');
  fields.Titulek.value('SCHUZ');
  fields['Název přílohy'].value('prihlaska');
  fields['Přílohy'].value('yes');
  fields['Datum od'].value('2026-10-10');
  fields['Datum do'].value('2026-10-09');
  click('Apply');
  assert.ok(fields['Datum do'].error);
  fields['Datum do'].value('2026-10-10');
  click('Apply');
  assert.deepEqual(links(), ['#/komens/prijate/2']);
  click('Message filters (6)');
  fields['Název přílohy'].value('');
  click('Apply');
  assert.deepEqual(links(), ['#/komens/prijate/2', '#/komens/prijate/4']);
  click('Message filters (5)');
  click('Clear');
  click('Message filters');
  fields['Přílohy'].value('no');
  click('Apply');
  assert.deepEqual(links(), ['#/komens/prijate/3']);
});

test('automatic folders track incoming matches, explicit removals, manual additions and rename without changing messages', async () => {
  const { BK, render, fields, click, find, links } = app('messageFolders');
  render('messageFolders');
  click('New folder');
  fields['Název složky'].value('Meetings');
  fields.Titulek.value('schuzky');
  click('Save');
  const folder = find('Meetings').href.split('=')[1];
  click('Edit folder: Meetings');
  fields['Název složky'].value('Meetings 2026');
  click('Save');
  const list = () => render('#/komens/:box', { folder });
  list();
  assert.deepEqual(links(), ['#/komens/prijate/2']);
  click('More actions: ' + sample.Title);
  click('Message folders');
  click('Meetings 2026');
  assert.deepEqual(links(), []);
  render();
  click('More actions: ' + other.Title);
  click('Message folders');
  click('Meetings 2026');
  BK.messages.push({ ...sample, Id: 12 });
  list();
  assert.deepEqual(links(), ['#/komens/prijate/3', '#/komens/prijate/12']);
  render('messageFolders');
  click('Edit folder: Meetings 2026');
  click('Delete');
  await tick();
  assert.equal(BK.mods.get('messageFolders').length, 0);
  render();
  assert.equal(links().length, 3);
});

test('mutes use string IDs including zero, distinguish namesakes, and skip stale picker responses', async () => {
  const { BK, render, click, text } = app('muteSenders');
  render();
  click('More actions: ' + sample.Title);
  click('Mute sender');
  assert.equal(JSON.stringify(BK.mods.get('mutedSenders')), '[{"id":"0","name":"Nováková"}]');
  assert.equal(text().match(/Muted/g).length, 1);
  render('muteSenders');
  click('Unmute sender: Nováková');
  assert.equal(BK.mods.get('mutedSenders').length, 0);
  BK.messages = [{ ...sample, Sender: { Name: 'Eva' } }];
  click('Mute sender');
  await tick();
  click('Eva');
  assert.equal(JSON.stringify(BK.mods.get('mutedSenders')), '[{"id":"","name":"Eva"}]');
  click('Mute sender');
  BK.session++;
  BK.profile = { id: 'b' };
  render('muteSenders');
  await tick();
  assert.doesNotMatch(text(), /Eva/);
});

test('Template creation, editing and deletion are scoped to a writable profile and hidden in privacy mode', async () => {
  const { BK, render, click, fields, rights, text, mods, find } = app('messageTemplates');
  rights.push('SendMessages');
  render('messageTemplates');
  click('New template');
  fields['Název šablony'].value('Greeting');
  fields['Text šablony'].value('Private text');
  click('Save');
  click('Greeting');
  fields['Text šablony'].value('Revised {name}');
  click('Save');
  assert.match(text(), /Revised/);
  assert.doesNotMatch(text(), /Private text/);
  click('Greeting');
  const save = find('Save').onClick;
  BK.profile = { id: 'b' };
  render('messageTemplates');
  save();
  assert.equal(BK.mods.get('messageTemplates'), undefined);
  BK.profile = { id: 'a' };
  mods.add('privacy');
  render('messageTemplates');
  assert.doesNotMatch(text(), /Greeting|Revised/);
  mods.delete('privacy');
  rights.pop();
  render('messageTemplates');
  assert.doesNotMatch(text(), /Greeting|Revised/);
  rights.push('SendMessages');
  render('messageTemplates');
  click('Greeting');
  click('Delete');
  await tick();
  assert.equal(BK.mods.get('messageTemplates').length, 0);
});

test('Message gestures respect reply rights, available recipients, privacy and the current route', async () => {
  const { BK, render, mods, rights, text, links } = app('doubleTap', 'pinMessages');
  const actions = [], urls = [];
  BK.doubleTap = (_, open, options) => { actions.push(options); return open; };
  BK.go = url => urls.push(url);
  BK.messages = [{ ...sample, CanAnswer: true }];
  BK.teacherAlias = id => id === 0 ? { name: 'My alias', color: '#334455' } : null;
  render();
  assert.match(text(), /My alias/);
  assert.equal(actions.at(-1).reply, null);
  actions.at(-1).pin();
  assert.equal(BK.mods.get('pinnedMessages')[0].id, '2');
  assert.equal(links()[0], '#/komens/prijate/2');
  rights.push('SendMessages');
  mods.delete('pinMessages');
  render();
  assert.equal(actions.at(-1).pin, null);
  const recipients = [];
  BK.api.get = async () => ({ data: { MessageTypes: [{ RecipientsTypes: [{ Recipients: recipients }] }] } });
  await actions.at(-1).reply();
  assert.equal(urls.length, 0);
  recipients.push({ Code: 0 });
  await actions.at(-1).reply();
  assert.deepEqual(urls, ['#/komens/nova?mode=reply&box=prijate&id=2']);
  const pending = actions.at(-1).reply();
  mods.add('privacy');
  render();
  await pending;
  assert.equal(urls.length, 1);
  assert.equal(actions.at(-1).reply, null);
  assert.doesNotMatch(text(), /My alias/);
  mods.delete('privacy');
  BK.messages[0].CanAnswer = false;
  render();
  assert.equal(actions.at(-1).reply, null);
});

test('privacy masks saved information and stops recording across all Komens mods', () => {
  const ids = ['messageLogger', 'pinMessages', 'messageFolders', 'muteSenders', 'betterSearch'];
  const { BK, mods, response, render, text } = app(...ids);
  response([sample]);
  mods.add('privacy');
  response([other]);
  assert.equal(BK.mods.get('messageHistory').length, 1);
  for (const route of [...ids, '#/komens/:box']) {
    render(route);
    assert.doesNotMatch(text(), /Třídní|Nováková|Výlet|V úterý/);
  }
});
