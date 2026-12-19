(function () {
  'use strict';
  var BK = window.BK;
  var h = BK.util.h;
  var u = BK.util;
  var t = function (s, v) { return BK.t(s, v); };

  var DICT = {
    "Ve škole": {"en": "At school", "uk": "У школі", "vi": "Ở trường"},
    "Mimo školu": {"en": "Away from school", "uk": "Поза школою", "vi": "Ngoài trường"},
    "Změna učebny": {"en": "Room changed", "uk": "Кабінет змінено", "vi": "Đã đổi phòng học"},
    "Bez běžné výuky": {"en": "No regular class", "uk": "Без звичайних уроків", "vi": "Không học theo lịch thường lệ"},
    "Skryto": {"en": "Hidden", "uk": "Приховано", "vi": "Đã ẩn"},
    "Dnešní výuka": {"en": "Today's teaching time", "uk": "Навчальний час сьогодні", "vi": "Thời gian học hôm nay"},
    "Uplynulo {n} z {total} min": {"en": "{n} of {total} min elapsed", "uk": "Минуло {n} з {total} хв", "vi": "Đã qua {n} trong {total} phút"},
    "V rozvrhu chybí čas hodiny.": {"en": "A lesson time is missing from the timetable.", "uk": "У розкладі немає часу уроку.", "vi": "Thiếu giờ học trong thời khóa biểu."},
    "Přehled na zítřek": {"en": "Tomorrow's briefing", "uk": "Огляд на завтра", "vi": "Tóm tắt ngày mai"},
    "Čas upozornění": {"en": "Reminder time", "uk": "Час нагадування", "vi": "Giờ nhắc nhở"},
    "Další hodiny podle předmětu": {"en": "Next by subject", "uk": "Наступні уроки за предметом", "vi": "Lịch học theo môn"},
    "Další termíny": {"en": "Upcoming lessons", "uk": "Наступні уроки", "vi": "Các tiết sắp tới"},
    "Tento a příští týden": {"en": "This week and next", "uk": "Цей і наступний тиждень", "vi": "Tuần này và tuần sau"},
    "Žádné další hodiny v tomto ani příštím týdnu.": {"en": "No more lessons this week or next.", "uk": "Цього й наступного тижня більше немає уроків.", "vi": "Không còn tiết học nào trong tuần này và tuần sau."},
    "Výuka: {n} · Změny: {changes}": {"en": "Lessons: {n} · Changes: {changes}", "uk": "Уроків: {n} · Змін: {changes}", "vi": "Tiết học: {n} · Thay đổi: {changes}"},
    "Nedokončené úkoly na zítra: {n}": {"en": "Unfinished homework due tomorrow: {n}", "uk": "Невиконані завдання на завтра: {n}", "vi": "Bài tập chưa làm đến hạn ngày mai: {n}"},
    "Změny se nepodařilo uložit.": {"en": "Could not save changes.", "uk": "Не вдалося зберегти зміни.", "vi": "Không thể lưu thay đổi."},
    "Skrýt": {"en": "Hide", "uk": "Приховати", "vi": "Ẩn"},
    "Pro další dítě přidejte nový profil.": {"en": "Add a new profile for another child.", "uk": "Для іншої дитини додайте новий профіль.", "vi": "Thêm hồ sơ mới cho con khác."},
    "Další změny ({n})": {"en": "More changes ({n})", "uk": "Інші зміни ({n})", "vi": "Thay đổi khác ({n})"},
    "Dnes už proběhlo změn: {n}": {"en": "Changes earlier today: {n}", "uk": "Змін раніше сьогодні: {n}", "vi": "Thay đổi trước đó hôm nay: {n}"}
  };
  BK.I18N_DICT = BK.I18N_DICT || {};
  Object.keys(DICT).forEach(function (k) { if (!BK.I18N_DICT[k]) BK.I18N_DICT[k] = DICT[k]; });

  var AT_SCHOOL = '/api/3/user/student-at-school';
  var FREE_DAYS = ['Celebration', 'DirectorDay', 'Holiday', 'Weekend'];
  var CHANGE = {
    Substitution: ['S', '--change', 'changed', 'Suplování'],
    RoomChanged: ['M', '--change', 'changed', 'Změna učebny'],
    Added: ['N', '--added', 'added', 'Nová hodina'],
    Absence: ['A', '--added', 'cancelled', 'Absence'],
    Canceled: ['O', '--cancel', 'cancelled', 'Odpadá'],
    Removed: ['O', '--change', 'cancelled', 'Odpadá']
  };
  var RELEASED = ['U', '--released', 'released', 'Uvolněn'];
  var mounts = 0;

  function byId(list) {
    var o = {};
    (list || []).forEach(function (x) { if (x && x.Id !== undefined) o[String(x.Id)] = x; });
    return o;
  }

  function startMin(atom, hour) {
    if (atom.Start > 0) return Number(atom.Start);
    if (hour && hour.Start > 0) return Number(hour.Start);
    var m = hour && /^(\d+):(\d+)/.exec(hour.BeginTime || '');
    return m ? +m[1] * 60 + +m[2] : 0;
  }

  function endMin(atom, hour, start) {
    if (atom.Duration > 0) return start + Number(atom.Duration);
    if (hour && hour.Duration > 0) return start + Number(hour.Duration);
    var m = hour && /^(\d+):(\d+)/.exec(hour.EndTime || '');
    var end = m && +m[1] * 60 + +m[2];
    return end > start ? end : null;
  }

  function lessons(tt, day) {
    var hours = byId(tt.Hours);
    var subj = byId(tt.Subjects);
    var rooms = byId(tt.Rooms);
    var teachers = byId(tt.Teachers);
    var groups = byId(tt.Groups);
    var classes = byId(tt.Classes);
    var nicks = BK.setting('subjects', {}) || {};
    var teacher = BK.user.isTeacher();
    var masked = BK.mod('privacy');
    var roomFirst = BK.mod('roomFirst');
    return (day.Atoms || []).map(function (a, index) {
      var hr = hours[String(a.HourId)] || {};
      var ch = a.Change && a.Change.ChangeType && a.Change.ChangeType !== 'NoChange' ? a.Change : null;
      var cs = ch && ch.ChangeSubject;
      var sid = cs && (cs.Id != null || cs.Name || cs.Abbrev) ? cs.Id : a.SubjectId;
      var s = cs && (cs.Name || cs.Abbrev) ? cs : subj[String(sid)];
      var nick = sid && nicks[sid] && nicks[sid].nick;
      var st = startMin(a, hr);
      var end = endMin(a, hr, st);
      var stop = end || st + 45;
      var grp = (a.GroupIds || []).map(function (g) {
        var x = groups[String(g)];
        return x ? (x.Abbrev || x.Name || '') : '';
      }).filter(Boolean);
      if (!grp.length && teacher && a.ClassIds) grp = a.ClassIds.map(function (c) { return (classes[String(c)] || {}).Abbrev || ''; }).filter(Boolean);
      var room = rooms[String(a.RoomId)] || {};
      var number = room.Abbrev || room.Name || '';
      var variant = ch ? CHANGE[ch.ChangeType] : /^Released/.test(a.LessonRelease) ? RELEASED : null;
      // A subjectless cancellation names the reason, not a lesson to strike out.
      var notice = !!(ch && ch.ChangeType === 'Canceled' && ch.TypeName && a.SubjectId == null && !cs);
      var status = notice ? t('Bez běžné výuky') : variant ? t(variant[3]) : ch ? t('Změna') : '';
      var subject = nick || (s && (s.Name || s.Abbrev)) || '';
      var title = subject || (ch && ch.TypeName) || status || t('Hodina');
      var description = !masked && ch && (ch.Description || ch.TypeName) || '';
      if (description.startsWith(title + ':')) description = description.slice(title.length + 1).trim();
      if (description === title || description === status) description = '';
      if (ch && ch.ChangeType === 'RoomChanged' && number && description.slice(description.indexOf(':') + 1).trim() === number) description = '';
      var meta = [masked ? '' : grp.join(', '), roomFirst ? '' : number];
      var instructor = !teacher && !masked && (teachers[String(a.TeacherId)] || {});
      return {
        atom: a,
        index: index,
        room: number,
        group: meta[0],
        instructor: instructor && (instructor.Name || instructor.Abbrev || ''),
        caption: hr.Caption !== undefined ? hr.Caption : a.HourId == null ? '' : String(a.HourId),
        begin: st ? u.minutesTime(st) : u.fmtTime(hr.BeginTime),
        end: end ? u.minutesTime(end) : u.fmtTime(hr.EndTime),
        start: st,
        stop: stop,
        timed: st > 0 && end !== null,
        title: title,
        subject: subject,
        subjectId: sid == null ? '' : String(sid),
        notice: notice,
        status: title === status ? '' : status,
        description: description,
        meta: meta.filter(Boolean).join(' | '),
        change: ch,
        variant: variant
      };
    }).sort(function (a, b) { return a.start - b.start; });
  }

  function dayLabel(date) {
    var today = u.today();
    if (u.sameDay(date, today)) return t('Dnes');
    if (u.sameDay(date, u.addDays(today, 1))) return t('Zítra ({date})', { date: u.fmtDate(date, false) });
    var w = u.fmtWeekday(date, true);
    return t('{day} ({date})', { day: w.charAt(0).toUpperCase() + w.slice(1), date: u.fmtDate(date, false) });
  }

  function isOff(l) {
    return /^Released/.test(l.atom.LessonRelease) || !!(l.variant && l.variant[2] === 'cancelled');
  }

  function scheduleRows(list) {
    var rows = [];
    list.forEach(function (l) {
      var prev = rows[rows.length - 1];
      if (l.notice && prev && prev.notice && prev.title === l.title && prev.change.Description === l.change.Description &&
          prev.group === l.group && prev.room === l.room && prev.stop <= l.start &&
          Number(prev.lastCaption || prev.caption) + 1 === Number(l.caption)) {
        prev.lastCaption = l.caption;
        prev.end = l.end;
        prev.stop = l.stop;
      } else rows.push(l);
    });
    return rows;
  }

  function teacherLabel(l) {
    return l.instructor !== false && BK.teacherLabel && BK.teacherLabel(l.atom.TeacherId, l.instructor);
  }

  function lessonRow(l, opts) {
    var v = l.variant;
    var state = opts.ongoing ? 'ongoing' : v ? v[2] : 'normal';
    var trail = [];
    if (v) trail.push(h('span', { class: 'hd-status' },
      h('span', { class: 'hd-letter', style: { '--c': 'var(' + v[1] + ')' }, 'aria-hidden': 'true' }, v[0]), l.status));
    if (opts.remaining) trail.push(BK.ui.tag(t('Zbývá {n} min', { n: opts.remaining }), '--ongoing'));
    else if (opts.ongoing) trail.push(BK.ui.tag('Probíhá', '--ongoing'));
    else if (opts.soon !== undefined) trail.push(h('span', { class: 'hd-soon' }, t('za {n} min', { n: opts.soon })));
    var room = BK.mod('roomFirst') && l.room ? l.room + ' · ' : '';
    var changedRoom = l.change && l.change.ChangeType === 'RoomChanged';
    var meta = changedRoom ? [!room && l.room && t('Místnost') + ' ' + l.room, l.description].filter(Boolean).join(' · ') : l.description || l.meta;
    var instructor = teacherLabel(l) || (!changedRoom && !l.description && l.instructor);
    var attrs = { class: 'hd-row ' + state, href: lessonLink(opts.date, l) };
    if (v && !opts.ongoing) attrs.style = { '--c': 'var(' + v[1] + ')' };
    return h('a', attrs,
      h('span', { class: 'hd-num' }, l.lastCaption ? l.caption + '–' + l.lastCaption : l.caption),
      h('span', { class: 'hd-time' }, h('span', null, l.begin), h('span', null, l.end)),
      h('span', { class: 'hd-text' },
        h('span', { class: 'hd-subj' + (l.subject ? '' : ' plain') }, room + l.title),
        meta || instructor ? h('span', { class: 'hd-meta' + (l.change ? ' ch' : '') }, meta, meta && instructor ? ' | ' : '', instructor) : null),
      trail.length ? h('span', { class: 'hd-trail' }, trail) : null);
  }

  function findDay(weeks, date) {
    for (var i = 0; i < weeks.length; i++) {
      var w = weeks[i];
      if (!w || !Array.isArray(w.Days)) continue;
      for (var j = 0; j < w.Days.length; j++) {
        if (u.sameDay(w.Days[j].Date, date)) return { tt: w, day: w.Days[j] };
      }
    }
    return null;
  }

  function teachingDay(x) {
    return x && FREE_DAYS.indexOf(x.day.DayType) < 0 && (x.day.Atoms || []).length > 0;
  }

  function pickRows(list, anchors) {
    var pick = anchors.filter(Boolean);
    list.forEach(function (l) { if (pick.length < 3 && l.variant && pick.indexOf(l) < 0) pick.push(l); });
    var extra = list.filter(function (l) { return l.change && pick.indexOf(l) < 0; }).length;
    return { rows: pick.slice().sort(function (a, b) { return a.start - b.start; }), extra: extra };
  }

  function stripContent(weeks) {
    var now = new Date();
    var today = u.parseDay(now);
    var nowMin = now.getHours() * 60 + now.getMinutes();
    var out = [];
    var ahead = false;
    var cur = findDay(weeks, today);
    if (cur && FREE_DAYS.indexOf(cur.day.DayType) >= 0) {
      out.push(h('div', { class: 'hd-banner' }, cur.day.DayDescription || t('Volno')));
      ahead = true;
    } else if (teachingDay(cur)) {
      var all = scheduleRows(lessons(cur.tt, cur.day));
      var left = all.filter(function (l) { return l.stop > nowMin; });
      var ongoing = left.filter(function (l) { return l.start <= nowMin && !isOff(l); })[0] || null;
      var next = left.filter(function (l) { return l.start > nowMin && !isOff(l); })[0] || null;
      var p = pickRows(left, [ongoing, next]);
      p.rows.forEach(function (l) {
        var o = { date: today };
        if (l === ongoing) {
          o.ongoing = true;
          if (BK.mod('countdown')) o.remaining = l.stop - nowMin;
        } else if (l === next && (BK.mod('countdown') || l.start - nowMin <= 60)) o.soon = l.start - nowMin;
        out.push(lessonRow(l, o));
      });
      if (p.extra) out.push(h('a', { class: 'hd-more', href: '#/rozvrh?date=' + u.isoDate(today) }, t('Další změny ({n})', { n: p.extra })));
      var past = all.filter(function (l) { return l.change && l.stop <= nowMin; }).length;
      if (!p.rows.length) {
        out.push(h('p', { class: 'hd-none' }, t('Dnes už žádná výuka')));
        ahead = true;
      } else if (past) out.push(h('p', { class: 'hd-note' }, t('Dnes už proběhlo změn: {n}', { n: past })));
    } else {
      out.push(h('p', { class: 'hd-none' }, t('Dnes už žádná výuka')));
      ahead = true;
    }
    if (ahead) {
      for (var i = 1; i <= 10; i++) {
        var d = u.addDays(today, i);
        var x = findDay(weeks, d);
        if (!teachingDay(x)) continue;
        var ls = scheduleRows(lessons(x.tt, x.day));
        var first = ls.filter(function (l) { return !isOff(l); })[0] || null;
        out.push(h('div', { class: 'hd-day' }, dayLabel(d)));
        pickRows(ls, [first]).rows.forEach(function (l) { out.push(lessonRow(l, { date: d })); });
        break;
      }
    }
    return out;
  }

  function lessonLink(date, lesson) {
    var hour = lesson.atom.HourId;
    return '#/rozvrh?date=' + u.isoDate(date) + '&hour=' + (hour == null ? '' : encodeURIComponent(hour)) + '&atom=' + lesson.index;
  }

  function daybook(strip, weeks, loaded, selected, classicDaybook, pick, motion) {
    var now = new Date();
    var today = u.today();
    var minute = now.getHours() * 60 + now.getMinutes();
    var date = selected || today;
    var x = findDay(weeks, date);
    var list = teachingDay(x) ? scheduleRows(lessons(x.tt, x.day)) : [];
    var weekend = today.getDay() === 0 || today.getDay() === 6;
    if (!selected && loaded && (x || weekend) && !list.some(function (l) { return (l.notice || !isOff(l)) && l.stop > minute; })) {
      for (var i = 1; i <= 10; i++) {
        var next = u.addDays(today, i);
        var future = findDay(weeks, next);
        if (!teachingDay(future)) continue;
        var upcoming = scheduleRows(lessons(future.tt, future.day));
        if (upcoming.some(function (l) { return l.notice || !isOff(l); })) {
          date = next;
          x = future;
          list = upcoming;
          break;
        }
      }
    }
    var locale = BK.lang === 'en' ? 'en-GB' : BK.lang;
    var mon = u.mondayOf(date);
    var same = u.sameDay(today, date);
    var week = '#/rozvrh?view=week&date=' + u.isoDate(date);
    var days = h('div', { class: 'db-days', role: 'group', 'aria-label': t('Týden') });
    for (var j = 0; j < 7; j++) {
      var d = u.addDays(mon, j);
      var iso = u.isoDate(d);
      days.appendChild(h('button', { type: 'button', 'data-date': iso, 'aria-pressed': String(u.sameDay(date, d)),
        'aria-current': u.sameDay(today, d) ? 'date' : null,
        'aria-label': u.fmtWeekday(d, true) + ' ' + u.fmtDate(d), onclick: function (e) {
          pick(u.parseDay(e.currentTarget.dataset.date), date);
        } },
        h('span', null, d.toLocaleDateString(locale, { weekday: 'narrow' })), h('b', null, d.getDate())));
    }
    if (classicDaybook) {
      var weekday = u.fmtWeekday(date, true);
      strip.append(h('div', { class: 'db-date', 'aria-live': 'polite' },
        h('h2', null, weekday.charAt(0).toUpperCase() + weekday.slice(1)),
        h('time', { datetime: u.isoDate(date) }, date.toLocaleDateString(locale, { day: 'numeric', month: 'short' }))), days);
    } else {
      var month = date.toLocaleDateString(locale, { month: 'long' });
      var dayName = date.toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' });
      strip.append(h('div', { class: 'db-date' },
        h('h1', null, month.charAt(0).toUpperCase() + month.slice(1),
          date.getFullYear() !== today.getFullYear() ? ' ' + date.getFullYear() : ''),
        h('a', { href: week }, t('Celý týden'), BK.ui.icon('chevron-right', 17))), days,
        h('time', { class: 'db-day-name', datetime: u.isoDate(date), 'aria-live': 'polite' }, dayName.charAt(0).toUpperCase() + dayName.slice(1)));
    }
    var agenda = h('div', { class: 'db-agenda' + (motion || '') });
    strip.appendChild(agenda);
    var remaining = loaded && list.filter(function (l) { return !same || l.stop > minute; });
    var lead = loaded && date >= today && remaining.find(function (l) { return !isOff(l); });
    var roomFirst = BK.mod('roomFirst');
    if (classicDaybook) {
      if (lead) renderLesson(lead);
      var later = same && lead && remaining.length > 1 && remaining[0] === lead;
      agenda.appendChild(h('div', { class: 'db-heading' },
        h('h3', null, t(later ? 'Ještě dnes' : 'Rozvrh')), h('a', { href: week }, t('Celý týden'))));
    }
    if (!loaded) {
      agenda.appendChild(h('div', { class: 'hd-skel' }, h('span', { class: 'skel line w60' }), h('span', { class: 'skel line w90' })));
      return;
    }
    if (!remaining.length) {
      var missing = !x && (!weeks.some(Boolean) || (date.getDay() !== 0 && date.getDay() !== 6));
      var text = missing ? t('Rozvrh se nepodařilo načíst.') : x && x.day.DayDescription || t(same && list.length ? 'Dnes už žádná výuka' : 'Žádné hodiny');
      agenda.appendChild(h('p', { class: 'db-empty' }, text));
      return;
    }
    remaining.forEach(function (l) {
      if (!classicDaybook || l !== lead) renderLesson(l);
    });

    function renderLesson(l) {
      var time = classicDaybook && l === lead ? null : h('time', { 'aria-label': [l.begin, l.end].filter(Boolean).join(' – ') }, l.begin,
        l.timed || l.lastCaption ? h('span', { class: 'db-end' }, l.end) : null);
      var first = roomFirst && l.room;
      var instructor = teacherLabel(l);
      if (l === lead) {
        var ongoing = same && l.start <= minute;
        var diff = ongoing ? l.stop - minute : l.start - minute;
        var status = t(ongoing ? 'Právě teď' : same ? 'Příští hodina' : 'První hodina');
        var count = same && (BK.mod('countdown') || diff <= 120) ? t(ongoing ? 'Zbývá {n} min' : 'Začíná za {n} min', { n: diff }) : null;
        var subject = h('strong', null, l.title);
        var room = l.room ? h('b', { 'aria-label': t('Místnost') + ' ' + l.room }, l.room) : null;
        var change = [l.status, l.description].filter(Boolean).join(' · ');
        var progress = ongoing && l.timed ? h('progress', { class: 'db-progress', max: l.stop - l.start, value: minute - l.start, 'aria-label': status }) : null;
        var info = [l.caption !== '' && t('Hodina {n}', { n: l.caption }), l.group].filter(Boolean);
        if (classicDaybook && l.begin) info.unshift(l.end ? l.begin + ' – ' + l.end : l.begin);
        agenda.appendChild(h('a', { class: 'db-next', href: lessonLink(date, l), 'data-live': String(ongoing) },
          h('div', { class: 'db-when' }, h('span', null, ongoing && !classicDaybook ? u.minutesTime(minute) : status),
            h('span', null, count || (ongoing && !classicDaybook ? status : '')), classicDaybook ? null : progress),
          time, h('div', { class: 'db-lesson' },
            h('div', { class: 'db-subject' }, first ? room : subject, first ? subject : room),
            h('div', { class: 'db-time' }, info.join(' · '), info.length && instructor ? ' · ' : '', instructor),
            change ? h('div', { class: 'db-change' }, change) : null), classicDaybook ? progress : null));
        return;
      }
      var detail = [l.group, l.status, l.description].filter(Boolean);
      agenda.appendChild(h('a', { class: 'db-row' + (l.subject && isOff(l) ? ' off' : ''), href: lessonLink(date, l),
        'data-kind': l.notice ? 'notice' : l.variant ? l.variant[2] : null }, time,
        h('span', { class: 'db-lesson' }, h('b', null, (first ? l.room + ' · ' : '') + l.title),
          detail.length || instructor ? h('small', { class: l.variant && !l.notice ? 'db-change' : null },
            detail.join(' · '), detail.length && instructor ? ' · ' : '', instructor) : null,
          !first && l.room ? h('span', { class: 'db-room', 'aria-label': t('Místnost') + ' ' + l.room }, l.room) : null)));
    }
  }

  function schoolLessons(x) {
    if (FREE_DAYS.indexOf(x.day.DayType) >= 0) return [];
    var extra = x.day.AssistanceAtoms;
    return lessons(x.tt, extra && extra.length ? { Atoms: (x.day.Atoms || []).concat(extra) } : x.day);
  }

  function active(l) {
    return !isOff(l);
  }

  function teachingTime(x) {
    if (!x) return t('Rozvrh se nepodařilo načíst.');
    var list = schoolLessons(x).filter(active);
    if (!list.length) return t('Žádné hodiny');
    var now = new Date();
    var minute = now.getHours() * 60 + now.getMinutes();
    var end = 0, total = 0, elapsed = 0;
    for (var i = 0; i < list.length; i++) {
      var l = list[i];
      if (!l.timed) return t('V rozvrhu chybí čas hodiny.');
      // Parallel lessons share the same minutes. Gaps contribute to neither total.
      var start = Math.max(end, l.start);
      total += Math.max(0, l.stop - start);
      elapsed += Math.max(0, Math.min(minute, l.stop) - start);
      end = Math.max(end, l.stop);
    }
    return Math.floor(100 * elapsed / total) + '% · ' + t('Uplynulo {n} z {total} min', { n: elapsed, total: total });
  }

  function summary(list) {
    return t('Výuka: {n} · Změny: {changes}', {
      n: list.filter(active).length,
      changes: list.filter(function (l) { return l.change || !active(l); }).length
    });
  }

  function nextBySubject(el) {
    var ui = BK.ui;
    if (!BK.user.hasModule('Timetable')) {
      el.appendChild(ui.empty('lock', t('Tato funkce není pro váš účet dostupná.')));
      return;
    }
    var token = BK.router.token(), session = BK.session, today = u.today();
    var route = BK.router.current();
    var choice = route.state.subject ?? route.query.subject ?? '';
    var controls = h('div', { class: 'mod-filters' });
    var result = h('div', { class: 'mod-plan' });
    var weeks = [null, null], days = [];
    function current() {
      return BK.router.token() === token && BK.session === session && BK.mod('nextBySubject');
    }
    function draw() {
      if (!current() || !weeks.some(Boolean)) return;
      var focused = result.contains(document.activeElement) && document.activeElement;
      var now = new Date();
      var minute = now.getHours() * 60 + now.getMinutes();
      var rows = [], missing = false;
      var seen = choice ? null : new Set();
      for (var day of days) {
        var isToday = u.sameDay(day.date, today);
        var label = isToday ? t('Dnes') : u.fmtDay(day.date);
        for (var l of day.list) {
          if (!l.subjectId || (choice ? l.subjectId !== choice : seen.has(l.subjectId))) continue;
          if (!l.start) { missing = true; continue; }
          if (isToday && l.start <= minute) continue;
          if (seen) seen.add(l.subjectId);
          rows.push(ui.row({
            title: l.title, meta: [label, l.begin, l.room].filter(Boolean).join(' · '),
            href: day.atoms[l.index] === l.atom ? lessonLink(day.date, l) : '#/rozvrh?view=day&date=' + u.isoDate(day.date)
          }));
        }
      }
      if (missing) rows.push(ui.row({ title: t('V rozvrhu chybí čas hodiny.') }));
      if (!rows.length && weeks.every(Boolean)) rows.push(ui.row({ title: t('Žádné další hodiny v tomto ani příštím týdnu.') }));
      if (rows.length) result.replaceChildren(ui.section('Tento a příští týden'), ui.list(rows));
      else result.replaceChildren();
      if (focused) {
        var restore = rows.find(function (row) { return row.href === focused.href; }) || rows[0];
        if (restore) restore.focus({ preventScroll: true });
      }
    }
    function choose(value) {
      if (!current()) return;
      choice = value;
      route.state.subject = value;
      draw();
    }
    el.append(controls, result);
    [BK.Q.timetableThisWeek(), BK.Q.timetableNextWeek()].forEach(function (spec, index) {
      var status = h('div', { class: 'st-foot', role: 'status' });
      el.appendChild(status);
      BK.load(spec, function (tt) {
        if (!current()) return;
        status.replaceChildren();
        if (!tt || !Array.isArray(tt.Days)) {
          status.append(t(index ? 'Příští týden' : 'Tento týden') + ': ' + t('Rozvrh se nepodařilo načíst.'));
          return;
        }
        weeks[index] = tt;
        var names = new Map();
        var until = u.addDays(u.mondayOf(today), 14);
        days = [];
        for (var date = today; date < until; date = u.addDays(date, 1)) {
          var x = findDay(weeks, date);
          if (!x) continue;
          var list = schoolLessons(x).filter(active);
          if (!list.length) continue;
          days.push({ date: date, list: list, atoms: x.day.Atoms || [] });
          for (var l of list) if (l.subjectId) names.set(l.subjectId, l.title);
        }
        var options = Array.from(names, function (pair) { return { value: pair[0], label: pair[1], literal: true }; });
        options.sort(function (a, b) { return a.label.localeCompare(b.label, BK.lang); });
        options.unshift({ value: '', label: 'Všechny předměty' });
        controls.replaceChildren(ui.select({ label: 'Předmět', placeholder: 'Vyberte předmět', value: choice, options: options, onChange: choose }).el);
        draw();
      }, { el: status });
    });
    function tick() {
      if (document.hidden || !current()) return;
      if (!u.sameDay(today, u.today())) BK.router.refresh();
      else draw();
    }
    var timer = setInterval(tick, 60000);
    return function () { clearInterval(timer); };
  }

  function dayLinks(strip, weeks) {
    function link(id, title, detail) {
      strip.appendChild(h('a', { class: 'hd-school', href: '#/mods/' + id }, h('strong', null, t(title)), detail));
    }
    if (BK.mod('schoolProgress')) link('schoolProgress', 'Dnešní výuka', teachingTime(findDay(weeks, u.today())));
    if (BK.mod('tomorrowBriefing')) {
      var date = u.addDays(u.today(), 1);
      var x = findDay(weeks, date);
      link('tomorrowBriefing', 'Přehled na zítřek', x ? summary(schoolLessons(x)) : dayLabel(date));
    }
  }

  function dayReport(el, tomorrow) {
    var ui = BK.ui;
    var session = BK.session;
    var token = BK.router.token();
    var today = u.today();
    var date = tomorrow ? u.addDays(today, 1) : today;
    var data;
    function current() { return BK.session === session && BK.router.token() === token; }
    if (tomorrow) {
      var hour = BK.mods.get('briefing', {}).hour;
      var select = ui.select({
        label: 'Čas upozornění', value: Number.isInteger(hour) && hour >= 15 && hour <= 22 ? hour : 18,
        options: [15, 16, 17, 18, 19, 20, 21, 22].map(function (n) { return { value: n, label: n + ':00' }; }),
        onChange: function (n) {
          if (!current() || !BK.mod('tomorrowBriefing')) return;
          select.el.disabled = true;
          BK.mods.put('briefing', { hour: n }).then(function (ok) {
            if (!current()) return;
            select.el.disabled = false;
            if (!ok) {
              select.value(BK.mods.get('briefing', { hour: 18 }).hour);
            }
          });
        }
      });
      el.appendChild(select.el);
    }
    var schedule = h('div');
    var hw = h('div');
    var progress = h('span', { role: 'timer' });
    var href = '#/rozvrh?view=day&date=' + u.isoDate(date);
    el.append(ui.section(dayLabel(date)), schedule);
    function draw(tt) {
      if (!current()) return;
      var x = findDay([tt], date);
      data = x;
      var rows = [];
      if (tomorrow && x) {
        var list = schoolLessons(x);
        rows.push(ui.row({ title: summary(list), href: href }));
        list.forEach(function (l) {
          var change = l.change && l.status;
          var link = l.atom.HourId != null && (x.day.Atoms || [])[l.index] === l.atom ? lessonLink(date, l) : href;
          rows.push(ui.row({ title: [l.start ? u.minutesTime(l.start) : t('Hodina {n}', { n: l.caption }), l.title, l.room].filter(Boolean).join(' · '),
            meta: [change, l.description, /^Released/.test(l.atom.LessonRelease) ? t('Uvolněn') : ''].filter(Boolean).join(' · '), href: link }));
        });
        if (!list.length) rows.push(ui.row({ title: t('Žádné hodiny') }));
        if (BK.user.hasModule('Substitutions')) rows.push(ui.row({ title: t('Suplování'), href: '#/suplovani?date=' + u.isoDate(date) }));
      } else {
        progress.textContent = teachingTime(x);
        rows.push(ui.row({ title: t(tomorrow ? 'Rozvrh' : 'Dnešní výuka'), meta: progress, href: href }));
      }
      schedule.replaceChildren(ui.list(rows));
    }
    if (BK.user.hasModule('Timetable')) BK.load(BK.Q.timetable(date), draw, { el: schedule });
    else schedule.appendChild(ui.empty('lock', t('Tato funkce není pro váš účet dostupná.')));
    if (tomorrow) {
      el.append(ui.section('Domácí úkoly'), hw);
      if (BK.user.hasModule('Homeworks')) {
        BK.load(BK.Q.homeworks(date), function (d) {
          if (!current()) return;
          if (!d || !Array.isArray(d.Homeworks)) {
            hw.textContent = t('Načítání se nezdařilo');
            return;
          }
          var due = d.Homeworks.filter(function (item) {
            return !item.Done && !item.Closed && !item.Finished && u.sameDay(item.DateEnd || item.DateControl, date);
          });
          var rows = [ui.row({ title: t('Nedokončené úkoly na zítra: {n}', { n: due.length }), href: '#/ukoly' })];
          if (!BK.mod('privacy')) due.forEach(function (item) {
            var subject = item.Subject || {};
            rows.push(ui.row({ title: subject.Name || subject.Abbrev || t('Domácí úkol'),
              href: item.ID ? '#/ukoly?id=' + u.enc(item.ID) : '#/ukoly' }));
          });
          hw.replaceChildren(ui.list(rows));
        }, { el: hw });
      } else hw.appendChild(ui.empty('lock', t('Tato funkce není pro váš účet dostupná.')));
    }
    var timer = setInterval(function () {
      if (!current() || document.hidden) return;
      if (!u.sameDay(today, u.today())) BK.router.refresh();
      else if (!tomorrow && data) progress.textContent = teachingTime(data);
    }, 60000);
    return function () { clearInterval(timer); };
  }

  if (BK.mods) {
    BK.mods.add('nextBySubject', 'timetable', 'Další hodiny podle předmětu', [
      'U každého předmětu uvidíte příští hodinu. Vyberte předmět a zobrazí se všechny jeho další termíny.',
      'See the next lesson for each subject. Pick a subject to see all its upcoming lessons.',
      'Перегляньте найближчий урок із кожного предмета. Виберіть предмет, щоб побачити всі його наступні уроки.',
      'Xem tiết học gần nhất của mỗi môn. Chọn một môn để xem tất cả các tiết sắp tới.'
    ], nextBySubject, ['lessonNotes']);
    BK.mods.add('schoolProgress', 'timetable', 'SchoolProgress', [
      'Kolik z dnešní výuky už proběhlo, bez přestávek a odpadlých hodin.',
      'See how much teaching time has passed today, excluding breaks and cancelled lessons.',
      'Скільки навчального часу минуло сьогодні без перерв і скасованих уроків.',
      'Xem thời gian học đã qua hôm nay, không tính giờ nghỉ và tiết bị hủy.'
    ], function (el) { return dayReport(el, false); }, ['countdown']);
    BK.mods.add('tomorrowBriefing', 'timetable', 'TomorrowBriefing', [
      'Zítřejší hodiny, změny rozvrhu a nedokončené úkoly. Vyberte čas večerního upozornění.',
      'Check tomorrow’s lessons, changes and unfinished homework. Choose an evening reminder time.',
      'Уроки, зміни розкладу та невиконані завдання на завтра. Виберіть час вечірнього нагадування.',
      'Xem tiết học, thay đổi và bài tập chưa làm cho ngày mai. Chọn giờ nhắc vào buổi tối.'
    ], function (el) { return dayReport(el, true); }, ['betterSubstitutions']);
  }

  function updates(grid, mods, noSchedule) {
    var visible = mods.filter(function (m) { return BK.badges[m.badge] > 0; });
    if (!noSchedule && !visible.length && !mods.some(function (m) { return BK.badges[m.badge] !== undefined; })) return;
    if (visible.length || !noSchedule) grid.appendChild(h('div', { class: 'db-heading' }, h('h3', null, t('Novinky'))));
    visible.forEach(function (m) {
      var n = BK.badges[m.badge];
      grid.appendChild(h('a', { class: 'db-update', href: m.route }, BK.ui.icon(m.icon, 22),
        h('span', null, t(m.id === 'marks' ? 'Známky' : m.label)),
        h('span', null, t(m.id === 'homework' ? '{n} otevřených' : m.id === 'komens' ? '{n} nepřečteno' : '{n} nových', { n: n })),
        BK.ui.icon('chevron-right', 17, 'chev')));
    });
    if (!visible.length && !noSchedule) grid.appendChild(h('p', { class: 'db-empty' }, t('Bez novinek')));
    if (noSchedule) {
      grid.appendChild(BK.ui.list(mods.filter(function (m) { return !visible.includes(m); }).map(function (m) {
        return BK.ui.row({ href: m.route, title: t(m.label), icon: m.icon });
      })));
    }
  }

  BK.route('#/prehled', {
    title: 'Přehled',
    shell: 'home',
    root: true,
    cls: 'home',
    render: function (el) {
      mounts++;
      var alive = true;
      var timers = [];
      var weeks = [null, null];
      var weeksLoaded = false;
      var webDash = null;
      var family = BK.themes.family();
      var calendarHome = BK.uiStyle.current() === 'modern' && family !== 'baka';
      var classicDaybook = family === 'daybook' || family === 'steel';
      var masked = BK.mod('privacy');
      var route = BK.router.current();
      var entry = route && route.state;
      var lastDay = u.isoDate();
      var selected = entry && entry.today === lastDay ? u.parseDay(entry.date) : null;
      var atSchool = null;
      var alarm = null;

      var who = calendarHome ? document.getElementById('db-attendance') : h('div', { class: 'home-who' });
      var activeChild;
      var schoolStatus;
      var kids = h('div', { class: 'home-kids chips hscroll' });
      var brand = h('div', { class: 'history-brand' },
        h('span', { class: 'history-wordmark' }, 'Baka'),
        h('span', { class: 'history-caption' }, t('Přehled')));
      var banner = h('div', { class: 'home-alarm-slot' });
      var strip = h('section', { class: calendarHome ? 'db-schedule' : 'card home-today' });
      var grid = h('div', { class: 'home-grid' });
      if (!calendarHome) el.appendChild(who);
      el.append(kids, brand, banner, strip, grid);

      function drawWho() {
        if (!who) return;
        who.textContent = '';
        if (!calendarHome) {
          var name = masked ? BK.maskedName(BK.profile) : BK.user.name();
          if (name) who.append(BK.ui.avatar(name, family === 'baka' ? 36 : 28), h('span', { class: 'home-name' }, name));
        }
        if (schoolStatus) { schoolStatus.remove(); schoolStatus = null; }
        if (atSchool === null) return;
        var child = !activeChild && BK.user.isParent() && BK.profile.students && BK.profile.students[0];
        schoolStatus = h('span', { class: 'home-school' + (atSchool ? ' in' : '') },
          h('span', { class: 'hs-dot' }), (child ? child + ' · ' : '') + t(atSchool ? 'Ve škole' : 'Mimo školu'));
        (activeChild || who).appendChild(schoolStatus);
      }

      function drawKids() {
        kids.textContent = '';
        activeChild = null;
        kids.hidden = true;
        if (masked || !BK.user.isParent()) return;
        var list = [];
        (BK.profiles || []).forEach(function (p) {
          var ut = String(p.userType || '').toLowerCase();
          var active = BK.profile && p.id === BK.profile.id;
          if (!active && ut !== 'parents' && ut !== 'parent' && ut !== 'controller') return;
          var names = Array.isArray(p.students) && p.students.length ? p.students : [p.name || p.username];
          names.forEach(function (n, i) { list.push({ name: n, p: p, active: active, primary: i === 0 }); });
        });
        if (list.length < 2) return;
        kids.hidden = false;
        list.forEach(function (c) {
          var ch = BK.ui.chip({
            label: c.name + (c.primary && c.p.unread ? ' · ' + t('{n} nepřečteno', { n: c.p.unread }) : ''),
            selected: c.active && c.primary,
            onClick: function () {
              if (!c.active) {
                BK.switchProfile(c.p.id);
                return;
              }
              if (c.primary) return;
              BK.ui.dialog({
                title: c.name,
                body: t('Pro další dítě přidejte nový profil.'),
                actions: [{ label: 'Zavřít', value: false }, { label: 'Přidat nový profil', value: true, kind: 'primary' }]
              }).then(function (v) { if (v) BK.go('#/login?add=1'); });
            }
          });
          ch.insertBefore(BK.ui.avatar(c.name, 20, c.active && c.primary), ch.firstChild);
          if (c.active && c.primary) {
            activeChild = ch;
            kids.prepend(ch);
          } else {
            if (c.active) ch.classList.add('info');
            kids.appendChild(ch);
          }
        });
        kids.appendChild(BK.ui.chip({ label: 'Přidat dítě', icon: 'plus', onClick: function () { BK.go('#/login?add=1'); } }));
      }

      function drawGrid() {
        grid.textContent = '';
        if (calendarHome && !classicDaybook && strip.hidden) grid.appendChild(h('h1', { class: 'db-fallback' }, t('Dnes')));
        var mods = BK.dashboardModules();
        if (!mods.length) {
          grid.appendChild(BK.user.data ? h('div', { class: 'state' }, h('p', null, t('Žádné položky'))) : BK.ui.skeleton('grid'));
          if (BK.user.data && BK.mod('dashboard')) grid.appendChild(BK.ui.list([BK.ui.row({ href: '#/mods/dashboard', title: t('Upravit přehled') })]));
        } else if (calendarHome && BK.mod('dashboard')) {
          grid.appendChild(BK.ui.list(mods.map(function (m) {
            return BK.ui.row({ href: m.route, title: t(m.id === 'marks' ? 'Známky' : m.label), icon: m.icon, badge: BK.badges[m.badge] });
          })));
        } else if (calendarHome) updates(grid, mods, strip.hidden);
        else grid.appendChild(BK.ui.tileGrid(mods, BK.badges));
      }

      function drawAlarm() {
        banner.textContent = '';
        if (!alarm) return;
        var title = alarm.FirstNotificationTitle || t('Poplach');
        banner.appendChild(h('a', { class: 'card home-alarm', href: '#/krizove' },
          h('span', { class: 'ha-ic' }, BK.ui.icon('urgent', 28)),
          h('span', { class: 'ha-text' },
            h('span', { class: 'ha-title' }, t('Poplach aktivní pro {name}', { name: masked ? BK.maskedName(BK.profile) : BK.user.name() })),
            h('span', { class: 'ha-meta' }, title)),
          h('span', { class: 'ha-open' }, t('Otevřít poplach'))));
      }

      function hideToday() {
        BK.setSetting('home.today', false);
        BK.ui.toast(t('Skryto'), { action: 'Zpět', onAction: function () { BK.setSetting('home.today', true); } });
      }

      function pickDate(date, previous) {
        selected = date;
        if (entry) {
          entry.today = lastDay;
          entry.date = u.isoDate(date);
        }
        if (previous && u.sameDay(date, previous)) return;
        drawStrip(!previous ? '' : date > previous ? ' bk-next' : ' bk-prev');
      }

      function drawStrip(motion) {
        var on = BK.setting('home.today', true) !== false && BK.user.data && BK.user.hasModule('Timetable');
        strip.hidden = !on;
        if (!on) return;
        var focused = strip.contains(document.activeElement) && document.activeElement;
        strip.textContent = '';
        if (calendarHome) {
          daybook(strip, weeks, weeksLoaded, selected, classicDaybook, pickDate, motion);
          if (weeksLoaded) dayLinks(strip, weeks);
          if (focused) {
            var restore = focused.dataset.date ? strip.querySelector('[data-date="' + focused.dataset.date + '"]') :
              Array.from(strip.querySelectorAll('a')).find(function (a) { return a.href === focused.href; });
            if (restore) restore.focus({ preventScroll: true });
          }
          return;
        }
        strip.appendChild(h('div', { class: 'hd-head' },
          h('h2', { class: 'hd-title' }, t('Dnes')),
          h('a', { class: 'hd-link', href: '#/rozvrh' }, t('Rozvrh')),
          BK.ui.iconButton('x', 'Skrýt', hideToday, 'hd-hide')));
        if (!weeksLoaded) {
          strip.appendChild(h('div', { class: 'hd-skel' }, h('span', { class: 'skel line w60' }), h('span', { class: 'skel line w90' })));
          return;
        }
        if (!weeks[0] && !weeks[1]) {
          strip.appendChild(h('p', { class: 'hd-none' }, t('Rozvrh se nepodařilo načíst.')));
          return;
        }
        strip.append.apply(strip, stripContent(weeks));
        dayLinks(strip, weeks);
      }

      function drawAll() {
        if (!alive) return;
        drawKids();
        drawWho();
        drawAlarm();
        drawStrip();
        drawGrid();
      }

      function loadWeb() {
        BK.api.peek(BK.Q.webmodule.method, BK.Q.webmodule.path, BK.Q.webmodule.body).then(function (r) {
          if (!alive) return;
          var d = r && r.data && r.data.Dashboard;
          var url = d && d.Url ? d.Url : null;
          if (url === webDash) return;
          webDash = url;
          BK.ui.setActions(url ? [{ icon: 'world', label: 'Webová aplikace', onClick: function () { BK.go('#/moduly?open=' + encodeURIComponent(url)); } }] : []);
        });
      }

      var schoolTimer = null;
      function pollSchool() {
        clearTimeout(schoolTimer);
        if (!alive) return;
        var U = BK.user;
        if (masked || !U.data || !U.hasModule('AccessSystem') || !(U.isStudent() || U.isParent())) {
          if (atSchool !== null) { atSchool = null; drawWho(); }
          return;
        }
        BK.api.get(AT_SCHOOL, { cache: false }).then(function (r) {
          if (!alive) return;
          var v = r.data === true || r.data === 'true';
          if (r.offline) v = null;
          if (v !== atSchool) { atSchool = v; drawWho(); }
          schoolTimer = setTimeout(pollSchool, 60000);
        }, function (e) {
          if (!alive) return;
          if (atSchool !== null) { atSchool = null; drawWho(); }
          if (!e || e.status !== 403) schoolTimer = setTimeout(pollSchool, 60000);
        });
      }

      function checkAlarm() {
        if (!BK.moduleAllowed(BK.modules.find(function (m) { return m.id === 'emergency'; }))) {
          if (alarm) { alarm = null; drawAlarm(); }
          return;
        }
        BK.emergencyStatus(BK.profile.id).then(function (status) {
          if (!alive) return;
          alarm = status;
          drawAlarm();
        }, function (err) {
          if (alive && alarm) BK.events.emit('freshness', { error: err, stale: true });
        });
      }

      var ttStarted = false;
      function startTimetable() {
        if (ttStarted || !BK.user.data || !BK.user.hasModule('Timetable') || BK.setting('home.today', true) === false) return;
        ttStarted = true;
        [BK.Q.timetableThisWeek(), BK.Q.timetableNextWeek()].forEach(function (spec, i) {
          BK.load(spec, function (data) {
            weeks[i] = data && typeof data === 'object' ? data : null;
            if (i === 0) weeksLoaded = true;
            drawStrip();
          }, {
            skeleton: false,
            error: function (err, rendered) {
              if (rendered || i !== 0) return;
              weeksLoaded = true;
              drawStrip();
            }
          });
        });
      }

      function onUser() {
        drawAll();
        loadWeb();
        startTimetable();
        checkAlarm();
        pollSchool();
      }
      function onBadges() { drawGrid(); drawKids(); drawWho(); }
      function onSetting(s) {
        if (!s) return;
        if (s.key === 'home.today') { startTimetable(); drawStrip(); drawGrid(); }
        else if (s.key === 'subjects') drawStrip();
        else if (s.key === 'home.campaign') drawGrid();
      }
      function onToday() {
        if (!calendarHome) return;
        if (lastDay === u.isoDate()) {
          var shown = strip.querySelector('[aria-pressed="true"][data-date]');
          pickDate(u.today(), shown && u.parseDay(shown.dataset.date));
        } else {
          if (entry) entry.today = entry.date = u.isoDate();
          BK.router.refresh();
        }
      }
      function onFreshness(state) {
        if (BK.user.data || !state || !state.error) return;
        grid.replaceChildren(BK.ui.errorState(state.error, BK.reloadHome));
      }

      drawAll();
      loadWeb();
      startTimetable();
      checkAlarm();
      pollSchool();
      if (mounts > 1 && BK.user.data) BK.updateBadges(true);

      var tick = setInterval(function () {
        if (document.hidden) return;
        if (lastDay !== u.isoDate()) BK.router.refresh();
        else if (weeksLoaded) drawStrip();
      }, 60000);
      timers.push(tick);

      BK.events.on('user', onUser);
      BK.events.on('badges', onBadges);
      BK.events.on('modules', drawGrid);
      BK.events.on('setting', onSetting);
      BK.events.on('today', onToday);
      BK.events.on('freshness', onFreshness);
      BK.events.on('refresh', BK.reloadHome);
      return function () {
        alive = false;
        clearTimeout(schoolTimer);
        timers.forEach(clearInterval);
        BK.events.off('user', onUser);
        BK.events.off('badges', onBadges);
        BK.events.off('modules', drawGrid);
        BK.events.off('setting', onSetting);
        BK.events.off('today', onToday);
        BK.events.off('freshness', onFreshness);
        BK.events.off('refresh', BK.reloadHome);
      };
    }
  });
})();
