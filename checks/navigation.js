(async function () {
  'use strict';
  function assert(ok, message) { if (!ok) throw new Error(message); }
  function frame() { return new Promise(function (done) { requestAnimationFrame(done); }); }
  async function positioned(y) {
    // the native scroll view can report the prior offset until the next layout commit
    var until = performance.now() + 220;
    var stable = 0;
    do {
      await frame();
      stable = Math.abs(scrollY - y) < 2 ? stable + 1 : 0;
    } while (stable < 2 && performance.now() < until);
    assert(stable === 2, 'Expected scroll ' + y + ', got ' + scrollY + ' on ' + location.hash);
  }
  async function navigate(action, y) {
    var changed = new Promise(function (done) { window.addEventListener('hashchange', done, { once: true }); });
    action();
    await changed;
    await positioned(y);
  }
  var list = '#/mods';
  assert(location.hash === list, 'Open the mods list before checking navigation');
  var query = document.querySelector('.mods-tools input[type=search]').value;
  var reduced = BK.ui.reducedMotion();
  function moving() {
    var page = document.querySelector('#view .page');
    var header = document.querySelector('#appbar .bar-row');
    var stage = page.closest('.route-stage');
    assert(stage && stage.contains(header) && !stage.contains(document.getElementById('dock')), 'The dock moved with the page or the header was left behind');
    for (var node of [page, header]) {
      var style = getComputedStyle(node);
      assert(style.transform === 'none' && style.opacity === '1', 'Header and content moved separately');
    }
    return getComputedStyle(stage).animationName === 'page-in';
  }
  window.scrollTo(0, 0);
  await frame();
  var target = document.querySelector('.mods-tools');
  function touch(name, y, x, node) {
    var points = [{ identifier: 0, clientX: x == null ? 120 : x, clientY: y }];
    var event = new Event(name, { bubbles: true, cancelable: true });
    event.touches = name === 'touchend' || name === 'touchcancel' ? [] : points;
    event.changedTouches = points;
    (node || target).dispatchEvent(event);
  }
  var refreshes = 0;
  function count() { refreshes++; }
  var surface = target.appendChild(document.createElement('div'));
  var directions = [];
  BK.ui.swipe(surface, function (dir) { directions.push(dir); });
  BK.events.on('refresh', count);
  try {
    for (var cancel of [true, false]) {
      touch('touchstart', 100);
      touch('touchmove', 260);
      assert(document.querySelector('.ptr.armed'), 'A full pull did not arm refresh');
      if (!cancel) touch('touchmove', 90);
      touch(cancel ? 'touchcancel' : 'touchend', cancel ? 260 : 90);
      assert(!document.querySelector('.ptr.pull, .ptr.armed') && !refreshes, 'A cancelled pull refreshed the list');
    }
    touch('touchstart', 100, 120, surface);
    touch('touchmove', 260, 120, surface);
    touch('touchend', 105, 240, surface);
    assert(!refreshes && !directions.length && !document.querySelector('.ptr.pull'), 'A reversed scroll refreshed or changed tabs');
    if (BK.ios) {
      var button = surface.appendChild(document.createElement('button'));
      touch('touchstart', 100, 8, surface);
      touch('touchend', 105, 150, surface);
      touch('touchstart', 100, 120, button);
      touch('touchend', 105, 250, button);
      assert(!directions.length, 'A UIKit back swipe or button drag changed tabs');
    }
    touch('touchstart', 100, 240, surface);
    touch('touchmove', 105, 150, surface);
    touch('touchend', 110, 120, surface);
    assert(directions.length === 1 && directions[0] === 1 && !refreshes, 'A horizontal swipe must move exactly one tab');
    for (var n = 1; n <= 2; n++) {
      touch('touchstart', 100);
      touch('touchmove', 260);
      touch('touchend', 260);
      await frame();
      assert(refreshes === n && !document.querySelector('.ptr.busy'), 'A completed refresh blocked the next pull');
    }
  } finally {
    surface.remove();
    BK.events.off('refresh', count);
  }
  var picker = BK.ui.select({ title: 'Menu', options: [{ label: 'Menu', value: 1 }] });
  var outer = BK.ui.sheet({ title: 'Menu', content: picker.el });
  try {
    if (!BK.ios) picker.el.focus();
    picker.el.click();
    function escape(repeat) {
      return document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape', repeat: repeat }));
    }
    assert(!escape(false) && document.activeElement === picker.el, 'Escape did not restore the sheet opener');
    assert(!escape(true) && !outer.closed && location.hash === list, 'Holding Escape dismissed a second layer');
  } finally { BK.ui.closeAll(); }
  for (var depth of [.5, .8]) {
    var links = Array.from(document.querySelectorAll('.mod-item:not([hidden]) .mod-edit'));
    var link = links[Math.floor(links.length * depth)];
    assert(link, 'The filter must match at least one mod');
    link.scrollIntoView({ block: 'center', behavior: 'instant' });
    await frame();
    var y = scrollY;
    assert(y > 0, 'Use a list longer than the viewport');
    await positioned(y);
    var href = link.hash;
    await navigate(function () { link.click(); }, 0);
    assert(location.hash === href && BK.router.current().hash === href, 'Expected ' + href + ', opened ' + location.hash);
    assert(BK.router.current().scrollY === 0 && scrollY < 2, 'Detail inherited the list scroll position');
    assert(moving() !== reduced, 'Forward motion ignored system settings');
    assert(document.documentElement.scrollWidth <= document.documentElement.clientWidth, 'Page slide widened the viewport');
    await navigate(function () { BK.onBack(); }, y);
    assert(location.hash === list && Math.abs(y - scrollY) < 2, 'Back lost the list position: ' + y + ' to ' + scrollY);
    assert(document.querySelector('.mods-tools input[type=search]').value === query, 'Back lost the filter');
    assert(moving() !== reduced, 'Back motion ignored system settings');
    BK.router.refresh();
    await positioned(y);
    assert(Math.abs(y - scrollY) < 2 && !moving(), 'Redrawing the same list caused a jump or replayed the transition');
  }
  return { ok: true, reduced: reduced, restored: scrollY, cancelledPulls: 3 };
})()
