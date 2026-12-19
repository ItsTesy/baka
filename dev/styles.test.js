'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const scripts = ['themes.js', 'onboarding.js', 'views/settings.js', 'views/styles.js'].map(file =>
  new vm.Script(readFileSync(join(__dirname, '../assets/js', file), 'utf8'), { filename: file }));
const image = { ok: true, data: 'data:image/jpeg;base64,/9j/2Q==' };
const font = { ok: true, name: 'Local.woff2', data: 'data:font/woff2;base64,d09GMg==' };
const noop = () => {};

function app(settings = {}) {
  const events = {}, plugins = {}, saved = new Map(), buttons = {}, fields = {}, sliders = {}, notices = [];
  const state = { token: 1, saved, buttons, fields, sliders, notices };
  function h(tag, props, ...children) {
    return { ...props, tag, firstChild: children[0], dataset: {}, classList: { add: noop, remove: noop },
      append: noop, appendChild: noop, replaceChildren: noop, addEventListener(name, fn) { this[name] = fn; },
      setAttribute(k, v) { this[k] = v; }, getAttribute(k) { return this[k]; }, removeAttribute(k) { delete this[k]; },
      remove() { if (this === state.image) state.image = null; if (this === state.css) state.css = null; },
      style: { setProperty(k, v) { this[k] = v; }, removeProperty(k) { delete this[k]; } } };
  }
  const body = h('body');
  body.prepend = img => { state.image = img; };
  const document = { body, documentElement: h(), fonts: new Set(), createElement: h,
    getElementById: id => id === 'user-css' && state.css, head: { appendChild(el) { state.css = el; } } };
  const BK = {
    events: { on(key, fn) { (events[key] ||= []).push(fn); }, emit(key, data) { events[key]?.forEach(fn => fn(data)); } },
    settings, session: 1, profile: { id: 'a' }, router: { token: () => state.token }, route: noop, modules: [],
    mods: { add(id, group, title, description, draw) { plugins[id] = draw; },
      get: (key, fallback) => state[key] ?? fallback, async put(key, value) { state[key] = value; return true; } },
    mod: id => !settings['mod.safeMode'] && !!settings['mod.' + id],
    setting: (key, fallback) => settings[key] === undefined ? fallback : settings[key],
    setSetting(key, value) { settings[key] = value; BK.events.emit('setting', { key, value }); },
    native: { pickStyle: async () => state.file, setThemeColors: async () => {} },
    sanitize: { parseColor: () => null }, util: { h }, t: s => s,
    ui: { card: h, row: h, section: h, icon: h, tileGrid: h, list: h,
      toast: s => notices.push(s), button(o) { buttons[o.label] = o.onClick; return h(); },
      sheet(o) { state.sheet = o; return { close: noop }; },
      segmented: o => ({ el: h(), value: () => o.value }),
      checkbox(o) { return { el: h(), checked: () => !!o.checked }; },
      toggle(o) { return { el: h(), input: h(), checked: () => o.checked }; },
      slider(o) { sliders[o.label] = o; return { el: h(), input: { value: o.value } }; },
      select(o) { state.select = o; return { el: h() }; },
      field(o) { const input = h(); return fields[o.label] = { el: h(), input, setError(s) { this.error = s; },
        value(v) { if (v !== undefined) o.value = v; return o.value; }, type(v) { o.value = v; input.input(); } }; }
    }
  };
  const localStorage = {
    getItem(k) { if (state.blocked) throw new Error(); return saved.get(k); },
    setItem(k, v) { if (state.full) throw new Error(); saved.set(k, v); },
    removeItem: k => saved.delete(k)
  };
  const context = vm.createContext({ window: { BK, Android: {}, localStorage }, document, location: { hash: '' },
    getComputedStyle: () => ({ colorScheme: 'dark', getPropertyValue: () => '' }), TextEncoder, TextDecoder, btoa, atob,
    setTimeout, clearTimeout, Image: class { async decode() {} }, FontFace: class { async load() { if (state.badFont) throw new Error(); return this; } } });
  scripts.forEach(script => script.runInContext(context));
  return Object.assign(state, { BK, document, open(id) { BK.setSetting('mod.' + id, true); return plugins[id](h()); } });
}

test('live CSS reverts on route exit, keeps drafts separate and rejects escaped network imports', () => {
  const original = 'body { color: red }';
  const a = app({ customCss: original });
  const close = a.open('customCss');
  const editor = a.fields['Vlastní CSS'];
  editor.type('.card { color: blue }');
  assert.equal(a.css.textContent, '.card { color: blue }');
  assert.equal(a.BK.settings.customCss, original);
  editor.type('body { background: u\\72l(https://example.invalid/a) }');
  assert.ok(editor.error);
  assert.equal(a.css.textContent, original);
  editor.type('p { content: \"/*\"; background: image-set(url(https://example.invalid/a) 1x) }');
  assert.ok(editor.error);
  assert.equal(a.css.textContent, original);
  editor.type('body { display: none }');
  close();
  assert.equal(a.css.textContent, original);
  assert.equal(a.BK.settings['vzhled.cssDraft'], 'body { display: none }');
});

test('theme gallery previews and saves a shared palette without running its CSS or changing the active layout', async () => {
  const a = app({ customCss: 'p { color: blue }' });
  a.open('themeStore');
  const code = a.BK.themes.encodeCode('Světlý', { '--bg': '#abc' }, 'body { display: none }', 'baka-light');
  a.fields['Kód motivu'].value(code);
  a.buttons['Náhled']();
  assert.equal(a.sheet.title, 'Světlý');
  a.buttons['Uložit do galerie']();
  await Promise.resolve();
  assert.equal(a.themeStore[0].vars['--bg'], '#abc');
  assert.equal(a.BK.themes.active(), 'bakalari-dark');
  assert.equal(a.BK.settings.customThemes, undefined);
  a.buttons['Náhled']();
  a.buttons['Použít']();
  assert.equal(a.BK.uiStyle.current(), 'modern');
  assert.equal(a.css.textContent, 'p { color: blue }');
});

test('gallery style changes cannot select a removed family or a hidden mode', () => {
  const a = app();
  const t = a.BK.themes;
  t.setHidden(t.listPresets().filter(p => p.family === 'classic' || p.id === 'steel-dark').map(p => p.id));
  a.open('themeStore');
  a.fields['Kód motivu'].value(t.encodeCode('Ink', {}, '', 'bakalari-2020-dark'));
  a.buttons['Náhled']();
  assert.ok(!a.select.options.some(o => o.value === 'classic'));
  assert.ok(a.select.options.some(o => o.value === a.select.value));
  a.select.onChange('steel');
  a.buttons['Použít']();
  assert.equal(t.family(), 'steel');
  assert.notEqual(t.vars().base, 'steel-dark');
  assert.equal(t.forFamily('classic'), null);
});

test('applying a previously hidden gallery theme restores its existing id without exposing other hidden themes', () => {
  const a = app();
  const t = a.BK.themes;
  const vars = { base: 'steel-dark', '--bg': '#123456' };
  const id = t.saveCustom('Ink', vars);
  const other = t.saveCustom('Other', {});
  t.setHidden([id, other, 'material-jade-dark']);
  a.open('themeStore');
  a.fields['Kód motivu'].value(t.encodeCode('Ink', vars));
  a.buttons['Náhled']();
  assert.equal(t.listPresets().some(p => p.custom), false);
  a.buttons['Použít']();
  assert.equal(t.active(), id);
  assert.deepEqual(Array.from(t.listPresets().filter(p => p.custom), p => p.id), [id]);
  assert.deepEqual(Array.from(a.BK.settings.hiddenThemes).sort(), [other, 'material-jade-dark']);
});

test('a custom-only gallery can import without reintroducing a built-in style', () => {
  const a = app();
  const t = a.BK.themes;
  const ids = t.listPresets().map(p => p.id);
  t.apply(t.saveCustom('Ink', { base: 'steel-oled' }));
  t.setHidden(ids);
  a.open('themeStore');
  a.fields['Kód motivu'].value(t.encodeCode('Paper', { 'color-scheme': 'light' }));
  a.buttons['Náhled']();
  a.buttons['Použít']();
  assert.equal(t.active(), 'custom:Paper');
  assert.equal(a.BK.uiStyle.current(), 'modern');
  assert.ok(t.listPresets().every(p => p.custom));
});

test('font selection requires decoder success, survives safe mode and removal restores the stock face', async () => {
  const a = app();
  a.open('fontSwitcher');
  a.file = font;
  a.badFont = true;
  await a.buttons['Přidat písmo']();
  assert.equal(a.saved.size, 0);
  assert.match(a.notices.pop(), /WOFF2/);
  a.badFont = false;
  await a.buttons['Přidat písmo']();
  assert.match(a.document.body.style['--font'], /BakaLocal/);
  assert.equal(JSON.stringify(a.BK.settings).includes('base64'), false);
  a.BK.setSetting('mod.safeMode', true);
  assert.equal(a.document.fonts.size, 0);
  a.BK.setSetting('mod.safeMode', false);
  await Promise.resolve();
  assert.equal(a.document.fonts.size, 1);
  a.buttons['Odebrat písmo']();
  assert.equal(a.document.body.style['--font'], undefined);
  assert.equal(a.saved.size, 0);
});

test('wallpaper excludes stale picker results and guest writes, and is hidden when privacy mode is on', async () => {
  const a = app();
  a.open('customBackgrounds');
  a.file = image;
  const pending = a.buttons['Vybrat tapetu']();
  a.token++;
  await pending;
  assert.equal(a.saved.size, 0);
  a.BK.profile.oneTime = true;
  a.open('customBackgrounds');
  await a.buttons['Vybrat tapetu']();
  assert.equal(a.saved.size, 0);
  assert.equal(a.image.src, image.data);
  a.BK.setSetting('mod.privacy', true);
  assert.equal(a.image, null);
  a.BK.setSetting('mod.privacy', false);
  assert.equal(a.image.src, image.data);
  a.BK.session++;
  a.BK.events.emit('settingsLoaded');
  assert.equal(a.image, null);
});

test('file origins blocking local storage can still adjust and reset the session wallpaper', async () => {
  const a = app();
  a.blocked = true;
  a.open('customBackgrounds');
  a.file = image;
  await a.buttons['Vybrat tapetu']();
  a.sliders['Krytí'].onChange(50);
  a.sliders['Rozmazání'].onChange(8);
  a.open('customBackgrounds');
  assert.equal(a.image.style.opacity, '0.5');
  assert.equal(a.image.style.filter, 'blur(8px)');
  a.buttons['Obnovit']();
  assert.equal(a.image.style.filter, '');
  assert.notEqual(a.image.style.opacity, '0.5');
  assert.equal(a.saved.size, 0);
  a.buttons['Odstranit tapetu']();
  assert.equal(a.image, null);
});

test('storage quota failures preserve the previous wallpaper', async () => {
  const a = app();
  a.open('customBackgrounds');
  a.file = image;
  await a.buttons['Vybrat tapetu']();
  a.full = true;
  a.file = { ok: true, data: 'data:image/jpeg;base64,AABB' };
  await a.buttons['Vybrat tapetu']();
  assert.equal(a.image.src, image.data);
  assert.match(a.notices.pop(), /uložit/);
});
