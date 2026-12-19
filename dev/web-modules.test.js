'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function app() {
  const opened = [];
  const noop = () => {};
  const BK = {
    profile: { url: 'https://school.invalid/baka' }, session: 0, page: 0, tokens: 0,
    util: {}, events: { on: noop }, route: noop, router: { token: () => BK.page },
    setting: (_, fallback) => fallback, t: k => k, ui: { toast: () => noop, dialog: async () => true },
    api: { get: async () => { BK.tokens++; return { data: 'one+use' }; } },
    native: {
      openWeb: async url => opened.push(['inside', url]),
      openExternal: async url => opened.push(['outside', url])
    }
  };
  vm.runInNewContext(readFileSync(join(__dirname, '../assets/js/views/modules.js'), 'utf8'), { window: { BK }, URL });
  return { BK, opened };
}

test('school pages preserve query and fragment, with an explicit browser override', async () => {
  const { BK, opened } = app();
  const target = 'next/dokumenty.aspx?sort=date&type=1#items';
  await BK.openWebModule(BK.profile.url + '/' + target);
  await BK.openWebModule(target, '', { external: true });
  const login = BK.profile.url + '/api/3/login/one%2Buse?returnUrl=' + encodeURIComponent(target);
  assert.deepEqual(opened, [['inside', login], ['outside', login]]);
});

test('different origins open inside without requesting or attaching a school token', async () => {
  const { BK, opened } = app();
  await BK.openWebModule('//example.org/a');
  await BK.openWebModule('https://school.invalid:8080/b');
  for (const bad of ['file:///private', 'javascript:1', 'https://school.invalid@example.org/', 'intent:open']) {
    assert.equal(await BK.openWebModule(bad), false);
  }
  assert.equal(BK.tokens, 0);
  assert.deepEqual(opened, [['inside', 'https://example.org/a'], ['inside', 'https://school.invalid:8080/b']]);
});

test('leaving a module or changing accounts cancels an outstanding single sign-on', async () => {
  for (const change of ['session', 'page']) {
    const { BK, opened } = app();
    BK.api.get = async () => { BK[change]++; return { data: 'stale' }; };
    assert.equal(await BK.openWebModule('core/Reports/Confirmations'), false);
    assert.deepEqual(opened, []);
  }
});
