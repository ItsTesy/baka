use crate::canon;

const TEXTS: &[(&str, [&str; 4])] = &[
    ("tt.title1", ["Změna rozvrhu", "Timetable change", "Зміна розкладу", "Thay đổi thời khóa biểu"]),
    ("tt.titleN", ["Změny rozvrhu", "Timetable changes", "Зміни розкладу", "Các thay đổi thời khóa biểu"]),
    ("tt.removed", ["{subject} odpadá", "{subject} is cancelled", "{subject} скасовано", "{subject} bị hủy"]),
    ("tt.absence", ["{subject}: absence", "{subject}: absence", "{subject}: відсутність", "{subject}: vắng mặt"]),
    ("tt.added", ["nová hodina: {subject}", "new lesson: {subject}", "новий урок: {subject}", "tiết mới: {subject}"]),
    ("tt.substitution", ["suplování: {subject}", "substitution: {subject}", "заміна: {subject}", "dạy thay: {subject}"]),
    (
        "tt.room",
        [
            "{subject}: změna místnosti na {room}",
            "{subject}: room changed to {room}",
            "{subject}: зміна кімнати на {room}",
            "{subject}: đổi sang phòng {room}",
        ],
    ),
    (
        "tt.roomUnknown",
        ["{subject}: změna místnosti", "{subject}: room changed", "{subject}: зміна кімнати", "{subject}: đổi phòng học"],
    ),
    ("tt.other", ["{subject}: změna", "{subject}: change", "{subject}: зміна", "{subject}: thay đổi"]),
    (
        "tt.released",
        [
            "{subject}: uvolnění z hodiny",
            "{subject}: released from the lesson",
            "{subject}: звільнення від уроку",
            "{subject}: được nghỉ tiết",
        ],
    ),
    (
        "tt.reverted",
        [
            "zrušená změna (bylo: {what})",
            "change withdrawn (was: {what})",
            "зміну скасовано (було: {what})",
            "đã hủy thay đổi (trước đó: {what})",
        ],
    ),
    ("tt.lesson", ["hodina", "lesson", "урок", "tiết học"]),
    ("tt.hour", ["{n}. hod", "lesson {n}", "{n} урок", "tiết {n}"]),
    ("brief.title", ["Zítra: {day}", "Tomorrow: {day}", "Завтра: {day}", "Ngày mai: {day}"]),
    ("brief.homework", ["Úkoly k odevzdání", "Homework due", "Завдання до здачі", "Bài tập đến hạn"]),
    ("brief.free", ["Bez vyučování", "No lessons", "Занять немає", "Không có tiết học"]),
    ("brief.noEntry", ["Zítřek v rozvrhu není.", "Tomorrow is not listed in the timetable.", "Завтрашнього дня немає в розкладі.", "Thời khóa biểu không có ngày mai."]),
    ("private", ["Otevřete Baku pro podrobnosti.", "Open Baka for details.", "Відкрийте Baka, щоб переглянути подробиці.", "Mở Baka để xem chi tiết."]),
    ("more", ["a další: {count}", "and {count} more", "і ще {count}", "và {count} mục khác"]),
    ("day.Celebration", ["státní svátek", "public holiday", "державне свято", "ngày lễ"]),
    ("day.DirectorDay", ["ředitelské volno", "headmaster's day off", "вихідний за рішенням директора", "ngày nghỉ của nhà trường"]),
    ("day.Holiday", ["prázdniny", "school holidays", "канікули", "kỳ nghỉ"]),
    ("day.Weekend", ["víkend", "weekend", "вихідні", "cuối tuần"]),
    ("marks.title1", ["Nová známka", "New mark", "Нова оцінка", "Điểm mới"]),
    ("marks.titleN", ["Nové známky", "New marks", "Нові оцінки", "Các điểm mới"]),
    ("marks.changed", ["Změněná známka", "Changed mark", "Змінена оцінка", "Điểm đã thay đổi"]),
    ("marks.weight", ["váha {weight}", "weight {weight}", "вага {weight}", "hệ số {weight}"]),
    ("komens.title1", ["Nová zpráva", "New message", "Нове повідомлення", "Tin nhắn mới"]),
    ("komens.titleN", ["Nové zprávy", "New messages", "Нові повідомлення", "Các tin nhắn mới"]),
    ("komens.notice", ["Nástěnka", "Noticeboard", "Дошка оголошень", "Bảng thông báo"]),
    ("hw.title1", ["Nový úkol", "New homework", "Нове домашнє завдання", "Bài tập mới"]),
    ("hw.titleN", ["Nové úkoly", "New homework", "Нові домашні завдання", "Các bài tập mới"]),
    ("hw.changes", ["Změny úkolů", "Homework updates", "Зміни в домашніх завданнях", "Cập nhật bài tập"]),
    ("hw.changed", ["Změněný úkol", "Changed homework", "Змінене домашнє завдання", "Bài tập đã thay đổi"]),
    ("hw.cancelled", ["Zrušený úkol", "Cancelled homework", "Скасоване домашнє завдання", "Bài tập đã hủy"]),
    ("hw.reminder", ["Zítra odevzdat", "Homework due tomorrow", "Здати завтра", "Bài tập đến hạn ngày mai"]),
    ("ev.reminder", ["Nadcházející akce", "Upcoming events", "Майбутні події", "Sự kiện sắp tới"]),
    ("classification", ["Plánovaná klasifikace", "Upcoming assessment", "Заплановане оцінювання", "Bài kiểm tra sắp tới"]),
    ("measures", ["Výchovná opatření", "Educational measures", "Виховні заходи", "Biện pháp giáo dục"]),
    ("measure.new", ["Nové výchovné opatření", "New educational measure", "Новий виховний захід", "Biện pháp giáo dục mới"]),
    ("measure.changed", ["Změněné výchovné opatření", "Changed educational measure", "Змінений виховний захід", "Biện pháp giáo dục đã thay đổi"]),
    ("payments", ["Pravidelné platby", "Regular payments", "Регулярні платежі", "Khoản thanh toán định kỳ"]),
    ("pay.new", ["Nová platba", "New payment", "Новий платіж", "Khoản thanh toán mới"]),
    ("pay.changed", ["Změna platby", "Payment changed", "Платіж змінено", "Khoản thanh toán đã thay đổi"]),
    ("pay.due", ["Platba k úhradě", "Payment due", "До сплати", "Khoản thanh toán đến hạn"]),
    ("hw.line", ["{subject}, odevzdat do {date}", "{subject}, due {date}", "{subject}, здати до {date}", "{subject}, hạn nộp {date}"]),
    ("ev.title1", ["Nová akce", "New event", "Нова подія", "Sự kiện mới"]),
    ("ev.titleN", ["Nové akce", "New events", "Нові події", "Các sự kiện mới"]),
    ("sys.failTitle", ["Synchronizace nefunguje", "Sync is not working", "Синхронізація не працює", "Đồng bộ không hoạt động"]),
    (
        "sys.failText",
        [
            "Nepodařilo se kontaktovat školní server. Zkontrolujte svoje připojení k internetu.",
            "Cannot reach your school server. Please check your internet connection.",
            "Не вдалося зв'язатися зі шкільним сервером. Перевірте підключення до інтернету.",
            "Không thể kết nối máy chủ của trường. Vui lòng kiểm tra kết nối internet.",
        ],
    ),
    ("sys.authTitle", ["Přihlášení vypršelo", "Your sign-in has expired", "Термін входу минув", "Phiên đăng nhập đã hết hạn"]),
    (
        "sys.authText",
        [
            "Přihlášení pro Váš účet {name} vypršelo. Vložte prosím heslo znovu.",
            "Your authorization for profile {name} has expired. Please re-enter the password to continue.",
            "Термін входу до вашого облікового запису {name} минув. Будь ласка, введіть пароль ще раз.",
            "Phiên đăng nhập của tài khoản {name} đã hết hạn. Vui lòng nhập lại mật khẩu để tiếp tục.",
        ],
    ),
    ("w.updated", ["aktualizováno {time}", "updated {time}", "оновлено {time}", "đã cập nhật {time}"]),
    ("w.offline", ["offline, data z {time}", "offline, data from {time}", "офлайн, дані з {time}", "ngoại tuyến, dữ liệu lúc {time}"]),
    ("w.noLessons", ["dnes nemáte vyučování", "no lessons today", "сьогодні немає уроків", "hôm nay không có tiết học"]),
    ("w.notLoaded", ["rozvrh zatím není stažený", "no timetable yet", "розклад ще не завантажено", "thời khóa biểu chưa được tải"]),
    ("w.noProfile", ["nejste přihlášeni", "not signed in", "ви не ввійшли", "chưa đăng nhập"]),
    ("w.refresh", ["obnovit", "refresh", "оновити", "làm mới"]),
    ("w.free", ["volno", "free", "вільно", "nghỉ"]),
    ("w.released", ["uvolněn", "released", "звільнений", "được nghỉ"]),
    ("w.cancelled", ["odpadá", "cancelled", "скасовано", "đã hủy"]),
    ("w.added", ["nová hodina", "new lesson", "новий урок", "tiết mới"]),
    ("w.room", ["změna místnosti na {room}", "room changed to {room}", "зміна кімнати на {room}", "đổi sang phòng {room}"]),
    ("w.roomUnknown", ["změna místnosti", "room changed", "зміна кімнати", "đổi phòng học"]),
    ("w.teacher", ["suplování: {teacher}", "teacher changed to {teacher}", "заміна: {teacher}", "dạy thay: {teacher}"]),
    ("w.teacherUnknown", ["suplování", "teacher changed", "заміна", "dạy thay"]),
];

const WEEKDAYS: [[&str; 7]; 4] = [
    ["Po", "Út", "St", "Čt", "Pá", "So", "Ne"],
    ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"],
    ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "CN"],
];

const EN_MONTHS: [&str; 12] = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

fn index(lang: &str) -> usize {
    crate::settings::LANGUAGES.iter().position(|l| *l == lang).unwrap_or(0)
}

pub fn t(lang: &str, key: &str) -> String {
    match TEXTS.iter().find(|(k, _)| *k == key) {
        Some((_, texts)) => texts[index(lang)].to_string(),
        None => key.to_string(),
    }
}

pub fn tf(lang: &str, key: &str, vars: &[(&str, &str)]) -> String {
    let mut out = t(lang, key);
    for (name, value) in vars {
        out = out.replace(&format!("{{{name}}}"), value);
    }
    out
}

/// "Út 7. 10." in czech
pub fn day_label(lang: &str, date: &str) -> String {
    let (Some((_, m, d)), Some(wd)) = (canon::parse_date(date), canon::weekday(date)) else {
        return date.to_string();
    };
    let i = index(lang);
    let wd = WEEKDAYS[i][wd as usize];
    match i {
        1 => format!("{wd} {d} {}", EN_MONTHS[(m - 1) as usize]),
        2 => format!("{wd} {d}.{m:02}"),
        3 => format!("{wd} {d}/{m}"),
        _ => format!("{wd} {d}. {m}."),
    }
}

pub fn short_date(lang: &str, date: &str) -> String {
    let Some((_, m, d)) = canon::parse_date(date) else { return date.to_string() };
    match index(lang) {
        1 => format!("{d} {}", EN_MONTHS[(m - 1) as usize]),
        2 => format!("{d}.{m:02}"),
        3 => format!("{d}/{m}"),
        _ => format!("{d}. {m}."),
    }
}

pub fn hour_label(lang: &str, caption: &str) -> String {
    tf(lang, "tt.hour", &[("n", caption)])
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn texts() {
        for (key, texts) in TEXTS {
            let names = |s: &str| {
                let mut v: Vec<String> = s.split('{').skip(1).filter_map(|p| p.split_once('}')).map(|p| p.0.into()).collect();
                v.sort();
                v
            };
            for s in texts {
                assert!(!s.is_empty(), "{key}");
                assert_eq!(names(s), names(texts[0]), "{key} placeholders");
            }
        }
    }

    #[test]
    fn labels() {
        assert_eq!(day_label("cs", "2026-10-06"), "Út 6. 10.");
        assert_eq!(day_label("en", "2026-10-06"), "Tue 6 Oct");
        assert_eq!(day_label("xx", "2026-10-11"), "Ne 11. 10.");
        assert_eq!(hour_label("cs", "3"), "3. hod");
        assert_eq!(tf("vi", "w.updated", &[("time", "08:41")]), "đã cập nhật 08:41");
        assert_eq!(tf("en", "w.room", &[("room", "S12")]), "room changed to S12");
        assert_eq!(t("cs", "missing.key"), "missing.key");
    }
}
