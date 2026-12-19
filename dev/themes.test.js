'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

function app(saved = {}, dark = true) {
  const nodes = new Map();
  function node() {
    const attrs = new Map();
    const props = new Map();
    return {
      style: { setProperty: (k, v) => props.set(k, v), removeProperty: (k) => props.delete(k), getPropertyValue: (k) => props.get(k) || '' },
      setAttribute: (k, v) => attrs.set(k, String(v)),
      getAttribute: (k) => attrs.get(k) ?? null,
      removeAttribute: (k) => attrs.delete(k),
      remove() { nodes.delete(this.id); }
    };
  }
  const html = node();
  const events = new Map();
  const writes = [];
  const scheme = { matches: dark, addEventListener(_, fn) { this.change = fn; } };
  const BK = {
    settings: { theme: 'bakalari-dark', uiStyle: 'classic', customThemes: {}, ...saved },
    I18N_DICT: {},
    util: { h: node },
    router: { start() {} },
    t: (s) => s,
    mod(id) { return !this.settings['mod.safeMode'] && this.settings['mod.' + id] === true; },
    setting(k, fallback) { return this.settings[k] === undefined ? fallback : this.settings[k]; },
    setSetting(k, v) {
      this.settings[k] = v;
      writes.push([k, v]);
      this.events.emit('setting', { key: k, value: v });
      return Promise.resolve();
    },
    events: {
      on(k, fn) { if (!events.has(k)) events.set(k, []); events.get(k).push(fn); },
      emit(k, value) { (events.get(k) || []).forEach((fn) => fn(value)); }
    },
    native: { setThemeColors: () => Promise.resolve() }
  };
  const context = vm.createContext({
    window: { BK, matchMedia: () => scheme },
    document: {
      documentElement: html,
      createElement: node,
      getElementById: (id) => nodes.get(id) || null,
      head: { appendChild(el) { nodes.set(el.id, el); } },
      body: { appendChild() {} }
    },
    getComputedStyle(el) {
      const id = el.getAttribute('data-theme') || '';
      return {
        colorScheme: el.style.colorScheme || (id === 'bakalari' || /light|2017$|2020$/.test(id) ? 'light' : 'dark'),
        getPropertyValue: (k) => el.style.getPropertyValue(k)
      };
    },
    location: { hash: '' },
    sessionStorage: { getItem: () => null, setItem() {} },
    TextEncoder, TextDecoder,
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    atob: (s) => Buffer.from(s, 'base64').toString('binary')
  });
  for (const file of ['sanitize.js', 'themes.js', 'onboarding.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../assets/js', file), 'utf8'), context, { filename: file });
  }
  return { BK, html, scheme, writes, nodes };
}

test('Baka selection saves its palette and layout, and restores from saved preferences', () => {
  const a = app();
  a.BK.themes.apply('baka-light');
  assert.equal(a.html.getAttribute('data-theme'), 'baka-light');
  assert.equal(a.BK.uiStyle.current(), 'modern');
  assert.equal(a.BK.settings.theme, 'baka-light');
  assert.equal(a.BK.settings.uiStyle, 'modern');
  const b = app(JSON.parse(JSON.stringify(a.BK.settings)));
  b.BK.themes.apply(b.BK.settings.theme, { save: false });
  assert.equal(b.html.getAttribute('data-theme'), 'baka-light');
  assert.equal(b.BK.uiStyle.current(), 'modern');
  assert.equal(b.writes.length, 0);
});

test('changing Android text size combines with the app setting, including after switching themes', () => {
  const { BK, html } = app({ fontScale: 1.1 });
  const size = () => Number(html.style.getPropertyValue('--fs'));
  BK.themes.apply('baka-dark');
  BK.events.emit('insets', { fontScale: 1.3 });
  assert.ok(Math.abs(size() - 1.43) < 0.001);
  BK.themes.setFontScale(1.2);
  BK.themes.apply('bakalari');
  assert.ok(Math.abs(size() - 1.56) < 0.001);
  BK.events.emit('insets', { fontScale: 1 });
  assert.equal(size(), 1.2);
});

test('historical skins select the classic layout and never leak into another skin', () => {
  const a = app();
  for (const id of ['bakalari-2017', 'bakalari-2020', 'bakalari-2020-dark']) {
    a.BK.themes.apply(id);
    assert.equal(a.html.getAttribute('data-history'), id === 'bakalari-2017' ? 'native' : 'hexagons');
    assert.equal(a.BK.uiStyle.current(), 'classic');
    a.BK.themes.apply('baka-dark');
    assert.equal(a.html.getAttribute('data-history'), null);
    assert.equal(a.BK.uiStyle.current(), 'modern');
  }
  a.BK.themes.apply('bakalari');
  assert.equal(a.html.getAttribute('data-history'), null);
  assert.equal(a.html.getAttribute('data-ui'), null);
  assert.equal(a.html.getAttribute('data-theme'), 'bakalari');
});

test('each automatic palette follows Android and keeps its family after reload', () => {
  for (const [id, light, dark] of [['auto', 'bakalari', 'bakalari-dark'],
    ...['baka', 'material', 'material-jade', 'material-rose', 'original', 'daybook', 'steel'].map(p => [p + '-auto', p + '-light', p + '-dark'])]) {
    const a = app({}, false);
    a.BK.themes.apply(id);
    assert.equal(a.html.getAttribute('data-theme'), light);
    a.scheme.matches = true;
    a.scheme.change();
    assert.equal(a.html.getAttribute('data-theme'), dark);
    assert.equal(a.BK.settings.theme, id);
    assert.equal(a.BK.themes.active(), id);
    assert.equal(a.BK.uiStyle.current(), id === 'auto' ? 'classic' : 'modern');
    const saved = app(JSON.parse(JSON.stringify(a.BK.settings)), false);
    saved.BK.themes.apply(null, { save: false });
    assert.equal(saved.html.getAttribute('data-theme'), light);
    assert.equal(saved.BK.themes.family(), a.BK.themes.family());
    assert.equal(saved.BK.themes.active(), id);
  }
});

test('Android night mode overrides a dark WebView without overwriting manual choices', () => {
  const { BK, html, writes } = app({}, true);
  BK.themes.apply('material-jade-auto');
  const count = writes.length;
  BK.events.emit('insets', { nightMode: false, fontScale: 1.35 });
  assert.equal(html.getAttribute('data-theme'), 'material-jade-light');
  assert.equal(html.style.getPropertyValue('--fs'), '1.35');
  BK.events.emit('insets', { nightMode: true });
  assert.equal(html.getAttribute('data-theme'), 'material-jade-dark');
  assert.equal(writes.length, count);
  BK.themes.apply('steel-oled');
  BK.events.emit('insets', { nightMode: false });
  assert.equal(html.getAttribute('data-theme'), 'steel-oled');
  BK.themes.apply('baka-auto');
  assert.equal(html.getAttribute('data-theme'), 'baka-light');
});

test('family and Material color changes keep the mode and never inherit historic tiles', () => {
  const { BK, html } = app();
  BK.themes.apply('bakalari-2017');
  for (const [family, light] of [['apple', 'baka-light'], ['material', 'material-light'], ['daybook', 'daybook-light'],
    ['steel', 'steel-light'], ['baka', 'original-light'], ['classic', 'bakalari']]) {
    BK.themes.apply(BK.themes.forFamily(family));
    assert.equal(BK.themes.active(), light);
    assert.equal(html.getAttribute('data-family'), family);
    assert.equal(html.getAttribute('data-history'), null);
  }
  BK.themes.apply('oled');
  BK.themes.apply(BK.themes.forFamily('material', null, 'material-rose'));
  assert.equal(BK.themes.active(), 'material-rose-oled');
  assert.equal(BK.themes.forFamily('classic'), 'bakalari-dark');
  assert.equal(BK.themes.forFamily('apple'), 'oled');
  const restored = app(JSON.parse(JSON.stringify(BK.settings)));
  restored.BK.themes.apply(null, { save: false });
  assert.equal(restored.BK.themes.group(), 'material-rose');
  assert.equal(restored.BK.themes.family(), 'material');
  assert.equal(restored.html.getAttribute('data-theme'), 'material-rose-oled');
});

test('style switching preserves light and automatic choices and keeps user-defined palettes', () => {
  const a = app();
  a.BK.themes.apply('bakalari');
  a.BK.uiStyle.set('modern');
  assert.equal(a.BK.settings.theme, 'baka-light');
  a.BK.uiStyle.set('classic');
  assert.equal(a.BK.settings.theme, 'bakalari');
  a.BK.themes.apply('auto');
  a.BK.uiStyle.set('modern');
  assert.equal(a.BK.settings.theme, 'baka-auto');
  const custom = a.BK.themes.saveCustom('vlastní', { '--bg': '#123456' });
  a.BK.themes.apply(custom);
  a.BK.uiStyle.set('classic');
  assert.equal(a.BK.themes.active(), custom);
  assert.equal(a.html.style.getPropertyValue('--bg'), '#123456');
});

test('global accents follow light and dark mode without editing the shared theme', () => {
  const { BK, html, scheme } = app({ appearance: { accent: '#ffff00', corners: 'square', motion: 'off' } });
  const color = key => BK.sanitize.parseColor(html.style.getPropertyValue(key));
  BK.themes.apply('baka-auto');
  assert.equal(html.style.getPropertyValue('--accent'), '#FFFF00');
  assert.equal(html.style.getPropertyValue('--radius-m'), '0px');
  scheme.matches = false;
  scheme.change();
  assert.ok(BK.sanitize.contrast(color('--accent'), [255, 255, 255]) >= 4.5);
  assert.ok(BK.sanitize.contrast(color('--accent'), color('--accent-soft')) >= 4.5);
  const id = BK.themes.saveCustom('Ink', { '--accent': '#313131', '--radius-m': '12px', 'color-scheme': 'light' });
  BK.themes.apply(id);
  assert.equal(BK.themes.parseCode(BK.themes.exportCode()).vars['--accent'], '#313131');
  BK.setSetting('appearance', {});
  assert.equal(BK.themes.active(), id);
  assert.equal(html.style.getPropertyValue('--accent'), '#313131');
  assert.equal(html.style.getPropertyValue('--radius-m'), '12px');
  assert.equal(html.getAttribute('data-motion'), null);
});

test('appearance transfers only include known, valid overrides', () => {
  const { BK } = app();
  const clean = BK.themes.cleanAppearance({ spacing: 'compact', corners: ['round'], accent: 'url(x)',
    outlines: 'false', navigation: 'icons', extra: 'private' });
  assert.deepEqual({ ...clean }, { spacing: 'compact', navigation: 'icons' });
});

test('previewing a preset does not overwrite stored preferences', () => {
  const a = app();
  a.BK.themes.apply('bakalari-2020-dark', { save: false });
  assert.equal(a.BK.themes.active(), 'bakalari-2020-dark');
  assert.equal(a.BK.settings.theme, 'bakalari-dark');
  assert.equal(a.writes.length, 0);
});

test('unknown or removed selections fall back to a real classic preset', () => {
  const a = app({ uiStyle: 'modern' });
  a.BK.themes.apply('missing');
  assert.equal(a.BK.themes.active(), 'bakalari-dark');
  assert.equal(a.BK.settings.theme, 'bakalari-dark');
  assert.equal(a.BK.uiStyle.current(), 'classic');
  const id = a.BK.themes.saveCustom('remove me', { '--bg': '#123456' });
  a.BK.themes.apply(id);
  a.BK.themes.deleteCustom('remove me');
  assert.equal(a.BK.themes.active(), 'bakalari-dark');
  assert.equal(a.html.style.getPropertyValue('--bg'), '');
});

test('hiding presets survives restart, preserves auto and leaves only reachable Material colors', () => {
  const { BK, html, scheme } = app();
  const t = BK.themes;
  const hidden = t.listPresets().filter(p => p.family === 'apple' || p.group === 'material' ||
    ['material-jade-dark', 'bakalari-2020-dark'].includes(p.id)).map(p => p.id);
  t.apply('bakalari-2020-dark');
  t.setHidden(hidden);
  assert.equal(html.getAttribute('data-history'), null);
  assert.ok(!hidden.includes(t.active()));
  assert.equal(t.active(), BK.settings.theme);
  assert.equal(t.forFamily('apple'), null);
  assert.equal(t.forFamily('material', null, 'material'), null);
  assert.deepEqual(Array.from(t.materialColors, c => c.label), ['Teal', 'Pink']);
  assert.ok(!hidden.includes(t.forStyle('modern', 'bakalari-dark')));
  t.apply('material-jade-auto');
  scheme.matches = false;
  scheme.change();
  assert.equal(html.getAttribute('data-theme'), 'material-jade-light');
  scheme.matches = true;
  scheme.change();
  assert.equal(html.getAttribute('data-theme'), 'material-jade-dark');
  assert.equal(t.active(), 'material-jade-auto');
  const next = app(JSON.parse(JSON.stringify(BK.settings)));
  const restored = next.BK.themes;
  restored.apply(null, { save: false });
  assert.equal(restored.active(), 'material-jade-auto');
  assert.ok(!restored.listPresets().some(p => hidden.includes(p.id)));
  restored.apply('bakalari-2020-dark');
  assert.ok(!hidden.includes(restored.active()));
  restored.setHidden([]);
  restored.apply('bakalari-2020-dark');
  assert.equal(next.html.getAttribute('data-history'), 'hexagons');
});

test('the last theme is protected, including a custom theme with a hidden base', () => {
  const { BK } = app();
  const t = BK.themes;
  const ids = t.listPresets().map(p => p.id);
  const last = 'bakalari-2017';
  t.setHidden(ids.filter(id => id !== last));
  assert.equal(t.setHidden(ids), false);
  assert.equal(t.active(), last);
  assert.equal(t.forStyle('modern'), last);
  assert.equal(t.forFamily('classic', 'steel-auto'), last);
  const custom = t.saveCustom('Ink', { base: 'steel-oled', '--accent': '#abc' });
  assert.equal(t.setHidden(ids), true);
  assert.equal(t.active(), custom);
  assert.equal(t.family(), 'steel');
  assert.equal(t.families.length, 0);
  assert.equal(t.deleteCustom('Ink'), false);
  const { BK: next, html } = app(JSON.parse(JSON.stringify(BK.settings)));
  next.themes.apply(null, { save: false });
  assert.equal(next.themes.active(), custom);
  assert.equal(html.style.getPropertyValue('--accent'), '#abc');
  next.themes.setHidden(ids.filter(id => id !== 'material-rose-auto'));
  assert.equal(next.themes.deleteCustom('Ink'), true);
  assert.equal(next.themes.active(), 'material-rose-auto');
  assert.equal(next.settings.theme, 'material-rose-auto');
});

test('hidden custom palettes stay editable, retain their base and follow renames across restarts', () => {
  const { BK } = app();
  const t = BK.themes;
  const builtins = t.listPresets().map(p => p.id);
  const vars = { base: 'steel-oled', '--accent': '#abc', '--radius-m': '16px' };
  const id = t.saveCustom('Ink', vars);
  const other = t.saveCustom('Paper', { base: 'bakalari' });
  t.apply(id);
  BK.setSetting('vzhled.editorDraft', { base: 'Ink', vars });
  assert.equal(t.setHidden([...builtins, id]), true);
  assert.equal(t.active(), other);
  assert.equal(BK.settings.theme, other);
  assert.equal(t.resolve(id), other);
  assert.deepEqual({ ...t.vars(id) }, vars);
  assert.deepEqual({ ...t.parseCode(t.exportCode(id)).vars }, vars);
  assert.equal(t.setHidden([...builtins, id, other]), false);
  assert.equal(t.deleteCustom('Paper'), false);
  assert.equal(t.setHidden([...builtins, id], new Map([['Paper', 'Ink']])), false);
  assert.equal(t.setHidden([...builtins, id], new Map([['Ink', 'Žluť & #1']])), true);
  const renamed = 'custom:Žluť & #1';
  const restored = app(JSON.parse(JSON.stringify(BK.settings)));
  const lib = restored.BK.themes;
  lib.apply(null, { save: false });
  assert.equal(lib.active(), other);
  assert.equal(restored.BK.settings['vzhled.editorDraft'].base, 'Žluť & #1');
  assert.deepEqual(Array.from(lib.listPresets(), p => p.id), [other]);
  assert.equal(lib.listPresets(true).find(p => p.id === renamed).hidden, true);
  assert.deepEqual({ ...lib.vars(renamed) }, vars);
  lib.saveCustom('Žluť & #1', { ...vars, '--accent': '#def' });
  assert.equal(lib.active(), other);
  assert.deepEqual(Array.from(lib.listPresets(), p => p.id), [other]);
  assert.equal(lib.setHidden([...builtins, other]), true);
  assert.equal(lib.active(), renamed);
  assert.equal(restored.html.getAttribute('data-theme'), vars.base);
  assert.equal(restored.html.style.getPropertyValue('--accent'), '#def');
  assert.equal(lib.deleteCustom('Žluť & #1'), false);
  assert.equal(lib.setHidden(builtins, new Map([['Žluť & #1', null]])), true);
  assert.equal(lib.active(), other);
  assert.equal(restored.BK.settings['vzhled.editorDraft'], null);
  assert.equal(lib.listPresets(true).some(p => p.id === renamed), false);
});

test('renaming an active custom theme preserves the chosen layout and never replaces a hidden namesake', () => {
  const { BK } = app();
  const t = BK.themes;
  t.apply(t.saveCustom('Blue', { base: 'steel-dark', '--bg': '#234' }));
  BK.uiStyle.set('classic');
  const hidden = t.saveCustom('Hidden', { '--bg': '#567' });
  t.setHidden([hidden]);
  assert.equal(t.setHidden([hidden], new Map([['Blue', 'Hidden']])), false);
  assert.equal(t.active(), 'custom:Blue');
  assert.equal(t.vars(hidden)['--bg'], '#567');
  assert.equal(t.setHidden([hidden], new Map([['Blue', '__proto__']])), true);
  assert.equal(t.active(), 'custom:__proto__');
  assert.equal(BK.settings.theme, t.active());
  assert.equal(BK.uiStyle.current(), 'classic');
  assert.equal(t.vars()['--bg'], '#234');
  assert.equal(t.deleteCustom('Hidden'), true);
  assert.equal(BK.settings.hiddenThemes.includes(hidden), false);
  assert.equal(t.active(), 'custom:__proto__');
});

test('an imported library with every stored theme hidden still has a usable fallback', () => {
  const hiddenThemes = [...app().BK.themes.listPresets().map(p => p.id), 'custom:Only'];
  const { BK } = app({ theme: 'custom:Only', customThemes: { Only: { base: 'bakalari' } }, hiddenThemes });
  BK.themes.apply(null, { save: false });
  assert.equal(BK.themes.active(), 'bakalari-dark');
  assert.deepEqual(Array.from(BK.themes.listPresets(), p => p.id), ['bakalari-dark']);
  assert.equal(BK.themes.listPresets(true).find(p => p.custom).hidden, true);
});

test('theme codes preserve Unicode and filter unsafe variables; system presets export by name', () => {
  const a = app();
  const id = a.BK.themes.saveCustom('Žlutý čaj', { '--bg': '#123456', '--bad': 'url(https://example.invalid)', 'color-scheme': 'light' });
  const code = a.BK.themes.exportCode(id);
  const imported = a.BK.themes.importCode(code);
  assert.equal(imported.name, 'Žlutý čaj 2');
  assert.equal(imported.vars['--bg'], '#123456');
  assert.equal(imported.vars['--bad'], undefined);
  assert.equal(imported.vars['color-scheme'], 'light');
  for (const name of ['auto', 'baka-auto', 'daybook-auto', 'material-jade-auto']) {
    const parsed = a.BK.themes.parseCode(a.BK.themes.exportCode(name));
    assert.equal(parsed.name, a.BK.themes.listPresets().find(p => p.id === name).label);
  }
  assert.throws(() => a.BK.themes.parseCode('BAKATHEME1:not-a-valid-payload'));
});

test('safe mode disables custom CSS without deleting it', () => {
  const a = app({ customCss: '.page { color: red }' });
  a.BK.themes.apply('baka-dark');
  assert.equal(a.nodes.get('user-css').textContent, '.page { color: red }');
  a.BK.themes.setSafe(true);
  assert.equal(a.nodes.has('user-css'), false);
  assert.equal(a.BK.settings.customCss, '.page { color: red }');
  a.BK.themes.setSafe(false);
  assert.equal(a.nodes.get('user-css').textContent, '.page { color: red }');
});

test('preview never saves and neither preview nor manual CSS bypasses global safe mode', () => {
  const saved = '.card { opacity: .8 }';
  const draft = '.card { opacity: .5 }';
  const { BK, nodes, writes } = app({ customCss: saved, 'mod.customCss': true });
  BK.themes.previewCss(draft);
  assert.equal(nodes.get('user-css').textContent, draft);
  BK.themes.previewCss(null);
  assert.equal(nodes.get('user-css').textContent, saved);
  assert.equal(writes.length, 0);
  BK.themes.previewCss(draft);
  BK.setSetting('mod.customCss', false);
  assert.equal(nodes.get('user-css').textContent, saved);
  BK.setSetting('mod.safeMode', true);
  BK.themes.setSafe(true);
  BK.themes.setSafe(false);
  BK.themes.apply('baka-dark');
  BK.themes.previewCss(draft);
  assert.equal(nodes.has('user-css'), false);
  assert.equal(BK.themes.isSafe(), true);
  BK.setSetting('mod.safeMode', false);
  assert.equal(nodes.get('user-css').textContent, saved);
});

test('theme codes preview without writes and carry design families between devices', () => {
  for (const skin of ['baka-light', 'oled', 'material-jade-dark', 'material-rose-oled', 'original-light', 'daybook-dark', 'steel-oled', 'bakalari-2017', 'bakalari-2020-dark']) {
    const source = app();
    source.BK.themes.apply(skin);
    const code = source.BK.themes.exportCode();
    const { BK, html, writes } = app();
    const preview = BK.themes.importCode(code, { save: false });
    assert.equal(preview.vars.base, skin);
    assert.deepEqual(writes, []);
    const entry = BK.themes.importCode(code, { reuse: true });
    BK.themes.apply(entry.id);
    assert.equal(html.getAttribute('data-theme'), skin);
    assert.equal(BK.uiStyle.current(), source.BK.uiStyle.current());
    assert.equal(html.getAttribute('data-history'), source.html.getAttribute('data-history'));
    assert.equal(BK.themes.importCode(code, { reuse: true }).id, entry.id);
    const restored = app(JSON.parse(JSON.stringify(BK.settings)));
    restored.BK.themes.apply(entry.id, { save: false });
    assert.equal(restored.html.getAttribute('data-theme'), skin);
    assert.equal(restored.html.getAttribute('data-family'), source.html.getAttribute('data-family'));
  }
});

test('invalid theme structures and resource variables stay out; long names do not overwrite existing palettes', () => {
  const { BK } = app();
  const encode = obj => 'BAKATHEME1:' + Buffer.from(JSON.stringify(obj)).toString('base64url');
  for (const vars of [[], null, 'x']) assert.throws(() => BK.themes.parseCode(encode({ vars })));
  const name = 'x'.repeat(40);
  BK.themes.saveCustom(name, { '--bg': '#000' });
  const result = BK.themes.importCode(encode({ name, vars: {
    '--bg': '#fff', '--text': 'image-set("https://example.invalid" 1x)', base: 'unknown'
  } }));
  assert.equal(BK.themes.vars('custom:' + name)['--bg'], '#000');
  assert.equal(BK.themes.vars(result.id)['--bg'], '#fff');
  assert.equal(BK.themes.vars(result.id)['--text'], undefined);
  assert.equal(result.vars.base, undefined);
});
