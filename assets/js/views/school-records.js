(function () {
  'use strict';
  var BK = window.BK;
  if (!BK.mods) return;
  var ui = BK.ui, u = BK.util, h = u.h, t = BK.t, id = 'schoolRecords';
  var labels = {
    'Školní záznamy': ['School records', 'Шкільні записи', 'Hồ sơ học tập'],
    'Správa archivu': ['Manage archive', 'Керування архівом', 'Quản lý kho lưu trữ'],
    'Záznam přístupů je zapnutý.': ['Access logging is on.', 'Журнал доступу ввімкнено.', 'Đang ghi nhật ký truy cập.'],
    'Začít ukládat pro tento účet': ['Start saving for this account', 'Почати зберігати для цього облікового запису', 'Bắt đầu lưu cho tài khoản này'],
    'Archiv od {date}': ['Archive started {date}', 'Початок архіву: {date}', 'Bắt đầu lưu từ {date}'],
    'Poslední změna: {date}': ['Last change: {date}', 'Остання зміна: {date}', 'Thay đổi gần nhất: {date}'],
    'Škola nemusí zpřístupnit starší pololetí ani všechny zprávy. Chybějící položky zůstávají v archivu v poslední známé podobě.': ['The school may limit past terms or messages. If an item disappears, the archive keeps its last known version.', 'Школа може обмежувати доступ до минулих семестрів або повідомлень. Якщо запис зникає, в архіві залишається його остання відома версія.', 'Trường có thể giới hạn học kỳ cũ hoặc tin nhắn. Nếu một mục biến mất, kho lưu trữ giữ lại phiên bản cuối cùng đã biết.'],
    'Při obnovení načtu i skryté zprávy. Zprávy neoznačím jako přečtené.': ['Refresh includes hidden messages and leaves unread messages unread.', 'Оновлення включає приховані повідомлення та не позначає їх як прочитані.', 'Khi làm mới, ứng dụng lấy cả tin nhắn ẩn và giữ nguyên trạng thái chưa đọc.'],
    'Obnovuji školní záznamy…': ['Refreshing school records…', 'Оновлюю шкільні записи…', 'Đang làm mới hồ sơ học tập…'],
    'Školní záznamy obnoveny.': ['School records refreshed.', 'Шкільні записи оновлено.', 'Đã làm mới hồ sơ học tập.'],
    'Neúplné načtení. Zkuste obnovit znovu: {items}': ['Some records could not be loaded. Retry refresh: {items}', 'Не всі записи завантажено. Повторіть оновлення: {items}', 'Không tải được một số hồ sơ. Hãy thử làm mới lại: {items}'],
    'Zatím nic uloženo. Obnovte data nebo otevřete příslušnou část aplikace.': ['Nothing saved here yet. Refresh or open this section in the app.', 'Тут ще немає записів. Оновіть дані або відкрийте цей розділ у застосунку.', 'Chưa lưu mục nào. Hãy làm mới hoặc mở mục này trong ứng dụng.'],
    'Druh záznamu': ['Record type', 'Тип запису', 'Loại hồ sơ'],
    'Období neuvedeno': ['Term not provided', 'Семестр не вказано', 'Không có thông tin học kỳ'],
    'Období': ['Term', 'Період', 'Học kỳ'],
    'Zachyceno: {date}': ['Captured: {date}', 'Зафіксовано: {date}', 'Ghi nhận: {date}'],
    'Další záznamy': ['More records', 'Ще записи', 'Xem thêm hồ sơ'],
    'Exportovat JSON': ['Export JSON', 'Експортувати JSON', 'Xuất JSON'],
    'Uložit nešifrovaný soubor?': ['Save an unencrypted file?', 'Зберегти незашифрований файл?', 'Lưu tệp không mã hóa?'],
    'Soubor obsahuje dostupné školní záznamy včetně textu zpráv a dřívějších verzí, bez příloh a protokolu přístupů. Uložte ho na soukromé místo.': ['The file includes available school records, message text and earlier versions. It excludes attachment files and the access log. Save it somewhere private.', 'Файл містить доступні шкільні записи, тексти повідомлень та попередні версії, без вкладень і журналу доступу. Збережіть його в приватному місці.', 'Tệp chứa hồ sơ hiện có, nội dung tin nhắn và các phiên bản trước, không gồm tệp đính kèm và nhật ký truy cập. Hãy lưu ở nơi riêng tư.'],
    'Soubor JSON uložen.': ['JSON file saved.', 'Файл JSON збережено.', 'Đã lưu tệp JSON.'],
    'Soubor se nepodařilo uložit. Zkuste jiné umístění.': ['Could not save the file. Try another location.', 'Не вдалося зберегти файл. Виберіть інше місце.', 'Không lưu được tệp. Hãy chọn vị trí khác.'],
    'Archiv je pro export příliš velký.': ['The archive is too large to export.', 'Архів завеликий для експорту.', 'Kho lưu trữ quá lớn để xuất.'],
    'Smazat místní archiv': ['Delete local archive', 'Видалити локальний архів', 'Xóa kho lưu trữ trên thiết bị'],
    'Smazat archiv a protokol tohoto účtu?': ['Delete this account’s archive and access log?', 'Видалити архів і журнал цього облікового запису?', 'Xóa kho lưu trữ và nhật ký của tài khoản này?'],
    'Ukládání pro tento účet se zastaví. Školní data zůstanou beze změny.': ['Saving stops for this account. School records on the server stay unchanged.', 'Збереження для цього облікового запису припиниться. Записи на сервері школи не зміняться.', 'Ứng dụng sẽ ngừng lưu cho tài khoản này. Hồ sơ trên máy chủ của trường không thay đổi.'],
    'Moje aktivita': ['My activity', 'Мої дії', 'Hoạt động của tôi'],
    'Zaznamenávat moje přístupy': ['Log my activity', 'Записувати мої дії', 'Ghi lại hoạt động của tôi'],
    'Jen tento účet v Baka na tomto zařízení. Ukládá čas, obrazovku, ID zprávy, název souboru nebo export.': ['Only this account in Baka on this device. Logs the time, screen, message ID, file name or export.', 'Лише цей обліковий запис у Baka на цьому пристрої. Записує час, екран, ID повідомлення, назву файлу або експорт.', 'Chỉ tài khoản này trong Baka trên thiết bị này. Ghi thời gian, màn hình, mã tin nhắn, tên tệp hoặc lần xuất.'],
    'Vymazat protokol přístupů?': ['Clear the access log?', 'Очистити журнал доступу?', 'Xóa nhật ký truy cập?'],
    'Žádné zaznamenané přístupy.': ['No activity logged yet.', 'Дій ще не записано.', 'Chưa ghi nhận hoạt động nào.'],
    'Zobrazená obrazovka': ['Viewed', 'Переглянуто', 'Đã xem'],
    'Školní hranice': ['School threshold', 'Поріг школи', 'Ngưỡng của trường'],
    'Archiv je prázdný.': ['The archive is empty.', 'Архів порожній.', 'Kho lưu trữ trống.'],
    'Stažení souboru': ['Downloaded', 'Завантажено', 'Đã tải xuống'],
    'Otevření souboru': ['Opened', 'Відкрито', 'Đã mở'],
    'Export záznamů': ['Records exported', 'Записи експортовано', 'Đã xuất hồ sơ']
  };
  Object.keys(labels).forEach(function (key) {
    var a = labels[key];
    if (!BK.I18N_DICT[key]) BK.I18N_DICT[key] = { en: a[0], uk: a[1], vi: a[2] };
  });

  var sources = {
    marks: ['Známky', 'Marks', 'ShowMarks'],
    marksFinal: ['Vysvědčení', 'Marks', 'ShowFinalMarks'],
    absence: ['Absence', 'Absence', 'ShowAbsence'],
    komensReceived: ['Přijaté', 'Komens', 'ShowReceivedMessages'],
    komensNoticeboard: ['Nástěnka', 'Komens', 'ShowNoticeBoardMessages'],
    komensSent: ['Odeslané', 'Komens', 'ShowSentMessages'],
    komensRating: ['Hodnocení', 'Komens', 'ShowRatingMessage'],
    komensApology: ['Omluvenky', 'Komens', 'ShowApologyMessages']
  };
  var actions = { view: 'Zobrazená obrazovka', download: 'Stažení souboru', open: 'Otevření souboru', export: 'Export záznamů' };
  var counts = { Ok: 'Omluvená absence', Missed: 'Neomluvená absence', Unsolved: 'Absence žáka', Late: 'Pozdní příchod',
    Soon: 'Brzký odchod', School: 'Nezapočtená absence', DistanceTeaching: 'Distanční výuka' };
  var generation = 0, pending, pendingView, requests = new Set(), observed = new WeakMap();

  function active() {
    return BK.profile && BK.profile.id && !BK.profile.oneTime && BK.user.data && (BK.user.isStudent() || BK.user.role() === 'parent') &&
      BK.mod(id) && !BK.mod('privacy') && !BK.setting('mod.safeMode');
  }
  function allowed(key) {
    var source = sources[key];
    return BK.user.hasRight(source[1], source[2]);
  }
  function available() { return Object.keys(sources).filter(allowed); }
  function archive() { return active() && BK.mods.get(id, null); }
  function owner() {
    var pid = BK.profile.id, session = BK.session, epoch = generation;
    return function () { return session === BK.session && epoch === generation && active() && pid === BK.profile.id; };
  }
  function save(db) {
    var saved = BK.mods.put(id, db);
    BK.events.emit('recordsChanged');
    return saved;
  }
  function list(value) { return Array.isArray(value) ? value : []; }
  function validId(v) { return Number.isSafeInteger(v) || (typeof v === 'string' && v.trim() && v.length <= 128 && !/[\x00-\x1f?#]/.test(v)); }
  function day(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d/.test(value)) return '';
    var d = u.parseDay(value);
    return d && u.isoDate(d) === value.slice(0, 10) ? value.slice(0, 10) : '';
  }
  function fields(row, names) {
    var result = {};
    names.forEach(function (key) {
      var v = row[key];
      if (typeof v === 'string' || typeof v === 'boolean' || Number.isFinite(v) || v === null) result[key] = v;
    });
    return result;
  }
  function scope(data, ts, cached) {
    var common = BK.user.settingModule('Common') || {}, term = common.ActualSemester || {}, year = common.ActualSchoolYear || {};
    var sy = data.SchoolYear, semester = data.SemesterId ?? data.Semester;
    var current = !validId(sy) || !validId(year.Id) || String(sy) === String(year.Id);
    // a cached response from before rollover doesn't belong to the new semester
    if (cached && (!validId(sy) || !validId(semester)) && Date.parse(term.From) > ts) return null;
    if (!validId(sy)) sy = year.Id ?? year.Name;
    if (!validId(semester) && current) semester = term.SemesterId ?? term.Id ?? BK.profile.semesterId;
    var result = {};
    if (validId(sy)) result.SchoolYear = sy;
    else result.capturedYear = u.schoolYear(new Date(ts));
    if (validId(semester)) result.SemesterId = semester;
    else if (current && day(term.From)) result.from = day(term.From);
    return result;
  }

  var subjectFields = ['Id', 'Name', 'Abbrev'];
  var gradeFields = ['Id', 'SubjectId', 'TeacherId', 'TeacherName', 'MarkDate', 'EditDate', 'Caption', 'Theme', 'Type', 'TypeNote',
    'MarkText', 'Weight', 'IsInvalidDate', 'VerbalEvaluation', 'IsPoints', 'PointsText', 'MaxPoints', 'CalculatedMarkText',
    'ClassRankText', 'ClassSize', 'MarkConfirmationState', 'ConfirmedWhen', 'TestDate', 'SubmittedDate', 'AssessmentDate',
    'PublishedDate', 'GradePublishedDate', 'IsLate', 'LatePenaltyApplied'];
  var dayFields = Object.keys(counts).concat(['Date', 'Id', 'SubjectId', 'HourId', 'AbsenceType', 'Type', 'Reason', 'AbsenceReason',
    'ReasonText', 'Note', 'Justification', 'ExcuseReason', 'ExcuseText', 'Description']);
  var subjectAttendance = Object.keys(counts).concat(['SubjectId', 'SubjectName', 'Base', 'LessonsCount', 'DaysCount', 'PercentageThreshold']);
  var certificateFields = ['SchoolYear', 'Semester', 'SemesterId', 'SemesterName', 'Grade', 'GradeName', 'Repeated', 'Closed',
    'CertificateDate', 'MarksAverage', 'AchievementText', 'AbsentHours', 'NotExcusedHours'];
  var messageFields = ['Id', 'Title', 'Subject', 'SentDate', 'DateFrom', 'DateTo', 'Type', 'MessageType', 'Read', 'Confirmed', 'ConfirmedWhen', 'Scale', 'RatingType'];

  function collect(db, key, data, ts, cached) {
    if (!data || data.Error || !Number.isSafeInteger(ts) || ts <= 0 || ts > 8640000000000000) return false;
    var changed = false, records = db[key] || {}, term;
    // only observed rows change. a shorter list isn't a deletion notice.
    function observe(kind, identity, value) {
      var k = JSON.stringify([term, kind, identity]);
      var item = records[k], last = item && item.versions[0];
      if (last) {
        if ((observed.get(item) || last.ts) >= ts) return;
        observed.set(item, ts);
        // a daily count set replaces the previous one, even if zeroes were omitted
        if (kind !== 'day') value = Object.assign({}, last.data, value);
        if (JSON.stringify(value) === JSON.stringify(last.data)) return;
      }
      if (!item) item = records[k] = { kind: kind, term: term, versions: [] };
      item.versions.unshift({ ts: ts, data: value });
      changed = true;
    }
    if (key === 'marks' || key === 'absence') {
      term = scope(data, ts, cached);
      if (!term) return false;
    }
    if (key === 'marks') {
      list(data.Subjects).forEach(function (s) {
        if (!s || !s.Subject || !validId(s.Subject.Id) || !Array.isArray(s.Marks)) return;
        var sid = String(s.Subject.Id);
        var row = fields(s, ['AverageText', 'PointsOnly', 'TemporaryMark', 'TemporaryMarkNote', 'SubjectNote']);
        row.Subject = fields(s.Subject, subjectFields);
        observe('subject', sid, row);
        var occurrences = new Map();
        s.Marks.forEach(function (m) {
          if (!m || (m.SubjectId != null && String(m.SubjectId).trim() !== sid.trim()) ||
              ![m.MarkText, m.PointsText, m.VerbalEvaluation].some(function (v) {
            return Number.isFinite(v) || (typeof v === 'string' && v.trim());
          })) return;
          var grade = fields(m, gradeFields);
          grade.SubjectId = s.Subject.Id;
          var identity = validId(m.Id) ? String(m.Id) : null;
          if (!identity) {
            if (!day(grade.MarkDate)) return;
            var fallback = JSON.stringify([grade.MarkDate, grade.TeacherId, grade.Caption, grade.Type]);
            var n = occurrences.get(fallback) || 0;
            occurrences.set(fallback, n + 1);
            identity = [fallback, n];
          }
          observe('mark', [sid, identity], grade);
        });
      });
    } else if (key === 'marksFinal') {
      list(data.CertificateTerms).forEach(function (c) {
        if (!c || !validId(c.SchoolYear) || !validId(c.Semester ?? c.SemesterId)) return;
        term = { SchoolYear: c.SchoolYear, SemesterId: c.Semester ?? c.SemesterId };
        observe('certificate', '', fields(c, certificateFields));
        var subjects = new Map();
        list(c.Subjects).forEach(function (s) { if (s && validId(s.Id)) subjects.set(String(s.Id), fields(s, subjectFields)); });
        list(c.FinalMarks).forEach(function (m) {
          if (!m || !validId(m.SubjectId) || !validId(m.MarkText)) return;
          var grade = fields(m, gradeFields), sid = String(m.SubjectId);
          if (subjects.has(sid)) grade.Subject = subjects.get(sid);
          observe('finalMark', sid, grade);
        });
      });
    } else if (key === 'absence') {
      list(data.Absences).forEach(function (a) {
        if (!a || !day(a.Date)) return;
        var row = fields(a, dayFields);
        var measured = Object.keys(counts).filter(function (k) { return row[k] != null; });
        if (!measured.length && !row.Type && !row.AbsenceType) return;
        if (measured.some(function (k) { return !/^\d+$/.test(String(row[k])) || !Number.isSafeInteger(Number(row[k])); })) return;
        observe('day', [day(a.Date), row.Id, row.HourId, row.SubjectId], row);
      });
      if (BK.user.hasRight('Absence', 'ShowAbsencePercentage')) {
        var threshold = Number(String(data.PercentageThreshold).replace(',', '.'));
        if (threshold > 0 && threshold <= 100) observe('threshold', '', fields(data, ['PercentageThreshold']));
        list(data.AbsencesPerSubject).forEach(function (s) {
          if (s && validId(s.SubjectId ?? s.SubjectName)) observe('attendanceSubject', String(s.SubjectId ?? s.SubjectName), fields(s, subjectAttendance));
        });
      }
    } else {
      (data.Message ? [data.Message] : list(data.Messages)).forEach(function (m) {
        if (!m || !validId(m.Id) || (typeof m.Text !== 'string' && typeof m.Title !== 'string' && typeof m.Subject !== 'string')) return;
        var msg = fields(m, messageFields);
        if (typeof m.Text === 'string') msg.Text = BK.sanitize.toText(m.Text);
        if (m.Sender && typeof m.Sender.Name === 'string') msg.Sender = fields(m.Sender, ['Name', 'Type']);
        if (Array.isArray(m.Attachments)) msg.Attachments = m.Attachments.filter(function (a) {
          return a && typeof a.Name === 'string';
        }).map(function (a) { return { Name: a.Name }; });
        observe('message', String(m.Id), msg);
      });
    }
    if (changed) {
      db[key] = records;
      db.updatedAt = Date.now();
    }
    return changed;
  }

  function receive(e) {
    var db = archive();
    if (!db || e.pid !== BK.profile.id || typeof e.path !== 'string') return;
    for (var req of requests) {
      if (req.session === BK.session && req.path === e.path && !req.owns()) return;
    }
    var key = Object.keys(sources).find(function (name) {
      var q = BK.Q[name];
      if (!q) return false;
      if (q.path === e.path) return e.method === q.method && (q.method === 'POST' || !e.body);
      return q.method === 'POST' && e.method === 'GET' && !e.body && e.path.startsWith(q.path + '/') && /^[^/?#]+$/.test(e.path.slice(q.path.length + 1));
    });
    if (!key || !allowed(key)) return;
    if (sources[key][1] === 'Komens') {
      if (e.method === 'POST' && (!e.data || !Array.isArray(e.data.Messages) || e.data.Message)) return;
      if (e.method === 'GET' && (!e.data || !e.data.Message)) return;
    }
    if (collect(db, key, e.data, e.ts, false)) save(db);
  }
  BK.events.on('response', receive);

  async function start() {
    if (!active()) return;
    var keys = available();
    var db = archive() || { startedAt: Date.now(), activity: {} };
    if (!archive()) save(db);
    var owns = owner();
    var rows = await Promise.all(keys.map(function (key) {
      var q = BK.Q[key];
      return BK.api.peek(q.method, q.path, q.body);
    }));
    if (!owns() || db !== archive()) return;
    var changed = false;
    rows.forEach(function (r, i) {
      if (r && allowed(keys[i]) && collect(db, keys[i], r.data, r.ts, true)) changed = true;
    });
    if (changed) save(db);
    // seed missing academic records on opt-in, leave hidden mail to explicit refresh
    await Promise.allSettled(keys.filter(function (key) {
      return !db[key] && BK.Q[key].method === 'GET' && allowed(key);
    }).map(function (key) { return refreshSource(key, owns); }));
  }
  BK.events.on('setting', function (e) {
    if (!['mod.schoolRecords', 'mod.privacy', 'mod.safeMode'].includes(e.key)) return;
    generation++;
    pending = pendingView = null;
    if (e.key === 'mod.schoolRecords' && e.value && BK.profile && !BK.profile.oneTime && !BK.mod('privacy')) {
      if (BK.user.data) start();
      else pending = owner();
    }
  });
  BK.events.on('user', function () {
    if (pending && pending()) { pending = null; start(); }
    if (pendingView && BK.user.data) {
      if (pendingView.owns()) audit('view', pendingView.name);
      pendingView = null;
    }
  });

  function latest(row) { return row.versions[0].data; }
  function rowsOf(db, key) {
    var rows = Object.values(db[key] || {});
    if (key === 'absence' && !BK.user.hasRight('Absence', 'ShowAbsencePercentage')) {
      return rows.filter(function (row) { return row.kind === 'day'; });
    }
    return rows;
  }
  function markSets() {
    var db = archive();
    if (!db || !allowed('marks')) return [];
    var sets = new Map(), subjects = new Map(), rows = rowsOf(db, 'marks');
    rows.forEach(function (row) {
      if (row.kind !== 'subject') return;
      var term = JSON.stringify(row.term), set = sets.get(term);
      if (!set) {
        set = Object.assign({ Subjects: [] }, row.term);
        sets.set(term, set);
      }
      var subject = Object.assign({ Marks: [] }, latest(row));
      set.Subjects.push(subject);
      subjects.set(term + ':' + subject.Subject.Id, subject);
    });
    rows.forEach(function (row) {
      if (row.kind !== 'mark') return;
      var m = latest(row);
      subjects.get(JSON.stringify(row.term) + ':' + m.SubjectId).Marks.push(m);
    });
    return Array.from(sets.values());
  }
  function attendance() {
    var db = archive();
    if (!db || !allowed('absence')) return [];
    var history = [], terms = new Map(), snapshots = [];
    rowsOf(db, 'absence').forEach(function (row) {
      row.versions.forEach(function (v) { history.push({ row: row, ts: v.ts, data: v.data }); });
    });
    history.sort(function (a, b) { return a.ts - b.ts; });
    history.forEach(function (v, i) {
      var key = JSON.stringify(v.row.term), state = terms.get(key);
      if (!state) {
        state = { days: new Map(), subjects: new Map(), meta: Object.assign({}, v.row.term) };
        terms.set(key, state);
      }
      if (v.row.kind === 'threshold') Object.assign(state.meta, v.data);
      else (v.row.kind === 'day' ? state.days : state.subjects).set(v.row, v.data);
      var next = history[i + 1];
      if (next && next.ts === v.ts && JSON.stringify(next.row.term) === key) return;
      snapshots.push({ ts: v.ts, data: Object.assign({ Absences: Array.from(state.days.values()),
        AbsencesPerSubject: Array.from(state.subjects.values()) }, state.meta) });
    });
    return snapshots;
  }

  function activity(db) {
    if (!db.activity) {
      // only parents could opt in before 0.35
      db.activity = { parent: { logging: !!db.logging, log: db.log } };
      delete db.logging;
      delete db.log;
    }
    var role = BK.user.role();
    return db.activity[role] || (db.activity[role] = { log: [] });
  }
  function audit(action, item) {
    var db = archive();
    if (!db || !activity(db).logging || !Object.prototype.hasOwnProperty.call(actions, action)) return;
    var name = typeof item === 'string' ? item.split(/[?#]/)[0].split(/[\\/]/).pop().trim() : '';
    if (action === 'view') name = /^[a-z0-9:_*/-]+$/i.test(item) ? item : '';
    if (action === 'export') name = 'JSON';
    if (!name || name.length > 256 || /[\x00-\x1f]|%[0-9a-f]{2}|(?:bearer|password|token)[\s:=_-]|\b(?:bearer|password|token)\b/i.test(name)) return;
    activity(db).log.unshift({ action: action, item: name, ts: Date.now() });
    save(db);
  }
  BK.events.on('route', function (route) {
    if (!route.pattern || !/^#\/[a-z\d:_*/-]+$/i.test(route.pattern) || !BK.profile || BK.profile.oneTime || !BK.mod(id) || BK.mod('privacy')) return;
    var name = route.pattern.slice(2), params = route.params || {};
    if (name.startsWith('komens/') && ['prijate', 'odeslane', 'nastenka', 'koncepty', 'hodnoceni', 'omluvenky'].includes(params.box)) {
      name = name.replace(':box', params.box);
    }
    if (/^(komens|platby|gdpr)\//.test(name) && /^[a-z\d_-]{1,64}$/i.test(params.id || '')) name = name.replace(':id', params.id);
    if (!BK.user.data) pendingView = { owns: owner(), name: name };
    else audit('view', name);
  });
  BK.schoolRecords = { markSets: markSets, attendance: attendance, audit: audit };

  // the same read-only list filter as komens, without opening message details
  function pageSpec(q, page, hidden) {
    var d = new Date(Date.now() + 86400000);
    return { method: 'POST', path: q.path, body: { DateFrom: '2000-01-01T00:00:00.000',
      DateTo: u.isoDate(d) + 'T' + d.toTimeString().slice(0, 8) + '.000', IncludeHidden: hidden,
      Pagination: { PageNumber: page, PageSize: 10 }, Search: null } };
  }
  async function refreshSource(key, current) {
    var q = BK.Q[key], pid = BK.profile.id, seen = new Set(), page = 0;
    var hidden = key === 'komensReceived' || key === 'komensSent';
    while (current() && allowed(key)) {
      var req = { session: BK.session, path: q.path, owns: owner() }, r;
      requests.add(req);
      try { r = await BK.api.fetch(page ? pageSpec(q, page, hidden) : q, { pid: pid, cache: false }); }
      finally { requests.delete(req); }
      if (!current() || !allowed(key) || !r.data || r.offline || r.fromCache || r.data.Error) return false;
      var data = r.data;
      if (q.method !== 'POST') return !data.HasMore && !data.IsPartial && Array.isArray(data[key === 'marks' ? 'Subjects' : key === 'marksFinal' ? 'CertificateTerms' : 'Absences']);
      if (!Array.isArray(data.Messages)) return false;
      var more = data.HasMore || data.HasNextPage || data.NextPage || data.NextPageToken || data.IsPartial || data.TotalCount > (page ? seen.size + data.Messages.length : data.Messages.length);
      if (!page && !hidden && !more) return true;
      if (page) {
        var before = seen.size;
        data.Messages.forEach(function (m) { if (m && validId(m.Id)) seen.add(String(m.Id)); });
        if (!more && data.Messages.length < 10) return true;
        if (seen.size === before) return false;
      }
      page++;
    }
    return false;
  }

  function termLabel(term) {
    return [term.SchoolYear, term.SemesterId != null && t('Pololetí') + ' ' + term.SemesterId, term.from].filter(Boolean).join(' · ') || t('Období neuvedeno');
  }
  function brief(kind, m, subject) {
    function part(label, value) { return value != null && value !== '' ? t(label) + ': ' + value : ''; }
    function name(s) { return s && (s.Name || s.Abbrev || s.Id); }
    if (kind === 'message') return [m.Title || m.Subject || t('Komens'), m.Sender && m.Sender.Name, u.fmtDateTime(m.SentDate)];
    if (kind === 'subject') return [name(m.Subject), part('Průměr', m.AverageText), m.TemporaryMark, m.SubjectNote];
    if (kind === 'certificate') return [t('Vysvědčení'), u.fmtDate(m.CertificateDate), part('Průměr', m.MarksAverage), part('Absence', m.AbsentHours), m.AchievementText];
    if (kind === 'threshold') return [t('Školní hranice'), m.PercentageThreshold];
    if (kind === 'day') return [u.fmtDate(m.Date), m.Type || m.AbsenceType].concat(Object.keys(counts).filter(function (k) { return Number(m[k]) > 0; })
      .map(function (k) { return part(counts[k], m[k]); }), m.Reason || m.AbsenceReason || m.ReasonText || m.Note || m.Justification || m.ExcuseReason || m.ExcuseText || m.Description);
    if (kind === 'attendanceSubject') return [m.SubjectName || m.SubjectId, m.Base != null && (m.LessonsCount ?? m.DaysCount) != null && m.Base + ' / ' + (m.LessonsCount ?? m.DaysCount)];
    return [(name(m.Subject) || subject || m.SubjectId) + ': ' + (m.PointsText || m.MarkText || m.VerbalEvaluation),
      m.Caption, u.fmtDate(m.MarkDate), m.Weight != null && t('Váha: {w}', { w: m.Weight })];
  }
  function details(item, subject) {
    ui.sheet({ title: item.term ? termLabel(item.term) : 'Komens', content: h('div', { class: 'k-sec k-local', style: { overflowWrap: 'anywhere' } },
      item.versions.map(function (v) {
        var m = v.data, parts = brief(item.kind, m, subject);
        return ui.card([h('div', { class: 'label' }, t('Zachyceno: {date}', { date: u.fmtDateTime(v.ts) })), h('strong', null, parts[0]),
          h('div', null, parts.slice(1).filter(Boolean).join(' · ')),
          m.EditDate && h('div', null, u.fmtDateTime(m.EditDate)),
          m.SentDate && h('div', null, [m.DateFrom, m.DateTo].filter(Boolean).map(u.fmtDateTime).join(' / ')),
          m.ConfirmedWhen && h('div', null, u.fmtDateTime(m.ConfirmedWhen)),
          h('div', { style: { whiteSpace: 'pre-wrap' } }, [m.Text, m.Theme, m.TypeNote, m.VerbalEvaluation, m.TemporaryMarkNote].filter(Boolean).join('\n')),
          list(m.Attachments).map(function (a) { return h('div', null, a.Name); })]);
      })) });
  }

  function render(el) {
    if (!active()) {
      el.append(ui.card(t(BK.mod('privacy') ? 'Skryto v režimu pro snímky obrazovky.' : BK.profile && BK.profile.oneTime ? 'Použijte uložený účet.' : 'Tato funkce není pro váš účet dostupná.')));
      return;
    }
    var token = BK.router.token(), owns = owner(), selected, term, limit = 30, busy = false;
    function current() { return token === BK.router.token() && owns(); }
    var status = h('p', { class: 'st-foot', role: 'status' });
    var header = h('div', { class: 'stack' }), content = h('div', { class: 'stack' });
    var settings = h('details', { class: 'mod-disclosure' });
    var refresh = ui.button({ label: 'Obnovit data', block: true, onClick: async function () {
      if (!current() || busy || !archive()) return;
      busy = refresh.disabled = true;
      status.textContent = t('Obnovuji školní záznamy…');
      var failures = [];
      for (var key of available()) {
        if (!current() || !archive()) return;
        try {
          if (!await refreshSource(key, current)) failures.push(t(sources[key][0]));
        } catch (e) { failures.push(t(sources[key][0])); }
      }
      if (!current()) return;
      busy = refresh.disabled = false;
      status.textContent = failures.length ? t('Neúplné načtení. Zkuste obnovit znovu: {items}', { items: failures.join(', ') }) : t('Školní záznamy obnoveny.');
      draw();
    } });
    var exportButton = ui.button({ label: 'Exportovat JSON', kind: 'secondary', block: true, onClick: async function () {
      if (!current() || busy || !archive()) return;
      var yes = await ui.dialog({ title: 'Uložit nešifrovaný soubor?',
        body: 'Soubor obsahuje dostupné školní záznamy včetně textu zpráv a dřívějších verzí, bez příloh a protokolu přístupů. Uložte ho na soukromé místo.',
        actions: [{ label: 'Zrušit' }, { label: 'Uložit', value: true }] });
      if (!yes || !current() || !archive()) return;
      var db = archive(), out = { startedAt: db.startedAt, updatedAt: db.updatedAt, exportedAt: Date.now() };
      var keys = available();
      keys.forEach(function (key) { out[key] = rowsOf(db, key); });
      if (!keys.some(function (key) { return out[key].length; })) { ui.toast(t('Archiv je prázdný.')); return; }
      exportButton.disabled = true;
      var result;
      try { result = await BK.native.transferFile('BAKARECORDS1:' + JSON.stringify(out, null, 2)); }
      catch (e) { result = { error: 'file' }; }
      if (!owns() || db !== archive()) return;
      if (result && result.ok) audit('export', 'JSON');
      if (!current()) return;
      exportButton.disabled = false;
      if (!result || !result.cancelled) ui.toast(t(result && result.ok ? 'Soubor JSON uložen.' : result && result.error === 'large' ?
        'Archiv je pro export příliš velký.' : 'Soubor se nepodařilo uložit. Zkuste jiné umístění.'));
    } });
    async function clear(logOnly) {
      if (!current() || busy || !archive()) return;
      var yes = await ui.dialog({ title: logOnly ? 'Vymazat protokol přístupů?' : 'Smazat archiv a protokol tohoto účtu?',
        body: logOnly ? null : 'Ukládání pro tento účet se zastaví. Školní data zůstanou beze změny.',
        actions: [{ label: 'Zrušit' }, { label: 'Smazat', kind: 'danger', value: true }] });
      if (!yes || !current() || !archive()) return;
      if (logOnly) { activity(archive()).log = []; save(archive()); }
      else { generation++; save(null); BK.router.refresh(); }
    }
    function draw() {
      if (!current() || busy) return;
      var db = archive(), keys = available();
      if (!db) {
        header.replaceChildren(ui.button({ label: 'Začít ukládat pro tento účet', block: true, onClick: function () { if (current()) start(); } }));
        return;
      }
      var tools = [settings];
      if (keys.length) {
        if (keys.some(function (key) { return sources[key][1] === 'Komens'; })) tools.push(h('p', { class: 'st-note' }, t('Při obnovení načtu i skryté zprávy. Zprávy neoznačím jako přečtené.')));
        tools.push(h('div', { class: 'mod-actions' }, refresh, keys.some(function (key) { return db[key]; }) ? exportButton : null));
      }
      var mine = activity(db);
      var toggle = ui.toggle({ label: 'Zaznamenávat moje přístupy', checked: !!mine.logging,
        meta: 'Jen tento účet v Baka na tomto zařízení. Ukládá čas, obrazovku, ID zprávy, název souboru nebo export.',
        onChange: function (on) {
          if (!current() || archive() !== db || mine !== activity(db)) return;
          mine.logging = on;
          if (on) selected = 'log';
          save(db);
        } });
      settings.replaceChildren(h('summary', null, t('Správa archivu'),
        mine.logging ? h('small', null, t('Záznam přístupů je zapnutý.')) : null),
        h('div', { class: 'stack' },
          h('p', { class: 'st-note' }, t('Archiv od {date}', { date: u.fmtDateTime(db.startedAt) }),
            db.updatedAt ? h('br') : null, db.updatedAt && t('Poslední změna: {date}', { date: u.fmtDateTime(db.updatedAt) })),
          h('p', { class: 'st-note' }, t('Škola nemusí zpřístupnit starší pololetí ani všechny zprávy. Chybějící položky zůstávají v archivu v poslední známé podobě.')),
          toggle.el,
          ui.button({ label: 'Smazat místní archiv', kind: 'danger', block: true, onClick: function () { return clear(false); } })));
      if (mine.logging || mine.log.length) keys.push('log');
      header.replaceChildren(...tools);
      content.replaceChildren();
      if (!keys.length) return;
      if (!keys.includes(selected)) selected = keys.find(function (key) { return db[key] && key !== 'log'; }) || keys[0];
      content.append(ui.select({ label: 'Druh záznamu', value: selected, options: keys.map(function (key) {
        return { value: key, label: key === 'log' ? 'Moje aktivita' : sources[key][0] };
      }), onChange: function (key) { selected = key; term = null; limit = 30; draw(); } }).el);
      var log = selected === 'log', rows = log ? mine.log : rowsOf(db, selected);
      if (!rows.length) {
        content.append(ui.card(t(log ? 'Žádné zaznamenané přístupy.' : 'Zatím nic uloženo. Obnovte data nebo otevřete příslušnou část aplikace.')));
        return;
      }
      if (log) content.append(ui.button({ label: 'Vymazat', kind: 'danger', block: true, onClick: function () { return clear(true); } }));
      var names = new Map();
      if (rows[0].term) {
        var terms = new Map();
        rows.forEach(function (row) { terms.set(JSON.stringify(row.term), termLabel(row.term)); });
        var choices = Array.from(terms.keys()).sort().reverse();
        if (!terms.has(term)) term = choices[0];
        content.append(ui.select({ label: 'Období', value: term, options: choices.map(function (k) { return { value: k, label: terms.get(k) }; }),
          onChange: function (value) { term = value; limit = 30; draw(); } }).el);
        rows = rows.filter(function (row) { return JSON.stringify(row.term) === term; });
        rows.forEach(function (row) {
          if (row.kind === 'subject') { var s = latest(row).Subject; names.set(String(s.Id), s.Name || s.Abbrev); }
        });
      }
      if (!log) rows.sort(function (a, b) {
        function date(row) { var m = latest(row); return Date.parse(m.SentDate || m.MarkDate || m.Date) || row.versions[0].ts; }
        return date(b) - date(a);
      });
      content.append(ui.list(rows.slice(0, limit).map(function (row) {
        if (log) return ui.row({ title: [t(actions[row.action]), row.item].join(' · '), meta: u.fmtDateTime(row.ts) });
        var data = latest(row), subject = names.get(String(data.SubjectId)), source = selected;
        if (source === 'marks' && BK.gradeHidden && (row.kind === 'subject'
          ? BK.gradeHidden(data.Subject.Id) : BK.gradeHidden(data.SubjectId, data))) {
          return ui.row({ title: subject || (data.Subject && data.Subject.Name) || t('Známka'), meta: t('Skrytá známka'),
            href: data.Id != null ? '#/znamky?mark=' + u.enc(data.Id) : '#/znamky' });
        }
        var parts = brief(row.kind, data, subject);
        return ui.row({ title: parts[0], meta: parts.slice(1).filter(Boolean).join(' · ') || u.fmtDateTime(row.versions[0].ts),
          value: row.versions.length > 1 ? '×' + row.versions.length : null,
          onClick: function () {
            if (!current() || db !== archive() || !allowed(source)) return;
            if (source === 'absence' && row.kind !== 'day' && !BK.user.hasRight('Absence', 'ShowAbsencePercentage')) return;
            if (row.kind === 'message') audit('view', 'schoolRecords/' + source + '/' + latest(row).Id);
            details(row, subject);
          } });
      })));
      if (rows.length > limit) content.append(ui.button({ label: 'Další záznamy', kind: 'secondary', block: true, onClick: function () { limit += 30; draw(); } }));
    }
    el.append(header, status, content);
    BK.events.on('recordsChanged', draw);
    function rightsChanged() {
      if (token !== BK.router.token()) return;
      if (!current() || busy) { header.replaceChildren(); content.replaceChildren(); }
      else draw();
    }
    function settingChanged(e) {
      if (['mod.schoolRecords', 'mod.privacy', 'mod.safeMode'].includes(e.key)) rightsChanged();
    }
    BK.events.on('user', rightsChanged);
    BK.events.on('setting', settingChanged);
    draw();
    return function () {
      BK.events.off('recordsChanged', draw);
      BK.events.off('user', rightsChanged);
      BK.events.off('setting', settingChanged);
    };
  }

  BK.mods.add(id, 'grades', 'Školní záznamy', [
    'Uchovejte známky, vysvědčení, absenci a zprávy Komens i po změně pololetí. Volitelně můžete zaznamenávat svou aktivitu v aplikaci.',
    'Keep marks, report cards, attendance and Komens messages across terms. You can also log your own activity in Baka.',
    'Зберігайте оцінки, табелі, відвідування та повідомлення Komens за різні семестри. За бажанням записуйте свої дії в Baka.',
    'Lưu điểm, học bạ, chuyên cần và tin nhắn Komens qua các học kỳ. Bạn cũng có thể ghi lại hoạt động của mình trong Baka.'
  ], render);
})();
