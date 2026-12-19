(async function () {
  'use strict';
  var original = BK.themes.active();
  var presets = BK.themes.listPresets();
  var seen = new Set();
  function row() { return document.querySelector('.ob-style-row'); }
  function label(choice) { return choice.querySelector('.style-name').textContent; }
  function open() {
    row().click();
    var sheet = document.querySelector('.overlay:not(.leaving) .style-picker');
    var choices = Array.from(sheet.querySelectorAll('.style-option'));
    var selected = choices.filter(function (c) { return c.getAttribute('aria-pressed') === 'true'; });
    if (selected.length !== 1 || selected[0].dataset.id !== BK.themes.active() || label(selected[0]) !== row().querySelector('.row-value').textContent) {
      throw new Error('Current layout and selected preview disagree');
    }
    var heading = sheet.querySelector('.sheet-body > .section');
    if (presets.some(function (p) { return p.custom; })) {
      var rect = heading.getBoundingClientRect();
      var first = heading.nextElementSibling.querySelector('.vz-pv').getBoundingClientRect();
      if (first.top - rect.bottom < 8 || (heading.previousElementSibling && rect.top - heading.previousElementSibling.getBoundingClientRect().bottom < 8)) {
        throw new Error('My themes overlaps a preview or its selection outline');
      }
    }
    if (!presets.some(function (p) { return p.family === 'classic'; })) return choices;
    var tile = sheet.querySelector('.mini-tile');
    var fill = getComputedStyle(tile);
    if (fill.backgroundImage === 'none' && fill.backgroundColor === 'rgba(0, 0, 0, 0)') {
      throw new Error('Bakaláři preview has no tile color');
    }
    return choices;
  }
  try {
    var before = presets.map(function (p) { return p.id; }).join('|');
    open();
    document.querySelector('.overlay:not(.leaving) .style-manage').click();
    var manager = document.querySelector('.overlay:not(.leaving) .style-manager');
    manager.querySelector('.style-bulk').click();
    var allCustom = BK.themes.listPresets(true).filter(function (p) { return p.custom; });
    var entries = manager.querySelectorAll('.style-custom');
    if (entries.length !== allCustom.length) throw new Error('Missing custom themes in manager');
    var stored = JSON.stringify(BK.setting('customThemes'));
    if (allCustom.length) {
      entries[0].querySelector('.style-options').click();
      document.querySelector('.overlay:not(.leaving) .style-actions .style-delete').click();
      document.querySelector('.overlay:not(.leaving) .dialog-actions .danger').click();
      await Promise.resolve();
      if (entries[0].isConnected || stored !== JSON.stringify(BK.setting('customThemes'))) {
        throw new Error('Custom theme deletion was not staged');
      }
    }
    manager.querySelector('.sheet-foot .tertiary').click();
    if (BK.themes.listPresets().map(function (p) { return p.id; }).join('|') !== before || BK.themes.active() !== original ||
        JSON.stringify(BK.setting('customThemes')) !== stored) {
      throw new Error('Cancel changed the theme library');
    }
    document.querySelector('.overlay:not(.leaving) .style-option[aria-pressed="true"]').click();
    for (var family of BK.themes.families) {
      var expected = BK.themes.forFamily(family.id);
      open().find(function (c) { return c.dataset.id === expected; }).click();
      if (BK.themes.active() !== expected || row().querySelector('.row-value').textContent !== family.label) {
        throw new Error('Wrong layout or color mode: ' + family.label);
      }
      var colors = family.id === 'material' ? BK.themes.materialColors : [family];
      for (var color of colors) {
        if (family.id === 'material') {
          Array.from(document.querySelectorAll('.vz-colors button')).find(function (c) { return c.textContent === color.label; }).click();
        }
        for (var p of presets.filter(function (p) { return p.group === color.group; })) {
          document.querySelector('.vz-preset[data-id="' + CSS.escape(p.id) + '"]').click();
          await new Promise(function (resolve) { requestAnimationFrame(resolve); });
          if (BK.themes.active() !== p.id || row().querySelector('.row-value').textContent !== family.label) {
            throw new Error('Theme and interface label disagree: ' + p.id);
          }
          if (p.history) {
            var previews = document.querySelectorAll('.vz-presets [data-family="classic"][data-theme]');
            if (!previews.length) throw new Error('Missing Bakaláři previews');
            for (var preview of previews) {
              var tile = preview.querySelector('.mini-tile');
              var style = tile && getComputedStyle(tile);
              if (!tile || !tile.offsetWidth || (style.backgroundImage === 'none' && style.backgroundColor === 'rgba(0, 0, 0, 0)')) {
                throw new Error('Empty Bakaláři preview: ' + preview.dataset.theme);
              }
              if (preview.hasAttribute('data-history') !== (style.clipPath !== 'none')) throw new Error('Wrong tile shape: ' + preview.dataset.theme);
            }
            open().find(function (c) { return c.getAttribute('aria-pressed') === 'true'; }).click();
          }
          seen.add(p.id);
        }
      }
    }
    for (var custom of presets.filter(function (p) { return p.custom; })) {
      open().find(function (c) { return c.dataset.id === custom.id; }).click();
      if (BK.themes.active() !== custom.id || row().querySelector('.row-value').textContent !== custom.label) {
        throw new Error('Custom theme and interface label disagree: ' + custom.id);
      }
      seen.add(custom.id);
    }
    var last = BK.themes.active();
    open().find(function (c) { return c.getAttribute('aria-pressed') === 'true'; }).click();
    if (BK.themes.active() !== last) throw new Error('Reselecting a layout changed its preset');
    if (seen.size !== presets.length) throw new Error('Unreachable theme options');
  } finally {
    BK.themes.apply(original);
  }
  return { ok: true, themes: seen.size };
})();
