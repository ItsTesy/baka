(function (BK) {
  'use strict';
  var u = BK.util, h = u.h, ui = BK.ui, t = BK.t;
  Object.assign(BK.I18N_DICT, {
    'Sdílet rozvrh': { en: 'Clean share', uk: 'Поділитися розкладом', vi: 'Chia sẻ thời khóa biểu' },
    'Uložit PNG': { en: 'Save PNG', uk: 'Зберегти PNG', vi: 'Lưu PNG' },
    'Obrázek je ve Stažených souborech ve složce Baka.': { en: 'Saved to Downloads/Baka.', uk: 'Збережено в Завантаженнях у папці Baka.', vi: 'Đã lưu vào Tải xuống/Baka.' },
    'Obrázek se nepodařilo vytvořit.': { en: 'Could not export the image.', uk: 'Не вдалося створити зображення.', vi: 'Không thể tạo ảnh.' }
  });

  // draw only timetable fields, never the screen or personal subject aliases
  function schedule(week) {
    var subjects = new Map((week.Subjects || []).map(function (s) { return [String(s.Id), s]; }));
    var hours = new Map((week.Hours || []).map(function (hr) { return [String(hr.Id), hr]; }));
    var days = [];
    (week.Days || []).forEach(function (day) {
      var date = u.parseDay(day.Date);
      if (!date || ['Weekend', 'Holiday', 'DirectorDay', 'Celebration'].includes(day.DayType)) return;
      var lessons = [];
      function add(a) {
        var change = a.Change || {};
        if (/^Released/.test(a.LessonRelease) || ['Canceled', 'Removed', 'Absence'].includes(change.ChangeType)) return;
        var sub = change.ChangeType !== 'NoChange' && change.ChangeSubject;
        sub = sub && (sub.Abbrev || sub.Name) ? sub : subjects.get(String((sub && sub.Id) || a.SubjectId));
        var name = sub && (sub.Abbrev || sub.Name);
        if (!name) return;
        var hr = hours.get(String(a.HourId)) || {}, match = /^(\d\d?):(\d\d)/.exec(hr.BeginTime);
        var start = a.Start > 0 ? +a.Start : hr.Start > 0 ? +hr.Start : match ? +match[1] * 60 + +match[2] : NaN;
        lessons.push({ name: name, time: start >= 0 && start < 1440 ? u.minutesTime(start) : '', order: start });
      }
      (day.Atoms || []).forEach(add);
      (day.AssistanceAtoms || []).forEach(add);
      if (lessons.length) days.push({ date: date, lessons: lessons.sort(function (a, b) { return a.order - b.order; }) });
    });
    return days.sort(function (a, b) { return a.date - b.date; });
  }

  function draw(days) {
    var height = 172, lines = [t('Rozvrh')];
    days.forEach(function (d) {
      height += 100 + 114 * Math.ceil(d.lessons.length / 4);
      lines.push(u.fmtDay(d.date) + ': ' + d.lessons.map(function (l) { return l.time + ' ' + l.name; }).join(', '));
    });
    if (height > 4096) return null;
    var canvas = h('canvas', { width: 1080, height: height, class: 'mod-timetable-image', role: 'img', 'aria-label': lines.join('. ') });
    var c = canvas.getContext('2d');
    function text(value, x, y, size, color, width, bold) {
      c.font = (bold ? 'bold ' : '') + size + 'px sans-serif';
      c.fillStyle = color;
      if (c.measureText(value).width > width) {
        value = Array.from(value).slice(0, 20);
        while (value.length && c.measureText(value.join('') + '…').width > width) value.pop();
        value = value.join('') + '…';
      }
      c.fillText(value, x, y);
    }
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, canvas.width, canvas.height);
    text(t('Rozvrh'), 48, 96, 59, '#142438', 615, true);
    c.textAlign = 'right';
    text(u.fmtDate(days[0].date, false) + ' – ' + u.fmtDate(days[days.length - 1].date, false), 1032, 94, 37, '#465970', 360);
    c.textAlign = 'left';
    var y = 124;
    days.forEach(function (d) {
      c.fillStyle = '#d7e2ee';
      c.fillRect(48, y, 984, 2);
      text(u.fmtWeekday(d.date, true), 48, y + 60, 42, '#0064b1', 972, true);
      d.lessons.forEach(function (l, i) {
        var x = 48 + i % 4 * 246, top = y + 86 + Math.floor(i / 4) * 114;
        text(l.name, x, top + 37, 43, '#142438', 224, true);
        text(l.time, x, top + 82, 35, '#465970', 224);
      });
      y += 100 + 114 * Math.ceil(d.lessons.length / 4);
    });
    return canvas;
  }

  function render(el) {
    if (!BK.user.hasModule('Timetable')) return el.append(ui.empty('lock', t('Tato funkce není pro váš účet dostupná.')));
    var token = BK.router.token(), session = BK.session, pid = BK.profile.id, selected = 'this';
    function current() {
      return token === BK.router.token() && session === BK.session && BK.profile && BK.profile.id === pid &&
        BK.mod('cleanShare') && BK.user.hasModule('Timetable');
    }
    var weeks = {}, output = h('div', { class: 'stack' });
    function choose(value) {
      selected = value;
      if (!weeks[value]) {
        var panel = weeks[value] = h('div', { class: 'stack' });
        var spec = value === 'this' ? BK.Q.timetableThisWeek() : BK.Q.timetableNextWeek();
        BK.load(spec, function (week) {
          if (!current()) return;
          if (!week || !Array.isArray(week.Days)) return panel.replaceChildren(ui.empty('calendar', t('Rozvrh se nepodařilo načíst.')));
          var days = schedule(week);
          if (!days.length) return panel.replaceChildren(ui.empty('calendar', t('Rozvrh je prázdný')));
          var canvas = draw(days), failure = t('Obrázek se nepodařilo vytvořit.');
          if (!canvas) return panel.replaceChildren(ui.empty('calendar', failure));
          var buttons = h('div', { class: 'mod-actions' });
          async function send(action) {
            if (!current() || selected !== value || !canvas.isConnected) return;
            for (var b of buttons.children) b.disabled = true;
            try {
              var url = canvas.toDataURL('image/png');
              if (!window.Android && !BK.ios) {
                h('a', { href: url, download: 'baka.png' }).click();
                return;
              }
              var result = await BK.native.timetableImage(pid, action, url.slice(url.indexOf(',') + 1));
              if (result && result.cancelled) return;
              if (!result || !result.ok) throw new Error(failure);
              if (current() && action === 'save') ui.toast(t(BK.ios ? 'Soubor byl uložen.' : 'Obrázek je ve Stažených souborech ve složce Baka.'));
            } catch (_) {
              if (current()) ui.toast(failure);
            } finally {
              for (var button of buttons.children) button.disabled = false;
            }
          }
          if (window.Android || BK.ios) buttons.append(ui.button({ label: 'Sdílet', block: true, onClick: function () { send('share'); } }));
          buttons.append(ui.button({ label: 'Uložit PNG', block: true, kind: 'secondary', onClick: function () { send('save'); } }));
          panel.replaceChildren(canvas, buttons);
        }, { el: panel });
      }
      output.replaceChildren(weeks[value]);
    }
    el.append(ui.list([ui.select({ label: 'Týden', value: selected, onChange: choose, options: [
      { value: 'this', label: 'Tento týden' }, { value: 'next', label: 'Příští týden' }
    ] }).el]), output);
    choose(selected);
  }

  BK.mods.add('cleanShare', 'timetable', 'Sdílet rozvrh', [
    'Na obrázku jsou jen dny, časy a předměty. Jména, školu, třídu, učebny i poznámky vynecháme.',
    'The image shows only dates, times and subjects. It leaves out names, school, class, rooms and notes.',
    'На зображенні лише дати, час і предмети. Без імен, школи, класу, кабінетів і нотаток.',
    'Ảnh chỉ có ngày, giờ và môn học. Không có tên người, trường, lớp, phòng hay ghi chú.'
  ], render);
})(window.BK);
