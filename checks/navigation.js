(async function () {
  'use strict';
  function assert(ok, message) { if (!ok) throw new Error(message); }
  function frame() { return new Promise(function (done) { requestAnimationFrame(done); }); }
  async function navigate(action) {
    var changed = new Promise(function (done) { window.addEventListener('hashchange', done, { once: true }); });
    action();
    await changed;
    await frame();
    await frame();
  }
  var list = '#/mods';
  assert(location.hash === list, 'Open the mods list before checking navigation');
  var query = document.querySelector('.mods-tools input[type=search]').value;
  var reduced = BK.ui.reducedMotion();
  function moving() {
    var page = getComputedStyle(document.querySelector('#view .page'));
    var header = getComputedStyle(document.querySelector('#appbar .bar-row'));
    assert(page.transform === header.transform && page.opacity === header.opacity, 'Header and content moved separately');
    return page.animationName !== 'none';
  }
  window.scrollTo(0, 0);
  await frame();
  var target = document.querySelector('.mods-tools');
  function touch(name, y) {
    var points = y == null ? [] : [new Touch({ identifier: 0, target: target, clientX: 120, clientY: y })];
    target.dispatchEvent(new TouchEvent(name, { bubbles: true, touches: points, changedTouches: points }));
  }
  var refreshes = 0;
  function count() { refreshes++; }
  BK.events.on('refresh', count);
  try {
    for (var cancel of [true, false]) {
      touch('touchstart', 100);
      touch('touchmove', 260);
      assert(document.querySelector('.ptr.armed'), 'A full pull did not arm refresh');
      if (!cancel) touch('touchmove', 90);
      touch(cancel ? 'touchcancel' : 'touchend');
      assert(!document.querySelector('.ptr.pull, .ptr.armed') && !refreshes, 'A cancelled pull refreshed the list');
    }
  } finally { BK.events.off('refresh', count); }
  var links = Array.from(document.querySelectorAll('.mod-item:not([hidden]) .mod-edit'));
  var link = links[Math.floor(links.length / 2)];
  assert(link, 'The filter must match at least one mod');
  link.scrollIntoView({ block: 'center', behavior: 'instant' });
  await frame();
  var y = scrollY;
  assert(y > 0, 'Use a list longer than the viewport');
  var href = link.getAttribute('href');
  await navigate(function () { link.click(); });
  assert(location.hash === href && scrollY < 2, 'The detail inherited the list scroll position');
  assert(moving() !== reduced, 'Forward motion ignored system settings');
  assert(document.documentElement.scrollWidth <= document.documentElement.clientWidth, 'Page slide widened the viewport');
  await navigate(function () { BK.onBack(); });
  assert(location.hash === list && Math.abs(y - scrollY) < 2, 'Back lost the list position: ' + y + ' to ' + scrollY);
  assert(document.querySelector('.mods-tools input[type=search]').value === query, 'Back lost the filter');
  assert(moving() !== reduced, 'Back motion ignored system settings');
  BK.router.refresh();
  await frame();
  await frame();
  assert(Math.abs(y - scrollY) < 2 && !moving(), 'Redrawing the same list caused a jump or replayed the transition');
  return { ok: true, reduced: reduced, restored: scrollY, cancelledPulls: 2 };
})()
