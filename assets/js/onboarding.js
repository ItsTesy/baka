(function () {
  'use strict';
  var BK = window.BK;
  var h = BK.util.h;
  var t = function (s, v) { return BK.t(s, v); };
  var html = document.documentElement;

  var LOCAL_I18N = {
    'Vyberte si vzhled': ['Choose a layout', 'Виберіть вигляд', 'Chọn bố cục'],
    'Vzhled můžete změnit v nastavení.': ['You can switch later in Settings.', 'Вигляд можна змінити в налаштуваннях.', 'Bạn có thể đổi sau trong Cài đặt.'],
    'Pokračovat': ['Continue', 'Продовжити', 'Tiếp tục'],
    'Styl rozhraní': ['Interface style', 'Стиль інтерфейсу', 'Kiểu giao diện'],
    'Klasický': ['Classic', 'Класичний', 'Cổ điển'],
    'Dnes': ['Today', 'Сьогодні', 'Hôm nay'],
    'Matematika': ['Mathematics', 'Математика', 'Toán'],
    'Fyzika': ['Physics', 'Фізика', 'Vật lý']
  };
  var dict = BK.I18N_DICT = BK.I18N_DICT || {};
  Object.keys(LOCAL_I18N).forEach(function (k) {
    if (!dict[k]) dict[k] = { en: LOCAL_I18N[k][0], uk: LOCAL_I18N[k][1], vi: LOCAL_I18N[k][2] };
  });

  function current() {
    return html.getAttribute('data-ui') === 'modern' ? 'modern' : 'classic';
  }

  function apply(style) {
    if (style === 'modern') html.setAttribute('data-ui', 'modern');
    else html.removeAttribute('data-ui');
  }

  function choose(style) {
    BK.setSetting('uiStyle', style);
    BK.setSetting('ui.chosen', true);
    BK.themes.apply(BK.themes.forStyle(style));
  }

  BK.uiStyle = { current: current, apply: apply, set: choose };

  function preview(family, base) {
    var ui = BK.ui;
    var theme = base || BK.themes.resolve(BK.themes.forFamily(family));
    var skin = BK.themes.basePreset(theme);
    if (family !== 'classic' && family !== 'baka') {
      return h('div', { class: 'ob-frame', 'aria-hidden': 'true', 'data-family': family, 'data-ui': 'modern', 'data-theme': theme },
        h('div', { class: 'ob-day' },
          h('div', { class: 'db-date' }, h('h1', null, t('Dnes'))),
          h('div', { class: 'db-days' }, [28, 29, 30, 1, 2, 3, 4].map(function (n) {
            return h('span', { 'aria-pressed': String(n === 29), 'aria-current': n === 29 ? 'date' : null }, h('b', null, n));
          })),
          h('div', { class: 'db-next' },
            h('div', { class: 'db-when' }, h('span', null, t('Příští hodina'))),
            h('time', null, '8:55', h('span', { class: 'db-end' }, '9:40')),
            h('div', { class: 'db-lesson' }, h('div', { class: 'db-subject' }, h('strong', null, t('Matematika')), h('b', null, '107')),
              h('div', { class: 'db-time' }, t('Hodina {n}', { n: 2 })))),
          h('div', { class: 'db-row' }, h('time', null, '10:00'), h('div', { class: 'db-lesson' }, h('b', null, t('Fyzika')), h('span', { class: 'db-room' }, '209'))),
          h('div', { class: 'db-row' }, h('time', null, '10:55'), h('div', { class: 'db-lesson' }, h('b', null, t('Matematika')), h('span', { class: 'db-room' }, '107')))));
    }
    var mods = BK.modules.filter(function (m) { return ['komens', 'marks', 'timetable', 'absence', 'homework', 'events', 'substitutions', 'subjects', 'semester', 'gdpr', 'payments', 'teaching'].indexOf(m.id) >= 0; });
    var screen = h('div', { class: 'ob-screen', 'data-family': family, 'data-ui': skin.uiStyle, 'data-theme': theme, 'data-history': skin.history, 'aria-hidden': 'true', inert: '' },
      h('div', { class: 'appbar home' }, h('div', { class: 'bar-row' },
        h('span', { class: 'icon-btn' }, ui.icon('menu-2')), h('div', { class: 'grow' }),
        h('span', { class: 'icon-btn' }, ui.icon('refresh')))),
      h('div', { class: 'page' },
        ui.card([
          h('div', { class: 'ob-card-head' }, t('Dnes')),
          h('div', { class: 'ob-lesson' }, h('b', null, '1'), h('span', null, t('Matematika'))),
          h('div', { class: 'ob-lesson' }, h('b', null, '2'), h('span', null, t('Fyzika')))
        ]),
        ui.tileGrid(mods, { komens: 3, marks: 1 })));
    return h('div', { class: 'ob-frame' }, screen);
  }

  function guide(done) {
    var families = BK.themes.families;
    if (!families.length) {
      BK.setSetting('ui.chosen', true);
      if (done) done(BK.themes.family());
      return;
    }
    var picked = families.some(function (f) { return f.id === BK.themes.family(); }) ? BK.themes.family() : families[0].id;
    var finished = false;
    var prevFocus = document.activeElement;
    var app = document.getElementById('app');
    var wasInert = app && app.inert;
    var prevBack = BK.onBack;
    function finish(style) {
      if (finished) return;
      finished = true;
      previews.disconnect();
      BK.setSetting('ui.chosen', true);
      BK.themes.apply(BK.themes.forFamily(style));
      go.disabled = true;
      wrap.classList.add('leaving');
      BK.onBack = prevBack;
      Promise.allSettled(wrap.getAnimations().map(function (a) { return a.finished; })).then(function () {
        wrap.remove();
        document.body.classList.remove('locked');
        if (app) app.inert = wasInert;
        if (prevFocus && prevFocus.isConnected) prevFocus.focus({ preventScroll: true });
      });
      if (done) done(style);
    }
    var go = BK.ui.button({ label: 'Pokračovat', block: true, onClick: function () {
      if (picked) finish(picked);
    } });
    var opts = families.filter(function (s) {
      return s.id === picked || (s.id !== 'steel' && s.id !== 'baka');
    }).map(function (s) {
      var input = h('input', { type: 'radio', name: 'ob-style', checked: s.id === picked, value: s.id, class: 'ob-choice', onchange: function () {
        if (!input.checked) return;
        picked = s.id;
        Array.prototype.forEach.call(wrap.querySelectorAll('.ob-opt'), function (o) {
          o.classList.toggle('on', o.dataset.id === picked);
        });
      } });
      return h('label', { class: 'ob-opt' + (s.id === picked ? ' on' : ''), 'data-id': s.id },
        preview(s.id), h('span', { class: 'ob-opt-text' }, input, s.label));
    });
    var wrap = h('div', { class: 'ob', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ob-title' },
      h('div', { class: 'ob-body' },
        h('h1', { id: 'ob-title', class: 'ob-title' }, t('Vyberte si vzhled')),
        h('p', { class: 'ob-sub' }, t('Vzhled můžete změnit v nastavení.')),
        h('div', { class: 'ob-opts', role: 'radiogroup', 'aria-labelledby': 'ob-title' }, opts)),
      h('div', { class: 'ob-foot' }, go));
    wrap.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        finish(picked);
      } else if (e.key === 'Tab') {
        var first = wrap.querySelector('input:checked') || wrap.querySelector('input');
        var last = go.disabled ? first : go;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
    var previews = new ResizeObserver(function (entries) {
      entries.forEach(function (entry) {
        var sample = entry.target.firstElementChild;
        sample.style.transform = 'scale(' + entry.contentRect.width / sample.offsetWidth + ')';
      });
    });
    document.body.appendChild(wrap);
    wrap.querySelectorAll('.ob-frame').forEach(function (frame) { previews.observe(frame); });
    document.body.classList.add('locked');
    if (app) app.inert = true;
    wrap.querySelector('input:checked').focus({ preventScroll: true });
    BK.onBack = function () {
      if (wrap.isConnected) { finish(picked); return true; }
      return prevBack ? prevBack() : false;
    };
    return wrap;
  }

  BK.uiStyle.guide = guide;
  BK.uiStyle.preview = preview;

  BK.events.on('setting', function (e) {
    if (e && e.key === 'uiStyle') apply(e.value === 'modern' ? 'modern' : 'classic');
  });

  var start = BK.router.start;
  BK.router.start = function () {
    apply(current());
    var fresh = !(BK.profiles && BK.profiles.length) && BK.setting('ui.chosen', false) !== true;
    if (fresh && !document.querySelector('.ob')) {
      BK.themes.apply('baka-auto', { save: false });
      guide();
    }
    return start.apply(this, arguments);
  };
})();
