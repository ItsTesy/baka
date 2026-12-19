(function () {
  'use strict';
  var BK = window.BK = window.BK || {};

  var TAGS = {};
  ('p br b strong i em u s strike ul ol li a span div table thead tbody tr td th h1 h2 h3 h4 h5 h6 ' +
    'blockquote pre code img hr font').split(' ').forEach(function (t) { TAGS[t] = true; });
  var DROP = {};
  ('script style template iframe frame frameset object embed applet noscript svg math canvas audio video ' +
    'source track form input button select textarea option head title meta link base').split(' ').forEach(function (t) { DROP[t] = true; });
  var VOID = { br: true, hr: true, img: true };

  var STYLE_KEEP = {
    'text-align': true, 'font-weight': true, 'font-style': true, 'text-decoration': true,
    'text-decoration-line': true, 'font-size': true, color: true, 'background-color': true,
    'list-style-type': true, 'vertical-align': true
  };
  var QL_SIZE = { 'ql-size-small': '.85em', 'ql-size-large': '1.25em', 'ql-size-huge': '1.5em' };

  function safeHref(v) {
    v = String(v || '').trim();
    return /^(https?:|mailto:|tel:)/i.test(v) ? v : null;
  }

  function safeSrc(v) {
    v = String(v || '').trim();
    if (/^https:\/\//i.test(v)) return v;
    if (/^data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(v)) return v;
    return null;
  }

  var probe = null;
  function parseColor(v) {
    v = String(v || '').trim().toLowerCase();
    if (!v || v === 'inherit' || v === 'initial' || v === 'currentcolor' || v === 'transparent') return null;
    var m = /^#([0-9a-f]{3,8})$/.exec(v);
    if (m) {
      var x = m[1];
      if (x.length === 3 || x.length === 4) x = x.split('').map(function (c) { return c + c; }).join('');
      return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16), x.length === 8 ? parseInt(x.slice(6, 8), 16) / 255 : 1];
    }
    m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/.exec(v);
    if (m) {
      var a = m[4] === undefined ? 1 : (m[4].slice(-1) === '%' ? parseFloat(m[4]) / 100 : parseFloat(m[4]));
      return [+m[1], +m[2], +m[3], a];
    }
    if (/^[a-z]+$/.test(v)) {
      if (!probe) probe = document.createElement('canvas').getContext('2d');
      if (!probe) return null;
      probe.fillStyle = '#010203';
      probe.fillStyle = v;
      if (probe.fillStyle === '#010203') return null;
      return parseColor(probe.fillStyle);
    }
    return null;
  }

  function lum(c) {
    var f = function (x) {
      x /= 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  }

  function contrast(a, b) {
    var x = lum(a);
    var y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }

  function themeInfo() {
    var cs = getComputedStyle(document.documentElement);
    var dark = /dark/.test(cs.colorScheme || '') || BK.themes.isDark();
    var surface = parseColor(cs.getPropertyValue('--surface')) || (dark ? [22, 27, 29, 1] : [255, 255, 255, 1]);
    return { dark: dark, surface: surface };
  }

  function keepColor(v, info, isBg) {
    if (info.dark) return false;
    var c = parseColor(v);
    if (!c || c[3] < 0.5) return false;
    if (Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) < 24) return false;
    if (isBg) return contrast(c, [32, 41, 44, 1]) >= 4.5;
    return contrast(c, info.surface) >= 3;
  }

  function fontSize(v) {
    var m = /^([\d.]+)(px|pt|em|rem|%)$/.exec(String(v).trim());
    if (!m) return null;
    var n = parseFloat(m[1]);
    var em = m[2] === 'px' ? n / 15 : m[2] === 'pt' ? n * 4 / 3 / 15 : m[2] === '%' ? n / 100 : n;
    if (em >= 0.8 && em <= 1.2) return null;
    em = Math.min(1.5, Math.max(0.85, em));
    return Math.round(em * 100) / 100 + 'em';
  }

  function cleanStyle(style, info) {
    var out = [];
    String(style || '').split(';').forEach(function (decl) {
      var i = decl.indexOf(':');
      if (i < 0) return;
      var prop = decl.slice(0, i).trim().toLowerCase();
      var val = decl.slice(i + 1).replace(/!important/gi, '').trim();
      if (!STYLE_KEEP[prop] || !val) return;
      if (/url\s*\(|expression|javascript:|[<>{}\\]|@import/i.test(val)) return;
      if (prop === 'font-size') {
        val = fontSize(val);
        if (!val) return;
      } else if (prop === 'color' || prop === 'background-color') {
        if (!keepColor(val, info, prop === 'background-color')) return;
      }
      out.push(prop + ': ' + val);
    });
    return out.join('; ');
  }

  function build(src, dst, doc, info) {
    for (var n = src.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) {
        dst.appendChild(doc.createTextNode(n.nodeValue));
        continue;
      }
      if (n.nodeType !== 1) continue;
      var tag = n.nodeName.toLowerCase();
      if (DROP[tag]) continue;
      if (!TAGS[tag]) {
        build(n, dst, doc, info);
        continue;
      }
      var el = doc.createElement(tag);
      var style = cleanStyle(n.getAttribute('style'), info);
      var cls = n.getAttribute('class') || '';
      cls.split(/\s+/).forEach(function (c) {
        if (QL_SIZE[c]) style += (style ? '; ' : '') + 'font-size: ' + QL_SIZE[c];
        var al = /^ql-align-(center|right|justify)$/.exec(c);
        if (al) style += (style ? '; ' : '') + 'text-align: ' + al[1];
      });
      if (style) el.setAttribute('style', style);
      if (tag === 'a') {
        var href = safeHref(n.getAttribute('href'));
        if (href) {
          el.setAttribute('href', href);
          el.setAttribute('rel', 'noopener noreferrer');
        }
      }
      if (tag === 'img') {
        var srcv = safeSrc(n.getAttribute('src'));
        if (!srcv) continue;
        el.setAttribute('src', srcv);
        el.setAttribute('loading', 'lazy');
        el.setAttribute('referrerpolicy', 'no-referrer');
      }
      ['alt', 'title'].forEach(function (a) {
        if (n.hasAttribute(a)) el.setAttribute(a, n.getAttribute(a).slice(0, 500));
      });
      if (tag === 'td' || tag === 'th') {
        ['colspan', 'rowspan'].forEach(function (a) {
          var v = parseInt(n.getAttribute(a), 10);
          if (v > 1 && v < 100) el.setAttribute(a, String(v));
        });
      }
      if (tag === 'font' && n.hasAttribute('color') && keepColor(n.getAttribute('color'), info, false)) {
        el.setAttribute('color', n.getAttribute('color').replace(/[^#a-z0-9]/gi, ''));
      }
      if (!VOID[tag]) build(n, el, doc, info);
      dst.appendChild(el);
    }
  }

  function parse(html) {
    return new DOMParser().parseFromString('<!doctype html><body>' + String(html || ''), 'text/html');
  }

  BK.sanitize = function (html) {
    if (html === undefined || html === null || html === '') return '';
    var src = parse(html);
    var doc = document.implementation.createHTMLDocument('');
    var root = doc.createElement('div');
    build(src.body, root, doc, themeInfo());
    while (root.lastChild && root.lastChild.nodeName === 'BR') root.removeChild(root.lastChild);
    return root.innerHTML;
  };

  BK.sanitize.toText = function (html) {
    if (!html) return '';
    var src = parse(String(html).replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|tr|h\d)>/gi, '$&\n'));
    return (src.body.textContent || '').replace(/ /g, ' ').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
  };

  var URL_RE = /\b(https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]])/g;

  BK.sanitize.text = function (text) {
    var s = String(text === undefined || text === null ? '' : text);
    if (/<\/?[a-z][^>]*>/i.test(s)) return BK.sanitize(s);
    return BK.util.esc(s).replace(URL_RE, function (u) {
      return '<a href="' + u + '" rel="noopener noreferrer">' + u + '</a>';
    }).replace(/\r?\n/g, '<br>');
  };

  BK.sanitize.contrast = contrast;
  BK.sanitize.parseColor = parseColor;
})();
