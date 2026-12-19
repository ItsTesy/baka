(function () {
  'use strict';
  var BK = window.BK = window.BK || {};

  BK.languages = [
    { id: 'cs', label: 'Čeština' },
    { id: 'en', label: 'English' },
    { id: 'uk', label: 'Українська' },
    { id: 'vi', label: 'Tiếng Việt' }
  ];

  BK.lang = 'en';

  function fill(s, vars) {
    if (!vars) return s;
    return s.replace(/\{(\w+)\}/g, function (m, k) {
      return Object.prototype.hasOwnProperty.call(vars, k) && vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : m;
    });
  }

  BK.t = function (cs, vars) {
    if (cs === undefined || cs === null) return '';
    var key = String(cs);
    var out = key;
    if (BK.lang !== 'cs') {
      var dict = BK.I18N_DICT;
      var entry = dict && (dict[key] || dict[key.trim()]);
      if (entry && entry[BK.lang]) out = entry[BK.lang];
    }
    return fill(out, vars);
  };

  BK.setLanguage = function (lang, opts) {
    var ok = BK.languages.some(function (l) { return l.id === lang; });
    if (!ok) lang = 'en';
    var changed = lang !== BK.lang;
    BK.lang = lang;
    document.documentElement.lang = lang;
    if (!opts || opts.save !== false) BK.setSetting('language', lang);
    if (changed) {
      BK.events.emit('language', lang);
      if (!opts || opts.render !== false) {
        if (BK.router && BK.router.current()) BK.router.refresh();
      }
    }
  };
})();
