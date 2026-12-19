import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [, , role, dir] = process.argv;
const teacher = role === 'teacher';
const parent = role === 'parent';
const entries = {};
let serial = 0;
function fixture(path, body, method = 'GET') {
  const name = `response-${++serial}`;
  entries[name] = { url: '/api/3' + path, method };
  writeFileSync(join(dir, name + '.json'), JSON.stringify(body));
}

// local calendar days stay put across daylight saving changes
const today = new Date();
const year = today.getFullYear() - (today.getMonth() < 6 ? 1 : 0);
const monday = -((today.getDay() + 6) % 7);
const previousSchoolDay = monday === 0 ? -3 : Math.min(-1, monday + 4);
function date(offset) {
  return new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() + offset)).toISOString().slice(0, 10);
}

const week = JSON.parse(readFileSync(new URL('../core/tests/data/sync/week.json', import.meta.url)));
const classroom = week.Classes[0];
const group = week.Groups[0];
const [math, physics, czech, english, history, pe] = week.Subjects;
const it = { Id: 'I7', Abbrev: 'IT', Name: 'Informatika' };
const geography = { Id: 'Z8', Abbrev: 'Z', Name: 'Zeměpis' };
const biology = { Id: 'B9', Abbrev: 'Bi', Name: 'Biologie' };
const chemistry = { Id: 'H0', Abbrev: 'Ch', Name: 'Chemie' };
week.Subjects = [math, physics, czech, english, history, pe, it, geography, biology, chemistry];
const schedule = [
  [math, english, czech, it, physics, history],
  [biology, czech, math, geography, chemistry, english, pe],
  [physics, english, geography, math, it, czech],
  [chemistry, history, czech, biology, english, pe],
  [english, math, czech, physics, history]
];
const instructors = new Map(week.Subjects.map((s, i) => [s, week.Teachers[i % week.Teachers.length]]));
const rooms = new Map([[physics, 'R0'], [biology, 'R0'], [chemistry, 'R0'], [it, 'R2'], [pe, 'R3']]);
const students = ['Alex', 'Robin', 'Ema', 'Tobiáš'].map((Name, i) => ({
  Id: `S${i}`, Name, FullName: `${Name}, 2.B`, Class: classroom, StudyYear: 10
}));
const rights = {
  Komens: ['ShowReceivedMessages', 'ShowNoticeBoardMessages', 'ShowSentMessages', 'SendMessages'],
  ...(teacher ? { ClassBook: [], Marking: [] } : {
    Marks: parent ? ['ShowMarks', 'PredictMarks', 'CanConfirmClassification'] : ['ShowMarks', 'PredictMarks']
  }),
  Timetable: ['ShowTimetable'], Homeworks: ['ShowHomeworks'], Events: ['ShowEvents'],
  ...(!teacher && { Absence: ['ShowAbsence', 'ShowAbsencePercentage'], Subjects: ['ShowSubjects', 'ShowSubjectThemes'] }),
  Substitutions: ['ShowSubstitutions']
};
const name = teacher ? 'Iva Vzorová' : parent ? 'Dana Ukázková' : 'Alex';
fixture('', { ApiVersion: '3.52.1' });
fixture('/webmodule', { WebModules: [] });
fixture('/user', {
  UserUID: `9999/DEMO-${role}`, SchoolOrganizationName: 'Ukázková škola',
  FullUserName: name, FullName: role === 'student' ? students[0].FullName : name,
  UserType: parent ? 'parents' : role, UserTypeText: teacher ? 'učitelka' : parent ? 'rodič' : 'žák',
  Class: role === 'student' ? classroom : null, TeacherClasses: teacher ? week.Classes : null,
  Students: teacher ? [] : [students[0]],
  EnabledModules: Object.entries(rights).map(([Module, Rights]) => ({ Module, Rights })),
  SettingModules: { Marking: { RequiredClassificationConfirmation: parent }, Timetable: { HoursDefinition: week.Hours } }
});

const grades = [
  [math, 'Lineární rovnice', [2, 1, 2, 1]], [physics, 'Mechanika', [1, 2, 1, 2, 3]],
  [czech, 'Diktát', [1, 1, 1, 2, 1]], [english, 'Past Simple', [2, 1, 1, 1, 1, 1]],
  [history, 'Zámořské objevy', [1, 3, 2, 1, 1]], [pe, 'Florbal', [1, 1]],
  [it, 'Algoritmy', [1, 1, 2, 1, 1]], [geography, 'Severní Evropa', [1, 2, 2, 1]],
  [biology, 'Buňka', [1, 2, 1, 1, 1]], [chemistry, 'Soli', [2, 3, 2, 1]]
];
function average(marks) {
  const sum = marks.reduce((n, m) => n + m.Weight * m.MarkText, 0);
  return (sum / marks.reduce((n, m) => n + m.Weight, 0)).toFixed(2).replace('.', ',');
}
function lessonDay(subject, direction) {
  for (let distance = 1; distance <= 7; distance++) {
    const day = direction * distance;
    if (schedule[(day - monday + 7) % 7]?.includes(subject)) return day;
  }
  throw new Error(`Missing lesson: ${subject.Name}`);
}
const subjects = grades.filter(([s]) => !teacher || s === math).map(([Subject, topic, scores]) => {
  const captions = Subject === math ? [topic, 'Domácí úkol', 'Soustavy rovnic', 'Práce v hodině']
    : [topic, 'Práce v hodině', 'Opakování', 'Písemná práce', 'Samostatná práce', 'Projekt'];
  const weights = Subject === math ? [3, 1, 3, 1] : [1, 2, 1, 3, 1, 1];
  const last = lessonDay(Subject, -1);
  const Marks = scores.map((score, i) => {
    const MarkDate = date(last - 7 * i) + 'T12:00:00';
    return { Id: `${Subject.Id}-${i}`, SubjectId: Subject.Id, TeacherId: instructors.get(Subject).Id,
      MarkDate, EditDate: MarkDate, Caption: captions[i], MarkText: String(score), Weight: weights[i],
      IsNew: Subject === math && i === 0, MarkConfirmationState: 'Unconfirmed' };
  });
  return { Subject, Marks, AverageText: average(Marks), MarkPredictionEnabled: true };
});
assert.equal(subjects[0].AverageText, '1,75');
const MarkOptions = ['výborný', 'chvalitebný', 'dobrý', 'dostatečný', 'nedostatečný'].map((Name, i) => ({
  Id: String(i + 1), Abbrev: String(i + 1), Name
}));
if (teacher) {
  const Headers = subjects[0].Marks;
  const Marks = students.flatMap((s, i) => Headers.map((h, j) => ({ ...h, Id: `${s.Id}-${h.Id}`,
    HeaderId: h.Id, StudentId: s.Id, MarkValue: i ? String(1 + (i + j) % 3) : h.MarkText
  })));
  fixture('/marking/atoms', { Atoms: [{ Id: 'math', Name: 'Matematika 2.B', Subject: math }] });
  fixture('/marking/marks/math', { ReadOnly: true, Headers, Marks, MarkOptions, Teachers: week.Teachers,
    Students: students.map(s => ({ Id: s.Id, DisplayName: s.Name, ClassId: classroom.Id })) });
  fixture('/classbook/lessonTags', []);
} else {
  fixture('/marks', { Subjects: subjects, MarkOptions });
  fixture('/marks/what-if', {}, 'POST');
  for (const { Subject, Marks } of subjects) {
    fixture('/subjects/themes/' + Subject.Id, {
      Themes: Marks.map(mark => ({ Date: mark.MarkDate, Theme: mark.Caption }))
    });
  }
  fixture('/subjects', { Subjects: week.Subjects.map(s => ({ SubjectID: s.Id, SubjectName: s.Name,
    SubjectAbbrev: s.Abbrev, TeacherID: instructors.get(s).Id, TeacherName: instructors.get(s).Name })) });
  fixture('/absence/student', { PercentageThreshold: 25, Absences: [{ Date: date(monday - 7), Ok: 2 }],
    AbsencesPerSubject: week.Subjects.map(s => ({ SubjectName: s.Name, SubjectId: s.Id,
      Base: [math, english].includes(s) ? 1 : 0, LessonsCount: 6 * schedule.filter(day => day.includes(s)).length })) });
}

const tasks = [
  [math, 'Na straně 42 vyřešte rovnice 3a až 3d. U poslední udělejte zkoušku.'],
  [pe, 'Připravte ve dvojici pětiminutovou rozcvičku před florbalem.'],
  [english, 'Napište šest vět o víkendu. Použijte aspoň tři nepravidelná slovesa.']
];
const Homeworks = tasks.filter(([s]) => !teacher || instructors.get(s) === week.Teachers[0]).map(([Subject, Content]) => ({
  ID: `HW-${Subject.Id}`, Subject, Teacher: instructors.get(Subject), Class: classroom, Group: group, Content,
  DateStart: date(lessonDay(Subject, -1)), DateEnd: date(lessonDay(Subject, 1)), Attachments: [], Finished: false
}));
fixture(`/homeworks?from=${year}-06-30&to=${year + 1}-09-01`, { Homeworks });
fixture('/homeworks/count-actual', Homeworks.length);

const changes = [];
function classbook(day) {
  const Hours = day.Atoms.map(a => {
    const Subject = week.Subjects.find(s => s.Id === a.SubjectId);
    const LessonId = `${day.Date}-${a.HourId}`;
    const hour = week.Hours.find(h => h.Id === a.HourId);
    fixture(`/lesson/${LessonId}/past`, { LastTheme: Subject === math ? 'Soustavy rovnic' : 'Vedení míčku' });
    fixture(`/lesson/${LessonId}/absence`, { Hours: [hour], AbsencesGroups: [{ Group: group,
      AbsentTypeOptions: [{ AbsentType: 'NoAbsent' }, { AbsentType: 'Absent' }],
      StudentsAbsences: students.map(Student => ({ Student, Absences: [{ HourId: hour.Id, AbsentType: 'NoAbsent' }] }))
    }] });
    fixture(`/lesson/${LessonId}/studentsTimetable`, { StudentTimetables: students.map(s => ({ Id: s.Id, Hours: [hour] })) });
    return { ...a, Id: LessonId, LessonId, Subject, HourCaption: hour.Caption, ClassBookLevel: 'SecondLevel',
      Groups: [group], EditableGroups: [group.Id] };
  });
  return { Date: day.Date, DayType: day.DayType, Hours };
}

for (const offset of [-14, -7, 0, 7, 14]) {
  const start = monday + offset;
  const Days = schedule.map((lessons, i) => {
    const Date = date(start + i);
    const Atoms = lessons.map((s, j) => {
      const hour = week.Hours[j + 2];
      const homework = Homeworks.find(hw => hw.Subject === s && hw.DateEnd === Date);
      const atom = { HourId: hour.Id, Start: hour.Start, Duration: hour.Duration, GroupIds: [group.Id],
        SubjectId: s.Id, TeacherId: instructors.get(s).Id, RoomId: rooms.get(s) || 'R1', CycleIds: ['1'],
        HomeworkIds: homework ? [homework.ID] : [] };
      if (s === physics && i === 0) atom.PlannedClasification = { Description: 'Písemka: rychlost a dráha', Weight: 2 };
      if (s === math && i === 2 && offset === 0) {
        atom.RoomId = 'R2';
        atom.Change = { ChangeType: 'RoomChanged', Description: 'Místo učebny 105 půjdeme do S12.' };
        changes.push({ ...atom.Change, Day: Date, BeginTime: hour.BeginTime, EndTime: hour.EndTime,
          ChangeLessonInfo: { SubjectAbbrev: s.Abbrev, ClassAbbrev: classroom.Abbrev, RoomAbbrev: 'S12' } });
      }
      if (start + i < 0 && atom.TeacherId === week.Teachers[0].Id) atom.Theme = s === math ? 'Lineární rovnice' : 'Florbal';
      return atom;
    });
    return { Date, DayOfWeek: i + 1, DayType: 'WorkDay', Atoms };
  });
  const school = { ...week, Days, Cycles: [{ Id: '1', Name: 'Každý týden', Abbrev: '1' }] };
  const mine = teacher ? { ...school, Days: Days.map(d => ({ ...d, Atoms: d.Atoms.filter(a => a.TeacherId === week.Teachers[0].Id) })) } : school;
  const query = `?date=${date(start)}`;
  fixture('/timetable/actual' + query, mine);
  fixture('/timetable/actual/class/' + classroom.Id + query, school);
  if (offset === 14) {
    fixture('/timetable/permanent', mine);
    fixture('/timetable/permanent/class/' + classroom.Id, school);
  }
  if (teacher) {
    const days = mine.Days.map(classbook);
    for (const i of [5, 6]) days.push({ Date: date(start + i), DayType: 'Weekend', Hours: [] });
    fixture(`/classbook?from=${date(start)}T00:00:00.000&to=${date(start + 6)}T00:00:00.000`, { Days: days });
  }
}
fixture('/substitutions', { Changes: changes });
fixture('/substitutions/cycles', { CyclesInfo: [] });
for (const [from, to] of [[-7, -1], [-14, -1], [7, 20]]) {
  fixture(`/substitutions?from=${date(monday + from)}&to=${date(monday + to)}`, { Changes: [] });
}

const eventDay = date(monday + 9);
const event = { Id: 'E1', Title: 'Turnaj ve florbalu', Description: 'Sraz týmů ve 14:45 u šaten.',
  EventType: { Id: 'sport', Name: 'Sport' }, Rooms: [week.Rooms[3]], Classes: [classroom],
  Times: [{ StartTime: eventDay + 'T15:00:00', EndTime: eventDay + 'T16:30:00' }] };
fixture('/events', { Events: [event] });
fixture('/events/my', { Events: [event] });
const regular = {
  Abbreviation: 'OBECNA', Name: 'Obecná zpráva', HasTitle: true,
  RecipientsTypes: [{ Code: 'U', Name: 'Učitel', TypeOfSelection: 'ONE',
    Recipients: week.Teachers.filter(t => !teacher || t !== week.Teachers[0]).map(t => ({ Code: t.Id, Name: t.Name })) }]
};
const messageTypes = [regular];
if (!teacher) messageTypes.push({
  Abbreviation: 'OMLUVENKA', Name: 'Omluvenka', HasTitle: true,
  RecipientsTypes: [{ Code: 'TU', Name: 'Třídní učitelka', TypeOfSelection: 'ZERO' }]
});
fixture('/komens/message-types?asDirector=false', { MessageTypes: messageTypes });
fixture('/komens/concepts/count', 0);
fixture('/komens/messages/sent', { Messages: [] }, 'POST');
function mailbox(box, letters) {
  const Messages = letters.map(([sender, Title, Text], i) => {
    const Sender = { ...week.Teachers[sender], Type: 'teacher' };
    const Message = { Id: `${box}-${i}`, Title, Text, Sender, RelevantName: Sender.Name, Attachments: [],
      Type: box === 'received' ? 'OBECNA' : 'NASSKO', CanAnswer: box === 'received', Read: box !== 'received' || i > 0,
      SentDate: date(previousSchoolDay - 7 * i) + 'T13:15:00' };
    fixture(`/komens/messages/${box}/${Message.Id}`, { Message });
    fixture(`/komens/message-types/reply/${Message.Id}?asDirector=false`, { MessageTypes: [{ ...regular,
      RecipientsTypes: [{ ...regular.RecipientsTypes[0], Recipients: [{ Code: Sender.Id, Name: Sender.Name, IsDefault: true }] }] }] });
    return Message;
  });
  fixture(`/komens/messages/${box}`, { Messages }, 'POST');
}
mailbox('received', [
  teacher ? [1, 'Rozpis turnaje', 'Ivo, vezmeš si prosím první zápas jako rozhodčí? Já připravím branky.']
    : parent ? [0, 'Konzultace pro rodiče', 'Dobrý den, po turnaji budu do pěti v učebně 105. Můžeme probrat, jak si Alex vede v matematice.']
      : [0, 'Lineární rovnice', 'Alexi, postup máš dobře. Zkontroluj ještě znaménko před závorkou v posledním příkladu.'],
  [1, 'Ztráty a nálezy', 'V počítačové učebně zůstala modrá láhev s nálepkou tučňáka. Je u mě v kabinetu.']
]);
mailbox('noticeboard', [[4, event.Title, 'Příští středu od tří hrajeme v tělocvičně. Přijďte fandit 2.B!']]);
fixture('/komens/messages/unread', { ReceivedCount: 1, NoticeboardCount: 0 });
writeFileSync(join(dir, '_manifest.json'), JSON.stringify({ entries }));
