(function () {
  'use strict';
  var BK = window.BK;
  var h = BK.util.h;
  var t = function (s, v) { return BK.t(s, v); };

  if (!BK.Q.gdprConsentsChild) BK.Q.gdprConsentsChild = { method: 'GET', path: '/api/3/gdpr/consents/person/child', body: '' };
  var CHILD = BK.Q.gdprConsentsChild;

  var DICT = {
    'Vyjádřete se': ['Respond', 'Висловіться', 'Hãy phản hồi'],
    'Vytvořeno {date}': ['Created {date}', 'Створено {date}', 'Đã tạo {date}'],
    'Vytvořeno': ['Created', 'Створено', 'Đã tạo'],
    'Do konce studia + {n} rok': ['Until the end of study + {n} year', 'До кінця навчання + {n} рік', 'Đến khi kết thúc học tập + {n} năm'],
    'Do konce studia + {n} roky': ['Until the end of study + {n} years', 'До кінця навчання + {n} роки', 'Đến khi kết thúc học tập + {n} năm'],
    'Do konce studia + {n} let': ['Until the end of study + {n} years', 'До кінця навчання + {n} років', 'Đến khi kết thúc học tập + {n} năm'],
    'od {date}': ['from {date}', 'від {date}', 'từ {date}'],
    'do {date}': ['until {date}', 'до {date}', 'đến {date}'],
    'Týká se': ['Applies to', 'Стосується', 'Áp dụng cho'],
    'Souhlas dítěte': ['Child consent', 'Згода дитини', 'Đồng ý của trẻ'],
    'Souhlas rodiče': ['Parent consent', 'Згода батьків', 'Đồng ý của phụ huynh'],
    'Váš souhlas': ['Your consent', 'Ваша згода', 'Đồng ý của bạn'],
    'Udělit souhlas?': ['Give consent?', 'Надати згоду?', 'Đồng ý?'],
    'Odmítnout souhlas?': ['Refuse consent?', 'Відмовити у згоді?', 'Từ chối đồng ý?'],
    'Požádat o odvolání souhlasu?': ['Request consent revocation?', 'Подати запит на відкликання згоди?', 'Yêu cầu thu hồi đồng ý?'],
    'Proč nesouhlasíte se souhlasem „{title}“?': ['Why do you disagree with the consent "{title}"?', 'Чому ви не погоджуєтеся зі згодою «{title}»?', 'Tại sao bạn không đồng ý với "{title}"?'],
    'Proč žádáte o odvolání souhlasu „{title}“?': ['Why do you request revoking the consent "{title}"?', 'Чому ви просите відкликати згоду «{title}»?', 'Tại sao bạn yêu cầu thu hồi đồng ý "{title}"?'],
    'Platné od': ['Valid from', 'Діє з', 'Có hiệu lực từ'],
    'Pověřenec pro ochranu osobních údajů': ['Data protection officer', 'Уповноважений із захисту персональних даних', 'Người phụ trách bảo vệ dữ liệu cá nhân'],
    'Pověřenci pro ochranu osobních údajů': ['Data protection officers', 'Уповноважені із захисту персональних даних', 'Những người phụ trách bảo vệ dữ liệu cá nhân'],
    'Kontaktovat pověřence': ['Contact the officer', 'Звʼязатися з уповноваженим', 'Liên hệ người phụ trách'],
    'Odeslat námitku?': ['Send the objection?', 'Надіслати заперечення?', 'Gửi phản đối?'],
    'Odeslat hlášení?': ['Send the report?', 'Надіслати повідомлення?', 'Gửi báo cáo?'],
    'Email': ['Email', 'Email', 'Email']
  };
  BK.I18N_DICT = BK.I18N_DICT || {};
  Object.keys(DICT).forEach(function (k) {
    if (!BK.I18N_DICT[k]) BK.I18N_DICT[k] = { en: DICT[k][0], uk: DICT[k][1], vi: DICT[k][2] };
  });

  var basePrefetch = BK.Q.prefetchList;
  BK.Q.prefetchList = function () {
    var list = basePrefetch.apply(this, arguments);
    try {
      var has = list.some(function (q) { return q && q.path === CHILD.path; });
      if (!has && BK.user.data && hasModule() && isParent()) list.push(CHILD);
    } catch (e) { console.error(e); }
    return list;
  };

  var STATES = {
    agreed: ['Odsouhlaseno', '--ok'],
    cancelled: ['Zrušený', '--text-3'],
    disagreed: ['Odmítnuto', '--danger'],
    expired: ['Expirovaný', '--text-3'],
    newConsent: ['Nový', '--warn'],
    revokeRequested: ['Žádost o odvolání', '--text-3'],
    revoked: ['Odvoláno', '--text-3'],
    unknown: ['Neznámý stav', '--text-3']
  };

  var REPORTS = {
    objection: {
      route: '#/gdpr/namitka',
      path: '/api/3/gdpr/commissioner/send-objection',
      title: 'Námitka proti zpracování osobních údajů',
      intro: 'Zde můžete vznést námitku proti zpracování některých vašich osobních údajů. Pokud máte pocit, že škola nemá žádný právní důvod pro některý evidovaný osobní údaj, napište níže zprávu. Zpráva bude zaevidována v systému, doručena Pověřenci a na vedení školy a vy budete informováni o případném řešení nahlášené námitky. Upozorňujeme, že škola může mít více právních důvodů, proč některé údaje zpracovává. A to zejména zákonný důvod, oprávněný zájem, důvod uzavření smlouvy, ochranu životně důležitých zájmů osob, úkony veřejné moci atd.',
      icon: 'alert-circle',
      kind: 'Námitka',
      confirm: 'Odeslat námitku?'
    },
    report: {
      route: '#/gdpr/podezreni',
      path: '/api/3/gdpr/commissioner/send-report',
      title: 'Hlášení podezření na porušení ochrany osobních údajů',
      intro: 'Zde můžete poslat zprávu obsahující vaše podezření, že došlo, nebo dochází k porušení ochrany vašich nebo cizích osobních údajů, které zpracovává naše škola. Zpráva bude zaevidována v systému, doručena Pověřenci a na vedení školy a vy budete informováni o případném řešení nahlášeného případu. U vážnějších případů můžete samozřejmě kontaktovat i Úřad na ochranu osobních údajů, ale vždy je dobré informovat i přímo školu k případnému rychlejšímu řešení.',
      icon: 'alert-triangle',
      kind: 'Nahlásit podezření',
      confirm: 'Odeslat hlášení?'
    }
  };

  var view = { tab: null, receiver: 'all', state: 'all' };
  var notes = {};
  var notesPid = null;

  function pid() { return (BK.profile && BK.profile.id) || 'x'; }

  function pruneDrafts() {
    var ids = (BK.profiles || []).map(function (p) { return String(p.id); });
    if (!ids.length || !BK.settings) return;
    Object.keys(BK.settings).forEach(function (k) {
      if (k.indexOf('gdpr.draft.') !== 0 || BK.settings[k] === null) return;
      var owner = k.slice(11, k.lastIndexOf('.'));
      if (ids.indexOf(owner) < 0) BK.setSetting(k, null);
    });
  }

  BK.events.on('user', function () {
    if (notesPid !== pid()) {
      notes = {};
      view = { tab: null, receiver: 'all', state: 'all' };
      notesPid = pid();
    }
    try { pruneDrafts(); } catch (e) { console.error(e); }
  });

  function isParent() {
    var r = BK.user.role();
    return r === 'parent' || r === 'parents' || r === 'controller';
  }

  function hasModule() { return BK.user.hasModule('Gdpr'); }
  function canCommissioners() { return hasModule() && BK.user.hasRight('Gdpr', 'ShowCommissioners'); }

  function consentSpecs() {
    var list = [BK.Q.gdprConsents];
    if (isParent()) list.push(CHILD);
    return list;
  }

  function stateKey(v) {
    if (typeof v !== 'string') return 'unknown';
    if (v === 'New') return 'newConsent';
    var k = v.toLowerCase();
    var hit = 'unknown';
    Object.keys(STATES).forEach(function (s) { if (s.toLowerCase() === k) hit = s; });
    return hit;
  }

  function stateTag(c) {
    var s = STATES[stateKey(c.State)];
    return BK.ui.tag(s[0], s[1]);
  }

  function yearsKey(n) {
    if (n === 1) return 'Do konce studia + {n} rok';
    if (n >= 2 && n <= 4) return 'Do konce studia + {n} roky';
    return 'Do konce studia + {n} let';
  }

  function fmtDay(v) {
    var d = BK.util.parseInstant(v);
    return d ? BK.util.fmtDate(d) : '';
  }

  function validityText(c) {
    var k = String(c.Validity || '').toLowerCase();
    if (k === 'endofstudy') return t('Do konce studia');
    if (k === 'endofstudyplusyears') {
      var n = Number(c.ValidYears) || 0;
      return n ? t(yearsKey(n), { n: n }) : t('Do konce studia');
    }
    if (k === 'toappeal') return t('Do odvolání');
    if (k === 'validity') {
      var a = fmtDay(c.ValidFrom);
      var b = fmtDay(c.ValidTo);
      if (a && b) return a + ' - ' + b;
      if (b) return t('do {date}', { date: b });
      if (a) return t('od {date}', { date: a });
    }
    return '';
  }

  function rights(c) {
    var r = c.Rights || {};
    return { agree: !!r.CanAgree, disagree: !!r.CanDisagree, revoke: !!r.CanRevokeRequest };
  }

  function listOf(data) {
    return data && Array.isArray(data.PersonConsents) ? data.PersonConsents : [];
  }

  function refreshBadges() {
    if (typeof BK.updateBadges === 'function') {
      try { BK.updateBadges(true); } catch (e) { console.error(e); }
    }
  }

  function withUser(el, fn) {
    if (BK.user.data) return fn();
    var token = BK.router.token();
    var inner = null;
    var done = false;
    function live() { return !done && token === BK.router.token(); }
    function onUser(d) {
      if (!d || !live()) return;
      done = true;
      BK.events.off('user', onUser);
      el.textContent = '';
      inner = fn();
    }
    function attempt() {
      el.textContent = '';
      el.appendChild(BK.ui.skeleton('lines'));
      BK.api.fetch(BK.Q.user).then(function (r) {
        if (!live()) return;
        if (r && r.data && typeof r.data === 'object') BK.user.set(r.data);
        else throw new Error(t('Chyba'));
      }).catch(function (err) {
        if (!live() || BK.user.data) return;
        el.textContent = '';
        el.appendChild(BK.ui.errorState(err, attempt));
      });
    }
    BK.events.on('user', onUser);
    attempt();
    return function () {
      done = true;
      BK.events.off('user', onUser);
      if (typeof inner === 'function') inner();
    };
  }

  function startTab(withComm) {
    if (!withComm) return 'souhlasy';
    if (view.tab) return view.tab;
    var v = BK.personal && typeof BK.personal.tab === 'function' ? BK.personal.tab('gdpr', 'souhlasy') : BK.setting('gdpr.defaultTab', 'souhlasy');
    if (v === 'commissioner' || v === 'poverenec') return 'poverenec';
    return 'souhlasy';
  }

  function noAccess(el) {
    el.textContent = '';
    el.appendChild(BK.ui.empty('lock', t('Nemáte oprávnění k provedení této akce')));
  }

  function kvLine(label, value) {
    if (BK.util.empty(value)) return null;
    return h('div', { class: 'gdpr-line' }, h('span', { class: 'gdpr-k' }, t(label)), h('span', { class: 'gdpr-v' }, value));
  }

  function consentCard(c, kind) {
    var isNew = stateKey(c.State) === 'newConsent';
    return BK.ui.card([
      h('div', { class: 'gdpr-head' },
        h('span', { class: 'gdpr-title' }, c.Title || t('Souhlas')),
        stateTag(c)),
      h('div', { class: 'gdpr-lines' },
        kvLine('Platnost', validityText(c)),
        kvLine('Účel použití', c.UsagePurpose),
        kvLine('Osobní údaje', c.PersonalData)),
      h('div', { class: 'gdpr-foot' },
        h('span', { class: 'gdpr-date' }, c.Created ? t('Vytvořeno {date}', { date: fmtDay(c.Created) }) : ''),
        isNew ? h('span', { class: 'gdpr-cta' }, t('Vyjádřete se')) : null,
        BK.ui.icon('chevron-right', 20, 'chev'))
    ], { cls: 'gdpr-consent' + (isNew ? ' new' : ''), onClick: function () { BK.go('#/gdpr/souhlas/' + kind + '/' + BK.util.enc(c.Id)); } });
  }

  function renderConsents(panel, data) {
    var own = listOf(data[0]);
    var child = isParent() ? listOf(data[1]) : [];
    var parent = isParent();
    panel.textContent = '';

    var stateSeg = BK.ui.segmented({
      items: [{ id: 'all', label: 'Všechny' }, { id: 'new', label: 'Nové' }, { id: 'agreed', label: 'Odsouhlasené' }],
      value: view.state,
      onChange: function (v) { view.state = v; draw(); }
    });
    var tools = h('div', { class: 'gdpr-tools' }, stateSeg.el);
    panel.appendChild(tools);

    var recvRow = null;
    if (parent) {
      recvRow = h('div', { class: 'chips gdpr-recv' });
      panel.appendChild(recvRow);
    }
    var body = h('div', { class: 'gdpr-groups' });
    panel.appendChild(body);

    function keep(c) {
      var k = stateKey(c.State);
      if (view.state === 'new') return k === 'newConsent';
      if (view.state === 'agreed') return k === 'agreed';
      return true;
    }

    function drawReceivers() {
      if (!recvRow) return;
      recvRow.textContent = '';
      [['all', 'Všechny souhlasy'], ['child', 'Souhlasy dítěte'], ['own', 'Souhlasy rodiče']].forEach(function (r) {
        recvRow.appendChild(BK.ui.chip({ label: r[1], selected: view.receiver === r[0], onClick: function () {
          view.receiver = r[0];
          draw();
        } }));
      });
    }

    function group(title, items, kind) {
      var shown = items.filter(keep);
      if (!shown.length) return 0;
      if (title) body.appendChild(BK.ui.section(title, h('span', { class: 'gdpr-count' }, String(shown.length))));
      body.appendChild(h('div', { class: 'gdpr-consents' }, shown.map(function (c) { return consentCard(c, kind); })));
      return shown.length;
    }

    function draw() {
      drawReceivers();
      body.textContent = '';
      var n = 0;
      if (parent) {
        if (view.receiver !== 'own') n += group('Souhlasy dítěte', child, 'dite');
        if (view.receiver !== 'child') n += group('Souhlasy rodiče', own, 'vlastni');
      } else {
        n += group(null, own, 'vlastni');
      }
      if (!n) body.appendChild(h('div', { class: 'state' }, h('p', null, t('Žádný souhlas'))));
    }
    draw();
  }

  function contactRow(iconName, label, value, href, onClick) {
    var trail = href || onClick ? BK.ui.icon(onClick ? 'copy' : 'external-link', 18, 'gdpr-act') : null;
    var attrs = { class: 'gdpr-contact' + (href || onClick ? ' tappable' : '') };
    if (href) attrs.href = href;
    if (onClick) { attrs.onclick = onClick; attrs.type = 'button'; }
    return h(href ? 'a' : (onClick ? 'button' : 'div'), attrs,
      h('span', { class: 'gdpr-cicon' }, BK.ui.icon(iconName, 20)),
      h('span', { class: 'gdpr-ctext' }, h('span', { class: 'gdpr-clabel' }, t(label)), h('span', { class: 'gdpr-cval' }, value)),
      trail);
  }

  function telHref(v) { return 'tel:' + String(v).replace(/[^\d+]/g, ''); }

  function webHref(v) {
    var s = String(v).trim();
    return /^https?:\/\//i.test(s) ? s : 'https://' + s;
  }

  function copyText(v) {
    var done = function () { BK.ui.toast(t('Zkopírováno do schránky')); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(v).then(done, function () { BK.native.share(v); });
        return;
      }
    } catch (e) { console.error(e); }
    BK.native.share(v);
  }

  function commissionerCard(c) {
    var has = function (v) { return !BK.util.empty(v); };
    var rows = [];
    if (has(c.Email)) rows.push(contactRow('mail', 'Email', c.Email, 'mailto:' + String(c.Email).trim()));
    if (has(c.Mobile)) rows.push(contactRow('device-mobile', 'Mobil', c.Mobile, telHref(c.Mobile)));
    if (has(c.Phone)) rows.push(contactRow('phone', 'Telefon', c.Phone, telHref(c.Phone)));
    if (has(c.Web)) rows.push(contactRow('world', 'Web', c.Web, webHref(c.Web)));
    if (has(c.DataBox)) rows.push(contactRow('file-description', 'Datová schránka', c.DataBox, null, function () { copyText(String(c.DataBox)); }));
    return BK.ui.card([
      h('div', { class: 'gdpr-person' },
        h('span', { class: 'gdpr-avatar' }, BK.util.initials(c.Name)),
        h('span', { class: 'gdpr-ptext' },
          h('span', { class: 'gdpr-clabel' }, t('Jméno')),
          h('span', { class: 'gdpr-pname' }, c.Name || ''))),
      rows.length ? h('div', { class: 'gdpr-contacts' }, rows) : null
    ], { cls: 'gdpr-comm' });
  }

  function renderCommissioners(panel, data) {
    var list = data && Array.isArray(data.Commissioners) ? data.Commissioners : [];
    panel.textContent = '';
    if (!list.length) panel.appendChild(h('div', { class: 'state' }, h('p', null, t('Žádný pověřenec'))));
    else {
      panel.appendChild(BK.ui.section(list.length > 1 ? 'Pověřenci pro ochranu osobních údajů' : 'Pověřenec pro ochranu osobních údajů'));
      list.forEach(function (c) { panel.appendChild(commissionerCard(c)); });
    }
    panel.appendChild(BK.ui.section('Kontaktovat pověřence'));
    panel.appendChild(h('div', { class: 'gdpr-reports' },
      reportTile(REPORTS.report),
      reportTile(REPORTS.objection)));
  }

  function reportTile(r) {
    return h('button', { type: 'button', class: 'gdpr-rtile', onclick: function () { BK.go(r.route); } },
      h('span', { class: 'gdpr-ricon' }, BK.ui.icon(r.icon, 22)),
      h('span', { class: 'gdpr-rtext' },
        h('span', { class: 'gdpr-rlabel' }, t(r.kind)),
        h('span', { class: 'gdpr-rsub' }, t(r.title))),
      BK.ui.icon('chevron-right', 20, 'chev'));
  }

  BK.route('#/gdpr', {
    title: 'GDPR',
    nav: 'gdpr',
    cls: 'gdpr',
    render: function (el) { return withUser(el, function () {
      if (!hasModule()) return noAccess(el);
      var withComm = canCommissioners();
      var consentsEl = h('div', { class: 'gdpr-panel' });
      var commEl = h('div', { class: 'gdpr-panel' });
      el.appendChild(consentsEl);
      if (withComm) el.appendChild(commEl);
      var tab = startTab(withComm);
      function show(id) {
        view.tab = id;
        consentsEl.hidden = id !== 'souhlasy';
        commEl.hidden = id !== 'poverenec';
        window.scrollTo(0, 0);
      }
      if (withComm) {
        var tb = BK.ui.tabs({
          items: [{ id: 'souhlasy', label: 'Přehled souhlasů' }, { id: 'poverenec', label: 'Pověřenec' }],
          value: tab,
          onChange: show,
          swipe: el
        });
        BK.ui.setTabs(tb.el);
      }
      show(tab);
      BK.load(consentSpecs(), function (data) { renderConsents(consentsEl, data); }, { el: consentsEl, skeleton: 'list' });
      if (withComm) {
        BK.load(BK.Q.gdprCommissioners, function (data) { renderCommissioners(commEl, data); }, { el: commEl, skeleton: 'lines' });
      }
    }); }
  });

  function reasonSheet(title, key, sendLabel) {
    return new Promise(function (resolve) {
      var value = null;
      var f = BK.ui.field({ label: 'Důvod', type: 'textarea', rows: 5, value: notes[key] || '', maxlength: 2000, counter: false,
        onInput: function (v) { notes[key] = v; } });
      var send = BK.ui.button({ label: sendLabel || 'Poslat', kind: 'danger', size: 'l', block: true, onClick: function () {
        var v = BK.util.trim(f.value());
        if (!v) {
          f.setError(t('Poznámka nemůže být prázdná'));
          f.focus();
          return;
        }
        value = v;
        s.close();
      } });
      var cancel = BK.ui.button({ label: 'Zrušit', kind: 'tertiary', onClick: function () { s.close(); } });
      var s = BK.ui.sheet({
        title: 'Uveďte prosím důvod',
        content: [h('p', { class: 'sheet-text' }, title), f.el],
        actions: [send, cancel],
        cls: 'gdpr-reason',
        onClose: function () { resolve(value); }
      });
      setTimeout(function () { f.focus(); }, 250);
    });
  }

  function consentAction(c, kind, action, after) {
    var whose = kind === 'dite' ? t('Souhlas dítěte') : (isParent() ? t('Souhlas rodiče') : t('Váš souhlas'));
    var base = '/api/3/gdpr/consent/' + BK.util.enc(c.Id) + '/';
    var title = c.Title || t('Souhlas');
    var key = pid() + ':' + kind + ':' + c.Id + ':' + action;
    function confirm(note) {
      var summary = [['Souhlas', title], ['Týká se', whose]];
      var cfg;
      if (action === 'agree') {
        cfg = { title: 'Udělit souhlas?', confirmLabel: 'Souhlasím', path: base + 'agree' };
      } else if (action === 'disagree') {
        cfg = { title: 'Odmítnout souhlas?', confirmLabel: 'Nesouhlasím', danger: true, path: base + 'disagree?notice=' + encodeURIComponent(note) };
      } else {
        cfg = { title: 'Požádat o odvolání souhlasu?', confirmLabel: 'Odvolat', danger: true, path: base + 'revoke-request?notice=' + encodeURIComponent(note) };
      }
      if (note) summary.push(['Důvod', note]);
      return BK.ui.confirmWrite({
        title: cfg.title,
        summary: summary,
        confirmLabel: cfg.confirmLabel,
        danger: cfg.danger,
        successText: 'Úspěšně odesláno',
        run: function () { return BK.api.put(cfg.path, ''); }
      }).then(function (res) {
        if (!res) return;
        delete notes[key];
        refreshBadges();
        after();
      });
    }
    if (action === 'agree') return confirm('');
    var prompt = action === 'disagree' ? t('Proč nesouhlasíte se souhlasem „{title}“?', { title: title }) : t('Proč žádáte o odvolání souhlasu „{title}“?', { title: title });
    return reasonSheet(prompt, key, action === 'disagree' ? 'Nesouhlasím' : 'Odvolat').then(function (note) {
      if (note) return confirm(note);
    });
  }

  function bodyNode(text) {
    if (BK.util.empty(text)) return null;
    return /<[a-z][\s\S]*>/i.test(text) ? BK.ui.html(text) : BK.ui.text(text);
  }

  BK.route('#/gdpr/souhlas/:kind/:id', {
    title: 'Detail souhlasu',
    nav: 'gdpr',
    cls: 'gdpr',
    render: function (el, params) { return withUser(el, function () {
      if (!hasModule()) return noAccess(el);
      var kind = params.kind === 'dite' ? 'dite' : 'vlastni';
      if (kind === 'dite' && !isParent()) return noAccess(el);
      var loader = BK.load(kind === 'dite' ? CHILD : BK.Q.gdprConsents, function (data) {
        var c = null;
        listOf(data).forEach(function (x) { if (String(x.Id) === String(params.id)) c = x; });
        el.textContent = '';
        if (!c) {
          el.appendChild(h('div', { class: 'state' }, h('p', null, t('Žádný souhlas'))));
          return;
        }
        var r = rights(c);
        var rows = [
          ['Souhlas', c.Title || ''],
          ['Platnost', validityText(c)],
          ['Osobní údaje', c.PersonalData],
          ['Účel použití', c.UsagePurpose],
          ['Stav', stateTag(c)]
        ];
        if (isParent()) rows.splice(1, 0, ['Týká se', kind === 'dite' ? t('Souhlas dítěte') : t('Souhlas rodiče')]);
        if (c.ValidFrom) rows.push(['Platné od', fmtDay(c.ValidFrom)]);
        if (c.Created) rows.push(['Vytvořeno', fmtDay(c.Created)]);
        el.appendChild(BK.ui.card(h('div', { class: 'kv-list' }, rows.filter(function (x) { return !BK.util.empty(x[1]) || x[1] instanceof Node; }).map(function (x) {
          return h('div', { class: 'kv' }, h('span', { class: 'k' }, t(x[0])), h('span', { class: 'v' }, x[1]));
        })), { cls: 'gdpr-detail' }));
        var b = bodyNode(c.Body);
        if (b) el.appendChild(BK.ui.card(h('div', { class: 'gdpr-body' }, b), { cls: 'gdpr-bodycard' }));
        var after = function () { loader.reload(true); };
        var busy = false;
        var btns = [];
        function act(action, allowed, opts) {
          var b = BK.ui.button({ label: opts.label, kind: opts.kind, size: opts.size, icon: opts.icon, block: opts.block, disabled: !allowed, onClick: function () {
            if (busy || !allowed) return;
            busy = true;
            btns.forEach(function (x) { x.el.disabled = true; });
            var settle = function () {
              busy = false;
              btns.forEach(function (x) { x.el.disabled = !x.allowed; });
            };
            Promise.resolve().then(function () { return consentAction(c, kind, action, after); }).then(settle, function (e) {
              console.error(e);
              settle();
            });
          } });
          btns.push({ el: b, allowed: allowed });
          return b;
        }
        var acts = [];
        if (r.agree || r.disagree) {
          acts.push(h('div', { class: 'gdpr-pair' },
            act('agree', r.agree, { label: 'Souhlasím', kind: 'primary', size: 'l', icon: 'circle-check' }),
            act('disagree', r.disagree, { label: 'Nesouhlasím', kind: 'danger', size: 'l', icon: 'circle-x' })));
        }
        if (r.revoke) {
          acts.push(act('revoke', true, { label: 'Odvolat', kind: 'tertiary', size: 'm', icon: 'history', block: true }));
        }
        if (acts.length) el.appendChild(h('div', { class: 'gdpr-actions' }, acts));
      }, { el: el, skeleton: 'lines' });
    }); }
  });

  function draftKey(type) {
    return 'gdpr.draft.' + pid() + '.' + type;
  }

  Object.keys(REPORTS).forEach(function (type) {
    var r = REPORTS[type];
    BK.route(r.route, {
      title: r.kind,
      nav: 'gdpr',
      cls: 'gdpr',
      render: function (el) { return withUser(el, function () {
        if (!canCommissioners()) return noAccess(el);
        var key = draftKey(type);
        var save = BK.util.debounce(function (v) { BK.setSetting(key, v ? v : null); }, 500);
        var f = BK.ui.field({ label: 'Text zprávy', type: 'textarea', rows: 8, value: BK.setting(key, '') || '', maxlength: 4000,
          onInput: function (v) { save(v); } });
        var send = BK.ui.button({ label: 'Poslat', kind: 'primary', size: 'l', icon: 'send', block: true, disabled: true, onClick: submit });
        var cb = BK.ui.checkbox({ label: 'Souhlasím', onChange: function (on) { send.disabled = !on; } });
        el.appendChild(BK.ui.card([
          h('h2', { class: 'gdpr-rtitle' }, t(r.title)),
          h('p', { class: 'gdpr-intro' }, t(r.intro))
        ], { cls: 'gdpr-introcard' }));
        el.appendChild(h('div', { class: 'gdpr-form' }, f.el, cb.el, send));
        function submit() {
          var text = BK.util.trim(f.value());
          if (!text) {
            f.setError(t('Zpráva nemůže být prázdná'));
            f.focus();
            return;
          }
          send.disabled = true;
          BK.ui.confirmWrite({
            title: r.confirm,
            summary: [['Typ', t(r.title)], ['Text zprávy', text]],
            confirmLabel: 'Poslat',
            successText: 'Úspěšně odesláno',
            run: function () { return BK.api.post(r.path, { Text: text }); }
          }).then(function (res) {
            send.disabled = !cb.checked();
            if (!res) return;
            save('');
            f.value('');
            BK.back();
          });
        }
      }); }
    });
  });
})();
