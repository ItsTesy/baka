(function () {
  'use strict';
  var BK = window.BK;
  var u = BK.util;
  var h = u.h;
  function t(s, v) { return BK.t(s, v); }

  var CHANGED = 'Stav poplachu se změnil. Otevřete znovu krizové řízení.';
  BK.I18N_DICT = BK.I18N_DICT || {};
  BK.I18N_DICT[CHANGED] = {
    en: 'The alarm status changed. Open Emergency again.',
    uk: 'Стан тривоги змінився. Відкрийте розділ надзвичайних ситуацій знову.',
    vi: 'Trạng thái báo động đã thay đổi. Hãy mở lại mục Khẩn cấp.'
  };

  var P = {
    status: 'central:/api/v1/Emergency/Status',
    config: '/api/3/emergency/configuration',
    select: '/api/3/emergency/participantsselection',
    start: '/api/3/emergency/startemergency',
    centralSelect: 'central:/api/v1/Emergency/ParticipantSelection',
    end: 'central:/api/v1/Emergency/End',
    expand: 'central:/api/v1/Emergency/Expand',
    send: 'central:/api/v1/Emergency/SendNotification',
    userStatus: 'central:/api/v1/User/SetUserStatus'
  };

  var INCIDENT = {
    ArmedAssailant: 'Ozbrojený útočník',
    BombThreat: 'Výhružka útokem',
    DangerousGas: 'Únik plynu nebo chemikálie',
    EvacuationDrill: 'Cvičná evakuace',
    Explosion: 'Výbuch',
    Fire: 'Požár',
    LockdownDrill: 'Cvičný lockdown',
    SuspiciousItem: 'Podezřelý předmět'
  };
  var DRILLS = { EvacuationDrill: 1, LockdownDrill: 1 };
  var EVENT = { Drill: 'Cvičení', Emergency: 'Poplach' };
  var INFORM = [
    { value: 'EmployeesAndStudents', label: 'Zaměstnanci a žáci' },
    { value: 'EmployeesOnly', label: 'Pouze zaměstnanci' },
    { value: 'CrisisTeamMembers', label: 'Pouze krizový tým' }
  ];
  var SMS = [
    { value: 'DoNotSend', label: 'Neposílat SMS' },
    { value: 'SendToAdditionalOnly', label: 'Pouze dodatečným kontaktům' },
    { value: 'SendToAdditionalAndInformed', label: 'Dodatečným kontaktům a informovaným' }
  ];
  var SEL_TYPE = {
    Class: ['Třída', 'school'],
    ClassGroup: ['Skupina', 'users'],
    Employee: ['Zaměstnanec', 'user'],
    EmployeeGroup: ['Zaměstnanci', 'users'],
    Student: ['Žák', 'user'],
    StudentGroup: ['Žáci', 'users']
  };

  var LINES = {
    student: {
      text: 'Linka bezpečí: Velké trápení nebo jen menší pokec? Jsme tu pro tebe. Ozvi se nám',
      label: 'Přejít na web Linka bezpečí',
      url: 'https://www.linkabezpeci.cz/pomoc'
    },
    parent: {
      text: 'Bezpečný prostor pro vaše otázky, obavy i rozhodnutí ať už jde o výchovu, rozvod nebo psychické potíže.',
      label: 'Přejít na web Rodičovská linka',
      url: 'https://www.rodicovskalinka.cz/pomoc'
    }
  };

  var LONG_TEXT = 50;

  function right(name) { return BK.user.hasRight('Emergency', name); }
  function canManage() { return right('CanManageEmergencies'); }
  function canOversee() { return right('CanOverseeEmergencyParticipants'); }
  function isParticipant() { return right('CanBeEmergencyParticipant'); }

  function eduType() {
    var r = BK.user.role();
    if (r === 'parent' || r === 'controller') return 'parent';
    if (r === 'teacher') return 'teacher';
    return 'student';
  }

  function allowed() {
    if (!BK.user.data) return false;
    return BK.user.hasModule('Emergency') && (right('CanAccessEmergency') || canManage());
  }

  function noAccess(el) {
    el.appendChild(BK.ui.empty('lock', t('Nemáte oprávnění k provedení této akce')));
  }

  function whenUser(el, fn) {
    if (BK.user.data) return fn();
    el.appendChild(BK.ui.skeleton('lines'));
    var token = BK.router.token();
    var on = function () {
      BK.events.off('user', on);
      if (BK.router.token() === token) BK.router.refresh();
    };
    BK.events.on('user', on);
    return function () { BK.events.off('user', on); };
  }

  function pid() { return BK.profile ? BK.profile.id : null; }
  function onScreen() {
    var owner = BK.profile;
    var token = BK.router.token();
    return function () { return token === BK.router.token() && BK.profile && owner.id === pid() && !!owner.oneTime === !!BK.profile.oneTime; };
  }

  var live = {};
  function remember(kind, data) {
    live = { pid: pid(), session: BK.session, ts: Date.now(), active: kind === 'active', data: kind === 'active' ? data : null };
  }

  function progress(text) {
    var b = document.querySelector('#layer .sheet.confirm .btn.busy');
    var sp = b ? b.querySelector('span:not(.spin)') : null;
    var old = sp ? sp.textContent : null;
    if (sp) sp.textContent = t(text);
    return function () { if (sp) sp.textContent = old; };
  }

  function withProgress(text, fn, incident, child) {
    var owner = pid();
    var active = onScreen();
    return async function () {
      var undo = progress(text);
      try {
        if (!active()) throw new Error(t(CHANGED));
        // Central writes have no incident field. Recheck the incident before using the current key.
        if (incident) {
          var st = await getStatus(owner);
          if (!active() || !st || st.EmergencyId !== incident.EmergencyId ||
              (child != null && !(st.Children || []).includes(child))) throw new Error(t(CHANGED));
        }
        return await fn(owner);
      } catch (err) {
        undo();
        throw err;
      }
    };
  }

  function incidentLabel(v) { return INCIDENT[v] ? t(INCIDENT[v]) : (v ? String(v) : t('Poplach')); }
  function isDrill(incident, eventType) {
    if (eventType) return eventType === 'Drill';
    return !!DRILLS[incident];
  }
  function optLabel(list, v) {
    for (var i = 0; i < list.length; i++) if (list[i].value === v) return t(list[i].label);
    return v ? String(v) : '';
  }
  function yesNo(v) { return t(v ? 'Ano' : 'Ne'); }

  var temporary = new WeakMap();
  function store(key, fallback) {
    if (BK.profile.oneTime) return (temporary.get(BK.profile) || {})[key] ?? fallback;
    return BK.setting('emergency.' + key + '.' + pid(), fallback);
  }
  function save(key, value, profile) {
    profile = profile || BK.profile;
    if (profile.oneTime) {
      if (!temporary.has(profile)) temporary.set(profile, {});
      temporary.get(profile)[key] = value;
    } else BK.setSetting('emergency.' + key + '.' + profile.id, value);
  }

  function draftWriter(key, value) {
    var owner = BK.profile;
    var active = onScreen();
    var timer = null;
    function flush() {
      if (timer === null) return;
      clearTimeout(timer);
      timer = null;
      if (active() || (!owner.oneTime && BK.profiles.some(function (p) { return !p.oneTime && p.id === owner.id; }))) {
        save(key, value(), owner);
      }
    }
    function persist() {
      if (!active()) return;
      clearTimeout(timer);
      timer = setTimeout(flush, 400);
    }
    persist.flush = flush;
    return persist;
  }

  var SVGNS = 'http://www.w3.org/2000/svg';
  var EMBLEM = [
    'M5.64 5.64a9 9 0 0 0 0 12.72',
    'M18.36 5.64a9 9 0 0 1 0 12.72',
    'M8.46 8.46a5 5 0 0 0 0 7.08',
    'M15.54 8.46a5 5 0 0 1 0 7.08',
    'M12 8.5v4',
    'M12 15.5h.01'
  ];

  function emblem(size, stroke) {
    var svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', size);
    svg.setAttribute('height', size);
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', String(stroke || 1.5));
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'ic');
    EMBLEM.forEach(function (d) {
      var p = document.createElementNS(SVGNS, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    });
    return svg;
  }

  async function getStatus(owner) {
    try {
      var r = await BK.api.get(P.status, { pid: owner, cache: false });
      if (r.offline || r.fromCache || r.authRequired) throw r;
      if (r.status === 204) return null;
      if (!r.data || typeof r.data.EmergencyId !== 'string' || !r.data.EmergencyId) {
        throw new Error(t('V současné době se nemusí zobrazovat aktuální informace.'));
      }
      return r.data;
    } catch (err) {
      if (err.status === 404 && !err.authRequired && !err.offline && !err.bridge) return null;
      throw err;
    }
  }

  BK.emergencyStatus = getStatus;

  function statusLoad(cb) {
    var owner = pid();
    var active = onScreen();
    var busy = false;
    function run() {
      if (busy || !active()) return Promise.resolve();
      busy = true;
      BK.events.emit('freshness', { loading: true });
      return getStatus(owner).then(function (data) {
        busy = false;
        if (!active()) return;
        var kind = data ? 'active' : 'idle';
        remember(kind, data);
        cb(kind, data);
        BK.events.emit('freshness', { ts: Date.now(), offline: false, loading: false });
      }, function (err) {
        busy = false;
        if (!active()) return;
        cb('fail', err);
        BK.events.emit('freshness', { error: err, loading: false, stale: false });
      });
    }
    function onRefresh() { run(); }
    BK.events.on('refresh', onRefresh);
    run();
    return {
      reload: run,
      stop: function () { BK.events.off('refresh', onRefresh); }
    };
  }

  function quietConfig(fn) {
    if (!canManage()) return;
    var active = onScreen();
    BK.api.peek('GET', P.config, '').then(function (c) {
      if (!active()) return;
      if (c && c.data) fn(c.data);
      return BK.api.get(P.config).then(function (r) { if (active()) fn(r.data); });
    }).catch(function () {});
  }

  function scenarioFor(cfg, incident) {
    var list = (cfg && cfg.Scenarios) || [];
    for (var i = 0; i < list.length; i++) if (list[i].EmergencyIncidentType === incident) return list[i];
    return null;
  }

  var BIND_WINDOW = 15 * 60000;

  function liveSettings(st) {
    var id = st && st.EmergencyId;
    if (!id) return null;
    var m = store('settings', null);
    if (m && m.id === id && m.pid === pid()) return m;
    var s = store('started', null);
    if (!s || s.pid !== pid() || s.incident !== st.IncidentType) return null;
    var at = st.StartTime ? u.parseInstant(st.StartTime) : null;
    var ref = at && !isNaN(at.getTime()) ? at.getTime() : Date.now();
    if (Math.abs(ref - s.ts) > BIND_WINDOW) return null;
    var v = { id: id, pid: s.pid, inform: s.inform, parents: !!s.parents, safety: !!s.safety };
    save('settings', v);
    save('started', null);
    return v;
  }

  function startTime(s) {
    if (!s) return '';
    var d = u.parseInstant(s);
    if (!d || isNaN(d.getTime())) return '';
    return u.sameDay(d, new Date()) ? u.fmtTime(d) : u.fmtDateTime(d);
  }

  function deliveryWarning(res) {
    var d = res && res.data;
    if (!d || typeof d !== 'object') return Promise.resolve();
    var n = +d.NotificationCount;
    var ok = +d.SuccessCount;
    if (!(n >= 0) || !(ok >= 0) || ok >= n) return Promise.resolve();
    return BK.ui.dialog({
      title: t('Některým uživatelům nemusí být zpráva doručena'),
      body: h('div', { class: 'em-dlg' },
        h('p', null, t('V přehledu účastníků mají tito uživatelé červenou ikonku')),
        h('p', { class: 'em-dlg-num' }, t('Doručeno {ok} z {total}', { ok: ok, total: n }))),
      actions: [{ label: 'Zavřít', value: true }]
    });
  }

  function commFail(el, err, retry) {
    var auth = err.authRequired || err.status === 401;
    el.appendChild(BK.ui.card([
      h('div', { class: 'em-fail', role: 'alert' },
        h('span', { class: 'em-fail-ic' }, BK.ui.icon(auth ? 'lock' : 'cloud-off', 28)),
        h('h2', null, t('Spojení s naší službou se nepodařilo navázat')),
        h('p', null, BK.ui.errorText(auth ? { authRequired: true } : err)),
        h('p', { class: 'em-fail-sub' }, t('V současné době se nemusí zobrazovat aktuální informace.')),
        BK.ui.button({ label: 'Obnovit spojení', kind: 'secondary', icon: 'refresh', onClick: retry }))
    ]));
  }

  function renderIdle(el, ended) {
    var type = eduType();
    if (ended) {
      el.appendChild(h('div', { class: 'em-ended', role: 'status' },
        h('span', { class: 'em-ended-ic' }, BK.ui.icon('circle-check', 24)),
        h('div', null,
          h('div', { class: 'em-ended-title' }, t('Poplach byl ukončen')),
          h('div', { class: 'em-ended-meta' }, t('Informace jsou nadále dostupné na webu.')))));
    }
    var modern = BK.uiStyle.current() === 'modern';
    var idle = BK.ui.empty('circle-check', t('Žádný poplach není vyhlášen.'));
    if (modern) idle.classList.add('em-idle');
    el.appendChild(idle);

    if (canManage()) {
      if (!BK.profile.oneTime && (BK.setting('emergency.draft') || BK.setting('emergency.message'))) {
        el.appendChild(h('p', { class: 'label', role: 'status' }, t('Koncepty bez účtu zůstanou v zařízení a neodešlou se.')));
      }
      var draft = store('draft', null);
      el.appendChild(BK.ui.card([
        h('div', { class: 'em-team' },
          h('span', { class: 'em-team-ic' }, BK.ui.icon('shield-check', 22)),
          h('div', { class: 'em-team-title' }, t('Člen krizového týmu'))),
        BK.ui.button({ label: 'Vyhlásit poplach', kind: modern ? 'tertiary' : 'primary', size: 'l', block: true, icon: 'urgent', onClick: function () { BK.go('#/krizove/vyhlasit'); } }),
        draft && draft.incident ? h('p', { class: 'em-draft' }, BK.ui.icon('pencil', 16),
          t('Rozpracované vyhlášení: {name}', { name: incidentLabel(draft.incident) })) : null
      ], { cls: 'em-team-card' }));
    }

    var line = LINES[type];
    if (line) {
      el.appendChild(BK.ui.card([
        h('div', { class: 'em-line' },
          h('span', { class: 'em-line-ic' }, BK.ui.icon(type === 'parent' ? 'users' : 'messages', 22)),
          h('p', null, t(line.text))),
        BK.ui.button({ label: line.label, kind: 'tertiary', icon: 'external-link', onClick: function () {
          BK.openWebModule(line.url, t(line.label), { external: false });
        } })
      ], { cls: 'em-line-card' }));
    }
  }

  var SAFE_KIND = {
    self: { title: 'Opravdu jste mimo nebezpečí?', confirm: 'Jsem mimo nebezpečí' },
    student: { title: 'Opravdu je žák mimo nebezpečí?', confirm: 'Potvrdit mimo nebezpečí', label: 'Žák' },
    employee: { title: 'Opravdu je zaměstnanec mimo nebezpečí?', confirm: 'Potvrdit mimo nebezpečí', label: 'Zaměstnanec' }
  };

  function markSafe(st, kind, id, name) {
    var active = onScreen();
    var k = SAFE_KIND[kind] || SAFE_KIND.self;
    var self = kind === 'self';
    return BK.ui.confirmWrite({
      title: k.title,
      summary: self ? [] : [[k.label, name]],
      confirmLabel: k.confirm,
      successText: 'Označen mimo nebezpečí',
      run: withProgress('Odesílám informaci', function (owner) {
        return BK.api.put(P.userStatus, { IsParticipantSafe: true, IdOfSafeParticipant: self ? null : id }, { pid: owner });
      }, st, id)
    }).then(function (res) {
      if (!res || !active() || !sameIncident(st)) return;
      var safe = safeMap(st.EmergencyId);
      if (self) safe.self = true;
      else safe.kids.push(id);
      save('safe', safe);
      BK.router.refresh();
    });
  }

  function sameIncident(st) {
    return live.session === BK.session && live.pid === pid() && live.active && live.data.EmergencyId === st.EmergencyId;
  }
  function safeMap(emId) {
    var m = store('safe', null);
    return m && m.id === emId ? m : { id: emId, self: false, kids: [] };
  }

  function kidLabel(i, n) {
    var names = BK.profile && Array.isArray(BK.profile.students) ? BK.profile.students : [];
    if (n === 1 && names.length === 1 && names[0]) return String(names[0]).split(',')[0];
    return n === 1 ? t('Vaše dítě') : t('Dítě {n}', { n: i + 1 });
  }

  function renderActive(el, st, cfg) {
    var active = onScreen();
    var drill = isDrill(st.IncidentType);
    var manage = canManage();
    var oversee = canOversee();
    var type = eduType();
    var safe = safeMap(st.EmergencyId);
    var panelA = h('div', { class: 'em-panel' });
    var panelB = h('div', { class: 'em-panel', hidden: true });

    var who = BK.user.name();
    var head = h('div', { class: 'em-alarm ' + (drill ? 'training' : 'danger') },
      h('div', { class: 'em-alarm-top' },
        h('span', { class: 'em-alarm-mark' }, emblem(28, 1.8)),
        h('span', { class: 'em-alarm-kind' }, t(drill ? 'Cvičení' : 'Poplach')),
        st.StartTime ? h('span', { class: 'em-alarm-time' }, BK.ui.icon('clock', 16), startTime(st.StartTime)) : null),
      h('h2', { class: 'em-alarm-title' }, incidentLabel(st.IncidentType)),
      who ? h('p', { class: 'em-alarm-for' }, t('Poplach aktivní pro'), ' ', h('strong', null, who)) : null);
    panelA.appendChild(h('div', { class: 'em-alarm-wrap' }, head));

    if (safe.self) {
      panelA.appendChild(h('div', { class: 'em-safe-card' },
        h('span', { class: 'em-safe-ic' }, BK.ui.icon('circle-check', 26)),
        h('div', null,
          h('div', { class: 'em-safe-title' }, t('Mimo nebezpečí')),
          h('div', { class: 'em-safe-meta' }, t('Označen mimo nebezpečí')))));
    }

    if (st.FirstNotificationTitle || st.FirstNotificationText) {
      panelA.appendChild(BK.ui.section('Zpráva'));
      panelA.appendChild(BK.ui.card(h('div', { class: 'em-msg' },
        h('span', { class: 'em-msg-ic' }, emblem(20, 1.8)),
        h('div', { class: 'em-msg-body' },
          st.FirstNotificationTitle ? h('div', { class: 'em-msg-title' }, st.FirstNotificationTitle) : null,
          st.FirstNotificationText ? h('div', { class: 'em-msg-text' }, BK.ui.text(st.FirstNotificationText)) : null,
          st.StartTime ? h('div', { class: 'em-msg-time' }, startTime(st.StartTime)) : null)), { cls: 'em-msg-card' }));
    }

    if (type !== 'parent' && isParticipant()) {
      var safeBtn = BK.ui.button({
        label: 'Jsem mimo nebezpečí',
        kind: 'primary',
        size: 'l',
        block: true,
        icon: 'shield-check',
        cls: 'em-safe-btn',
        disabled: !!safe.self,
        onClick: function () { if (active() && sameIncident(st)) markSafe(st, 'self', null, null); }
      });
      panelA.appendChild(h('div', { class: 'em-actions' }, safeBtn));
    }

    if (type === 'parent') {
      var kids = (Array.isArray(st.Children) ? st.Children : []).filter(function (id) { return id !== null && id !== undefined && id !== ''; });
      if (kids.length) {
        panelA.appendChild(BK.ui.section(kids.length === 1 ? 'Dítě' : 'Děti'));
        panelA.appendChild(h('div', { class: 'em-kids' }, kids.map(function (id, i) {
          var name = kidLabel(i, kids.length);
          var done = safe.kids.includes(id);
          return BK.ui.card([
            h('div', { class: 'em-kid' },
              h('span', { class: 'em-kid-av' }, BK.ui.icon('user', 22)),
              h('div', { class: 'em-kid-text' },
                h('div', { class: 'em-kid-name' }, name),
                h('div', { class: 'em-kid-meta' + (done ? ' ok' : '') }, done ? t('Je mimo nebezpečí') : null)),
              done ? h('span', { class: 'em-ok-ic' }, BK.ui.icon('circle-check', 24)) : null),
            done ? null : BK.ui.button({
              label: 'Potvrdit mimo nebezpečí',
              kind: 'secondary',
              block: true,
              icon: 'shield-check',
              onClick: function () { if (active() && sameIncident(st)) markSafe(st, 'student', id, name); }
            })
          ], { cls: 'em-kid-card' });
        })));
      }
    }

    if (manage) {
      panelA.appendChild(BK.ui.section('Správa poplachu'));
      panelA.appendChild(BK.ui.list([
        BK.ui.row({ title: t('Nová zpráva'), icon: 'send', iconColor: '--accent', href: '#/krizove/zprava' }),
        BK.ui.row({ title: t('Správa poplachu'), icon: 'adjustments', iconColor: '--accent', href: '#/krizove/sprava' })
      ]));
      var sc = scenarioFor(cfg, st.IncidentType);
      if (sc && !u.empty(sc.CheckList)) {
        panelA.appendChild(BK.ui.section('Kontrolní seznam'));
        panelA.appendChild(BK.ui.card(h('div', { class: 'em-check' }, BK.ui.text(sc.CheckList))));
      }
    }

    panelA.appendChild(BK.ui.section('Kontakty'));
    var call = BK.ui.button({
      label: t('Zavolat na linku {phone}', { phone: '112' }),
      kind: drill ? 'secondary' : 'danger',
      size: 'l',
      block: true,
      icon: 'phone-call',
      disabled: drill,
      onClick: function () { BK.native.openExternal('tel:112').catch(function (e) { BK.ui.toast(BK.ui.errorText(e)); }); }
    });
    panelA.appendChild(BK.ui.card([
      h('div', { class: 'em-contact' },
        h('div', { class: 'em-contact-num' }, '112'),
        h('div', { class: 'em-contact-text' }, t('Kontaktovat linku {name}', { name: t('tísňového volání') }))),
      call,
      drill ? h('p', { class: 'em-note' }, BK.ui.icon('info-circle', 16), t('Během cvičení je tlačítko “Zavolat na linku 112” neaktivní')) : null
    ], { cls: 'em-contact-card' }));

    if (manage || oversee) {
      panelB.appendChild(BK.ui.empty(null, t('Informace jsou nadále dostupné na webu.')));
      var tb = BK.ui.tabs({
        items: [{ id: 'info', label: 'Poplach' }, { id: 'parts', label: 'Účastníci' }],
        value: 'info',
        swipe: el,
        onChange: function (id) {
          panelA.hidden = id !== 'info';
          panelB.hidden = id !== 'parts';
        }
      });
      panelA.hidden = tb.value() !== 'info';
      panelB.hidden = tb.value() !== 'parts';
      BK.ui.setTabs(tb.el);
    } else {
      BK.ui.setTabs(null);
    }
    el.appendChild(panelA);
    el.appendChild(panelB);
  }

  var POLL = 30000;

  function mainScreen(el) {
    if (!allowed()) return noAccess(el);
    el.appendChild(BK.ui.skeleton('lines'));
    var cfg = null;
    var last = null;
    var sig = null;
    var wasActive = false;
    function draw(kind, data, again) {
      var nsig = kind === 'active' ? 'a' + JSON.stringify(data) : kind === 'fail' ? 'f' + BK.ui.errorText(data) : kind;
      if (!again && nsig === sig) return;
      sig = nsig;
      last = [kind, data];
      el.textContent = '';
      if (kind === 'active') {
        wasActive = true;
        liveSettings(data);
        renderActive(el, data, cfg);
      } else if (kind === 'fail') {
        BK.ui.setTabs(null);
        commFail(el, data, function () { loader.reload(); });
      } else {
        BK.ui.setTabs(null);
        renderIdle(el, wasActive);
      }
    }
    var loader = statusLoad(draw);
    var token = BK.router.token();
    var timer = setInterval(function () {
      if (!document.hidden && last && last[0] === 'active') loader.reload();
    }, POLL);
    quietConfig(function (c) {
      if (token !== BK.router.token()) return;
      cfg = c;
      if (last && last[0] === 'active') draw('active', last[1], true);
    });
    return function () {
      clearInterval(timer);
      loader.stop();
    };
  }

  function stepper(step) {
    var labels = ['Událost', 'Účastníci', 'Náhled'];
    return h('ol', { class: 'em-steps', 'aria-label': t('Krok {n} ze 3', { n: step }) }, labels.map(function (l, i) {
      var n = i + 1;
      return h('li', { class: 'em-step' + (n === step ? ' on' : '') + (n < step ? ' done' : ''), 'aria-current': n === step ? 'step' : null },
        h('span', { class: 'em-step-n' }, n < step ? BK.ui.icon('check', 14) : String(n)),
        h('span', { class: 'em-step-l' }, t(l)));
    }));
  }

  function yesNoSeg(label, value, onChange) {
    var sg = BK.ui.segmented({ items: [{ id: 'y', label: 'Ano' }, { id: 'n', label: 'Ne' }], value: value ? 'y' : 'n', onChange: function (id) { onChange(id === 'y'); } });
    sg.el.setAttribute('aria-label', t(label));
    return h('div', { class: 'em-q' }, h('span', { class: 'em-q-label' }, t(label)), sg.el);
  }

  function picker(base, selected, onDone) {
    var active = onScreen();
    var chosen = {};
    selected.forEach(function (it) { chosen[it.Id] = it; });
    var path = [];
    var items = [];
    var list = h('div', { class: 'em-pick' });
    var crumbs = h('div', { class: 'em-crumbs' });
    var allBtn = h('button', { type: 'button', class: 'em-all' });
    var help = h('div', { class: 'em-pick-help' },
      BK.ui.icon('info-circle', 16),
      h('div', null,
        h('p', null, t('Klepnutím na ikonu skupiny ji celou vyberete. Můžete vybrat i více skupin najednou a následně výběr potvrdit  klepnutím na tlačítko “Potvrdit”.')),
        h('p', null, t('Pokud chcete vybrat podskupiny nebo konkrétní adresáty v rámci některé ze skupin, klepněte do prostoru jejího názvu (vpravo od ikony).'))));
    var ok = BK.ui.button({ label: 'Potvrdit', kind: 'primary', size: 'l', block: true, onClick: function () {
      s.close();
      onDone(Object.keys(chosen).map(function (k) { return chosen[k]; }));
    } });
    var count = h('span', { class: 'em-pick-count' });
    var s = BK.ui.sheet({
      title: 'Vybrat příjemce',
      cls: 'em-pick-sheet',
      content: [help, crumbs, allBtn, list],
      actions: [h('div', { class: 'em-pick-foot' }, count, ok)]
    });

    function upd() {
      var n = Object.keys(chosen).length;
      count.textContent = n ? t('Vybraní příjemci') + ': ' + n : t('Není vybraný příjemce');
      var all = items.length && items.every(function (it) { return chosen[it.Id]; });
      allBtn.textContent = '';
      allBtn.append(BK.ui.icon(all ? 'square-check' : 'square', 20), h('span', null, t(all ? 'Vybráno vše' : 'Vybrat vše')));
      allBtn.hidden = !items.length;
    }
    allBtn.addEventListener('click', function () {
      var all = items.every(function (it) { return chosen[it.Id]; });
      items.forEach(function (it) {
        if (all) delete chosen[it.Id];
        else chosen[it.Id] = pickItem(it);
      });
      draw();
    });

    function pickItem(it) {
      return { Id: it.Id, DisplayName: it.DisplayName, ClassDisplayName: it.ClassDisplayName, Type: it.Type, IsPerson: !!it.IsPerson };
    }

    function drawCrumbs() {
      crumbs.textContent = '';
      crumbs.hidden = !path.length;
      if (!path.length) return;
      crumbs.appendChild(h('button', { type: 'button', class: 'em-crumb', onclick: function () { path = []; load(); } }, BK.ui.icon('chevron-left', 16), t('Všichni')));
      path.forEach(function (p, i) {
        crumbs.appendChild(h('span', { class: 'em-crumb-sep' }, '/'));
        crumbs.appendChild(h('button', { type: 'button', class: 'em-crumb' + (i === path.length - 1 ? ' on' : ''), onclick: function () { path = path.slice(0, i + 1); load(); } }, p.name));
      });
    }

    function draw() {
      list.textContent = '';
      if (!items.length) list.appendChild(h('div', { class: 'state' }, h('p', null, t('Žádní příjemci k dispozici'))));
      items.forEach(function (it) {
        var on = !!chosen[it.Id];
        var meta = SEL_TYPE[it.Type] ? t(SEL_TYPE[it.Type][0]) : '';
        if (it.ClassDisplayName && it.ClassDisplayName !== it.DisplayName) meta = meta ? meta + ' | ' + it.ClassDisplayName : it.ClassDisplayName;
        var toggle = function (e) {
          if (e) e.stopPropagation();
          if (chosen[it.Id]) delete chosen[it.Id];
          else chosen[it.Id] = pickItem(it);
          draw();
        };
        var box = h('button', { type: 'button', class: 'em-pick-box' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', 'aria-label': t('Vybrat') + ': ' + (it.DisplayName || it.Id), onclick: toggle },
          BK.ui.icon(on ? 'check' : (SEL_TYPE[it.Type] ? SEL_TYPE[it.Type][1] : 'user'), 20));
        list.appendChild(h('div', { class: 'em-pick-row' + (on ? ' on' : '') },
          box,
          h('button', { type: 'button', class: 'em-pick-main', 'aria-pressed': it.IsPerson ? String(on) : null, onclick: it.IsPerson ? toggle : function () { path.push({ id: it.Id, name: it.DisplayName }); load(); } },
            h('span', { class: 'em-pick-text' },
              h('span', { class: 'em-pick-name' }, it.DisplayName || it.Id),
              meta ? h('span', { class: 'em-pick-meta' }, meta) : null),
            it.IsPerson ? null : BK.ui.icon('chevron-right', 20, 'chev'))));
      });
      upd();
    }

    function load() {
      drawCrumbs();
      help.hidden = !!path.length;
      items = [];
      list.textContent = '';
      list.appendChild(BK.ui.skeleton('lines'));
      allBtn.hidden = true;
      var id = path.length ? path[path.length - 1].id : null;
      var url = base + (id !== null ? '?id=' + u.enc(id) : '');
      var shown = false;
      BK.api.peek('GET', url, '').then(function (c) {
        if (!active()) return;
        if (c && c.data && !shown) {
          items = (c.data.Items || []);
          draw();
        }
        return BK.api.get(url);
      }).then(function (r) {
        if (!active()) return;
        shown = true;
        items = (r.data && r.data.Items) || [];
        draw();
      }, function (err) {
        if (!active() || items.length) return;
        list.textContent = '';
        list.appendChild(BK.ui.errorState(err, load));
      });
    }
    load();
    upd();
  }

  function selectionBlock(state, base, onChange) {
    var wrap = h('div', { class: 'em-sel' });
    function draw() {
      wrap.textContent = '';
      var sg = BK.ui.segmented({ items: [{ id: 'all', label: 'Celá škola' }, { id: 'sel', label: 'Vybraní' }], value: state.whole ? 'all' : 'sel', onChange: function (id) {
        state.whole = id === 'all';
        onChange();
        draw();
      } });
      wrap.appendChild(sg.el);
      if (state.whole) return;
      var chips = h('div', { class: 'em-chips' }, state.sel.map(function (it) {
        return BK.ui.chip({ label: it.DisplayName || it.Id, icon: SEL_TYPE[it.Type] ? SEL_TYPE[it.Type][1] : 'user', selected: true, onRemove: function () {
          state.sel = state.sel.filter(function (x) { return x.Id !== it.Id; });
          onChange();
          draw();
        } });
      }));
      wrap.appendChild(h('div', { class: 'em-sel-box' },
        h('div', { class: 'em-sel-head' }, h('span', null, t('Vybraní příjemci')), h('span', { class: 'em-sel-n' }, String(state.sel.length))),
        state.sel.length ? chips : h('p', { class: 'em-sel-empty' }, t('Není vybraný příjemce')),
        BK.ui.button({ label: 'Přidat příjemce', kind: 'secondary', icon: 'plus', onClick: function () {
          picker(base, state.sel, function (list) {
            state.sel = list;
            onChange();
            draw();
          });
        } })));
    }
    draw();
    return wrap;
  }

  function recipientsText(state) {
    if (state.whole) return t('Celá škola');
    return state.sel.map(function (x) { return x.DisplayName || x.Id; }).join(', ');
  }

  function freshDraft(sc) {
    return {
      incident: sc.EmergencyIncidentType,
      eventType: sc.EmergencyEventType,
      whole: true,
      sel: [],
      text: sc.NotificationText || '',
      inform: sc.InformParticipantsType || 'EmployeesAndStudents',
      sms: sc.SmsDeliveryPolicy || null,
      safety: !!sc.SafetyConfirmation,
      parents: !!sc.InformParents,
      step: 2
    };
  }

  function declareScreen(el) {
    if (!allowed() || !canManage()) return noAccess(el);
    var sms = !!(BK.user.settingModule('Emergency') || {}).IsSmsLicensed;
    var active = onScreen();
    var w = Object.assign({ step: 1 }, store('draft', null));
    var cfg = null;
    var persist = draftWriter('draft', function () { return w.incident ? Object.assign({}, w) : null; });

    function scenario() { return scenarioFor(cfg, w.incident); }

    function draw() {
      el.textContent = '';
      el.appendChild(stepper(w.step));
      if (w.step === 1 || !w.incident) step1();
      else if (w.step === 2) step2();
      else step3();
      window.scrollTo(0, 0);
    }

    function step1() {
      el.appendChild(BK.ui.section('Vyberte typ události'));
      var list = (cfg && cfg.Scenarios) || [];
      if (!list.length) {
        el.appendChild(h('div', { class: 'state' }, h('p', null, t('Žádné položky'))));
        return;
      }
      el.appendChild(h('div', { class: 'em-scen-list' }, list.map(function (sc) {
        var drill = isDrill(sc.EmergencyIncidentType, sc.EmergencyEventType);
        var on = w.incident === sc.EmergencyIncidentType;
        return h('button', { type: 'button', class: 'card tappable em-scen' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: function () {
          if (w.incident !== sc.EmergencyIncidentType) w = freshDraft(sc);
          else w.step = 2;
          persist();
          draw();
        } },
          h('span', { class: 'em-scen-mark ' + (drill ? 'training' : 'danger') }, emblem(24, 1.8)),
          h('span', { class: 'em-scen-text' },
            h('span', { class: 'em-scen-title' }, incidentLabel(sc.EmergencyIncidentType)),
            h('span', { class: 'em-scen-meta' }, optLabel(INFORM, sc.InformParticipantsType))),
          BK.ui.tag(EVENT[sc.EmergencyEventType] || sc.EmergencyEventType || '', drill ? '--warn' : '--danger'),
          BK.ui.icon('chevron-right', 20, 'chev'));
      })));
    }

    function step2() {
      var sc = scenario();
      el.appendChild(h('div', { class: 'em-picked' },
        h('span', { class: 'em-scen-mark ' + (isDrill(w.incident, w.eventType) ? 'training' : 'danger') }, emblem(22, 1.8)),
        h('span', { class: 'em-scen-text' },
          h('span', { class: 'em-scen-title' }, incidentLabel(w.incident)),
          h('span', { class: 'em-scen-meta' }, t(EVENT[w.eventType] || 'Poplach'))),
        h('button', { type: 'button', class: 'em-link', onclick: function () { w.step = 1; persist(); draw(); } }, t('Změnit'))));

      el.appendChild(BK.ui.section('Účastníci poplachu'));
      var modern = BK.uiStyle.current() === 'modern';
      var participants = selectionBlock(w, P.select, persist);
      el.appendChild(modern ? participants : BK.ui.card(participants));

      if (!modern) el.appendChild(BK.ui.section('Text zprávy'));
      var f = BK.ui.field({ label: 'Text zprávy', type: 'textarea', rows: 5, value: w.text, onInput: function (v) { w.text = v; hint(); persist(); } });
      function hint() {
        var long = (w.text || '').length > LONG_TEXT;
        f.setError('');
        var m = f.el.querySelector('.field-msg');
        if (m) {
          m.textContent = long ? t('Text je příliš dlouhý, část se zobrazí po otevření aplikace') : '';
          m.classList.toggle('em-warn', long);
        }
      }
      var reset = sc && sc.NotificationText ? h('button', { type: 'button', class: 'em-link em-reset', onclick: function () {
        w.text = sc.NotificationText;
        f.value(w.text);
        hint();
        persist();
      } }, BK.ui.icon('history', 16), t('Výchozí text')) : null;
      el.appendChild(BK.ui.card([f.el, reset], { cls: 'em-text-card' }));
      hint();

      el.appendChild(BK.ui.section('Nastavení'));
      var inform = BK.ui.select({ label: 'Informovat účastníky', options: INFORM, value: w.inform, onChange: function (v) { w.inform = v; persist(); } });
      var rows = [inform.el];
      if (sms) {
        var s = BK.ui.select({ label: 'Zaslat SMS zprávu', options: SMS, value: w.sms, placeholder: 'Neposílat SMS', onChange: function (v) { w.sms = v; persist(); } });
        rows.push(s.el);
      }
      rows.push(yesNoSeg('Vyžadovat potvrzení o bezpečí?', w.safety, function (v) { w.safety = v; persist(); }));
      rows.push(yesNoSeg('Informovat i rodiče', w.parents, function (v) { w.parents = v; persist(); }));
      el.appendChild(BK.ui.card(h('div', { class: 'em-form' }, rows)));

      var err = h('p', { class: 'em-err', hidden: true, role: 'alert' });
      el.appendChild(err);
      el.appendChild(h('div', { class: 'em-nav' },
        BK.ui.button({ label: 'Předchozí krok', kind: 'secondary', icon: 'chevron-left', onClick: function () { w.step = 1; persist(); draw(); } }),
        BK.ui.button({ label: 'Další krok', kind: 'primary', onClick: function () {
          if (u.empty(w.text)) {
            f.setError(t('Text je prázdný'));
            f.focus();
            return;
          }
          if (!w.whole && !w.sel.length) {
            err.textContent = t('Není vybraný příjemce');
            err.hidden = false;
            return;
          }
          w.step = 3;
          persist();
          draw();
        } })));
    }

    function body() {
      return {
        IncidentType: w.incident,
        EventType: w.eventType,
        RequireSafetyConfirmation: !!w.safety,
        InformParticipantsType: w.inform,
        InformLegalRepresentatives: !!w.parents,
        IsWholeSchoolParticipating: !!w.whole,
        NotificationText: w.text,
        ParticipantsSelectionIds: w.whole ? [] : w.sel.map(function (x) { return x.Id; }),
        SmsDeliveryPolicy: sms ? (w.sms || null) : null
      };
    }

    function step3() {
      var drill = isDrill(w.incident, w.eventType);
      var label = drill ? 'Vyhlásit cvičení' : 'Vyhlásit poplach';
      var summary = [
        ['Typ události', incidentLabel(w.incident) + ' (' + t(EVENT[w.eventType] || 'Poplach') + ')'],
        ['Komu', recipientsText(w)],
        ['Informovat účastníky', optLabel(INFORM, w.inform)]
      ];
      if (sms) summary.push(['Zaslat SMS zprávu', w.sms ? optLabel(SMS, w.sms) : t('Neposílat SMS')]);
      summary.push(['Vyžadovat potvrzení o bezpečí?', yesNo(w.safety)]);
      summary.push(['Informovat i rodiče', yesNo(w.parents)]);

      el.appendChild(BK.ui.section('Náhled zprávy'));
      el.appendChild(h('div', { class: 'em-notif' },
        h('div', { class: 'em-notif-head' },
          h('span', { class: 'em-notif-app ' + (drill ? 'training' : 'danger') }, emblem(14, 2.2)),
          h('span', null, 'Bakaláři'),
          h('span', { class: 'em-notif-dot' }, '·'),
          h('span', null, t('nyní'))),
        h('div', { class: 'em-notif-title' }, incidentLabel(w.incident)),
        h('div', { class: 'em-notif-text' }, w.text)));

      el.appendChild(BK.ui.section('Shrnutí'));
      el.appendChild(BK.ui.card(h('div', { class: 'kv-list em-kv' }, summary.map(function (r) {
        return h('div', { class: 'kv' }, h('span', { class: 'k' }, t(r[0])), h('span', { class: 'v' }, r[1]));
      }))));

      el.appendChild(h('p', { class: 'em-disclaimer' }, BK.ui.icon('info-circle', 16),
        t('Doručení zprávy je závislé na mnoha faktorech. Aplikace nenahrazuje součinnost pracovníků s IZS.')));

      var go = BK.ui.button({ label: label, kind: drill ? 'primary' : 'danger', size: 'l', block: true, icon: 'urgent', cls: drill ? '' : 'em-fire', onClick: function () {
        var payload = body();
        BK.ui.confirmWrite({
          title: drill ? 'Opravdu chcete vyhlásit cvičení?' : 'Opravdu chcete vyhlásit poplach?',
          summary: summary,
          confirmLabel: label,
          danger: !drill,
          run: withProgress('Vyhlašuji poplach', function (owner) {
            return BK.api.post(P.start, payload, { pid: owner }).catch(function (e) {
              if (e.status === 409) return { conflict: e };
              throw e;
            });
          })
        }).then(function (res) {
          if (!res || !active()) return;
          if (res.conflict) {
            var msg = res.conflict.body ? BK.ui.errorText(res.conflict) : '';
            return BK.ui.dialog({
              title: 'Poplach již vyhlášen',
              body: msg ? h('p', null, msg) : null,
              actions: [{ label: 'Zavřít', value: true }]
            }).then(function () { if (active()) BK.go('#/krizove', true); });
          }
          w = {};
          persist();
          persist.flush();
          save('started', { pid: pid(), incident: payload.IncidentType, ts: Date.now(), inform: payload.InformParticipantsType, parents: payload.InformLegalRepresentatives, safety: payload.RequireSafetyConfirmation });
          save('settings', null);
          BK.ui.toast(t('Poplach vyhlášen'));
          return deliveryWarning(res).then(function () { if (active()) BK.go('#/krizove', true); });
        });
      } });
      el.appendChild(h('div', { class: 'em-nav col' },
        go,
        BK.ui.button({ label: 'Předchozí krok', kind: 'tertiary', icon: 'chevron-left', onClick: function () { w.step = 2; persist(); draw(); } })));
    }

    BK.load({ method: 'GET', path: P.config, body: '' }, function (data) {
      cfg = data && typeof data === 'object' ? data : { Scenarios: [] };
      if (w.incident && !scenario()) w = { step: 1 };
      draw();
    }, { el: el, skeleton: 'list' });
    return persist.flush;
  }

  function messageScreen(el) {
    if (!allowed() || !canManage()) return noAccess(el);
    var active = onScreen();
    var flush;
    el.appendChild(BK.ui.skeleton('lines'));
    getStatus(pid()).then(function (st) {
      if (!active()) return;
      el.textContent = '';
      remember(st ? 'active' : 'idle', st);
      if (!st) return renderIdle(el, false);
      flush = messageForm(el, st, active);
    }, function (err) {
      if (!active()) return;
      el.textContent = '';
      commFail(el, err, function () { BK.router.refresh(); });
    });
    return function () { if (flush) flush(); };
  }

  function messageForm(el, st, active) {
    var messages = Object.assign(Object.create(null), store('message', null));
    var text = messages[st.EmergencyId] || '';
    var persist = draftWriter('message', function () {
      if (text) messages[st.EmergencyId] = text;
      else delete messages[st.EmergencyId];
      return messages;
    });
    var f = BK.ui.field({ label: 'Text zprávy', type: 'textarea', rows: 6, value: text, onInput: function (v) { text = v; hint(); persist(); } });
    function hint() {
      var m = f.el.querySelector('.field-msg');
      var long = text.length > LONG_TEXT;
      if (m && !f.el.querySelector('.field.err')) {
        m.textContent = long ? t('Text je příliš dlouhý, část se zobrazí po otevření aplikace') : '';
        m.classList.toggle('em-warn', long);
      }
    }
    el.appendChild(BK.ui.card(f.el, { cls: 'em-text-card' }));
    hint();
    el.appendChild(h('div', { class: 'em-nav' },
      BK.ui.button({ label: 'Předchozí', kind: 'secondary', icon: 'chevron-left', onClick: function () { BK.back(); } }),
      BK.ui.button({ label: 'Odeslat', kind: 'primary', icon: 'send', onClick: function () {
        var v = text.trim();
        if (!v) {
          f.setError(t('Text je prázdný'));
          f.focus();
          return;
        }
        BK.ui.confirmWrite({
          title: 'Nová zpráva',
          summary: [['Text zprávy', v]],
          confirmLabel: 'Odeslat',
          successText: 'Zpráva odeslána',
          run: withProgress('Odesílám zprávu', function (owner) { return BK.api.post(P.send, { Text: v }, { pid: owner }); }, st)
        }).then(function (res) {
          if (!res || !active()) return;
          text = '';
          persist();
          persist.flush();
          BK.go('#/krizove', true);
        });
      } })));
    return persist.flush;
  }

  function manageScreen(el) {
    if (!allowed() || !canManage()) return noAccess(el);
    el.appendChild(BK.ui.skeleton('lines'));
    var cfg = null;
    var active = onScreen();
    var current = null;
    var x = null;
    var base = null;
    var known = false;
    var wasActive = false;

    function draw(kind, st) {
      el.textContent = '';
      if (kind === 'fail') return commFail(el, st, function () { loader.reload(); });
      if (kind !== 'active') {
        el.appendChild(BK.ui.empty('circle-check', t(wasActive ? 'Poplach byl ukončen' : 'Žádný poplach není vyhlášen.'),
          BK.ui.button({ label: 'Zpět', kind: 'secondary', onClick: function () { BK.go('#/krizove', true); } })));
        return;
      }
      wasActive = true;
      if (current && current.EmergencyId !== st.EmergencyId) x = null;
      current = st;
      if (!x) {
        var cur = liveSettings(st);
        var sc = scenarioFor(cfg, st.IncidentType) || {};
        known = !!cur;
        base = cur ? { inform: cur.inform, parents: !!cur.parents, safety: !!cur.safety } : {
          inform: sc.InformParticipantsType || 'EmployeesAndStudents',
          parents: !!sc.InformParents,
          safety: sc.SafetyConfirmation === undefined ? true : !!sc.SafetyConfirmation
        };
        x = { touched: false, whole: false, sel: [], inform: base.inform, parents: base.parents, safety: base.safety };
      }
      var drill = isDrill(st.IncidentType);
      el.appendChild(h('div', { class: 'em-picked' },
        h('span', { class: 'em-scen-mark ' + (drill ? 'training' : 'danger') }, emblem(22, 1.8)),
        h('span', { class: 'em-scen-text' },
          h('span', { class: 'em-scen-title' }, incidentLabel(st.IncidentType)),
          h('span', { class: 'em-scen-meta' }, t(drill ? 'Cvičení' : 'Poplach') + (st.StartTime ? ' | ' + startTime(st.StartTime) : '')))));

      el.appendChild(BK.ui.section('Přidat další účastníky poplachu'));
      el.appendChild(BK.ui.card(selectionBlock(x, P.centralSelect, function () { x.touched = true; })));

      el.appendChild(BK.ui.section(known ? 'Nastavení' : 'Výchozí nastavení scénáře'));
      var inform = BK.ui.select({ label: 'Informovat účastníky', options: INFORM, value: x.inform, onChange: function (v) { x.inform = v; x.touched = true; } });
      el.appendChild(BK.ui.card(h('div', { class: 'em-form' },
        inform.el,
        yesNoSeg('Vyžadovat potvrzení o bezpečí?', x.safety, function (v) { x.safety = v; x.touched = true; }),
        yesNoSeg('Informovat i rodiče', x.parents, function (v) { x.parents = v; x.touched = true; }))));

      var err = h('p', { class: 'em-err', hidden: true, role: 'alert' });
      el.appendChild(err);
      el.appendChild(h('div', { class: 'em-nav col' }, BK.ui.button({ label: 'Upravit poplach', kind: 'primary', size: 'l', block: true, icon: 'check', onClick: function () {
        var people = x.whole || x.sel.length > 0;
        var changed = [];
        if (x.inform !== base.inform) changed.push('Informovat účastníky');
        if (x.safety !== base.safety) changed.push('Vyžadovat potvrzení o bezpečí?');
        if (x.parents !== base.parents) changed.push('Informovat i rodiče');
        if (!people && !changed.length) {
          err.textContent = t('Nic jste nezměnili.');
          err.hidden = false;
          return;
        }
        err.hidden = true;
        function mark(label, value) {
          return [label, changed.indexOf(label) >= 0 ? h('strong', { class: 'em-changed' }, value, ' ', h('span', null, t('(změněno)'))) : value];
        }
        var payload = {
          IsWholeSchoolParticipating: !!x.whole,
          ParticipantsSelectionIds: x.whole ? [] : x.sel.map(function (i) { return i.Id; }),
          InformParticipantsType: x.inform,
          InformLegalRepresentatives: !!x.parents,
          RequireSafetyConfirmation: !!x.safety
        };
        BK.ui.confirmWrite({
          title: 'Upravit poplach',
          text: known ? undefined : 'Odešlou se všechny hodnoty výše.',
          summary: [
            ['Přidat účastníky', people ? recipientsText(x) : t('Nikoho')],
            mark('Informovat účastníky', optLabel(INFORM, x.inform)),
            mark('Vyžadovat potvrzení o bezpečí?', yesNo(x.safety)),
            mark('Informovat i rodiče', yesNo(x.parents))
          ],
          confirmLabel: 'Upravit poplach',
          successText: 'Poplach upraven',
          run: withProgress('Upravuji poplach', function (owner) { return BK.api.put(P.expand, payload, { pid: owner }); }, st)
        }).then(function (res) {
          if (!res || !active() || !sameIncident(st)) return;
          save('settings', { id: st.EmergencyId, pid: pid(), inform: payload.InformParticipantsType, parents: payload.InformLegalRepresentatives, safety: payload.RequireSafetyConfirmation });
          return deliveryWarning(res).then(function () { if (active()) BK.go('#/krizove', true); });
        });
      } })));

      el.appendChild(BK.ui.section('Ukončit poplach'));
      el.appendChild(BK.ui.card([
        h('p', { class: 'em-end-text' }, t('Po ukončení poplachu již nikdo v mobilní aplikaci nebude moci potvrdit, že je mimo nebezpečí, a nikdo nebude mít přístup k informacím o tomto poplachu. Informace jsou nadále dostupné na webu.')),
        BK.ui.button({ label: 'Ukončit poplach', kind: 'danger', size: 'l', block: true, icon: 'circle-x', onClick: function () {
          BK.ui.confirmWrite({
            title: 'Ukončit poplach',
            text: 'Po ukončení poplachu již nikdo v mobilní aplikaci nebude moci potvrdit, že je mimo nebezpečí, a nikdo nebude mít přístup k informacím o tomto poplachu. Informace jsou nadále dostupné na webu.',
            summary: [['Typ události', incidentLabel(st.IncidentType)]],
            confirmLabel: 'Ukončit poplach',
            danger: true,
            successText: 'Poplach ukončen',
            run: withProgress('Ukončuji poplach', function (owner) { return BK.api.post(P.end, '', { pid: owner }); }, st)
          }).then(function (res) {
            if (!res || !active() || !sameIncident(st)) return;
            save('safe', null);
            save('settings', null);
            remember('idle');
            BK.go('#/krizove', true);
          });
        } })
      ], { cls: 'em-end-card' }));
    }

    var last = null;
    var loader = statusLoad(function (kind, data) {
      last = [kind, data];
      draw(kind, data);
    });
    var token = BK.router.token();
    quietConfig(function (c) {
      if (token !== BK.router.token()) return;
      cfg = c;
      if (last && last[0] === 'active' && x && !x.touched) {
        x = null;
        draw(last[0], last[1]);
      }
    });
    return function () { loader.stop(); };
  }

  var BANNER_TTL = 60000;
  var bannerBusy = null;

  function bannerRoute() {
    var cur = BK.router.current();
    if (!cur || /^krizove(\/|$)/.test(cur.path)) return false;
    if (cur.def && (cur.def.shell === 'none' || cur.def.shell === 'home')) return false;
    return !!(BK.profile && allowed());
  }

  function showBanner() {
    var view = document.getElementById('view');
    if (!view) return;
    var old = view.querySelector(':scope > .em-banner');
    if (old) old.remove();
    if (!bannerRoute() || !live.active || live.session !== BK.session || live.pid !== pid()) return;
    var st = live.data || {};
    var drill = isDrill(st.IncidentType);
    var who = BK.mod('privacy') ? BK.maskedName(BK.profile) : BK.user.name();
    view.insertBefore(h('a', { class: 'em-banner ' + (drill ? 'training' : 'danger'), href: '#/krizove', role: 'alert' },
      h('span', { class: 'em-banner-mark' }, emblem(22, 1.8)),
      h('span', { class: 'em-banner-text' },
        h('span', { class: 'em-banner-for' }, t('Poplach aktivní pro'), who ? ' ' : '', who ? h('strong', null, who) : null),
        h('span', { class: 'em-banner-kind' }, incidentLabel(st.IncidentType))),
      h('span', { class: 'em-banner-go' }, t('Otevřít poplach'), BK.ui.icon('chevron-right', 18))), view.firstChild);
  }

  function bannerCheck(force) {
    if (!bannerRoute()) return showBanner();
    var fresh = live.session === BK.session && live.pid === pid() && Date.now() - live.ts < BANNER_TTL;
    if (fresh && !force) return showBanner();
    if (bannerBusy && bannerBusy()) return;
    var active = bannerBusy = onScreen();
    getStatus(pid()).then(function (st) {
      if (active()) remember(st ? 'active' : 'idle', st);
    }, function () {
      // A failed check must not clear a known active alarm.
    }).then(function () {
      if (bannerBusy === active) bannerBusy = null;
      if (active()) showBanner();
    });
  }

  BK.events.on('route', function () { bannerCheck(false); });
  BK.events.on('user', function () { bannerCheck(false); });
  BK.events.on('refresh', function () { bannerCheck(true); });
  BK.events.on('setting', function (e) { if (e.key === 'mod.privacy' && live.active) showBanner(); });

  function gated(fn) {
    return function (el, params, query) {
      return whenUser(el, function () { return fn(el, params, query); });
    };
  }

  BK.route('#/krizove', { title: 'Krizové řízení', nav: 'emergency', cls: 'emergency', render: gated(mainScreen) });
  BK.route('#/krizove/vyhlasit', { title: 'Vyhlásit poplach', nav: 'emergency', cls: 'emergency', render: gated(declareScreen) });
  BK.route('#/krizove/zprava', { title: 'Nová zpráva', nav: 'emergency', cls: 'emergency', render: gated(messageScreen) });
  BK.route('#/krizove/sprava', { title: 'Správa poplachu', nav: 'emergency', cls: 'emergency', render: gated(manageScreen) });
})();
