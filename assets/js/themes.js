(function () {
  'use strict';
  var BK = window.BK = window.BK || {};
  var dict = BK.I18N_DICT = BK.I18N_DICT || {};
  dict['Výchozí písmo'] = { en: 'Theme default', uk: 'Відповідно до теми', vi: 'Mặc định theo giao diện' };

  var FAMILIES = [
    { id: 'apple', label: 'Apple', group: 'baka' },
    { id: 'material', label: 'Material', group: 'material' },
    { id: 'daybook', label: 'Minimal', group: 'daybook' },
    { id: 'steel', label: 'Minimal Blue', group: 'steel' },
    { id: 'baka', label: 'Baka', group: 'original' },
    { id: 'classic', label: 'Bakaláři', group: 'bakalari' }
  ];
  var MATERIAL_COLORS = [
    { group: 'material', label: 'Purple' },
    { group: 'material-jade', label: 'Teal' },
    { group: 'material-rose', label: 'Pink' }
  ];
  var PRESETS = [];
  FAMILIES.forEach(function (f) {
    var classic = f.id === 'classic';
    function add(group, edition) {
      var light = classic ? 'bakalari' : group + '-light';
      var dark = group + '-dark';
      function mode(id, label, name) {
        PRESETS.push({ id: id, label: label, edition: edition, family: f.id, group: group, mode: name,
          uiStyle: classic ? 'classic' : 'modern', dark: name === 'dark' || name === 'oled',
          auto: name === 'auto', lightId: light, darkId: dark });
      }
      mode(light, 'Světlý režim', 'light');
      mode(dark, 'Tmavý režim', 'dark');
      if (!classic) mode(f.id === 'apple' ? 'oled' : group + '-oled', 'OLED', 'oled');
      mode(classic ? 'auto' : group + '-auto', 'Automatický (systém)', 'auto');
    }
    if (f.id === 'material') MATERIAL_COLORS.forEach(function (c) { add(c.group, f.label + ' ' + c.label); });
    else add(f.group, classic ? 'Bakaláři 4.2' : f.label);
  });
  PRESETS.push(
    { id: 'bakalari-2017', label: 'Světlý režim', edition: 'Bakaláři Android 1.x', family: 'classic', group: 'bakalari', dark: false, uiStyle: 'classic', history: 'native' },
    { id: 'bakalari-2020', label: 'Světlý režim', edition: 'Bakaláři OnLine (2020)', family: 'classic', group: 'bakalari', dark: false, uiStyle: 'classic', history: 'hexagons' },
    { id: 'bakalari-2020-dark', label: 'Tmavý režim', edition: 'Bakaláři OnLine (2020)', family: 'classic', group: 'bakalari', dark: true, uiStyle: 'classic', history: 'hexagons' }
  );

  var FONTS = [
    { id: 'source-sans', label: 'Výchozí písmo', value: '"Source Sans 3", system-ui, sans-serif' },
    { id: 'system', label: 'Systémové písmo', value: 'system-ui, sans-serif' }
  ];

  var CORE_VARS = ['--bg', '--surface', '--surface-2', '--surface-3', '--border', '--text', '--text-2', '--text-3',
    '--accent', '--accent-text', '--accent-soft', '--ok', '--warn', '--danger', '--change', '--change-soft',
    '--cancel', '--cancel-soft', '--added', '--added-soft', '--mark-1', '--mark-2', '--mark-3', '--mark-4',
    '--mark-5', '--nav-bg', '--nav-active', '--nav-inactive', '--appbar-bg', '--appbar-text', '--radius-s',
    '--radius-m', '--radius-l', '--shadow', '--font', '--font-mono', '--fs'];

  var EXT_VARS = ['--border-soft', '--border-strong', '--divider', '--card-border', '--scrim', '--focus',
    '--badge-bg', '--badge-text', '--ongoing', '--ongoing-soft', '--released', '--released-soft', '--allday',
    '--tt-normal-bg', '--tt-normal-border', '--grid-line', '--grid-head-bg', '--grid-row-alt', '--flag-homework',
    '--flag-green', '--flag-violet', '--sender-teacher', '--sender-student', '--sender-parent', '--sender-school',
    '--sender-system', '--abs-unsolved', '--abs-late', '--abs-missed', '--abs-ok', '--abs-school', '--abs-soon',
    '--abs-distance', '--btn-grad', '--tile-outline', '--radius-tab', '--radius-dialog', '--radius-sheet',
    '--radius-tile', '--tab-transform'];

  var GROUPS = [
    { label: 'Plochy', vars: ['--bg', '--surface', '--surface-2', '--surface-3', '--border', '--nav-bg', '--appbar-bg'] },
    { label: 'Text', vars: ['--text', '--text-2', '--text-3', '--appbar-text', '--nav-inactive'] },
    { label: 'Akcent', vars: ['--accent', '--accent-text', '--accent-soft', '--nav-active'] },
    { label: 'Stavy', vars: ['--ok', '--warn', '--danger'] },
    { label: 'Rozvrh', vars: ['--change', '--change-soft', '--cancel', '--cancel-soft', '--added', '--added-soft', '--ongoing', '--ongoing-soft', '--released', '--released-soft', '--allday'] },
    { label: 'Známky', vars: ['--mark-1', '--mark-2', '--mark-3', '--mark-4', '--mark-5'] },
    { label: 'Tvar', vars: ['--radius-s', '--radius-m', '--radius-l', '--shadow'] },
    { label: 'Písmo', vars: ['--font', '--font-mono'] }
  ];

  var html = document.documentElement;
  var inlineKeys = [];
  var mql = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var systemDark = !mql || mql.matches;
  var activeId = 'bakalari-dark';
  var safe = false;
  var previewCss = null;

  try { safe = sessionStorage.getItem('bk-safe') === '1'; } catch (e) { safe = false; }
  if (/[?&]safe=1\b/.test(location.hash)) safe = true;

  function preset(id) {
    return PRESETS.find(function (p) { return p.id === id; });
  }

  function isPreset(id) {
    var p = preset(id);
    return !!p && !p.auto;
  }

  function hiddenThemes() {
    var ids = BK.setting('hiddenThemes');
    return Array.isArray(ids) ? ids : [];
  }

  function isCustom(id) {
    return typeof id === 'string' && id.startsWith('custom:') && Object.prototype.hasOwnProperty.call(customs(), id.slice(7));
  }

  function visibleCustoms(hidden) {
    return Object.keys(customs()).filter(function (name) { return !hidden.includes('custom:' + name); });
  }

  function visiblePresets() {
    var hidden = hiddenThemes();
    if (!hidden.length) return PRESETS;
    var visible = PRESETS.filter(function (p) { return !hidden.includes(p.id); });
    // A settings import can replace the last visible custom theme.
    return visible.length || visibleCustoms(hidden).length ? visible : [preset('bakalari-dark')];
  }

  function selection(id) {
    var p = preset(id);
    var hidden = hiddenThemes();
    if ((p || isCustom(id)) && !hidden.includes(id)) return id;
    var visible = visiblePresets();
    if (!visible.length) return 'custom:' + visibleCustoms(hidden).sort()[0];
    if (p) {
      var related = forFamily(p.family, id, p.group) || forFamily(p.family, id);
      if (related) return related;
    }
    return (visible.find(function (v) { return v.id === 'bakalari-dark'; }) || visible[0]).id;
  }

  // Auto and custom themes still need their underlying colors even if the standalone choice is hidden.
  function palette(id) {
    var p = preset(id);
    return p && p.auto ? (systemDark ? p.darkId : p.lightId) : id;
  }

  function resolve(id) {
    return palette(selection(id));
  }

  // The manager stages visibility, renames and deletions against the original names.
  function setHidden(ids, edits) {
    var hidden = PRESETS.filter(function (p) { return ids.includes(p.id); }).map(function (p) { return p.id; });
    var usable = hidden.length < PRESETS.length;
    var all = customs();
    var next = edits && edits.size ? Object.create(null) : null;
    for (var name of Object.keys(all)) {
      var target = next && edits.has(name) ? edits.get(name) : name;
      if (target === null) continue;
      if (next) {
        if (!target || target in next) return false;
        next[target] = all[name];
      }
      if (ids.includes('custom:' + name)) hidden.push('custom:' + target);
      else usable = true;
    }
    if (!usable) return false;
    var activeName = activeId.startsWith('custom:') && activeId.slice(7);
    if (next) {
      BK.setSetting('customThemes', next);
      var draft = BK.setting('vzhled.editorDraft');
      if (draft && edits.has(draft.base)) {
        var base = edits.get(draft.base);
        BK.setSetting('vzhled.editorDraft', base ? Object.assign({}, draft, { base: base }) : null);
      }
    }
    BK.setSetting('hiddenThemes', hidden);
    if (next && edits.has(activeName)) {
      var renamed = edits.get(activeName);
      if (renamed) activeId = 'custom:' + renamed;
      apply(renamed ? activeId : 'bakalari-dark');
    } else if (hidden.includes(activeId)) apply(activeId);
    return true;
  }

  function family() {
    return html.getAttribute('data-family') || (BK.uiStyle.current() === 'modern' ? 'apple' : 'classic');
  }

  function group() {
    var p = preset(html.getAttribute('data-theme'));
    return p ? p.group : FAMILIES.find(function (f) { return f.id === family(); }).group;
  }

  function defaultBase(scheme) {
    if (BK.uiStyle.current() === 'modern') return scheme === 'light' ? 'baka-light' : 'baka-dark';
    return scheme === 'light' ? 'bakalari' : 'bakalari-dark';
  }

  function forFamily(target, id, color) {
    id = id || activeId;
    var p = preset(id);
    if (!p) {
      var saved = customs()[id.slice(7)] || {};
      p = preset(saved.base) || preset(defaultBase(saved['color-scheme']));
    }
    var mode = p.mode || (p.dark ? 'dark' : 'light');
    if (target === 'classic' && mode === 'oled') mode = 'dark';
    var first, match;
    for (var v of visiblePresets()) {
      if (v.family !== target || (color && v.group !== color)) continue;
      if (v === p) return p.id;
      if (!first) first = v;
      if (!match && v.mode === mode) match = v;
    }
    return match ? match.id : first ? first.id : null;
  }

  function forStyle(style, id) {
    id = id || activeId;
    var p = preset(id);
    if (!p) return selection(id);
    var visible = visiblePresets();
    if (p.uiStyle === style && visible.includes(p)) return id;
    var target = visible.find(function (v) { return v.uiStyle === style; });
    return target ? forFamily(target.family, id) : selection(id);
  }

  function customs() {
    var c = BK.setting('customThemes', {});
    return c && typeof c === 'object' ? c : {};
  }

  function clearInline() {
    inlineKeys.forEach(function (k) { html.style.removeProperty(k); });
    inlineKeys = [];
  }

  function setInline(k, v) {
    html.style.setProperty(k, v);
    if (inlineKeys.indexOf(k) < 0) inlineKeys.push(k);
  }

  function validVar(k, v) {
    return /^--[a-z0-9-]{1,80}$/.test(k) && typeof v === 'string' && v.length < 300 &&
      !/[;{}<>\\]|\/\*|(?:url|image-set|image|src|cross-fade)\s*\(|expression|@import/i.test(v);
  }

  // keep timetable measurements and labels on the same scale
  var deviceScale = 1;
  BK.events.on('insets', function (v) {
    var resized = v.fontScale && v.fontScale !== deviceScale;
    if (resized) deviceScale = v.fontScale;
    if (typeof v.nightMode === 'boolean' && v.nightMode !== systemDark) {
      systemDark = v.nightMode;
      if (followsSystem()) return apply(activeId, { save: false });
    }
    if (resized) applyFont();
  });

  function applyFont() {
    var f = BK.setting('font', 'source-sans');
    var preset = FONTS.filter(function (x) { return x.id === f; })[0];
    if (preset && f !== 'source-sans') setInline('--font', preset.value);
    var scale = parseFloat(BK.setting('fontScale', 1));
    if (!(scale >= 0.7 && scale <= 1.6)) scale = 1;
    setInline('--fs', String(scale * deviceScale));
  }

  function isSafe() {
    return safe || BK.setting('mod.safeMode', false) === true;
  }

  function applyCss() {
    var css = previewCss === null ? BK.setting('customCss', '') : previewCss;
    var el = document.getElementById('user-css');
    if (isSafe() || !css || (BK.themes.cssError && BK.themes.cssError(css))) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement('style');
      el.id = 'user-css';
    }
    if (el.textContent !== css) el.textContent = css;
    if (!el.parentNode) document.head.appendChild(el);
  }

  function preview(css) {
    previewCss = typeof css === 'string' && BK.mod('customCss') && !isSafe() ? css : null;
    applyCss();
  }

  BK.events.on('setting', function (e) {
    if (e.key === 'appearance') apply(activeId, { save: false });
    if (e.key === 'mod.safeMode' || e.key === 'mod.customCss') {
      preview(null);
      if (e.key === 'mod.safeMode') pushColors();
    }
  });
  BK.events.on('settingsLoaded', function () { preview(null); });

  function toHex(v) {
    v = String(v || '').trim();
    var c = BK.sanitize.parseColor(v);
    return c ? rgbHex(c) : null;
  }

  function rgbHex(c) {
    return '#' + c.slice(0, 3).map(function (n) {
      var s = Math.max(0, Math.min(255, Math.round(n))).toString(16);
      return s.length < 2 ? '0' + s : s;
    }).join('').toUpperCase();
  }

  function pushColors() {
    var cs = getComputedStyle(html);
    var get = function (k) { return toHex(cs.getPropertyValue(k)); };
    var colors = {
      bg: get('--bg'), surface: get('--surface'), text: get('--text'), text2: get('--text-2'),
      accent: get('--accent'), accentText: get('--accent-text'), change: get('--change'),
      cancel: get('--cancel'), added: get('--added'), dark: isDark()
    };
    BK.native.setThemeColors(JSON.stringify(colors)).catch(function () {});
    return colors;
  }

  function isDark() {
    var scheme = getComputedStyle(html).colorScheme || '';
    if (scheme.indexOf('dark') >= 0) return true;
    if (scheme.indexOf('light') >= 0) return false;
    var bg = BK.sanitize.parseColor(getComputedStyle(html).getPropertyValue('--bg'));
    return bg ? BK.sanitize.contrast(bg, [0, 0, 0, 1]) < 7 : true;
  }

  var appearanceOptions = {
    spacing: [['compact', 'Kompaktní'], ['roomy', 'Volné']],
    corners: [['square', 'Hranaté'], ['soft', 'Mírně zaoblené'], ['round', 'Kulaté']],
    titles: [['small', 'Malé'], ['large', 'Velké']],
    navigation: [['both', 'Ikony a text'], ['icons', 'Pouze ikony'], ['text', 'Pouze text']],
    motion: [['quick', 'Rychlý posun'], ['fade', 'Prolnutí'], ['off', 'Bez pohybu']]
  };

  function cleanAppearance(source) {
    var out = {};
    if (!source || typeof source !== 'object' || Array.isArray(source)) return out;
    Object.keys(appearanceOptions).forEach(function (key) {
      if (appearanceOptions[key].some(function (o) { return o[0] === source[key]; })) out[key] = source[key];
    });
    if (source.outlines === true) out.outlines = true;
    if (typeof source.accent === 'string' && /^#[\da-f]{6}$/i.test(source.accent)) out.accent = source.accent.toUpperCase();
    return out;
  }

  function applyAccent(hex) {
    var rgb = BK.sanitize.parseColor(hex);
    var dark = isDark();
    var edge = dark ? 255 : 0;
    var cs = getComputedStyle(html);
    var surfaces = ['--bg', '--surface', '--surface-2'].map(function (k) {
      return BK.sanitize.parseColor(cs.getPropertyValue(k)) || (dark ? [20, 20, 20] : [255, 255, 255]);
    });
    // keep the original swatch when possible, including on tinted buttons
    var ink, tint;
    for (var i = 0; i <= 20; i++) {
      ink = rgb.slice(0, 3).map(function (v) { return Math.round(v + (edge - v) * i / 20); });
      tint = ink.map(function (v, j) { return Math.round(surfaces[1][j] * .88 + v * .12); });
      if (BK.sanitize.contrast(ink, tint) >= 4.5 &&
          surfaces.every(function (s) { return BK.sanitize.contrast(ink, s) >= 4.5; })) break;
    }
    setInline('--accent', rgbHex(ink));
    setInline('--accent-soft', rgbHex(tint));
    setInline('--accent-text', BK.sanitize.contrast(ink, [255, 255, 255]) >= 4.5 ? '#FFFFFF' : '#000000');
    ['--accent-fill', '--btn-grad', '--nav-active', '--focus', '--on-accent-soft', '--on-secondary-soft'].forEach(function (k) {
      setInline(k, 'var(--accent)');
    });
    setInline('--secondary-soft', 'var(--accent-soft)');
  }

  function applyAppearance() {
    var prefs = cleanAppearance(BK.setting('appearance'));
    Object.keys(appearanceOptions).concat('outlines', 'accent').forEach(function (key) {
      if (prefs[key]) html.setAttribute('data-' + key, prefs[key]);
      else html.removeAttribute('data-' + key);
    });
    if (prefs.corners) {
      var radius = { square: 0, soft: 10, round: 22 }[prefs.corners];
      ['m', 'l', 'dialog', 'sheet', 'tile'].forEach(function (k) { setInline('--radius-' + k, radius + 'px'); });
      ['--radius-s', '--radius-tab', '--control-radius'].forEach(function (k) { setInline(k, Math.round(radius * .6) + 'px'); });
    }
    if (prefs.accent) applyAccent(prefs.accent);
  }

  function apply(id, opts) {
    opts = opts || {};
    if (opts.restore && opts.save !== false && isCustom(id)) {
      var hidden = hiddenThemes();
      if (hidden.includes(id)) BK.setSetting('hiddenThemes', hidden.filter(function (other) { return other !== id; }));
    }
    var wanted = selection(id || BK.setting('theme', 'bakalari-dark'));
    var real = palette(wanted);
    var p = preset(wanted);
    var style = p ? p.uiStyle : BK.setting('uiStyle', 'classic');
    clearInline();
    if (real.indexOf('custom:') === 0) {
      var vars = customs()[real.slice(7)] || {};
      var base = isPreset(vars.base) && preset(vars.base);
      if (base && wanted !== activeId && opts.save !== false) style = base.uiStyle;
      if (base && base.uiStyle === style) p = base;
      html.setAttribute('data-theme', p ? p.id : 'custom');
      var dark = vars['color-scheme'] || '';
      html.style.colorScheme = dark === 'light' || dark === 'dark' ? dark : '';
      Object.keys(vars).forEach(function (k) {
        if (validVar(k, vars[k])) setInline(k, vars[k]);
      });
    } else {
      html.style.colorScheme = '';
      html.setAttribute('data-theme', real);
    }
    html.setAttribute('data-family', p ? p.family : style === 'modern' ? 'apple' : 'classic');
    if (p && p.history) html.setAttribute('data-history', p.history);
    else html.removeAttribute('data-history');
    activeId = wanted;
    BK.uiStyle.apply(style);
    applyFont();
    applyCss();
    applyAppearance();
    if (opts.save !== false && wanted !== BK.setting('theme')) BK.setSetting('theme', wanted);
    if (opts.save !== false && style !== BK.setting('uiStyle', 'classic')) BK.setSetting('uiStyle', style);
    var colors = pushColors();
    BK.events.emit('theme', { id: wanted, resolved: real, colors: colors });
    return real;
  }

  function vars(id) {
    var real = isCustom(id) ? id : resolve(id || activeId);
    var out = {};
    if (real.indexOf('custom:') === 0) {
      var saved = customs()[real.slice(7)] || {};
      Object.keys(saved).forEach(function (k) { out[k] = saved[k]; });
      return out;
    }
    var probe = document.createElement('div');
    probe.setAttribute('data-theme', real);
    var p = preset(real);
    probe.setAttribute('data-family', p.family);
    if (p.uiStyle === 'modern') probe.setAttribute('data-ui', 'modern');
    if (p.history) probe.setAttribute('data-history', p.history);
    probe.style.display = 'none';
    document.body.appendChild(probe);
    var cs = getComputedStyle(probe);
    CORE_VARS.concat(EXT_VARS).forEach(function (k) {
      var v = cs.getPropertyValue(k).trim();
      if (v) out[k] = v;
    });
    out['color-scheme'] = (cs.colorScheme || '').indexOf('light') >= 0 ? 'light' : 'dark';
    probe.remove();
    return out;
  }

  function cleanVars(v) {
    var out = {};
    Object.keys(v || {}).sort().forEach(function (k) {
      if (k === 'base' && isPreset(v[k])) out.base = v[k];
      else if (k === 'color-scheme') {
        if (v[k] === 'light' || v[k] === 'dark') out[k] = v[k];
      } else if (validVar(k, v[k])) out[k] = v[k];
    });
    return out;
  }

  function cleanName(name) {
    var s = typeof name === 'string' ? name.replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 40) : '';
    return s.replace(/[\ud800-\udbff]$/, '');
  }

  function saveCustom(name, v) {
    name = cleanName(name);
    if (!name) throw new Error(BK.t('Zadejte název motivu'));
    var all = Object.assign(Object.create(null), customs());
    all[name] = cleanVars(v);
    BK.setSetting('customThemes', all);
    if (activeId === 'custom:' + name) apply(activeId, { save: false });
    return 'custom:' + name;
  }

  function deleteCustom(name) {
    return setHidden(hiddenThemes(), new Map([[name, null]]));
  }

  function setCustomCss(css) {
    previewCss = null;
    BK.setSetting('customCss', String(css || ''));
    applyCss();
    pushColors();
  }

  function setSafe(on) {
    safe = !!on;
    try { sessionStorage.setItem('bk-safe', safe ? '1' : '0'); } catch (e) { safe = !!on; }
    preview(null);
    pushColors();
    BK.events.emit('safemode', isSafe());
  }

  function b64urlEncode(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function b64urlDecode(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function encodeCode(name, colors, css, base) {
    var vars = cleanVars(colors);
    if (isPreset(base)) vars.base = base;
    return 'BAKATHEME1:' + b64urlEncode(JSON.stringify({ name: name, vars: vars, css: css || '' }));
  }

  function exportCode(name) {
    var id = name && name.indexOf('custom:') !== 0 && !preset(name) ? 'custom:' + name : (name || activeId);
    var p = preset(id);
    var label = id.indexOf('custom:') === 0 ? id.slice(7) : p ? p.edition + ' · ' + BK.t(p.label) : id;
    var colors = vars(id);
    var base = p ? resolve(id) : colors.base;
    if (!base || (id === activeId && preset(base) && preset(base).uiStyle !== BK.uiStyle.current())) {
      base = defaultBase(colors['color-scheme']);
    }
    return encodeCode(label, colors, BK.setting('customCss', ''), base);
  }

  function parseCode(code) {
    var s = String(code || '').trim();
    if (s.length > 960000 || s.indexOf('BAKATHEME1:') !== 0) throw new Error(BK.t('Neplatný kód motivu'));
    var obj;
    try { obj = JSON.parse(b64urlDecode(s.slice(11).replace(/\s+/g, ''))); } catch (e) { throw new Error(BK.t('Neplatný kód motivu')); }
    return cleanTheme(obj);
  }

  function cleanTheme(obj) {
    if (!obj || !obj.vars || typeof obj.vars !== 'object' || Array.isArray(obj.vars) || Object.keys(obj.vars).length > 256) {
      throw new Error(BK.t('Neplatný kód motivu'));
    }
    if (typeof obj.css === 'string' && obj.css.length > 100000) throw new Error(BK.t('CSS je příliš dlouhé'));
    return { name: cleanName(obj.name) || BK.t('Importovaný motiv'), vars: cleanVars(obj.vars), css: typeof obj.css === 'string' ? obj.css : '' };
  }

  function importCode(code, opts) {
    var t = parseCode(code);
    if (opts && opts.save === false) return t;
    var name = t.name;
    var all = customs();
    var base = name;
    for (var n = 2; Object.prototype.hasOwnProperty.call(all, name); n++) {
      if (opts && opts.reuse && Object.keys(all[name]).length === Object.keys(t.vars).length &&
          Object.keys(t.vars).every(function (key) { return all[name][key] === t.vars[key]; })) {
        t.name = name;
        t.id = 'custom:' + name;
        return t;
      }
      var suffix = ' ' + n;
      name = cleanName(base.slice(0, 40 - suffix.length)) + suffix;
    }
    t.name = name;
    t.id = saveCustom(name, t.vars);
    return t;
  }

  function followsSystem() {
    var p = preset(activeId);
    return p && p.auto;
  }

  // Android WebView reports the host activity theme, not the system setting
  if (mql && !window.Android) {
    var onScheme = function () {
      systemDark = mql.matches;
      if (followsSystem()) apply(activeId, { save: false });
    };
    if (mql.addEventListener) mql.addEventListener('change', onScheme);
    else if (mql.addListener) mql.addListener(onScheme);
  }

  BK.themes = {
    FONTS: FONTS,
    allFamilies: FAMILIES,
    get families() {
      var visible = visiblePresets();
      return FAMILIES.filter(function (f) { return visible.some(function (p) { return p.family === f.id; }); });
    },
    get materialColors() {
      var visible = visiblePresets();
      return MATERIAL_COLORS.filter(function (c) { return visible.some(function (p) { return p.group === c.group; }); });
    },
    family: family,
    group: group,
    forFamily: forFamily,
    EXT_VARS: EXT_VARS,
    GROUPS: GROUPS,
    setHidden: setHidden,
    listPresets: function (includeHidden) {
      var hidden = hiddenThemes();
      var names = includeHidden ? Object.keys(customs()) : visibleCustoms(hidden);
      var visible = visiblePresets();
      return (includeHidden ? PRESETS : visible).map(function (p) {
        var name = BK.t(p.label);
        return Object.assign({}, p, { label: p.edition + ' · ' + name, shortLabel: name, custom: false, hidden: !!includeHidden && !visible.includes(p) });
      })
        .concat(names.sort().map(function (n) {
          var id = 'custom:' + n;
          return { id: id, label: n, custom: true, hidden: hidden.includes(id) };
        }));
    },
    active: function () { return activeId; },
    resolve: resolve,
    forStyle: forStyle,
    apply: apply,
    vars: vars,
    saveCustom: saveCustom,
    cleanName: cleanName,
    deleteCustom: deleteCustom,
    setCustomCss: setCustomCss,
    previewCss: preview,
    isSafe: isSafe,
    encodeCode: encodeCode,
    defaultBase: defaultBase,
    basePreset: function (id) { return isPreset(id) ? preset(id) : null; },
    setSafe: setSafe,
    exportCode: exportCode,
    importCode: importCode,
    parseCode: parseCode,
    cleanTheme: cleanTheme,
    appearanceOptions: appearanceOptions,
    cleanAppearance: cleanAppearance,
    isDark: isDark,
    setFont: function (id) { BK.setSetting('font', id); apply(activeId, { save: false }); },
    setFontScale: function (v) { BK.setSetting('fontScale', v); apply(activeId, { save: false }); }
  };
})();
