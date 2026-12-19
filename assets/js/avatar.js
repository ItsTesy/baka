(function () {
  'use strict';
  var BK = window.BK;
  var h = BK.util.h;
  var t = function (s, v) { return BK.t(s, v); };

  var DICT = {
    "Obrázek se nepodařilo načíst": {"en": "Could not load the picture", "uk": "Не вдалося завантажити зображення", "vi": "Không thể tải ảnh"}
  };
  BK.I18N_DICT = BK.I18N_DICT || {};
  Object.keys(DICT).forEach(function (k) { BK.I18N_DICT[k] = Object.assign({}, DICT[k], BK.I18N_DICT[k]); });

  function key(pid) { return 'avatar.' + pid; }

  function get(pid) {
    if (!pid) return null;
    var v = BK.setting(key(pid), null);
    return typeof v === 'string' && v.indexOf('data:image/') === 0 ? v : null;
  }

  function photo(pid, size, ring) {
    var url = get(pid);
    if (!url) return null;
    var s = size || 20;
    return h('span', {
      class: 'avatar avatar-photo' + (ring ? ' ring' : ''),
      'data-av-pid': pid,
      'data-av-size': String(s),
      style: { width: s + 'px', height: s + 'px', overflow: 'hidden', padding: '0' },
      'aria-hidden': 'true'
    }, h('img', { src: url, alt: '', draggable: 'false', style: { width: '100%', height: '100%', objectFit: 'cover', display: 'block', borderRadius: '50%' } }));
  }

  function nameOf(p) {
    if (!p) return BK.user.name();
    return p === BK.profile || (BK.profile && p.id === BK.profile.id) ? BK.user.name() || p.name : p.name || p.username;
  }

  function el(p, size, ring) {
    if (p && BK.mod('privacy')) return plain(BK.maskedName(p), size, ring);
    var pid = p && p.id;
    var node = photo(pid, size, ring);
    if (!node && pid && BK.login && BK.login.avatar) {
      var preset = BK.login.avatar(pid, size);
      if (preset) {
        if (ring) preset.classList.add('ring');
        node = preset;
      }
    }
    return node || plain(nameOf(p), size, ring);
  }

  var plain = BK.ui.avatar;

  BK.ui.avatar = function (name, size, ring) {
    var p = BK.profile;
    if (p && BK.mod('privacy')) return plain('', size, ring);
    if (p && name && get(p.id) && String(name).trim() === String(BK.user.name() || p.name || '').trim()) return photo(p.id, size, ring);
    return plain(name, size, ring);
  };

  function refresh(pid) {
    var bar = document.querySelector('.avatar-btn');
    if (bar && BK.profile && BK.profile.id === pid) {
      bar.textContent = '';
      bar.appendChild(el(BK.profile, 28, true));
    }
    var who = document.querySelector('.home-who');
    if (who && who.firstChild && BK.profile && BK.profile.id === pid) {
      var first = who.firstChild;
      if (first.classList && first.classList.contains('avatar')) {
        var nm = BK.user.name();
        if (nm) who.replaceChild(BK.ui.avatar(nm, 28), first);
      }
    }
  }

  function set(pid, dataUrl) {
    var p = BK.setSetting(key(pid), dataUrl || null);
    refresh(pid);
    BK.events.emit('avatar', { pid: pid, photo: !!dataUrl });
    return p;
  }

  function pick(pid) {
    return BK.native.pickImage().then(function (r) {
      if (r && r.ok && r.dataUrl) {
        set(pid, r.dataUrl);
        return true;
      }
      if (r && !r.cancelled) BK.ui.toast(t('Obrázek se nepodařilo načíst'));
      return false;
    }, function () {
      BK.ui.toast(t('Obrázek se nepodařilo načíst'));
      return false;
    });
  }

  BK.events.on('user', function (u) {
    var ids = (BK.profiles || []).map(function (p) { return p.id; });
    if (!u || !ids.length) return;
    Object.keys(BK.settings || {}).forEach(function (k) {
      if (k.indexOf('avatar.') === 0 && BK.settings[k] && ids.indexOf(k.slice(7)) < 0) BK.setSetting(k, null);
    });
  });

  BK.avatar = {
    get: get,
    photo: photo,
    el: el,
    pick: pick,
    set: set,
    remove: function (pid) { return set(pid, null); }
  };
})();
