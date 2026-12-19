'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const view = readFileSync(join(__dirname, '../assets/js/views/vault.js'), 'utf8');
const tick = () => new Promise(resolve => setImmediate(resolve));
const path = '/api/3/komens/attachment/';
const files = (...ids) => ({ Attachments: ids.map(Id => ({ Id, Name: 'Úkol.pdf' })) });

function app(sources = {}) {
  const events = new Map(), calls = [], notices = [];
  const node = (...children) => ({ children, append(...args) { this.children.push(...args); }, replaceChildren(...args) { this.children = args; } });
  const BK = {
    session: 1, profile: { id: 'alice' }, router: { token: () => 1 },
    uiStyle: { current: () => 'classic' },
    util: { h: (_, attrs, ...children) => node(...children), fileSize: n => n + ' B' },
    ui: { row: o => o, list: rows => rows, closeTop() {}, card: node, section: node,
      toast: s => notices.push(s), dialog: async () => true,
      toggle: o => ({ input: { checked: o.checked }, el: o }),
      sheet: o => { BK.sheet = o.content.children; return { close() {} }; } },
    Q: { attachment: id => path + encodeURIComponent(id) },
    I18N_DICT: {}, t: s => BK.I18N_DICT[s]?.en || s, flags: { offlineVault: true },
    mod: id => !!BK.flags[id], mods: {
      add(id, group, title, desc, render) { BK.render = render; },
      get: () => sources, put: async (_, settings) => { sources = settings || {}; return true; }
    },
    events: { on: (k, fn) => events.set(k, fn), off: k => events.delete(k), emit: (k, e) => events.get(k)?.(e) },
    native: { vault: async (...args) => { calls.push(args); return BK.reply(...args); } },
    reply: () => ({ ok: true }), calls, notices,
    response(method, route, data, pid = 'alice') { BK.events.emit('response', { method, path: '/api/3/' + route, data, pid }); }
  };
  vm.runInNewContext(view, { window: { BK }, console });
  return BK;
}

test('only selected read responses yield bounded, unique, single-segment attachment paths', async () => {
  const BK = app({ received: true, homework: true });
  const message = files('x', 'x', 'a +b', '../etc', '%2f', '..', 'a?b', '', null, {}, '\ud800');
  const messages = { Messages: [message] };
  BK.response('POST', 'komens/messages/sent', messages);
  BK.response('GET', 'komens/messages/received', messages);
  BK.response('POST', 'komens/messages/received', messages, 'bob');
  BK.response('GET', 'homeworks/count-actual', { Homeworks: [message] });
  BK.response('POST', 'komens/message', messages);
  BK.response('POST', 'komens/messages/received', messages);
  BK.response('GET', 'komens/messages/received/1', { Message: files('x', 17) });
  BK.response('GET', 'homeworks?from=2026-01-01', { Homeworks: [files('š')] });
  await tick();
  assert.deepEqual(BK.calls, ['x', 'a%20%2Bb', '17', '%C5%A1'].map((id, i) => [i === 3 ? 'homework' : 'received', 'alice', path + id, 'Úkol.pdf']));
  BK.calls.length = 0;
  BK.response('GET', 'homeworks', { Homeworks: [files(...Array.from({ length: 300 }, (_, n) => n))] });
  await tick();
  assert.equal(BK.calls.length, 128);
});

test('no guest, privacy or disabled transfers, and switching profiles drops queued transfers and replies', async () => {
  const BK = app({ homework: true });
  const request = () => BK.response('GET', 'homeworks', { Homeworks: [files('a', 'b')] });
  for (const [object, key, value] of [[BK.profile, 'oneTime', true], [BK.flags, 'privacy', true], [BK.flags, 'offlineVault', false]]) {
    object[key] = value;
    request();
    assert.equal(BK.vaultRow({ Id: 'x' }), null);
    object[key] = !value;
  }
  assert.deepEqual(BK.calls, []);
  let finish;
  BK.reply = () => new Promise(resolve => { finish = resolve; });
  request();
  BK.session++;
  BK.profile = { id: 'bob' };
  finish({ ok: false, error: 'vault_full' });
  await tick();
  assert.deepEqual(BK.calls, [['homework', 'alice', path + 'a', 'Úkol.pdf']]);
  assert.deepEqual(BK.notices, []);
});

test('a brief safe-mode interruption cancels the backlog even when the first transfer finishes later', async () => {
  const BK = app({ received: true });
  let finish;
  BK.reply = () => new Promise(resolve => { finish = resolve; });
  BK.response('POST', 'komens/messages/received', { Messages: [files('a', 'b')] });
  BK.events.emit('setting', { key: 'mod.safeMode', value: true });
  BK.events.emit('setting', { key: 'mod.safeMode', value: false });
  finish({ ok: true });
  await tick();
  assert.deepEqual(BK.calls, [['received', 'alice', path + 'a', 'Úkol.pdf']]);
});

test('keep offline works without automation; a saved copy opens locally and stale rows are inert', async () => {
  const BK = app();
  const attachment = { Id: '7', Name: 'Čtení.pdf' };
  await BK.vaultRow(attachment).onClick();
  BK.reply = () => ({ ok: true, saved: true });
  const saved = BK.vaultRow(attachment);
  await tick();
  assert.equal(saved.title.textContent, 'Open offline copy');
  await saved.onClick();
  BK.router.token = () => 2;
  await saved.onClick();
  assert.deepEqual(BK.calls, ['status', 'save', 'status', 'open'].map(action => [action, 'alice', path + '7', attachment.Name]));
});

test('clearing the library cancels the backlog and stops the next refresh from repopulating it', async () => {
  const BK = app({ homework: true });
  let finish;
  BK.reply = action => {
    if (action === 'list') return { ok: true, total: 4, limit: 500, items: [{ path: path + 'old', name: 'Old', size: 4 }] };
    if (action === 'homework') return new Promise(resolve => { finish = resolve; });
    return { ok: true };
  };
  const el = BK.ui.card();
  const cleanup = BK.render(el);
  await tick();
  const request = () => BK.response('GET', 'homeworks', { Homeworks: [files('a', 'b')] });
  request();
  const rows = el.children.at(-1).children[0];
  await rows.find(row => row.title === 'Remove all offline copies').onClick();
  finish({ ok: false, error: 'cancelled' });
  request();
  await tick();
  assert.deepEqual(BK.calls.filter(([action]) => action !== 'list').map(([action]) => action), ['homework', 'clear']);
  cleanup();
});
