(async function () {
  function assert(ok, message) { if (!ok) throw new Error(message); }
  var group = document.querySelector('.vz-icons');
  assert(group, 'Open Settings > Appearance before checking icons');
  var buttons = Array.from(group.querySelectorAll('button'));
  var selected = function () { return group.querySelector('[aria-pressed="true"]').dataset.id; };
  var original = selected();
  async function choose(button) {
    button.click();
    var deadline = Date.now() + 4000;
    while (group.getAttribute('aria-busy') === 'true' && Date.now() < deadline) {
      await new Promise(function (resolve) { setTimeout(resolve, 16); });
    }
    assert(group.getAttribute('aria-busy') === 'false', 'Icon selection did not finish');
  }
  var changes = [];
  function track(event) { if (event.key === 'appIcon') changes.push(event.value); }
  var others = buttons.filter(function (b) { return b.dataset.id !== original; });
  BK.events.on('setting', track);
  try {
    others[0].click();
    await choose(buttons.find(function (b) { return b.dataset.id === original; }));
    assert(!changes.length && selected() === original, 'Returning to the active icon still changed the launcher');
    for (var i = 0; i < 12; i++) {
      others[i % 2].click();
      await new Promise(function (resolve) { setTimeout(resolve, 16); });
    }
    var last = others[2].dataset.id;
    await choose(others[2]);
    assert(changes.length === 1 && changes[0] === last && (await BK.native.settings()).appIcon === last,
      'Rapid icon taps must apply only the final choice');
  } finally {
    BK.events.off('setting', track);
  }
  for (var button of buttons) {
    await choose(button);
    var id = button.dataset.id;
    assert(selected() === id && BK.setting('appIcon', 'anime') === id, 'Icon selection was not committed: ' + id);
    var saved = await BK.native.settings();
    assert((saved.appIcon || 'anime') === id, 'Icon selection was not persisted: ' + id);
    var image = button.querySelector('img');
    if (!image.complete) await new Promise(function (resolve, reject) { image.onload = resolve; image.onerror = reject; });
    assert(image.naturalWidth > 0, 'Icon artwork did not load: ' + id);
  }
  var previews = buttons.map(function (b) { return b.querySelector('img').currentSrc; });
  assert(new Set(previews).size === buttons.length, 'Two launcher choices share the same preview');
  var before = selected();
  var target = buttons.find(function (b) { return b.dataset.id !== before; });
  var setter = BK.native.setSetting;
  try {
    BK.native.setSetting = function () { return Promise.resolve({ ok: false, error: 'fixture refusal' }); };
    await choose(target);
    assert(selected() === before && BK.setting('appIcon', 'anime') === before, 'A refused icon change replaced the active choice');
    assert((await BK.native.settings()).appIcon === before, 'A refused icon change altered persisted selection');
  } finally {
    BK.native.setSetting = setter;
  }
  await choose(buttons.find(function (b) { return b.dataset.id === original; }));
  assert(selected() === original, 'Original icon was not restored');
  return { ok: true, variants: buttons.map(function (b) { return b.dataset.id; }), failurePreservedSelection: true };
})()
