(function () {
  'use strict';
  var BK = window.BK;
  var u = BK.util;
  var h = u.h;
  var ui = BK.ui;
  var t = function (s, v) { return BK.t(s, v); };
  var dict = BK.I18N_DICT = BK.I18N_DICT || {};
  dict['Denní rozvrh'] = { en: 'Day', uk: 'Розклад на день', vi: 'Thời khóa biểu ngày' };
  dict['Moje poznámky'] = { en: 'My notes', uk: 'Мої нотатки', vi: 'Ghi chú của tôi' };
  dict['Soukromá poznámka'] = { en: 'Private note', uk: 'Приватна нотатка', vi: 'Ghi chú riêng' };
  dict['Nejdřív smažte jednu ze 100 poznámek.'] = { en: 'Delete one of your 100 notes first.', uk: 'Спочатку видаліть одну зі 100 нотаток.', vi: 'Trước tiên hãy xóa một trong 100 ghi chú.' };
  dict['Poznámku přidáte v detailu hodiny.'] = { en: 'Open a lesson to add a note.', uk: 'Відкрийте урок, щоб додати нотатку.', vi: 'Mở một tiết học để thêm ghi chú.' };
  dict['Smazat poznámku?'] = { en: 'Delete this note?', uk: 'Видалити цю нотатку?', vi: 'Xóa ghi chú này?' };
  dict['Poznámka smazána'] = { en: 'Note deleted', uk: 'Нотатку видалено', vi: 'Đã xóa ghi chú' };
  dict['Odhad volných místností'] = { en: 'Possibly unused rooms', uk: 'Імовірно вільні кабінети', vi: 'Phòng có thể trống' };
  dict['Porovnat i s třídou'] = { en: 'Compare with a class', uk: 'Також перевірити клас', vi: 'Kiểm tra thêm lớp' };
  dict['Např. 2A'] = { en: 'e.g. 2A', uk: 'Наприклад, 2A', vi: 'Ví dụ: 2A' };
  dict['Pouze můj rozvrh'] = { en: 'My timetable only', uk: 'Лише мій розклад', vi: 'Chỉ thời khóa biểu của tôi' };
  dict['Zdroje pro {date}'] = { en: 'Sources for {date}', uk: 'Джерела за {date}', vi: 'Nguồn ngày {date}' };
  dict['Uložená data'] = { en: 'Cached data', uk: 'Збережені дані', vi: 'Dữ liệu đã lưu' };
  dict['Rozvrh pro tento den není k dispozici.'] = { en: 'No timetable available for this date.', uk: 'Розклад на цей день недоступний.', vi: 'Không có thời khóa biểu cho ngày này.' };
  dict['Rozvrh neuvádí místnosti.'] = { en: 'No rooms listed in the timetable.', uk: 'У розкладі немає кабінетів.', vi: 'Thời khóa biểu không ghi phòng.' };
  dict['Žádné vhodné místnosti podle rozvrhu.'] = { en: 'No candidate rooms in these timetables.', uk: 'У цих розкладах немає відповідних кабінетів.', vi: 'Không có phòng phù hợp theo thời khóa biểu này.' };
  dict['Pouze podle uvedených rozvrhů. Místnost může využívat jiná třída.'] = { en: 'Based only on the timetables below. Another class may be using the room.', uk: 'Лише за наведеними розкладами. Кабінет може використовувати інший клас.', vi: 'Chỉ dựa trên thời khóa biểu bên dưới. Lớp khác có thể đang dùng phòng.' };
  dict['Hodina už v rozvrhu není.'] = { en: 'This lesson is no longer on the timetable.', uk: 'Цього уроку вже немає в розкладі.', vi: 'Tiết học này không còn trong thời khóa biểu.' };

  var FREE_DAYS = { Celebration: 1, DirectorDay: 1, Holiday: 1, Weekend: 1 };
  var CHANGE_VARIANT = {
    Canceled: 'canceled', Absence: 'absence', Substitution: 'substitution',
    Added: 'added', RoomChanged: 'roomChanged', Removed: 'removed'
  };
  var VARIANTS = {
    normal: { badge: '', label: '' },
    ongoing: { badge: '>', label: 'Hodina probíhá' },
    added: { badge: 'N', label: 'Nová' },
    canceled: { badge: 'O', label: 'Odpadá' },
    absence: { badge: 'A', label: 'Absence' },
    removed: { badge: 'O', label: 'Odpadá' },
    roomChanged: { badge: 'M', label: 'Změna místnosti' },
    substitution: { badge: 'S', label: 'Suplování' },
    released: { badge: 'U', label: 'Uvolněn' },
    allDay: { badge: 'V', label: 'Volno' },
    assist: { badge: '', label: 'Má asistence u žáka' }
  };
  var FLEX_UNIT = 45;
  var MIN_COL = 74;
  var MIN_ROW = 60;
  var STRUCK = { canceled: 1, removed: 1, absence: 1 };
  var TABS = [
    { id: 'this', label: 'Tento týden' },
    { id: 'next', label: 'Příští týden' },
    { id: 'perm', label: 'Stálý' },
    { id: 'cal', label: 'Kalendář' }
  ];
  var WEEK_STARTS = [
    { value: 'monday', label: 'Pondělí' },
    { value: 'saturday', label: 'Sobota' },
    { value: 'sunday', label: 'Neděle' }
  ];
  var SWATCHES = ['--accent', '--ok', '--warn', '--danger', '--allday', '--flag-green', '--sender-school', '--abs-distance', '--ongoing', '--text-3'];
  var HTML_RE = /<\/?[a-z][a-z0-9]*(\s[^<>]*)?\/?>/i;
  var COLOR_RE = /^(#[0-9a-fA-F]{3,8}|var\(--[a-z0-9-]+\))$/;

  function decode(s) {
    var map = { quot: '"', amp: '&', lt: '<', gt: '>', apos: "'", nbsp: ' ' };
    return String(s === undefined || s === null ? '' : s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, function (m, e) {
      if (e.charAt(0) === '#') {
        var n = e.charAt(1).toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
      }
      var k = e.toLowerCase();
      return map[k] !== undefined ? map[k] : m;
    }).trim();
  }

  function index(list) {
    var m = {};
    (list || []).forEach(function (x) { if (x && x.Id !== undefined && x.Id !== null) m[x.Id] = x; });
    return m;
  }

  function nowMinutes() {
    var d = new Date();
    return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
  }

  function subjectPrefs() {
    var s = BK.setting('subjects', {});
    return s && typeof s === 'object' ? s : {};
  }

  function subjectColor(id) {
    var p = subjectPrefs()[id];
    return p && p.color && COLOR_RE.test(p.color) ? p.color : '';
  }

  function subjectNick(id) {
    var p = subjectPrefs()[id];
    return p && typeof p.nick === 'string' ? p.nick.trim() : '';
  }

  function ownClass() {
    var d = BK.user.data;
    if (!d) return null;
    if (d.Class && d.Class.Id) return d.Class;
    var s = d.Students && d.Students[0];
    return s && s.Class && s.Class.Id ? s.Class : null;
  }

  var CLASS_RE = /^[A-Za-z0-9][A-Za-z0-9 ._-]{0,15}$/;

  function teacherClasses() {
    var d = BK.user.data;
    return d && d.TeacherClasses ? d.TeacherClasses.filter(function (c) { return c && c.Id !== undefined && c.Id !== null; }) : [];
  }

  function knownKey() {
    return BK.profile && BK.profile.id ? String(BK.profile.id) : '_';
  }

  function knownClasses() {
    var all = BK.setting('timetable.classes', {});
    var list = all && typeof all === 'object' && Array.isArray(all[knownKey()]) ? all[knownKey()] : [];
    return list.filter(function (c) { return c && typeof c.Id === 'string' && CLASS_RE.test(c.Id); });
  }

  function rememberClasses(list) {
    var cur = knownClasses();
    var ids = {};
    cur.forEach(function (c) { ids[c.Id] = c; });
    var changed = false;
    (list || []).forEach(function (c) {
      if (!c || typeof c.Id !== 'string' || !CLASS_RE.test(c.Id)) return;
      var item = { Id: c.Id, Abbrev: decode(c.Abbrev || c.Id), Name: decode(c.Name || '') };
      var old = ids[c.Id];
      if (old && old.Abbrev === item.Abbrev && old.Name === item.Name) return;
      if (old) cur[cur.indexOf(old)] = item;
      else cur.push(item);
      ids[c.Id] = item;
      changed = true;
    });
    if (!changed) return;
    var all = Object.assign({}, BK.setting('timetable.classes', {}) || {});
    all[knownKey()] = cur.slice(-40);
    BK.setSetting('timetable.classes', all);
  }

  function classOptions() {
    var seen = {};
    var out = [];
    var own = ownClass();
    teacherClasses().concat(own ? [own] : [], knownClasses()).forEach(function (c) {
      var id = String(c.Id);
      if (seen[id]) return;
      seen[id] = true;
      out.push(c);
    });
    return out;
  }

  function versionAtLeast(v, min) {
    if (!v) return false;
    var a = String(v).split('.').map(Number);
    var b = min.split('.').map(Number);
    for (var i = 0; i < b.length; i++) {
      var x = a[i] || 0;
      if (x !== b[i]) return x > b[i];
    }
    return true;
  }

  function weekStartOffset() {
    var ws = BK.setting('timetable.weekStart', 'monday');
    return ws === 'saturday' ? 2 : ws === 'sunday' ? 1 : 0;
  }

  function baseMonday() {
    return u.mondayOf(u.addDays(u.today(), weekStartOffset()));
  }

  function stepMotion(delta) {
    return delta > 0 ? ' bk-next' : delta < 0 ? ' bk-prev' : '';
  }

  function timeRange(start, dur, hour) {
    if (typeof start === 'number' && typeof dur === 'number' && dur > 0) return u.minutesTime(start) + '-' + u.minutesTime(start + dur);
    if (hour && hour.BeginTime) return u.fmtTime(hour.BeginTime) + '-' + u.fmtTime(hour.EndTime);
    return '';
  }

  function clockMinutes(time) {
    var m = /^(\d{1,2}):(\d{2})/.exec(time);
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  }

  function lessonStart(atom, hour) {
    if (atom.Start > 0) return atom.Start;
    return hour && (hour.Start > 0 ? hour.Start : clockMinutes(hour.BeginTime));
  }

  function lessonDur(atom, hour, start) {
    if (atom.Duration > 0) return atom.Duration;
    if (hour && hour.Duration > 0) return hour.Duration;
    var end = hour && clockMinutes(hour.EndTime);
    return start !== null && end > start ? end - start : null;
  }

  function permDate(dow) {
    return u.addDays(new Date(2026, 8, 28), (dow || 1) - 1);
  }

  function shortName(name) {
    var p = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (p.length < 2) return p[0] || '';
    return p[0].charAt(0) + '. ' + p[p.length - 1];
  }

  function build(tt, ctx) {
    tt = tt || {};
    var subjects = index(tt.Subjects);
    var teachers = index(tt.Teachers);
    var rooms = index(tt.Rooms);
    var groups = index(tt.Groups);
    var cycles = index(tt.Cycles);
    var privacy = BK.mod('privacy');
    var notes = !privacy && BK.mod('lessonNotes') ? BK.mods.get('lessonNotes', []) : [];
    var noteKeys = notes.length ? new Set(notes.map(function (note) { return note.key; })) : null;
    var students = privacy ? {} : index(tt.Students);
    var roomFirst = BK.mod('roomFirst');
    var countdown = null;
    var allCycles = (tt.Cycles || []).length;
    var settings = BK.user.settingModule('Timetable') || {};
    var defs = {};
    (settings.HoursDefinition || []).forEach(function (d) { defs[d.Id] = d; });
    var hoursAll = (tt.Hours || []).slice().sort(function (a, b) {
      return (a.Start !== undefined && b.Start !== undefined) ? a.Start - b.Start : a.Id - b.Id;
    });
    var hourById = index(hoursAll);
    var today = u.today();
    var nowMin = ctx.nowMin;
    var role = BK.user.role();
    var teacher = role === 'teacher';
    var timed = hoursAll.some(function (hr) { return typeof hr.Start === 'number'; });
    var timeline = settings.HeaderType === 'TimeLine';
    var flexi = timed && (timeline || (!!settings.DisplayType && settings.DisplayType !== 'Classic'));

    function hourFor(atom) {
      if (hourById[atom.HourId]) return hourById[atom.HourId];
      if (typeof atom.Start === 'number') {
        var near = null;
        for (var i = 0; i < hoursAll.length; i++) {
          var hr = hoursAll[i];
          if (typeof hr.Start !== 'number') continue;
          if (atom.Start >= hr.Start && atom.Start < hr.Start + (hr.Duration || 45)) return hr;
          if (flexi && (!near || Math.abs(hr.Start - atom.Start) < Math.abs(near.Start - atom.Start))) near = hr;
        }
        return near;
      }
      return null;
    }

    var days = (tt.Days || []).slice().sort(function (a, b) {
      var x = u.parseDay(a.Date);
      var y = u.parseDay(b.Date);
      if (x && y && !ctx.perm) return x - y;
      return (a.DayOfWeek || 0) - (b.DayOfWeek || 0);
    }).map(function (d) {
      var date = ctx.perm ? permDate(d.DayOfWeek) : (u.parseDay(d.Date) || permDate(d.DayOfWeek));
      var free = !ctx.perm && !!FREE_DAYS[d.DayType];
      var atoms = free ? [] : (d.Atoms || []).filter(function (a) {
        if (!ctx.perm || !ctx.cycle) return true;
        return !a.CycleIds || !a.CycleIds.length || a.CycleIds.indexOf(ctx.cycle) >= 0;
      });
      var assist = free ? [] : (d.AssistanceAtoms || []);
      return {
        raw: d,
        date: date,
        iso: u.isoDate(date),
        dow: d.DayOfWeek,
        free: free,
        desc: decode(d.DayDescription),
        today: !ctx.perm && u.sameDay(date, today),
        atoms: atoms,
        assist: assist
      };
    });

    var used = {};
    days.forEach(function (d) {
      d.atoms.concat(d.assist).forEach(function (a) {
        var hr = hourFor(a);
        if (hr) used[hr.Id] = true;
      });
    });
    var visible = hoursAll.filter(function (hr) {
      var def = defs[hr.Id];
      return used[hr.Id] || !def || def.IsVisible !== false;
    });
    var first = -1;
    var last = -1;
    visible.forEach(function (hr, i) {
      if (used[hr.Id]) {
        if (first < 0) first = i;
        last = i;
      }
    });
    var hours;
    if (first < 0) {
      hours = visible.filter(function (hr) { var c = parseInt(hr.Caption, 10); return c >= 1 && c <= 6; });
      if (!hours.length) hours = visible.slice(0, 6);
    } else {
      hours = visible.slice(first, last + 1);
    }
    var col = {};
    hours.forEach(function (hr, i) { col[hr.Id] = i; });

    var hideAbbrev = ctx.cls ? ctx.cls.Abbrev : (!teacher ? ((ownClass() || {}).Abbrev || '') : '');
    var lessons = [];

    function groupLabel(ids) {
      var out = [];
      (ids || []).forEach(function (id) {
        var g = groups[id];
        if (!g) return;
        var ab = decode(g.Abbrev || g.Name || '');
        if (!ab || (hideAbbrev && ab === hideAbbrev)) return;
        if (hideAbbrev && ab.indexOf(hideAbbrev + ' ') === 0) ab = ab.slice(hideAbbrev.length + 1);
        if (out.indexOf(ab) < 0) out.push(ab);
      });
      return out.join(' ');
    }

    function lessonOf(day, a, kind) {
      var hr = hourFor(a);
      var change = a.Change || null;
      var variant = 'normal';
      if (kind === 'assist') variant = 'assist';
      if (change && CHANGE_VARIANT[change.ChangeType]) variant = CHANGE_VARIANT[change.ChangeType];
      else if (kind !== 'assist' && a.LessonRelease && /^Released/.test(a.LessonRelease)) variant = 'released';
      var replacement = change && change.ChangeSubject;
      var subj = (replacement && replacement.Id ? replacement : null) || subjects[a.SubjectId] || replacement || null;
      var sid = subj ? subj.Id : a.SubjectId;
      var start = lessonStart(a, hr);
      var dur = lessonDur(a, hr, start);
      var attending = !STRUCK[variant] && !/^Released/.test(a.LessonRelease);
      var today = day.today && attending && start !== null && dur && nowMin < start + dur;
      var ongoing = today && nowMin >= start;
      var room = rooms[a.RoomId];
      var instructor = teachers[a.TeacherId];
      var cyc = (a.CycleIds || []).map(function (id) { return cycles[id]; }).filter(Boolean);
      var groupIds = kind === 'assist' ? (a.GroupId ? [a.GroupId] : []) : a.GroupIds;
      var theme = decode(a.Theme);
      var weekTheme = decode(a.WeekTheme);
      var hwCount = (a.HomeworkIds || []).length || (a.Homeworks || []).length;
      var cancelLike = !!STRUCK[variant];
      var flags = [];
      if (theme || weekTheme) flags.push('record');
      if (hwCount) flags.push('homework');
      if (a.PlannedClasification) flags.push('planned');
      if (teacher && a.Assistants && a.Assistants.length) flags.push('assist');
      if (teacher && a.IsLastRoomLesson && !cancelLike) flags.push('key');
      var l = {
        atom: a,
        kind: kind,
        day: day,
        hour: hr,
        col: hr && col[hr.Id] !== undefined ? col[hr.Id] : -1,
        span: 1,
        variant: variant,
        ongoing: !!ongoing,
        change: change,
        subject: subj,
        subjectId: sid || '',
        teacher: privacy ? null : instructor,
        room: room || null,
        firstRoom: roomFirst && room && attending ? decode(room.Abbrev || room.Name) : '',
        groupsText: privacy ? '' : groupLabel(groupIds),
        groupNames: privacy ? [] : (groupIds || []).map(function (id) { return groups[id] ? decode(groups[id].Name || groups[id].Abbrev) : ''; }).filter(function (x, i, arr) { return x && arr.indexOf(x) === i; }),
        cycles: cyc,
        cycleText: ctx.perm && cyc.length && cyc.length < allCycles ? cyc.map(function (c) { return c.Abbrev; }).join(' ') : '',
        theme: theme,
        weekTheme: weekTheme,
        notice: decode(a.Notice),
        flags: flags,
        start: start,
        dur: dur,
        student: kind === 'assist' ? students[a.StudentId] || null : null,
        assistants: (a.Assistants || []).map(function (x) { return { name: students[x.StudentId] ? students[x.StudentId].Name : '', present: !!x.IsPresent }; })
      };
      // Count individual periods before the grid merges adjacent changes.
      if (ctx.countdown && today && day.raw.Date && u.isoDate(day.raw.Date) === day.iso) {
        var at = ongoing ? start + dur : start;
        if (!countdown || (ongoing && !countdown.ongoing) || (ongoing === countdown.ongoing && at < countdown.at)) {
          countdown = { lesson: l, ongoing: ongoing, at: at };
        }
      }
      return l;
    }

    days.forEach(function (day) {
      var cells = {};
      day.atoms.forEach(function (a) {
        var l = lessonOf(day, a, 'teach');
        if (l.col < 0) return;
        (cells[l.col] = cells[l.col] || []).push(l);
      });
      day.assist.forEach(function (a) {
        var l = lessonOf(day, a, 'assist');
        if (l.col < 0) return;
        (cells[l.col] = cells[l.col] || []).push(l);
      });
      var items = [];
      for (var c = 0; c < hours.length; c++) {
        var list = cells[c];
        if (!list) continue;
        list.sort(function (x, y) { return x.kind === y.kind ? 0 : x.kind === 'assist' ? 1 : -1; });
        if (list.length === 1 && list[0].change && items.length) {
          var prev = items[items.length - 1];
          var pc = prev[0].change;
          var lc = list[0].change;
          var sameRange = pc && lc && pc.Hours && pc.Hours === lc.Hours && /-/.test(pc.Hours) && pc.ChangeType === lc.ChangeType;
          var sameDrop = STRUCK[list[0].variant] && pc && lc && pc.Description === lc.Description && prev[0].subjectId === list[0].subjectId;
          if (prev.length === 1 && prev[0].col + prev[0].span === c && prev[0].variant === list[0].variant && (sameRange || sameDrop)) {
            prev[0].span++;
            prev[0].merged = (prev[0].merged || [prev[0]]).concat(list[0]);
            if (list[0].ongoing) prev[0].ongoing = true;
            continue;
          }
        }
        items.push(list);
      }
      day.cells = items;
      day.changed = items.some(function (list) { return list.some(function (l) { return l.variant !== 'normal'; }); });
      items.forEach(function (list) {
        list.forEach(function (l) {
          if (noteKeys && (l.merged || [l]).some(function (part) { return noteKeys.has(noteKey(part, ctx)); })) {
            l.flags.unshift('privateNote');
          }
          lessons.push(l);
        });
      });
    });

    var range = null;
    if (flexi) {
      var mn = Infinity;
      var mx = -Infinity;
      hours.forEach(function (hr) {
        if (typeof hr.Start !== 'number') return;
        mn = Math.min(mn, hr.Start);
        mx = Math.max(mx, hr.Start + (hr.Duration || 45));
      });
      if (mn < mx) range = { min: mn, max: mx };
      else flexi = false;
    }

    var nowCol = null;
    if (flexi && !ctx.perm && days.some(function (d) { return d.today; })) {
      if (nowMin >= range.min && nowMin <= range.max) {
        var idx = -1;
        hours.forEach(function (hr, j) { if (typeof hr.Start === 'number' && nowMin >= hr.Start && nowMin < hr.Start + (hr.Duration || 45)) idx = j; });
        nowCol = { x: (nowMin - range.min) / FLEX_UNIT, inHour: idx >= 0, idx: idx };
      }
    } else if (!ctx.perm && days.some(function (d) { return d.today; })) {
      for (var i = 0; i < hours.length; i++) {
        var hr = hours[i];
        var s = lessonStart({}, hr);
        if (s == null) break;
        var e = s + (lessonDur({}, hr, s) || FLEX_UNIT);
        if (nowMin < s) {
          if (i > 0) nowCol = { x: i, inHour: false, idx: -1 };
          break;
        }
        if (nowMin < e) {
          nowCol = { x: i + (nowMin - s) / (e - s), inHour: true, idx: i };
          break;
        }
      }
    }

    var cycleName = '';
    if (!ctx.perm && allCycles === 1) cycleName = decode(tt.Cycles[0].Name);
    else if (!ctx.perm && allCycles > 1) {
      var common = null;
      days.forEach(function (d) {
        d.atoms.forEach(function (a) {
          if (!a.CycleIds || !a.CycleIds.length) return;
          common = common ? common.filter(function (id) { return a.CycleIds.indexOf(id) >= 0; }) : a.CycleIds.slice();
        });
      });
      if (common && common.length === 1 && cycles[common[0]]) cycleName = decode(cycles[common[0]].Name);
      else if (ctx.cycleInfo) {
        var isos = days.map(function (d) { return d.iso; });
        var hit = ctx.cycleInfo.filter(function (c) {
          var cd = c && c.Name ? u.parseDay(c.Date) : null;
          return cd && isos.indexOf(u.isoDate(cd)) >= 0;
        })[0];
        if (hit) cycleName = decode(hit.Name);
      }
    }

    function linkedLesson(date, hour, atomIndex) {
      var day = days.find(function (d) { return d.iso === date; });
      if (!day) return null;
      var matches = function (a) { return String(a.HourId == null ? '' : a.HourId) === hour; };
      if (atomIndex != null && !/^\d+$/.test(atomIndex)) return null;
      var atom = atomIndex == null ? day.atoms.find(matches) : day.atoms[atomIndex];
      if (!atom || !matches(atom)) {
        var sameHour = day.atoms.filter(matches);
        if (sameHour.length !== 1) return null;
        atom = sameHour[0];
      }
      var i = lessons.findIndex(function (l) {
        return l.atom === atom || (l.merged && l.merged.some(function (part) { return part.atom === atom; }));
      });
      if (i >= 0 && !lessons[i].merged) return { list: lessons, index: i };
      // The widget shows each atom separately, even in a merged change or outside the hour grid.
      var item = lessonOf(day, atom, 'teach');
      if (i < 0) return { list: [item], index: 0 };
      var list = lessons.slice();
      list[i] = item;
      return { list: list, index: i };
    }

    return {
      hours: hours,
      days: days,
      lessons: lessons,
      linkedLesson: linkedLesson,
      countdown: countdown,
      nowMin: nowMin,
      nowCol: nowCol,
      flexi: flexi,
      timeline: timeline,
      range: range,
      cycleName: cycleName,
      cycles: tt.Cycles || [],
      subjects: tt.Subjects || [],
      empty: !(tt.Days && tt.Days.length)
    };
  }

  function subjectText(l) {
    var nick = l.subjectId ? subjectNick(l.subjectId) : '';
    if (nick) return nick;
    if (l.subject && l.subject.Abbrev) return decode(l.subject.Abbrev);
    if (l.change && l.change.TypeAbbrev) return decode(l.change.TypeAbbrev);
    if (l.variant !== 'normal' && VARIANTS[l.variant]) return t(VARIANTS[l.variant].label);
    return '';
  }

  function subjectName(l) {
    if (l.subject && l.subject.Name) return decode(l.subject.Name);
    if (l.change && l.change.TypeName) return decode(l.change.TypeName);
    if (VARIANTS[l.variant] && VARIANTS[l.variant].label) return t(VARIANTS[l.variant].label);
    return t('Hodina');
  }

  function fitClass(s) {
    var n = String(s || '').length;
    return n <= 3 ? '' : n === 4 ? ' fit4' : n === 5 ? ' fit5' : ' fit6';
  }

  function flagEl(f) {
    if (f === 'privateNote') return h('span', { class: 'tt-flag f-note', role: 'img', 'aria-label': t('Soukromá poznámka'), title: t('Soukromá poznámka') }, ui.icon('pencil', 10));
    if (f === 'record') return h('span', { class: 'tt-flag f-record', title: t('Zápis v tříd. knize') }, ui.icon('check', 10));
    if (f === 'homework') return h('span', { class: 'tt-flag f-homework', title: t('Úkol') }, 'U');
    if (f === 'planned') return h('span', { class: 'tt-flag f-planned', title: t('Plánovaná klasifikace') }, 'K');
    if (f === 'assist') return h('span', { class: 'tt-flag f-assist', title: t('Asistence v hodině') }, ui.icon('users', 10));
    if (f === 'key') return h('span', { class: 'tt-flag f-key', title: t('Zamknout místnost') }, ui.icon('lock', 10));
    return null;
  }

  function cardClass(l, dense) {
    var struck = STRUCK[l.variant] && (l.subject || (l.subjectId && subjectNick(l.subjectId)));
    return 'tt-card v-' + l.variant + (l.ongoing ? ' ongoing' : '') + (dense ? ' dense' : '') + (struck ? ' struck' : (STRUCK[l.variant] ? ' quiet' : ''));
  }

  function lessonTeacher(l, short) {
    if (BK.mod('privacy')) return '';
    var name = l.teacher ? decode(short ? l.teacher.Abbrev : l.teacher.Name || l.teacher.Abbrev) : '';
    return BK.teacherLabel && BK.teacherLabel(l.atom.TeacherId, name || (l.teacher && decode(l.teacher.Name))) || name;
  }

  function lessonCard(l, dense, opts) {
    var subj = subjectText(l) || (opts.modern ? subjectName(l) : '');
    var color = l.variant === 'normal' && !l.ongoing && l.subjectId ? subjectColor(l.subjectId) : '';
    var v = l.ongoing ? VARIANTS.ongoing : VARIANTS[l.variant];
    var bottomLeft;
    if (l.kind === 'assist') bottomLeft = h('span', { class: 'tt-tch' }, l.student ? shortName(l.student.Name) : '');
    else bottomLeft = h('span', { class: 'tt-tch' + (l.variant === 'substitution' ? ' sub' : '') }, lessonTeacher(l, true));
    var group = h('span', { class: 'tt-grp' }, l.groupsText + (l.cycleText ? (l.groupsText ? ' ' : '') : ''), l.cycleText ? h('span', { class: 'tt-cyc' }, l.cycleText) : null);
    var roomText = l.firstRoom || (l.room && (!STRUCK[l.variant] || l.variant === 'removed') ? decode(l.room.Abbrev || l.room.Name) : '');
    var room = h('span', { class: 'tt-room' }, roomText);
    var subject = h('span', { class: 'tt-subj' + fitClass(subj) }, subj);
    var flags = l.flags.map(flagEl);
    var change = opts.modern && l.ongoing && l.variant !== 'normal' ? VARIANTS[l.variant] : v;
    var badge = change.badge ? h('span', { class: 'tt-badge', title: t(change.label) },
      opts.modern && change === VARIANTS.ongoing ? ui.icon('clock', 15) : change.badge) : null;
    if (!opts.modern && badge) flags.push(badge);
    var el = h('button', {
      type: 'button',
      class: cardClass(l, dense) + (color ? ' colored' : ''),
      style: color ? { '--subj': color } : null,
      'aria-current': l.ongoing ? 'time' : null,
      'aria-label': (l.firstRoom ? t('Místnost') + ': ' + l.firstRoom + ', ' : '') + subjectName(l) + (v.label ? ', ' + t(v.label) : '') +
        (change !== v ? ', ' + t(change.label) : '') +
        (roomText && !l.firstRoom ? ', ' + t('Místnost') + ': ' + roomText : '') +
        (l.hour ? ', ' + t('Hodina {n}', { n: l.hour.Caption }) : '') +
        (l.groupsText ? ', ' + l.groupsText : '') +
        (bottomLeft.textContent && l.kind !== 'assist' ? ', ' + bottomLeft.textContent : '') +
        (opts.modern ? flags.map(function (f) { return ', ' + f.title; }).join('') :
          l.flags.includes('privateNote') ? ', ' + t('Soukromá poznámka') : ''),
      onclick: opts.lessonClick(l)
    },
    opts.modern ? h('span', { class: 'tt-top' }, l.firstRoom ? room : subject, badge) :
      h('span', { class: 'tt-top' }, l.firstRoom ? room : group, l.firstRoom ? group : room),
    opts.modern ? h('span', { class: 'tt-mid' }, l.firstRoom ? subject : room, group) : subject,
    h('span', { class: 'tt-bot' }, bottomLeft, flags.length ? h('span', { class: 'tt-flags' }, flags) : null));
    return el;
  }

  function freeCard(day) {
    return h('div', { class: 'tt-card v-allDay tt-freecard' },
      h('span', { class: 'tt-freetext' }, day.desc || t('Volno')),
      h('span', { class: 'tt-badge' }, 'V'));
  }

  function dayHead(day, opts) {
    var d = day.date;
    var perm = opts.perm;
    var attrs = { class: 'tt-dh' + (day.today ? ' today' : ''), dataset: { iso: day.iso } };
    if (opts.onDay) {
      attrs.type = 'button';
      attrs['aria-current'] = day.today ? 'date' : null;
      attrs['aria-label'] = t('Denní rozvrh') + ': ' + (perm ? u.fmtWeekday(d, true) : u.fmtDay(d));
      attrs.onclick = function () { opts.onDay(day.iso); };
    }
    return h(opts.onDay ? 'button' : 'div', attrs,
      h('span', { class: 'tt-dn' }, u.fmtWeekday(d)),
      perm ? null : h('span', { class: 'tt-dd' }, opts.modern ? d.getDate() : u.fmtDate(d, false)));
  }

  function fx(m, r) {
    return String(Math.round((m - r.min) / FLEX_UNIT * 1000) / 1000);
  }

  function laneItems(day, r) {
    var items = [];
    day.cells.forEach(function (list) {
      list.forEach(function (l) {
        if (l.start === null || !l.dur) return;
        var endL = l.merged ? l.merged[l.merged.length - 1] : l;
        var e = endL.start !== null && endL.dur ? endL.start + endL.dur : l.start + l.dur;
        var s = l.start;
        var cutL = s < r.min;
        var cutR = e > r.max;
        s = Math.max(r.min, Math.min(s, r.max - 15));
        e = Math.min(r.max, Math.max(e, s + 15));
        items.push({ l: l, s: s, e: e, cutL: cutL, cutR: cutR, lane: 0, lanes: 1 });
      });
    });
    items.sort(function (a, b) { return a.s - b.s || (a.l.kind === b.l.kind ? 0 : a.l.kind === 'assist' ? 1 : -1); });
    var cluster = [];
    var ends = [];
    var clusterEnd = -Infinity;
    function close() {
      var n = ends.length;
      cluster.forEach(function (it) { it.lanes = n; });
      cluster = [];
      ends = [];
    }
    items.forEach(function (it) {
      if (it.s >= clusterEnd) close();
      var lane = -1;
      for (var i = 0; i < ends.length; i++) {
        if (ends[i] <= it.s) { lane = i; break; }
      }
      if (lane < 0) { lane = ends.length; ends.push(it.e); } else ends[lane] = it.e;
      it.lane = lane;
      cluster.push(it);
      clusterEnd = Math.max(clusterEnd, it.e);
    });
    close();
    return items;
  }

  function markTime(head, model) {
    if (!model.nowCol) return;
    var slot = document.documentElement.dataset.ui === 'modern' ? head.previousElementSibling : head;
    var stamp = slot.querySelector('.tt-nowbubble');
    if (!stamp) {
      head.classList.add('live');
      stamp = h('span', { class: 'tt-nowbubble' });
      head.appendChild(h('span', { class: 'tt-nowline' }));
      slot.appendChild(stamp);
    }
    head.style.setProperty('--nx', String(model.nowCol.x));
    stamp.textContent = u.minutesTime(Math.floor(model.nowMin));
  }

  function hourHead(hr, current, style) {
    var start = lessonStart({}, hr);
    var duration = lessonDur({}, hr, start);
    return h('div', { class: 'tt-hh' + (style ? ' abs' : '') + (current ? ' now' : ''), style: style },
      h('span', { class: 'tt-hc' }, hr.Caption),
      h('span', { class: 'tt-ht' }, start != null ? u.minutesTime(start) : u.fmtTime(hr.BeginTime)),
      h('span', { class: 'tt-ht' }, start != null && duration ? u.minutesTime(start + duration) : u.fmtTime(hr.EndTime)));
  }

  function renderFlexi(model, opts) {
    var r = model.range;
    var grid = h('div', { class: 'tt-grid flexi', style: { '--n': fx(r.max, r) } });
    var headTrack = h('div', { class: 'tt-track tt-headtrack' + (model.timeline ? ' timeline' : '') });
    var marks = [];
    var shortest = FLEX_UNIT;
    if (model.timeline) {
      for (var m = Math.ceil(r.min / 60) * 60; m <= r.max; m += 60) marks.push(m);
      marks.forEach(function (mm) {
        headTrack.appendChild(h('span', { class: 'tt-tl', style: { '--x': fx(mm, r) } }, u.minutesTime(mm)));
      });
    } else {
      model.hours.forEach(function (hr, i) {
        if (typeof hr.Start !== 'number') return;
        var cur = model.nowCol && model.nowCol.inHour && model.nowCol.idx === i;
        marks.push(hr.Start);
        if (hr.Duration > 0) shortest = Math.min(shortest, hr.Duration);
        headTrack.appendChild(hourHead(hr, cur, { '--x': fx(hr.Start, r), '--w': fx(r.min + (hr.Duration || 45), r) }));
      });
    }
    grid.appendChild(h('div', { class: 'tt-corner' }));
    grid.appendChild(headTrack);
    markTime(headTrack, model);
    model.days.forEach(function (day, di) {
      grid.appendChild(dayHead(day, opts));
      var track = h('div', { class: 'tt-track tt-daytrack' + (di % 2 ? ' alt' : '') + (day.today ? ' today' : ''), dataset: { iso: day.iso } });
      marks.forEach(function (mm) {
        if (mm > r.min) track.appendChild(h('span', { class: 'tt-vl', style: { '--x': fx(mm, r) } }));
      });
      if (day.free) {
        track.appendChild(h('div', { class: 'tt-cell abs', style: { '--x': '0', '--w': fx(r.max, r) } }, freeCard(day)));
      } else {
        // Time sets the horizontal position; let the tallest parallel lesson size each lane.
        var group = track, lanes = 1;
        laneItems(day, r).forEach(function (it) {
          shortest = Math.min(shortest, it.e - it.s);
          if (lanes !== it.lanes) {
            lanes = it.lanes;
            group = lanes === 1 ? track : h('div', { class: 'tt-lanes' });
            if (group !== track) track.appendChild(group);
          }
          group.appendChild(h('div', {
            class: 'tt-cell abs' + (lanes > 1 ? ' stack' : '') + (it.cutL ? ' cut-l' : '') + (it.cutR ? ' cut-r' : ''),
            style: { '--x': fx(it.s, r), '--w': fx(r.min + it.e - it.s, r), '--lane': String(it.lane + 1) }
          }, lessonCard(it.l, it.lanes > 1, opts)));
        });
      }
      grid.appendChild(track);
    });
    grid.style.setProperty('--unit', String(FLEX_UNIT / shortest));
    return grid;
  }

  function renderGrid(model, opts) {
    if (model.flexi) return renderFlexi(model, opts);
    var n = Math.max(1, model.hours.length);
    var grid = h('div', { class: 'tt-grid', style: { '--n': String(n) } });
    var headTrack = h('div', { class: 'tt-track tt-headtrack' });
    model.hours.forEach(function (hr, i) {
      var cur = model.nowCol && model.nowCol.inHour && model.nowCol.idx === i;
      headTrack.appendChild(hourHead(hr, cur));
    });
    grid.appendChild(h('div', { class: 'tt-corner' }));
    grid.appendChild(headTrack);
    markTime(headTrack, model);
    model.days.forEach(function (day, di) {
      grid.appendChild(dayHead(day, opts));
      var track = h('div', { class: 'tt-track tt-daytrack' + (di % 2 ? ' alt' : '') + (day.today ? ' today' : ''), dataset: { iso: day.iso } });
      if (day.free) {
        track.appendChild(h('div', { class: 'tt-cell', style: { gridColumn: '1 / span ' + Math.max(1, n) } }, freeCard(day)));
      } else {
        var covered = {};
        day.cells.forEach(function (list) {
          var l0 = list[0];
          for (var k = 0; k < l0.span; k++) covered[l0.col + k] = true;
          var dense = list.length > 1;
          track.appendChild(h('div', { class: 'tt-cell' + (dense ? ' stack' : ''), style: { gridColumn: (l0.col + 1) + ' / span ' + l0.span } },
            list.map(function (l) { return lessonCard(l, dense, opts); })));
        });
        for (var c = 0; c < n; c++) {
          if (!covered[c]) track.appendChild(h('div', { class: 'tt-cell empty', style: { gridColumn: (c + 1) + ' / span 1' } }));
        }
      }
      grid.appendChild(track);
    });
    return grid;
  }

  function dayLabel(d) {
    var td = u.today();
    if (u.sameDay(d, td)) return t('Dnes');
    if (u.sameDay(d, u.addDays(td, 1))) return t('Zítra ({date})', { date: u.fmtDate(d, false) });
    return u.fmtWeekday(d, true) + ' (' + u.fmtDate(d, false) + ')';
  }

  function dayRow(l, opts) {
    var v = l.ongoing ? 'ongoing' : l.variant;
    var meta = [];
    if (l.kind === 'assist' && l.student) meta.push(l.student.Name);
    if (l.groupsText) meta.push(l.groupsText);
    var room = l.firstRoom || (l.room && !STRUCK[l.variant] && l.variant !== 'released' ? decode(l.room.Abbrev || l.room.Name) : '');
    var roomEl = room && (opts.modern || l.firstRoom) ? h('span', { class: 'tt-droom', 'aria-label': t('Místnost') + ': ' + room }, room) : null;
    if (room && !roomEl) meta.push(room);
    var instructor = l.kind !== 'assist' && lessonTeacher(l);
    var sep = opts.modern ? ' · ' : ' | ';
    if (meta.length) meta = [meta.join(sep)];
    if (instructor) meta.push(meta.length ? sep : '', instructor);
    if (l.cycleText) meta.push(meta.length ? sep : '', l.cycleText);
    var info = !BK.mod('privacy') && l.change && l.change.Description ? decode(l.change.Description) : (l.variant === 'released' ? t('Uvolněn') : '');
    var status = VARIANTS[v].label && t(VARIANTS[v].label);
    var subject = subjectName(l);
    var struck = STRUCK[v] && status !== subject;
    if (struck && !info.startsWith(status)) info = status + (info ? ' · ' + info : '');
    var times = l.merged ? timeRange(l.merged[0].start, (l.merged[l.merged.length - 1].start + l.merged[l.merged.length - 1].dur) - l.merged[0].start, null) : timeRange(l.start, l.dur, l.hour);
    var tp = times.split('-');
    var color = l.variant === 'normal' && !l.ongoing && l.subjectId ? subjectColor(l.subjectId) : '';
    var caption = l.merged ? l.merged[0].hour.Caption + '-' + l.merged[l.merged.length - 1].hour.Caption : (l.hour ? l.hour.Caption : '');
    var number = dayNumber(caption, opts.modern);
    var flags = l.flags.length ? h('span', { class: 'tt-flags' }, l.flags.map(flagEl)) : null;
    if (opts.modern && l.ongoing && l.variant !== 'normal') {
      var exception = t(VARIANTS[l.variant].label);
      if (exception !== subject && !info.startsWith(exception)) info = exception + (info ? ' · ' + info : '');
    }
    return h('button', { type: 'button', class: 'tt-drow d-' + v + (color ? ' colored' : ''), style: color ? { '--subj': color } : null,
      'aria-current': l.ongoing ? 'time' : null, onclick: opts.lessonClick(l) },
      opts.modern ? null : number,
      h('span', { class: 'tt-dtime' }, h('span', null, tp[0] || ''), h('span', null, tp[1] || '')),
      h('span', { class: 'tt-dmain' },
        h('span', { class: 'tt-dtitle' },
          l.firstRoom ? roomEl : null,
          h('span', { class: 'tt-dsubj' + (struck ? ' struck' : '') }, (l.subjectId && subjectNick(l.subjectId)) ? subjectNick(l.subjectId) + ' · ' + subject : subject),
          l.firstRoom ? null : roomEl),
        opts.modern ? h('span', { class: 'tt-dmeta' },
          h('span', null, number, meta.length && number.textContent ? sep : '', meta), flags) :
          meta.length ? h('span', { class: 'tt-dmeta' }, meta) : null,
        info ? h('span', { class: 'tt-dinfo' }, info) : null),
      h('span', { class: 'tt-dtrail' },
        opts.modern && status && status !== subject && !info.startsWith(status) ? h('span', { class: 'tt-status v-' + v }, status) : null,
        opts.modern ? null : flags,
        !opts.modern && VARIANTS[v].badge ? h('span', { class: 'tt-dbadge v-' + v, 'aria-label': status, title: status }, VARIANTS[v].badge) : null));
  }

  function dayNumber(caption, modern) {
    return h('span', { class: 'tt-dnum' + (String(caption).length > 2 ? ' long' : '') },
      modern && caption != null && caption !== '' ? t('Hodina {n}', { n: caption }) : caption);
  }

  function renderDayList(model, opts) {
    var day = model.days.find(function (d) { return d.iso === opts.day; });
    var wrap = h('div', { class: 'tt-daylist' + opts.motion });
    var date = day ? day.date : u.parseDay(opts.day);
    wrap.appendChild(h('h3', { class: 'tt-dayhead', 'aria-live': 'polite' }, opts.perm ? u.fmtWeekday(date, true) : dayLabel(date)));
    if (!day) {
      wrap.appendChild(h('div', { class: 'tt-dbanner quiet' }, t('Rozvrh pro tento den není k dispozici.')));
      return wrap;
    }
    if (day.free) {
      wrap.appendChild(h('div', { class: 'tt-dbanner' }, day.desc || t('Volno')));
      return wrap;
    }
    if (!day.cells.length) {
      wrap.appendChild(h('div', { class: 'tt-dbanner quiet' }, t('Volno')));
      return wrap;
    }
    var firstCol = day.cells[0][0].col;
    var lastCell = day.cells[day.cells.length - 1][0];
    var lastCol = lastCell.col + lastCell.span - 1;
    var byCol = {};
    day.cells.forEach(function (list) { byCol[list[0].col] = list; });
    for (var c = firstCol; c <= lastCol; c++) {
      var list = byCol[c];
      if (list) {
        list.forEach(function (l) { wrap.appendChild(dayRow(l, opts)); });
        c += list[0].span - 1;
      } else {
        var hr = model.hours[c];
        var tp = timeRange(hr.Start, hr.Duration, hr).split('-');
        var number = dayNumber(hr.Caption, opts.modern);
        wrap.appendChild(h('div', { class: 'tt-drow d-free' },
          opts.modern ? null : number,
          h('span', { class: 'tt-dtime' }, h('span', null, tp[0] || ''), h('span', null, tp[1] || '')),
          h('span', { class: 'tt-dmain' }, h('span', { class: 'tt-dsubj' }, t('Volno'))),
          opts.modern ? h('span', { class: 'tt-dtrail' }, number) : null));
      }
    }
    return wrap;
  }

  function legendSample(variant, text, opts) {
    opts = opts || {};
    var v = VARIANTS[variant] || VARIANTS.normal;
    var badge = opts.badge !== undefined ? opts.badge : v.badge;
    if (opts.ongoing) badge = document.documentElement.dataset.ui === 'modern' ? ui.icon('clock', 15) : '>';
    return h('div', { class: 'tt-leg' },
      h('span', { class: 'tt-card mini v-' + variant + (opts.ongoing ? ' ongoing' : '') + (opts.struck ? ' struck' : '') + (opts.past ? ' past' : '') },
        h('span', { class: 'tt-subj' }, opts.subj || 'M'),
        badge ? h('span', { class: 'tt-badge' }, badge) : null),
      h('span', { class: 'tt-leglabel' }, t(text)));
  }

  function legendFlag(f, text) {
    return h('div', { class: 'tt-leg' }, h('span', { class: 'tt-legflag' }, flagEl(f)), h('span', { class: 'tt-leglabel' }, t(text)));
  }

  function openLegend() {
    var teacher = BK.user.isTeacher();
    var items = [
      legendSample('normal', 'Hodina probíhá', { ongoing: true }),
      legendSample('roomChanged', 'Změna místnosti'),
      legendSample('canceled', 'Odpadá', { struck: true }),
      legendSample('substitution', 'Suplování'),
      legendSample('absence', 'Absence', { struck: true }),
      legendSample('added', 'Nová')
    ];
    if (!teacher) items.push(legendSample('released', 'Uvolněn'));
    items.push(legendSample('allDay', 'Volno', { subj: 'V', badge: '' }));
    var flags = [legendFlag('record', 'Zápis v tříd. knize')];
    if (document.documentElement.dataset.ui === 'modern' && BK.mod('lessonNotes') && !BK.mod('privacy')) {
      flags.push(legendFlag('privateNote', 'Soukromá poznámka'));
    }
    if (!teacher) flags.push(legendFlag('homework', 'Úkol'));
    flags.push(legendFlag('planned', 'Plánovaná klasifikace'));
    if (teacher) {
      flags.push(legendFlag('assist', 'Asistence v hodině'));
      items.push(legendSample('assist', 'Má asistence u žáka'));
      flags.push(legendFlag('key', 'Zamknout místnost'));
    }
    items.push(legendSample('normal', 'Aktivní hodina'));
    items.push(legendSample('normal', 'Odpadnutá hodina', { past: true, struck: true }));
    ui.sheet({
      title: 'Legenda rozvrhu',
      cls: 'tt-sheet',
      content: [h('div', { class: 'tt-leggrid' }, items), h('div', { class: 'tt-legsep' }), h('div', { class: 'tt-leggrid' }, flags)]
    });
  }

  function kvRow(k, v, wide) {
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) return null;
    return h('div', { class: wide ? 'kv tt-wide' : 'kv' }, h('span', { class: 'k' }, t(k)), h('span', { class: 'v' }, v));
  }

  function detailBlock(title, children, cls) {
    return h('div', { class: 'tt-dblock' + (cls ? ' ' + cls : '') }, h('h4', null, t(title)), children);
  }

  function canShowUpcoming(l, cls) {
    return l.subjectId && l.subject && !cls && l.kind === 'teach' && BK.mod('nextBySubject') && BK.user.hasModule('Timetable');
  }

  function showUpcoming(l) {
    BK.go('#/mods/nextBySubject?subject=' + u.enc(l.subjectId));
  }

  function customizeSubject(l, redraw) {
    editSubject(l.subjectId, decode(l.subject.Name || l.subject.Abbrev), redraw);
  }

  function editSubject(sid, name, onSaved) {
    var prefs = subjectPrefs();
    var cur = prefs[sid] || {};
    var color = cur.color || '';
    var nick = ui.field({ label: 'Přezdívka', value: cur.nick || '', maxlength: 8, helper: 'Zobrazí se v rozvrhu místo zkratky' });
    var sw = h('div', { class: 'tt-swatches' });
    function paint() {
      Array.prototype.forEach.call(sw.children, function (b) {
        var custom = b.dataset.c === undefined;
        var chosen = custom ? color.startsWith('#') : b.dataset.c === color;
        b.classList.toggle('on', chosen);
        if (!custom) b.setAttribute('aria-pressed', String(chosen));
      });
    }
    sw.appendChild(h('button', { type: 'button', class: 'tt-sw none', dataset: { c: '' }, 'aria-label': t('Bez barvy'), onclick: function () { color = ''; paint(); } }, ui.icon('x', 16)));
    SWATCHES.forEach(function (v, i) {
      var c = 'var(' + v + ')';
      sw.appendChild(h('button', { type: 'button', class: 'tt-sw', style: { background: c }, dataset: { c: c }, 'aria-label': t('Barva {n}', { n: i + 1 }), onclick: function () { color = c; paint(); } }));
    });
    var picker = h('input', { type: 'color', class: 'tt-picker', 'aria-label': t('Vlastní barva') });
    if (/^#[0-9a-fA-F]{6}$/.test(color)) picker.value = color;
    picker.addEventListener('input', function () { color = picker.value; paint(); });
    sw.appendChild(h('label', { class: 'tt-sw custom', title: t('Vlastní barva') }, ui.icon('palette', 16), picker));
    paint();
    var s = ui.sheet({
      title: name,
      cls: 'tt-sheet',
      content: [nick.el, h('div', { class: 'tt-swlabel' }, t('Barva v rozvrhu')), sw],
      actions: [
        ui.button({ label: 'Uložit', kind: 'primary', size: 'l', block: true, onClick: function () {
          var all = Object.assign({}, subjectPrefs());
          var n = nick.value().trim();
          if (!n && !color) delete all[sid];
          else all[sid] = { nick: n, color: COLOR_RE.test(color) ? color : '' };
          BK.setSetting('subjects', all);
          s.close();
          ui.toast(t('Uloženo'));
          if (onSaved) onSaved();
        } }),
        ui.button({ label: 'Zrušit', kind: 'tertiary', onClick: function () { s.close(); } })
      ]
    });
  }

  function noteKey(l, ctx) {
    var a = l.atom;
    var date = ctx.perm ? 'weekday:' + l.day.dow : l.day.iso;
    function identity(atom) {
      return JSON.stringify([atom.HourId, atom.Start, atom.SubjectId, (atom.GroupIds || []).slice().sort(),
        atom.GroupId, atom.StudentId, (atom.ClassIds || []).slice().sort(), (atom.CycleIds || []).slice().sort()]);
    }
    var id = identity(a);
    var siblings = (l.kind === 'assist' ? l.day.assist : l.day.atoms).filter(function (x) { return identity(x) === id; });
    // Ordinary teacher and room changes should not detach the note. Use them only to split parallel periods.
    if (siblings.length > 1) {
      function tie(x) { return JSON.stringify([x.TeacherId, x.RoomId, x.Change && x.Change.ChangeType]); }
      siblings.sort(function (x, y) { return tie(x).localeCompare(tie(y)); });
    }
    return JSON.stringify([ctx.cls && ctx.cls.Id, date, l.kind, id, siblings.indexOf(a)]);
  }

  function noteFor(l, ctx) {
    var caption = l.hour ? t('Hodina {n}', { n: l.hour.Caption }) : u.minutesTime(l.start);
    return { key: noteKey(l, ctx), date: ctx.perm ? null : l.day.iso, day: l.day.dow, title: [ctx.cls && ctx.cls.Abbrev, caption, subjectName(l)].filter(Boolean).join(' · ') };
  }

  function noteEditor(note, saved) {
    var session = BK.session, token = BK.router.token();
    var initial = BK.mods.get('lessonNotes', []).find(function (x) { return x.key === note.key; });
    var status = h('span', { class: 'tt-note-status', role: 'status' });
    var field = ui.field({ type: 'textarea', rows: 3, label: 'Soukromá poznámka', maxlength: 500,
      value: initial ? initial.text : '', spellcheck: false,
      onInput: function () { status.textContent = ''; } });
    function current() {
      return session === BK.session && token === BK.router.token() && BK.mod('lessonNotes') && !BK.mod('privacy');
    }
    function write(text) {
      if (!current()) return;
      var notes = BK.mods.get('lessonNotes', []).filter(function (x) { return x.key !== note.key; });
      if (text && notes.length >= 100) {
        field.setError(t('Nejdřív smažte jednu ze 100 poznámek.'));
        return;
      }
      if (text) notes.unshift(Object.assign({}, note, { text: text }));
      status.textContent = '';
      save.disabled = remove.disabled = field.input.disabled = true;
      BK.mods.put('lessonNotes', notes.length ? notes : null).then(function (ok) {
        if (!current()) return;
        save.disabled = remove.disabled = field.input.disabled = false;
        if (!ok) {
          field.setError(t('Změny se nepodařilo uložit.'));
          return;
        }
        field.setError('');
        field.value(text);
        remove.hidden = !text;
        status.textContent = t(text ? 'Uloženo' : 'Poznámka smazána');
        if (saved) saved();
      });
    }
    var save = ui.button({ label: 'Uložit', onClick: function () {
      var text = field.value().trim();
      if (!text) field.setError(t('Poznámka nemůže být prázdná'));
      else write(text);
    } });
    var remove = ui.button({ label: 'Smazat', kind: 'danger', onClick: function () {
      ui.dialog({ title: 'Smazat poznámku?', actions: [{ label: 'Zrušit', value: false }, { label: 'Smazat', value: true, kind: 'primary' }] })
        .then(function (ok) { if (ok) write(''); });
    } });
    remove.hidden = !initial;
    return h('div', { class: 'tt-private' }, field.el, h('div', { class: 'tt-note-actions' }, save, remove, status));
  }

  function notesPage(el) {
    if (BK.mod('privacy')) {
      el.appendChild(ui.empty('lock', t('Skryto')));
      return;
    }
    function draw() {
      var rows = BK.mods.get('lessonNotes', []).map(function (note) {
        var date = note.date ? u.fmtDate(note.date) : t('Stálý') + ' · ' + u.fmtWeekday(permDate(note.day), true);
        var label = date + ' · ' + note.title;
        return ui.row({ title: label, meta: note.text, onClick: function () {
          var sheet = ui.sheet({ title: label, content: noteEditor(note, function () { sheet.close(); draw(); }) });
        } });
      });
      if (!rows.length) rows.push(ui.row({ title: t('Poznámku přidáte v detailu hodiny.') }));
      if (!locked()) rows.unshift(ui.row({ title: t('Rozvrh'), href: '#/rozvrh' }));
      el.replaceChildren(ui.list(rows));
    }
    draw();
  }

  function openDetail(lessons, idx, ctx) {
    var modern = document.documentElement.dataset.ui === 'modern';
    var head = h('div', { class: 'tt-dnav' });
    var s = ui.sheet({ title: subjectName(lessons[idx]), cls: 'tt-sheet tt-detail', headAction: head });
    var titleEl = s.el.querySelector('.sheet-head h2');
    head.append(
      ui.iconButton('chevron-left', 'Předchozí hodina', function () { if (idx > 0) show(idx - 1); }),
      ui.iconButton('chevron-right', 'Další hodina', function () { if (idx < lessons.length - 1) show(idx + 1); }));

    function show(i) {
      var motion = stepMotion(i - idx);
      idx = i;
      var l = lessons[i];
      var a = l.atom;
      var v = l.ongoing ? 'ongoing' : l.variant;
      var name = subjectName(l);
      s.el.ariaLabel = name;
      head.children[0].disabled = idx <= 0;
      head.children[1].disabled = idx >= lessons.length - 1;
      var last = l.merged ? l.merged[l.merged.length - 1] : l;
      var caption = l.hour ? (l.merged ? t('{a}. až {b}. hodina', { a: l.hour.Caption, b: last.hour.Caption }) : t('{n}. hodina', { n: l.hour.Caption })) : '';
      var times = l.merged ? timeRange(l.start, last.start + last.dur - l.start, null) : timeRange(l.start, l.dur, l.hour);
      titleEl.textContent = modern && l.hour && !l.merged ? t('Hodina {n}', { n: l.hour.Caption }) :
        modern ? caption || t('Hodina') : name;
      var date = ctx.perm ? u.fmtWeekday(l.day.date, true) : u.fmtDay(l.day.date);
      var record = l.flags.indexOf('record') >= 0 ?
        h('span', { class: 'tt-recflag' }, flagEl('record'), t('Zápis v tříd. knize')) : null;
      var body = [];
      if (modern) {
        body.push(h('h3', { class: 'tt-detail-title' }, name));
        body.push(h('p', { class: 'tt-dsub' }, [date, times.replace('-', '–')].filter(Boolean).join(' · '),
          l.ongoing ? h('span', { class: 'tt-live' }, ui.icon('clock', 16), t('Hodina probíhá')) : null));
        v = l.variant;
      } else {
        body.push(h('p', { class: 'tt-dsub' }, [date, caption, times].filter(Boolean)
          .map(function (text) { return h('span', null, text); }), record));
      }
      var vv = VARIANTS[v];
      if (vv && vv.label && v !== 'normal') {
        var desc = !BK.mod('privacy') && l.change && l.variant !== 'removed' ? decode(l.change.Description) : '';
        body.push(h('div', { class: 'tt-banner b-' + v },
          vv.badge ? h('span', { class: 'tt-dbadge v-' + v }, vv.badge) : null,
          h('span', { class: 'tt-bantext' }, h('strong', null, t(vv.label)), desc ? h('span', null, desc) : null,
            l.change && l.change.TypeName && desc.indexOf(decode(l.change.TypeName)) < 0 ? h('span', { class: 'tt-bantype' }, decode(l.change.TypeName)) : null)));
      }
      var roomText = '';
      if (l.room && !(l.variant === 'canceled' || l.variant === 'absence')) {
        var ra = decode(l.room.Abbrev);
        var rn = decode(l.room.Name);
        roomText = ra && rn && ra !== rn ? ra + ' - ' + rn : (ra || rn);
      }
      var teacherName = lessonTeacher(l);
      var rows = [
        kvRow('Místnost', roomText),
        kvRow('Skupina', l.groupNames.join(', ')),
        !BK.mod('privacy') && l.variant === 'removed' && l.change ? kvRow('Důvod odpadnutí', decode(l.change.Description), true) : null,
        l.kind === 'assist' && l.student ? kvRow('Žák', l.student.Name) : null,
        l.variant === 'substitution' ? null : kvRow('Učitel', teacherName),
        l.variant === 'substitution' ? kvRow('Supluje', teacherName) : null,
        BK.mod('privacy') ? null : kvRow('Téma hodiny', l.theme, true),
        BK.mod('privacy') ? null : kvRow('Týdenní téma', l.weekTheme, true),
        BK.mod('privacy') ? null : kvRow('Poznámka', l.notice, true),
        ctx.perm && l.cycles.length ? kvRow('Cyklus', l.cycles.map(function (c) { return decode(c.Name); }).join(', ')) : null
      ].filter(Boolean);
      if (rows.length) body.push(h('div', { class: 'kv-list tt-kv' }, rows));
      if (modern && record) body.push(record);
      var cancelLike = l.variant === 'canceled' || l.variant === 'absence' || l.variant === 'removed';
      if (!cancelLike && l.kind !== 'assist' && l.assistants.length) {
        body.push(detailBlock('Asistence', h('div', { class: 'tt-assist' }, l.assistants.map(function (x) {
          return h('div', { class: 'tt-arow' }, ui.icon('user', 18), h('span', null, x.name || t('Asistent')),
            ui.tag(x.present ? 'Přítomen' : 'Nepřítomen', x.present ? '--ok' : '--text-3'));
        }))));
      }
      if (a.PlannedClasification && !BK.mod('privacy')) {
        body.push(detailBlock('Plánovaná klasifikace', [
          h('p', { class: 'tt-dtext' }, decode(a.PlannedClasification.Description) || t('Plánovaná klasifikace')),
          BK.user.hasModule('Marks') ? ui.button({ label: 'Přejít na klasifikaci', kind: 'tertiary', size: 's', icon: 'chevron-right', onClick: function () { s.close(); BK.go('#/znamky'); } }) : null
        ], 'violet'));
      }
      var hwIds = (a.HomeworkIds || []).slice();
      var hws = [];
      (a.Homeworks || []).forEach(function (x) {
        if (x && x.Id && hwIds.indexOf(x.Id) < 0) hwIds.push(x.Id);
      });
      var hwLink = BK.user.hasModule('Homeworks');
      hwIds.forEach(function (id) {
        var inl = (a.Homeworks || []).filter(function (x) { return x && x.Id === id; })[0];
        var full = ctx.homework[id];
        var text = (full && full.Content) || (inl && inl.Text) || '';
        if (text) hws.push({ id: id, text: text, known: !!full });
      });
      if (hws.length && !BK.mod('privacy')) {
        body.push(detailBlock('Domácí úkol', hws.map(function (x) {
          return h('div', { class: 'tt-hw' },
            HTML_RE.test(x.text) ? ui.html(x.text) : ui.text(decode(x.text)),
            hwLink ? ui.button({ label: 'Otevřít', kind: 'tertiary', size: 's', icon: 'chevron-right', onClick: function () {
              s.close();
              BK.go(x.known ? '#/ukoly?id=' + u.enc(x.id) : '#/ukoly');
            } }) : null);
        }), 'orange'));
      }
      if (a.IsLastRoomLesson && !cancelLike) {
        body.push(h('div', { class: 'tt-lock' }, ui.icon('lock', 20), h('span', null, h('strong', null, t('Poslední hodina')), h('span', null, t('Zamkněte místnost')))));
      }
      if (BK.mod('lessonNotes') && !BK.mod('privacy')) {
        (l.merged || [l]).forEach(function (part) {
          var note = noteFor(part, ctx);
          if (l.merged) body.push(h('h4', null, note.title));
          body.push(noteEditor(note, ctx.redraw));
        });
      }
      var actions = [];
      if (l.subjectId && l.subject) {
        if (canShowUpcoming(l, ctx.cls)) {
          actions.push(ui.button({ label: 'Další termíny', kind: 'tertiary', icon: 'calendar', onClick: function () {
            s.close();
            showUpcoming(l);
          } }));
        }
        actions.push(ui.button({ label: 'Přezdívka a barva', kind: 'tertiary', size: 's', icon: 'palette', onClick: function () {
          customizeSubject(l, ctx.redraw);
        } }));
      }
      if (BK.user.isTeacher() && BK.user.hasModule('classbook') && !ctx.perm && l.kind !== 'assist') {
        actions.push(ui.button({ label: 'Třídní kniha', kind: 'tertiary', size: 's', icon: 'notebook', onClick: function () { s.close(); BK.go('#/trida?date=' + l.day.iso); } }));
      }
      if (actions.length) body.push(h('div', { class: 'tt-dactions' }, actions));
      s.body.replaceChildren(h('div', { class: 'tt-detail-page' + motion }, body));
      s.body.scrollTop = 0;
    }
    show(idx);
  }

  function openClassPicker(cur, onPick) {
    var opts = classOptions();
    if (cur && !opts.some(function (c) { return String(c.Id) === String(cur.Id); })) opts.push(cur);
    var rows = [{ cls: null, label: t('Můj rozvrh') }].concat(opts.map(function (c) {
      return { cls: c, label: t('Rozvrh {cls}', { cls: decode(c.Abbrev || c.Name || c.Id) }), meta: c.Name && decode(c.Name) !== decode(c.Abbrev) ? decode(c.Name) : '' };
    }));
    var list = h('div', { class: 'pick-list' }, rows.map(function (r) {
      var on = (!cur && !r.cls) || (cur && r.cls && String(cur.Id) === String(r.cls.Id));
      return ui.row({
        title: r.label,
        meta: r.meta || undefined,
        icon: r.cls ? 'users' : 'user',
        active: on,
        trailing: on ? ui.icon('check', 20, 'pick-check') : h('span'),
        onClick: function () { s.close(); if (!on) onPick(r.cls); }
      });
    }));
    var code = ui.field({
      label: 'Kód třídy',
      maxlength: 16,
      placeholder: 'Např. 2A',
      onEnter: function () { go(); }
    });
    function go() {
      var v = code.value().trim();
      if (!CLASS_RE.test(v)) {
        code.setError(t('Zadejte platný kód třídy'));
        return;
      }
      s.close();
      onPick({ Id: v, Abbrev: v, Name: '', manual: true });
    }
    var other = h('div', { class: 'tt-other' }, h('div', { class: 'tt-swlabel' }, t('Jiná třída')), code.el,
      ui.button({ label: 'Zobrazit', kind: 'secondary', icon: 'search', onClick: go }));
    var s = ui.sheet({ title: 'Zobrazit rozvrh', cls: 'tt-sheet', content: [list, other] });
  }

  function openSettings(model, currentView, onChange) {
    var tab = ui.select({
      label: 'Výchozí záložka',
      value: BK.setting('timetable.tab', 'this'),
      options: TABS.map(function (x) { return { value: x.id, label: x.label }; }),
      onChange: function (v) { BK.setSetting('timetable.tab', v); }
    });
    var ws = ui.select({
      label: 'Zobrazit rozvrh na další týden od:',
      value: BK.setting('timetable.weekStart', 'monday'),
      options: WEEK_STARTS,
      onChange: function (v) { BK.setSetting('timetable.weekStart', v); onChange('weekStart'); }
    });
    var view = ui.segmented({
      items: [{ id: 'week', label: 'Týden' }, { id: 'day', label: 'Den' }],
      value: currentView,
      onChange: function (v) { BK.setSetting('timetableView', v); onChange('view'); }
    });
    var zoom = ui.slider({
      label: 'Velikost rozvrhu', min: 80, max: 200, step: 10, value: Math.round(Number(BK.setting('timetable.zoom', 1)) * 100) || 100,
      format: function (v) { return v + ' %'; },
      onChange: function (v) { BK.setSetting('timetable.zoom', v / 100); onChange(); }
    });
    var subj = (model && model.subjects ? model.subjects : []).slice().sort(function (a, b) {
      return decode(a.Name).localeCompare(decode(b.Name), 'cs');
    });
    var subjList = h('div', { class: 'pick-list tt-subjlist' });
    function fillSubjects() {
      subjList.textContent = '';
      subj.forEach(function (x) {
        var nick = subjectNick(x.Id);
        var color = subjectColor(x.Id);
        subjList.appendChild(ui.row({
          title: decode(x.Name || x.Abbrev),
          meta: nick ? t('Přezdívka: {nick}', { nick: nick }) : decode(x.Abbrev),
          lead: h('span', { class: 'tt-sdot' + (color ? '' : ' none'), style: color ? { background: color } : null }),
          onClick: function () { editSubject(x.Id, decode(x.Name || x.Abbrev), function () { fillSubjects(); onChange(); }); }
        }));
      });
    }
    fillSubjects();
    ui.sheet({
      title: 'Nastavení rozvrhu',
      cls: 'tt-sheet',
      content: [
        h('div', { class: 'tt-setgroup' }, tab.el, ws.el),
        h('div', { class: 'tt-swlabel' }, t('Zobrazení')), view.el,
        h('div', { class: 'tt-setgroup' }, zoom.el),
        subj.length ? h('div', { class: 'tt-swlabel' }, t('Přezdívky a barvy předmětů')) : null,
        subj.length ? subjList : null
      ]
    });
  }

  function locked() {
    return !!BK.user.data && !BK.user.hasModule('Timetable');
  }

  function resolveClass(id) {
    if (!id) return null;
    var found = classOptions().filter(function (c) { return String(c.Id) === id; })[0];
    if (found) return found;
    if (CLASS_RE.test(id)) return { Id: id, Abbrev: id, Name: '', manual: true };
    return null;
  }

  function render(el, params, query) {
    query = query || {};
    if (locked()) {
      el.appendChild(ui.empty('lock', t('Tato funkce není pro váš účet dostupná.')));
      return;
    }
    var route = BK.router.current();
    var entry = route && route.state;
    var today = u.isoDate();
    var saved = entry && entry.timetable;
    var state = {
      tab: BK.setting('timetable.tab', 'this'),
      cls: null,
      calMonday: baseMonday(),
      calDefault: true,
      view: BK.setting('timetableView', 'week') === 'day' ? 'day' : 'week',
      day: null,
      cycle: '',
      highlight: null
    };
    if (TABS.map(function (x) { return x.id; }).indexOf(state.tab) < 0) state.tab = 'this';
    if (query.tab && /^(this|next|perm|cal)$/.test(query.tab)) state.tab = query.tab;
    if (query.view === 'day' || query.view === 'week') state.view = query.view;
    var pendingHour = null;
    if (query.date && /^\d{4}-\d{2}-\d{2}$/.test(query.date) && u.isoDate(u.parseDay(query.date)) === query.date) {
      var qd = u.parseDay(query.date);
      var qm = u.mondayOf(qd);
      var bm = baseMonday();
      if (qm.getTime() === bm.getTime()) state.tab = 'this';
      else if (qm.getTime() === u.addDays(bm, 7).getTime()) state.tab = 'next';
      else {
        state.tab = 'cal';
        state.calMonday = qm;
        state.calDefault = false;
      }
      state.highlight = u.isoDate(qd);
      state.day = u.isoDate(qd);
      if (query.hour != null && !query['class']) pendingHour = String(query.hour);
    }
    var pendingClass = query['class'] ? String(query['class']) : null;
    var savedGrid = null;
    if (saved && saved.today === today) {
      state.tab = saved.tab;
      state.view = saved.view;
      state.day = saved.day;
      state.cycle = saved.cycle;
      state.highlight = null;
      state.calMonday = u.parseDay(saved.monday);
      state.calDefault = saved.calDefault;
      pendingClass = saved.classId;
      pendingHour = saved.pendingHour;
      savedGrid = saved.grid;
    }
    if (pendingClass) {
      state.cls = resolveClass(pendingClass);
      if (BK.user.data) pendingClass = null;
    }

    var modern = document.documentElement.dataset.ui === 'modern';
    var locale = BK.lang === 'en' ? 'en-GB' : BK.lang || 'cs';
    var dateRange = modern && new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
    var gen = 0;
    var cur = { spec: null, body: null };
    var last = { data: null, model: null, meta: null };
    var homework = {};
    var hwStarted = false;
    var hwBody = null;
    var cycleInfo = null;
    var cycleAsked = false;
    var dead = false;
    var timer = null;
    var zoom = Math.min(2, Math.max(0.8, Number(BK.setting('timetable.zoom', 1)) || 1));

    var bar = h('div', { class: 'tt-bar' });
    var week = h('div', { class: 'tt-week' });
    var compact = BK.mod('compact');
    var body = h('div', { class: 'tt-body' + (compact ? ' tt-compact' : '') });
    var clock = BK.mod('countdown') ? h('span', { class: 'tt-countdown', role: 'timer' }) : null;
    el.appendChild(bar);
    var links = [];
    function tool(id, label) {
      if (BK.mod(id)) links.push(ui.row({ href: '#/mods/' + id, title: t(label) }));
    }
    tool('nextBySubject', 'Další hodiny podle předmětu');
    tool('betterSubstitutions', 'Změny rozvrhu');
    tool('freeRoomFinder', 'Odhad volných místností');
    tool('cleanShare', 'Sdílet rozvrh');
    tool('catchUp', 'Dohnat učivo');
    tool('calendarExport', 'Export do kalendáře');
    if (!BK.mod('privacy')) tool('lessonNotes', 'Moje poznámky');
    el.append(week, body);

    var tabs = ui.tabs({ items: TABS, value: state.tab, swipe: el, onChange: function (id) {
      state.tab = id;
      state.day = state.highlight = null;
      load();
    } });
    ui.setTabs(tabs.el);

    function setActions() {
      ui.setActions([
        { icon: state.view === 'day' ? 'layout-board' : 'layout-list', label: state.view === 'day' ? 'Týdenní rozvrh' : 'Denní rozvrh', onClick: function () {
          state.view = state.view === 'day' ? 'week' : 'day';
          BK.setSetting('timetableView', state.view);
          setActions();
          if (window.scrollY) window.scrollTo(0, 0);
          draw(null, state.view === 'day' ? ' bk-next' : ' bk-prev');
        } },
        { icon: 'adjustments', label: 'Nastavení rozvrhu', onClick: function () {
          openSettings(last.model, state.view, function (key) {
            zoom = Math.min(2, Math.max(0.8, Number(BK.setting('timetable.zoom', 1)) || 1));
            if (key === 'view') {
              state.view = BK.setting('timetableView', 'week');
              setActions();
            }
            if (key === 'weekStart') {
              if (state.calDefault) state.calMonday = baseMonday();
              if (state.tab !== 'perm') {
                state.day = state.highlight = null;
                load();
                return;
              }
            }
            draw();
          });
        } }
      ]);
    }
    setActions();

    function drawBar() {
      bar.textContent = '';
      var role = BK.user.role();
      var picker = !!BK.user.data && BK.user.hasModule('Timetable') && (teacherClasses().length > 0 || role === 'student' || role === 'parent');
      if (picker || state.cls) {
        var label = state.cls ? t('Rozvrh {cls}', { cls: decode(state.cls.Abbrev || state.cls.Name) }) : t('Můj rozvrh');
        var b = h('button', { type: 'button', class: 'tt-clsbtn' + (state.cls ? ' on' : ''), onclick: function () {
          openClassPicker(state.cls, function (c) {
            state.cls = c;
            state.cycle = '';
            ui.setSubtitle(c ? decode(c.Name || c.Abbrev) : undefined);
            drawBar();
            load();
          });
        } }, modern ? null : ui.icon(state.cls ? 'users' : 'user', 18), h('span', null, label), picker ? ui.icon('chevron-down', 18) : null);
        if (!picker) b.disabled = true;
        bar.appendChild(b);
        if (state.cls) {
          bar.appendChild(ui.iconButton('x', 'Můj rozvrh', function () {
            state.cls = null;
            state.cycle = '';
            ui.setSubtitle(undefined);
            drawBar();
            load();
          }, 'tt-clsx'));
        }
      }
      bar.appendChild(h('span', { class: 'grow' }));
      bar.appendChild(modern
        ? ui.iconButton('info-circle', 'Legenda', openLegend)
        : ui.button({ label: 'Legenda', kind: 'tertiary', size: 's', icon: 'info-circle', onClick: openLegend }));
      if (links.length) bar.appendChild(ui.iconButton('dots-vertical', 'Nástroje', function () {
        ui.sheet({ title: 'Nástroje', content: h('div', { class: 'pick-list tt-tools' }, links) });
      }));
    }

    function weekMonday() {
      return state.tab === 'next' ? u.addDays(baseMonday(), 7) : state.tab === 'cal' ? state.calMonday : baseMonday();
    }

    function spec() {
      var c = state.cls;
      if (state.tab === 'perm') return c ? BK.Q.classPermanent(c.Id) : BK.Q.permanent;
      var mon = weekMonday();
      return c ? BK.Q.classTimetable(c.Id, mon) : BK.Q.timetable(mon);
    }

    function weekRange(model) {
      var ds = model.days.filter(function (d) { return d.date; });
      if (!ds.length) return '';
      var a = ds[0].date;
      var b = ds[ds.length - 1].date;
      if (dateRange && dateRange.formatRange) {
        if (a.getFullYear() === b.getFullYear() && a.getFullYear() === new Date().getFullYear()) return dateRange.formatRange(a, b);
        return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).formatRange(a, b);
      }
      return u.fmtDate(a, false) + ' - ' + u.fmtDate(b, true);
    }

    function selectDate(date) {
      var mon = u.mondayOf(date);
      var previous = weekMonday();
      var sameWeek = u.sameDay(mon, previous);
      var motion = stepMotion(sameWeek && state.day ? date - u.parseDay(state.day) : mon - previous);
      var base = baseMonday();
      state.tab = !modern ? 'cal' : u.sameDay(mon, base) ? 'this' : u.sameDay(mon, u.addDays(base, 7)) ? 'next' : 'cal';
      tabs.set(state.tab);
      state.calMonday = mon;
      state.calDefault = false;
      state.day = state.highlight = u.isoDate(date);
      if (window.scrollY) window.scrollTo(0, 0);
      if (state.day !== query.date) pendingHour = null;
      if (sameWeek && last.model) draw(last.model, motion);
      else load(motion);
    }

    function drawWeek(model) {
      var focus = week.contains(document.activeElement) ? Array.prototype.indexOf.call(week.querySelectorAll('button'), document.activeElement) : -1;
      week.textContent = '';
      week.className = 'tt-week';
      if (state.tab === 'cal' || (modern && state.tab !== 'perm')) {
        week.classList.add('cal');
        var mon = weekMonday();
        var selected = state.day ? u.parseDay(state.day) : u.today();
        if (!u.sameDay(u.mondayOf(selected), mon)) selected = mon;
        var label = (model && weekRange(model)) || u.fmtDate(mon, false) + ' - ' + u.fmtDate(u.addDays(mon, 6), true);
        var picker = h('input', { type: 'date', class: 'tt-datein', tabindex: '-1', 'aria-label': t('Vyberte datum'), value: u.isoDate(selected) });
        picker.addEventListener('change', function () {
          if (picker.value) selectDate(u.parseDay(picker.value));
        });
        var cycle = model && model.cycleName;
        var pickBtn = h('button', { type: 'button', class: 'tt-calbtn',
          'aria-label': t('Vyberte datum') + ': ' + label + (cycle ? ', ' + cycle : ''), onclick: function () {
          try {
            if (picker.showPicker) picker.showPicker();
            else picker.click();
          } catch (e) { picker.click(); }
        } }, modern ? null : ui.icon('calendar', 20), h('span', null, label), modern ? ui.icon('chevron-down', 17) : null,
        cycle ? h('span', { class: 'tt-cycle' }, cycle) : null);
        var mid = h('span', { class: 'tt-calmid' }, pickBtn, picker);
        var prev = ui.iconButton('chevron-left', 'Minulý týden', function () { selectDate(u.addDays(selected, -7)); });
        week.append(modern ? mid : prev, modern ? prev : mid,
          ui.iconButton('chevron-right', 'Příští týden', function () { selectDate(u.addDays(selected, 7)); }));
        var control = focus >= 0 && week.querySelectorAll('button')[focus];
        if (control) control.focus({ preventScroll: true });
        return;
      }
      if (!model) return;
      if (state.tab === 'perm') {
        if (model.cycles.length > 1) {
          var chips = h('div', { class: 'chips tt-chips' });
          chips.appendChild(ui.chip({ label: 'Všechny týdny', selected: !state.cycle, onClick: function () { state.cycle = ''; draw(); } }));
          model.cycles.forEach(function (c) {
            chips.appendChild(ui.chip({ label: decode(c.Name || c.Abbrev), selected: state.cycle === c.Id, onClick: function () { state.cycle = c.Id; draw(); } }));
          });
          week.appendChild(chips);
          var active = chips.querySelector('.on');
          if (active) {
            if (focus >= 0) active.focus({ preventScroll: true });
            chips.scrollLeft = active.offsetLeft - (chips.clientWidth - active.offsetWidth) / 2;
          }
        }
        return;
      }
      week.append(h('span', { class: 'tt-range' }, ui.icon('calendar', 16), weekRange(model)), model.cycleName ? h('span', { class: 'tt-cycle' }, model.cycleName) : null);
    }

    function pickDay(model) {
      if (state.day && (state.tab !== 'perm' || model.days.some(function (d) { return d.iso === state.day; }))) return state.day;
      var td = model.days.filter(function (d) { return d.today; })[0];
      if (td) return td.iso;
      var withLessons = model.days.filter(function (d) { return d.cells && d.cells.length; })[0];
      return (withLessons || model.days[0] || {}).iso || null;
    }

    function lessonClick(l) {
      function open() {
        var list = last.model.lessons;
        var i = list.indexOf(l);
        if (i >= 0) openDetail(list, i, { perm: state.tab === 'perm', cls: state.cls, homework: homework, redraw: draw });
      }
      return BK.doubleTap ? BK.doubleTap('lesson', open, {
        upcoming: canShowUpcoming(l, state.cls) ? function () { showUpcoming(l); } : null,
        customize: l.subjectId && l.subject ? function () { customizeSubject(l, draw); } : null
      }) : open;
    }

    function openLinked(final) {
      if (pendingHour === null || !last.model) return;
      var found = last.model.linkedLesson(query.date, pendingHour, query.atom);
      if (!found && !final) return;
      pendingHour = null;
      if (found) openDetail(found.list, found.index, { perm: false, homework: homework, redraw: draw });
      else ui.toast(t('Hodina už v rozvrhu není.'));
    }

    function attachZoom(scroll, grid) {
      var d0 = 0;
      var z0 = zoom;
      var anchor, offset;
      function dist(e) {
        var a = e.touches[0];
        var b = e.touches[1];
        return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      }
      scroll.addEventListener('touchstart', function (e) {
        if (e.touches.length === 2) {
          d0 = dist(e);
          z0 = zoom;
          var edge = grid.querySelector('.tt-corner').getBoundingClientRect().right;
          offset = Math.max(0, (e.touches[0].clientX + e.touches[1].clientX) / 2 - edge);
          anchor = (scroll.scrollLeft + offset) / z0;
        }
      }, { passive: true });
      function applyZoom(value) {
        zoom = value;
        grid.style.setProperty('--z', zoom.toFixed(3));
        grid.classList.toggle('roomy', zoom > 1.3 || window.innerWidth >= 600);
        scroll.scrollLeft = anchor * zoom - offset;
      }
      scroll.addEventListener('touchmove', function (e) {
        if (e.touches.length !== 2 || !d0) return;
        applyZoom(Math.min(2, Math.max(0.8, z0 * dist(e) / d0)));
      }, { passive: true });
      function finish(e) {
        if (d0 && e.touches.length < 2) {
          d0 = 0;
          BK.setSetting('timetable.zoom', Math.round(zoom * 100) / 100);
        }
      }
      scroll.addEventListener('touchend', finish);
      scroll.addEventListener('touchcancel', function () {
        if (d0) applyZoom(z0);
        d0 = 0;
      });
    }

    function fit() {
      if (dead || !el.isConnected) return;
      var frame = body.querySelector('.tt-frame');
      var target = frame || (!modern && body.querySelector('.tt-daylist'));
      if (!target) return;
      var top = target.getBoundingClientRect().top + window.scrollY;
      var bottom = parseFloat(getComputedStyle(el.parentElement).paddingBottom);
      var availH = Math.max(0, window.innerHeight - top - bottom);
      if (!frame) {
        target.style.setProperty('--fill', Math.floor(availH) + 'px');
        return;
      }
      var grid = frame.querySelector('.tt-grid');
      var head = grid && grid.querySelector('.tt-headtrack');
      if (!head) return;
      var n = parseFloat(grid.style.getPropertyValue('--n')) || 1;
      var days = grid.querySelectorAll('.tt-dh').length || 1;
      var dayw = grid.querySelector('.tt-corner').offsetWidth;
      var available = grid.parentElement.clientWidth - dayw;
      var style = getComputedStyle(grid);
      var scale = parseFloat(style.getPropertyValue('--fs')) || 1;
      var unit = parseFloat(grid.style.getPropertyValue('--unit')) || 1;
      var min = (parseFloat(style.getPropertyValue('--min-col')) || (compact ? 66 : MIN_COL)) * Math.max(1, scale) * unit;
      var visible = Math.max(1, Math.min(n, Math.floor(available / min)));
      var col = Math.max(min, available / visible);
      if (visible === 1 && n > 1) col = Math.min(col, 1.2 * min);
      var row = Math.max(MIN_ROW, Math.floor((availH - 2 - head.offsetHeight - days) / days));
      if (modern) frame.style.setProperty('--tt-height', Math.floor(availH - (frame.offsetHeight - frame.clientHeight)) + 'px');
      grid.style.setProperty('--fc', col + 'px');
      grid.style.setProperty('--fr', row + 'px');
      var boost = Math.min(1.2, col / min);
      if (modern) boost = Math.min(boost, row / (68 * scale));
      grid.style.setProperty('--tzf', Math.max(1, boost).toFixed(3));
    }

    var fitRaf = 0;
    function onResize() {
      cancelAnimationFrame(fitRaf);
      fitRaf = requestAnimationFrame(fit);
    }
    window.addEventListener('resize', onResize);
    BK.events.on('insets', onResize);
    BK.events.on('freshness', onResize);

    function currentModel() {
      var perm = state.tab === 'perm';
      return build(last.data, { perm: perm, cycle: perm ? state.cycle : '', cls: state.cls, nowMin: nowMinutes(), cycleInfo: cycleInfo, countdown: !!clock });
    }

    function updateClock(model) {
      var c = model.countdown;
      if (!c || (state.view === 'day' && c.lesson.day.iso !== state.day)) {
        clock.textContent = '';
        return;
      }
      var label = (c.lesson.firstRoom ? c.lesson.firstRoom + ' · ' : '') + subjectName(c.lesson);
      clock.textContent = label + ' · ' + t(c.ongoing ? 'Zbývá {n} min' : 'Začíná za {n} min', { n: Math.ceil(c.at - model.nowMin) });
    }

    function selectDay(iso) {
      if (state.day === iso) return;
      pendingHour = null;
      var motion = stepMotion(u.parseDay(iso) - u.parseDay(state.day));
      state.day = iso;
      if (window.scrollY) window.scrollTo(0, 0);
      draw(last.model, motion);
    }

    var gridReady = false;
    function draw(model, motion) {
      motion = motion || '';
      if (!last.data) return;
      var perm = state.tab === 'perm';
      model = model || currentModel();
      last.model = model;
      if (state.view === 'day') state.day = pickDay(model);
      drawWeek(model);
      var keep = body.querySelector('.tt-scroll');
      var oldStrip = body.querySelector('.tt-strip');
      var stripLeft = oldStrip && oldStrip.scrollLeft;
      var focusDay = oldStrip && oldStrip.contains(document.activeElement);
      // a cache refresh can replace the grid before its first frame
      var ratio = keep && gridReady ? zoom / parseFloat(keep.firstElementChild.style.getPropertyValue('--z')) : 0;
      if (state.view === 'day') savedGrid = null;
      else if (ratio) savedGrid = { left: keep.scrollLeft * ratio, top: keep.scrollTop * ratio };
      gridReady = false;
      body.textContent = '';
      if (model.empty) {
        var empty = ui.empty('calendar', t('Rozvrh je prázdný'));
        if (motion) empty.classList.add(motion.trim());
        body.appendChild(empty);
        return;
      }
      if (clock && !perm) updateClock(model);
      if (state.view === 'day') {
        state.highlight = null;
        var strip = h('div', { class: 'tt-strip' });
        model.days.forEach(function (d) {
          strip.appendChild(h('button', {
            type: 'button',
            class: 'tt-sday' + (d.iso === state.day ? ' on' : '') + (d.today ? ' today' : '') + (d.free ? ' free' : ''),
            'aria-pressed': String(d.iso === state.day),
            'aria-current': d.today ? 'date' : null,
            'aria-label': (perm ? u.fmtWeekday(d.date, true) : u.fmtDay(d.date)) + (d.changed && !perm ? ', ' + t('Změny rozvrhu') : ''),
            onclick: function () { selectDay(d.iso); }
          }, h('span', { class: 'tt-sdn' }, u.fmtWeekday(d.date)), perm ? null : h('span', { class: 'tt-sdd' }, modern ? d.date.getDate() : u.fmtDate(d.date, false)),
          d.changed && !perm ? h('span', { class: 'tt-sdot2' }) : null));
        });
        var list = renderDayList(model, { day: state.day, perm: perm, modern: modern, lessonClick: lessonClick, motion: motion });
        if (clock && !perm) list.querySelector('.tt-dayhead').appendChild(clock);
        var dayWrap = h('div', { class: 'tt-dayview no-swipe' }, strip, list);
        ui.swipe(list, function (dir) {
          var i = dir > 0 ? 0 : model.days.length - 1;
          while (model.days[i] && (dir > 0 ? model.days[i].iso <= state.day : model.days[i].iso >= state.day)) i += dir;
          if (model.days[i]) selectDay(model.days[i].iso);
          else if (modern && !perm) selectDate(u.addDays(model.days[dir > 0 ? 0 : model.days.length - 1].date, dir * 7));
        });
        body.appendChild(dayWrap);
        var active = strip.querySelector('.on');
        if (oldStrip && !motion) strip.scrollLeft = stripLeft;
        else if (active) strip.scrollLeft = active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
        if (focusDay && active) active.focus({ preventScroll: true });
        if (!modern) {
          fit();
          requestAnimationFrame(fit);
        }
        return;
      }
      if (clock && !perm) body.appendChild(clock);
      var grid = renderGrid(model, { perm: perm, modern: modern, lessonClick: lessonClick, onDay: modern ? function (iso) {
        state.day = iso;
        state.view = 'day';
        setActions();
        if (window.scrollY) window.scrollTo(0, 0);
        draw(model, ' bk-next');
        body.querySelector('.tt-sday.on').focus({ preventScroll: true });
      } : null });
      grid.style.setProperty('--z', zoom.toFixed(3));
      if (zoom > 1.3 || window.innerWidth >= 600) grid.classList.add('roomy');
      var scroll = h('div', { class: 'tt-scroll no-swipe' + (BK.ios ? ' no-ptr' : '') }, grid);
      body.appendChild(h('div', { class: 'tt-frame' + motion }, scroll));
      attachZoom(scroll, grid);
      fit();
      if (state.highlight) {
        var hl = state.highlight;
        state.highlight = null;
        Array.prototype.forEach.call(grid.querySelectorAll('[data-iso="' + hl + '"]'), function (n) { n.classList.add('hl'); });
      }
      requestAnimationFrame(function () {
        if (!scroll.isConnected) return;
        fit();
        // wait for the toolbar observer to set the grid viewport
        if (modern) requestAnimationFrame(positionGrid);
        else positionGrid();
      });
      function positionGrid() {
        if (!scroll.isConnected) return;
        gridReady = true;
        var position = savedGrid;
        savedGrid = null;
        var cell = model.nowCol && grid.querySelector('.tt-daytrack.today .tt-card.ongoing');
        if (position) {
          scroll.scrollLeft = position.left;
          scroll.scrollTop = position.top;
        }
        // scrollIntoView also scrolls the week controls under the app bar
        if (modern && (!position || hl)) {
          var target = cell && (!state.day || state.day === today) ? cell :
            state.day && grid.querySelector('.tt-daytrack[data-iso="' + state.day + '"]');
          if (target) {
            var bounds = scroll.getBoundingClientRect();
            var top = bounds.top + grid.querySelector('.tt-headtrack').offsetHeight;
            var rect = target.getBoundingClientRect();
            if (rect.top < top || rect.bottom > bounds.top + scroll.clientHeight) scroll.scrollTop += rect.top - top;
          }
        }
        if (position || !model.nowCol) return;
        if (scroll.scrollWidth <= scroll.clientWidth) return;
        var line = grid.querySelector('.tt-nowline');
        var today = grid.querySelectorAll('.tt-daytrack.today .tt-card');
        var lastCard = today[today.length - 1];
        if (lastCard && lastCard.getBoundingClientRect().right < line.getBoundingClientRect().right) return;
        var periods = grid.querySelectorAll('.tt-hh, .tt-tl');
        var x = cell ? cell.parentElement.offsetLeft : line.offsetWidth;
        var i = periods.length - 1;
        while (i > 0 && periods[i].offsetLeft > x) i--;
        var current = cell ? cell.parentElement : periods[i];
        if (!current) return;
        var available = scroll.clientWidth - grid.querySelector('.tt-corner').offsetWidth;
        var prev = periods[i - 1];
        scroll.scrollLeft = prev && current.offsetLeft + current.offsetWidth - prev.offsetLeft <= available + 1
          ? prev.offsetLeft : current.offsetLeft;
      }
    }

    function tickKey(model) {
      if (!model) return '';
      var parts = [state.view === 'week' && model.nowCol ? model.nowCol.idx : 'x'];
      model.lessons.forEach(function (l) { if (l.ongoing) parts.push(l.day.iso + l.col); });
      return parts.join('|');
    }

    function rollover() {
      var date = u.isoDate();
      if (today === date) return false;
      if (state.tab === 'this' && state.day === today) state.day = null;
      today = date;
      if (state.calDefault) state.calMonday = baseMonday();
      if (state.tab === 'perm') return false;
      if (cur.spec.path !== spec().path) {
        state.day = state.highlight = null;
        load();
        return true;
      }
      draw();
      return false;
    }

    function tick() {
      if (dead) return;
      timer = setTimeout(tick, clock ? 60000 - Date.now() % 60000 : 30000);
      if (rollover() || !last.data || state.tab === 'perm') return;
      var m = currentModel();
      if (tickKey(m) === tickKey(last.model)) {
        if (clock) updateClock(m);
        if (state.view === 'week' && m.nowCol) markTime(body.querySelector('.tt-headtrack'), m);
        return;
      }
      var focus = document.activeElement;
      var index = body.contains(focus) || week.contains(focus) ? Array.prototype.indexOf.call(el.querySelectorAll('button, input'), focus) : -1;
      draw(m);
      var replacement = index >= 0 && el.querySelectorAll('button, input')[index];
      if (replacement) replacement.focus({ preventScroll: true });
    }

    function learnClasses(data) {
      var list = Array.isArray(data.Classes) ? data.Classes : [];
      if (!state.cls) {
        rememberClasses(list);
        return;
      }
      var hit = list.filter(function (c) { return c && String(c.Id) === String(state.cls.Id); })[0];
      if (!hit && list.length === 1) hit = list[0];
      if (!hit) return;
      var fresh = { Id: String(state.cls.Id), Abbrev: decode(hit.Abbrev || state.cls.Abbrev), Name: decode(hit.Name || '') };
      if (fresh.Abbrev !== decode(state.cls.Abbrev) || fresh.Name !== decode(state.cls.Name || '')) {
        state.cls = fresh;
        ui.setSubtitle(fresh.Name || fresh.Abbrev);
        drawBar();
      }
      if (!teacherClasses().some(function (c) { return String(c.Id) === fresh.Id; })) rememberClasses([fresh]);
    }

    function fail(err, my) {
      if (my !== gen) return;
      var had = !!last.data;
      BK.events.emit('freshness', { error: err, loading: false, stale: had });
      if (had) {
        if (!err.bridge) ui.toast(ui.errorText(err));
        return;
      }
      body.textContent = '';
      if (state.cls && err && (err.status === 404 || err.status === 400)) {
        body.appendChild(h('div', { class: 'tt-missing' },
          ui.empty('users', t('Rozvrh třídy {cls} se nepodařilo najít.', { cls: decode(state.cls.Abbrev || state.cls.Id) })),
          ui.button({ label: 'Můj rozvrh', kind: 'secondary', icon: 'user', onClick: function () {
            state.cls = null;
            state.cycle = '';
            ui.setSubtitle(undefined);
            drawBar();
            load();
          } })));
        return;
      }
      body.appendChild(err && err.offline ? ui.offlineState(function () { load(); }) : ui.errorState(err, function () { load(); }));
    }

    function apply(r, my) {
      if (my !== gen || !r) return;
      if (cur.body !== null && r.body === cur.body) return;
      cur.body = r.body;
      last.data = r.data && typeof r.data === 'object' ? r.data : {};
      last.meta = r;
      try {
        learnClasses(last.data);
        draw(null, cur.motion);
        cur.motion = '';
      } catch (e) {
        console.error(e);
        body.textContent = '';
        body.appendChild(ui.errorState(e));
      }
      askCycles();
    }

    function fetchNow(my, force) {
      var sp = cur.spec;
      if (!sp) return Promise.resolve();
      BK.events.emit('freshness', { loading: true });
      return BK.api.fetch(sp).then(function (r) {
        if (my !== gen) return;
        apply(r, my);
        openLinked(true);
        var off = !!(r.offline || r.fromCache);
        BK.events.emit('freshness', { ts: r.ts, offline: off, serverDown: off && navigator.onLine !== false, loading: false, force: !!force });
      }, function (err) { fail(err, my); });
    }

    function load(motion) {
      if (gen) {
        savedGrid = null;
        if (state.day !== query.date || state.cls) pendingHour = null;
      }
      var my = ++gen;
      cur = { spec: spec(), body: null, motion: motion };
      last.data = null;
      last.model = null;
      drawWeek(null);
      body.textContent = '';
      body.appendChild(h('div', { class: 'tt-skel', 'aria-busy': 'true', 'aria-label': t('Načítám') },
        h('span', { class: 'skel line w60' }), h('span', { class: 'skel tt-skelgrid' })));
      var sp = cur.spec;
      return BK.api.peek(sp.method, sp.path, sp.body).then(function (p) {
        if (my !== gen) return;
        if (p) {
          apply(p, my);
          openLinked(false);
          BK.events.emit('freshness', { ts: p.ts, loading: true });
        }
        return fetchNow(my, false);
      });
    }

    function loadHomework(force) {
      if (!hwStarted) return Promise.resolve();
      var q = BK.Q.homeworks();
      function take(r) {
        if (dead || !r || r.body === hwBody) return;
        hwBody = r.body;
        homework = {};
        ((r.data && r.data.Homeworks) || []).forEach(function (x) { if (x && x.ID) homework[x.ID] = x; });
      }
      var first = force ? Promise.resolve(null) : BK.api.peek(q.method, q.path, q.body);
      return first.then(function (p) {
        take(p);
        return BK.api.fetch(q).then(take, function () {});
      });
    }

    function startHomework() {
      if (hwStarted || !BK.user.data || !BK.user.hasModule('Homeworks')) return;
      hwStarted = true;
      loadHomework(false);
    }

    function apiVersion() {
      if (BK.profile && BK.profile.apiVersion) return Promise.resolve(BK.profile.apiVersion);
      var q = BK.Q.apiInfo;
      return BK.api.peek(q.method, q.path, q.body).then(function (r) {
        if (r && r.data && r.data.ApiVersion) return r.data.ApiVersion;
        return BK.api.fetch(q).then(function (x) { return x && x.data && x.data.ApiVersion; }, function () { return null; });
      });
    }

    function askCycles() {
      if (cycleAsked || state.tab === 'perm' || !last.model || last.model.cycleName || last.model.cycles.length < 2) return;
      cycleAsked = true;
      apiVersion().then(function (v) {
        if (dead || !versionAtLeast(v, '3.50.0')) return;
        var q = BK.Q.substitutionCycles;
        function take(r) {
          if (dead || !r || !r.data || !Array.isArray(r.data.CyclesInfo)) return;
          cycleInfo = r.data.CyclesInfo;
          if (last.data) draw();
        }
        return BK.api.peek(q.method, q.path, q.body).then(function (p) {
          take(p);
          return BK.api.fetch(q).then(take, function () {});
        });
      }).catch(function () {});
    }

    function onSetting(e) {
      if (e && e.key === 'subjects' && last.data) draw();
    }

    function onRefresh() {
      loadHomework(true);
      if (!rollover()) fetchNow(gen, true);
    }

    function onUser(d) {
      if (!d || dead) return;
      if (locked()) {
        gen++;
        ui.setTabs(null);
        ui.setActions([]);
        el.textContent = '';
        el.appendChild(ui.empty('lock', t('Tato funkce není pro váš účet dostupná.')));
        return;
      }
      startHomework();
      var reload = false;
      if (pendingClass) {
        var c = resolveClass(pendingClass);
        pendingClass = null;
        var was = state.cls ? String(state.cls.Id) : null;
        var now = c ? String(c.Id) : null;
        if (was !== now || (c && state.cls && c.Abbrev !== state.cls.Abbrev)) {
          reload = was !== now;
          state.cls = c;
          ui.setSubtitle(c ? decode(c.Name || c.Abbrev) : undefined);
        }
      }
      drawBar();
      if (reload) load();
      else if (last.data) draw();
    }

    BK.events.on('setting', onSetting);
    BK.events.on('refresh', onRefresh);
    BK.events.on('user', onUser);

    if (state.cls) ui.setSubtitle(decode(state.cls.Name || state.cls.Abbrev));
    drawBar();
    load();
    startHomework();
    tick();

    return function cleanup() {
      if (entry) {
        var grid = gridReady && body.querySelector('.tt-scroll');
        entry.timetable = {
          today: today, tab: state.tab, view: state.view, day: state.day, cycle: state.cycle,
          monday: u.isoDate(state.calMonday), calDefault: state.calDefault,
          classId: state.cls ? String(state.cls.Id) : pendingClass, pendingHour: pendingHour,
          grid: grid ? { left: grid.scrollLeft, top: grid.scrollTop } : savedGrid
        };
      }
      dead = true;
      gen++;
      clearTimeout(timer);
      cancelAnimationFrame(fitRaf);
      window.removeEventListener('resize', onResize);
      BK.events.off('insets', onResize);
      BK.events.off('freshness', onResize);
      BK.events.off('setting', onSetting);
      BK.events.off('refresh', onRefresh);
      BK.events.off('user', onUser);
    };
  }

  function roomFinder(el) {
    if (!BK.user.hasModule('Timetable')) {
      el.appendChild(ui.empty('lock', t('Tato funkce není pro váš účet dostupná.')));
      return;
    }
    var token = BK.router.token(), session = BK.session, gen = 0;
    var date = u.isoDate(), cls = null, period;
    var result = h('div', { class: 'tt-setgroup', 'aria-live': 'polite' });
    var picker = ui.dateField({ label: 'Datum', value: date, onChange: function (v) {
      date = v;
      load();
    } });
    el.appendChild(picker.el);
    var classes = BK.mod('privacy') ? [] : classOptions();
    if (classes.length) {
      el.appendChild(ui.select({ label: 'Porovnat i s třídou', value: null,
        options: [{ label: 'Pouze můj rozvrh', value: null }].concat(classes.map(function (c) {
          return { label: decode(c.Abbrev || c.Name || c.Id), value: c };
        })),
        onChange: function (v) { cls = v; load(); }
      }).el);
    }
    el.appendChild(result);
    function current() {
      return token === BK.router.token() && session === BK.session && BK.mod('freeRoomFinder');
    }
    function load() {
      var id = ++gen;
      if (!current()) return;
      if (!date) { result.textContent = t('Vyberte datum'); return; }
      result.replaceChildren(ui.skeleton('list'));
      // Only request the signed-in timetable and, on explicit selection, one class.
      var specs = [BK.Q.timetable(date)];
      if (cls) specs.push(BK.Q.classTimetable(cls.Id, date));
      Promise.all(specs.map(function (s) { return BK.api.fetch(s); })).then(function (responses) {
        if (!current() || id !== gen) return;
        var rooms = new Map(), periods = new Map(), occupancy = [], sources = [];
        for (var i = 0; i < responses.length; i++) {
          var r = responses[i], tt = r.data || {};
          var day = (tt.Days || []).find(function (d) { return u.sameDay(d.Date, date); });
          if (!day || !Array.isArray(day.Atoms)) {
            result.textContent = t('Rozvrh pro tento den není k dispozici.');
            return;
          }
          if (FREE_DAYS[day.DayType]) { result.textContent = t('Volno'); return; }
          var hours = index(tt.Hours);
          (tt.Hours || []).forEach(function (hr) {
            var start = lessonStart({}, hr), dur = lessonDur({}, hr, start);
            if (start == null || !dur) return;
            var value = start + ':' + dur;
            periods.set(value, { value: value, start: start, end: start + dur,
              label: t('Hodina {n}', { n: hr.Caption != null ? hr.Caption : hr.Id }) + ' · ' + timeRange(start, dur, hr) });
          });
          (tt.Rooms || []).forEach(function (room) {
            if (room.Id != null && (room.Abbrev || room.Name)) rooms.set(String(room.Id), decode(room.Abbrev || room.Name));
          });
          day.Atoms.concat(day.AssistanceAtoms || []).forEach(function (a) {
            if (a.RoomId == null || (a.Change && STRUCK[CHANGE_VARIANT[a.Change.ChangeType]])) return;
            // A released pupil does not free the room for the rest of the class.
            var hr = hours[a.HourId];
            var start = lessonStart(a, hr), dur = lessonDur(a, hr, start);
            occupancy.push({ room: String(a.RoomId), start: start, end: start + dur, unknown: start == null || !dur });
          });
          var source = i ? t('Rozvrh {cls}', { cls: decode(cls.Abbrev || cls.Name || cls.Id) }) : t('Můj rozvrh');
          sources.push(ui.row({ title: source, meta: [r.fromCache || r.offline ? t('Uložená data') : '', u.fmtDateTime(r.ts)].filter(Boolean).join(' · '),
            href: '#/rozvrh?date=' + date + (i ? '&class=' + u.enc(cls.Id) : '') }));
        }
        if (!rooms.size) { result.textContent = t('Rozvrh neuvádí místnosti.'); return; }
        if (!periods.size) { result.textContent = t('V rozvrhu chybí čas hodiny.'); return; }
        var options = Array.from(periods.values()).sort(function (a, b) { return a.start - b.start; });
        var next = u.sameDay(date, u.today()) && options.find(function (p) { return p.end > nowMinutes(); });
        if (!periods.has(period)) period = (next || options[0]).value;
        var estimate = h('p', { class: 'tt-dtext' });
        function show(v) {
          period = v;
          var p = periods.get(v);
          var busy = new Set();
          occupancy.forEach(function (o) {
            if (o.unknown || (o.start < p.end && o.end > p.start)) busy.add(o.room);
          });
          var unused = [];
          rooms.forEach(function (name, room) { if (!busy.has(room)) unused.push(name); });
          estimate.textContent = unused.length ? unused.sort().join(', ') : t('Žádné vhodné místnosti podle rozvrhu.');
        }
        result.replaceChildren(ui.select({ label: 'Hodina', options: options, value: period, onChange: show }).el,
          ui.section('Odhad volných místností'), ui.card(estimate),
          h('p', { class: 'tt-dtext' }, t('Pouze podle uvedených rozvrhů. Místnost může využívat jiná třída.')),
          ui.section(t('Zdroje pro {date}', { date: u.fmtDate(date) })), ui.list(sources));
        show(period);
      }, function (err) {
        if (current() && id === gen) result.replaceChildren(ui.errorState(err, load));
      });
    }
    load();
    BK.events.on('refresh', load);
    return function () { gen++; BK.events.off('refresh', load); };
  }

  if (BK.mods) {
    BK.mods.add('freeRoomFinder', 'timetable', 'FreeRoomFinder', [
      'Vyberte datum a hodinu. Uvidíte, které místnosti by mohly být volné.',
      'Choose a date and lesson to see which rooms might be free.',
      'Виберіть дату й урок, щоб побачити, які кабінети можуть бути вільними.',
      'Chọn ngày và tiết học để xem phòng nào có thể trống.'
    ], roomFinder);
    BK.mods.add('lessonNotes', 'timetable', 'LessonNotes', [
      'Soukromé poznámky k hodinám zůstanou v tomto profilu na zařízení.',
      'Keep private notes on individual lessons in this profile on this device.',
      'Приватні нотатки до уроків зберігаються в цьому профілі на пристрої.',
      'Lưu ghi chú riêng cho từng tiết học trong hồ sơ này trên thiết bị.'
    ], notesPage);
  }

  BK.route('#/rozvrh', {
    title: 'Rozvrh',
    nav: 'timetable',
    cls: 'timetable',
    render: render
  });
})();
