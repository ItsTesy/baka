(function () {
  'use strict';
  var BK = window.BK;
  var h = BK.util.h;
  var t = function (s, v) { return BK.t(s, v); };

  var DICT = {
    "Přihlášení": {"en": "Sign in", "uk": "Вхід", "vi": "Đăng nhập"},
    "Přihlášení vypršelo": {"en": "Sign-in expired", "uk": "Термін входу минув", "vi": "Phiên đăng nhập đã hết hạn"},
    "Přihlášení pro Váš účet {name} vypršelo. Vložte prosím heslo znovu.": {"en": "The login for your account {name} has expired. Please re-enter the password to continue.", "uk": "Термін входу до вашого облікового запису {name} минув. Будь ласка, введіть пароль ще раз.", "vi": "Phiên đăng nhập của tài khoản {name} đã hết hạn. Vui lòng nhập lại mật khẩu để tiếp tục."},
    "Přihlášeno": {"en": "Signed in", "uk": "Вхід виконано", "vi": "Đã đăng nhập"},
    "Bez uvedené obce": {"en": "No municipality given", "uk": "Без зазначеного населеного пункту", "vi": "Không có địa phương"},
    "Na této adrese nebyl nalezen server Bakalářů. Zkontrolujte adresu školy.": {"en": "No Bakaláři server was found at this address. Check the school address.", "uk": "За цією адресою не знайдено сервер Bakaláři. Перевірте адресу школи.", "vi": "Không tìm thấy máy chủ Bakaláři tại địa chỉ này. Hãy kiểm tra địa chỉ trường."},
    "Nepodporovaná verze": {"en": "Unsupported version", "uk": "Непідтримувана версія", "vi": "Phiên bản không được hỗ trợ"},
    "Název může obsahovat jen písmena, číslice, mezeru a znaky , . ' -": {"en": "The name may contain only letters, digits, spaces and the characters , . ' -", "uk": "Назва може містити лише літери, цифри, пробіл і символи , . ' -", "vi": "Tên chỉ được chứa chữ cái, chữ số, dấu cách và các ký tự , . ' -"},
    "Obrázek {n}": {"en": "Avatar {n}", "uk": "Аватар {n}", "vi": "Ảnh đại diện {n}"},
    "Vybrat z galerie": {"en": "Choose from gallery", "uk": "Вибрати з галереї", "vi": "Chọn từ thư viện"},
    "Bez obrázku": {"en": "No avatar", "uk": "Без аватара", "vi": "Không có ảnh đại diện"},
    "Obrázek profilu": {"en": "Profile avatar", "uk": "Аватар профілю", "vi": "Ảnh đại diện hồ sơ"},
    "Neoficiální aplikace": {"en": "Unofficial app", "uk": "Неофіційний застосунок", "vi": "Ứng dụng không chính thức"},
    "Změnit": {"en": "Change", "uk": "Змінити", "vi": "Thay đổi"},
    "Adresa, na které vaše škola Bakaláře provozuje": {"en": "The address where your school runs Bakaláři", "uk": "Адреса, на якій ваша школа використовує Bakaláři", "vi": "Địa chỉ nơi trường của bạn vận hành Bakaláři"},
    "Vyhledat školu": {"en": "Search for a school", "uk": "Знайти школу", "vi": "Tìm trường"},
    "Školy uložených účtů": {"en": "Schools of saved accounts", "uk": "Школи збережених облікових записів", "vi": "Trường của các tài khoản đã lưu"},
    "Obec": {"en": "Municipality", "uk": "Населений пункт", "vi": "Địa phương"},
    "Zadat adresu ručně": {"en": "Enter address manually", "uk": "Ввести адресу вручну", "vi": "Nhập địa chỉ thủ công"},
    "Seznam obcí se nepodařilo načíst.": {"en": "Couldn’t load towns.", "uk": "Не вдалося завантажити перелік міст.", "vi": "Không tải được danh sách thị trấn."},
    "Načítám seznam obcí...": {"en": "Loading municipalities...", "uk": "Завантаження населених пунктів...", "vi": "Đang tải danh sách địa phương..."},
    "+{n} dalších": {"en": "+{n} more", "uk": "+{n} ще", "vi": "+{n} nữa"},
    "Offline, seznam z {time}": {"en": "Offline, list from {time}", "uk": "Офлайн, список від {time}", "vi": "Ngoại tuyến, danh sách từ {time}"},
    "Adresu školy zadejte ručně.": {"en": "Enter the school address manually.", "uk": "Введіть адресу школи вручну.", "vi": "Hãy nhập địa chỉ trường thủ công."},
    "Zadejte obec, kde škola sídlí. Pokud ji nenajdete, vložte adresu přihlašovací stránky Bakalářů z webu školy. Před zadáním hesla zkontrolujte adresu.": {"en": "Search for the town where your school is located. If it’s missing, paste the Bakaláři sign-in link from your school’s website. Check the address before entering your password.", "uk": "Введіть населений пункт школи. Якщо її немає у списку, вставте посилання на вхід у Bakaláři із сайту школи. Перевірте адресу перед введенням пароля.", "vi": "Tìm thị trấn nơi trường của bạn đặt trụ sở. Nếu không thấy, hãy dán liên kết đăng nhập Bakaláři từ trang web của trường. Kiểm tra địa chỉ trước khi nhập mật khẩu."},
    "Účet {name} byl znovu přihlášen.": {"en": "The account {name} was signed in again.", "uk": "Обліковий запис {name} знову ввійшов у систему.", "vi": "Tài khoản {name} đã được đăng nhập lại."}
  };
  BK.I18N_DICT = BK.I18N_DICT || {};
  Object.keys(DICT).forEach(function (k) { BK.I18N_DICT[k] = Object.assign({}, DICT[k], BK.I18N_DICT[k]); });

  var DIR = 'https://sluzby.bakalari.cz/api/v1/municipality';
  var MAX_ROWS = 40;
  var NAMES_KEY = 'accounts.names';
  var LAST_KEY = 'login.lastSchool';
  var AVATARS_KEY = 'accounts.avatars';
  var NAME_CHARS = /^[a-zA-ZáčďéěíňóřšťúůýžÁČĎÉĚÍŇÓŘŠŤÚŮÝŽäöüÄÖÜàáảãạâầấẩẫậăằắẳẵặèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđÀÁẢÃẠÂẦẤẨẪẬĂẰẮẲẴẶÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴĐаАбБвВгГґҐдДеЕєЄжЖзЗиИіІїЇйЙкКлЛмМнНоОпПрРсСтТуУфФхХцЦчЧшШщЩьЬюЮяЯёЁъЪыЫэЭ0-9 ,.'-]*$/;
  var AVATARS = [
    ['star', 45], ['sun', 28], ['moon', 228], ['books', 205], ['backpack', 150], ['school', 192], ['palette', 300], ['bell', 12],
    ['hexagon', 262], ['home', 330], ['world', 172], ['code', 240], ['bug', 100], ['book', 350], ['notebook', 280], ['thumb-up', 125]
  ];

  var state = { school: null, manual: false, url: '', query: '', username: '', password: '', alias: '', avatar: null, photo: null };
  var towns = null;
  var townsTs = 0;
  var townsCached = false;
  var townsPromise = null;
  var schoolCache = {};

  function normalizeUrl(input) {
    var s = String(input || '').trim();
    if (!s || /[\s\\]/.test(s)) return null;
    var m = /^([a-z][a-z0-9+.-]*):\/\//i.exec(s);
    if (m) {
      var scheme = m[1].toLowerCase();
      if (scheme !== 'http' && scheme !== 'https') return null;
      s = s.slice(m[0].length);
    }
    s = s.split(/[?#]/)[0];
    var i = s.indexOf('/');
    var host = (i < 0 ? s : s.slice(0, i)).toLowerCase();
    var path = i < 0 ? '' : s.slice(i);
    if (!host || /^[.-]/.test(host) || !/^[a-z0-9.:\[\]-]+$/.test(host) || host.indexOf('.') < 0 && host.indexOf(':') < 0 && host !== 'localhost') return null;
    var kept = [];
    var segs = path.split('/').filter(Boolean);
    for (var k = 0; k < segs.length; k++) {
      var l = segs[k].toLowerCase();
      if (l === 'login' || l.indexOf('login.aspx') === 0 || l === 'next' || l.indexOf('next.') === 0) break;
      if (segs[k] === '.' || segs[k] === '..' || !/^[\x21-\x7e]+$/.test(segs[k])) return null;
      kept.push(segs[k]);
    }
    var n = kept.length;
    if (n >= 2 && kept[n - 1] === '3' && kept[n - 2].toLowerCase() === 'api') kept.length = n - 2;
    else if (n && kept[n - 1].toLowerCase() === 'api') kept.length = n - 1;
    return 'https://' + host + (kept.length ? '/' + kept.join('/') : '');
  }

  function hostOf(url) {
    return String(url || '').replace(/^https?:\/\//i, '').replace(/\/$/, '');
  }

  function parseBody(r) {
    if (!r || !r.ok) return null;
    if (typeof r.body !== 'string') return r.body || null;
    try { return JSON.parse(r.body); } catch (e) { return null; }
  }

  function dirError(r) {
    var err = new Error((r && r.error) || 'publicGet');
    err.status = (r && r.status) || 0;
    err.offline = !!(r && (r.offline || !r.status));
    return err;
  }

  function loadTowns(force) {
    if (towns && !force) return Promise.resolve(towns);
    if (townsPromise) return townsPromise;
    townsPromise = BK.native.publicGet(DIR).then(function (r) {
      var list = parseBody(r);
      if (!Array.isArray(list)) throw dirError(r);
      towns = list.filter(function (x) { return x && typeof x.name === 'string'; }).map(function (x) {
        return { name: x.name, count: Number(x.schoolCount) || 0, key: BK.util.fold(x.name) };
      });
      townsTs = r.ts || Date.now();
      townsCached = !!r.fromCache;
      return towns;
    }).then(function (v) { townsPromise = null; return v; }, function (e) { townsPromise = null; throw e; });
    return townsPromise;
  }

  function fetchSchools(name) {
    if (schoolCache[name]) return Promise.resolve(schoolCache[name]);
    function get(n) {
      return BK.native.publicGet(DIR + '/' + encodeURIComponent(n)).then(function (r) {
        var body = parseBody(r);
        if (body && Array.isArray(body.schools)) return body.schools;
        if (r && r.status === 404) return null;
        throw dirError(r);
      });
    }
    return get(name).then(function (list) {
      var dot = name.indexOf('.');
      if (list === null && dot > 0) return get(name.slice(0, dot));
      return list;
    }).then(function (list) {
      var out = (list || []).filter(function (s) { return s && s.name && s.schoolUrl; }).map(function (s) {
        var url = normalizeUrl(s.schoolUrl);
        return url ? { id: s.id, name: String(s.name).trim(), url: url, town: name, key: BK.util.fold(s.name + ' ' + url) } : null;
      }).filter(Boolean);
      out.sort(function (a, b) { return a.name.localeCompare(b.name, 'cs'); });
      schoolCache[name] = out;
      return out;
    });
  }

  function townLabel(n) {
    return n || t('Bez uvedené obce');
  }

  function filterTowns(q) {
    var f = BK.util.fold(q).trim();
    if (!f || !towns) return { rows: [], more: 0 };
    var pre = [];
    var word = [];
    var rest = [];
    var noTown = BK.util.fold(townLabel(''));
    towns.forEach(function (x) {
      var key = x.name ? x.key : noTown;
      var i = key.indexOf(f);
      if (i < 0) return;
      if (i === 0) pre.push(x);
      else if (/[\s(-]/.test(key.charAt(i - 1))) word.push(x);
      else rest.push(x);
    });
    var all = pre.concat(word, rest);
    return { rows: all.slice(0, MAX_ROWS), more: Math.max(0, all.length - MAX_ROWS) };
  }

  function isTlsError(e) {
    return !!e && e.code === 'network' && /certific|rustls|\btls\b|\bssl\b|handshake/i.test(e.detail || '');
  }

  function loginErrorText(code) {
    switch (code) {
      case 'invalid_grant': return t('Vložili jste špatné jméno nebo heslo.');
      case 'network': return t('Nepodařilo se kontaktovat školní server. Zkontrolujte svoje připojení k internetu.');
      case 'server': return t('Chyba serveru během ověřování.');
      case 'bad_url': return t('Na této adrese nebyl nalezen server Bakalářů. Zkontrolujte adresu školy.');
      case 'old_server': return t('Škola nemá nainstalovanou aktuální verzi systému. Prosím, obraťte se na školu.');
      default: return t('Váš požadavek nelze nyní zpracovat. Zkuste to prosím později.');
    }
  }

  function haptic(kind) {
    try { BK.native.haptic(kind).catch(function () {}); } catch (e) {}
  }

  function oldServerDialog() {
    var hasProfiles = !!(BK.profile && BK.profiles && BK.profiles.length);
    return BK.ui.dialog({
      title: 'Nepodporovaná verze',
      body: 'Škola nemá nainstalovanou aktuální verzi systému. Prosím, obraťte se na školu.',
      actions: [{ label: hasProfiles ? 'Zpět na profily' : 'Ok', value: hasProfiles }]
    }).then(function (back) {
      if (back) BK.go('#/ucty');
    });
  }

  function forgotPassword(url) {
    var u = normalizeUrl(url);
    if (!u) {
      BK.ui.dialog({ title: 'Zapomenuté heslo', body: 'Neplatná adresa školy', actions: [{ label: 'Ok', value: true }] });
      return;
    }
    BK.native.openWeb(u + '/next/serpwd.aspx', BK.t('Zapomenuté heslo')).catch(function (e) { BK.ui.toast(BK.ui.errorText(e)); });
  }

  function helpDialog() {
    BK.ui.dialog({
      title: 'Nemůžete najít svou školu?',
      body: t('Zadejte obec, kde škola sídlí. Pokud ji nenajdete, vložte adresu přihlašovací stránky Bakalářů z webu školy. Před zadáním hesla zkontrolujte adresu.'),
      actions: [{ label: 'Ok', value: true }]
    });
  }

  function languageSheet() {
    var s = BK.ui.sheet({
      title: 'Jazyk',
      content: h('div', { class: 'pick-list' }, BK.languages.map(function (l) {
        return BK.ui.row({
          title: l.label,
          active: BK.lang === l.id,
          trailing: BK.lang === l.id ? BK.ui.icon('check', 20, 'pick-check') : h('span'),
          onClick: function () { s.close(); BK.setLanguage(l.id); }
        });
      }))
    });
  }

  function mark(size) {
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '24 24 60 60');
    svg.setAttribute('width', size);
    svg.setAttribute('height', size);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'lg-mark-svg');
    [
      ['path', { d: 'M40 35h28a7 7 0 0 1 7 7v6H33v-6a7 7 0 0 1 7-7z', fill: '#fff' }],
      ['path', { d: 'M40 35h28a7 7 0 0 1 7 7v28a7 7 0 0 1-7 7H40a7 7 0 0 1-7-7V42a7 7 0 0 1 7-7z', fill: 'none', stroke: '#fff', 'stroke-width': '4.5', 'stroke-linejoin': 'round' }],
      ['path', { d: 'M44 29v9M64 29v9', fill: 'none', stroke: '#fff', 'stroke-width': '4.5', 'stroke-linecap': 'round' }],
      ['path', { d: 'M43.5 61.5l7 7L65 54', fill: 'none', stroke: '#fff', 'stroke-width': '5', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]
    ].forEach(function (p) {
      var el = document.createElementNS(NS, p[0]);
      Object.keys(p[1]).forEach(function (k) { el.setAttribute(k, p[1][k]); });
      svg.appendChild(el);
    });
    return h('span', { class: 'lg-mark', style: { width: size + 'px', height: size + 'px' } }, svg);
  }

  function getSetting(key) {
    try { return BK.setting(key, null); } catch (e) { return null; }
  }

  function aliases() {
    var v = getSetting(NAMES_KEY);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  }

  function profileLabel(p) {
    return aliases()[p.id] || p.name || p.username || '';
  }

  function cleanAlias(v) {
    var s = String(v || '');
    if (s.normalize) s = s.normalize('NFC');
    return s.trim();
  }

  function aliasError(v, exceptId) {
    var a = cleanAlias(v);
    if (!a) return '';
    if (a.length > 200) return t('Max. délka je 200 znaků');
    if (!NAME_CHARS.test(a)) return t('Název může obsahovat jen písmena, číslice, mezeru a znaky , . \' -');
    if (aliasTaken(a, exceptId)) return t('Tento název již používá jiný profil.');
    return '';
  }

  function aliasTaken(v, exceptId) {
    var l = v.toLowerCase();
    return (BK.profiles || []).some(function (p) { return p.id !== exceptId && profileLabel(p).toLowerCase() === l; });
  }

  function saveAlias(p, v) {
    var n = Object.assign({}, aliases());
    if (!v || v === p.name) delete n[p.id];
    else n[p.id] = v;
    BK.setSetting(NAMES_KEY, n);
  }

  function avatarIds() {
    var v = getSetting(AVATARS_KEY);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  }

  function avatarNode(id, size) {
    var a = AVATARS[id];
    if (!a) return null;
    var s = size || 40;
    return h('span', { class: 'lg-av', style: { width: s + 'px', height: s + 'px', '--av-h': String(a[1]) }, 'aria-hidden': 'true' },
      BK.ui.icon(a[0], Math.round(s * 0.55)));
  }

  function profileAvatar(pid, size) {
    var ph = BK.avatar ? BK.avatar.photo(pid, size) : null;
    if (ph) return ph;
    var id = avatarIds()[pid];
    return typeof id === 'number' ? avatarNode(id, size) : null;
  }

  function saveAvatar(pid, id) {
    var n = Object.assign({}, avatarIds());
    if (typeof id === 'number' && AVATARS[id]) n[pid] = id;
    else delete n[pid];
    BK.setSetting(AVATARS_KEY, n);
  }

  function photoNode(url, size) {
    var s = size || 40;
    return h('span', { class: 'avatar avatar-photo', style: { width: s + 'px', height: s + 'px', overflow: 'hidden' }, 'aria-hidden': 'true' },
      h('img', { src: url, alt: '', style: { width: '100%', height: '100%', objectFit: 'cover', display: 'block', borderRadius: '50%' } }));
  }

  function avatarSheet(current, onPick, onPhoto, hasPhoto) {
    var s = BK.ui.sheet({
      title: 'Vyberte obrázek',
      cls: 'lg-av-sheet',
      content: [
        onPhoto ? BK.ui.button({ label: 'Vybrat z galerie', kind: hasPhoto ? 'secondary' : 'tertiary', size: 'm', block: true, icon: hasPhoto ? 'check' : 'camera',
          onClick: function () { s.close(); onPhoto(); } }) : null,
        h('div', { class: 'lg-av-grid', role: 'listbox' }, AVATARS.map(function (a, i) {
          return h('button', {
            type: 'button', class: 'lg-av-opt' + (!hasPhoto && current === i ? ' on' : ''), role: 'option',
            'aria-selected': !hasPhoto && current === i ? 'true' : 'false', 'aria-label': t('Obrázek {n}', { n: i + 1 }),
            onclick: function () { s.close(); onPick(i); }
          }, avatarNode(i, 52));
        })),
        BK.ui.button({ label: 'Bez obrázku', kind: current === null && !hasPhoto ? 'secondary' : 'tertiary', size: 'm', block: true, icon: current === null && !hasPhoto ? 'check' : undefined,
          onClick: function () { s.close(); onPick(null); } })
      ]
    });
  }

  function sameAccountId(url, username) {
    var u = String(username || '').toLowerCase();
    var hit = (BK.profiles || []).filter(function (p) { return !p.oneTime && p.url === url && String(p.username || '').toLowerCase() === u; })[0];
    return hit ? hit.id : null;
  }

  function runLogin(url, username, password, schoolName, once) {
    return BK.native.login(url, username, password, schoolName || '', once ? 'true' : 'false').then(function (r) {
      if (r && r.ok && r.profile) return r;
      var err = new Error((r && r.message) || '');
      err.code = (r && r.error) || 'unknown';
      err.detail = (r && r.message) || '';
      throw err;
    });
  }

  function errorBox() {
    var msg = h('span', { class: 'lg-err-msg' });
    var detail = h('span', { class: 'lg-err-detail' });
    var el = h('div', { class: 'lg-err', role: 'alert', hidden: true }, BK.ui.icon('alert-circle', 20), h('span', { class: 'lg-err-text' }, msg, detail));
    return {
      el: el,
      show: function (text, more) {
        msg.textContent = text;
        detail.textContent = more || '';
        detail.hidden = !more;
        el.hidden = false;
      },
      hide: function () { el.hidden = true; }
    };
  }

  function showLoginError(e, errs) {
    var code = e && e.code;
    if (!code) errs.show(BK.ui.errorText(e));
    else if (isTlsError(e)) errs.show(t('Chybná konfigurace certifikátu serveru, kontaktujte správce školy.'), e.detail);
    else errs.show(loginErrorText(code), code === 'server' || code === 'network' ? e.detail : '');
  }

  function setBusy(btn, busy, label) {
    btn.disabled = busy;
    btn.classList.toggle('busy', busy);
    var span = btn.querySelector('span:not(.spin)');
    if (span) span.textContent = t(busy ? 'Přihlašuji...' : label);
  }

  function renderLogin(el, params, query) {
    var once = query.once === '1';
    var canClose = !!(BK.profile && BK.profiles && BK.profiles.length);
    var alive = true;
    var busy = false;

    if (!state.school && !state.manual && !state.url) {
      var last = getSetting(LAST_KEY);
      if (last && last.url && normalizeUrl(last.url)) state.school = { name: last.name || hostOf(last.url), url: normalizeUrl(last.url), town: last.town || '' };
    }

    var top = h('div', { class: 'lg-top' },
      canClose ? BK.ui.iconButton('x', 'Zavřít', function () { if (!busy) BK.back(); }) : null,
      h('div', { class: 'grow' }),
      h('button', { type: 'button', class: 'lg-lang', 'aria-label': t('Jazyk'), onclick: languageSheet },
        BK.ui.icon('language', 20), h('span', null, (BK.lang || 'cs').toUpperCase())));

    var heading = once ? 'Jednorázové přihlášení' : canClose ? 'Nový účet' : 'Přihlášení';
    var hero = h('div', { class: 'lg-hero' }, mark(40), h('div', { class: 'lg-brand' }, 'Baka'));
    top.querySelector('.grow').appendChild(hero);

    var schoolBody = h('div', { class: 'lg-school' });
    var schoolMsg = h('div', { class: 'lg-field-err', role: 'alert', hidden: true });

    function schoolError(m) {
      schoolMsg.textContent = m || '';
      schoolMsg.hidden = !m;
      schoolBody.classList.toggle('err', !!m);
    }

    var userField = BK.ui.field({
      label: 'Uživatelské jméno', value: state.username, autocomplete: once ? 'off' : 'username', spellcheck: false,
      onInput: function (v) { state.username = v; errs.hide(); if (state.avatar === null) drawAvatar(); },
      onEnter: function () { passField.focus(); }
    });
    userField.input.setAttribute('autocapitalize', 'none');
    userField.input.setAttribute('autocorrect', 'off');
    userField.input.setAttribute('enterkeyhint', 'next');
    var passField = BK.ui.field({
      label: 'Heslo', type: 'password', value: state.password, autocomplete: once ? 'off' : 'current-password',
      onInput: function (v) { state.password = v; errs.hide(); },
      onEnter: function () { submit(); }
    });
    passField.input.setAttribute('enterkeyhint', 'go');
    var aliasField = once ? null : BK.ui.field({
      label: 'Vaše pojmenování účtu', value: state.alias, maxlength: 200, counter: false,
      onInput: function (v) {
        state.alias = v;
        if (state.avatar === null) drawAvatar();
        var a = cleanAlias(v);
        if (a && !NAME_CHARS.test(a)) aliasField.setError(aliasError(a, null));
      },
      onEnter: function () { submit(); }
    });
    var avatarSlot = h('span', { class: 'lg-av-slot' });
    var avatarRow = once ? null : h('button', { type: 'button', class: 'lg-av-row', onclick: function () {
      if (busy) return;
      avatarSheet(state.avatar, function (id) { state.avatar = id; state.photo = null; drawAvatar(); }, function () {
        BK.native.pickImage().then(function (r) {
          if (r && r.ok && r.dataUrl) { state.photo = r.dataUrl; drawAvatar(); }
          else if (r && !r.cancelled) BK.ui.toast(t('Obrázek se nepodařilo načíst'));
        }, function () { BK.ui.toast(t('Obrázek se nepodařilo načíst')); });
      }, !!state.photo);
    } }, avatarSlot, h('span', { class: 'lg-av-text' },
      h('span', { class: 'lg-av-title' }, t('Obrázek profilu')),
      h('span', { class: 'lg-av-sub' }, t('Vyberte obrázek'))), BK.ui.icon('chevron-right', 20));
    function drawAvatar() {
      if (!avatarRow) return;
      avatarSlot.textContent = '';
      var nm = cleanAlias(state.alias) || userField.value().trim();
      avatarSlot.append((state.photo ? photoNode(state.photo, 40) : null) || avatarNode(state.avatar, 40) || (nm ? BK.ui.avatar(nm, 40) : h('span', { class: 'lg-av lg-av-none', style: { width: '40px', height: '40px' } }, BK.ui.icon('user', 22))));
    }
    var errs = errorBox();
    var forgot = BK.ui.button({ label: 'Zapomenuté heslo', kind: 'tertiary', size: 's', onClick: function () { forgotPassword(currentUrl()); } });
    var go = BK.ui.button({ label: 'Přihlásit se', kind: 'primary', size: 'l', block: true, onClick: function () { submit(); } });
    var modeSwitch = BK.ui.button({
      label: once ? 'Přidat nový profil' : 'Jednorázové přihlášení',
      kind: 'secondary', size: 'm', block: true, icon: once ? 'plus' : 'clock',
      onClick: function () { if (!busy) BK.go(once ? '#/login?add=1' : '#/login?once=1', true); }
    });

    var profileOptions = once ? null : h('details', { class: 'lg-options' },
      h('summary', null, BK.ui.icon('user', 19), t('Název a obrázek profilu'), BK.ui.icon('chevron-down', 18)),
      avatarRow, aliasField.el);
    if (profileOptions) profileOptions.open = !!(state.alias || state.avatar !== null || state.photo);
    var form = BK.ui.card([
      h('div', { class: 'lg-intro' }, h('h1', { class: 'lg-heading' }, t(heading)),
        h('p', { class: 'lg-note' }, t('Login a heslo použijte stejné jako pro dosavadní internetovou verzi Bakalářů.'))),
      schoolBody, schoolMsg,
      h('div', { class: 'lg-fields' }, userField.el, passField.el),
      h('div', { class: 'lg-forgot' }, forgot),
      profileOptions,
      errs.el,
      go,
      modeSwitch
    ], { cls: 'lg-card' });

    var foot = h('div', { class: 'lg-foot' },
      h('p', null, t('Neoficiální aplikace')),
      BK.ui.button({ label: 'O aplikaci', kind: 'tertiary', size: 's', onClick: function () { BK.go('#/o-aplikaci'); } }));

    el.classList.add('lg');
    el.append(top, form, foot);

    var urlField = null;
    var searchField = null;
    var results = null;

    function currentUrl() {
      if (state.school) return state.school.url;
      return state.url;
    }

    function knownSchools() {
      var seen = {};
      var out = [];
      (BK.profiles || []).forEach(function (p) {
        if (!p.url || seen[p.url]) return;
        seen[p.url] = true;
        out.push({ name: p.schoolName || hostOf(p.url), url: p.url, town: '' });
      });
      return out;
    }

    function pick(s) {
      state.school = s;
      state.manual = false;
      schoolError('');
      drawSchool();
      if (!state.username) userField.focus();
      else passField.focus();
    }

    function drawSchool() {
      schoolBody.textContent = '';
      urlField = searchField = results = null;
      if (state.school) {
        var s = state.school;
        schoolBody.append(h('div', { class: 'lg-picked' },
          h('span', { class: 'lg-picked-ic' }, BK.ui.icon('school', 22)),
          h('span', { class: 'lg-picked-text' },
            h('span', { class: 'lg-picked-name' }, s.name),
            (function (sub) { return sub ? h('span', { class: 'lg-picked-url' }, sub) : null; })([s.town, s.name === hostOf(s.url) ? '' : hostOf(s.url)].filter(Boolean).join(' · '))),
          BK.ui.button({ label: 'Změnit', kind: 'tertiary', size: 's', onClick: function () {
            if (busy) return;
            state.school = null;
            drawSchool();
            if (searchField) searchField.focus();
          } })));
        return;
      }
      if (state.manual) {
        urlField = BK.ui.field({
          label: 'Odkaz na Bakaláře', type: 'url', value: state.url, inputmode: 'url', spellcheck: false,
          placeholder: 'https://bakalari.skola.cz',
          helper: 'Adresa, na které vaše škola Bakaláře provozuje',
          onInput: function (v) { state.url = v; schoolError(''); },
          onEnter: function () { userField.focus(); }
        });
        urlField.input.setAttribute('autocapitalize', 'none');
        urlField.input.setAttribute('autocorrect', 'off');
        urlField.input.setAttribute('enterkeyhint', 'next');
        schoolBody.append(urlField.el, h('div', { class: 'lg-links' },
          BK.ui.button({ label: 'Vyhledat školu', kind: 'tertiary', size: 's', icon: 'search', onClick: function () {
            state.manual = false;
            schoolError('');
            drawSchool();
            if (searchField) searchField.focus();
          } })));
        return;
      }
      var known = knownSchools();
      if (known.length) {
        schoolBody.append(h('div', { class: 'lg-known-h' }, t('Školy uložených účtů')),
          h('div', { class: 'lg-known' }, known.map(function (s) {
            return BK.ui.chip({ label: s.name, icon: 'school', onClick: function () { pick(s); } });
          })));
      }
      searchField = BK.ui.field({
        label: 'Obec', value: state.query, placeholder: 'Začněte psát...', spellcheck: false,
        onInput: function (v) { state.query = v; schoolError(''); drawResults(); },
        onEnter: function () {
          var r = filterTowns(state.query).rows;
          if (r.length === 1) openTown(r[0]);
        }
      });
      searchField.el.classList.add('lg-search');
      searchField.input.setAttribute('enterkeyhint', 'search');
      results = h('div', { class: 'lg-results' });
      schoolBody.append(searchField.el, results, h('div', { class: 'lg-links' },
        BK.ui.button({ label: 'Zadat adresu ručně', kind: 'tertiary', size: 's', icon: 'pencil', onClick: function () {
          state.manual = true;
          schoolError('');
          drawSchool();
          if (urlField) urlField.focus();
        } }),
        BK.ui.button({ label: 'Nemůžete najít svou školu?', kind: 'tertiary', size: 's', onClick: helpDialog })));
      drawResults();
      loadTowns().then(function () { if (alive) drawResults(); }, function (e) { if (alive) drawResults(e); });
    }

    function drawResults(err) {
      if (!results) return;
      results.textContent = '';
      if (!towns) {
        if (err) {
          results.append(h('div', { class: 'lg-dir-state' },
            BK.ui.icon(err.offline ? 'cloud-off' : 'alert-triangle', 22),
            h('span', null, t('Seznam obcí se nepodařilo načíst.')),
            BK.ui.button({ label: 'Zkusit znovu', kind: 'secondary', size: 's', onClick: function () {
              drawResults();
              loadTowns(true).then(function () { if (alive) drawResults(); }, function (e2) { if (alive) drawResults(e2); });
            } })));
        } else if (state.query.trim()) {
          results.append(h('div', { class: 'lg-dir-state' }, h('span', { class: 'lg-spin' }), h('span', null, t('Načítám seznam obcí...'))));
        }
        return;
      }
      var q = state.query.trim();
      if (!q) return;
      var f = filterTowns(q);
      if (!f.rows.length) {
        results.append(h('div', { class: 'lg-dir-state' }, h('span', null, t('Seznam obcí je prázdný'))));
        return;
      }
      results.append(BK.ui.list(f.rows.map(function (x) {
        return BK.ui.row({
          title: townLabel(x.name),
          value: String(x.count),
          onClick: function () { openTown(x); }
        });
      }), { cls: 'lg-list' }));
      if (f.more) results.append(h('p', { class: 'lg-hint' }, t('+{n} dalších', { n: f.more })));
      if (townsCached) results.append(h('p', { class: 'lg-hint' }, t('Offline, seznam z {time}', { time: BK.util.fmtDateTime(new Date(townsTs)) })));
    }

    function noTownDialog(town) {
      BK.ui.dialog({
        title: townLabel(''),
        body: t('Adresu školy zadejte ručně.'),
        actions: [{ label: 'Zrušit', value: false }, { label: 'Zadat adresu ručně', value: true }]
      }).then(function (manual) {
        if (!manual || !alive) return;
        state.manual = true;
        schoolError('');
        drawSchool();
        if (urlField) urlField.focus();
      });
    }

    function openTown(town) {
      if (!town.name) {
        noTownDialog(town);
        return;
      }
      var filter = '';
      var list = null;
      var body = h('div', { class: 'lg-sheet-list' });
      var fField = BK.ui.field({
        label: 'Najít', spellcheck: false,
        onInput: function (v) { filter = v; draw(); }
      });
      var s = BK.ui.sheet({
        title: 'Vyberte školu',
        cls: 'lg-sheet',
        content: [h('p', { class: 'lg-sheet-town' }, BK.ui.icon('map-2', 16), h('span', null, townLabel(town.name))), fField.el, body]
      });
      function draw(err) {
        body.textContent = '';
        if (err) {
          body.append(BK.ui.errorState(err, function () { draw(); load(); }));
          return;
        }
        if (!list) {
          body.append(BK.ui.skeleton('lines'));
          return;
        }
        var f = BK.util.fold(filter).trim();
        var rows = f ? list.filter(function (x) { return x.key.indexOf(f) >= 0; }) : list;
        if (!rows.length) {
          body.append(BK.ui.empty('school', t('Seznam škol je prázdný')));
          return;
        }
        body.append(h('div', { class: 'lg-schools' }, rows.map(function (x) {
          return BK.ui.row({
            icon: 'school',
            title: x.name,
            meta: hostOf(x.url),
            chevron: false,
            cls: 'lg-school-row',
            onClick: function () { s.close(); pick(x); }
          });
        })));
      }
      function load() {
        fetchSchools(town.name).then(function (l) {
          list = l;
          draw();
          if (l.length > 8) fField.focus();
        }, function (e) { draw(e); });
      }
      draw();
      load();
    }

    function validate() {
      var ok = true;
      var url = null;
      if (state.school) {
        url = state.school.url;
      } else if (state.manual) {
        if (!state.url.trim()) {
          urlField.setError(t('Vyplňte adresu školy'));
          ok = false;
        } else {
          url = normalizeUrl(state.url);
          if (!url) {
            urlField.setError(t('Adresa školy nemá správný formát. Zkontrolujte zadanou hodnotu anebo využijte vyhledávání.'));
            ok = false;
          }
        }
      } else {
        schoolError(t('Vyplňte adresu školy'));
        ok = false;
      }
      if (!userField.value().trim()) {
        userField.setError(t('Vyplňte uživatelské jméno'));
        ok = false;
      }
      if (!passField.value()) {
        passField.setError(t('Vyplňte heslo'));
        ok = false;
      }
      if (aliasField) {
        var ae = aliasError(aliasField.value(), sameAccountId(url, userField.value().trim()));
        if (ae) {
          profileOptions.open = true;
          aliasField.setError(ae);
          ok = false;
        }
      }
      return ok ? url : null;
    }

    function submit() {
      if (busy) return;
      errs.hide();
      var url = validate();
      if (!url) {
        haptic('reject');
        var invalid = form.querySelector('[aria-invalid="true"], .lg-field-err:not([hidden])');
        if (invalid) invalid.scrollIntoView({ block: 'center' });
        return;
      }
      var before = (BK.profiles || []).map(function (p) { return p.id; });
      var schoolName = state.school ? state.school.name : '';
      busy = true;
      setBusy(go, true, 'Přihlásit se');
      if (BK.ios) document.activeElement?.blur();
      runLogin(url, userField.value().trim(), passField.value(), schoolName, once).then(function (r) {
        haptic('confirm');
        var p = r.profile;
        var existed = before.indexOf(p.id) >= 0;
        var leavingGuest = BK.profile && BK.profile.oneTime;
        var school = state.school;
        var alias = aliasField ? cleanAlias(aliasField.value()) : '';
        var avatar = state.avatar;
        var photo = state.photo;
        function saveDetails() {
          if (school) BK.setSetting(LAST_KEY, { name: school.name, url: school.url, town: school.town || '' });
          else BK.setSetting(LAST_KEY, { name: p.schoolName || hostOf(p.url || url), url: p.url || url, town: '' });
          if (alias && !aliasError(alias, p.id)) saveAlias(p, alias);
          if (avatar !== null || !existed) saveAvatar(p.id, avatar);
          if (photo && BK.avatar) BK.avatar.set(p.id, photo);
        }
        if (!once && !leavingGuest) saveDetails();
        state.photo = null;
        state.alias = '';
        state.avatar = null;
        state.password = '';
        state.username = '';
        state.query = '';
        passField.value('');
        return BK.afterLogin(p).then(function () {
          if (once || !BK.profile || BK.profile.id !== p.id) return;
          if (leavingGuest) saveDetails();
          if (existed) BK.ui.toast(t('Účet {name} byl znovu přihlášen.', { name: BK.mod('privacy') ? BK.maskedName(p) : profileLabel(p) }));
        });
      }).catch(function (e) {
        busy = false;
        if (!alive) return;
        setBusy(go, false, 'Přihlásit se');
        haptic('reject');
        var code = e && e.code;
        if (!code) {
          showLoginError(e, errs);
          return;
        }
        if (code === 'invalid_grant') {
          passField.setError(loginErrorText(code));
          passField.value('');
          state.password = '';
          passField.focus();
        } else if (code === 'bad_url') {
          if (urlField) urlField.setError(loginErrorText(code));
          else schoolError(loginErrorText(code));
        } else if (code === 'old_server') {
          errs.show(loginErrorText(code));
          oldServerDialog();
        } else {
          showLoginError(e, errs);
        }
      });
    }

    drawSchool();
    drawAvatar();
    if (state.school && !state.username) setTimeout(function () { if (alive) userField.focus(); }, 0);

    return function () {
      alive = false;
      if (once || !BK.profile || BK.router.current().path !== '#/login') state.password = '';
      if (once) {
        state.username = '';
        state.query = '';
        state.school = null;
        state.manual = false;
        state.url = '';
      }
    };
  }

  BK.route('#/login', {
    title: function (p, q) { return q && q.once === '1' ? 'Jednorázové přihlášení' : 'Přihlášení'; },
    shell: 'none',
    cls: 'login',
    render: renderLogin
  });

  var reloginOpen = null;
  var reloginPid = null;

  BK.reloginHandler = function (profile) {
    if (!profile || !profile.url || !profile.username || !BK.profile || BK.profile.id !== profile.id) return Promise.resolve(false);
    if (reloginOpen) return reloginPid === profile.id ? reloginOpen : Promise.resolve(false);
    reloginPid = profile.id;
    reloginOpen = new Promise(function (resolve) {
      var done = false;
      var closed = false;
      var inflight = false;
      var name = profileLabel(profile);
      var once = !!profile.oneTime;
      var label = once ? 'Přihlásit se' : 'Uložit a přihlásit se';
      var pass = BK.ui.field({ label: 'Heslo', type: 'password', autocomplete: once ? 'off' : 'current-password', onEnter: function () { submit(); } });
      var user = BK.ui.field({ label: 'Uživatelské jméno', value: profile.username, readonly: true });
      var errs = errorBox();
      var go = BK.ui.button({ label: label, kind: 'primary', size: 'l', block: true, onClick: function () { submit(); } });
      var cancel = BK.ui.button({ label: 'Zrušit', kind: 'tertiary', onClick: function () { if (!inflight) s.close(); } });
      var forgot = BK.ui.button({ label: 'Zapomenuté heslo', kind: 'tertiary', size: 's', onClick: function () { forgotPassword(profile.url); } });
      function finish(v) {
        pass.value('');
        reloginOpen = null;
        reloginPid = null;
        resolve(v);
      }
      var s = BK.ui.sheet({
        title: 'Přihlášení vypršelo',
        cls: 'lg-relogin',
        content: [
          h('p', { class: 'sheet-text' }, t('Přihlášení pro Váš účet {name} vypršelo. Vložte prosím heslo znovu.', { name: name })),
          h('div', { class: 'lg-picked lg-picked-ro' },
            h('span', { class: 'lg-picked-ic' }, BK.ui.icon('school', 22)),
            h('span', { class: 'lg-picked-text' },
              h('span', { class: 'lg-picked-name' }, profile.schoolName || hostOf(profile.url)),
              profile.schoolName && profile.schoolName !== hostOf(profile.url) ? h('span', { class: 'lg-picked-url' }, hostOf(profile.url)) : null)),
          h('div', { class: 'lg-fields' }, user.el, pass.el),
          h('div', { class: 'lg-forgot' }, forgot),
          h('p', { class: 'lg-note' }, t('Pokud heslo neznáte, použijte funkci Zapomenuté heslo nebo kontaktujte Vaši školu.')),
          errs.el
        ],
        actions: [go, cancel],
        onClose: function () {
          closed = true;
          if (!inflight) finish(done);
        }
      });
      var wrap = s.el.parentNode;
      if (wrap) wrap.addEventListener('click', function (e) {
        if (s.locked && e.target !== s.el && !s.el.contains(e.target)) e.stopPropagation();
      }, true);
      setTimeout(function () { if (!closed) pass.focus(); }, 60);

      function submit() {
        if (inflight || closed) return;
        if (!BK.profile || BK.profile.id !== profile.id) { s.close(); return; }
        errs.hide();
        if (!pass.value()) {
          pass.setError(t('Vyplňte heslo'));
          haptic('reject');
          return;
        }
        inflight = true;
        setBusy(go, true, label);
        cancel.disabled = true;
        s.locked = true;
        runLogin(profile.url, profile.username, pass.value(), profile.schoolName || '', once).then(function (r) {
          inflight = false;
          s.locked = false;
          done = !!BK.profile && BK.profile.id === profile.id && r.profile.id === profile.id;
          if (done) {
            Object.assign(BK.profile, r.profile);
            BK.native.profiles().then(function (list) {
              if (BK.profile && BK.profile.id === profile.id && Array.isArray(list)) BK.profiles = list;
            }, function () {});
            haptic('confirm');
            BK.ui.toast(t('Přihlášeno'));
          } else if (BK.profile && BK.profile.id === profile.id) {
            BK.afterLogin(r.profile);
          }
          if (closed) finish(done);
          else s.close();
        }, function (e) {
          inflight = false;
          s.locked = false;
          if (closed) {
            finish(false);
            return;
          }
          setBusy(go, false, label);
          cancel.disabled = false;
          haptic('reject');
          var code = e && e.code;
          if (code === 'invalid_grant') {
            pass.setError(loginErrorText(code));
            pass.value('');
            pass.focus();
          } else if (code === 'old_server') {
            errs.show(loginErrorText(code));
          } else {
            showLoginError(e, errs);
          }
        });
      }
    });
    return reloginOpen;
  };

  BK.login = {
    normalizeUrl: normalizeUrl,
    relogin: function (p) { return BK.reloginHandler(p || BK.profile); },
    aliasError: aliasError,
    avatar: profileAvatar,
    avatarNode: avatarNode,
    pickAvatar: function (pid, done) {
      var cur = avatarIds()[pid];
      var hasPhoto = !!(BK.avatar && BK.avatar.get(pid));
      avatarSheet(typeof cur === 'number' ? cur : null, function (id) {
        saveAvatar(pid, id);
        if (BK.avatar && BK.avatar.get(pid)) BK.avatar.remove(pid);
        if (done) done(id);
      }, BK.avatar ? function () { BK.avatar.pick(pid).then(function (ok) { if (ok && done) done(null); }); } : null, hasPhoto);
    }
  };
})();
