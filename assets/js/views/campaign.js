(function () {
  'use strict';
  var BK = window.BK;
  var h = BK.util.h;
  var t = function (s, v) { return BK.t(s, v); };
  var BASE = 'https://campaign.bakalari.cz/bannerinfo/MobileApp/';

  function https(u) {
    return typeof u === 'string' && /^https:\/\/[^\s"'<>\\]+$/i.test(u);
  }

  function banners(body) {
    var d = body;
    if (typeof d === 'string') {
      try { d = JSON.parse(d); } catch (e) { d = null; }
    }
    var list = d && Array.isArray(d.banners) ? d.banners : [];
    return list.filter(function (b) { return b && https(b.imageUrl); })
      .sort(function (a, b) { return (Number(b.priority) || 0) - (Number(a.priority) || 0); });
  }

  function card(b, index) {
    var title = typeof b.title === 'string' && b.title.trim();
    var label = title || t('Infokanál') + ' ' + (index + 1);
    var img = h('img', { class: 'cp-img', alt: label, loading: index === 0 ? 'eager' : 'lazy', referrerpolicy: 'no-referrer' });
    img.src = b.imageUrl;
    var link = https(b.linkUrl) ? b.linkUrl : null;
    var caption = BK.uiStyle.current() === 'modern' && (title || link)
      ? h('div', { class: 'cp-caption' }, h('span', null, label), link ? BK.ui.icon('external-link', 20) : null)
      : null;
    if (caption) img.alt = '';
    return BK.ui.card([img, caption], {
      flush: true,
      cls: 'cp-card',
      onClick: link ? function () { BK.native.openWeb(link, t('Infokanál')).catch(function (e) { BK.ui.toast(BK.ui.errorText(e)); }); } : null
    });
  }

  function none() {
    return h('div', { class: 'state' }, h('p', null, t('Aktuálně nejsou k dispozici žádné kampaně')));
  }

  function render(el) {
    var mod = BK.modules.filter(function (m) { return m.id === 'campaign'; })[0];
    if (!BK.user.data) {
      el.appendChild(BK.ui.skeleton('list'));
      var once = function () {
        BK.events.off('user', once);
        if (BK.router.current() && BK.router.current().path === 'infokanal') BK.router.refresh();
      };
      BK.events.on('user', once);
      return function () { BK.events.off('user', once); };
    }
    if (!BK.user.hasRight('Campaign', 'ShowCampaign')) {
      el.appendChild(BK.ui.empty('lock', t('Nemáte oprávnění k provedení této akce')));
      return null;
    }
    if (!BK.moduleAllowed(mod)) {
      el.appendChild(h('div', { class: 'state' }, h('p', null, t('Infokanál je vypnutý')),
        BK.ui.button({ label: 'Vzhled', kind: 'secondary', onClick: function () { BK.go('#/vzhled'); } })));
      return null;
    }
    var code = BK.user.data.CampaignCategoryCode;
    if (!code) {
      el.appendChild(none());
      return null;
    }
    var alive = true;
    function load() {
      el.textContent = '';
      el.appendChild(BK.ui.skeleton('list'));
      return BK.native.publicGet(BASE + encodeURIComponent(code)).then(function (r) {
        if (!alive) return;
        el.textContent = '';
        if (!r || !r.ok) {
          el.appendChild(BK.ui.errorState({ offline: !!(r && r.offline), status: r && r.status, body: r && r.body, message: r && r.error }, load));
          return;
        }
        if (r.ts) BK.events.emit('freshness', { ts: r.ts, offline: !!r.offline, serverDown: !!r.offline && navigator.onLine !== false, loading: false });
        var list = banners(r.body);
        if (!list.length) {
          el.appendChild(none());
          return;
        }
        el.appendChild(h('div', { class: 'stack' }, list.map(card)));
      }, function (e) {
        if (!alive) return;
        el.textContent = '';
        el.appendChild(BK.ui.errorState(e, load));
      });
    }
    load();
    BK.events.on('refresh', load);
    return function () {
      alive = false;
      BK.events.off('refresh', load);
    };
  }

  BK.route('#/infokanal', { title: 'Infokanál', cls: 'campaign', render: render });
})();
