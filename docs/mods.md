# Writing a Baka mod

This example adds a packing list to **Baka Mods**. It saves checked items for each profile and has a button to clear the list. Mods are part of the app’s JavaScript, so you’ll edit the source rather than install a plugin.

## Add the checklist

Both edits go in [assets/js/views/mods.js](../assets/js/views/mods.js). First, paste these entries just after `var labels = {`:

```js
    'Školní taška': ['School bag', 'Шкільний рюкзак', 'Cặp sách'],
    'Penál': ['Pencil case', 'Пенал', 'Hộp bút'],
    'Láhev na vodu': ['Water bottle', 'Пляшка для води', 'Bình nước'],
    'Svačina': ['Snack', 'Перекус', 'Đồ ăn nhẹ'],
    'Odškrtnout vše': ['Uncheck all', 'Зняти всі позначки', 'Bỏ chọn tất cả'],
```

Then paste this just below `var add = BK.mods.add;`, before the `dashboard` registration:

```js
  add('schoolBag', 'tools', 'Školní taška', [
    'Odškrtni si, co už máš v tašce.',
    'Check off what you’ve packed.',
    'Познач, що вже в рюкзаку.',
    'Đánh dấu những món đã cho vào cặp.'
  ], function (panel) {
    var bag = BK.mods.get('schoolBag', {});
    var pencil = ui.checkbox({ label: 'Penál', checked: bag.pencil, onChange: save });
    var bottle = ui.checkbox({ label: 'Láhev na vodu', checked: bag.bottle, onChange: save });
    var snack = ui.checkbox({ label: 'Svačina', checked: bag.snack, onChange: save });

    function save() {
      BK.mods.put('schoolBag', {
        pencil: pencil.checked(), bottle: bottle.checked(), snack: snack.checked()
      });
    }

    var reset = ui.button({ label: 'Odškrtnout vše', kind: 'secondary', onClick: function () {
      pencil.input.checked = bottle.input.checked = snack.input.checked = false;
      BK.mods.put('schoolBag', null);
    } });
    panel.append(ui.list([pencil.el, bottle.el, snack.el]), h('div', { class: 'st-actions' }, reset));
  });
```

`add` registers the switch under **Tools** and the detail route `#/mods/schoolBag`. The page calls the renderer only when the mod is on. The title and controls use Czech keys; `labels` supplies English, Ukrainian and Vietnamese, in that order. The description array starts with Czech. For text you render yourself, use `t('Svačina')` to get the snack label in the current language.

## Try it without an APK

Run `./dev/demo.sh` from the project root. Once the server starts, open `http://127.0.0.1:8795/#/mods`. The demo signs in a fictional student. Leave your school login out of it.

1. Search for `schoolBag` and open its name. Turn on **Enable mod**. All three boxes should start empty.
2. Tick **Water bottle**. Go back to the list and reopen **School bag**. Only the bottle should be checked.
3. Turn on **Mod safe mode** in the list. The checklist should disappear from its detail page. Turn safe mode off and check that the bottle is still ticked.
4. Press **Uncheck all** and reopen the page. All boxes should stay empty. Turn the mod off to hide the checklist.

Stop the demo with `Ctrl+C`. It uses a temporary data directory, so the next run starts fresh. To remove the example, delete both snippets.

## What the switch controls

The `schoolBag` switch applies across profiles. The checklist doesn't: `BK.mods.get` and `BK.mods.put` use `pluginData.schoolBag` and [the settings code](../assets/js/core.js) appends the active profile ID. Use a unique ASCII alphanumeric key. Passing `null` resets that key; disabling a mod keeps its data. A one-time profile keeps changes only for the session.

Store only what you need. These three flags don't identify a student. Profile scoping doesn't encrypt a new key, so keep credentials, messages and school records out of it. Use fictional data in tests and screenshots.

If your mod also changes another screen, guard that code with `BK.mod('schoolBag')` using your own ID. This checks both the switch and safe mode. Return a cleanup function from the renderer for timers or subscriptions. If you move a mod to a separate script, load it in [assets/index.html](../assets/index.html) after `js/views/mods.js` and before `js/main.js`, and call `window.BK.mods.add` there. The local aliases in this example belong to `mods.js`.
