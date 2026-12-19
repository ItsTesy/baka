'use strict';

const assert = require('node:assert/strict');
const { webcrypto, pbkdf2Sync, createDecipheriv } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const person = { id: 'a', url: 'https://school.invalid', username: 'Student', password: 'SECRET', refreshToken: 'SECRET' };
const profiles = [person, { ...person, id: 'b', username: 'Other' }, { ...person, id: 'c', username: 'Guest', oneTime: true }];
const settings = {
  'accounts.names': { a: 'Žák', b: 'SECRET', c: 'SECRET' },
  'accounts.photos': { a: 'SECRET' }, 'home.draft': 'SECRET', 'login.oneTime': ['c'],
  'komens.drafts': 'SECRET', 'transfer.pending': { stale: 'SECRET' }, 'vzhled.cssDraft': 'SECRET',
  personal: { a: { marks: { tab: 'by-date', draft: 'SECRET' } } },
  notify: { marks: true, profiles: { b: 'SECRET' } }, 'home.today': false
};
const actions = {}, fields = {}, choices = [], routes = {};
let file, notify, sheet, download;
const noop = () => {};
function element(tag) {
  if (tag === 'a') return { remove: noop, click() { download = require('node:buffer').resolveObjectURL(this.href); } };
  if (tag === 'input') return { files: [download], click() { this.onchange(); } };
  return { append: noop, appendChild: noop, setAttribute: noop };
}
function control(o) {
  return { ...o, el: element(), input: {}, classList: { toggle: noop } };
}
const BK = {
  profiles, profile: person, settings, Q: {}, util: { h: element }, t: key => key, loadProfiles: async () => person,
  mod: key => settings['mod.' + key] === true,
  setting: (key, fallback) => settings[key] ?? fallback,
  setSetting: (key, value) => { settings[key] = value; },
  route: (key, def) => { routes[key] = def; }, events: { on: noop },
  native: { profiles: async () => profiles, activeProfile: async () => BK.profile, transferFile: async code => {
    if (code) { file = code; return { ok: true }; }
    return { ok: true, code: file };
  } },
  ui: {
    row(o) { actions[o.title] = o.onClick; },
    avatar: noop, icon: noop, iconButton: noop, tag: noop, card: noop, list: noop, section: noop,
    button(o) { actions[o.label] = o.onClick; return control(o); },
    checkbox(o) { choices.push(o); return { ...control(o), checked: () => o.checked }; },
    field(o) {
      let text = o.value || '';
      return fields[o.label] = { ...control(o), value(v = text) { return text = v; }, setError(error) { if (error) notify(error); } };
    },
    toast: msg => notify(msg), dialog: () => Promise.resolve(true),
    sheet(o) { sheet = o; notify(o); return { close: noop }; }
  }
};
const ctx = vm.createContext({ BK, Android: {}, crypto: webcrypto, TextEncoder, TextDecoder, URL, btoa, atob,
  Blob, setTimeout: fn => setImmediate(fn), document: { body: element(), createElementNS: element }, console });
ctx.window = ctx;
for (const name of ['payments', 'settings']) {
  vm.runInContext(readFileSync(join(__dirname, '../assets/js/views/' + name + '.js'), 'utf8'), ctx);
}
routes['#/ucty'].render(element());
const pass = 'test-transfer-password';
function click(name) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('No result from ' + name)), 2000);
    notify = result => { clearTimeout(timeout); resolve(result); };
    actions[name]();
  });
}
function decrypt(code) {
  const bytes = Buffer.from(code.split(':')[1], 'base64url');
  const key = pbkdf2Sync(pass, bytes.subarray(0, 16), 200000, 32, 'sha256');
  const aes = createDecipheriv('aes-256-gcm', key, bytes.subarray(16, 28));
  aes.setAuthTag(bytes.subarray(-16));
  return JSON.parse(Buffer.concat([aes.update(bytes.subarray(28, -16)), aes.final()]));
}
async function exportCode() {
  await click('Exportovat profily');
  fields['Heslo pro přenos'].value(pass);
  fields['Heslo znovu'].value(pass);
  await click('Vytvořit kód');
  assert.equal(await click('Uložit do souboru'), 'Soubor byl uložen.');
  assert.equal(file, fields['Kód pro přenos'].value());
}

(async () => {
  await exportCode();
  assert.ok(sheet.content[1], 'small transfer should render a QR');
  assert.equal(choices.some(c => c.label.includes('Guest')), false);
  const data = decrypt(file);
  assert.deepEqual(data.profiles.map(p => p.id), ['a']);
  assert.equal(data.profiles[0].personal.marks.tab, 'by-date');
  assert.equal(data.settings['home.today'], false);
  assert.doesNotMatch(JSON.stringify(data), /SECRET/);
  settings['accounts.names'].a = 'Changed';
  await click('Importovat profily');
  actions['Načíst ze souboru']();
  await new Promise(setImmediate);
  assert.equal(fields['Kód pro přenos'].value(), file);
  fields['Heslo pro přenos'].value('wrong-password');
  assert.equal(await click('Importovat'), 'Špatné heslo nebo poškozený kód');
  assert.equal(settings['accounts.names'].a, 'Changed');
  fields['Heslo pro přenos'].value(pass);
  assert.equal(await click('Importovat'), 'Profily byly importovány');
  assert.equal(settings['accounts.names'].a, 'Žák');
  assert.equal(settings['accounts.names'].b, 'SECRET');
  BK.profile = BK.profiles[0] = { ...person, id: 'd' };
  await click('Importovat profily');
  fields['Kód pro přenos'].value(file);
  fields['Heslo pro přenos'].value(pass);
  assert.equal((await click('Importovat')).title, 'Přihlaste se k účtům');
  assert.equal(settings['accounts.names'].d, undefined, 'same username must not override a different stable ID');
  settings.customCss = 'x'.repeat(2200);
  await exportCode();
  assert.equal(sheet.content[1], null, 'large transfer should offer a file instead of a QR');
  assert.equal(decrypt(file).settings.customCss, settings.customCss);
  delete ctx.Android;
  actions['Uložit do souboru']();
  await new Promise(setImmediate);
  assert.equal(await download.text(), file);
  await click('Importovat profily');
  actions['Načíst ze souboru']();
  await new Promise(setImmediate);
  assert.equal(fields['Kód pro přenos'].value(), file);
  download = new Blob(['not a transfer']);
  assert.equal(await click('Načíst ze souboru'), 'Neplatný kód pro přenos profilů');
  assert.equal(fields['Kód pro přenos'].value(), '', 'do not leave the previous account ready to import');
  BK.profile = profiles[2];
  assert.equal(await click('Exportovat profily'), 'Nejdřív se přepněte na uložený profil.');
  console.log('Encrypted transfer checks passed');
})().catch(err => { console.error(err); process.exitCode = 1; });
