(function () {
  'use strict';
  var BK = window.BK;
  var h = BK.util.h;
  var u = BK.util;
  function t(s, v) { return BK.t(s, v); }
  function daybook() { return BK.uiStyle && BK.uiStyle.current() === 'modern'; }
  function app(el) {
    for (var i = 1; i < arguments.length; i++) {
      var c = arguments[i];
      if (c !== null && c !== undefined && c !== false) el.append(c);
    }
    return el;
  }

  var DICT = {
    'Doručené': ['Inbox', 'Вхідні', 'Hộp thư đến'],
    'Celkem: {n}': ['Total: {n}', 'Усього: {n}', 'Tổng: {n}'],
    'Včera': ['Yesterday', 'Учора', 'Hôm qua'],
    'Komu:': ['To:', 'Кому:', 'Đến:'],
    'Ředitelství': ['Management', 'Дирекція', 'Ban giám hiệu'],
    'Tato funkce není pro váš účet dostupná.': ['This feature is not available for your account.', 'Ця функція недоступна для вашого облікового запису.', 'Chức năng này không khả dụng cho tài khoản của bạn.'],
    'Potvrdilo {n} z {m}': ['Confirmed {n} of {m}', 'Підтвердили {n} з {m}', 'Đã xác nhận {n}/{m}'],
    'Přečetlo {n} z {m}': ['Read {n} of {m}', 'Прочитали {n} з {m}', 'Đã đọc {n}/{m}'],
    'Potlačeno': ['Hidden', 'Приховано', 'Đã ẩn'],
    'Bez titulku': ['No title', 'Без заголовка', 'Không có tiêu đề'],
    'Čeká na uložení na server': ['Waiting to be saved to the server', 'Очікує збереження на сервері', 'Đang chờ lưu lên máy chủ'],
    'Otevřete koncept a uložte ho znovu.': ['Open the draft and save it again.', 'Відкрийте чернетку та збережіть її знову.', 'Mở bản nháp và lưu lại.'],
    'Uložení se nepodařilo ověřit.': ['Could not verify that the draft was saved.', 'Не вдалося перевірити, чи збережено чернетку.', 'Không thể xác minh bản nháp đã được lưu.'],
    'Koncepty bez účtu zůstanou v zařízení a neodešlou se.': ['Unlinked drafts stay on this device and won’t be sent.', 'Чернетки без облікового запису залишаться на пристрої й не надсилатимуться.', 'Bản nháp chưa gắn với tài khoản sẽ ở lại trên thiết bị và không được gửi đi.'],
    'Vyberte hodinu': ['Select a lesson', 'Виберіть урок', 'Chọn tiết học'],
    'Zkontrolujte rozsah omluvenky a vyberte hodiny.': ['Check the date range and select the lessons to excuse.', 'Перевірте дати й виберіть уроки для пояснювальної.', 'Kiểm tra ngày và chọn các tiết xin nghỉ.'],
    'Upraveno {d}': ['Edited {d}', 'Змінено {d}', 'Đã sửa {d}'],
    'Zavřít hledání': ['Close search', 'Закрити пошук', 'Đóng tìm kiếm'],
    'Odebrat příjemce': ['Remove recipient', 'Видалити одержувача', 'Xóa người nhận'],
    'Zrušit výběr': ['Deselect all', 'Зняти виділення', 'Bỏ chọn tất cả'],
    'Zobrazit potlačené zprávy': ['Show hidden messages', 'Показати приховані повідомлення', 'Hiện tin nhắn đã ẩn'],
    'Smazat koncept?': ['Delete draft?', 'Видалити чернетку?', 'Xóa bản nháp?'],
    'Smazat koncept': ['Delete draft', 'Видалити чернетку', 'Xóa bản nháp'],
    'Koncept bude trvale odstraněn.': ['The draft will be permanently deleted.', 'Чернетку буде остаточно видалено.', 'Bản nháp sẽ bị xóa vĩnh viễn.'],
    'Koncept byl smazán': ['Draft deleted', 'Чернетку видалено', 'Đã xóa bản nháp'],
    'Načíst další': ['Load more', 'Завантажити ще', 'Tải thêm'],
    'Platnost {od} až {do}': ['Valid {od} to {do}', 'Дійсне з {od} до {do}', 'Hiệu lực {od} đến {do}'],
    'Sdílení není dostupné': ['Sharing is not available', 'Поширення недоступне', 'Không thể chia sẻ'],
    'Potvrdit zprávu?': ['Confirm message?', 'Підтвердити повідомлення?', 'Xác nhận tin nhắn?'],
    'Přílohy ({n})': ['Attachments ({n})', 'Вкладення ({n})', 'Tệp đính kèm ({n})'],
    'Přílohy': ['Attachments', 'Вкладення', 'Tệp đính kèm'],
    'Příloha ({n})': ['Attachment ({n})', 'Вкладення ({n})', 'Tệp đính kèm ({n})'],
    'Další akce': ['More actions', 'Інші дії', 'Thao tác khác'],
    'Koncept se nepodařilo uložit: {e}': ['The draft could not be saved: {e}', 'Не вдалося зберегти чернетку: {e}', 'Không thể lưu bản nháp: {e}'],
    'Koncept se nepodařilo načíst.': ['The draft could not be loaded.', 'Не вдалося завантажити чернетку.', 'Không thể tải bản nháp.'],
    'Uloženo': ['Saved', 'Збережено', 'Đã lưu'],
    'Uloženo v zařízení': ['Saved on device', 'Збережено на пристрої', 'Đã lưu trên thiết bị'],
    'třídní učitel': ['class teacher', 'класний керівник', 'giáo viên chủ nhiệm'],
    'rodič': ['parent', 'батьки', 'phụ huynh'],
    'žák': ['student', 'учень', 'học sinh'],
    'ředitelství': ['management', 'дирекція', 'ban giám hiệu'],
    'Uložit úpravu zprávy?': ['Save message changes?', 'Зберегти зміни повідомлення?', 'Lưu thay đổi tin nhắn?'],
    'Odeslat omluvenku?': ['Send excuse note?', 'Надіслати пояснювальну?', 'Gửi giấy xin phép?'],
    'Odeslat zprávu?': ['Send message?', 'Надіслати повідомлення?', 'Gửi tin nhắn?'],
    'Nic nenalezeno': ['Nothing found', 'Нічого не знайдено', 'Không tìm thấy gì'],
    'Změnit': ['Change', 'Змінити', 'Thay đổi'],
    'Čas od': ['Time from', 'Час від', 'Thời gian từ'],
    'Čas do': ['Time to', 'Час до', 'Thời gian đến'],
    'Hodina od': ['Lesson from', 'Урок від', 'Tiết từ'],
    'Hodina do': ['Lesson to', 'Урок до', 'Tiết đến'],
    'Návrh omluvenky': ['Draft absence note', 'Чернетка пояснювальної записки', 'Soạn giấy xin phép'],
    'Uložit koncept na server školy?': ['Save a draft to the school server?', 'Зберегти чернетку на сервері школи?', 'Lưu bản nháp lên máy chủ trường?'],
    'Škola dostane kopii včetně důvodu a termínu. Příjemci zprávu zatím neodešlete.': ['This uploads the text and dates to your school without sending the message to its recipient.', 'Текст і дати буде завантажено на сервер школи, але не надіслано одержувачу.', 'Nội dung và ngày nghỉ sẽ được tải lên máy chủ trường nhưng chưa gửi cho người nhận.'],
    'Ponechat koncept v zařízení?': ['Keep the draft on this device?', 'Залишити чернетку на пристрої?', 'Giữ bản nháp trên thiết bị này?'],
    'Ponechat': ['Keep', 'Залишити', 'Giữ lại'],
    'Škola obdrží vybranou přílohu hned, ještě před odesláním zprávy.': ['Your school receives the file as soon as you select it, before you send the message.', 'Школа отримає файл одразу після вибору, ще до надсилання повідомлення.', 'Trường nhận được tệp ngay khi bạn chọn, trước khi bạn gửi tin nhắn.'],
    'Omlouvám se za sebe': ['Writing for myself', 'Пишу від свого імені', 'Viết cho bản thân'],
    'Koho omlouvám': ['Writing for', 'Для кого пишу', 'Viết cho'],
    'Své dítě': ['My child', 'Моя дитина', 'Con tôi'],
    'Svou dceru': ['My daughter', 'Моя донька', 'Con gái tôi'],
    'Svého syna': ['My son', 'Мій син', 'Con trai tôi'],
    'Jazyk omluvenky': ['Note language', 'Мова записки', 'Ngôn ngữ của giấy xin phép'],
    'Jiný jazyk': ['Other language', 'Інша мова', 'Ngôn ngữ khác'],
    'Zadejte jazyk.': ['Enter a language.', 'Вкажіть мову.', 'Nhập ngôn ngữ.'],
    'Vyberte důvod': ['Choose a reason', 'Виберіть причину', 'Chọn lý do'],
    'Nemoc': ['Illness', 'Хвороба', 'Ốm'],
    'Návštěva lékaře': ['Medical appointment', 'Візит до лікаря', 'Đi khám bệnh'],
    'Rodinné důvody': ['Family reasons', 'Сімейні обставини', 'Việc gia đình'],
    'Zpoždění spoje': ['Transport delay', 'Затримка транспорту', 'Phương tiện đến muộn'],
    'Jiný důvod': ['Other reason', 'Інша причина', 'Lý do khác'],
    'Uveďte důvod absence.': ['Enter the reason for the absence.', 'Вкажіть причину відсутності.', 'Nhập lý do vắng mặt.'],
    'Napište důvod v jazyce omluvenky. Baka ho nepřekládá.': ['Write this in the note language. Baka inserts it as written.', 'Напишіть причину мовою записки. Baka вставить текст без перекладу.', 'Viết bằng ngôn ngữ của giấy xin phép. Baka sẽ giữ nguyên nội dung.'],
    'Vytvořit v zařízení': ['Create on device', 'Створити на пристрої', 'Tạo trên thiết bị'],
    'Použít moji AI': ['Use my AI', 'Використати мій ШІ', 'Dùng AI của tôi'],
    'Použít AI pro tuto omluvenku?': ['Use AI for this note?', 'Використати ШІ для цієї записки?', 'Dùng AI cho giấy xin phép này?'],
    'Na {host} odešleme jazyk ({lang}) a volbu „{who}“. Datum, hodiny, důvod ani text zprávy AI nedostane.': ['{host} receives the language ({lang}) and “{who}”. It won’t receive the dates, lessons, reason or message text.', '{host} отримає мову ({lang}) і вибір «{who}». Дати, уроки, причина й текст залишаться на пристрої.', '{host} sẽ nhận ngôn ngữ ({lang}) và lựa chọn “{who}”, không nhận ngày, tiết học, lý do hay nội dung thư.'],
    'Text omluvenky': ['Absence note', 'Текст записки', 'Nội dung giấy xin phép'],
    'Zkontrolujte údaje a upravte text. Vložením zprávu neodešlete.': ['Check the details and edit the text. Inserting it won’t send the message.', 'Перевірте дані й відредагуйте текст. Вставлення не надсилає повідомлення.', 'Kiểm tra thông tin và sửa nội dung. Chèn bản nháp sẽ không gửi tin nhắn.'],
    'Vložit návrh': ['Insert draft', 'Вставити чернетку', 'Chèn bản nháp'],
    'Zavřít návrh': ['Close draft', 'Закрити чернетку', 'Đóng bản nháp'],
    'Podržením textu ho můžete zkopírovat. Po zavření se návrh zahodí.': ['Press and hold the text to copy it. Closing discards this draft.', 'Натисніть і утримуйте текст, щоб скопіювати його. Після закриття чернетку буде видалено.', 'Nhấn giữ văn bản để sao chép. Khi đóng, bản nháp sẽ bị xóa.'],
    'Upravit zadání': ['Edit details', 'Змінити дані', 'Sửa thông tin'],
    'Nahradit rozepsaný text?': ['Replace your existing text?', 'Замінити вже написаний текст?', 'Thay nội dung đang viết?'],
    'Nahradit': ['Replace', 'Замінити', 'Thay thế'],
    'Přihlaste se znovu nebo zkontrolujte klíč API v nastavení omluvenek.': ['Reconnect or check your API key in Absence note writer settings.', 'Увійдіть знову або перевірте ключ API в налаштуваннях записок.', 'Kết nối lại hoặc kiểm tra khóa API trong cài đặt soạn giấy xin phép.'],
    'Poskytovatel AI není dostupný. Zkontrolujte připojení.': ['Can’t reach the AI provider. Check your connection.', 'Немає зв’язку з постачальником ШІ. Перевірте з’єднання.', 'Không thể kết nối với nhà cung cấp AI. Hãy kiểm tra kết nối.'],
    'Poskytovatel AI hlásí překročení limitu. Zkuste to později.': ['AI provider limit reached. Try again later.', 'Вичерпано ліміт постачальника ШІ. Спробуйте пізніше.', 'Đã đạt giới hạn của nhà cung cấp AI. Hãy thử lại sau.'],
    'Zkontrolujte jazyk, důvod a rozsah omluvenky.': ['Check the language, reason and dates.', 'Перевірте мову, причину та дати.', 'Kiểm tra ngôn ngữ, lý do và ngày.'],
    'Návrh se nepodařilo vytvořit. Zkontrolujte poskytovatele a model.': ['Couldn’t create a draft. Check the provider and model.', 'Не вдалося створити чернетку. Перевірте постачальника та модель.', 'Không tạo được bản nháp. Kiểm tra nhà cung cấp và mô hình.'],
    'Načítám rozvrh...': ['Loading timetable...', 'Завантаження розкладу...', 'Đang tải thời khóa biểu...'],
    'Nahrát znovu': ['Upload again', 'Завантажити знову', 'Tải lên lại'],
    'Běžný text': ['Normal text', 'Звичайний текст', 'Văn bản thường'],
    'Nadpis 1': ['Heading 1', 'Заголовок 1', 'Tiêu đề 1'],
    'Nadpis 2': ['Heading 2', 'Заголовок 2', 'Tiêu đề 2'],
    'Nadpis 3': ['Heading 3', 'Заголовок 3', 'Tiêu đề 3'],
    'Barva textu': ['Text color', 'Колір тексту', 'Màu chữ'],
    'Zrušit formátování': ['Clear formatting', 'Очистити форматування', 'Xóa định dạng'],
    'Tučně': ['Bold', 'Жирний', 'In đậm'],
    'Kurzíva': ['Italic', 'Курсив', 'In nghiêng'],
    'Podtržení': ['Underline', 'Підкреслення', 'Gạch chân'],
    'Odpověď na zprávu: {t}': ['Reply to message: {t}', 'Відповідь на повідомлення: {t}', 'Trả lời tin nhắn: {t}'],
    "Druh zprávy byl změněn na ''{n}''.": ["Message type was changed to ''{n}''.", "Тип повідомлення змінено на ''{n}''.", "Loại tin nhắn đã được đổi thành ''{n}''."],
    'Počet odebraných příjemců: {n}.': ['{n} recipient(s) were removed.', 'Кількість вилучених одержувачів: {n}.', 'Số người nhận đã bị xóa: {n}.'],
    'Koncept obnoven': ['Draft restored', 'Чернетку відновлено', 'Đã khôi phục bản nháp'],
    'Pro tohoto příjemce už máte rozepsanou zprávu.': ['You already have a draft for this recipient.', 'Для цього одержувача вже є чернетка.', 'Bạn đã có bản nháp cho người nhận này.'],
    'Historie zpráv': ['Message history', 'Історія повідомлень', 'Lịch sử tin nhắn'],
    'Vymazat historii': ['Clear history', 'Очистити історію', 'Xóa lịch sử'],
    'Vymazat uložené verze zpráv z tohoto zařízení?': ['Clear saved message versions from this device?', 'Видалити збережені версії повідомлень із цього пристрою?', 'Xóa các phiên bản tin nhắn đã lưu trên thiết bị này?'],
    'Zatím žádná uložená verze. Obnovte seznam zpráv.': ['No saved versions yet. Refresh your messages.', 'Збережених версій ще немає. Оновіть список повідомлень.', 'Chưa có phiên bản đã lưu. Hãy làm mới danh sách tin nhắn.'],
    'Uloženo {d}': ['Saved {d}', 'Збережено {d}', 'Đã lưu {d}'],
    'Připnuté zprávy': ['Pinned messages', 'Закріплені повідомлення', 'Tin nhắn đã ghim'],
    'Připnout zprávu': ['Pin message', 'Закріпити повідомлення', 'Ghim tin nhắn'],
    'Odepnout zprávu': ['Unpin message', 'Відкріпити повідомлення', 'Bỏ ghim tin nhắn'],
    'Připnuto': ['Pinned', 'Закріплено', 'Đã ghim'],
    'Odepnout': ['Unpin', 'Відкріпити', 'Bỏ ghim'],
    'Filtry': ['Filters', 'Фільтри', 'Bộ lọc'],
    'Složky': ['Folders', 'Папки', 'Thư mục'],
    'Datum od': ['From date', 'Дата від', 'Từ ngày'],
    'Datum do': ['To date', 'Дата до', 'Đến ngày'],
    'Zprávu připnete v nabídce Další akce.': ['Pin a message from its More actions menu.', 'Закріпіть повідомлення в меню «Інші дії».', 'Ghim tin nhắn từ mục Thao tác khác.'],
    'Filtry zpráv': ['Message filters', 'Фільтри повідомлень', 'Bộ lọc tin nhắn'],
    'Učitel nebo odesílatel': ['Teacher or sender', 'Вчитель або відправник', 'Giáo viên hoặc người gửi'],
    'Název přílohy': ['Attachment name', 'Назва вкладення', 'Tên tệp đính kèm'],
    'S přílohou': ['With attachments', 'З вкладеннями', 'Có tệp đính kèm'],
    'Bez příloh': ['Without attachments', 'Без вкладень', 'Không có tệp đính kèm'],
    'Vymažte název přílohy nebo změňte filtr.': ['Clear the attachment name or change the filter.', 'Зітріть назву вкладення або змініть фільтр.', 'Xóa tên tệp đính kèm hoặc thay đổi bộ lọc.'],
    'Konec nesmí být před začátkem.': ['End date cannot be before start date.', 'Кінцева дата не може передувати початковій.', 'Ngày kết thúc không được trước ngày bắt đầu.'],
    'Složky zpráv': ['Message folders', 'Папки повідомлень', 'Thư mục tin nhắn'],
    'Nová složka': ['New folder', 'Нова папка', 'Thư mục mới'],
    'Upravit složku': ['Edit folder', 'Редагувати папку', 'Sửa thư mục'],
    'Název složky': ['Folder name', 'Назва папки', 'Tên thư mục'],
    'Zadejte název složky.': ['Enter a folder name.', 'Введіть назву папки.', 'Nhập tên thư mục.'],
    'Tato složka už existuje.': ['This folder already exists.', 'Така папка вже існує.', 'Thư mục này đã tồn tại.'],
    'Smazat složku? Zprávy zůstanou v Komens.': ['Delete this folder? Messages will stay in Komens.', 'Видалити папку? Повідомлення залишаться в Komens.', 'Xóa thư mục? Tin nhắn vẫn ở trong Komens.'],
    'Automatické řazení': ['Automatic sorting', 'Автоматичне сортування', 'Tự động phân loại'],
    'Zpráva musí splnit všechny podmínky. Pro ruční řazení je nechte prázdné.': ['Messages must match all conditions. Leave them blank to file messages manually.', 'Повідомлення мають відповідати всім умовам. Для ручного сортування залиште їх порожніми.', 'Tin nhắn phải khớp mọi điều kiện. Để trống để phân loại thủ công.'],
    'Přidat do složky': ['Add to folder', 'Додати до папки', 'Thêm vào thư mục'],
    'Odebrat ze složky': ['Remove from folder', 'Вилучити з папки', 'Xóa khỏi thư mục'],
    'Všechny zprávy': ['All messages', 'Усі повідомлення', 'Tất cả tin nhắn'],
    'Ztlumení odesílatelé': ['Muted senders', 'Вимкнені сповіщення від відправників', 'Người gửi đã tắt thông báo'],
    'Ztlumit odesílatele': ['Mute sender', 'Вимкнути сповіщення від відправника', 'Tắt thông báo từ người gửi'],
    'Zrušit ztlumení': ['Unmute sender', 'Увімкнути сповіщення', 'Bật lại thông báo'],
    'Ztlumeno': ['Muted', 'Без сповіщень', 'Đã tắt thông báo'],
    'Odesílatele můžete ztlumit i v nabídce zprávy.': ['You can also mute senders from the message menu.', 'Сповіщення від відправника також можна вимкнути в меню повідомлення.', 'Bạn cũng có thể tắt thông báo từ người gửi trong trình đơn tin nhắn.'],
    'Nejdřív načtěte zprávy v Komens.': ['Load messages in Komens first.', 'Спочатку завантажте повідомлення в Komens.', 'Hãy tải tin nhắn trong Komens trước.'],
    'Limit položek: {n}': ['Item limit: {n}', 'Ліміт елементів: {n}', 'Giới hạn mục: {n}'],
    'Zrušit odeslání': ['Undo send', 'Скасувати надсилання', 'Hủy gửi'],
    'Čas na zrušení': ['Time to undo', 'Час на скасування', 'Thời gian để hủy'],
    '{n} s': ['{n} s', '{n} с', '{n} giây'],
    'Čeká na odeslání': ['Waiting to send', 'Очікує на надсилання', 'Đang chờ gửi'],
    'Zpráva se odešle za {n} s.': ['Sending in {n} s.', 'Повідомлення буде надіслано за {n} с.', 'Tin nhắn sẽ được gửi sau {n} giây.'],
    'Odeslání zrušeno.': ['Send cancelled.', 'Надсилання скасовано.', 'Đã hủy gửi.'],
    'Šablony zpráv': ['Message templates', 'Шаблони повідомлень', 'Mẫu tin nhắn'],
    'Nová šablona': ['New template', 'Новий шаблон', 'Mẫu mới'],
    'Upravit šablonu': ['Edit template', 'Редагувати шаблон', 'Sửa mẫu'],
    'Smazat šablonu?': ['Delete template?', 'Видалити шаблон?', 'Xóa mẫu?'],
    'Název šablony': ['Template name', 'Назва шаблону', 'Tên mẫu'],
    'Zadejte název šablony.': ['Enter a template name.', 'Введіть назву шаблону.', 'Nhập tên mẫu.'],
    'Tento název už používáte.': ['You already use this name.', 'Ви вже використовуєте цю назву.', 'Bạn đã dùng tên này.'],
    'Text šablony': ['Template text', 'Текст шаблону', 'Nội dung mẫu'],
    'Vložit šablonu': ['Insert template', 'Вставити шаблон', 'Chèn mẫu'],
    'Při vložení se {name} změní na vaše jméno a {date} na dnešní datum.': ['When you insert the template, {name} becomes your name and {date} becomes today’s date.', 'Під час вставлення {name} заміниться на ваше ім’я, а {date} на сьогоднішню дату.', 'Khi chèn mẫu, {name} sẽ được thay bằng tên của bạn và {date} bằng ngày hôm nay.'],
    'Vytvořte si první šablonu. Vložený text můžete před odesláním upravit.': ['Create your first template. You can edit the inserted text before sending.', 'Створіть перший шаблон. Вставлений текст можна редагувати перед надсиланням.', 'Tạo mẫu đầu tiên. Bạn có thể sửa nội dung đã chèn trước khi gửi.'],
    'Vaše jméno není dostupné. Upravte šablonu.': ['Your name is unavailable. Edit the template.', 'Ваше ім’я недоступне. Відредагуйте шаблон.', 'Không có tên của bạn. Hãy sửa mẫu.'],
    'Otevřít celý formulář': ['Open full form', 'Відкрити повну форму', 'Mở biểu mẫu đầy đủ']
  };
  BK.I18N_DICT = BK.I18N_DICT || {};
  Object.keys(DICT).forEach(function (k) {
    if (!BK.I18N_DICT[k]) BK.I18N_DICT[k] = { en: DICT[k][0], uk: DICT[k][1], vi: DICT[k][2] };
  });
  if (BK.icons && !BK.icons.camera) {
    BK.icons.camera = 'M5 7h1a2 2 0 0 0 2 -2a1 1 0 0 1 1 -1h6a1 1 0 0 1 1 1a2 2 0 0 0 2 2h1a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-9a2 2 0 0 1 2 -2|M9 13a3 3 0 1 0 6 0a3 3 0 0 0 -6 0';
  }

  var BOX = {
    prijate: { cat: 'received', title: 'Přijaté', right: 'ShowReceivedMessages', q: 'komensReceived', icon: 'mail', hidden: true, count: 'ReceivedCount' },
    odeslane: { cat: 'sent', title: 'Odeslané', right: 'ShowSentMessages', q: 'komensSent', icon: 'send', hidden: true, sent: true },
    nastenka: { cat: 'noticeboard', title: 'Nástěnka', right: 'ShowNoticeBoardMessages', q: 'komensNoticeboard', icon: 'layout-board', count: 'NoticeboardCount' },
    koncepty: { title: 'Koncepty', q: 'komensConcepts', icon: 'file-description', concepts: true },
    hodnoceni: { cat: 'rating', title: 'Hodnocení', right: 'ShowRatingMessage', q: 'komensRating', icon: 'thumb-up', count: 'RatingCount' },
    omluvenky: { cat: 'apology', title: 'Omluvenky', right: 'ShowApologyMessages', q: 'komensApology', icon: 'clipboard-check', count: 'ApologyCount', empty: 'Přehled absence je prázdný.' }
  };
  var ORDER = ['prijate', 'odeslane', 'nastenka', 'koncepty', 'hodnoceni', 'omluvenky'];
  var NOTICE = { NASSKO: 1, NASTRI: 1, NASUCIT: 1 };
  var GENERAL = { OBECNA: 1, AKTUAL: 1, KOMENS: 1 };
  var PAGE = 10;
  var ATT_PATH = '/api/3/komens/attachment';
  var EMPTY = 'Žádná zpráva k zobrazení';
  var patched = Object.create(null);
  var patchedSession;

  function session() {
    var pid = BK.profile.id;
    var temporary = !!BK.profile.oneTime;
    var token = BK.router.token();
    var generation = BK.session;
    function owns() { return generation === BK.session && BK.profile && BK.profile.id === pid && !!BK.profile.oneTime === temporary; }
    return {
      pid: pid,
      temporary: temporary,
      owns: owns,
      active: function () { return owns() && token === BK.router.token(); }
    };
  }

  function rightsList() {
    var d = BK.user.data;
    var out = [];
    ((d && d.EnabledModules) || []).forEach(function (m) { (m.Rights || []).forEach(function (r) { out.push(r); }); });
    return out;
  }
  function can(r) { return rightsList().indexOf(r) >= 0; }
  function hasKomens() { return BK.user.hasModule('Komens'); }
  function canSend() { return can('SendMessages'); }
  function canDirector() { return can('SendMessageAsDirector'); }
  function canCompose() { return canSend() || canDirector(); }
  function boxAllowed(box) {
    var c = BOX[box];
    if (!c || !hasKomens()) return false;
    return c.concepts ? canCompose() : can(c.right);
  }
  function uploadAllowed() {
    var s = BK.user.settingModule('Komens');
    return BK.user.hasRight('Komens', 'SendAttachments') && !!(s && s.UploadFolderVerified);
  }
  function apiAtLeast(min) {
    var v = (BK.profile && BK.profile.apiVersion) || '';
    if (!v) return false;
    var a = String(v).split('.').map(Number);
    var b = min.split('.').map(Number);
    for (var i = 0; i < 3; i++) {
      if ((a[i] || 0) > b[i]) return true;
      if ((a[i] || 0) < b[i]) return false;
    }
    return true;
  }

  function pad(n, w) { n = String(n); while (n.length < (w || 2)) n = '0' + n; return n; }
  function isoLocal(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' +
      pad(d.getMinutes()) + ':' + pad(d.getSeconds()) + '.' + pad(d.getMilliseconds(), 3);
  }
  function clock(s) {
    var m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(s);
    return m ? pad(m[1]) + ':' + m[2] : '';
  }
  function dayIso(dateStr, hhmm) {
    var time = clock(hhmm);
    return dateStr && time ? dateStr + 'T' + time + ':00.000' : null;
  }
  function hm(s) {
    // Match the timetable in the school's wall time, even when the device is abroad.
    var m = /T(\d\d:\d\d)(?::00(?:\.0+)?)?(?:Z|[+-]\d\d:\d\d)?$/.exec(s);
    return m ? clock(m[1]) : '';
  }
  function dt(v) { return u.fmtDateTime(v); }
  function dtPlain(v) { return u.fmtDateTime(v).replace(' | ', ' '); }
  function time(v) { var d = u.parseInstant(v); return d ? d.getTime() : 0; }
  function toText(html) { return BK.sanitize.toText(html || ''); }
  function oneLine(html) { return toText(html).replace(/\s+/g, ' ').trim(); }

  function filterBody(page, hidden) {
    return {
      DateFrom: '2000-01-01T00:00:00.000',
      DateTo: isoLocal(new Date(Date.now() + 86400000)),
      IncludeHidden: !!hidden,
      Pagination: { PageNumber: page, PageSize: PAGE },
      Search: null
    };
  }

  function messagesOf(d) {
    var list = d && Array.isArray(d.Messages) ? d.Messages : [];
    return list.map(function (m) {
      var p = patched[m.Id];
      return p ? Object.assign({}, m, p) : m;
    });
  }
  function patch(id, obj) { patched[id] = Object.assign(patched[id] || {}, obj); }
  function needsAction(m) { return m.Read === false || (m.CanConfirm && !m.Confirmed); }

  function senderLook(type) {
    switch (String(type || '').toLowerCase()) {
      case 'student': return { icon: 'backpack', color: '--sender-student', label: 'Žák' };
      case 'parents':
      case 'controller': return { icon: 'users', color: '--sender-parent', label: 'Rodiče' };
      case 'administrator': return { icon: 'shield', color: '--sender-school', label: 'Ředitelství' };
      case 'system': return { icon: 'settings', color: '--sender-system', label: 'Učitel' };
      default: return { icon: 'school', color: '--sender-teacher', label: 'Učitel' };
    }
  }
  function userTypeLabel(type) {
    var k = String(type || '').toLowerCase();
    if (k === 'student') return 'Žák';
    if (k === 'parents') return 'Rodiče';
    if (k === 'controller') return 'Rodič - nerozdělený';
    return 'Učitel';
  }
  function typeCode(m) { return String(m.Type || m.MessageType || '').toUpperCase(); }
  function typeLook(m) {
    var ty = typeCode(m);
    if (ty === 'HODNOCENI') {
      var s = Number(m.Scale) || 0;
      return { icon: s < 0 ? 'thumb-down' : 'thumb-up', color: s > 0 ? '--ok' : s < 0 ? '--danger' : '--accent', label: 'Hodnocení' };
    }
    if (ty === 'OMLUVENKA') return { icon: 'clipboard-check', label: 'Omluvenka' };
    if (NOTICE[ty]) return { icon: 'layout-board', label: 'Nástěnka' };
    return { icon: 'messages', label: 'Obecná' };
  }
  function whoIcon(look, size) {
    return h('span', { class: 'k-who-ic', style: { color: 'var(' + look.color + ')' } }, BK.ui.icon(look.icon, size || 34));
  }

  function waitForUser(el, rerun) {
    if (BK.user.data) return false;
    el.appendChild(BK.ui.skeleton('list'));
    var fn = function (d) {
      if (!d) return;
      BK.events.off('user', fn);
      rerun();
    };
    BK.events.on('user', fn);
    return function () { BK.events.off('user', fn); };
  }
  function denied(el) {
    el.textContent = '';
    el.appendChild(BK.ui.empty('lock', t('Tato funkce není pro váš účet dostupná.')));
  }
  function guarded(render) {
    return function (el, params, query) {
      var cur = BK.router.current();
      var off = waitForUser(el, function () {
        if (BK.router.current() === cur) BK.router.refresh();
      });
      if (off) return off;
      if (!BK.profile || !hasKomens()) { denied(el); return null; }
      if (patchedSession !== BK.session) {
        patched = Object.create(null);
        patchedSession = BK.session;
      }
      return render(el, params, query);
    };
  }

  function boxTitle(box) {
    if (box === 'prijate' && daybook()) return 'Doručené';
    return BOX[box] ? BOX[box].title : 'Komens';
  }

  function fab() {
    if (!canSend()) return null;
    return h('a', { class: 'k-fab', href: '#/komens/nova', 'aria-label': t('Nová zpráva'), title: t('Nová zpráva') }, BK.ui.icon('pencil', 24));
  }

  function syncUnreadBadges() { BK.updateBadges(true); }

  function countsFromCache() {
    var specs = { ReceivedCount: BK.Q.komensReceived, NoticeboardCount: BK.Q.komensNoticeboard, RatingCount: BK.Q.komensRating, ApologyCount: BK.Q.komensApology };
    var keys = Object.keys(specs);
    return Promise.all(keys.map(function (k) { return BK.api.peek(specs[k].method, specs[k].path, specs[k].body); })).then(function (r) {
      var out = {};
      keys.forEach(function (k, i) {
        out[k] = r[i] ? messagesOf(r[i].data).filter(needsAction).length : 0;
      });
      return out;
    });
  }

  function renderHub(el) {
    BK.ui.setActions([]);
    var owner = session();
    var counts = {};
    var concepts = 0;
    var draftNote = !owner.temporary && BK.setting('komens.legacyDrafts')
      ? t('Koncepty bez účtu zůstanou v zařízení a neodešlou se.') : null;
    if (canCompose()) syncQueue(owner);
    var rowsBox = h('div');
    el.appendChild(rowsBox);
    var f = fab();
    if (f) el.appendChild(f);

    function draw() {
      if (!owner.active()) return;
      var pending = queue(owner);
      var drafts = Math.max(pending.length, concepts + pending.filter(function (x) { return x.body.ConceptData.ConceptId == null; }).length);
      var modern = daybook();
      var school = [], rows = [];
      ORDER.filter(boxAllowed).forEach(function (box) {
        var c = BOX[box];
        var n = box === 'koncepty' ? drafts : (c.count ? counts[c.count] : 0);
        var countStyle = modern ? 'k-hub-count' : c.concepts ? 'k-pill quiet' : 'k-pill';
        var count = n ? h('span', { class: countStyle }, !modern && n > 99 ? '99+' : String(n)) : null;
        var group = modern && ['nastenka', 'hodnoceni', 'omluvenky'].includes(box) ? school : rows;
        group.push(BK.ui.row({ title: t(boxTitle(box)), lead: h('span', { class: 'k-hub-ic' }, BK.ui.icon(c.icon, modern ? 24 : 26)),
          meta: c.concepts ? draftNote : null,
          trailing: count, chevron: true, href: '#/komens/' + box, cls: 'k-hub-row' }));
      });
      rowsBox.textContent = '';
      if (!rows.length && !school.length) {
        rowsBox.appendChild(BK.ui.empty('lock', t('Tato funkce není pro váš účet dostupná.')));
        return;
      }
      if (rows.length) rowsBox.appendChild(BK.ui.list(rows, { cls: 'list k-hub' }));
      if (school.length) rowsBox.appendChild(BK.ui.list(school, { cls: 'list k-hub' }));
      rows = [];
      mailMods.forEach(function (m) {
        if (enabled(m.id) && mailBoxes(m.incoming).length) rows.push(BK.ui.row({
          icon: m.icon, title: t(m.label), href: '#/mods/' + m.id
        }));
      });
      if (rows.length) rowsBox.appendChild(BK.ui.list(rows, { cls: 'list k-hub' }));
    }
    draw();

    BK.load(BK.Q.komensUnread, function (d) {
      counts = d && typeof d === 'object' ? d : {};
      draw();
    }, {
      skeleton: false,
      error: function () { countsFromCache().then(function (c) { counts = c; draw(); }); }
    });
    if (canCompose()) {
      BK.load(BK.Q.conceptsCount, function (n) {
        concepts = typeof n === 'number' ? n : 0;
        draw();
      }, { skeleton: false, error: draw });
      return watchQueue(owner, draw);
    }
  }

  var mailMods = [];
  function enabled(id) { return BK.mods && BK.mod(id) && !BK.mod('privacy'); }
  function mailBoxes(incoming) {
    return ORDER.filter(function (box) {
      return !BOX[box].concepts && (!incoming || !BOX[box].sent) && boxAllowed(box);
    });
  }
  function mailMod(id, title, label, icon, incoming, description, render) {
    mailMods.push({ id: id, label: label, icon: icon, incoming: incoming });
    BK.mods.add(id, 'komens', title, description, guarded(function (el) {
      if (BK.mod('privacy')) { el.appendChild(BK.ui.empty('lock', t('Náhled zprávy je skrytý'))); return; }
      var boxes = mailBoxes(incoming);
      if (!boxes.length) { denied(el); return; }
      var owner = session();
      var panel = h('div', { class: 'k-sec k-local' });
      el.appendChild(panel);
      function paint() {
        if (!owner.active() || !enabled(id)) return;
        panel.textContent = '';
        render(panel, boxes, owner, paint);
      }
      paint();
    }));
  }
  function store(key, value, redraw) {
    BK.mods.put(key, value);
    redraw();
  }
  function limited(n, max) {
    if (n < max) return false;
    BK.ui.toast(t('Limit položek: {n}', { n: max }));
    return true;
  }
  function clip(s, max) {
    s = String(s || '');
    return s.length > max ? s.slice(0, max).replace(/[\uD800-\uDBFF]$/, '') + '…' : s;
  }
  function messageId(m) { return m.Id == null ? '' : String(m.Id); }
  function sameMessage(item, box, id) { return item.box === box && item.id === id; }
  function subject(m) { return m.Title || m.Subject || ''; }
  function mailLink(box, id) { return '#/komens/' + box + '/' + u.enc(id); }
  function incomingMessage(m, box) {
    return !BOX[box].sent && !(m.Sender && m.Sender.Type && m.RelevantPersonType &&
      String(m.Sender.Type).toLowerCase() !== String(m.RelevantPersonType).toLowerCase());
  }
  function boxLinks(boxes, query) {
    return BK.ui.list(boxes.map(function (box) {
      return BK.ui.row({ title: t(boxTitle(box)), icon: BOX[box].icon, href: '#/komens/' + box + (query || '') });
    }));
  }
  function actionRow(row, icon, label, run) {
    var name = t(label) + ': ' + row.title;
    var action = icon ? BK.ui.iconButton(icon, name, run) :
      h('button', { type: 'button', class: 'btn tertiary s', 'aria-label': name, onclick: run }, t('Odepnout'));
    return h('div', { class: 'k-local-row' }, BK.ui.row(row), action);
  }
  function confirmLocal(title, label, run) {
    BK.ui.dialog({ title: title, actions: [{ label: 'Zrušit', value: false }, { label: label, value: true }] })
      .then(function (yes) { if (yes) run(); });
  }

  // Keep the newest received messages by sent date. Revisiting an older page
  // must not evict their history, and a missing row says nothing about deletion.
  function logMessages(e) {
    if (!enabled('messageLogger') || !BK.profile || e.pid !== BK.profile.id || !BK.user.data) return;
    var match = /^\/api\/3\/komens\/messages\/([^/?]+)(\/[^/?]+)?(?:\?.*)?$/.exec(e.path);
    if (!match || !e.data || e.method !== (match[2] ? 'GET' : 'POST')) return;
    var box = mailBoxes(true).find(function (b) { return BOX[b].cat === match[1]; });
    if (!box) return;
    var incoming = match[2] ? [e.data.Message] : e.data.Messages;
    if (!Array.isArray(incoming) || !incoming.length) return;
    var old = BK.mods.get('messageHistory', []);
    var entries = new Map();
    old.forEach(function (item) { entries.set(item.box + ':' + item.id, item); });
    var cutoff = old.length === 50 ? old[49].sent : -Infinity;
    incoming.forEach(function (m) {
      if (!m || typeof m.Text !== 'string' || !incomingMessage(m, box)) return;
      var id = messageId(m), key = box + ':' + id, prev = entries.get(key);
      var sent = time(m.SentDate) || (prev && prev.sent) || 0;
      if (!id || id.length > 128 || (!prev && sent <= cutoff) || (prev && prev.message)) return;
      entries.set(key, { id: id, sent: sent, message: m, prev: prev });
    });
    // Limit expensive HTML-to-text conversion before processing a full inbox.
    var changed = false;
    var recent = Array.from(entries.values()).sort(function (a, b) { return b.sent - a.sent; }).slice(0, 50).map(function (item) {
      var m = item.message;
      if (!m) return item;
      var prev = item.prev, last = prev && prev.versions[0];
      var title = last && m.Title === undefined && m.Subject === undefined ? last.title : clip(subject(m), 200);
      var text = clip(toText(m.Text), 3072);
      var files = Array.isArray(m.Attachments) ? clip(m.Attachments.map(function (a) { return a.Name; }).join(', '), 300) : (last && last.files) || '';
      if (last && last.title === title && last.text === text && last.files === files) return prev;
      changed = true;
      return { box: box, id: item.id, sent: item.sent, sender: clip((m.Sender && m.Sender.Name) || m.RelevantName || (prev && prev.sender), 120),
        versions: [{ ts: e.ts, title: title, text: text, files: files }].concat(prev ? prev.versions.slice(0, 2) : []) };
    });
    if (changed) BK.mods.put('messageHistory', recent);
  }
  var noHistory = 'Zatím žádná uložená verze. Obnovte seznam zpráv.';
  function showVersions(item) {
    if (!item) { BK.ui.toast(t(noHistory)); return; }
    BK.ui.sheet({ title: 'Historie zpráv', content: h('div', { class: 'k-sec k-local' },
      h('p', null, item.sender, item.sent ? ' · ' + dt(item.sent) : ''),
      item.versions.map(function (v) {
        return BK.ui.card([h('div', { class: 'label' }, t('Uloženo {d}', { d: dt(v.ts) })),
          h('strong', null, v.title || t('Bez titulku')), h('div', { class: 'k-version' }, v.text),
          v.files ? h('div', { class: 'label' }, t('Přílohy') + ': ' + v.files) : null], { cls: 'k-fcard' });
      })) });
  }
  function historyPanel(el, boxes, owner, paint) {
    var items = BK.mods.get('messageHistory', []).filter(function (x) { return boxes.includes(x.box); });
    if (!items.length) { app(el, h('p', null, t(noHistory)), boxLinks(boxes)); return; }
    app(el, BK.ui.button({ label: 'Vymazat historii', kind: 'tertiary', cls: 'k-clear', icon: 'trash', onClick: function () {
      confirmLocal('Vymazat uložené verze zpráv z tohoto zařízení?', 'Vymazat', function () {
        if (owner.active() && enabled('messageLogger')) store('messageHistory', null, paint);
      });
    } }), BK.ui.list(items.map(function (x) {
      return BK.ui.row({ title: x.versions[0].title || t('Bez titulku'),
        meta: [t(boxTitle(x.box)), spacedName(x.sender), x.sent && dt(x.sent)].filter(Boolean).join(' · '),
        value: x.versions.length > 1 ? '×' + x.versions.length : null,
        onClick: function () { if (owner.active() && enabled('messageLogger') && boxAllowed(x.box)) showVersions(x); } });
    })));
  }

  function pins() { return BK.mods.get('pinnedMessages', []); }
  function togglePin(box, id, m, owner, redraw) {
    if (!owner.active() || !enabled('pinMessages') || !boxAllowed(box)) return;
    var all = pins();
    var next = all.filter(function (p) { return !sameMessage(p, box, id); });
    if (next.length === all.length) {
      if (!m || limited(all.length, 100)) return;
      next.unshift({ box: box, id: id, title: clip(subject(m) || m.RelevantName || (m.Sender && m.Sender.Name), 160), sent: time(m.SentDate) });
    }
    store('pinnedMessages', next, redraw);
  }
  function pinsPanel(el, boxes, owner, paint) {
    var items = pins().filter(function (p) { return boxes.includes(p.box); });
    if (!items.length) { app(el, h('p', null, t('Zprávu připnete v nabídce Další akce.')), boxLinks(boxes)); return; }
    el.appendChild(BK.ui.list(items.map(function (p) {
      return actionRow({ title: p.title || t('Bez titulku'), href: mailLink(p.box, p.id),
        meta: t(boxTitle(p.box)) + (p.sent ? ' · ' + dt(p.sent) : ''), chevron: false }, null, 'Odepnout zprávu',
      function () { togglePin(p.box, p.id, null, owner, paint); });
    })));
  }

  function filterFields(box, rule, dates) {
    rule = rule || {};
    function field(label, value) { return BK.ui.field({ label: label, value: value || '', maxlength: 120, counter: false }); }
    var person = field(BOX[box].sent ? 'Příjemce' : 'Učitel nebo odesílatel', rule.person);
    var title = field('Titulek', rule.title);
    var att = BK.ui.select({ label: 'Přílohy', value: rule.att || '', options: [
      { value: '', label: 'Vše' }, { value: 'yes', label: 'S přílohou' }, { value: 'no', label: 'Bez příloh' }
    ] });
    var file = field('Název přílohy', rule.file);
    var el = h('div', { class: 'k-sec k-local' }, person.el, title.el, att.el, file.el);
    if (dates) {
      var from = BK.ui.dateField({ label: 'Datum od', value: rule.from });
      var to = BK.ui.dateField({ label: 'Datum do', value: rule.to });
      el.appendChild(h('div', { class: 'k-two' }, from.el, to.el));
    }
    return { el: el, read: function () {
      var r = { person: person.value().trim(), title: title.value().trim(), file: file.value().trim(), att: att.value() };
      if (r.file && r.att === 'no') { file.setError(t('Vymažte název přílohy nebo změňte filtr.')); file.focus(); return false; }
      if (dates) {
        r.from = from.value();
        r.to = to.value();
        if (r.from && r.to && r.from > r.to) { to.setError(t('Konec nesmí být před začátkem.')); to.focus(); return false; }
      }
      return Object.values(r).some(Boolean) ? r : null;
    } };
  }
  function matchesRule(m, rule, box) {
    if (!rule) return true;
    function contains(s, value) { return u.fold(s).includes(u.fold(value)); }
    if (rule.person && !contains(m.RelevantName, rule.person) && (BOX[box].sent || !contains(m.Sender && m.Sender.Name, rule.person))) return false;
    if (rule.title && !contains(subject(m), rule.title)) return false;
    var files = m.Attachments || [];
    if (rule.att && (rule.att === 'yes') !== !!(files.length || Number(m.AttachmentsCount) > 0)) return false;
    if (rule.file && !files.some(function (a) { return contains(a.Name, rule.file); })) return false;
    if (rule.from || rule.to) {
      var sent = u.parseInstant(m.SentDate);
      if (!sent) return false;
      var date = u.isoDate(sent);
      if ((rule.from && date < rule.from) || (rule.to && date > rule.to)) return false;
    }
    return true;
  }

  function folders() { return BK.mods.get('messageFolders', []); }
  function inFolder(m, folder) {
    var id = messageId(m);
    return folder.include.includes(id) || (folder.rule && !folder.exclude.includes(id) && matchesRule(m, folder.rule, folder.box));
  }
  function editFolder(owner, box, old, done, message) {
    var all = folders();
    if (!old && limited(all.length, 20)) return;
    var name = BK.ui.field({ label: 'Název složky', value: old ? old.name : '', maxlength: 48 });
    var fields = filterFields(box, old && old.rule, false);
    var save = BK.ui.button({ label: 'Uložit', block: true, onClick: function () {
      if (!owner.active() || !enabled('messageFolders') || !boxAllowed(box)) return;
      var value = name.value().trim();
      if (!value || all.some(function (f) { return (!old || f.id !== old.id) && f.box === box && u.fold(f.name) === u.fold(value); })) {
        name.setError(t(value ? 'Tato složka už existuje.' : 'Zadejte název složky.'));
        name.focus();
        return;
      }
      var rule = fields.read();
      if (rule === false) return;
      var folder = Object.assign({}, old || { id: Date.now().toString(36), box: box, include: message ? [messageId(message)] : [], exclude: [] },
        { name: value, rule: rule });
      sheet.close();
      store('messageFolders', old ? all.map(function (f) { return f.id === old.id ? folder : f; }) : all.concat(folder), done);
    } });
    var body = h('div', { class: 'k-sec k-local' }, h('p', { class: 'label' }, t(boxTitle(box))), name.el,
      BK.ui.section('Automatické řazení'), h('p', null, t('Zpráva musí splnit všechny podmínky. Pro ruční řazení je nechte prázdné.')), fields.el);
    if (old) body.appendChild(BK.ui.button({ label: 'Smazat', icon: 'trash', kind: 'tertiary', onClick: function () {
      confirmLocal('Smazat složku? Zprávy zůstanou v Komens.', 'Smazat', function () {
        if (!owner.active() || !enabled('messageFolders') || !boxAllowed(box)) return;
        sheet.close();
        store('messageFolders', all.filter(function (f) { return f.id !== old.id; }), done);
      });
    } }));
    var sheet = BK.ui.sheet({ title: old ? 'Upravit složku' : 'Nová složka', content: body, actions: [save] });
  }
  function folderPanel(el, boxes, owner, paint) {
    var items = folders().filter(function (f) { return boxes.includes(f.box); });
    el.appendChild(BK.ui.button({ label: 'Nová složka', icon: 'plus', kind: 'secondary', onClick: function () {
      if (boxes.length === 1) return editFolder(owner, boxes[0], null, paint);
      actionMenu(boxes.map(function (box) {
        return { label: boxTitle(box), icon: BOX[box].icon, run: function () { editFolder(owner, box, null, paint); } };
      }));
    } }));
    if (items.length) el.appendChild(BK.ui.list(items.map(function (f) {
      return actionRow({ title: f.name, meta: t(boxTitle(f.box)) + (f.rule ? ' · ' + t('Automatické řazení') : ''),
        href: '#/komens/' + f.box + '?folder=' + u.enc(f.id) }, 'pencil', 'Upravit složku', function () { editFolder(owner, f.box, f, paint); });
    })));
  }
  function fileMessage(m, box, owner, draw) {
    var all = folders();
    var rows = all.filter(function (f) { return f.box === box; }).map(function (f) {
      var selected = inFolder(m, f);
      return BK.ui.row({ title: f.name, meta: t(selected ? 'Odebrat ze složky' : 'Přidat do složky'), icon: selected ? 'check' : 'plus', chevron: false, onClick: function () {
        if (!owner.active() || !enabled('messageFolders') || !boxAllowed(box)) return;
        var id = messageId(m);
        function other(x) { return x !== id; }
        var next = Object.assign({}, f, { include: f.include.filter(other), exclude: f.exclude.filter(other) });
        if (!!inFolder(m, next) === !!selected) {
          if (limited(next.include.length + next.exclude.length, 100)) return;
          (selected ? next.exclude : next.include).push(id);
        }
        sheet.close();
        store('messageFolders', all.map(function (x) { return x === f ? next : x; }), draw);
      } });
    });
    rows.push(BK.ui.row({ title: t('Nová složka'), icon: 'plus', onClick: function () {
      sheet.close();
      editFolder(owner, box, null, draw, m);
    } }));
    var sheet = BK.ui.sheet({ title: 'Složky zpráv', content: rows });
  }

  function senderOf(m) {
    var s = m.Sender;
    if (!s) return null;
    var id = s.Id == null ? '' : String(s.Id), name = String(s.Name || '');
    return (id || name.trim()) && id.length <= 128 && name.length <= 300 ? { id: id, name: name } : null;
  }
  function sameSender(mute, sender) { return mute.id ? mute.id === sender.id : mute.name === sender.name; }
  function mutes() { return BK.mods.get('mutedSenders', []); }
  function setMute(sender, on, owner, draw) {
    if (!owner.active() || !enabled('muteSenders') || !mailBoxes(true).length) return;
    var all = mutes();
    var next = all.filter(function (s) { return !sameSender(s, sender); });
    if (on) {
      if (next.length !== all.length || limited(all.length, 100)) return;
      next.unshift(sender);
    }
    store('mutedSenders', next, draw);
  }
  function mutePanel(el, boxes, owner, paint) {
    var all = mutes();
    var add = BK.ui.button({ label: 'Ztlumit odesílatele', icon: 'bell', kind: 'secondary', onClick: function () {
      add.disabled = true;
      Promise.all(boxes.map(function (box) {
        var spec = BK.Q[BOX[box].q];
        return BK.api.peek(spec.method, spec.path, spec.body);
      })).then(function (cached) {
        if (!owner.active() || !enabled('muteSenders')) return;
        add.disabled = false;
        var senders = new Map();
        cached.forEach(function (r, i) {
          if (!r || !boxAllowed(boxes[i])) return;
          messagesOf(r.data).forEach(function (m) {
            var s = senderOf(m);
            if (s && incomingMessage(m, boxes[i])) senders.set(s.id ? 'id:' + s.id : 'name:' + s.name, s);
          });
        });
        var rows = Array.from(senders.values()).map(function (s) {
          var muted = all.some(function (x) { return sameSender(x, s); });
          return BK.ui.row({ title: s.name || s.id, meta: s.name && s.id, icon: muted ? 'check' : 'bell', chevron: false,
            value: muted ? t('Zrušit ztlumení') : null, onClick: function () { sheet.close(); setMute(s, !muted, owner, paint); } });
        });
        var sheet = BK.ui.sheet({ title: 'Ztlumení odesílatelé', content: rows.length ? rows :
          [h('p', null, t('Nejdřív načtěte zprávy v Komens.')), boxLinks(boxes)] });
      }, function (err) {
        if (owner.active()) { add.disabled = false; BK.ui.toast(BK.ui.errorText(err)); }
      });
    } });
    app(el, add, h('p', null, t('Odesílatele můžete ztlumit i v nabídce zprávy.')));
    if (all.length) el.appendChild(BK.ui.list(all.map(function (s) {
      return actionRow({ title: s.name || s.id, meta: s.name && s.id }, 'x', 'Zrušit ztlumení', function () { setMute(s, false, owner, paint); });
    })));
  }

  var sendWindows = [5, 10, 20, 30];
  function sendWindow() {
    var seconds = BK.mods.get('undoSend', {}).seconds;
    return sendWindows.includes(seconds) ? seconds : 10;
  }
  function templatesAllowed(owner) {
    return owner.active() && enabled('messageTemplates') && hasKomens() && canSend();
  }
  function templatePanel(panel, owner, insert) {
    function paint() {
      if (!templatesAllowed(owner)) return;
      var items = BK.mods.get('messageTemplates', []);
      panel.textContent = '';
      panel.appendChild(BK.ui.button({ label: 'Nová šablona', icon: 'plus', kind: 'secondary', onClick: function () { edit(null); } }));
      if (!items.length) panel.appendChild(h('p', null, t('Vytvořte si první šablonu. Vložený text můžete před odesláním upravit.')));
      else panel.appendChild(BK.ui.list(items.map(function (item) {
        function change() { edit(item); }
        var row = { title: item.name, meta: clip(item.text, 100), chevron: false, onClick: change };
        if (!insert) return BK.ui.row(Object.assign(row, { icon: 'pencil' }));
        row.onClick = function () {
          if (!templatesAllowed(owner)) return;
          var name = BK.user.name();
          if (!name && item.text.includes('{name}')) return BK.ui.toast(t('Vaše jméno není dostupné. Upravte šablonu.'));
          insert(item.text.replace(/\{(name|date)\}/g, function (_, key) { return key === 'name' ? name : u.fmtDate(new Date()); }));
        };
        return actionRow(row, 'pencil', 'Upravit šablonu', change);
      })));

      function edit(old) {
        if (!templatesAllowed(owner) || (!old && limited(items.length, 30))) return;
        var name = BK.ui.field({ label: 'Název šablony', value: old && old.name, maxlength: 64, spellcheck: false });
        var text = BK.ui.field({ label: 'Text šablony', type: 'textarea', rows: 6, value: old && old.text, maxlength: 4000, spellcheck: false });
        var body = h('div', { class: 'k-sec k-local' }, name.el, text.el,
          h('p', { class: 'sheet-text' }, t('Při vložení se {name} změní na vaše jméno a {date} na dnešní datum.')));
        function update(next) {
          if (sheet.closed || !templatesAllowed(owner)) return;
          sheet.close();
          store('messageTemplates', next, paint);
        }
        if (old) body.appendChild(BK.ui.button({ label: 'Smazat', kind: 'tertiary', icon: 'trash', onClick: function () {
          confirmLocal('Smazat šablonu?', 'Smazat', function () { update(items.filter(function (x) { return x !== old; })); });
        } }));
        var save = BK.ui.button({ label: 'Uložit', block: true, onClick: function () {
          var title = name.value().trim();
          if (!title || items.some(function (x) { return x !== old && u.fold(x.name) === u.fold(title); })) {
            name.setError(t(title ? 'Tento název už používáte.' : 'Zadejte název šablony.'));
            name.focus();
            return;
          }
          if (!text.value().trim()) { text.setError(t('Zpráva nesmí být prázdná')); text.focus(); return; }
          var item = { name: title, text: text.value() };
          update(old ? items.map(function (x) { return x === old ? item : x; }) : items.concat(item));
        } });
        var sheet = BK.ui.sheet({ title: old ? 'Upravit šablonu' : 'Nová šablona', content: body, actions: [save] });
      }
    }
    paint();
  }
  function pickTemplate(owner, insert) {
    if (!templatesAllowed(owner)) return;
    var panel = h('div', { class: 'k-sec k-local' });
    var sheet = BK.ui.sheet({ title: 'Vložit šablonu', content: panel });
    templatePanel(panel, owner, function (text) {
      if (sheet.closed) return;
      sheet.close();
      insert(text);
    });
  }

  if (BK.mods) {
    BK.events.on('response', logMessages);
    BK.mods.add('undoSend', 'komens', 'Zrušit odeslání', [
      'Po potvrzení můžete odeslání ještě zrušit. Když během odpočtu opustíte zprávu nebo aplikaci, zpráva se neodešle.',
      'After confirming, you can still cancel the send. Leaving the message or the app during the countdown cancels it too.',
      'Після підтвердження ще можна скасувати надсилання. Вихід із повідомлення чи застосунку під час відліку також скасовує надсилання.',
      'Sau khi xác nhận, bạn vẫn có thể hủy gửi. Nếu bạn rời khỏi tin nhắn hoặc ứng dụng trong lúc đếm ngược, tin nhắn sẽ không được gửi.'
    ], guarded(function (el) {
      if (!canSend()) return denied(el);
      var owner = session();
      el.appendChild(BK.ui.select({ label: 'Čas na zrušení', value: sendWindow(),
        options: sendWindows.map(function (n) { return { value: n, label: t('{n} s', { n: n }) }; }),
        onChange: function (seconds) {
          if (owner.active() && hasKomens() && canSend() && BK.mod('undoSend')) BK.mods.put('undoSend', { seconds: seconds });
        }
      }).el);
    }));
    BK.mods.add('messageTemplates', 'komens', 'Šablony zpráv', [
      'Uložte si časté odpovědi v tomto zařízení. Při psaní zprávy je vložíte tlačítkem v liště formátování.',
      'Save frequent replies on this device. Insert them from the formatting toolbar when writing a message.',
      'Зберігайте часті відповіді на цьому пристрої. Вставляйте їх із панелі форматування під час написання повідомлення.',
      'Lưu câu trả lời thường dùng trên thiết bị này. Chèn mẫu từ thanh định dạng khi soạn tin nhắn.'
    ], guarded(function (el) {
      if (!canSend()) return denied(el);
      if (BK.mod('privacy')) { el.appendChild(BK.ui.empty('lock', t('Náhled zprávy je skrytý'))); return; }
      var panel = h('div', { class: 'k-sec k-local' });
      el.appendChild(panel);
      templatePanel(panel, session());
    }));
    mailMod('messageLogger', 'MessageLogger', 'Historie zpráv', 'history', true, [
      'Při obnovení uloží do zařízení až tři textové verze 50 nejnovějších přijatých zpráv. Dlouhé texty zkrátí.',
      'On refresh, keep up to three text versions of the 50 newest received messages on this device. Long texts are shortened.',
      'Під час оновлення зберігати на пристрої до трьох текстових версій 50 останніх отриманих повідомлень. Довгі тексти скорочуються.',
      'Khi làm mới, lưu tối đa ba phiên bản văn bản của 50 tin nhắn mới nhận nhất trên thiết bị. Văn bản dài sẽ được rút gọn.'
    ], historyPanel);
    mailMod('pinMessages', 'PinMessages', 'Připnuté zprávy', 'star', false, [
      'Připněte důležité zprávy na začátek seznamu v Komens.', 'Keep important messages at the top of each Komens list.',
      'Закріплюйте важливі повідомлення на початку списку в Komens.', 'Ghim tin nhắn quan trọng lên đầu danh sách trong Komens.'
    ], pinsPanel);
    mailMod('betterSearch', 'BetterSearch', 'Filtry zpráv', 'filter', false, [
      'Vyberte seznam a filtrujte načtené zprávy podle učitele, titulku, příloh nebo data.',
      'Choose a list to filter loaded messages by teacher, subject, attachment or date.',
      'Виберіть список і фільтруйте завантажені повідомлення за вчителем, темою, вкладенням або датою.',
      'Chọn danh sách để lọc tin nhắn đã tải theo giáo viên, chủ đề, tệp đính kèm hoặc ngày.'
    ], function (el, boxes) { el.appendChild(boxLinks(boxes, '?filters=1')); });
    mailMod('messageFolders', 'MessageFolders', 'Složky zpráv', 'layout-list', false, [
      'Třiďte zprávy na tomto zařízení ručně nebo podle pravidel.', 'Organise messages on this device by hand or with automatic rules.',
      'Сортуйте повідомлення на цьому пристрої вручну або за правилами.', 'Sắp xếp tin nhắn trên thiết bị này theo cách thủ công hoặc theo quy tắc.'
    ], folderPanel);
    mailMod('muteSenders', 'MuteSenders', 'Ztlumení odesílatelé', 'bell', true, [
      'Vypněte upozornění od vybraných odesílatelů. Zprávy zůstanou v Komens.',
      'Silence notifications from selected senders. Their messages stay in Komens.',
      'Вимкніть сповіщення від вибраних відправників. Повідомлення залишаться в Komens.',
      'Tắt thông báo từ người gửi đã chọn. Tin nhắn vẫn ở trong Komens.'
    ], mutePanel);
  }

  function localActions(m, box, owner, draw, activeFolder) {
    var items = [], id = messageId(m);
    if (!id || id.length > 128 || !owner.active() || BK.mod('privacy')) return items;
    if (enabled('pinMessages')) {
      var pinned = pins().some(function (p) { return sameMessage(p, box, id); });
      items.push({ id: 'pin', icon: 'star', label: pinned ? 'Odepnout zprávu' : 'Připnout zprávu', status: pinned && t('Připnuto'),
        run: function () { togglePin(box, id, m, owner, draw); } });
    }
    if (enabled('messageFolders')) {
      var names = folders().filter(function (f) { return f.box === box && f.id !== activeFolder && inFolder(m, f); }).map(function (f) { return f.name; });
      items.push({ icon: 'layout-list', label: 'Složky zpráv', status: names.join(', '), run: function () { fileMessage(m, box, owner, draw); } });
    }
    if (!incomingMessage(m, box)) return items;
    var sender = enabled('muteSenders') && senderOf(m);
    if (sender) {
      var muted = mutes().some(function (s) { return sameSender(s, sender); });
      items.push({ icon: 'bell', label: muted ? 'Zrušit ztlumení' : 'Ztlumit odesílatele', status: muted && t('Ztlumeno'),
        run: function () { setMute(sender, !muted, owner, draw); } });
    }
    if (enabled('messageLogger')) items.push({ icon: 'history', label: 'Historie zpráv', run: function () {
      if (owner.active() && enabled('messageLogger') && boxAllowed(box)) {
        showVersions(BK.mods.get('messageHistory', []).find(function (x) { return sameMessage(x, box, id); }));
      }
    } });
    return items;
  }
  function localStatus(items) {
    var status = items.map(function (it) { return it.status; }).filter(Boolean);
    return status.length ? h('div', { class: 'label k-local-status' }, status.join(' · ')) : null;
  }
  function spacedName(name) { return name && name.replace(/(\S)\(/g, '$1 ('); }
  function senderAlias(m, box) {
    var s = m.Sender;
    if (!BK.teacherAlias || !s || s.Id == null || !incomingMessage(m, box) || BK.mod('privacy')) return null;
    var type = s.Type || m.RelevantPersonType;
    return !type || String(type).toLowerCase() === 'teacher' ? BK.teacherAlias(s.Id) : null;
  }
  function portrait(name, look, alias) {
    var plain = name && name.replace(/\s*\([^()]*\)\s*$/, '').replace(/^(?:[^\s.]+\.\s+)+/, '');
    return h('span', { class: 'k-portrait', role: 'img', 'aria-label': t(look.label), title: t(look.label) },
      alias && alias.picture ? h('img', { class: 'k-alias-photo', width: 44, height: 44, src: alias.picture, alt: '' }) :
        plain ? BK.ui.avatar(plain, 44) : BK.ui.icon(look.icon, 24));
  }

  function mailTime(value, today, draft) {
    var d = u.parseInstant(value);
    if (!d) return null;
    var age = Math.round((today - u.parseDay(d)) / 86400000);
    var short = age === 0 ? u.fmtTime(d) : age === 1 ? t('Včera') : age > 1 && age < 7 ? u.fmtWeekday(d, true) : u.fmtDate(d, d.getFullYear() !== today.getFullYear());
    var full = draft ? t('Upraveno {d}', { d: dt(value) }) : dtPlain(value);
    return h('time', { class: 'k-date', datetime: d.toISOString(), title: full, 'aria-label': full }, short);
  }

  function replyAvailable(m, owner) {
    return getTypes('/api/3/komens/message-types/reply/' + u.enc(m.Id) + '?asDirector=' + (canDirector() ? 'true' : 'false'), owner).then(function (r) {
      return ((r.data && r.data.MessageTypes) || []).some(function (ty) {
        return (ty.RecipientsTypes || []).some(function (rt) { return (rt.Recipients || []).length > 0; });
      });
    });
  }
  function openReply(box, id) { BK.go('#/komens/nova?mode=reply&box=' + box + '&id=' + u.enc(id)); }

  function messageTap(m, box, owner, local, href) {
    if (!BK.doubleTap || !BK.mod('doubleTap')) return null;
    var pin = local.find(function (item) { return item.id === 'pin'; });
    function open(e) { e.preventDefault(); BK.go(href); }
    function allowed() {
      return owner.active() && !BK.mod('privacy') && boxAllowed(box) && canSend() && incomingMessage(m, box);
    }
    async function reply() {
      if (!allowed()) return;
      try {
        var message = m;
        if (m.CanAnswer == null) {
          var detail = await BK.api.fetch(BK.Q.komensDetail(BOX[box].cat, m.Id), { pid: owner.pid });
          message = detail.data && detail.data.Message;
        }
        if (!allowed()) return;
        if (message && message.CanAnswer && messageId(message) === messageId(m) && await replyAvailable(message, owner)) {
          if (allowed()) openReply(box, m.Id);
        } else if (allowed()) BK.ui.toast(t('K tomuto typu zpráv vám škola neudělila přístup'));
      } catch (e) {
        if (allowed()) BK.ui.toast(BK.ui.errorText(e));
      }
    }
    return BK.doubleTap('message', open, { pin: pin ? pin.run : null,
      reply: m.CanAnswer !== false && messageId(m) && allowed() ? reply : null });
  }

  function msgCard(m, box, owner, draw, folderId, today) {
    var sent = box === 'odeslane';
    var look = senderLook(m.RelevantPersonType || (m.Sender && m.Sender.Type));
    var tl = typeLook(m);
    var unread = !sent && m.Read === false;
    var masked = BK.mod('privacy');
    var alias = senderAlias(m, box);
    var person = !masked && ((alias && alias.name) || m.RelevantName || (m.Sender && m.Sender.Name));
    var name = masked ? t('Náhled zprávy je skrytý') : person || t('Bez odesílatele');
    var preview = masked ? '' : oneLine(m.Text);
    var att = (m.Attachments && m.Attachments.length) || m.AttachmentsCount || 0;
    var stamp = today ? mailTime(m.SentDate, today) : h('span', { class: 'k-date' }, BK.ui.icon('calendar', 16), h('span', null, dtPlain(m.SentDate)));
    var attachment = att ? h('span', { class: 'k-att', 'aria-label': t('Přílohy ({n})', { n: att }) }, BK.ui.icon('paperclip', 16), today ? (att > 1 ? att : null) : '(' + att + ')') : null;
    var right = [];
    if (sent && m.RecipientsCount) {
      var conf = m.LifeTime === 'ToConfirm';
      right.push(h('span', { class: 'k-prog' }, t(conf ? 'Potvrdilo {n} z {m}' : 'Přečetlo {n} z {m}', { n: m.RecipientsProcessedCount || 0, m: m.RecipientsCount })));
    }
    if (att && !today) right.push(attachment);
    if (!sent && m.CanConfirm && !m.Confirmed) right.push(h('span', { class: 'k-need', title: t('Požadováno potvrzení'), 'aria-label': t('Požadováno potvrzení') }, BK.ui.icon('alert-circle', 16), t('Potvrdit')));
    if (!today) right.push(h('span', { class: 'k-type', style: tl.color ? { '--tc': 'var(' + tl.color + ')' } : null }, BK.ui.icon(tl.icon, 18), h('span', null, t(tl.label))));
    var local = localActions(m, box, owner, draw, folderId);
    var dot = unread ? h('span', { class: 'udot k-dot', role: 'img', 'aria-label': t('Nepřečteno') }) : null;
    var href = mailLink(box, m.Id);
    var card = h('a', { class: 'card k-card tappable' + (unread ? ' unread' : '') + (m.Hidden ? ' hid' : '') + (masked ? ' k-masked' : ''),
      href: href, onclick: messageTap(m, box, owner, local, href) },
      today ? h('div', { class: 'k-sender' }, dot, portrait(person, look, alias),
        tl.icon !== 'messages' ? h('span', { class: 'k-kind', role: 'img', 'aria-label': t(tl.label), title: t(tl.label),
          style: tl.color ? { color: 'var(' + tl.color + ')' } : null }, BK.ui.icon(tl.icon, 16)) : null) : null,
      h('div', { class: 'k-main' },
        h('div', { class: 'k-headline' },
          h('div', { class: 'k-name' },
            today ? null : dot,
            !today && alias && alias.picture ? h('img', { class: 'k-alias-photo', width: 32, height: 32, src: alias.picture, alt: '' }) : null,
            alias && alias.color ? h('span', { class: 'k-alias-color', style: { backgroundColor: alias.color }, 'aria-hidden': 'true' }) : null,
            h('span', { class: 'k-name-t', title: alias && alias.name ? m.Sender.Name : null }, spacedName(name)),
            sent && m.RecipientsCount > 1 ? h('span', { class: 'k-more' }, '+' + (m.RecipientsCount - 1)) : null),
          stamp, today && !local.length ? BK.ui.icon('chevron-right', 16, 'chev') : null),
        h('div', { class: 'k-text' },
          today && attachment ? attachment : null,
          !masked && subject(m) ? h('div', { class: 'k-subj' }, subject(m)) : null,
          preview ? h('div', { class: 'k-prev' }, preview) : null,
          local.length ? localStatus(local) : null,
          m.Hidden ? h('div', { class: 'k-hidtag' }, BK.ui.tag('Potlačeno', '--text-3')) : null)),
      today ? (right.length ? h('div', { class: 'k-foot-r' }, right) : null) : h('div', { class: 'k-foot' },
        h('span', { class: 'k-who', style: { color: 'var(' + look.color + ')' } }, BK.ui.icon(look.icon, 18), h('span', { class: 'k-who-l' }, t(look.label))),
        h('span', { class: 'k-foot-r' }, right)));
    if (!local.length) return card;
    return h('div', { class: 'k-local-card' }, card, BK.ui.iconButton('dots-vertical',
      t('Další akce') + ': ' + (subject(m) || name), function () { actionMenu(local); }, 'k-local-more'));
  }

  function conceptCard(c, onDelete, today) {
    var masked = BK.mod('privacy');
    var preview = masked ? '' : oneLine(c.Text);
    var title = masked ? t('Náhled konceptu je skrytý') : subject(c).trim() || (preview ? '' : t('Bez titulku'));
    var tl = typeLook(c);
    var right = [];
    if (c.RecipientsCount) right.push(h('span', { class: 'k-att' }, BK.ui.icon('users', 16), String(c.RecipientsCount)));
    if (c.AttachmentsCount) right.push(h('span', { class: 'k-att' }, BK.ui.icon('paperclip', 16), '(' + c.AttachmentsCount + ')'));
    right.push(h('span', { class: 'k-type' }, BK.ui.icon(tl.icon, 18), h('span', null, t(tl.label))));
    var href = c._local ? '#/komens/nova?mode=concept&local=' + u.enc(c._local) : '#/komens/nova?mode=concept&id=' + u.enc(c.Id);
    var card = h(c._busy ? 'div' : 'a', { class: 'card k-card k-concept' + (c._busy ? '' : ' tappable'), href: c._busy ? null : href, 'aria-busy': c._busy ? 'true' : null },
      today ? h('span', { class: 'k-portrait' }, BK.ui.icon('file-description', 24)) : null,
      h('div', { class: 'k-ctop' }, h('div', { class: 'k-text' },
        today ? mailTime(c.Modified || c.Inserted, today, true) : null,
        title ? h('div', { class: 'k-subj' }, title) : null,
        preview ? h('div', { class: 'k-prev' }, preview) : null,
        c._failure ? h('div', { class: 'write-error' }, masked ? '' : c._failure + ' ', t('Otevřete koncept a uložte ho znovu.')) :
          c._local ? h('div', { class: 'k-hidtag' }, c._private ? BK.ui.tag('Uloženo v zařízení') : BK.ui.tag('Čeká na uložení na server', '--warn')) : null)),
      h('div', { class: 'k-foot' },
        today ? null : h('span', { class: 'k-date' }, BK.ui.icon('pencil', 18), h('span', null, t('Upraveno {d}', { d: dt(c.Modified || c.Inserted) }))),
        h('span', { class: 'k-foot-r' }, right)));
    if (masked || c._busy) return card;
    return h('div', { class: 'k-local-card' }, card,
      h('button', { type: 'button', class: 'icon-btn k-cdel', 'aria-label': t('Smazat koncept') + ': ' + (title || preview.slice(0, 60)),
        title: t('Smazat koncept'), onclick: function () { onDelete(c); } }, BK.ui.icon('trash', 20)));
  }

  function mailboxRail(box) {
    var boxes = ORDER.filter(boxAllowed);
    if (boxes.length < 2) return null;
    return h('nav', { class: 'k-boxes no-swipe', 'aria-label': t('Komens') }, boxes.map(function (key) {
      var label = t(boxTitle(key));
      return h('a', { href: '#/komens/' + key, 'aria-current': key === box ? 'page' : null, title: label, 'aria-label': label },
        BK.ui.icon(BOX[key].icon, 20), key === box ? h('span', null, label) : null);
    }));
  }

  function searchField(onQuery, close, value) {
    var input = h('input', { class: 'k-search', type: 'search', placeholder: t('Vyhledat'), 'aria-label': t('Vyhledat'),
      enterkeyhint: 'search', autocomplete: 'off', spellcheck: 'false', value: value });
    function clear(e) {
      if (close) { close(); return; }
      input.value = '';
      onQuery('');
      if (e) input.focus();
      else input.blur();
    }
    input.addEventListener('input', u.debounce(function () {
      if (input.isConnected) onQuery(input.value);
    }, 200));
    input.addEventListener('keydown', function (e) {
      if (e.isComposing) return;
      if (e.key === 'Enter') { onQuery(input.value); input.blur(); }
      if (e.key === 'Escape') { e.preventDefault(); clear(); }
    });
    return h('div', { class: 'k-search-wrap', role: 'search' }, BK.ui.icon('search', 20), input,
      h('button', { type: 'button', class: 'k-search-x', 'aria-label': t(close ? 'Zavřít hledání' : 'Vymazat'), onclick: clear }, BK.ui.icon('x', 20)));
  }

  function searchAction(onQuery) {
    var field;
    return function toggle(e, initial) {
      var bt = document.querySelector('.appbar .bar-text');
      if (!bt) return;
      bt.classList.toggle('k-searching', !field);
      if (field) {
        field = null;
        BK.ui.setTabs(null);
        onQuery('');
        document.querySelector('.appbar .actions .icon-btn').focus();
        return;
      }
      field = searchField(onQuery, toggle, initial);
      if (e) field.classList.add('bk-reveal');
      BK.ui.setTabs(field);
      if (e) field.querySelector('input').focus();
    };
  }

  function matches(m, q) {
    if (!q) return true;
    var hay = u.fold([subject(m), m.RelevantName, m.Sender && m.Sender.Name, toText(m.Text)].join(' '));
    return hay.indexOf(q) >= 0;
  }

  function renderList(el, box, query) {
    var c = BOX[box];
    if (!boxAllowed(box)) { denied(el); return null; }
    var state = BK.mod('privacy') ? {} : BK.router.current().state || {};
    var searchText = state.search || '';
    var q = searchText && u.fold(searchText.trim());
    var hidden = false;
    var items = null;
    var loadError = null;
    var shown = state.shown || PAGE;
    var hiddenPages = null;
    var observer = null;
    var listEl = h('div', { class: 'k-cards' });
    var advanced = !c.concepts && enabled('betterSearch');
    var organised = !c.concepts && enabled('messageFolders');
    var pinnable = !c.concepts && enabled('pinMessages');
    var modern = daybook();
    var tools = !modern && (advanced || organised || pinnable) ? h('div', { class: 'k-chips k-mail-tools' }) : null;
    var rule = advanced && state.rule || null;
    var folderId = organised && (state.folderId !== undefined ? state.folderId : query && query.folder);
    var summary = modern && h('div', { class: 'k-summary', role: 'status' });
    var rail = modern && mailboxRail(box);
    var filters = modern && advanced && BK.ui.iconButton('filter', 'Filtry zpráv', showFilters);
    app(el, summary, rail, tools, listEl);
    if (rail) {
      var active = rail.querySelector('[aria-current]');
      rail.scrollLeft = active.offsetLeft + (active.offsetWidth - rail.clientWidth) / 2;
    }
    if (modern) el.appendChild(h('div', { class: 'k-searchbar' }, filters, searchField(search, null, searchText), fab()));
    var owner = session();
    if (c.concepts) syncQueue(owner);
    function boxFolders() { return folders().filter(function (f) { return f.box === box; }); }
    function currentFolder() { return folderId && boxFolders().find(function (f) { return f.id === folderId; }); }
    function redraw() {
      shown = PAGE;
      paintTools();
      draw();
      if (el.isConnected) window.scrollTo(0, 0);
    }
    function showFilters() {
      var fields = filterFields(box, rule, true);
      function apply(next) {
        if (!owner.active() || !enabled('betterSearch') || next === false) return;
        rule = next;
        sheet.close();
        redraw();
      }
      var sheet = BK.ui.sheet({ title: 'Filtry zpráv', content: fields.el, actions: [
        BK.ui.button({ label: 'Vymazat', kind: 'tertiary', onClick: function () { apply(null); } }),
        BK.ui.button({ label: 'Použít', onClick: function () { apply(fields.read()); } })
      ] });
    }
    function pickFolder() {
      function select(id) { sheet.close(); folderId = id; redraw(); }
      var rows = [BK.ui.row({ title: t('Všechny zprávy'), active: !currentFolder(), onClick: function () { select(null); } })];
      boxFolders().forEach(function (f) {
        rows.push(BK.ui.row({ title: f.name, active: f.id === folderId, onClick: function () { select(f.id); } }));
      });
      rows.push(BK.ui.row({ title: t('Nová složka'), icon: 'plus', onClick: function () {
        sheet.close();
        editFolder(owner, box, null, redraw);
      } }), BK.ui.row({ title: t('Složky zpráv'), icon: 'settings', href: '#/mods/messageFolders' }));
      var sheet = BK.ui.sheet({ title: 'Složky zpráv', content: rows });
    }
    function paintTools() {
      if (modern) {
        if (filters) {
          filters.setAttribute('aria-pressed', String(!!rule));
          filters.setAttribute('aria-label', t('Filtry zpráv') + (rule ? ' (' + Object.values(rule).filter(Boolean).length + ')' : ''));
        }
        actions();
        return;
      }
      if (!tools) return;
      tools.textContent = '';
      function tool(label, full, icon, active, run, suffix) {
        var button = BK.ui.button({ label: t(label) + (suffix || ''), icon: icon, kind: active ? 'primary' : 'secondary', onClick: run });
        button.setAttribute('aria-label', t(full) + (suffix || ''));
        tools.appendChild(button);
      }
      var folder = currentFolder();
      if (folder) tools.appendChild(h('h2', { class: 'k-folder' }, folder.name));
      if (advanced) tool('Filtry', 'Filtry zpráv', 'filter', rule, showFilters, rule ? ' (' + Object.values(rule).filter(Boolean).length + ')' : '');
      if (organised) tool('Složky', 'Složky zpráv', 'layout-list', folder, pickFolder);
      if (pinnable) tool('Připnuto', 'Připnuté zprávy', 'star', false, function () { BK.go('#/mods/pinMessages'); });
    }
    function search(v) {
      searchText = v;
      var next = u.fold(v.trim());
      if (next === q) return;
      q = next;
      shown = PAGE;
      draw();
      if (el.isConnected) window.scrollTo(0, 0);
    }
    var doSearch = !modern && searchAction(search);
    function actions() {
      var a = [];
      if (modern) {
        if (organised) a.push({ icon: 'layout-list', label: 'Složky zpráv', active: !!currentFolder(), onClick: pickFolder });
        if (pinnable) a.push({ icon: 'star', label: 'Připnuté zprávy', onClick: function () { BK.go('#/mods/pinMessages'); } });
      } else a.push({ icon: 'search', label: 'Vyhledat', onClick: doSearch });
      if (c.hidden) a.push({ icon: 'mail-off', label: 'Zobrazit potlačené zprávy', active: hidden, onClick: toggleHidden });
      if (!modern && canSend()) a.push({ icon: 'pencil', label: 'Nová zpráva', onClick: function () { BK.go('#/komens/nova'); } });
      BK.ui.setActions(a);
    }
    paintTools();
    if (!modern) {
      actions();
      if (searchText) doSearch(null, searchText);
    }
    if (advanced && query && query.filters === '1' && !state.visited) showFilters();

    function toggleHidden(restoring) {
      hidden = !hidden;
      actions();
      shown = PAGE;
      if (restoring !== true && el.isConnected) window.scrollTo(0, 0);
      if (hidden) {
        if (restoring !== true) BK.ui.toast(t('Zobrazeny i potlačené zprávy'));
        hiddenPages = { page: 0, list: [], done: false, busy: false };
        if (summary) summary.textContent = '';
        listEl.textContent = '';
        listEl.appendChild(BK.ui.skeleton('list'));
        nextHiddenPage();
      } else {
        hiddenPages = null;
        if (items === null) {
          listEl.textContent = '';
          listEl.appendChild(loadError ? BK.ui.errorState(loadError, BK.refresh) : BK.ui.skeleton('list'));
        } else draw();
      }
    }

    function nextHiddenPage() {
      var hp = hiddenPages;
      if (!owner.active() || !hp || hp.done || hp.busy) return;
      hp.busy = true;
      if (hp.error) { hp.error = null; draw(); }
      BK.api.post(BK.Q[c.q].path, filterBody(hp.page + 1, true), { cache: false }).then(function (r) {
        if (!owner.active() || hiddenPages !== hp) return;
        hp.busy = false;
        hp.page++;
        var got = messagesOf(r.data);
        var seen = new Set(hp.list.map(messageId));
        var before = hp.list.length;
        got.forEach(function (m) {
          var id = messageId(m);
          if (!seen.has(id)) { seen.add(id); hp.list.push(m); }
        });
        hp.done = got.length < PAGE || hp.list.length === before;
        draw();
      }, function (err) {
        if (!owner.active() || hiddenPages !== hp) return;
        hp.busy = false;
        hp.error = err;
        draw();
      });
    }

    function source() {
      if (hiddenPages) return hiddenPages.list;
      if (!c.concepts) return items || [];
      var pending = queue(owner);
      var ids = new Set(pending.map(function (x) { return x.body.ConceptData.ConceptId; }));
      return pending.map(queuedConcept).concat((items || []).filter(function (m) { return !ids.has(m.Id); }));
    }

    function deleteConcept(cn) {
      BK.ui.dialog({
        title: 'Smazat koncept?',
        body: 'Koncept bude trvale odstraněn.',
        actions: [{ label: 'Ne', value: false }, { label: 'Ano', value: true }]
      }).then(function (yes) {
        if (!yes || !owner.active()) return;
        function removed() {
          if (!owner.active()) return;
          if (cn._local) removeQueued(owner, cn._local);
          BK.ui.toast(t('Koncept byl smazán'));
          BK.refresh();
          syncUnreadBadges();
        }
        if (cn.Id == null) return removed();
        BK.api.del('/api/3/komens/concept/' + u.enc(cn.Id), { pid: owner.pid }).then(removed, function (err) {
          if (owner.active()) BK.ui.toast(BK.ui.errorText(err));
        });
      });
    }

    function draw() {
      if (!owner.active() || (items === null && !hiddenPages)) return;
      if (observer) { observer.disconnect(); observer = null; }
      var folder = currentFolder();
      var pinned = pinnable && new Set(pins().filter(function (p) { return p.box === box; }).map(function (p) { return p.id; }));
      var all = source().filter(function (m) { return (!folder || inFolder(m, folder)) && matchesRule(m, rule, box) && matches(m, q); });
      if (c.concepts) all.sort(function (a, b) { return time(b.Modified || b.Inserted) - time(a.Modified || a.Inserted); });
      else all.sort(function (a, b) {
        return (pinned && pinned.has(messageId(b)) - pinned.has(messageId(a))) || time(b.SentDate) - time(a.SentDate);
      });
      listEl.textContent = '';
      if (summary) {
        var unread = !c.sent && !c.concepts && all.reduce(function (n, m) { return n + (m.Read === false ? 1 : 0); }, 0);
        var total = t('Celkem: {n}', { n: all.length }) + (hiddenPages && !hiddenPages.done ? '+' : '');
        summary.textContent = (folder ? folder.name : 'Komens') + ' · ' + (unread && !q && !rule && !hiddenPages ? t('{n} nepřečteno', { n: unread }) : total);
      }
      if (!all.length) {
        if (hiddenPages && hiddenPages.error) { listEl.appendChild(BK.ui.errorState(hiddenPages.error, nextHiddenPage)); return; }
        if (hiddenPages && !hiddenPages.done && hiddenPages.busy) { listEl.appendChild(BK.ui.skeleton('list')); return; }
        listEl.appendChild(BK.ui.empty(c.concepts ? 'file-description' : 'mail-off', t(q || folder || rule ? 'Nic nenalezeno' : (c.empty || EMPTY))));
        if (hiddenPages && !hiddenPages.done) listEl.appendChild(BK.ui.button({ label: 'Načíst další', kind: 'tertiary', block: true, onClick: nextHiddenPage }));
        return;
      }
      var today = modern && u.today();
      function appendPage(start) {
        var end = hiddenPages ? all.length : Math.min(shown, all.length);
        for (var i = start; i < end; i++) {
          var m = all[i];
          listEl.appendChild(c.concepts ? conceptCard(m, deleteConcept, today) : msgCard(m, box, owner, draw, folderId, today));
        }
        if (hiddenPages && hiddenPages.error) {
          listEl.appendChild(BK.ui.errorState(hiddenPages.error, nextHiddenPage));
          return;
        }
        if (hiddenPages ? hiddenPages.done : end === all.length) return;
        function more() {
          if (!owner.active() || !sentinel.isConnected) return;
          if (hiddenPages) { nextHiddenPage(); return; }
          if (observer) observer.disconnect();
          sentinel.remove();
          shown += PAGE;
          appendPage(end);
        }
        var sentinel;
        if ('IntersectionObserver' in window) {
          sentinel = h('div', { class: 'k-sentinel', role: 'status', 'aria-label': t('Načítám') }, h('span', { class: 'k-spin' }));
          observer = new IntersectionObserver(function (en) {
            if (en.some(function (x) { return x.isIntersecting; })) more();
          }, { rootMargin: '400px' });
          observer.observe(sentinel);
        } else sentinel = BK.ui.button({ label: 'Načíst další', kind: 'tertiary', block: true, onClick: more });
        listEl.appendChild(sentinel);
      }
      appendPage(0);
    }

    BK.load(BK.Q[c.q], function (d) {
      var list = messagesOf(d);
      if (box === 'nastenka') {
        var ks = BK.user.settingModule('Komens');
        var from = ks && ks.CurrentSchoolYearStartDate ? time(ks.CurrentSchoolYearStartDate) : 0;
        if (from) list = list.filter(function (m) { return time(m.SentDate) >= from; });
      }
      items = list;
      if (!hiddenPages) draw();
    }, {
      skeleton: 'list',
      el: listEl,
      error: function (err, rendered) {
        if (hiddenPages) { loadError = err; return; }
        if (rendered) { BK.ui.toast(BK.ui.errorText(err)); return; }
        if (c.concepts && queue(owner).length) {
          items = [];
          draw();
          return;
        }
        listEl.textContent = '';
        listEl.appendChild(err.status === 403 ? BK.ui.empty('lock', t('Tato funkce není pro váš účet dostupná.')) : BK.ui.errorState(err, function () { BK.refresh(); }));
      }
    });

    if (c.hidden && state.hidden) toggleHidden(true);
    var unwatch = c.concepts && watchQueue(owner, draw);
    return function () {
      Object.assign(state, { visited: true, search: searchText, rule: rule, folderId: folderId, shown: shown, hidden: hidden });
      if (observer) observer.disconnect();
      if (unwatch) unwatch();
    };
  }

  function linkify(root) {
    var re = /\bhttps?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/g;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) {
      var n = walker.currentNode;
      if (n.parentNode.closest && n.parentNode.closest('a')) continue;
      re.lastIndex = 0;
      if (re.test(n.nodeValue)) nodes.push(n);
    }
    nodes.forEach(function (n) {
      var s = n.nodeValue;
      var frag = document.createDocumentFragment();
      var last = 0;
      s.replace(re, function (m, idx) {
        if (idx > last) frag.appendChild(document.createTextNode(s.slice(last, idx)));
        frag.appendChild(h('a', { href: m, rel: 'noopener noreferrer' }, m));
        last = idx + m.length;
        return m;
      });
      if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
      n.parentNode.replaceChild(frag, n);
    });
    return root;
  }
  function bodyNode(html) {
    var n = /<\/?[a-z][^>]*>/i.test(html || '') ? BK.ui.html(html) : BK.ui.text(html || '');
    n.classList.add('komens-html');
    return linkify(n);
  }

  function fileIcon(mime, name) {
    var m = String(mime || '') + ' ' + String(name || '').toLowerCase();
    if (/image\//.test(m)) return 'palette';
    if (/pdf/.test(m)) return 'file-description';
    if (/word|document|\.docx?|text\//.test(m)) return 'file-text';
    return 'file';
  }
  function attachmentsCard(list) {
    if (!list || !list.length) return h('div', { class: 'k-noatt label' }, t('Žádná příloha'));
    return h('div', { class: 'k-atts' }, list.map(function (a) {
      return h('button', { type: 'button', class: 'k-attrow', onclick: function () { BK.showAttachment(a); } },
        h('span', { class: 'k-attic' }, BK.ui.icon(fileIcon(a.Type, a.Name), 22)),
        h('span', { class: 'k-attx' }, h('span', { class: 'k-attn' }, a.Name || t('Příloha')), h('span', { class: 'k-atts-s label' }, u.fileSize(a.Size))),
        h('span', { class: 'k-attdl' }, BK.ui.icon('download', 20)));
    }));
  }

  function rangeCard(m) {
    if (!m.DateFrom && !m.DateTo) return null;
    function part(label, v) {
      var tm = hm(v);
      return h('div', { class: 'k-range-p' }, h('span', { class: 'label' }, t(label)),
        h('span', { class: 'k-range-v' }, u.fmtDay(v) + (tm && tm !== '00:00' ? ' ' + u.fmtTime(v) : '')));
    }
    return h('div', { class: 'k-range' }, h('div', { class: 'k-range-h' }, BK.ui.icon('clipboard-check', 18), h('span', null, t('Omluvenka'))),
      h('div', { class: 'k-range-row' }, m.DateFrom ? part('Od', m.DateFrom) : null, m.DateTo ? part('Do', m.DateTo) : null));
  }
  function validityRow(m) {
    if (!(m.LifeTime === 'Validity' && (m.DateFrom || m.DateTo))) return null;
    return h('div', { class: 'k-valid label' }, BK.ui.icon('calendar-event', 16),
      h('span', null, t('Platnost {od} až {do}', { od: m.DateFrom ? u.fmtDate(m.DateFrom) : '', do: m.DateTo ? u.fmtDate(m.DateTo) : '' })));
  }

  function shareMessage(m) {
    var text = t('Zpráva Komens') + '\n' + (m.Title ? m.Title + '\n' : '') + (m.RelevantName || '') + ', ' + dt(m.SentDate) + '\n\n' + toText(m.Text);
    BK.native.share(text).catch(function () { BK.ui.toast(t('Sdílení není dostupné')); });
  }

  function getTypes(path, owner) {
    return BK.api.get(path, { pid: owner.pid }).catch(function (e) {
      if (owner.active() && e && e.status === 404 && path.indexOf('?') > 0) return BK.api.get(path.split('?')[0], { pid: owner.pid });
      throw e;
    });
  }

  function putFlag(id, what) {
    return BK.api.put('/api/3/komens/message/' + u.enc(id) + '/' + what, '');
  }

  function actionMenu(items) {
    var s = BK.ui.sheet({
      title: 'Další akce',
      content: h('div', { class: 'pick-list' }, items.map(function (it) {
        return BK.ui.row({ icon: it.icon, title: t(it.label), chevron: false, cls: it.danger ? 'k-danger' : '', onClick: function () { s.close(); it.run(); } });
      }))
    });
  }

  function renderDetail(el, box, id) {
    var c = BOX[box];
    if (!c || c.concepts || !boxAllowed(box)) { denied(el); return null; }
    var owner = session();
    var spec = BK.Q.komensDetail(c.cat, id);
    var msg = null;
    var replyOk = false;
    var replySlot = h('div', { class: 'k-actions' });
    var excuseOk = false;
    var marked = false;
    var extrasStarted = false;
    var modern = daybook();
    var wrap = h('div', { class: 'k-detail' });
    el.appendChild(wrap);
    var sent = !!c.sent;

    function startExtras(m) {
      if (extrasStarted) return;
      extrasStarted = true;
      var mine = m.Sender && m.RelevantPersonType && String(m.Sender.Type).toLowerCase() !== String(m.RelevantPersonType).toLowerCase();
      if (!sent && !mine && m.Read === false && !marked && !patched[m.Id]) {
        marked = true;
        putFlag(m.Id, 'mark-as-read').then(function () {
          if (!owner.active()) return;
          patch(m.Id, { Read: true });
          syncUnreadBadges();
        }, function (e) { console.warn('mark-as-read failed', e && e.message); });
      }
      if (!sent && m.CanAnswer && canCompose()) {
        replyAvailable(m, owner).then(function (ok) {
          replyOk = ok;
          if (owner.active() && msg) renderReply(msg);
        }, function () {});
      }
      var ty = typeCode(m);
      var st = String((m.Sender && m.Sender.Type) || '').toLowerCase();
      if (!sent && BK.user.isTeacher() && m.Sender && m.Sender.Id &&
        (ty === 'OMLUVENKA' || (GENERAL[ty] && (st === 'parents' || st === 'supervisor' || st === 'student')))) {
        BK.api.get('/api/3/absence/canexcuse/' + u.enc(m.Sender.Id)).then(function (r) {
          excuseOk = r.data === true || r.data === 'true';
        }, function () {});
      }
    }

    function menuItems(m) {
      var items = localActions(m, box, owner, function () { draw(msg); });
      if (canCompose()) items.push({ icon: 'send', label: 'Přeposlat', run: function () { BK.go('#/komens/nova?mode=forward&box=' + box + '&id=' + u.enc(m.Id)); } });
      items.push({ icon: 'share', label: 'Sdílet', run: function () { shareMessage(m); } });
      if (m.CanHide && !m.Hidden) items.push({ icon: 'eye-off', label: 'Potlačit', run: function () { doHide(m); } });
      if (m.CanHide && m.Hidden) items.push({ icon: 'eye', label: 'Zrušit potlačení', run: function () { doUnhide(m); } });
      if (!sent && NOTICE[typeCode(m)] && m.CanEdit === true && canCompose()) items.push({ icon: 'pencil', label: 'Upravit', run: function () { BK.go('#/komens/nova?mode=edit&box=' + box + '&id=' + u.enc(m.Id)); } });
      if (!sent && excuseOk) items.push({ icon: 'clipboard-check', label: 'Omluvenka', run: function () { BK.go('#/absence/omluvenka/' + u.enc(m.Id) + '?student=' + u.enc(m.Sender.Id)); } });
      if (m.CanDelete) items.push({ icon: 'trash', label: 'Smazat', danger: true, run: function () { doDelete(m); } });
      return items;
    }

    function doDelete(m) {
      BK.ui.confirmWrite({
        title: 'Smazat zprávu?',
        text: 'Tato zpráva bude smazána trvale',
        summary: [['Zpráva', m.Title || oneLine(m.Text).slice(0, 80)], [sent ? 'Komu' : 'Od', m.RelevantName || ''], ['Datum', dt(m.SentDate)]],
        confirmLabel: 'Smazat',
        danger: true,
        successText: 'Úspěch',
        run: function () { return BK.api.del('/api/3/komens/message/' + u.enc(m.Id), { pid: owner.pid }); }
      }).then(function (r) {
        if (!r || !owner.active()) return;
        syncUnreadBadges();
        BK.back();
      });
    }
    function doHide(m) {
      BK.ui.dialog({ title: 'Potlačit zprávu?', body: 'Tato zpráva bude potlačena', actions: [{ label: 'Ne', value: false }, { label: 'Ano', value: true }] }).then(function (yes) {
        if (!yes || !owner.active()) return;
        var stop = BK.ui.toast(t('Potlačování zprávy'), { ms: 30000 });
        putFlag(m.Id, 'mark-as-hidden').then(function () {
          stop();
          if (!owner.active()) return;
          patch(m.Id, { Hidden: true });
          BK.ui.toast(t('Úspěch'));
          syncUnreadBadges();
          BK.back();
        }, function (e) { stop(); if (owner.active()) BK.ui.toast(BK.ui.errorText(e)); });
      });
    }
    function doUnhide(m) {
      if (!owner.active()) return;
      var stop = BK.ui.toast(t('Rušení potlačení zprávy'), { ms: 30000 });
      putFlag(m.Id, 'mark-as-unhidden').then(function () {
        stop();
        if (!owner.active()) return;
        patch(m.Id, { Hidden: false });
        BK.ui.toast(t('Úspěch'));
        msg = Object.assign({}, msg, { Hidden: false });
        draw(msg);
        reload.reload(true);
      }, function (e) { stop(); if (owner.active()) BK.ui.toast(BK.ui.errorText(e)); });
    }

    function confirmBox(m) {
      if (sent || !m.CanConfirm || m.Confirmed) return null;
      var b = BK.ui.button({ label: 'Potvrdit', kind: 'primary', icon: 'check', onClick: function () {
        BK.ui.dialog({ title: 'Potvrdit zprávu?', actions: [{ label: 'Ne', value: false }, { label: 'Ano', value: true }] }).then(function (yes) {
          if (!yes || !owner.active() || b.disabled) return;
          b.disabled = true;
          b.classList.add('busy');
          putFlag(m.Id, 'mark-as-confirmed').then(function () {
            if (!owner.active()) return;
            patch(m.Id, { Confirmed: true, Read: true });
            msg = Object.assign({}, msg, { Confirmed: true, Read: true });
            BK.ui.toast(t('Potvrzeno'));
            syncUnreadBadges();
            draw(msg);
            reload.reload(true);
          }, function (e) {
            if (!owner.active()) return;
            b.disabled = false;
            b.classList.remove('busy');
            BK.ui.toast(BK.ui.errorText(e));
          });
        });
      } });
      return h('div', { class: 'k-confirm' }, h('div', { class: 'k-confirm-t' }, BK.ui.icon('alert-circle', 20), h('span', null, t('Požadováno potvrzení'))), b);
    }

    function statsRow(m, d) {
      var n = (d.Recipients || []).length || m.RecipientsCount || 0;
      if (!n) return null;
      var done = d.RecipientsProcessed ? d.RecipientsProcessed.length : m.RecipientsProcessedCount || 0;
      var conf = m.LifeTime === 'ToConfirm';
      var go = function () { BK.go('#/komens/odeslane/' + u.enc(m.Id) + '/prijemci'); };
      return h('div', { class: 'k-stats' },
        h('button', { type: 'button', class: 'k-stat', onclick: go }, BK.ui.icon(conf ? 'circle-check' : 'eye', 18),
          h('span', null, t(conf ? 'Potvrdilo {n} z {m}' : 'Přečetlo {n} z {m}', { n: done, m: n })), BK.ui.icon('chevron-right', 18)),
        h('div', { class: 'k-statbar' }, h('span', { style: { width: Math.round(done / n * 100) + '%' } })));
    }

    function renderReply(m) {
      replySlot.textContent = '';
      if (sent || !m.CanAnswer || !canCompose() || !replyOk) return;
      replySlot.appendChild(BK.ui.button({ label: 'Odpovědět na zprávu', kind: modern ? 'secondary' : 'primary', size: 'l', block: true, icon: 'send', onClick: function () {
        openReply(box, m.Id);
      } }));
    }

    function draw(m) {
      if (!owner.active()) return;
      msg = m;
      startExtras(m);
      var look = senderLook(m.RelevantPersonType || (m.Sender && m.Sender.Type));
      var tl = typeLook(m);
      var own = sent || !!(m.Sender && m.RelevantPersonType && String(m.Sender.Type).toLowerCase() !== String(m.RelevantPersonType).toLowerCase());
      var name = own ? (m.RelevantName || '') : ((m.Sender && m.Sender.Name) || m.RelevantName || t('Bez odesílatele'));
      var department = name.match(/\s*\(([^()]+)\)\s*$/);
      if (department && department.index) name = name.slice(0, department.index);
      var recCount = sent ? ((m.Recipients || []).length || m.RecipientsCount || 0) : 0;
      var tags = [];
      if (m.LifeTime === 'ToConfirm' && !sent) tags.push(m.Confirmed ? BK.ui.tag('Potvrzeno', '--ok') : BK.ui.tag('Nepotvrzeno', '--danger'));
      if (m.Hidden) tags.push(BK.ui.tag('Potlačeno', '--text-3'));
      renderReply(m);
      var cb = confirmBox(m);
      wrap.textContent = '';
      app(wrap, 
        BK.ui.card([
          h('div', { class: 'k-dhead' },
            modern ? portrait(BK.mod('privacy') ? null : name, look) : null,
            h('div', { class: 'k-dmeta' },
              h('div', { class: 'k-dname' }, own ? h('span', { class: 'label k-dto' }, t(modern ? 'Komu:' : 'Komu')) : null, h('span', null, name),
                recCount > 1 ? h('span', { class: 'k-more' }, '+' + (recCount - 1)) : null),
              h('div', { class: 'k-ddate label' }, modern ? dtPlain(m.SentDate) : dt(m.SentDate))),
            h('div', { class: 'k-who', style: { color: 'var(' + look.color + ')' } }, modern ? null : BK.ui.icon(look.icon, 18),
              h('span', { class: 'k-who-l' }, t(look.label) + (department && department.index ? ' · ' + department[1] : ''))),
            h('span', { class: 'k-type', style: tl.color ? { '--tc': 'var(' + tl.color + ')' } : null }, BK.ui.icon(tl.icon, 18), h('span', null, t(tl.label)))),
          subject(m) ? h('h2', { class: 'k-dtitle' }, subject(m)) : null,
          localStatus(localActions(m, box, owner, function () { draw(msg); })),
          tags.length ? h('div', { class: 'hrow k-dtags' }, tags) : null,
          sent ? statsRow(m, m) : null,
          typeCode(m) === 'OMLUVENKA' ? rangeCard(m) : validityRow(m),
          h('div', { class: 'k-dbody' }, bodyNode(m.Text))
        ], { cls: 'k-dcard' }),
        m.Attachments && m.Attachments.length ? BK.ui.section(t('Přílohy ({n})', { n: m.Attachments.length })) : null,
        m.Attachments && m.Attachments.length ? BK.ui.card(attachmentsCard(m.Attachments), { cls: 'k-attcard' }) : modern ? null : attachmentsCard(m.Attachments),
        cb ? BK.ui.card(cb, { cls: 'k-confcard' }) : null,
        replySlot
      );
      BK.ui.setActions([{ icon: 'dots-vertical', label: 'Další akce', onClick: function () { actionMenu(menuItems(msg)); } }]);
    }

    function fromList() {
      var ls = BK.Q[c.q];
      return BK.api.peek(ls.method, ls.path, ls.body).then(function (r) {
        var found = r ? messagesOf(r.data).filter(function (m) { return String(m.Id) === String(id); })[0] : null;
        return found || null;
      });
    }

    var reload = BK.load(spec, function (d) {
      var m = d && d.Message ? d.Message : null;
      if (!m) {
        wrap.textContent = '';
        wrap.appendChild(BK.ui.empty('alert-circle', t('Nedaří se stáhnout detaily zprávy.')));
        return;
      }
      if (patched[m.Id]) m = Object.assign({}, m, patched[m.Id]);
      draw(m);
    }, {
      el: wrap,
      skeleton: 'lines',
      error: function (err, rendered) {
        if (rendered) { BK.ui.toast(BK.ui.errorText(err)); return; }
        fromList().then(function (m) {
          if (!owner.active()) return;
          if (m) { draw(m); return; }
          wrap.textContent = '';
          wrap.appendChild(err.offline ? BK.ui.offlineState(function () { reload.reload(true); }) :
            h('div', { class: 'state error' }, BK.ui.icon('alert-triangle', 48), h('p', null, t('Nedaří se stáhnout detaily zprávy.')),
              h('p', { class: 'state-sub' }, BK.ui.errorText(err))));
        });
      }
    });
    return null;
  }

  function personName(p) {
    if (!p) return '';
    return [p.Degree, p.FirstName, p.MiddleName, p.LastName, p.DegreeBehind].filter(function (x) { return x && String(x).trim(); }).join(' ');
  }

  function renderRecipients(el, id) {
    if (!boxAllowed('odeslane')) { denied(el); return null; }
    var q = '';
    var filter = 'all';
    var data = null;
    var top = h('div', { class: 'k-rtop' });
    var listEl = h('div');
    app(el, top, listEl);
    var search = BK.ui.field({ label: 'Najít', type: 'search', onInput: u.debounce(function (v) { q = u.fold(v.trim()); draw(); }, 200) });
    var sel = null;

    function rows() {
      var m = data;
      var persons = m.Persons || [];
      var processed = {};
      (m.RecipientsProcessed || []).forEach(function (p) { processed[p.RecipientId] = p; });
      var conf = m.LifeTime === 'ToConfirm';
      return (m.Recipients || []).map(function (r) {
        var ps = persons.filter(function (p) { return p.Id === r.RecipientId; });
        var pr = processed[r.RecipientId] || null;
        var main = ps[0] || null;
        var names = ps.length > 1 && String(r.UserType).toLowerCase() === 'parents'
          ? ps.map(personName).filter(Boolean).join(', ')
          : personName(main) || r.RecipientId;
        var cls = (main && main.ClassAbbreviation) || '';
        return { r: r, ps: ps, pr: pr, conf: conf, name: names, cls: cls, type: String(r.UserType || '').toLowerCase() };
      });
    }

    function draw() {
      if (!data) return;
      var all = rows();
      var types = [];
      all.forEach(function (x) { if (types.indexOf(x.type) < 0) types.push(x.type); });
      var conf = data.LifeTime === 'ToConfirm';
      if (!sel) {
        var opts = [{ value: 'all', label: 'Všichni' }].concat(types.map(function (ty) { return { value: 'type:' + ty, label: userTypeLabel(ty) }; }),
          [{ value: 'done', label: conf ? 'Potvrzeno' : 'Přečteno' }, { value: 'open', label: conf ? 'Nepotvrzeno' : 'Nepřečteno' }]);
        sel = BK.ui.select({ label: 'Zobrazit', value: filter, options: opts, onChange: function (v) { filter = v; draw(); } });
        app(top, BK.ui.card(h('div', { class: 'stack' }, search.el, sel.el), { cls: 'k-rfilter' }));
      }
      var vis = all.filter(function (x) {
        if (filter === 'done' && !x.pr) return false;
        if (filter === 'open' && x.pr) return false;
        if (filter.indexOf('type:') === 0 && x.type !== filter.slice(5)) return false;
        return !q || u.fold(x.name + ' ' + x.cls).indexOf(q) >= 0;
      });
      listEl.textContent = '';
      if (!vis.length) {
        listEl.appendChild(BK.ui.empty('users', t('Nic nenalezeno')));
        return;
      }
      listEl.appendChild(BK.ui.list(vis.map(function (x) {
        var doneLabel = x.conf ? 'Potvrzeno' : 'Přečteno';
        var openLabel = x.conf ? 'Nepotvrzeno' : 'Nepřečteno';
        var acted = x.pr && (x.pr.ParentPersons || []).length && x.ps.length > 1 ? (x.pr.ParentPersons || []).filter(function (pp) { return pp.ActionDate; }).map(function (pp) {
          var p = x.ps.filter(function (y) { return y.PersonId === pp.PersonId; })[0];
          return (personName(p) || pp.PersonId) + ' ' + dtPlain(pp.ActionDate);
        }).join(', ') : '';
        return BK.ui.row({
          avatar: x.name,
          title: x.name + (x.cls ? ' (' + x.cls + ')' : ''),
          meta: h('span', { class: 'k-rmeta' }, userTypeLabel(x.type),
            x.pr ? BK.ui.tag(doneLabel, '--ok') : BK.ui.tag(openLabel, '--text-3'),
            x.pr && x.pr.ActionDate && !acted ? h('span', null, dtPlain(x.pr.ActionDate)) : null,
            acted ? h('span', null, acted) : null),
          cls: 'k-rrow'
        });
      }), { cls: 'list k-rlist' }));
    }

    BK.load(BK.Q.komensDetail('sent', id), function (d) {
      data = d && d.Message ? d.Message : null;
      if (!data) { listEl.textContent = ''; listEl.appendChild(BK.ui.empty('alert-circle', t('Nedaří se stáhnout detaily zprávy.'))); return; }
      draw();
    }, { el: listEl, skeleton: 'list' });
    return null;
  }

  function queueKey(owner) { return 'komens.conceptQueue.' + owner.pid; }
  function queue(owner) {
    if (owner.temporary) return [];
    return BK.setting(queueKey(owner)) || [];
  }
  function watchQueue(owner, draw) {
    function changed(e) { if (e.key === queueKey(owner)) draw(); }
    BK.events.on('setting', changed);
    return function () { BK.events.off('setting', changed); };
  }
  function removeQueued(owner, id) {
    if (owner.temporary) return;
    BK.setSetting(queueKey(owner), queue(owner).filter(function (x) { return x.localId !== id; }));
  }
  function enqueue(owner, item) {
    var q = queue(owner).filter(function (x) { return x.localId !== item.localId; });
    q.push(item);
    BK.setSetting(queueKey(owner), q);
  }
  var syncing = new Set();
  function privateConcept(item) {
    return typeCode(item.body.ConceptData) === 'OMLUVENKA' || (item.state && (item.state.privateNote || item.state.type === 'OMLUVENKA'));
  }
  function queuedConcept(x) {
    var cd = x.body.ConceptData;
    var busy = syncing.has(x);
    return { _local: x.localId, _busy: busy, _private: privateConcept(x), _failure: !busy && x.failure,
      Id: cd.ConceptId, Title: cd.Title, Text: cd.Text, MessageType: cd.MessageType, Modified: x.modified,
      RecipientsCount: (cd.Recipients || []).length, AttachmentsCount: (cd.Attachments || []).length };
  }
  async function syncQueue(owner) {
    for (var item of queue(owner)) {
      if (!owner.active() || navigator.onLine === false || !canCompose()) return;
      if (item.failure || !queue(owner).includes(item)) continue;
      if (privateConcept(item)) continue;
      // A concept POST can create a new draft. An interrupted attempt needs review, not another POST.
      var attempt = Object.assign({}, item, { failure: t('Uložení se nepodařilo ověřit.') });
      syncing.add(attempt);
      enqueue(owner, attempt);
      var error = null;
      try {
        await BK.api.post('/api/3/komens/concept', item.body, { pid: owner.pid });
      } catch (e) {
        error = e;
      } finally {
        syncing.delete(attempt);
      }
      if (!owner.owns() || !queue(owner).includes(attempt)) return;
      if (error) {
        attempt.failure = BK.ui.errorText(error);
        enqueue(owner, attempt);
        if (owner.active()) BK.ui.toast(t('Koncept se nepodařilo uložit: {e}', { e: attempt.failure }));
        if (error.offline || error.authRequired) return;
      } else {
        removeQueued(owner, item.localId);
        if (owner.active()) BK.refresh();
      }
    }
  }

  var BUILTIN_RATINGS = [
    { Id: null, Scale: 1, Type: 'Pochvala', Note: '' },
    { Id: null, Scale: 0, Type: 'Hodnocení', Note: '' },
    { Id: null, Scale: -1, Type: 'Poznámka', Note: '' }
  ];
  var COLORS = ['#cb2424', '#da6f0b', '#66a50d', '#00a2e2', '#9164f6'];

  function encodeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;').replace(/\//g, '&#x2F;');
  }
  function normColor(c) {
    c = String(c || '').trim().toLowerCase();
    var m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c);
    if (m) return '#' + [m[1], m[2], m[3]].map(function (x) { return pad((+x).toString(16)); }).join('');
    return /^#[0-9a-f]{3,8}$/.test(c) ? c : '';
  }

  function editorToHtml(root) {
    var lines = [];
    var cur = { tag: 'p', parts: [] };
    function hasContent(l) { return l.parts.some(function (p) { return p.text.length; }); }
    function endLine(tag) { lines.push(cur); cur = { tag: tag || cur.tag, parts: [] }; }
    var BLOCK = { DIV: 1, P: 1, H1: 1, H2: 1, H3: 1, H4: 1, LI: 1, BLOCKQUOTE: 1, UL: 1, OL: 1, PRE: 1 };
    function walk(node, fmt, btag) {
      for (var n = node.firstChild; n; n = n.nextSibling) {
        if (n.nodeType === 3) {
          var tx = n.nodeValue.replace(/ /g, ' ').replace(/[\r\n]+/g, ' ');
          if (tx) cur.parts.push({ text: tx, fmt: fmt });
          continue;
        }
        if (n.nodeType !== 1) continue;
        var tag = n.nodeName;
        if (tag === 'BR') { endLine(btag); continue; }
        if (BLOCK[tag]) {
          var bt = /^H[123]$/.test(tag) ? tag.toLowerCase() : 'p';
          if (hasContent(cur)) endLine(bt);
          cur.tag = bt;
          var before = lines.length;
          walk(n, fmt, bt);
          if (hasContent(cur) || lines.length === before) endLine(btag);
          else cur.tag = btag;
          continue;
        }
        var f = Object.assign({}, fmt);
        if (tag === 'B' || tag === 'STRONG') f.b = true;
        if (tag === 'I' || tag === 'EM') f.i = true;
        if (tag === 'U') f.u = true;
        if (tag === 'S' || tag === 'STRIKE') f.s = true;
        var st = n.style || {};
        if (st.fontWeight === 'bold' || +st.fontWeight >= 600) f.b = true;
        if (st.fontStyle === 'italic') f.i = true;
        if (/underline/.test(st.textDecoration || '')) f.u = true;
        if (/line-through/.test(st.textDecoration || '')) f.s = true;
        var col = normColor(n.getAttribute('color') || st.color);
        if (col) f.color = col;
        walk(n, f, btag);
      }
    }
    walk(root, {}, 'p');
    if (hasContent(cur)) lines.push(cur);
    function inline(parts) {
      var out = '';
      var merged = [];
      parts.forEach(function (p) {
        var last = merged[merged.length - 1];
        if (last && JSON.stringify(last.fmt) === JSON.stringify(p.fmt)) last.text += p.text;
        else merged.push({ text: p.text, fmt: p.fmt });
      });
      merged.forEach(function (p) {
        var tags = [];
        if (p.fmt.b) tags.push('strong');
        if (p.fmt.i) tags.push('em');
        if (p.fmt.s) tags.push('s');
        if (p.fmt.u) tags.push('u');
        if (!tags.length && p.fmt.color) tags.push('span');
        var open = tags.map(function (tg, i) { return '<' + tg + (i === 0 && p.fmt.color ? ' style="color:' + p.fmt.color + '"' : '') + '>'; }).join('');
        var close = tags.slice().reverse().map(function (tg) { return '</' + tg + '>'; }).join('');
        out += open + encodeHtml(p.text) + close;
      });
      return out;
    }
    var plain = lines.map(function (l) { return l.parts.map(function (p) { return p.text; }).join(''); }).join('\n');
    if (!plain.trim()) return '';
    var html = '';
    var i = 0;
    while (i < lines.length) {
      var tag = lines[i].tag;
      var group = [];
      while (i < lines.length && lines[i].tag === tag) { group.push(lines[i]); i++; }
      var inner = group.map(function (l) { return inline(l.parts); }).join('<br/>');
      if (!inner) inner = '<br/>';
      html += '<' + tag + '>' + inner + '</' + tag + '>';
    }
    html = html.replace(/[\r\n]/g, '').replace(/<p><br\s*\/?><\/p>$/, '');
    return html;
  }

  function prefixTitle(title, pre) {
    var s = String(title || '');
    var other = pre === 'Re:' ? 'Fwd:' : 'Re:';
    if (s.indexOf(other) === 0) return pre + s.slice(other.length);
    if (s.indexOf(pre) === 0) return s;
    return pre + ' ' + s;
  }

  function quote(prevText, draft) {
    var label = t('Předchozí zpráva');
    if (draft) return '<br /><br />' + label + ':<br />' + (prevText || '');
    return '<br /><br /><br /><i>' + label + '</i><br /><br /><i>' + (prevText || '') + '</i><br /><br /><br />';
  }

  var noteLanguages = {
    Czech: {
      label: 'Čeština', locale: 'cs-CZ', lessons: 'Vyučovací hodiny',
      note: 'Dobrý den,\n\nprosím o omluvení {who}.\n\nTermín: {period}\nDůvod: {reason}\n\nDěkuji.',
      self: 'mé nepřítomnosti ve výuce', child: 'mého dítěte z výuky', daughter: 'mé dcery z výuky', son: 'mého syna z výuky',
      reasons: ['nemoc', 'návštěva lékaře', 'rodinné důvody', 'zpoždění spoje']
    },
    Slovak: {
      label: 'Slovenčina', locale: 'sk-SK', lessons: 'Vyučovacie hodiny',
      note: 'Dobrý deň,\n\nprosím o ospravedlnenie {who} na vyučovaní.\n\nTermín: {period}\nDôvod: {reason}\n\nĎakujem.',
      self: 'mojej neprítomnosti', child: 'neprítomnosti môjho dieťaťa', daughter: 'neprítomnosti mojej dcéry', son: 'neprítomnosti môjho syna',
      reasons: ['choroba', 'návšteva lekára', 'rodinné dôvody', 'meškanie spoja']
    },
    English: {
      label: 'English', locale: 'en-GB', lessons: 'Lessons',
      note: 'Dear teacher,\n\nPlease excuse {who} absence from school.\n\nDate: {period}\nReason: {reason}\n\nThank you.',
      self: 'my', child: 'my child’s', daughter: 'my daughter’s', son: 'my son’s',
      reasons: ['illness', 'medical appointment', 'family reasons', 'transport delay']
    },
    Ukrainian: {
      label: 'Українська', locale: 'uk-UA', lessons: 'Уроки',
      note: 'Добрий день!\n\nПрошу вибачити {who} на заняттях.\n\nПеріод: {period}\nПричина: {reason}\n\nДякую.',
      self: 'мою відсутність', child: 'відсутність моєї дитини', daughter: 'відсутність моєї доньки', son: 'відсутність мого сина',
      reasons: ['хвороба', 'візит до лікаря', 'сімейні обставини', 'затримка транспорту']
    },
    Vietnamese: {
      label: 'Tiếng Việt', locale: 'vi-VN', lessons: 'Tiết học',
      note: 'Kính gửi thầy cô,\n\n{who} nghỉ học.\n\nThời gian: {period}\nLý do: {reason}\n\nXin cảm ơn thầy cô.',
      self: 'Em xin phép được', child: 'Tôi xin phép cho con tôi', daughter: 'Tôi xin phép cho con gái tôi', son: 'Tôi xin phép cho con trai tôi',
      reasons: ['ốm', 'đi khám bệnh', 'việc gia đình', 'phương tiện công cộng đến muộn']
    },
    German: {
      label: 'Deutsch', locale: 'de-DE', lessons: 'Unterrichtsstunden',
      note: 'Guten Tag,\n\nbitte entschuldigen Sie {who} im Unterricht.\n\nZeitraum: {period}\nGrund: {reason}\n\nVielen Dank.',
      self: 'mein Fehlen', child: 'das Fehlen meines Kindes', daughter: 'das Fehlen meiner Tochter', son: 'das Fehlen meines Sohnes',
      reasons: ['Krankheit', 'Arzttermin', 'familiäre Gründe', 'Verspätung im Nahverkehr']
    },
    Polish: {
      label: 'Polski', locale: 'pl-PL', lessons: 'Lekcje',
      note: 'Dzień dobry,\n\nproszę o usprawiedliwienie {who} na zajęciach.\n\nTermin: {period}\nPowód: {reason}\n\nDziękuję.',
      self: 'mojej nieobecności', child: 'nieobecności mojego dziecka', daughter: 'nieobecności mojej córki', son: 'nieobecności mojego syna',
      reasons: ['choroba', 'wizyta u lekarza', 'sprawy rodzinne', 'opóźnienie w transporcie']
    }
  };

  function formKey(mode, query) {
    return JSON.stringify([mode, query.id, query.local, query.type, query.rt, query.to, query.box]);
  }

  // A one-time account may hand text to the next screen, never to settings or the URL.
  var guestHandoff = new WeakMap();
  function compose(query, draft) {
    query = query || {};
    var parts = Object.keys(query).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(query[k]); });
    var hash = '#/komens/nova' + (parts.length ? '?' + parts.join('&') : '');
    if (draft && (draft.title || draft.text)) {
      var owner = session();
      var key = formKey('new', query);
      var draftKey = 'komens.draft.' + owner.pid;
      var drafts = !owner.temporary && BK.setting(draftKey);
      if (drafts && drafts[key]) {
        BK.ui.toast(t('Pro tohoto příjemce už máte rozepsanou zprávu.'), {
          action: 'Otevřít', onAction: function () { if (owner.active()) BK.go(hash); }
        });
        return false;
      }
      var entry = { review: true, state: {
        type: query.type, rtype: query.rt, recips: [query.to], asDirector: !!draft.asDirector,
        title: draft.title || '', html: encodeHtml(draft.text || '').replace(/\r\n?|\n/g, '<br>')
      } };
      if (owner.temporary) guestHandoff.set(BK.profile, { key: key, entry: entry });
      else BK.setSetting(draftKey, Object.assign({}, drafts, { [key]: entry }));
    }
    BK.go(hash);
    return true;
  }

  function delayedSend(owner, seconds, valid, submit) {
    return new Promise(function (resolve) {
      var deadline = performance.now() + seconds * 1000;
      var timer, started = false;
      var status = h('p', { class: 'sheet-text k-countdown', role: 'timer' });
      var undo = BK.ui.button({ label: 'Zrušit odeslání', block: true, size: 'l', onClick: cancel });
      var sheet = BK.ui.sheet({ title: 'Čeká na odeslání', content: status, actions: [undo], onClose: function () {
        if (started) return;
        stop();
        if (owner.active()) BK.ui.toast(t('Odeslání zrušeno.'));
        resolve(null);
      } });
      function cancel() { if (!started) sheet.close(); }
      function hidden() { if (document.visibilityState === 'hidden') cancel(); }
      function stop() {
        clearTimeout(timer);
        BK.events.off('pause', cancel);
        document.removeEventListener('visibilitychange', hidden);
        window.removeEventListener('pagehide', cancel);
        window.removeEventListener('blur', cancel);
      }
      function tick() {
        if (sheet.closed || started) return;
        if (document.visibilityState === 'hidden' || !owner.active() || !BK.mod('undoSend') || !valid()) return cancel();
        var remaining = deadline - performance.now();
        if (remaining > 0) {
          var n = Math.ceil(remaining / 1000);
          status.textContent = t('Zpráva se odešle za {n} s.', { n: n });
          timer = setTimeout(tick, Math.ceil(remaining - (n - 1) * 1000));
          return;
        }
        started = true;
        stop();
        sheet.locked = undo.disabled = true;
        undo.classList.add('busy');
        status.textContent = t('Odesílání zprávy');
        submit().then(function (result) {
          sheet.close();
          if (owner.active()) BK.ui.toast(t('Zpráva byla odeslána'));
          resolve(result);
        }, function (error) {
          sheet.close();
          if (owner.active()) BK.ui.dialog({ title: 'Odeslání zprávy selhalo', body: BK.ui.errorText(error) });
          resolve(null);
        });
      }
      BK.events.on('pause', cancel);
      document.addEventListener('visibilitychange', hidden);
      window.addEventListener('pagehide', cancel);
      window.addEventListener('blur', cancel);
      tick();
    });
  }

  function confirmMessage(owner, payload, title, summary, current, editId) {
    var edit = editId != null;
    var delay = !edit && BK.mods && BK.mod('undoSend') && sendWindow();
    function valid() { return owner.active() && current() && hasKomens() && canSend() && (!payload.SendAsDirector || canDirector()); }
    function submit() {
      return edit ? BK.api.put('/api/3/komens/message/' + u.enc(editId), payload, { pid: owner.pid }) :
        BK.api.post('/api/3/komens/message', payload, { pid: owner.pid });
    }
    return BK.ui.confirmWrite({
      title: title,
      text: edit ? 'Zpráva na nástěnce bude upravena na serveru školy.' : 'Zpráva bude odeslána na server školy.',
      summary: summary,
      confirmLabel: edit ? 'Uložit' : 'Odeslat',
      successText: delay ? null : 'Zpráva byla odeslána',
      run: function () {
        if (!valid()) throw new Error(t('Tato funkce není pro váš účet dostupná.'));
        return delay ? Promise.resolve(payload) : submit();
      }
    }).then(function (approved) {
      if (!delay || !approved) return approved;
      return valid() ? delayedSend(owner, delay, valid, submit) : null;
    });
  }

  function renderCompose(el, params, query) {
    if (!canCompose() || (query.mode === 'edit' && !query.id)) { denied(el); return null; }
    return renderForm(el, query, false);
  }

  function renderForm(el, query, localOnly) {
    var mode = query.mode || 'new';
    if (['new', 'reply', 'forward', 'edit', 'concept'].indexOf(mode) < 0) mode = 'new';
    var owner = session();
    var key = formKey(mode, query);
    var draftKey = 'komens.draft.' + owner.pid;
    var directorKey = 'komens.asDirector.' + owner.pid;
    var needsReview = false;
    var privateNote = false;
    var revision = 0;
    var restoreHours = false;
    var S = {
      types: [], type: null, rtype: null, recips: [], title: '', lifetime: 'ToRemoval', dateFrom: u.isoDate(), dateTo: u.isoDate(),
      range: 'wholeDay', timeFrom: '08:00', timeTo: '09:00', hourFrom: null, hourTo: null, rating: null,
      flags: { RequireConfirmation: false, EmailNotification: false, CopyForClassTeacher: false, CopyForParent: false, CopyForStudent: false, CopyForDirector: false },
      asDirector: false, atts: [], conceptId: null, localId: mode === 'concept' ? query.local || null : null, prev: null, editId: mode === 'edit' ? query.id : null,
      draftDate: null, html: ''
    };
    var templates = null;
    var dirty = false;
    var sending = false;
    var leaving = false;
    var modern = daybook();
    var form = h('div', { class: 'k-form' });
    var secs = {}, lessonCache = {}, loadingWriter = false, periodFields;
    var recipientsByCode = new Map();
    var RANGE_LABEL = { wholeDay: 'Celý den', concreteTime: 'Konkrétní čas', timetableHour: 'Vyučovací hodina' };
    el.appendChild(form);
    if (localOnly) {
      // no message editor, persistence, uploads or send handlers
      if (!writerRole()) return denied(el);
      form.appendChild(sec('dates'));
      renderDates();
      return function () { leaving = true; };
    }
    form.appendChild(BK.ui.skeleton('lines'));
    var statusEl = h('span', { class: 'k-saved label', role: 'status' });

    var guest = owner.temporary && guestHandoff.get(BK.profile);
    var local = owner.temporary ? (guest && guest.key === key && guest.entry) : (BK.setting(draftKey) || {})[key];
    var savedDirector = local && local.state ? local.state.asDirector : undefined;
    S.asDirector = canDirector() && (savedDirector !== undefined ? !!savedDirector : !owner.temporary && !!BK.setting(directorKey, false));

    var editor = h('div', { class: 'k-editor komens-html no-swipe', contenteditable: 'true', role: 'textbox', 'aria-multiline': 'true', 'aria-label': t('Text zprávy'), 'data-ph': t('Začněte psát...') });
    editor.addEventListener('input', function () {
      touch();
      editorErr.textContent = '';
      editor.classList.remove('err');
      editor.setAttribute('aria-invalid', 'false');
    });
    editor.addEventListener('paste', function (e) {
      var txt = e.clipboardData && e.clipboardData.getData('text/plain');
      if (txt === undefined || txt === null) return;
      e.preventDefault();
      document.execCommand('insertText', false, txt);
    });
    var editorErr = h('div', { class: 'field-msg err k-err', role: 'alert' });
    var titleField = BK.ui.field({ label: 'Titulek', maxlength: 255, onInput: function (v) { S.title = v; touch(); } });

    function touch() {
      if (!owner.active()) return;
      revision++;
      if (localOnly) return;
      dirty = true;
      statusEl.textContent = '';
      saveLocal();
    }
    function persist() {
      if (owner.temporary || !dirty || leaving) return;
      var drafts = Object.assign({}, BK.setting(draftKey));
      drafts[key] = { state: snapshot(), review: needsReview || !!saving || sending };
      BK.setSetting(draftKey, drafts);
    }
    var saveLocal = u.debounce(function () { if (owner.active()) persist(); }, 700);
    function snapshot() {
      return {
        type: S.type, rtype: S.rtype, recips: S.recips.slice(), title: S.title, lifetime: S.lifetime, dateFrom: S.dateFrom, dateTo: S.dateTo,
        range: S.range, timeFrom: S.timeFrom, timeTo: S.timeTo, hourFrom: S.hourFrom, hourTo: S.hourTo, rating: S.rating,
        flags: Object.assign({}, S.flags), asDirector: S.asDirector, atts: S.atts.filter(function (a) { return a.status === 'done'; }),
        conceptId: S.conceptId, localId: S.localId, restoreHours: restoreHours, privateNote: privateNote, html: editor.innerHTML
      };
    }
    function restore(st) {
      if (st.privateNote || st.type === 'OMLUVENKA') privateNote = true;
      ['type', 'rtype', 'recips', 'title', 'lifetime', 'dateFrom', 'dateTo', 'range', 'timeFrom', 'timeTo', 'hourFrom', 'hourTo', 'rating', 'flags', 'atts', 'conceptId'].forEach(function (k) {
        if (st[k] !== undefined) S[k] = st[k];
      });
      S.flags = Object.assign({}, S.flags);
      S.atts = S.atts.slice();
      S.localId = st.localId || S.localId;
      restoreHours = !!st.restoreHours;
      if (canDirector() && st.asDirector !== undefined) S.asDirector = st.asDirector;
      S.html = st.html ? BK.sanitize(st.html) : '';
    }
    function clearLocal() {
      if (owner.temporary || !owner.active()) return;
      var drafts = BK.setting(draftKey);
      if (!drafts || !drafts[key]) return;
      drafts = Object.assign({}, drafts);
      delete drafts[key];
      BK.setSetting(draftKey, drafts);
    }

    function curType() { return S.types.filter(function (x) { return x.Abbreviation === S.type; })[0] || null; }
    function curRtype() {
      var ty = curType();
      return ty ? (ty.RecipientsTypes || []).filter(function (r) { return r.Code === S.rtype; })[0] || null : null;
    }
    function abbr() { var ty = curType(); return ty ? ty.Abbreviation : ''; }
    function hasLifetime() { var a = abbr(); return !!NOTICE[a] || a === 'AKTUAL'; }
    function isApology() { return localOnly || abbr() === 'OMLUVENKA'; }
    function isRating() { return abbr() === 'HODNOCENI'; }
    function rangeOptions() {
      var ttOk = can('ShowTimetable');
      var tm = BK.user.settingModule('Timetable');
      var flexi = tm && String(tm.DisplayType).toLowerCase() === 'flexi';
      if ((flexi || localOnly) && ttOk) return ['wholeDay', 'concreteTime', 'timetableHour'];
      if (!flexi && ttOk) return ['wholeDay', 'timetableHour'];
      return ['wholeDay', 'concreteTime'];
    }

    function pickType(abbrv, preserve) {
      var ty = S.types.filter(function (x) { return x.Abbreviation === abbrv; })[0] || S.types[0] || null;
      S.type = ty ? ty.Abbreviation : null;
      if (S.type === 'OMLUVENKA' || abbrv === 'OMLUVENKA') {
        // changing type must not make an existing absence note eligible for autosave
        privateNote = true;
        editor.spellcheck = titleField.input.spellcheck = false;
      }
      pickRtype(S.rtype, preserve);
      if (isRating()) loadTemplates();
    }
    function pickRtype(code, preserve) {
      var ty = curType();
      var list = ty ? ty.RecipientsTypes || [] : [];
      var rt = list.filter(function (r) { return r.Code === code; })[0] || list[0] || null;
      S.rtype = rt ? rt.Code : null;
      recipientsByCode.clear();
      if (rt) (rt.Recipients || []).forEach(function (r) { recipientsByCode.set(String(r.Code), r); });
      if (code && code !== S.rtype) S.recips = [];
      else S.recips = S.recips.filter(function (c) { return recipientsByCode.has(String(c)); })
        .map(function (c) { return recipientsByCode.get(String(c)).Code; });
      if (rt && rt.TypeOfSelection === 'ONE' && S.recips.length > 1) S.recips = S.recips.slice(0, 1);
      if (rt && !S.recips.length && !preserve && rt.TypeOfSelection !== 'ZERO') {
        var defs = (rt.Recipients || []).filter(function (r) { return r.IsDefault; });
        if ((rt.Recipients || []).length === 1) S.recips = [rt.Recipients[0].Code];
        else if (defs.length) S.recips = rt.TypeOfSelection === 'MULTI' ? defs.map(function (r) { return r.Code; }) : [defs[0].Code];
      }
      if (rt && rt.TypeOfSelection === 'ZERO') S.recips = [];
      if (rt) {
        if (!rt.ShowCopyForClassTeacher) S.flags.CopyForClassTeacher = false;
        if (!rt.ShowCopyForParent) S.flags.CopyForParent = false;
        if (!rt.ShowCopyForStudent) S.flags.CopyForStudent = false;
        if (!rt.ShowCopyForDirector) S.flags.CopyForDirector = false;
      }
      var ty2 = curType();
      if (ty2 && !ty2.ShowConfirmation) S.flags.RequireConfirmation = false;
      if (ty2 && !ty2.ShowEmailNotification) S.flags.EmailNotification = false;
    }
    function dirCopyOk() {
      var rt = curRtype();
      return !!(rt && rt.ShowCopyForDirector && apiAtLeast('3.38.0'));
    }
    function recipName(code) {
      var r = recipientsByCode.get(String(code));
      return r && (r.DisplayName || r.Name) || String(code);
    }

    function loadTemplates() {
      if (templates) return;
      templates = [];
      BK.api.get('/api/3/komens/rating-templates').then(function (r) {
        if (!owner.active()) return;
        templates = (r.data && r.data.Ratings) || [];
        if (S.rating && S.rating.Id !== null && S.rating.Id !== undefined) {
          var m = templates.filter(function (x) { return x.Id === S.rating.Id; })[0];
          if (m) S.rating = m;
        }
        if (isRating()) renderRating();
      }, function () {});
    }

    function hoursFor(date) {
      if (!date) return [];
      var k = u.isoDate(u.mondayOf(date));
      if (!(k in lessonCache)) {
        lessonCache[k] = null;
        BK.api.fetch(BK.Q.timetable(date), { pid: owner.pid }).then(function (r) {
          lessonCache[k] = r.data || {};
        }, function () { lessonCache[k] = {}; }).then(function () {
          if (owner.active() && !leaving && S.range === 'timetableHour' && isApology()) renderPeriod(periodFields, rangeOptions());
        });
      }
      var d = lessonCache[k];
      if (!d) return null;
      var hours = (d.Hours || []).filter(function (x) { return x.Id != null && clock(x.BeginTime) && clock(x.EndTime); });
      var day = (d.Days || []).filter(function (x) { return u.dateOnly(x.Date) === date; })[0];
      var used = {};
      if (day) (day.Atoms || []).forEach(function (a) { used[a.HourId] = 1; });
      var list = hours.filter(function (x) { return used[x.Id]; });
      return list.length ? list : hours;
    }
    function hourById(date, idv) {
      if (idv == null) return null;
      return (hoursFor(date) || []).find(function (x) { return String(x.Id) === String(idv); });
    }
    function matchingHour(hours, prop, time) {
      var matches = hours.filter(function (x) { return time && clock(x[prop]) === time; });
      return matches.length === 1 ? String(matches[0].Id) : null;
    }
    function apologyError() {
      if (!isApology()) return '';
      if (!S.dateFrom || !S.dateTo || S.dateTo < S.dateFrom) return 'Zvolte správné datum omluvy';
      if (!rangeOptions().includes(S.range)) return 'Zkontrolujte rozsah omluvenky a vyberte hodiny.';
      var dates = datesPayload();
      if (!dates[0] || !dates[1]) return 'Zkontrolujte rozsah omluvenky a vyberte hodiny.';
      if (S.range !== 'wholeDay' && dates[1] <= dates[0]) {
        return S.range === 'timetableHour' ? 'Hodina DO musí být po hodině OD' : 'Čas DO musí být po čase OD';
      }
      return '';
    }

    function messageHtml(draft) {
      var html = editorToHtml(editor);
      if ((mode === 'reply' || mode === 'forward') && S.prev) html += quote(S.prev.Text, draft);
      if (!draft) html = html.replace(/\n/g, '<br />');
      return html;
    }

    function datesPayload() {
      if (isApology()) {
        if (S.range === 'concreteTime') return [dayIso(S.dateFrom, S.timeFrom), dayIso(S.dateTo, S.timeTo)];
        if (S.range === 'timetableHour') {
          var hf = hourById(S.dateFrom, S.hourFrom);
          var ht = hourById(S.dateTo, S.hourTo);
          return [hf ? dayIso(S.dateFrom, hf.BeginTime) : null, ht ? dayIso(S.dateTo, ht.EndTime) : null];
        }
        return [dayIso(S.dateFrom, '0:00'), dayIso(S.dateTo, '0:00')];
      }
      if (hasLifetime() && S.lifetime === 'Validity') return [dayIso(S.dateFrom, '0:00'), dayIso(S.dateTo, '0:00')];
      return [null, null];
    }

    function createMessage(draft) {
      var ty = curType();
      var dates = datesPayload();
      var r = isRating() ? S.rating : null;
      return {
        MessageType: mode === 'reply' && !draft ? 'OBECNA' : (ty ? ty.Abbreviation : null),
        Title: ty && ty.HasTitle ? S.title : null,
        Text: messageHtml(draft),
        RecipientType: S.rtype,
        Recipients: S.recips.slice(),
        Lifetime: hasLifetime() ? S.lifetime : null,
        DateFrom: dates[0],
        DateTo: dates[1],
        PreviousMessageId: null,
        CopyForClassTeacher: !!S.flags.CopyForClassTeacher,
        CopyForParent: !!S.flags.CopyForParent,
        CopyForStudent: !!S.flags.CopyForStudent,
        CopyForDirector: !!S.flags.CopyForDirector && dirCopyOk(),
        EmailNotification: !!S.flags.EmailNotification,
        SendAsDirector: !!S.asDirector,
        RequireConfirmation: !!S.flags.RequireConfirmation,
        TypeOfRatingType: r ? r.Type : null,
        TypeOfRatingId: r && r.Id !== undefined ? r.Id : null,
        Scale: r ? r.Scale : null,
        Attachments: S.atts.filter(function (a) { return a.status === 'done'; }).map(function (a) { return a.id; }),
        DraftDate: draft ? null : S.draftDate
      };
    }
    function conceptBody() {
      var m = createMessage(true);
      return {
        ConceptData: {
          ConceptId: S.conceptId,
          MessageType: m.MessageType,
          Title: m.Title,
          Text: m.Text,
          RecipientType: m.RecipientType,
          Recipients: m.Recipients,
          LifeTime: m.Lifetime,
          DateFrom: m.DateFrom,
          DateTo: m.DateTo,
          PreviousMessageId: m.PreviousMessageId,
          TypeOfRatingId: m.TypeOfRatingId,
          Scale: m.Scale,
          Attachments: m.Attachments
        },
        SendOptions: {
          EmailNotification: m.EmailNotification,
          CopyForClassTeacher: m.CopyForClassTeacher,
          CopyForParent: m.CopyForParent,
          CopyForDirector: !!S.flags.CopyForDirector,
          CopyForStudent: m.CopyForStudent,
          RequireConfirmation: m.RequireConfirmation,
          SendAsDirector: m.SendAsDirector
        }
      };
    }
    function updateMessage() {
      var dates = datesPayload();
      return {
        Title: S.title,
        Text: messageHtml(false),
        LifeTime: hasLifetime() ? S.lifetime : null,
        DateFrom: dates[0],
        DateTo: dates[1],
        EmailNotification: !!S.flags.EmailNotification,
        AttachmentsIds: S.atts.filter(function (a) { return a.status === 'done'; }).map(function (a) { return a.id; })
      };
    }

    var saving = null;
    var unresolved = false;
    var saveBtn = null;
    function hasId() { return S.conceptId !== null && S.conceptId !== undefined; }
    function idsOf(r) { return r ? messagesOf(r.data).map(function (c) { return c.Id; }) : null; }
    function knownConceptIds() {
      if (hasId()) return Promise.resolve([]);
      var q = BK.Q.komensConcepts;
      return BK.api.peek(q.method, q.path, q.body).then(function (r) {
        if (!owner.active() || r) return idsOf(r);
        return BK.api.fetch(q, { pid: owner.pid }).then(idsOf, function () { return null; });
      });
    }
    function resolveId(known, body) {
      return BK.api.fetch(BK.Q.komensConcepts, { pid: owner.pid }).then(function (lr) {
        var list = messagesOf(lr.data);
        var fresh = known ? list.filter(function (c) { return known.indexOf(c.Id) < 0; }) : list;
        if (known && fresh.length === 1) return fresh[0].Id;
        var cd = body.ConceptData;
        var same = fresh.filter(function (c) {
          return (c.Text || '') === (cd.Text || '') && (c.Title || '') === (cd.Title || '') &&
            String(c.MessageType || '').toUpperCase() === String(cd.MessageType || '').toUpperCase();
        });
        return same.length === 1 ? same[0].Id : null;
      }, function () { return null; });
    }
    function setSaving(p) {
      saving = p;
      if (saveBtn) {
        saveBtn.disabled = !!p;
        saveBtn.classList.toggle('busy', !!p);
      }
    }
    function autoSaveOk() {
      return !privateNote && owner.active() && !owner.temporary && !needsReview && dirty && !sending && !saving && !leaving &&
        mode !== 'edit' && !(unresolved && !hasId()) && !!(editorToHtml(editor) || S.title);
    }
    function saveConcept(silent, approved) {
      if (!owner.active() || mode === 'edit' || sending || leaving) return Promise.resolve(false);
      if (saving) return saving;
      var error = apologyError();
      if (error) {
        if (!silent) { setErr('dates', error); BK.ui.toast(t(error)); }
        return Promise.resolve(false);
      }
      var version = revision;
      if (privateNote && navigator.onLine !== false && !approved) {
        return BK.ui.dialog({
          title: 'Uložit koncept na server školy?', body: 'Škola dostane kopii včetně důvodu a termínu. Příjemci zprávu zatím neodešlete.',
          actions: [{ label: 'Zrušit', value: false }, { label: 'Uložit', value: true, kind: 'primary' }]
        }).then(function (yes) {
          return !!yes && revision === version && saveConcept(false, true);
        });
      }
      var body = conceptBody();
      var state = snapshot();
      function finish() {
        if (revision !== version) { persist(); return false; }
        dirty = false;
        clearLocal();
        return true;
      }
      function saveFailed(err) {
        if (!owner.active()) return false;
        needsReview = !!err;
        if (err) {
          statusEl.textContent = t('Koncept se nepodařilo uložit: {e}', { e: BK.ui.errorText(err) });
          BK.ui.toast(statusEl.textContent);
        }
        if (owner.temporary) return false;
        S.localId = S.localId || ('l' + Date.now().toString(36));
        state.localId = S.localId;
        enqueue(owner, {
          localId: S.localId, modified: new Date().toISOString(), body: body, state: state,
          failure: err ? BK.ui.errorText(err) : null
        });
        if (!err && revision === version) {
          statusEl.textContent = t('Uloženo v zařízení') + ' ' + u.fmtTime(new Date());
          if (!silent) BK.ui.toast(t('Uloženo v zařízení'));
        }
        return finish() && !err;
      }
      if (navigator.onLine === false) return Promise.resolve(saveFailed(owner.temporary ? { offline: true } : null));
      var p = knownConceptIds().then(function (known) {
        if (!owner.active()) return false;
        return BK.api.post('/api/3/komens/concept', body, { pid: owner.pid }).then(function (r) {
          if (!owner.active()) return false;
          var d = r.data;
          var idv = typeof d === 'number' ? d : (typeof d === 'string' && /^\d+$/.test(d) ? +d : (d && /^\d+$/.test(String(d.Message || '')) ? +d.Message : null));
          var after = idv !== null ? Promise.resolve(idv) : (hasId() ? Promise.resolve(S.conceptId) : resolveId(known, body));
          return after.then(function (cid) {
            if (!owner.active()) return false;
            if (cid != null) S.conceptId = cid;
            if (S.localId) {
              removeQueued(owner, S.localId);
              S.localId = null;
            }
            needsReview = false;
            unresolved = !hasId();
            if (!finish()) return false;
            statusEl.textContent = t('Uloženo') + ' ' + u.fmtTime(new Date());
            if (!silent) BK.ui.toast(t('Zpráva uložena do konceptů'));
            return true;
          });
        }, saveFailed);
      }).catch(function (e) {
        if (owner.active()) BK.ui.toast(BK.ui.errorText(e));
        return false;
      }).finally(function () { if (owner.active()) setSaving(null); });
      setSaving(p);
      return p;
    }

    function validate() {
      var ok = true;
      var first = null;
      function bad(fn, el2) { ok = false; fn(); if (!first) first = el2; }
      var ty = curType();
      var rt = curRtype();
      form.querySelectorAll('.k-ferr').forEach(function (x) { x.textContent = ''; });
      if (!ty) { BK.ui.toast(t('K tomuto typu zpráv vám škola neudělila přístup')); return false; }
      if (rt && rt.TypeOfSelection !== 'ZERO' && !S.recips.length) bad(function () { setErr('recips', 'Není vybraný příjemce'); }, form.querySelector('[data-sec=recips]'));
      if (ty.HasTitle && !S.title.trim()) bad(function () { titleField.setError(t('Vyplňtě prosím titulek')); }, titleField.el);
      if (isRating() && !S.rating) bad(function () { setErr('rating', 'Zvolte typ hodnocení'); }, form.querySelector('[data-sec=rating]'));
      var dateError = apologyError();
      if (hasLifetime() && S.lifetime === 'Validity' && (!S.dateFrom || !S.dateTo || S.dateTo < S.dateFrom)) dateError = 'Zvolte správné datum omluvy';
      if (dateError) bad(function () { setErr('dates', dateError); }, form.querySelector('[data-sec=dates]'));
      if (!editorToHtml(editor)) bad(function () {
        editorErr.textContent = t('Zpráva nesmí být prázdná');
        editor.classList.add('err');
        editor.setAttribute('aria-invalid', 'true');
      }, editor);
      if (S.atts.some(function (a) { return a.status !== 'done'; })) {
        ok = false;
        BK.ui.toast(t('Jedna nebo více příloh není správně nahrána. Před odeslání zprávy se ujistěte, že jsou přílohy nahrány. '));
      }
      if (first && first.scrollIntoView) first.scrollIntoView({ block: 'center' });
      return ok;
    }
    function setErr(sec, msg) {
      var e = form.querySelector('[data-err=' + sec + ']');
      if (e) e.textContent = t(msg);
    }

    function summary() {
      var ty = curType();
      var rt = curRtype();
      var rows = [];
      if (mode === 'edit') {
        rows.push(['Úprava zprávy', S.title]);
        if (hasLifetime()) rows.push(['Životnost', S.lifetime === 'Validity' ? u.fmtDate(S.dateFrom) + ' - ' + u.fmtDate(S.dateTo) : t('Do zrušení')]);
        return rows;
      }
      rows.push(['Typ zprávy', ty ? ty.Name : '']);
      if (isApology()) {
        var st = ((BK.user.data && BK.user.data.Students) || []).map(function (x) { return x && x.FullName; }).filter(Boolean);
        if (st.length > 1) rows.push(['Žáci', h('span', { class: 'k-kvlines' }, st.map(function (n) { return h('span', null, n); }))]);
        else rows.push(['Žák', st[0] || (BK.profile && BK.profile.name) || '']);
        var d = datesPayload();
        rows.push(['Omluvenka na', t(RANGE_LABEL[S.range])]);
        rows.push(['Od', u.fmtDay(S.dateFrom) + (S.range === 'wholeDay' ? '' : ' ' + u.fmtTime(d[0] ? d[0].slice(11, 16) : ''))]);
        rows.push(['Do', u.fmtDay(S.dateTo) + (S.range === 'wholeDay' ? '' : ' ' + u.fmtTime(d[1] ? d[1].slice(11, 16) : ''))]);
      }
      rows.push(['Komu', rt && rt.TypeOfSelection === 'ZERO' ? rt.Name : (rt ? rt.Name + ': ' : '') + S.recips.map(recipName).join(', ')]);
      if (ty && ty.HasTitle) rows.push(['Titulek', S.title]);
      if (isRating() && S.rating) rows.push(['Hodnocení', S.rating.Type + ' (' + (S.rating.Scale > 0 ? '+' : '') + S.rating.Scale + ')']);
      if (hasLifetime()) rows.push(['Životnost', S.lifetime === 'Validity' ? u.fmtDate(S.dateFrom) + ' - ' + u.fmtDate(S.dateTo) : t('Do zrušení')]);
      var copies = [];
      if (S.flags.CopyForClassTeacher) copies.push(t('třídní učitel'));
      if (S.flags.CopyForParent) copies.push(t('rodič'));
      if (S.flags.CopyForStudent) copies.push(t('žák'));
      if (S.flags.CopyForDirector && dirCopyOk()) copies.push(t('ředitelství'));
      if (copies.length) rows.push(['Kopie', copies.join(', ')]);
      if (S.flags.RequireConfirmation) rows.push(['S potvrzením', t('Ano')]);
      if (S.flags.EmailNotification) rows.push(['E-mail', t('Ano')]);
      if (S.asDirector) rows.push(['Odeslat jako ředitel', t('Ano')]);
      var n = S.atts.filter(function (a) { return a.status === 'done'; }).length;
      rows.push(['Přílohy', String(n)]);
      rows.push(['Text', oneLine(editorToHtml(editor)).slice(0, 140)]);
      return rows;
    }

    function send() {
      if (sending || leaving || !owner.active()) return;
      if (saving) { saving.then(send); return; }
      if (!canSend()) { BK.ui.toast(t('Nemáte oprávnění odesílat zprávy. Koncept můžete dále upravovat a uložit.')); return; }
      if (!validate()) return;
      sending = true;
      var edit = mode === 'edit';
      var payload = edit ? updateMessage() : createMessage(false);
      var title = edit ? 'Uložit úpravu zprávy?' : isApology() ? 'Odeslat omluvenku?' : 'Odeslat zprávu?';
      var version = revision;
      if (!edit && BK.mod('undoSend')) needsReview = true;
      confirmMessage(owner, payload, title, summary(), function () {
        return !leaving && version === revision && (mode !== 'reply' || boxAllowed(query.box || 'prijate'));
      }, S.editId).then(function (res) {
        if (!owner.active()) return;
        sending = false;
        if (!res) return;
        if (!owner.temporary && canDirector()) BK.setSetting(directorKey, !!S.asDirector);
        dirty = false;
        leaving = true;
        clearLocal();
        if (S.localId) removeQueued(owner, S.localId);
        if (hasId()) {
          var cid = S.conceptId;
          BK.api.fetch(BK.Q.komensConcepts, { pid: owner.pid }).then(function (r) {
            if (owner.owns() && messagesOf(r.data).some(function (c) { return String(c.Id) === String(cid); })) {
              return BK.api.del('/api/3/komens/concept/' + u.enc(cid), { pid: owner.pid });
            }
          }).catch(function (err) { if (owner.owns()) BK.ui.toast(BK.ui.errorText(err)); });
        }
        syncUnreadBadges();
        BK.back();
      });
    }

    function deleteConceptHere() {
      if (sending || leaving || !owner.active()) return;
      if (saving) { saving.then(deleteConceptHere); return; }
      BK.ui.dialog({ title: 'Smazat koncept?', body: 'Koncept bude trvale odstraněn.', actions: [{ label: 'Ne', value: false }, { label: 'Ano', value: true }] }).then(function (yes) {
        if (!yes || !owner.active()) return;
        function done() {
          if (S.localId) removeQueued(owner, S.localId);
          dirty = false;
          leaving = true;
          clearLocal();
          BK.back();
        }
        if (!hasId()) { done(); return; }
        BK.api.del('/api/3/komens/concept/' + u.enc(S.conceptId), { pid: owner.pid }).then(function () {
          if (!owner.active()) return;
          BK.ui.toast(t('Koncept byl smazán'));
          syncUnreadBadges();
          done();
        }, function (e) { if (owner.active()) BK.ui.toast(BK.ui.errorText(e)); });
      });
    }

    async function uploadOne(item, accept) {
      if (!owner.active()) return;
      if (privateNote) {
        var yes = await BK.ui.dialog({ title: 'Přiložit soubor', body: 'Škola obdrží vybranou přílohu hned, ještě před odesláním zprávy.',
          actions: [{ label: 'Zrušit', value: false }, { label: 'Přiložit soubor', value: true, kind: 'primary' }] });
        if (!owner.active() || leaving) return;
        if (!yes) {
          if (item.status === 'up') S.atts = S.atts.filter(function (a) { return a !== item; });
          return;
        }
      }
      item.status = 'up';
      item.accept = accept || '*/*';
      renderAtts();
      BK.native.pickAndUpload(ATT_PATH, item.accept, owner.pid).then(function (r) {
        if (!owner.active()) return;
        if (r.cancelled || r.error === 'cancelled') {
          S.atts = S.atts.filter(function (a) { return a !== item; });
          renderAtts();
          return;
        }
        var idv = null;
        if (r.ok) {
          try { idv = JSON.parse(r.body); } catch (e) { idv = r.body; }
          if (idv && typeof idv === 'object') idv = idv.Id || idv.Message || null;
        }
        item.name = r.name || item.name;
        item.size = r.size || 0;
        if (r.ok && idv) {
          item.id = String(idv);
          item.status = 'done';
          touch();
        } else {
          item.status = 'fail';
          item.error = BK.fileError(r);
        }
        renderAtts();
      }, function (e) {
        if (!owner.active()) return;
        item.status = 'fail';
        item.error = BK.fileError(e);
        renderAtts();
      });
    }

    function sec(name) {
      if (!secs[name]) secs[name] = h('div', { class: 'k-sec', 'data-sec': name });
      return secs[name];
    }
    function errEl(name) { return h('div', { class: 'field-msg err k-ferr', role: 'alert', 'data-err': name }); }

    function surnameKey(r) { return String(r.Name || r.DisplayName || '').replace(/^[^:]*:\s*/, ''); }
    function sortedRecips(rt) {
      return (rt.Recipients || []).slice().sort(function (a, b) {
        return surnameKey(a).localeCompare(surnameKey(b), 'cs') || String(a.DisplayName || '').localeCompare(String(b.DisplayName || ''), 'cs');
      });
    }
    function openRecipPicker() {
      var rt = curRtype();
      if (!rt) return;
      var multi = rt.TypeOfSelection === 'MULTI';
      var picked = new Set(S.recips);
      var listBox = h('div', { class: 'pick-list k-rpick no-swipe' });
      var recipients = sortedRecips(rt);
      var visible = recipients;
      var allVisible;
      var head = multi && recipients.length ? h('button', { type: 'button', class: 'btn tertiary s', onclick: function () {
        visible.forEach(function (r, i) {
          if (allVisible) picked.delete(r.Code);
          else picked.add(r.Code);
          mark(listBox.children[i], !allVisible);
        });
        updateHead();
      } }) : null;
      var ok = BK.ui.button({ label: 'Ok', kind: 'primary', size: 'l', block: true, onClick: function () {
        s.close();
        if (!owner.active() || curRtype() !== rt || (picked.size === S.recips.length && S.recips.every(function (c) { return picked.has(c); }))) return;
        S.recips = Array.from(picked);
        touch();
        renderRecips(true);
      } });
      var count = h('span', { class: 'k-picked', 'aria-live': 'polite' });
      if (multi) ok.appendChild(count);
      function updateHead() {
        if (!head) return;
        allVisible = visible.length > 0 && visible.every(function (r) { return picked.has(r.Code); });
        head.disabled = !visible.length;
        head.textContent = t(allVisible ? 'Zrušit výběr' : 'Vybrat vše') + ' (' + visible.length + ')';
        count.textContent = '(' + picked.size + ')';
      }
      function mark(row, on) {
        row.setAttribute('aria-pressed', String(on));
        row.classList.toggle('active', on);
      }
      function drawList() {
        listBox.textContent = '';
        updateHead();
        visible.forEach(function (r) {
          var row = BK.ui.row({
            lead: h('span', { class: 'k-mark' + (multi ? ' box' : ' radio') }, BK.ui.icon('check', 14)),
            title: r.DisplayName || r.Name || String(r.Code),
            meta: r.Abbreviation || null,
            chevron: false,
            onClick: function () {
              if (multi) {
                if (!picked.delete(r.Code)) picked.add(r.Code);
                updateHead();
              } else {
                var old = listBox.querySelector('.row.active');
                if (old) mark(old, false);
                picked.clear();
                picked.add(r.Code);
              }
              mark(row, picked.has(r.Code));
            }
          });
          mark(row, picked.has(r.Code));
          listBox.appendChild(row);
        });
        if (!visible.length) listBox.appendChild(h('p', { class: 'sheet-text muted', role: 'status' }, t('Nic nenalezeno')));
      }
      var sf = BK.ui.field({ label: 'Vyhledat', type: 'search', onInput: function (v) {
        var qs = u.fold(v.trim());
        visible = qs ? recipients.filter(function (r) {
          return u.fold([r.DisplayName, r.Name, r.Abbreviation].join(' ')).includes(qs);
        }) : recipients;
        drawList();
        s.body.scrollTop = 0;
        if (s.el && s.el.scrollTop > sf.el.offsetTop) s.el.scrollTop = sf.el.offsetTop;
      } });
      drawList();
      var s = BK.ui.sheet({
        title: 'Vložte příjemce',
        headAction: head,
        cls: 'k-rsheet',
        content: [sf.el, listBox],
        actions: [
          ok,
          BK.ui.button({ label: 'Zrušit', kind: 'tertiary', onClick: function () { s.close(); } })
        ]
      });
    }

    function openRatingPicker() {
      function item(r) {
        var on = S.rating && S.rating.Type === r.Type && S.rating.Id === r.Id && S.rating.Scale === r.Scale;
        var look = typeLook({ Type: 'HODNOCENI', Scale: r.Scale });
        return BK.ui.row({
          lead: h('span', { class: 'k-who-ic', style: { color: 'var(' + look.color + ')' } }, BK.ui.icon(look.icon, 22)),
          title: r.Id === null ? t(r.Type) : r.Type,
          meta: r.Note || null,
          active: on,
          trailing: on ? BK.ui.icon('check', 20, 'pick-check') : h('span'),
          onClick: function () {
            S.rating = r;
            if (r.Note && !editorToHtml(editor)) {
              editor.textContent = r.Note;
            }
            s.close();
            touch();
            refresh();
          }
        });
      }
      var content = [h('div', { class: 'pick-list' }, BUILTIN_RATINGS.map(item))];
      if (templates && templates.length) {
        content.push(h('div', { class: 'k-sep label' }, t('Předdefinované hodnocení')), h('div', { class: 'pick-list' }, templates.map(item)));
      }
      var s = BK.ui.sheet({ title: 'Hodnocení', content: content });
    }

    function renderType() {
      var box = sec('type');
      box.textContent = '';
      if (mode === 'edit') return;
      if (S.types.length > 1 && mode !== 'reply') {
        box.appendChild(BK.ui.select({
          label: 'Typ zprávy', value: S.type,
          options: S.types.map(function (x) { return { value: x.Abbreviation, label: x.Name }; }),
          onChange: function (v) { if (v !== S.type) { pickType(v); touch(); refresh(); } }
        }).el);
      }
    }
    function renderRecips(changed, focusIndex) {
      var box = sec('recips');
      box.textContent = '';
      if (mode === 'edit') return;
      var ty = curType();
      if (!ty) return;
      var list = ty.RecipientsTypes || [];
      if (list.length > 1) {
        box.appendChild(BK.ui.select({
          label: 'Typ příjemce', value: S.rtype,
          options: list.map(function (r) { return { value: r.Code, label: r.Name }; }),
          onChange: function (v) {
            if (v === S.rtype) return;
            S.recips = [];
            pickRtype(v);
            touch();
            renderRecips(true);
            renderFlags();
          }
        }).el);
      }
      var rt = curRtype();
      if (!rt) return;
      var chips = h('div', { class: 'k-chips' + (changed ? ' bk-reveal' : '') });
      if (rt.TypeOfSelection === 'ZERO') chips.appendChild(h('span', { class: 'chip on k-fixed' }, rt.Name));
      else {
        S.recips.forEach(function (c, i) {
          var name = recipName(c);
          chips.appendChild(h('span', { class: 'chip on removable' }, h('span', null, name),
            h('button', { type: 'button', class: 'chip-x', 'aria-label': t('Odebrat příjemce') + ': ' + name, onclick: function () {
              S.recips.splice(i, 1);
              touch();
              renderRecips(false, i);
            } }, BK.ui.icon('x', 18))));
        });
        if (rt.TypeOfSelection === 'MULTI' || !S.recips.length || (rt.Recipients || []).length > 1) {
          chips.appendChild(BK.ui.chip({ label: S.recips.length && rt.TypeOfSelection === 'ONE' ? 'Změnit' : 'Přidat', icon: S.recips.length && rt.TypeOfSelection === 'ONE' ? 'switch-horizontal' : 'plus', onClick: openRecipPicker }));
        }
      }
      var label = h('div', { class: 'k-flabel' }, t(modern ? 'Komu:' : 'Příjemce'),
        list.length <= 1 && rt.Name && !(modern && rt.TypeOfSelection === 'ZERO') ? h('span', { class: 'k-rtname' }, rt.Name) : null);
      if (modern) app(box, h('div', { class: 'k-address' }, label, chips), errEl('recips'));
      else app(box, label, chips, errEl('recips'));
      if (changed !== undefined) {
        var buttons = chips.querySelectorAll('button');
        var focus = buttons[Math.min(changed ? S.recips.length : focusIndex, buttons.length - 1)];
        if (focus) focus.focus({ preventScroll: true });
      }
    }
    function renderTitle() {
      var ty = curType();
      titleField.el.hidden = !(mode === 'edit' || (ty && ty.HasTitle));
    }
    function renderRating() {
      var box = sec('rating');
      box.textContent = '';
      if (!isRating()) return;
      var r = S.rating;
      var look = r ? typeLook({ Type: 'HODNOCENI', Scale: r.Scale }) : null;
      app(box, h('button', { type: 'button', class: 'select', onclick: openRatingPicker },
        h('span', { class: 'select-label' }, t('Hodnocení')),
        h('span', { class: 'select-val' + (r ? '' : ' ph') }, r ? (r.Id === null ? t(r.Type) : r.Type) : t('Zvolte typ hodnocení')),
        look ? h('span', { class: 'k-rate-ic', style: { color: 'var(' + look.color + ')' } }, BK.ui.icon(look.icon, 20)) : null,
        BK.ui.icon('chevron-down', 20, 'chev')), errEl('rating'));
    }
    function dateRow(withLabelOd, withLabelDo) {
      var od = BK.ui.dateField({ label: withLabelOd, value: S.dateFrom, onChange: function (v) {
        S.dateFrom = v;
        if (S.dateTo < v) S.dateTo = v;
        touch();
        renderDates();
      } });
      var dd = BK.ui.dateField({ label: withLabelDo, value: S.dateTo, min: S.dateFrom, onChange: function (v) { S.dateTo = v; touch(); renderDates(); } });
      return h('div', { class: 'k-two' }, od.el, dd.el);
    }
    function writerRole() {
      if ((!window.Android && !BK.ios) || !enabled('excuseWriter') || owner.temporary || !BK.user.data ||
          (!BK.user.data.UserType && !BK.profile.userType)) return '';
      var role = BK.user.role();
      if (localOnly) return role === 'student' ? role : '';
      if (S.asDirector || !canSend() || !isApology() || (mode !== 'new' && mode !== 'concept')) return '';
      return role === 'parent' || role === 'student' ? role : '';
    }

    async function openWriter() {
      if (loadingWriter || !owner.active() || sending || leaving) return;
      var role = writerRole();
      if (!role) return;
      var issue = apologyError();
      setErr('dates', issue);
      if (issue) { BK.ui.toast(t(issue)); return; }
      var version = revision;
      function current() {
        return owner.active() && !leaving && !sending && revision === version && writerRole() === role;
      }
      loadingWriter = true;
      var config = await BK.native.excuseWriter('status', owner.pid, {}).catch(function () { return null; });
      loadingWriter = false;
      if (!current()) return;
      var connected = config && config.ok && config.baseUrl;

      var dates = datesPayload();
      var allDay = S.range === 'wholeDay';
      var from = dates[0].slice(0, allDay ? 10 : 16);
      var to = dates[1].slice(0, allDay ? 10 : 16);
      function lesson(date, id) {
        if (S.range !== 'timetableHour') return '';
        var match = /^\s*(\d{1,2})\.?\s*$/.exec(hourById(date, id).Caption);
        return match ? match[1] : '';
      }
      var first = lesson(S.dateFrom, S.hourFrom);
      var last = lesson(S.dateTo, S.hourTo);
      if (!first || !last) first = last = '';
      var period = u.fmtDate(from);
      if (S.dateFrom !== S.dateTo) period += ' - ' + u.fmtDate(to);
      var hours = allDay ? t(RANGE_LABEL.wholeDay) : from.slice(11) + ' - ' + to.slice(11);
      if (first && last) hours = t(RANGE_LABEL.timetableHour) + ' ' + first + (first === last ? '' : ' - ' + last) + ' · ' + hours;
      var who = role === 'parent' && BK.ui.select({ label: 'Koho omlouvám', value: 'child', options: [
        { value: 'child', label: 'Své dítě' }, { value: 'daughter', label: 'Svou dceru' }, { value: 'son', label: 'Svého syna' }
      ] });
      var customLanguage = BK.ui.field({ label: 'Jiný jazyk', maxlength: 50, counter: false, spellcheck: false });
      var other = BK.ui.field({ label: 'Jiný důvod', type: 'textarea', rows: 2, maxlength: 300, spellcheck: false,
        helper: 'Napište důvod v jazyce omluvenky. Baka ho nepřekládá.' });
      customLanguage.el.hidden = other.el.hidden = true;
      var languages = Object.keys(noteLanguages).map(function (k) { return { value: k, label: noteLanguages[k].label }; });
      if (connected) languages.push({ value: 'other', label: 'Jiný jazyk' });
      var language = BK.ui.select({ label: 'Jazyk omluvenky', value: 'Czech', options: languages, onChange: function (v) {
        customLanguage.el.hidden = v !== 'other';
        local.hidden = v === 'other';
        error.textContent = '';
      } });
      var options = [
        { value: 'Illness', label: 'Nemoc' }, { value: 'Medical appointment', label: 'Návštěva lékaře' },
        { value: 'Family reasons', label: 'Rodinné důvody' }, { value: 'Transport delay', label: 'Zpoždění spoje' },
        { value: 'other', label: 'Jiný důvod' }
      ];
      var reason = BK.ui.select({ label: 'Důvod', placeholder: 'Vyberte důvod', options: options,
        onChange: function (v) { other.el.hidden = v !== 'other'; error.textContent = ''; } });
      var details = h('div', { class: 'stack k-note-fields', tabindex: '-1' }, who ? who.el : h('div', { class: 'k-flabel' }, t('Omlouvám se za sebe')),
        language.el, customLanguage.el, reason.el, other.el);
      var draft = BK.ui.field({ label: 'Text omluvenky', type: 'textarea', rows: 8, spellcheck: false });
      var preview = h('div', { class: 'stack k-preview', tabindex: '-1', hidden: true }, draft.el,
        h('p', { class: 'sheet-text' }, t(localOnly ? 'Podržením textu ho můžete zkopírovat. Po zavření se návrh zahodí.' : 'Zkontrolujte údaje a upravte text. Vložením zprávu neodešlete.')));
      var error = h('div', { class: 'k-err', role: 'alert' });
      var local = BK.ui.button({ label: 'Vytvořit v zařízení', size: 'l', onClick: function () { return generateDraft(false); } });
      var ai = connected ? BK.ui.button({ label: 'Použít moji AI', kind: 'secondary', onClick: function () { return generateDraft(true); } }) : null;
      var insert = BK.ui.button({ label: localOnly ? 'Zavřít návrh' : 'Vložit návrh', size: 'l',
        onClick: localOnly ? function () { sheet.close(); } : useDraft });
      var back = BK.ui.button({ label: 'Upravit zadání', kind: 'tertiary', onClick: function () { review(false); } });
      var cancel = BK.ui.button({ label: 'Zrušit', kind: 'tertiary', onClick: function () { sheet.close(); } });
      insert.hidden = back.hidden = true;
      var sheet = BK.ui.sheet({ title: 'Návrh omluvenky', cls: 'k-writer-sheet',
        content: h('div', { class: 'stack' },
          h('div', { class: 'k-range' }, h('div', { class: 'k-range-h' }, BK.ui.icon('calendar-event', 18), period),
            h('span', { class: 'k-range-v' }, hours)), details, preview, error,
          h('div', { class: 'k-actions' }, local, ai, insert, back, cancel)) });

      function review(show) {
        details.hidden = cancel.hidden = show;
        local.hidden = show || language.value() === 'other';
        if (ai) ai.hidden = show;
        preview.hidden = insert.hidden = back.hidden = !show;
        var panel = show ? preview : details;
        panel.classList.add(show ? 'bk-next' : 'bk-prev');
        panel.focus({ preventScroll: true });
        sheet.body.scrollTop = 0;
        if (sheet.el) sheet.el.scrollTop = 0;
      }
      function fill(template, lang, subject, why) {
        var locale = noteLanguages[lang] && noteLanguages[lang].locale;
        var fmt = locale && new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
        function date(s) { return fmt ? fmt.format(new Date(s.slice(0, 10) + 'T00:00:00Z')) : s.slice(0, 10); }
        var span = date(from);
        if (!allDay) span += ' ' + from.slice(11);
        if (S.dateFrom !== S.dateTo) span += ' - ' + date(to);
        if (!allDay) span += (S.dateFrom === S.dateTo ? ' - ' : ' ') + to.slice(11);
        if (first) span += '\n' + template.lessons + ': ' + first + (first === last ? '' : '–' + last);
        var index = options.findIndex(function (o) { return o.value === reason.value(); });
        var values = { who: template[subject], period: span, reason: reason.value() === 'other' ? why : template.reasons[index] };
        draft.value(template.note.replace(/\{(who|period|reason)\}/g, function (_, field) { return values[field]; }));
        review(true);
      }
      async function generateDraft(remote) {
        var action = remote ? ai : local;
        if (!current() || sheet.closed || !action || action.disabled || action.hidden) return;
        error.textContent = '';
        var lang = language.value() === 'other' ? customLanguage.value().trim() : language.value();
        if (!lang) { customLanguage.setError(t('Zadejte jazyk.')); customLanguage.focus(); return; }
        if (!reason.value()) { error.textContent = t('Vyberte důvod'); reason.el.focus(); return; }
        var why = reason.value() === 'other' ? other.value().trim() : reason.value();
        if (!why) { other.setError(t('Uveďte důvod absence.')); other.focus(); return; }
        var subject = who ? who.value() : 'self';
        if (!remote) return fill(noteLanguages[lang], lang, subject, why);
        var voice = { self: 'Omlouvám se za sebe', child: 'Své dítě', daughter: 'Svou dceru', son: 'Svého syna' };
        details.inert = ai.disabled = local.disabled = true;
        var consent = await BK.ui.dialog({
          title: 'Použít AI pro tuto omluvenku?',
          body: t('Na {host} odešleme jazyk ({lang}) a volbu „{who}“. Datum, hodiny, důvod ani text zprávy AI nedostane.',
            { host: new URL(config.baseUrl).host, lang: lang, who: t(voice[subject]) }),
          actions: [{ label: 'Zrušit', value: false }, { label: 'Použít moji AI', value: true, kind: 'primary' }]
        });
        if (sheet.closed) return;
        if (!current()) { sheet.close(); return; }
        if (!consent) { details.inert = ai.disabled = local.disabled = false; return; }
        ai.classList.add('busy');
        ai.setAttribute('aria-busy', 'true');
        var result = await BK.native.excuseWriter('generate', owner.pid, {
          baseUrl: config.baseUrl, model: config.model, subject: subject, language: lang, consent: true
        }).catch(function () { return null; });
        if (sheet.closed) return;
        if (!current()) { sheet.close(); return; }
        details.inert = ai.disabled = local.disabled = false;
        ai.classList.remove('busy');
        ai.setAttribute('aria-busy', 'false');
        if (!result || !result.ok) {
          var errors = {
            auth: 'Přihlaste se znovu nebo zkontrolujte klíč API v nastavení omluvenek.',
            limit: 'Poskytovatel AI hlásí překročení limitu. Zkuste to později.',
            network: 'Poskytovatel AI není dostupný. Zkontrolujte připojení.',
            invalid_input: 'Zkontrolujte jazyk, důvod a rozsah omluvenky.'
          };
          error.textContent = t((result && errors[result.error]) || 'Návrh se nepodařilo vytvořit. Zkontrolujte poskytovatele a model.');
          error.scrollIntoView({ block: 'nearest' });
          return;
        }
        fill(result, lang, subject, why);
      }
      async function useDraft() {
        if (sheet.closed || !current() || insert.hidden) return;
        var text = draft.value().trim();
        if (!text) { draft.setError(t('Zpráva nesmí být prázdná')); draft.focus(); return; }
        if (editorToHtml(editor)) {
          var replace = await BK.ui.dialog({ title: 'Nahradit rozepsaný text?', actions: [
            { label: 'Zrušit', value: false }, { label: 'Nahradit', value: true, kind: 'primary' }
          ] });
          if (!replace || sheet.closed || !current()) return;
        }
        editor.innerText = text;
        editor.dispatchEvent(new Event('input'));
        sheet.close();
        editor.scrollIntoView({ block: 'center' });
      }
    }

    function renderDates() {
      var box = sec('dates');
      box.textContent = '';
      if (isApology()) {
        var opts = rangeOptions();
        periodFields = h('div', { class: 'k-period' });
        var seg = BK.ui.segmented({ items: opts.map(function (o) { return { id: o, label: RANGE_LABEL[o] }; }), value: S.range, onChange: function (v) {
          S.range = v;
          touch();
          renderPeriod(periodFields, opts, true);
        } });
        seg.el.setAttribute('aria-label', t('Omluvenka na'));
        app(box, h('div', { class: 'k-flabel' }, t('Omluvenka na')), seg.el, dateRow('Od', 'Do'), periodFields);
        renderPeriod(periodFields, opts);
      } else if (hasLifetime()) {
        var dates = dateRow('Od', 'Do');
        dates.hidden = S.lifetime !== 'Validity';
        var lseg = BK.ui.segmented({ items: [{ id: 'ToRemoval', label: 'Do zrušení' }, { id: 'Validity', label: 'Od - Do' }], value: S.lifetime, onChange: function (v) {
          S.lifetime = v;
          touch();
          dates.hidden = v !== 'Validity';
          dates.classList.add('bk-reveal');
          setErr('dates', '');
        } });
        lseg.el.setAttribute('aria-label', t('Životnost'));
        app(box, h('div', { class: 'k-flabel' }, t('Životnost')), lseg.el, dates, errEl('dates'));
      }
    }
    function renderPeriod(box, opts, changed) {
      box.textContent = '';
      var cls = changed ? 'k-two bk-reveal' : 'k-two';
      if (S.range === 'concreteTime') {
        var tf = BK.ui.field({ label: 'Čas od', type: 'time', value: S.timeFrom, onInput: function (v) { S.timeFrom = v; touch(); } });
        var tt = BK.ui.field({ label: 'Čas do', type: 'time', value: S.timeTo, onInput: function (v) { S.timeTo = v; touch(); } });
        box.appendChild(h('div', { class: cls }, tf.el, tt.el));
      }
      var err = errEl('dates');
      if (!opts.includes(S.range)) err.textContent = t('Zkontrolujte rozsah omluvenky a vyberte hodiny.');
      else if (S.range === 'timetableHour') {
        var hf = hoursFor(S.dateFrom);
        var ht = hoursFor(S.dateTo);
        if (!hf || !ht) box.appendChild(h('div', { class: 'label k-loading', role: 'status' }, t('Načítám rozvrh...')));
        else if (!hf.length || !ht.length) {
          err.textContent = t('Zkontrolujte rozsah omluvenky a vyberte hodiny.');
          box.appendChild(BK.ui.button({ label: 'Zkusit znovu', kind: 'secondary', onClick: function () { lessonCache = {}; renderPeriod(box, opts); } }));
        } else {
          if (restoreHours) {
            S.hourFrom = matchingHour(hf, 'BeginTime', S.timeFrom);
            S.hourTo = matchingHour(ht, 'EndTime', S.timeTo);
            restoreHours = false;
          }
          var opt = function (list) { return list.map(function (x) { return { value: String(x.Id), label: x.Caption + ' (' + x.BeginTime + '-' + x.EndTime + ')' }; }); };
          box.appendChild(h('div', { class: cls },
            BK.ui.select({ label: 'Hodina od', placeholder: 'Vyberte hodinu', value: S.hourFrom, options: opt(hf), onChange: function (v) { S.hourFrom = v; touch(); setErr('dates', apologyError()); } }).el,
            BK.ui.select({ label: 'Hodina do', placeholder: 'Vyberte hodinu', value: S.hourTo, options: opt(ht), onChange: function (v) { S.hourTo = v; touch(); setErr('dates', apologyError()); } }).el));
          var issue = apologyError();
          if (issue) err.textContent = t(issue);
        }
      }
      box.appendChild(err);
      if (writerRole()) box.appendChild(BK.ui.button({ label: 'Návrh omluvenky', kind: modern && localOnly ? 'primary' : 'secondary', icon: 'pencil', onClick: openWriter }));
    }
    function renderFlags() {
      var box = sec('flags');
      box.textContent = '';
      var ty = curType();
      var rt = curRtype();
      var items = [];
      var option = modern ? BK.ui.toggle : BK.ui.checkbox;
      function cb(label, k) {
        items.push(option({ label: label, checked: !!S.flags[k], onChange: function (v) { S.flags[k] = v; touch(); } }).el);
      }
      if (mode === 'edit') {
        if (ty && ty.ShowEmailNotification) cb('Upozornit přijemce emailem', 'EmailNotification');
      } else {
        if (ty && ty.ShowConfirmation) cb('S potvrzením', 'RequireConfirmation');
        if (ty && ty.ShowEmailNotification) cb('Upozornit přijemce emailem', 'EmailNotification');
        if (rt && rt.ShowCopyForClassTeacher) cb('Kopie třídnímu učiteli', 'CopyForClassTeacher');
        if (rt && rt.ShowCopyForParent) cb('Kopie rodiči žáka', 'CopyForParent');
        if (rt && rt.ShowCopyForStudent) cb('Kopie žákovi', 'CopyForStudent');
        if (dirCopyOk()) cb('Kopie ředitelství', 'CopyForDirector');
        if (canDirector()) {
          items.push(option({ label: 'Odeslat jako ředitel', checked: S.asDirector, onChange: function (v) {
            S.asDirector = v;
            touch();
            loadTypes(true);
          } }).el);
        }
      }
      if (items.length) box.appendChild(h('div', { class: 'k-flags' }, items));
    }
    function renderAtts() {
      var box = sec('atts');
      box.textContent = '';
      var allowed = uploadAllowed();
      if (!allowed && !S.atts.length) return;
      var head = h('div', { class: 'k-flabel' }, S.atts.length ? t('Příloha ({n})', { n: S.atts.length }) : t('Příloha'));
      var list = h('div', { class: 'k-upl' });
      if (!modern && !S.atts.length) list.appendChild(h('div', { class: 'label' }, t('Žádná příloha')));
      S.atts.forEach(function (a) {
        var state = a.status === 'up' ? t('Připravuje se nahrání...') : a.status === 'fail' ? a.error || t('Nahrání souboru selhalo') : u.fileSize(a.size);
        list.appendChild(h('div', { class: 'k-uitem ' + a.status },
          h('span', { class: 'k-attic' }, a.status === 'up' ? h('span', { class: 'k-spin on' }) : BK.ui.icon(a.status === 'fail' ? 'alert-triangle' : fileIcon(a.mime, a.name), 20)),
          h('span', { class: 'k-attx' }, h('span', { class: 'k-attn' }, a.name || t('Příloha')), h('span', { class: 'label' + (a.status === 'fail' ? ' k-red' : '') }, state)),
          a.status !== 'up' ? h('div', { class: 'k-upload-actions' },
            a.status === 'fail' && allowed ? BK.ui.iconButton('refresh', 'Nahrát znovu', function () { uploadOne(a, a.accept); }) : null,
            BK.ui.iconButton('x', t('Odebrat') + ': ' + (a.name || t('Příloha')), function () {
              S.atts = S.atts.filter(function (x) { return x !== a; });
              touch();
              renderAtts();
            })) : null));
      });
      var btns = allowed ? h('div', { class: 'hrow k-uplbtns' },
        BK.ui.button({ label: 'Fotoaparát', kind: 'tertiary', size: 's', icon: 'camera', onClick: function () {
          var it = { name: '', status: 'up' };
          S.atts.push(it);
          uploadOne(it, 'camera');
        } }),
        BK.ui.button({ label: 'Přiložit soubor', kind: 'secondary', size: 's', icon: 'paperclip', onClick: function () {
          var it = { name: '', status: 'up' };
          S.atts.push(it);
          uploadOne(it, '*/*');
        } }),
        BK.ui.button({ label: 'Galerie obrázků', kind: 'tertiary', size: 's', icon: 'palette', onClick: function () {
          var it = { name: '', status: 'up' };
          S.atts.push(it);
          uploadOne(it, 'image/*');
        } })) : null;
      if (!modern || S.atts.length) app(box, head, list);
      app(box, btns);
    }
    function renderPrev() {
      var box = sec('prev');
      box.textContent = '';
      if (!S.prev || (mode !== 'reply' && mode !== 'forward')) return;
      app(box, h('div', { class: 'k-flabel' }, t('Předchozí zpráva')),
        h('div', { class: 'k-prevmsg' },
          h('div', { class: 'label' }, (S.prev.Sender && S.prev.Sender.Name || S.prev.RelevantName || '') + ' · ' + dt(S.prev.SentDate)),
          S.prev.Title ? h('div', { class: 'k-prevt' }, S.prev.Title) : null,
          bodyNode(S.prev.Text)));
    }

    function refresh() {
      if (localOnly) {
        if (!leaving && owner.active() && writerRole()) renderDates();
        return;
      }
      if (!S.types.length && mode !== 'edit') return;
      renderType();
      renderRecips();
      renderTitle();
      renderRating();
      renderDates();
      renderFlags();
      renderAtts();
      renderPrev();
    }

    var formatButtons = {};
    function syncFormat() {
      if (document.activeElement !== editor) return;
      for (var command in formatButtons) {
        formatButtons[command].setAttribute('aria-pressed', String(document.queryCommandState(command)));
      }
    }

    function toolbar() {
      function format(command, label, text) {
        var button = tb(null, label, function () {
          editor.focus();
          if (document.execCommand(command)) touch();
          syncFormat();
        }, text);
        button.setAttribute('aria-pressed', 'false');
        formatButtons[command] = button;
        return button;
      }
      function tb(icon, label, fn, text) {
        return h('button', { type: 'button', class: 'k-tb', 'aria-label': t(label), title: t(label), onmousedown: function (e) { e.preventDefault(); }, onclick: fn }, text ? h('span', { class: 'k-tbt' }, text) : BK.ui.icon(icon, 20));
      }
      function rememberSelection() {
        var sel = window.getSelection();
        var range = sel && sel.rangeCount && editor.contains(sel.anchorNode) ? sel.getRangeAt(0).cloneRange() : null;
        return function () {
          editor.focus();
          if (range) { sel.removeAllRanges(); sel.addRange(range); }
        };
      }
      function head(e) {
        e.preventDefault();
        var restoreSelection = rememberSelection();
        var s = BK.ui.sheet({ title: 'Nadpis', content: h('div', { class: 'pick-list' }, [['p', 'Aa', 'Běžný text'], ['h1', 'H1', 'Nadpis 1'], ['h2', 'H2', 'Nadpis 2'], ['h3', 'H3', 'Nadpis 3']].map(function (x) {
          return BK.ui.row({ lead: h('span', { class: 'k-tbt big' }, x[1]), title: t(x[2]), chevron: false, onClick: function () {
            s.close();
            restoreSelection();
            document.execCommand('formatBlock', false, '<' + x[0] + '>');
            touch();
          } });
        })) });
      }
      function color(e) {
        e.preventDefault();
        var restoreSelection = rememberSelection();
        var s = BK.ui.sheet({ title: 'Barva textu', content: h('div', { class: 'k-colors' }, COLORS.map(function (c) {
          return h('button', { type: 'button', class: 'k-color', style: { background: c }, 'aria-label': c, onclick: function () {
            s.close();
            restoreSelection();
            document.execCommand('foreColor', false, c);
            touch();
          } });
        }).concat([h('button', { type: 'button', class: 'k-color none', 'aria-label': t('Zrušit formátování'), onclick: function () {
          s.close();
          restoreSelection();
          document.execCommand('removeFormat');
          touch();
        } }, BK.ui.icon('x', 18))])) });
      }
      return h('div', { class: 'k-toolbar no-swipe', role: 'group', 'aria-label': t('Text zprávy') },
        tb(null, 'Nadpis', head, 'Aa'),
        format('bold', 'Tučně', 'B'),
        format('italic', 'Kurzíva', 'I'),
        format('underline', 'Podtržení', 'U'),
        tb('palette', 'Barva textu', color),
        templatesAllowed(owner) ? tb('file-description', 'Vložit šablonu', function () {
          var restoreSelection = rememberSelection();
          pickTemplate(owner, function (text) {
            if (leaving || sending) return;
            restoreSelection();
            needsReview = true;
            document.execCommand('insertText', false, text);
          });
        }) : null);
    }

    function buildForm() {
      form.textContent = '';
      titleField.value(S.title);
      editor.innerHTML = S.html || '';
      var replyInfo = mode === 'reply' && S.prev ? h('div', { class: 'k-replyinfo label' }, BK.ui.icon('send', 16), h('span', null, t('Odpověď na zprávu: {t}', { t: S.prev.Title || oneLine(S.prev.Text).slice(0, 60) }))) : null;
      var main = BK.ui.card(h('div', { class: 'stack' }, replyInfo, sec('type'), sec('recips'), titleField.el, sec('rating'), sec('dates')), { cls: 'k-fcard k-envelope' });
      var text = BK.ui.card(modern ? [editor, editorErr, toolbar()] : [h('div', { class: 'k-flabel' }, t('Text zprávy')), toolbar(), editor, editorErr], { cls: 'k-fcard k-textcard' });
      var opt = BK.ui.card(h('div', { class: 'stack' }, sec('flags'), sec('atts')), { cls: 'k-fcard k-optcard' });
      var prev = BK.ui.card(sec('prev'), { cls: 'k-fcard k-prevcard' });
      var buttons = h('div', { class: 'k-actions' },
        !modern && canSend() ? BK.ui.button({ label: mode === 'edit' ? 'Uložit' : 'Odeslat', kind: 'primary', size: 'l', block: true, icon: 'send', onClick: send }) : null,
        mode !== 'edit' ? (saveBtn = BK.ui.button({ label: 'Uložit koncept', kind: 'secondary', block: true, onClick: function () {
          if (!saving) saveConcept(false);
        } })) : null,
        h('div', { class: 'k-savedrow' }, statusEl));
      app(form, main, text, opt, prev, buttons);
      refresh();
      var a = [];
      if (mode === 'concept') a.push({ icon: 'trash', label: 'Smazat koncept', onClick: deleteConceptHere });
      if (canSend()) {
        var edit = mode === 'edit';
        var label = edit ? 'Uložit' : 'Odeslat';
        a.push(modern ? BK.ui.iconButton(edit ? 'check' : 'arrow-left', label, send, edit ? 'k-submit' : 'k-submit k-send') :
          { icon: 'send', label: label, onClick: send });
      }
      BK.ui.setActions(a);
      if (!opt.textContent.trim()) opt.hidden = true;
      new MutationObserver(function () { opt.hidden = !secs.flags.firstChild && !secs.atts.firstChild; prev.hidden = !secs.prev.firstChild; }).observe(opt, { childList: true, subtree: true });
      prev.hidden = !secs.prev.firstChild;
      opt.hidden = !secs.flags.firstChild && !secs.atts.firstChild;
    }

    function typesPath() {
      var dir = S.asDirector ? 'true' : 'false';
      if (mode === 'reply') return '/api/3/komens/message-types/reply/' + u.enc(query.id) + '?asDirector=' + dir;
      if (mode === 'edit') return '/api/3/komens/message-types/edit/' + u.enc(query.id);
      return '/api/3/komens/message-types?asDirector=' + dir;
    }
    function loadTypes(keep) {
      var path = typesPath();
      return getTypes(path, owner).then(function (r) {
        if (!owner.active() || path !== typesPath()) return;
        S.types = (r.data && r.data.MessageTypes) || [];
        var want = S.type;
        pickType(want, keep || mode === 'concept' || !!query.to);
        if (keep) refresh();
        return S.types;
      });
    }

    function conflictCheck(c) {
      var notes = [];
      if (c.MessageType && S.type !== String(c.MessageType).toUpperCase()) {
        var ty = curType();
        notes.push(t("Druh zprávy byl změněn na ''{n}''.", { n: ty ? ty.Name : '' }));
      }
      if (c.RecipientType && S.rtype !== c.RecipientType) notes.push(t('Skupina příjemců byla změněna.'));
      var lost = (c._recips || []).filter(function (x) { return S.recips.indexOf(x) < 0; }).length;
      if (lost && S.rtype === c.RecipientType) notes.push(t('Počet odebraných příjemců: {n}.', { n: lost }));
      if ((c.Attachments || []).length && !uploadAllowed()) {
        S.atts = [];
        notes.push(t('Přílohy byly odebrány (nahrávání není dostupné).'));
      }
      if (c.SendOptions && c.SendOptions.SendAsDirector && !canDirector()) notes.push(t('Zpráva nebude odeslána jako ředitel.'));
      if (!canSend()) notes.push(t('Nemáte oprávnění odesílat zprávy. Koncept můžete dále upravovat a uložit.'));
      if (notes.length) {
        BK.ui.dialog({ title: 'Koncept upraven', body: h('div', null, h('p', null, t('Některá nastavení uloženého konceptu byla změněna:')), h('ul', { class: 'k-notes' }, notes.map(function (n) { return h('li', null, n); }))) });
      }
    }

    function applyConcept(c) {
      S.conceptId = c.Id !== undefined ? c.Id : null;
      S.type = c.MessageType ? String(c.MessageType).toUpperCase() : null;
      S.rtype = c.RecipientType || null;
      c._recips = (c.Recipients || []).map(function (r) { return r.RecipientId; });
      if (!c._recips.length && c.RecipientId) c._recips = [c.RecipientId];
      S.recips = c._recips.slice();
      S.title = c.Title || '';
      S.html = c.Text ? BK.sanitize(c.Text) : '';
      if (c.LifeTime) S.lifetime = c.LifeTime;
      if (c.DateFrom || S.type === 'OMLUVENKA') S.dateFrom = u.dateOnly(c.DateFrom);
      if (c.DateTo || S.type === 'OMLUVENKA') S.dateTo = u.dateOnly(c.DateTo);
      if (S.type === 'OMLUVENKA') {
        S.timeFrom = hm(c.DateFrom);
        S.timeTo = hm(c.DateTo);
        if (S.timeFrom === '00:00' && S.timeTo === '00:00') S.range = 'wholeDay';
        else if (rangeOptions().includes('concreteTime')) S.range = 'concreteTime';
        else {
          S.range = 'timetableHour';
          restoreHours = true;
        }
      }
      if (c.SendOptions) Object.keys(S.flags).forEach(function (k) { if (c.SendOptions[k] !== undefined) S.flags[k] = !!c.SendOptions[k]; });
      if (c.SendOptions && canDirector()) S.asDirector = !!c.SendOptions.SendAsDirector;
      if (String(c.MessageType).toUpperCase() === 'HODNOCENI') {
        var id0 = c.TypeOfRatingId;
        var sc = c.Scale === null || c.Scale === undefined || c.Scale === '' ? null : Number(c.Scale);
        if (id0) S.rating = { Id: id0, Scale: sc, Type: c.TypeOfRatingType || '', Note: '' };
        else if (sc !== null) S.rating = BUILTIN_RATINGS.filter(function (b) { return b.Scale === sc; })[0] || null;
      }
      S.atts = (c.Attachments || []).map(function (a) { return { id: a.Id, name: a.Name, size: a.Size, mime: a.Type, status: 'done' }; });
      S.draftDate = c.Modified ? isoLocal(u.parseInstant(c.Modified)) : null;
    }

    function fail(err) {
      if (!owner.active()) return;
      form.textContent = '';
      form.appendChild(err && err.status === 403 ? BK.ui.empty('lock', t('K tomuto typu zpráv vám škola neudělila přístup')) :
        BK.ui.errorState(err, function () { BK.router.refresh(); }));
    }

    var prevBox = query.box && BOX[query.box] && BOX[query.box].cat ? BOX[query.box] : BOX.prijate;
    var start;
    if (mode === 'reply' || mode === 'forward' || mode === 'edit') {
      if (mode === 'reply' && (prevBox.sent || !boxAllowed(query.box || 'prijate'))) return denied(el);
      start = BK.api.fetch(BK.Q.komensDetail(prevBox.cat, query.id)).then(function (r) {
        if (!owner.active()) return;
        var m = r.data && r.data.Message;
        if (!m) throw new Error(t('Nedaří se stáhnout detaily zprávy.'));
        if (mode === 'reply' && !m.CanAnswer) throw { status: 403 };
        S.prev = m;
        if (mode === 'reply') S.title = prefixTitle(m.Title, 'Re:');
        if (mode === 'forward') {
          S.title = prefixTitle(m.Title, 'Fwd:');
          S.atts = (m.Attachments || []).map(function (a) { return { id: a.Id, name: a.Name, size: a.Size, mime: a.Type, status: 'done' }; });
        }
        if (mode === 'edit') {
          S.title = m.Title || '';
          S.html = BK.sanitize(m.Text || '');
          S.type = typeCode(m);
          S.lifetime = m.LifeTime === 'Validity' ? 'Validity' : 'ToRemoval';
          if (m.DateFrom) S.dateFrom = u.dateOnly(m.DateFrom);
          if (m.DateTo) S.dateTo = u.dateOnly(m.DateTo);
          S.atts = (m.Attachments || []).map(function (a) { return { id: a.Id, name: a.Name, size: a.Size, mime: a.Type, status: 'done' }; });
        }
        return loadTypes(false);
      });
    } else if (mode === 'concept' && query.local) {
      var qi = queue(owner).find(function (x) { return x.localId === query.local; });
      if (!qi || !qi.state || syncing.has(qi)) { fail(new Error(t('Koncept se nepodařilo načíst.'))); return; }
      restore(qi.state);
      S.conceptId = qi.body.ConceptData.ConceptId;
      needsReview = !!qi.failure;
      if (needsReview) statusEl.textContent = t('Koncept se nepodařilo uložit: {e}', { e: qi.failure });
      start = loadTypes(false);
    } else if (mode === 'concept') {
      var conceptData = null;
      start = BK.api.fetch({ method: 'GET', path: '/api/3/komens/concept/' + u.enc(query.id), body: '' }).then(function (r) {
        if (!owner.active()) return;
        conceptData = r.data && r.data.Message;
        if (!conceptData) throw new Error(t('Koncept se nepodařilo načíst.'));
        applyConcept(conceptData);
        return loadTypes(false);
      }).then(function () {
        if (!owner.active()) return;
        var wantT = S.type;
        var wantRt = conceptData.RecipientType;
        pickType(wantT, true);
        if (S.rtype !== wantRt) pickRtype(wantRt, true);
        conflictCheck(conceptData);
      });
    } else {
      if (query.type) S.type = String(query.type).toUpperCase();
      if (query.rt) S.rtype = query.rt;
      if (query.to) S.recips = String(query.to).split(',');
      start = loadTypes(false).then(function () {
        if (owner.active() && query.type && S.type !== String(query.type).toUpperCase()) BK.ui.toast(t('K tomuto typu zpráv vám škola neudělila přístup'));
      });
    }

    start.then(function () {
      if (!owner.active()) return;
      var restored = false;
      if (local && local.state) {
        needsReview = needsReview || local.review;
        restore(local.state);
        pickType(S.type, true);
        restored = true;
      }
      buildForm();
      document.addEventListener('selectionchange', syncFormat);
      if (guest && local) guestHandoff.delete(BK.profile);
      if (restored) {
        BK.ui.toast(t('Koncept obnoven'), { action: 'Zahodit', onAction: function () {
          if (!owner.active() || revision || saving || sending) return;
          leaving = true;
          clearLocal();
          BK.router.refresh();
        } });
        dirty = true;
      }
      if (S.type === 'HODNOCENI' || S.types.some(function (x) { return x.Abbreviation === 'HODNOCENI'; })) loadTemplates();
    }).catch(fail);

    var timer = setInterval(function () {
      if (autoSaveOk() && navigator.onLine !== false) saveConcept(true);
    }, 60000);
    function onVis() {
      if (document.visibilityState !== 'hidden') return;
      if (!owner.active()) return;
      if (autoSaveOk()) saveConcept(true);
      persist();
    }
    document.addEventListener('visibilitychange', onVis);

    function askLeave() {
      if (!owner.active() || sending) return Promise.resolve(false);
      if (saving) return saving.then(askLeave);
      if (!dirty || leaving || mode === 'edit') {
        if (dirty && mode === 'edit' && !leaving) {
          return BK.ui.dialog({ title: 'Neuložené změny', body: 'Tato akce zruší všechny neuložené změny, přejete si pokračovat?', actions: [{ label: 'Ne', value: false }, { label: 'Ano', value: true }] }).then(function (yes) {
            if (yes && owner.active()) { leaving = true; clearLocal(); }
            return !!yes;
          });
        }
        return Promise.resolve(true);
      }
      if (privateNote && !owner.temporary) {
        return BK.ui.dialog({ title: 'Ponechat koncept v zařízení?', actions: [
          { label: 'Zahodit', value: 'discard', kind: 'danger' }, { label: 'Ponechat', value: 'keep', kind: 'primary' }
        ] }).then(function (choice) {
          if (!choice || !owner.active()) return false;
          if (choice === 'keep') persist();
          else clearLocal();
          leaving = true;
          return true;
        });
      }
      return BK.ui.dialog({ title: 'Uložit koncept', body: 'Chcete uložit zprávu jako koncept?', actions: [{ label: 'Ne', value: 'no' }, { label: 'Ano', value: 'yes' }] }).then(function (v) {
        if (!owner.active()) return false;
        if (v === 'yes') return saveConcept(false).then(function (ok) { if (ok) leaving = true; return ok; });
        if (v === 'no') {
          return BK.ui.dialog({ title: 'Neuložené změny', body: 'Tato akce zruší všechny neuložené změny, přejete si pokračovat?', actions: [{ label: 'Ne', value: false }, { label: 'Ano', value: true }] }).then(function (yes) {
            if (yes && owner.active()) { leaving = true; clearLocal(); }
            return !!yes;
          });
        }
        return false;
      });
    }
    var origBack = BK.onBack;
    BK.onBack = function () {
      if (BK.ui.closeTop()) return true;
      if (dirty && !leaving) {
        askLeave().then(function (ok) { if (ok && owner.active()) BK.back(); });
        return true;
      }
      return BK.back();
    };
    function onBarClick(e) {
      var b = e.target.closest && e.target.closest('.appbar .bar-row > .icon-btn:first-child');
      if (!b || !dirty || leaving) return;
      e.preventDefault();
      e.stopPropagation();
      askLeave().then(function (ok) { if (ok && owner.active()) BK.back(); });
    }
    document.addEventListener('click', onBarClick, true);

    return function () {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
      document.removeEventListener('selectionchange', syncFormat);
      document.removeEventListener('click', onBarClick, true);
      if (BK.onBack !== origBack) BK.onBack = origBack;
      if (dirty && !leaving && (owner.owns() || BK.profiles.some(function (p) { return p.id === owner.pid && !p.oneTime; }))) persist();
      leaving = true;
    };
  }

  function quickMessage(opts) {
    opts = opts || {};
    if (!hasKomens() || !canSend()) { BK.ui.toast(t('K tomuto typu zpráv vám škola neudělila přístup')); return null; }
    var owner = session();
    var sending = false;
    var name = opts.name || '';
    var code = opts.code;
    var type = null;
    var rt = null;
    var title = BK.ui.field({ label: 'Titulek', maxlength: 255 });
    var text = BK.ui.field({ label: 'Text zprávy', type: 'textarea', rows: 5, placeholder: 'Začněte psát...' });
    var body = h('div', { class: 'stack k-quick' }, h('div', { class: 'k-qhead' }, t(daybook() ? 'Komu:' : 'Zpráva pro:') + ' ' + name), title.el, text.el);
    var full = BK.ui.iconButton('typography', 'Otevřít celý formulář', function () {
      if (owner.active() && compose({ type: 'OBECNA', rt: 'U', to: String(code) }, { title: title.value(), text: text.value() })) s.close();
    });
    var send = BK.ui.button({ label: 'Odeslat', kind: 'primary', size: 'l', block: true, icon: 'send', disabled: true, onClick: function () {
      if (sending || send.disabled || !owner.active() || s.closed) return;
      var ok = true;
      if (type.HasTitle && !title.value().trim()) { title.setError(t('Vyplňtě prosím titulek')); ok = false; }
      if (!text.value().trim()) { text.setError(t('Zpráva nesmí být prázdná')); ok = false; }
      if (!ok) return;
      var lines = text.value().split(/\r?\n/);
      var html = '<p>' + lines.map(encodeHtml).join('<br/>') + '</p>';
      var payload = {
        MessageType: 'OBECNA', Title: type.HasTitle ? title.value() : null, Text: html, RecipientType: 'U', Recipients: [code],
        Lifetime: null, DateFrom: null, DateTo: null, PreviousMessageId: null, CopyForClassTeacher: false, CopyForParent: false,
        CopyForStudent: false, CopyForDirector: false, EmailNotification: false, SendAsDirector: false, RequireConfirmation: false,
        TypeOfRatingType: null, TypeOfRatingId: null, Scale: null, Attachments: [], DraftDate: null
      };
      sending = true;
      confirmMessage(owner, payload, 'Odeslat zprávu?',
        [['Komu', name], ['Titulek', payload.Title || ''], ['Text', text.value().slice(0, 140)]],
        function () { return !s.closed; }).then(function (r) {
        sending = false;
        if (r && owner.active()) s.close();
      });
    } });
    var s = BK.ui.sheet({ title: 'Nová zpráva', headAction: full, content: body, actions: [send] });
    getTypes('/api/3/komens/message-types?asDirector=false', owner).then(function (r) {
      if (!owner.active() || s.closed) return;
      var types = (r.data && r.data.MessageTypes) || [];
      type = types.filter(function (x) { return x.Abbreviation === 'OBECNA'; })[0] || null;
      rt = type ? (type.RecipientsTypes || []).filter(function (x) { return x.Code === 'U'; })[0] : null;
      var okRecipient = rt && (rt.Recipients || []).some(function (x) { return String(x.Code) === String(code); });
      if (!okRecipient) {
        full.disabled = true;
        body.appendChild(h('p', { class: 'write-error', role: 'alert' }, t('K tomuto typu zpráv vám škola neudělila přístup')));
        return;
      }
      title.el.hidden = !type.HasTitle;
      if (templatesAllowed(owner)) body.appendChild(BK.ui.button({ label: 'Vložit šablonu', kind: 'tertiary', onClick: function () {
        pickTemplate(owner, function (value) {
          if (s.closed || sending) return;
          text.input.setRangeText(value, text.input.selectionStart, text.input.selectionEnd, 'end');
          text.setError('');
          text.focus();
        });
      } }));
      send.disabled = false;
    }, function (e) {
      if (owner.active()) body.appendChild(h('p', { class: 'write-error' }, BK.ui.errorText(e)));
    });
    return s;
  }

  BK.komens = {
    quickMessage: quickMessage,
    localNote: function (el) { return renderForm(el, {}, true); },
    compose: compose,
    canWrite: function () { return hasKomens() && canSend(); }
  };

  BK.route('#/komens', { title: 'Komens', cls: 'komens', render: guarded(renderHub) });
  BK.route('#/komens/nova', {
    title: function (p, q) { return q.mode === 'concept' ? 'Koncepty' : q.mode === 'edit' ? 'Úprava zprávy' : 'Nová zpráva'; },
    cls: 'komens compose',
    render: guarded(renderCompose)
  });
  BK.route('#/komens/odeslane/:id/prijemci', { title: 'Přehled příjemců', cls: 'komens', render: guarded(function (el, p) { return renderRecipients(el, p.id); }) });
  BK.route('#/komens/:box/:id', {
    title: function (p) { return boxTitle(p.box); },
    cls: 'komens detail',
    render: guarded(function (el, p) { return renderDetail(el, p.box, p.id); })
  });
  BK.route('#/komens/:box', {
    title: function (p) { return boxTitle(p.box); },
    cls: 'komens list',
    render: guarded(function (el, p, q) { return renderList(el, p.box, q); })
  });
})();
