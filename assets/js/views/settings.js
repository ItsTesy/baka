(function () {
  'use strict';
  var BK = window.BK;
  var h = BK.util.h;
  var t = function (s, v) { return BK.t(s, v); };
  var ui = BK.ui;

  var LOCAL_I18N = {
    'Nejkratší interval kontroly': ['Minimum refresh interval', 'Мінімальний інтервал перевірки', 'Khoảng thời gian làm mới tối thiểu'],
    'Čas kontroly na pozadí určuje iOS.': ['iOS decides when Baka can refresh in the background.', 'iOS визначає час фонового оновлення Baka.', 'iOS quyết định khi nào Baka có thể làm mới trong nền.'],
    'Aktualizace na pozadí jsou vypnuté. Zkontrolujte nastavení iPhonu a režim nízké spotřeby.': ['Background App Refresh is off. Check iPhone Settings and Low Power Mode.', 'Фонове оновлення вимкнено. Перевірте параметри iPhone і режим низького заряду.', 'Làm mới ứng dụng trong nền đang tắt. Kiểm tra Cài đặt iPhone và Chế độ nguồn điện thấp.'],
    'Instalace a aktualizace pro iPhone': ['iPhone installation and updates', 'Установлення та оновлення для iPhone', 'Cài đặt và cập nhật cho iPhone'],
    'Nejdříve za {n} min, podle iOS': ['After at least {n} min, scheduled by iOS', 'Щонайменше через {n} хв, за розкладом iOS', 'Sớm nhất sau {n} phút, do iOS lên lịch'],
    'Přizpůsobit rozhraní': ['Customize', 'Вигляд інтерфейсу', 'Tùy chỉnh giao diện'],
    'Spravovat motivy': ['Manage themes', 'Керувати темами', 'Quản lý chủ đề'],
    'Importovat kód': ['Import code', 'Імпортувати код', 'Nhập mã'],
    'Vlastní motivy': ['My themes', 'Мої теми', 'Chủ đề của tôi'],
    'Zaškrtněte motivy, které chcete v nabídce ponechat.': ['Check the themes you want to keep in the list.', 'Позначте теми, які хочете залишити в списку.', 'Đánh dấu các chủ đề bạn muốn giữ trong danh sách.'],
    'Skrýt vše': ['Hide all', 'Приховати все', 'Ẩn tất cả'],
    'Zobrazit vše': ['Show all', 'Показати все', 'Hiện tất cả'],
    'Možnosti motivu: {name}': ['Theme options: {name}', 'Параметри теми: {name}', 'Tùy chọn chủ đề: {name}'],
    'Přejmenovat': ['Rename', 'Перейменувати', 'Đổi tên'],
    'Uložit změny v seznamu před úpravou motivu?': ['Save changes to the list before editing the theme?', 'Зберегти зміни в списку перед редагуванням теми?', 'Lưu thay đổi trong danh sách trước khi chỉnh sửa chủ đề?'],
    'V nabídce musí zůstat alespoň jeden motiv.': ['Keep at least one theme in the list.', 'Залиште в списку хоча б одну тему.', 'Giữ lại ít nhất một chủ đề trong danh sách.'],
    'Barvy, rozložení a pohyb ve všech motivech': ['Colors, layout and motion across all themes', 'Кольори, компонування та рух в усіх темах', 'Màu sắc, bố cục và chuyển động cho mọi chủ đề'],
    'Podle motivu': ['Theme default', 'Як у темі', 'Theo chủ đề'],
    'Barva zvýraznění': ['Accent color', 'Колір акценту', 'Màu nhấn'],
    'Modrá': ['Blue', 'Синій', 'Xanh dương'],
    'Zelená': ['Green', 'Зелений', 'Xanh lá'],
    'Oranžová': ['Orange', 'Помаранчевий', 'Cam'],
    'Růžová': ['Pink', 'Рожевий', 'Hồng'],
    'Fialová': ['Purple', 'Фіолетовий', 'Tím'],
    'Rozložení': ['Layout', 'Компонування', 'Bố cục'],
    'Rozestupy': ['Spacing', 'Інтервали', 'Khoảng cách'],
    'Kompaktní': ['Compact', 'Компактні', 'Thu gọn'],
    'Volné': ['Spacious', 'Збільшені', 'Rộng'],
    'Rohy': ['Corners', 'Кути', 'Góc'],
    'Hranaté': ['Square', 'Прямі', 'Vuông'],
    'Mírně zaoblené': ['Soft', 'Трохи заокруглені', 'Bo nhẹ'],
    'Kulaté': ['Rounded', 'Заокруглені', 'Bo tròn'],
    'Velikost nadpisů': ['Page titles', 'Розмір заголовків', 'Cỡ tiêu đề'],
    'Malé': ['Small', 'Малі', 'Nhỏ'],
    'Velké': ['Large', 'Великі', 'Lớn'],
    'Obrysy karet': ['Outline cards', 'Контури карток', 'Viền thẻ'],
    'Navigace': ['Navigation', 'Навігація', 'Điều hướng'],
    'Navigační lišta': ['Navigation bar', 'Панель навігації', 'Thanh điều hướng'],
    'Ikony a text': ['Icons and text', 'Значки й текст', 'Biểu tượng và chữ'],
    'Pouze ikony': ['Icons only', 'Лише значки', 'Chỉ biểu tượng'],
    'Pouze text': ['Text only', 'Лише текст', 'Chỉ chữ'],
    'Přechody stránek': ['Page transitions', 'Переходи між сторінками', 'Chuyển trang'],
    'Posun': ['Slide', 'Зсув', 'Trượt'],
    'Rychlý posun': ['Quick slide', 'Швидкий зсув', 'Trượt nhanh'],
    'Prolnutí': ['Fade', 'Згасання', 'Mờ dần'],
    'Bez pohybu': ['No motion', 'Без анімації', 'Không chuyển động'],
    'Obnovit nastavení této stránky': ['Reset these changes', 'Скинути зміни на цій сторінці', 'Đặt lại các thay đổi này'],
    'Nastavení rozhraní obnoveno': ['Customization reset', 'Налаштування інтерфейсу скинуто', 'Đã đặt lại giao diện'],
    'Vrátit': ['Undo', 'Скасувати', 'Hoàn tác'],
    'Ikona aplikace': ['App icon', 'Іконка застосунку', 'Biểu tượng ứng dụng'],
    'Noc': ['Night', 'Ніч', 'Đêm'],
    'Papír': ['Paper', 'Папір', 'Giấy'],
    'Růže': ['Rose', 'Троянда', 'Hoa hồng'],
    'Růže chibi': ['Rose chibi', 'Троянда чібі', 'Hoa hồng chibi'],
    'Máta': ['Mint', 'М’ята', 'Bạc hà'],
    'Vlastní ikona na ploše': ['Custom home screen icon', 'Власна іконка на головному екрані', 'Biểu tượng riêng trên màn hình chính'],
    'Vyberte obrázek pro zástupce. V seznamu aplikací zůstane ikona vybraná výše.': ['Choose a picture for the shortcut. The app drawer keeps the icon selected above.', 'Виберіть зображення для ярлика. У списку застосунків залишиться вибрана вище іконка.', 'Chọn ảnh cho lối tắt. Danh sách ứng dụng vẫn dùng biểu tượng đã chọn ở trên.'],
    'Posunutím obrázku upravte výřez.': ['Drag the picture to adjust the crop.', 'Перетягніть зображення, щоб змінити кадрування.', 'Kéo ảnh để điều chỉnh vùng cắt.'],
    'Tvar náhledu': ['Preview shape', 'Форма попереднього перегляду', 'Hình dạng xem trước'],
    'Kruh': ['Circle', 'Коло', 'Hình tròn'],
    'Čtverec': ['Square', 'Квадрат', 'Hình vuông'],
    'Tvar na ploše určuje spouštěč.': ['Your launcher sets the final shape.', 'Остаточну форму визначає лаунчер.', 'Trình khởi chạy quyết định hình dạng cuối cùng.'],
    'Přiblížení': ['Zoom', 'Масштаб', 'Thu phóng'],
    'Použít na ploše': ['Use on home screen', 'Застосувати на головному екрані', 'Dùng trên màn hình chính'],
    'Zástupce byl aktualizován.': ['Shortcut updated.', 'Ярлик оновлено.', 'Đã cập nhật lối tắt.'],
    'Spouštěč nepodporuje přidání zástupce.': ['Your launcher doesn’t support pinned shortcuts.', 'Лаунчер не підтримує закріплення ярликів.', 'Trình khởi chạy không hỗ trợ ghim lối tắt.'],
    'Ikonu zástupce se nepodařilo nastavit.': ['Could not set the shortcut icon.', 'Не вдалося встановити іконку ярлика.', 'Không thể đặt biểu tượng lối tắt.'],
    'Změní ikonu ve spouštěči Androidu. Některé spouštěče změnu zobrazí se zpožděním.': ['Changes the Android launcher icon. Some launchers refresh it after a delay.', 'Змінює іконку в лаунчері Android. Деякі лаунчери оновлюють її із затримкою.', 'Đổi biểu tượng trên trình khởi chạy Android. Một số trình khởi chạy cập nhật chậm.'],
    'Ikonu se nepodařilo změnit.': ['Could not change the app icon.', 'Не вдалося змінити іконку застосунку.', 'Không thể đổi biểu tượng ứng dụng.'],
    'Jméno odkazuje na Bakaláře a japonské ばか.': ['Named after Bakaláři and Japanese ばか.', 'Назва відсилає до Bakaláři та японського ばか.', 'Tên gọi nhắc đến Bakaláři và từ ばか trong tiếng Nhật.'],
    'Licence a grafika': ['Licenses and artwork', 'Ліцензії та ілюстрації', 'Giấy phép và hình ảnh'],
    'Kód obsahuje barvy motivu a vlastní CSS.': ['The code contains the theme colors and custom CSS.', 'Код містить кольори теми та власний CSS.', 'Mã chứa màu chủ đề và CSS tùy chỉnh.'],
    'Bannery od Bakalářů': ['Banners from Bakaláři', 'Банери від Bakaláři', 'Biểu ngữ từ Bakaláři'],
    'Pozadí': ['Background', 'Тло', 'Nền'],
    'Karty': ['Cards', 'Картки', 'Thẻ'],
    'Vnořené plochy': ['Nested surfaces', 'Вкладені поверхні', 'Bề mặt lồng nhau'],
    'Výrazné plochy': ['Prominent surfaces', 'Виразні поверхні', 'Bề mặt nổi bật'],
    'Linky': ['Lines', 'Лінії', 'Đường kẻ'],
    'Navigace': ['Navigation', 'Навігація', 'Điều hướng'],
    'Horní lišta': ['Top bar', 'Верхня панель', 'Thanh trên cùng'],
    'Text': ['Text', 'Текст', 'Văn bản'],
    'Popisky': ['Labels', 'Підписи', 'Nhãn'],
    'Nápovědy a data': ['Hints and dates', 'Підказки та дати', 'Gợi ý và ngày tháng'],
    'Text horní lišty': ['Top bar text', 'Текст верхньої панелі', 'Chữ trên thanh trên cùng'],
    'Neaktivní položky': ['Inactive items', 'Неактивні пункти', 'Mục không hoạt động'],
    'Text na akcentu': ['Text on accent', 'Текст на акценті', 'Chữ trên màu nhấn'],
    'Jemný akcent': ['Soft accent', 'Мʼякий акцент', 'Màu nhấn nhạt'],
    'Aktivní položka': ['Active item', 'Активний пункт', 'Mục đang chọn'],
    'Změna': ['Change', 'Зміна', 'Thay đổi'],
    'Pozadí změny': ['Change background', 'Тло зміни', 'Nền thay đổi'],
    'Pozadí odpadlé hodiny': ['Cancelled lesson background', 'Тло скасованого уроку', 'Nền tiết bị hủy'],
    'Přidaná hodina': ['Added lesson', 'Доданий урок', 'Tiết được thêm'],
    'Pozadí přidané hodiny': ['Added lesson background', 'Тло доданого уроку', 'Nền tiết được thêm'],
    'Probíhající hodina': ['Ongoing lesson', 'Поточний урок', 'Tiết đang diễn ra'],
    'Pozadí probíhající hodiny': ['Ongoing lesson background', 'Тло поточного уроку', 'Nền tiết đang diễn ra'],
    'Pozadí uvolnění': ['Exempt background', 'Тло звільнення від предмета', 'Nền được miễn'],
    'Volný den': ['Day off', 'Вихідний день', 'Ngày nghỉ'],
    'Známka 1': ['Mark 1', 'Оцінка 1', 'Điểm 1'],
    'Známka 2': ['Mark 2', 'Оцінка 2', 'Điểm 2'],
    'Známka 3': ['Mark 3', 'Оцінка 3', 'Điểm 3'],
    'Známka 4': ['Mark 4', 'Оцінка 4', 'Điểm 4'],
    'Známka 5': ['Mark 5', 'Оцінка 5', 'Điểm 5'],
    'Malé zaoblení': ['Small radius', 'Мале заокруглення', 'Bo góc nhỏ'],
    'Střední zaoblení': ['Medium radius', 'Середнє заокруглення', 'Bo góc vừa'],
    'Velké zaoblení': ['Large radius', 'Велике заокруглення', 'Bo góc lớn'],
    'Stín karet': ['Card shadow', 'Тінь карток', 'Bóng thẻ'],
    'Písmo čísel': ['Number font', 'Шрифт чисел', 'Phông chữ số'],
    'Rodič': ['Parent', 'Батьки', 'Phụ huynh'],
    'Naposledy {time}': ['Last {time}', 'Востаннє {time}', 'Lần cuối {time}'],
    'Zatím neproběhla ručně': ['Not run manually yet', 'Вручну ще не запускалася', 'Chưa chạy thủ công'],
    'Synchronizováno, nová upozornění: {n}': ['Synced, new notifications: {n}', 'Синхронізовано, нових сповіщень: {n}', 'Đã đồng bộ, thông báo mới: {n}'],
    'Synchronizováno, žádné novinky': ['Synced, nothing new', 'Синхронізовано, нічого нового', 'Đã đồng bộ, không có gì mới'],
    'Synchronizace se nezdařila': ['Sync failed', 'Не вдалося синхронізувати', 'Đồng bộ thất bại'],
    'Obecné': ['General', 'Загальні', 'Chung'],
    'Kontrolovat změny každých': ['Check for changes every', 'Перевіряти зміни кожні', 'Kiểm tra thay đổi mỗi'],
    'Výchozí záložky a týden': ['Default tabs and week', 'Типові вкладки та тиждень', 'Thẻ mặc định và tuần'],
    'Pro účet {name}': ['For account {name}', 'Для облікового запису {name}', 'Cho tài khoản {name}'],
    'Vlastní přezdívky a barvy předmětů': ['Custom subject nicknames and colors', 'Власні назви та кольори предметів', 'Tên gọi và màu môn học tùy chỉnh'],
    'Změnit': ['Change', 'Змінити', 'Đổi'],
    'Účet': ['Account', 'Обліковий запис', 'Tài khoản'],
    'Aktivní účet': ['Active account', 'Активний обліковий запис', 'Tài khoản đang dùng'],
    'Moduly': ['Modules', 'Модулі', 'Mô-đun'],
    'Uloženo': ['Saved', 'Збережено', 'Đã lưu'],
    'Systém': ['System', 'Система', 'Hệ thống'],
    'Zařízení': ['Device', 'Пристрій', 'Thiết bị'],
    'Role': ['Role', 'Роль', 'Vai trò'],
    'Stav notifikací nelze zjistit': ['Notification status cannot be determined', 'Не вдалося визначити стан сповіщень', 'Không xác định được trạng thái thông báo'],
    'Stav optimalizace baterie nelze zjistit': ['Battery optimization status cannot be determined', 'Не вдалося визначити стан оптимізації батареї', 'Không xác định được trạng thái tối ưu pin'],
    'Kopírovat diagnostiku': ['Copy diagnostics', 'Копіювати діагностику', 'Sao chép chẩn đoán'],
    'Smazat motiv': ['Delete theme', 'Видалити тему', 'Xóa chủ đề'],
    'Motiv {name} bude odstraněn.': ['The theme {name} will be removed.', 'Тему {name} буде видалено.', 'Chủ đề {name} sẽ bị xóa.'],
    'Kód motivu': ['Theme code', 'Код теми', 'Mã chủ đề'],
    'Vložit a použít': ['Paste and apply', 'Вставити й застосувати', 'Dán và áp dụng'],
    'Motiv {name} byl uložen a použit': ['Theme {name} was saved and applied', 'Тему {name} збережено й застосовано', 'Đã lưu và áp dụng chủ đề {name}'],
    'Kód obsahuje vlastní CSS': ['The code contains custom CSS', 'Код містить власний CSS', 'Mã có chứa CSS tùy chỉnh'],
    'Nahradí vaše současné CSS. Použít ho?': ['It replaces your current CSS. Apply it?', 'Він замінить ваш поточний CSS. Застосувати його?', 'Sẽ thay thế CSS hiện tại. Áp dụng?'],
    'Jen barvy': ['Colors only', 'Лише кольори', 'Chỉ màu'],
    'Použít i CSS': ['Apply CSS too', 'Застосувати й CSS', 'Áp dụng cả CSS'],
    'Vložte kód motivu, který začíná BAKATHEME1:': ['Paste a theme code that starts with BAKATHEME1:', 'Вставте код теми, що починається з BAKATHEME1:', 'Dán mã chủ đề bắt đầu bằng BAKATHEME1:'],
    'Nouzový režim je zapnutý, vlastní CSS se nepoužívá.': ['Safe mode is on, custom CSS is not used.', 'Безпечний режим увімкнено, власний CSS не використовується.', 'Chế độ an toàn đang bật, CSS tùy chỉnh không được dùng.'],
    'Vypnout nouzový režim': ['Turn off safe mode', 'Вимкнути безпечний режим', 'Tắt chế độ an toàn'],
    'Živý náhled': ['Live preview', 'Попередній перегляд наживо', 'Xem trước trực tiếp'],
    'Změny uvidíte při psaní. Uložíte je tlačítkem Použít.': ['Preview changes as you type. Tap Apply to save them.', 'Переглядайте зміни під час введення. Натисніть «Застосувати», щоб зберегти їх.', 'Xem thay đổi khi nhập. Nhấn Áp dụng để lưu.'],
    'Obnovit uložené CSS': ['Restore saved CSS', 'Відновити збережений CSS', 'Khôi phục CSS đã lưu'],
    'Matematika | Test z goniometrie | Váha 3': ['Mathematics | Trigonometry test | Weight 3', 'Математика | Тест з тригонометрії | Вага 3', 'Toán | Kiểm tra lượng giác | Hệ số 3'],
    'Zapnuto': ['On', 'Увімкнено', 'Bật'],
    'Vypnuto': ['Off', 'Вимкнено', 'Tắt'],
    'Přizpůsobení': ['Customization', 'Налаштування вигляду', 'Tùy biến'],
    'Přehled Dnes na úvodní obrazovce': ['Today overview on the start screen', 'Огляд «Сьогодні» на початковому екрані', 'Tổng quan Hôm nay trên màn hình chính'],
    'Sdílení motivu': ['Theme sharing', 'Поширення теми', 'Chia sẻ chủ đề'],
    'Hodnota': ['Value', 'Значення', 'Giá trị'],
    'Neplatná barva': ['Invalid color', 'Недійсний колір', 'Màu không hợp lệ'],
    'Neplatná hodnota': ['Invalid value', 'Недійсне значення', 'Giá trị không hợp lệ'],
    'Matematika': ['Mathematics', 'Математика', 'Toán'],
    'Test | 30. 9.': ['Test | 30 Sep', 'Тест | 30. 9.', 'Kiểm tra | 30/9'],
    'Váha: 3': ['Weight: 3', 'Вага: 3', 'Hệ số: 3'],
    'Obnoven rozpracovaný motiv': ['Unsaved theme restored', 'Відновлено незбережену тему', 'Đã khôi phục chủ đề chưa lưu'],
    'Zahodit': ['Discard', 'Відкинути', 'Bỏ'],
    'Podle motivu {name}': ['Based on {name}', 'На основі теми {name}', 'Dựa trên chủ đề {name}'],
    'Světlý': ['Light', 'Світлий', 'Sáng'],
    'Tmavý': ['Dark', 'Темний', 'Tối'],
    'Motiv již existuje': ['Theme already exists', 'Тема вже існує', 'Chủ đề đã tồn tại'],
    'Motiv {name} již existuje. Přepsat ho?': ['Theme {name} already exists. Overwrite it?', 'Тема {name} вже існує. Перезаписати її?', 'Chủ đề {name} đã tồn tại. Ghi đè?'],
    'Přepsat': ['Overwrite', 'Перезаписати', 'Ghi đè'],
    'Uložit jako': ['Save as', 'Зберегти як', 'Lưu thành'],
    'Uložit a použít': ['Save and apply', 'Зберегти й застосувати', 'Lưu và áp dụng'],
    'Zadejte název motivu': ['Enter a theme name', 'Введіть назву теми', 'Nhập tên chủ đề'],
    'Uložit jako nový': ['Save as new', 'Зберегти як нову', 'Lưu thành chủ đề mới'],
    'Můj motiv': ['My theme', 'Моя тема', 'Chủ đề của tôi'],
    'Uloží se až tlačítkem Uložit.': ['Stored only after you tap Save.', 'Збережеться лише після натискання «Зберегти».', 'Chỉ được lưu khi bạn bấm Lưu.'],
    'Načíst do editoru': ['Load into editor', 'Завантажити в редактор', 'Nạp vào trình chỉnh'],
    'Obnovit': ['Reset', 'Скинути', 'Đặt lại'],
    'Obnovit motiv?': ['Reset theme?', 'Скинути тему?', 'Đặt lại chủ đề?'],
    'Všechny neuložené změny v editoru budou zahozeny.': ['All unsaved changes in the editor will be discarded.', 'Усі незбережені зміни в редакторі буде втрачено.', 'Mọi thay đổi chưa lưu trong trình chỉnh sẽ bị bỏ.'],
    'Režim': ['Mode', 'Режим', 'Chế độ'],
    'odvozeno': ['derived', 'виведено', 'suy ra'],
    'Nouzový režim: CSS se nepoužívá': ['Safe mode: CSS is not used', 'Безпечний режим: CSS не використовується', 'Chế độ an toàn: CSS không được dùng'],
    'Vlastní CSS je aktivní': ['Custom CSS is active', 'Власний CSS активний', 'CSS tùy chỉnh đang bật'],
    'Žádné vlastní CSS není použito': ['No stylesheet applied', 'Стилі CSS не застосовано', 'Chưa áp dụng CSS'],
    'Vypne vlastní CSS až do restartu aplikace': ['Turns off custom CSS until the app restarts', 'Вимикає власний CSS до перезапуску застосунку', 'Tắt CSS tùy chỉnh cho tới khi khởi động lại ứng dụng'],
    'CSS je příliš dlouhé': ['The CSS is too long', 'CSS задовгий', 'CSS quá dài'],
    'Vzdálené zdroje (@import, url s adresou) nejsou povolené': ['Remote resources (@import, url with an address) are not allowed', 'Віддалені ресурси (@import, url з адресою) заборонені', 'Không cho phép tài nguyên từ xa (@import, url có địa chỉ)'],
    'Vypnout CSS': ['Turn off CSS', 'Вимкнути CSS', 'Tắt CSS'],
    'Odstranit vlastní CSS?': ['Remove custom CSS?', 'Видалити власний CSS?', 'Xóa CSS tùy chỉnh?'],
    'Vlastní CSS bude smazáno a vzhled se vrátí k motivu.': ['The custom CSS will be deleted and the look returns to the theme.', 'Власний CSS буде видалено, і вигляд повернеться до теми.', 'CSS tùy chỉnh sẽ bị xóa và giao diện trở về chủ đề.'],
    'Bez barvy': ['No color', 'Без кольору', 'Không màu'],
    'Vlastní barva': ['Custom color', 'Власний колір', 'Màu tùy chỉnh'],
    'Obnovit původní': ['Restore original', 'Відновити початкове', 'Khôi phục ban đầu'],
    'Upraveno {n} z {total}': ['{n} of {total} customized', 'Змінено {n} з {total}', 'Đã chỉnh {n} trên {total}'],
    'Účet byl odstraněn': ['Account removed', 'Обліковий запис видалено', 'Đã xóa tài khoản'],
    'Zobrazuje se jen v tomto zařízení': ['Shown only on this device', 'Показується лише на цьому пристрої', 'Chỉ hiển thị trên thiết bị này'],
    'Přihlášení vypršelo': ['Sign-in expired', 'Термін входу минув', 'Phiên đăng nhập đã hết hạn'],
    'Odhlásit': ['Sign out', 'Вийти', 'Đăng xuất'],
    'SIL Open Font License 1.1, Adobe': ['SIL Open Font License 1.1, Adobe', 'SIL Open Font License 1.1, Adobe', 'SIL Open Font License 1.1, Adobe'],
    'MIT License, Paweł Kuna': ['MIT License, Paweł Kuna', 'MIT License, Paweł Kuna', 'MIT License, Paweł Kuna'],
    'Nouzový režim zapnut': ['Safe mode on', 'Безпечний режим увімкнено', 'Đã bật chế độ an toàn'],
    'Neoficiální aplikace pro Bakaláře': ['Unofficial app for Bakaláři', 'Неофіційний застосунок для Bakaláři', 'Ứng dụng không chính thức cho Bakaláři'],
    'Zásady ochrany osobních údajů systému Bakaláři': ['Bakaláři system privacy policy', 'Політика конфіденційності системи Bakaláři', 'Chính sách bảo mật của hệ thống Bakaláři'],
    'Jednorázové přihlášení - {name}': ['One-time sign-in - {name}', 'Одноразовий вхід - {name}', 'Đăng nhập một lần - {name}'],
    'ID profilu': ['Profile ID', 'ID профілю', 'ID hồ sơ'],
    'Zapnuto, každých {n} min': ['On, every {n} min', 'Увімкнено, кожні {n} хв', 'Bật, mỗi {n} phút'],
    'Vypnuto, žádné notifikace nejsou zapnuté': ['Off, no notifications are enabled', 'Вимкнено, жодне сповіщення не ввімкнено', 'Tắt, không có thông báo nào được bật'],
    'Automatická kontrola': ['Background check', 'Автоматична перевірка', 'Kiểm tra tự động'],
    'Ruční synchronizace': ['Manual sync', 'Ручна синхронізація', 'Đồng bộ thủ công'],
    'Zatím nestaženo': ['Not downloaded yet', 'Ще не завантажено', 'Chưa tải xuống'],
    'CSS v kódu nelze použít: {error}': ['The CSS in the code cannot be used: {error}', 'CSS у коді не можна використати: {error}', 'Không thể dùng CSS trong mã: {error}'],
    'CSS v kódu nelze použít': ['The CSS in the code cannot be used', 'CSS у коді не можна використати', 'Không thể dùng CSS trong mã'],
    '{error}. Použít jen barvy motivu?': ['{error}. Use only the theme colors?', '{error}. Використати лише кольори теми?', '{error}. Chỉ dùng màu của chủ đề?'],
    'Šifrování není v tomto zařízení dostupné.': ['Encryption is not available on this device.', 'Шифрування на цьому пристрої недоступне.', 'Mã hóa không khả dụng trên thiết bị này.'],
    'Neplatný kód pro přenos profilů': ['Invalid profile transfer code', 'Недійсний код перенесення профілів', 'Mã chuyển hồ sơ không hợp lệ'],
    'Špatné heslo nebo poškozený kód': ['Wrong password or damaged code', 'Неправильний пароль або пошкоджений код', 'Sai mật khẩu hoặc mã bị hỏng'],
    'Heslo pro přenos': ['Transfer password', 'Пароль для перенесення', 'Mật khẩu chuyển'],
    'Alespoň 6 znaků, budete ho potřebovat při importu': ['At least 6 characters, you will need it for the import', 'Щонайменше 6 символів, він знадобиться під час імпорту', 'Ít nhất 6 ký tự, bạn sẽ cần nó khi nhập'],
    'Heslo znovu': ['Password again', 'Пароль ще раз', 'Nhập lại mật khẩu'],
    'Vytvořit kód': ['Create code', 'Створити код', 'Tạo mã'],
    'Heslo musí mít alespoň 6 znaků': ['The password must have at least 6 characters', 'Пароль має містити щонайменше 6 символів', 'Mật khẩu phải có ít nhất 6 ký tự'],
    'Hesla se neshodují': ['The passwords do not match', 'Паролі не збігаються', 'Mật khẩu không khớp'],
    'Kód pro přenos': ['Transfer code', 'Код перенесення', 'Mã chuyển'],
    'Přenos profilů': ['Profile transfer', 'Перенесення профілів', 'Chuyển hồ sơ'],
    'Exportovat profily': ['Export profiles', 'Експортувати профілі', 'Xuất hồ sơ'],
    'Importovat': ['Import', 'Імпортувати', 'Nhập'],
    'Importovat profily?': ['Import profiles?', 'Імпортувати профілі?', 'Nhập hồ sơ?'],
    'Importovat profily': ['Import profiles', 'Імпортувати профілі', 'Nhập hồ sơ'],
    'Vyberte profily k přenosu. Hesla k účtům ani koncepty se nepřenášejí.': ['Choose which profiles to transfer. Account passwords and drafts stay on this device.', 'Виберіть профілі для перенесення. Паролі облікових записів і чернетки залишаться на цьому пристрої.', 'Chọn hồ sơ cần chuyển. Mật khẩu tài khoản và bản nháp vẫn ở trên thiết bị này.'],
    'Přenést i nastavení aplikace': ['Include app settings', 'Також перенести налаштування застосунку', 'Chuyển cả cài đặt ứng dụng'],
    'Nejdřív se přepněte na uložený profil.': ['Switch to a saved profile first.', 'Спочатку перейдіть до збереженого профілю.', 'Trước tiên hãy chuyển sang hồ sơ đã lưu.'],
    'Uložit do souboru': ['Save to file', 'Зберегти у файл', 'Lưu vào tệp'],
    'Načíst ze souboru': ['Load from file', 'Завантажити з файлу', 'Đọc từ tệp'],
    'Soubor byl uložen.': ['File saved.', 'Файл збережено.', 'Đã lưu tệp.'],
    'Soubor se nepodařilo uložit. Zkuste zkopírovat kód.': ['Could not save the file. Try copying the code.', 'Не вдалося зберегти файл. Спробуйте скопіювати код.', 'Không lưu được tệp. Hãy thử sao chép mã.'],
    'Přenos může mít nejvýše 4 MB.': ['The transfer cannot exceed 4 MB.', 'Розмір файлу перенесення не може перевищувати 4 МБ.', 'Dung lượng chuyển không được vượt quá 4 MB.'],
    'Načíst QR kód z obrázku': ['Read QR code from image', 'Зчитати QR-код із зображення', 'Đọc mã QR từ ảnh'],
    'QR kód se nepodařilo přečíst. Použijte soubor nebo vložte kód.': ['Could not read the QR code. Load a file or paste the code.', 'Не вдалося зчитати QR-код. Завантажте файл або вставте код.', 'Không đọc được mã QR. Hãy mở tệp hoặc dán mã.'],
    'Přenos se do QR kódu nevejde. Uložte ho do souboru.': ['This transfer is too large for a QR code. Save it to a file.', 'Дані завеликі для QR-коду. Збережіть їх у файл.', 'Dữ liệu quá lớn cho mã QR. Hãy lưu vào tệp.'],
    'QR kód není dostupný. Uložte přenos do souboru.': ['QR code unavailable. Save the transfer to a file.', 'QR-код недоступний. Збережіть дані у файл.', 'Không tạo được mã QR. Hãy lưu dữ liệu vào tệp.'],
    'Na druhém zařízení načtěte QR kód offline čtečkou a vložte jeho text při importu.': ['On the other device, scan with an offline QR reader and paste the text when importing.', 'На іншому пристрої відскануйте код офлайн-сканером і вставте текст під час імпорту.', 'Trên thiết bị kia, dùng trình đọc QR ngoại tuyến để quét rồi dán văn bản khi nhập.'],
    'Načtěte soubor nebo vložte kód. QR kód můžete načíst offline čtečkou a vložit jeho text sem.': ['Open a file or paste a code. For QR, scan with an offline reader and paste its text here.', 'Відкрийте файл або вставте код. QR-код можна зчитати офлайн-сканером і вставити текст сюди.', 'Mở tệp hoặc dán mã. Với mã QR, hãy quét bằng trình đọc ngoại tuyến rồi dán văn bản vào đây.'],
    'Nastavení těchto profilů se přepíše. K novým účtům se musíte přihlásit.': ['This replaces preferences for the profiles below. You still need to sign in to new accounts.', 'Налаштування цих профілів буде замінено. У нові облікові записи треба увійти.', 'Tùy chọn của các hồ sơ dưới đây sẽ bị thay thế. Bạn vẫn cần đăng nhập vào tài khoản mới.'],
    'Přepíše se i nastavení aplikace.': ['App settings will also be replaced.', 'Налаштування застосунку також буде замінено.', 'Cài đặt ứng dụng cũng sẽ bị thay thế.'],
    'Profily byly importovány': ['Profiles imported', 'Профілі імпортовано', 'Đã nhập hồ sơ'],
    'Přihlaste se k účtům': ['Sign in to the accounts', 'Увійдіть до облікових записів', 'Đăng nhập vào các tài khoản'],
    'Přihlaste se k těmto účtům znovu.': ['Sign in to these accounts again.', 'Увійдіть до цих облікових записів знову.', 'Hãy đăng nhập lại các tài khoản này.'],
    'Odhlásit se?': ['Sign out?', 'Вийти?', 'Đăng xuất?'],
    'Účet {name} bude z tohoto zařízení odebrán včetně uložených dat.': ['The account {name} will be removed from this device including its stored data.', 'Обліковий запис {name} буде видалено з цього пристрою разом зі збереженими даними.', 'Tài khoản {name} sẽ bị xóa khỏi thiết bị này cùng dữ liệu đã lưu.'],
    'Profilová fotka': ['Profile photo', 'Фото профілю', 'Ảnh hồ sơ'],
    'Vybrat': ['Choose', 'Вибрати', 'Chọn'],
    'Vybrat z galerie': ['Choose from gallery', 'Вибрати з галереї', 'Chọn từ thư viện'],
    'Odebrat': ['Remove', 'Видалити', 'Xóa'],
    'Zůstane jen v tomto telefonu, nikam se neodesílá': ['Stays only on this phone and is never uploaded', 'Залишається лише в цьому телефоні та нікуди не надсилається', 'Chỉ lưu trên điện thoại này và không được tải lên'],
    'Fotka zůstane jen v tomto telefonu. Nikdo jiný ji neuvidí.': ['The photo stays only on this phone. Nobody else will see it.', 'Фото залишиться лише в цьому телефоні. Ніхто інший його не побачить.', 'Ảnh chỉ lưu trên điện thoại này. Không ai khác nhìn thấy.'],
    'Obrázek účtu': ['Account picture', 'Зображення облікового запису', 'Ảnh tài khoản'],
    'Změnit uložené heslo': ['Change stored password', 'Змінити збережений пароль', 'Đổi mật khẩu đã lưu'],
  };

  (function () {
    var d = BK.I18N_DICT = BK.I18N_DICT || {};
    Object.keys(LOCAL_I18N).forEach(function (k) {
      if (d[k]) return;
      var v = LOCAL_I18N[k];
      d[k] = { en: v[0], uk: v[1], vi: v[2] };
    });
  })();

  var NOTIFY = [
    { id: 'timetable', module: 'Timetable', label: 'Změny rozvrhu', meta: 'Odpadlé hodiny, suplování', icon: 'layout-board' },
    { id: 'marks', module: 'Marks', label: 'Známky', icon: 'mark-1' },
    { id: 'komens', module: 'Komens', label: 'Komens', icon: 'messages' },
    { id: 'homework', module: 'Homeworks', label: 'Úkoly', icon: 'home-edit' },
    { id: 'events', module: 'Events', label: 'Akce', icon: 'map-2' },
    { id: 'measures', module: 'Marks', right: 'ShowManners', label: 'Výchovná opatření' },
    { id: 'payments', module: 'Payments', right: 'RegularPaymentsEnabled', label: 'Pravidelné platby' }
  ];

  var SYNC_LABEL = { timetable: 'Rozvrh', marks: 'Známky', komens: 'Komens', homework: 'Domácí úkoly', events: 'Plán akcí' };

  var SYNC_SPEC = {
    timetable: function () { return BK.Q.timetableThisWeek(); },
    marks: function () { return BK.Q.marks; },
    komens: function () { return BK.Q.komensReceived; },
    homework: function () { return BK.Q.homeworks(new Date()); },
    events: function () { return BK.Q.events; },
    measures: function () { return BK.Q.measures; },
    payments: function () { return BK.Q.regularPayments(1); }
  };

  function daybook() { return BK.uiStyle && BK.uiStyle.current() === 'modern'; }

  function nt(cs, en, uk, vi) {
    return BK.lang === 'cs' ? cs : BK.lang === 'uk' ? uk : BK.lang === 'vi' ? vi : en;
  }

  function reminders() {
    return [
      { id: 'classification', module: 'Timetable', label: 'Plánovaná klasifikace',
        meta: nt('24 hodin před hodinou', '24 hours before the lesson', 'За 24 години до уроку', '24 giờ trước tiết học') },
      { id: 'homeworkReminder', module: 'Homeworks',
        label: nt('Nedokončené úkoly', 'Unfinished homework', 'Невиконані завдання', 'Bài tập chưa hoàn thành'),
        meta: nt('Po 18:00 den před odevzdáním', 'After 18:00 the day before it’s due', 'Після 18:00 напередодні здачі', 'Sau 18:00 ngày trước hạn nộp') },
      { id: 'eventReminder', module: 'Events',
        label: nt('Připomenutí akcí', 'Event reminders', 'Нагадування про події', 'Nhắc nhở sự kiện') }
    ];
  }

  function availableNotification(n) {
    var user = u();
    if (!user.data) return true;
    if (n.id === 'payments' && ['student', 'parent', 'controller'].indexOf(user.role()) < 0) return false;
    return n.right ? user.hasRight(n.module, n.right) : user.hasModule(n.module);
  }

  function notificationPrefs(pid) {
    return Object.assign({}, BK.SETTING_DEFAULTS.notify, BK.setting('notify'), pid && BK.setting('notify.' + pid));
  }

  function notificationControls(profile) {
    var local = true;
    var panel = h('div', { class: 'st-notifications' });
    var scope = ui.segmented({
      items: [
        { id: true, label: nt('Tento účet', 'This account', 'Цей акаунт', 'Tài khoản này') },
        { id: false, label: nt('Výchozí', 'Defaults', 'Типові', 'Mặc định') }
      ],
      value: local,
      onChange: function (v) { local = v; draw(); }
    });
    scope.el.setAttribute('aria-label', t('Notifikace'));
    function draw() {
      var key = local ? 'notify.' + profile.id : 'notify';
      var prefs = notificationPrefs(local && profile.id);
      panel.textContent = '';
      var reset = ui.button({
        label: nt('Použít výchozí nastavení', 'Use defaults', 'Відновити типові налаштування', 'Dùng cài đặt mặc định'),
        kind: 'tertiary',
        onClick: function () {
          BK.setSetting(key, null);
          draw();
          scope.el.querySelector('.on').focus();
        }
      });
      reset.disabled = !BK.setting(key);
      function save(id, value) {
        prefs[id] = value;
        var next = Object.assign({}, BK.setting(key));
        next[id] = value;
        BK.setSetting(key, next);
        reset.disabled = false;
      }
      function toggle(n, details) {
        if (details) details.hidden = !prefs[n.id];
        return ui.toggle({
          label: n.label,
          meta: n.meta,
          checked: !!prefs[n.id],
          onChange: function (on) {
            save(n.id, on);
            if (details) {
              details.hidden = !on;
              details.classList.toggle('bk-reveal', on);
            }
            if (on && n.id !== 'quiet') {
              BK.native.notificationsAllowed().then(function (ok) {
                if (ok === false) return BK.native.requestNotificationPermission();
              }).catch(function (e) { ui.toast(ui.errorText(e)); });
            }
          }
        }).el;
      }
      var scopeNote = h('p', { class: 'muted' }, local ? t('Pro účet {name}', { name: profName(profile) }) :
        nt('Platí pro všechny účty bez vlastní volby.', 'Applies to all accounts unless overridden.', 'Для всіх акаунтів без власних налаштувань.', 'Áp dụng cho mọi tài khoản chưa tùy chỉnh.'));
      panel.appendChild(daybook() ? scopeNote : ui.card([scopeNote, local ? reset : null]));
      var changes = (local ? NOTIFY.filter(availableNotification) : NOTIFY).map(function (n) { return toggle(n); });
      if (changes.length) panel.appendChild(ui.list(changes));
      var rows = [];
      reminders().forEach(function (n) {
        if (local && !availableNotification(n)) return;
        if (n.id !== 'eventReminder') {
          rows.push(toggle(n));
          return;
        }
        var options = [1, 3, 6, 12, 24].map(function (hours) { return [hours, hours + nt(' h', ' h', ' год', ' giờ')]; });
        var lead = h('div', { class: 'st-before' }, pickRow(daybook() ? null : 'clock', nt('Před začátkem', 'Before the start', 'До початку', 'Trước khi bắt đầu'),
          options, prefs.eventHours || 12, function (hours) { save('eventHours', hours); }));
        rows.push(toggle(n, lead), lead);
      });
      if (rows.length) panel.append(ui.section(nt('Připomenutí', 'Reminders', 'Нагадування', 'Lời nhắc')), ui.list(rows));
      function clock(id, label, fallback) {
        var field = ui.field({ type: 'time', label: label, value: prefs[id] || fallback });
        field.input.addEventListener('change', function () {
          if (!field.value()) field.value(prefs[id] || fallback);
          else save(id, field.value());
        });
        return field.el;
      }
      var clocks = [
        clock('quietFrom', nt('Od', 'From', 'З', 'Từ'), '22:00'),
        clock('quietTo', nt('Do', 'Until', 'До', 'Đến'), '07:00'),
        h('p', { class: 'muted' }, nt('Stejné časy ztišení vypnou.', 'Matching times turn quiet hours off.', 'Однаковий час вимикає тихі години.', 'Hai mốc giờ giống nhau sẽ tắt giờ yên tĩnh.'))
      ];
      var times = h('div', { class: 'st-times' }, daybook() ? clocks : ui.card(clocks));
      var quiet = toggle({ id: 'quiet',
        label: nt('Doba klidu', 'Quiet hours', 'Тихі години', 'Giờ yên tĩnh'),
        meta: nt('Změny se stáhnou bez upozornění.', 'Updates sync silently and won’t alert you later.', 'Зміни завантажуються без сповіщень.', 'Đồng bộ mà không gửi thông báo sau đó.')
      }, times);
      if (daybook()) {
        panel.appendChild(ui.list([quiet, times]));
        if (local) panel.appendChild(reset);
      } else panel.append(ui.list([quiet]), times);
    }
    draw();
    return h('div', { class: 'st-scope' }, scope.el, panel);
  }

  var PERSONAL = [
    { id: 'timetable', key: 'timetable.tab', def: 'this', mode: 'mirror', paths: ['rozvrh'], label: 'Rozvrh', gradient: 'timetable', icon: 'layout-board',
      ok: function (u) { return u.hasModule('Timetable'); },
      tabs: [['this', 'Týdenní rozvrh'], ['next', 'Příští týden'], ['perm', 'Stálý'], ['cal', 'Kalendář']] },
    { id: 'marks', key: 'marks.tab', def: 'by-subject', mode: 'reset', paths: ['znamky'], label: 'Známky', gradient: 'marks', icon: 'mark-1',
      ok: function (u) { return u.hasRight('Marks', 'ShowMarks'); },
      tabs: [['by-date', 'Podle data'], ['by-subject', 'Podle předmětu']] },
    { id: 'semester', key: 'marks.semesterTab', def: 'znamky', mode: 'reset', paths: ['pololeti', 'opatreni'], label: 'Pololetí', gradient: 'semester', icon: 'semester',
      ok: function (u) { return u.hasModule('semester'); },
      tabs: [['znamky', 'Známky'], ['prehled', 'Přehled'], ['opatreni', 'Výchovná opatření']] },
    { id: 'marking', key: 'marking.tab', def: 'entry', mode: 'none', paths: ['klasifikace'], label: 'Klasifikace', gradient: 'marks', icon: 'clipboard-check',
      ok: function (u) { return u.isTeacher() && u.hasModule('Marking'); },
      tabs: [['entry', 'Zápis klasifikace'], ['sheet', 'Známkovací arch']] },
    { id: 'homework', key: 'homework.tab', def: 'current', mode: 'none', paths: ['ukoly'], label: 'Domácí úkoly', gradient: 'homework', icon: 'home-edit',
      ok: function (u) { return u.hasModule('Homeworks'); },
      tabs: [['current', 'Aktuální'], ['after', 'Po odevzdání'], ['closed', 'Uzavřené']] },
    { id: 'gdpr', key: 'gdpr.defaultTab', def: 'souhlasy', mode: 'mirror', paths: ['gdpr'], label: 'GDPR', gradient: 'gdpr', icon: 'shield',
      ok: function (u) { return u.hasModule('Gdpr'); },
      tabs: [['souhlasy', 'Přehled souhlasů'], ['poverenec', 'Pověřenec']] },
    { id: 'events', key: 'events.tab', def: 'upcoming', mode: 'none', paths: ['akce'], label: 'Plán akcí', gradient: 'events', icon: 'map-2',
      ok: function (u) { return u.hasModule('Events'); },
      tabs: [['upcoming', 'Nadcházející'], ['passed', 'Minulé']] },
    { id: 'classbook', key: 'classbook.tab', def: 'lesson', mode: 'mirror', paths: ['trida'], label: 'Třídní kniha', gradient: 'classbook', icon: 'notebook',
      ok: function (u) { return u.isTeacher() && u.hasModule('ClassBook'); },
      tabs: [['lesson', 'Zápis hodiny'], ['absence', 'Zápis absence']] },
    { id: 'absence', key: 'absence.tab', def: 'subject', mode: 'reset', paths: ['absence'], label: 'Absence', gradient: 'absence', icon: 'door-exit',
      ok: function (u) { return u.hasRight('Absence', 'ShowAbsence'); },
      tabs: [['subject', 'Zameškanost'], ['daily', 'Po dnech'], ['monthly', 'Po měsících']] }
  ];

  var WEEK_KEY = 'timetable.weekStart';
  var WEEK_START = [['monday', 'Pondělí'], ['saturday', 'Sobota'], ['sunday', 'Neděle']];

  var VAR_LABELS = {
    '--bg': 'Pozadí', '--surface': 'Karty', '--surface-2': 'Vnořené plochy', '--surface-3': 'Výrazné plochy',
    '--border': 'Linky', '--nav-bg': 'Navigace', '--appbar-bg': 'Horní lišta', '--text': 'Text', '--text-2': 'Popisky',
    '--text-3': 'Nápovědy a data', '--appbar-text': 'Text horní lišty', '--nav-inactive': 'Neaktivní položky',
    '--accent': 'Akcent', '--accent-text': 'Text na akcentu', '--accent-soft': 'Jemný akcent', '--nav-active': 'Aktivní položka',
    '--ok': 'Úspěch', '--warn': 'Upozornění', '--danger': 'Chyba', '--change': 'Změna', '--change-soft': 'Pozadí změny',
    '--cancel': 'Odpadá', '--cancel-soft': 'Pozadí odpadlé hodiny', '--added': 'Přidaná hodina',
    '--added-soft': 'Pozadí přidané hodiny', '--ongoing': 'Probíhající hodina', '--ongoing-soft': 'Pozadí probíhající hodiny',
    '--released': 'Uvolněn', '--released-soft': 'Pozadí uvolnění', '--allday': 'Volný den', '--mark-1': 'Známka 1',
    '--mark-2': 'Známka 2', '--mark-3': 'Známka 3', '--mark-4': 'Známka 4', '--mark-5': 'Známka 5',
    '--radius-s': 'Malé zaoblení', '--radius-m': 'Střední zaoblení', '--radius-l': 'Velké zaoblení',
    '--shadow': 'Stín karet', '--font': 'Písmo', '--font-mono': 'Písmo čísel'
  };

  var SUBJECT_COLORS = ['#00A2E2', '#0042C1', '#9164F6', '#E500A4', '#E60060', '#CB2424', '#DA6F0B', '#F9820B',
    '#66A50D', '#20BB59', '#0EA473', '#637A82'];

  var TYPE_TEXT = { student: 'Žák', parents: 'Rodič', parent: 'Rodič', controller: 'Controller', teacher: 'Učitel' };
  var ROLE_RING = { parents: 'parent', parent: 'parent', controller: 'parent', teacher: 'teacher' };

  function u() { return BK.user; }

  function pid() { return BK.profile ? BK.profile.id : ''; }

  function clone(o) { return JSON.parse(JSON.stringify(o || {})); }

  function obj(key) {
    var v = BK.setting(key, {});
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  }

  function pmod(id) { return PERSONAL.filter(function (m) { return m.id === id; })[0] || null; }

  function valid(list, v, def) {
    return list.some(function (x) { return x[0] === v; }) ? v : def;
  }

  function stored(id, m, field) {
    var p = obj('personal')[id];
    return p && p[m] ? p[m][field] : undefined;
  }

  function store(id, m, field, value) {
    if (!id) return;
    var all = clone(obj('personal'));
    all[id] = all[id] || {};
    all[id][m] = all[id][m] || {};
    all[id][m][field] = value;
    BK.setSetting('personal', all);
  }

  function wired(m) { return m.mode !== 'none'; }

  function tabOf(m, id) {
    var v = stored(id, m.id, 'tab');
    if (v === undefined && id === pid() && m.mode === 'mirror') v = BK.setting(m.key, m.def);
    return valid(m.tabs, v, m.def);
  }

  function weekOf(id) {
    var v = stored(id, 'timetable', 'weekStart');
    if (v === undefined && id === pid()) v = BK.setting(WEEK_KEY, 'monday');
    return valid(WEEK_START, v, 'monday');
  }

  function inModule(m, path) {
    path = String(path || '');
    return m.paths.some(function (p) { return path === p || path.indexOf(p + '/') === 0; });
  }

  function applyDefaults(path) {
    if (!pid()) return;
    PERSONAL.forEach(function (m) {
      if (!wired(m) || (u().data && !m.ok(u()))) return;
      if (m.mode === 'reset' && inModule(m, path)) return;
      var v = tabOf(m, pid());
      if (BK.setting(m.key, null) !== v) BK.setSetting(m.key, v);
    });
    var w = weekOf(pid());
    if (BK.setting(WEEK_KEY, null) !== w) BK.setSetting(WEEK_KEY, w);
  }

  function curPath() {
    var c = BK.router.current();
    return c ? c.path : '';
  }

  function setTab(m, id, v) {
    store(id, m.id, 'tab', v);
    if (id === pid() && wired(m) && !(m.mode === 'reset' && inModule(m, curPath())) && BK.setting(m.key, null) !== v) BK.setSetting(m.key, v);
  }

  function setWeek(id, v) {
    store(id, 'timetable', 'weekStart', v);
    if (id === pid() && BK.setting(WEEK_KEY, null) !== v) BK.setSetting(WEEK_KEY, v);
  }

  function modsOf(id) {
    var list;
    if (id === pid() && u().data) list = PERSONAL.filter(function (m) { return m.ok(u()); });
    else {
      var ids = obj('personal.mods')[id];
      if (!Array.isArray(ids)) return null;
      list = PERSONAL.filter(function (m) { return ids.indexOf(m.id) >= 0; });
    }
    return list.filter(wired);
  }

  function syncPersonal(data) {
    var cur = pid();
    if (!cur || BK.profile.oneTime) return;
    var last = BK.setting('personal.pid', null);
    if (last !== cur) {
      var alive = (BK.profiles || []).some(function (p) { return p.id === last; });
      if (last && alive) {
        var all = clone(obj('personal'));
        var dirty = false;
        all[last] = all[last] || {};
        PERSONAL.forEach(function (m) {
          if (m.mode !== 'mirror' || (all[last][m.id] && all[last][m.id].tab !== undefined)) return;
          var v = BK.setting(m.key, undefined);
          if (v === undefined || v === null) return;
          all[last][m.id] = all[last][m.id] || {};
          all[last][m.id].tab = v;
          dirty = true;
        });
        var w = BK.setting(WEEK_KEY, undefined);
        if (w && !(all[last].timetable && all[last].timetable.weekStart)) {
          all[last].timetable = all[last].timetable || {};
          all[last].timetable.weekStart = w;
          dirty = true;
        }
        if (dirty) BK.setSetting('personal', all);
      }
      if (last) {
        PERSONAL.forEach(function (m) {
          if (m.mode !== 'mirror' || stored(cur, m.id, 'tab') !== undefined) return;
          if (BK.setting(m.key, null) !== m.def) BK.setSetting(m.key, m.def);
        });
        if (stored(cur, 'timetable', 'weekStart') === undefined && BK.setting(WEEK_KEY, null) !== 'monday') BK.setSetting(WEEK_KEY, 'monday');
      }
      BK.setSetting('personal.pid', cur);
    }
    applyTransfer();
    applyDefaults(curPath());
    if (data) {
      var ids = PERSONAL.filter(function (m) { return m.ok(u()); }).map(function (m) { return m.id; });
      var mods = obj('personal.mods');
      if (JSON.stringify(mods[cur] || null) !== JSON.stringify(ids)) {
        mods = clone(mods);
        mods[cur] = ids;
        BK.setSetting('personal.mods', mods);
      }
      pruneOrphans();
    }
  }

  BK.events.on('user', function (data) {
    try { syncPersonal(data); } catch (e) { console.error(e); }
  });

  BK.events.on('route', function (c) {
    try { applyDefaults(c && c.path); } catch (e) { console.error(e); }
  });

  BK.events.on('setting', function (e) {
    if (!e || !pid()) return;
    var id = pid();
    if (e.key === WEEK_KEY) {
      if (valid(WEEK_START, e.value, null) && stored(id, 'timetable', 'weekStart') !== e.value) store(id, 'timetable', 'weekStart', e.value);
      return;
    }
    PERSONAL.forEach(function (m) {
      if (m.mode !== 'mirror' || e.key !== m.key) return;
      if (valid(m.tabs, e.value, null) && stored(id, m.id, 'tab') !== e.value) store(id, m.id, 'tab', e.value);
    });
  });

  if (!BK.personal) {
    BK.personal = {
      MODULES: PERSONAL,
      tab: function (module, fallback) {
        var m = pmod(module);
        return m ? tabOf(m, pid()) : fallback;
      },
      weekStart: function () { return weekOf(pid()); }
    };
  }

  function cssDecode(css) {
    return String(css || '').replace(/\r\n?|\f/g, '\n').replace(/"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|\/\*[\s\S]*?(\*\/|$)/g, function (s) {
      return s.startsWith('/*') ? ' ' : s;
    }).replace(/\\([0-9a-fA-F]{1,6})[ \t\n\r\f]?|\\([\s\S])/g, function (all, hex, ch) {
      if (hex) {
        var n = parseInt(hex, 16);
        return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '�';
      }
      return ch === '\n' ? '' : ch;
    });
  }

  function safeTarget(v) {
    v = String(v || '').replace(/^\s+|\s+$/g, '').replace(/^(['"])([\s\S]*)\1$/, '$2').replace(/^\s+|\s+$/g, '');
    if (/^data:/i.test(v)) return true;
    if (/[\\\u0000-\u001f]/.test(v)) return false;
    return !/^([a-z][a-z0-9+.-]*:|\/\/|\/\\)/i.test(v);
  }

  function closeParen(s, i) {
    var depth = 1;
    var q = null;
    for (; i < s.length; i++) {
      var c = s.charAt(i);
      if (q) {
        if (c === q) q = null;
      } else if (c === '"' || c === "'") q = c;
      else if (c === '(' && ++depth > 32) return -1;
      else if (c === ')' && --depth === 0) return i;
    }
    return s.length;
  }

  function cssError(css) {
    if (typeof css !== 'string' || css.length > 100000) return t('CSS je příliš dlouhé');
    var s = cssDecode(css).toLowerCase();
    var bad = t('Vzdálené zdroje (@import, url s adresou) nejsou povolené');
    if (/@import|javascript\s*:|expression\s*\(/.test(s)) return bad;
    var re = /(^|[^a-z0-9_-])((?:-[a-z]+-)?(?:url|image-set|image|src|cross-fade))\s*\(/g;
    var m;
    while ((m = re.exec(s))) {
      var start = m.index + m[0].length;
      var end = closeParen(s, start);
      if (end < 0) return bad;
      var inner = s.slice(start, end);
      // The next URL may start immediately inside image-set() or cross-fade().
      re.lastIndex = start - 1;
      if (/\b(?:var|attr|env)\s*\(/.test(inner)) return bad;
      if (/url$/.test(m[2]) && !/^\s*['"]/.test(inner)) {
        if (!safeTarget(inner)) return bad;
        continue;
      }
      var strs = inner.match(/"[^"]*"|'[^']*'/g) || [];
      for (var i = 0; i < strs.length; i++) if (!safeTarget(strs[i])) return bad;
    }
    return null;
  }

  (function () {
    var orig = BK.themes && BK.themes.setCustomCss;
    if (!orig || orig.guarded) return;
    var guarded = function (css) {
      var err = cssError(css);
      if (err) throw new Error(err);
      return orig.call(BK.themes, css);
    };
    guarded.guarded = true;
    BK.themes.setCustomCss = guarded;
    BK.themes.cssError = cssError;
    var baseLoad = BK.loadSettings;
    BK.loadSettings = function () {
      return baseLoad.apply(this, arguments).then(function (st) {
        var css = BK.settings.customCss;
        if (css && cssError(css)) {
          BK.settings.customCss = '';
          if (st && typeof st === 'object') st.customCss = '';
          setTimeout(function () {
            if (typeof BK.setting('vzhled.cssDraft', null) !== 'string') BK.setSetting('vzhled.cssDraft', css);
            BK.setSetting('customCss', '');
          }, 0);
        }
        return st;
      });
    };
    BK.events.on('setting', function (e) {
      if (!e || e.key !== 'customCss' || !e.value || !cssError(e.value)) return;
      BK.settings.customCss = '';
      setTimeout(function () { BK.setSetting('customCss', ''); }, 0);
    });
  })();

  function names() {
    var v = BK.setting('accounts.names', {});
    return v && typeof v === 'object' ? v : {};
  }

  function profName(p) {
    if (!p) return '';
    if (BK.mod('privacy')) return BK.maskedName(p);
    return names()[p.id] || p.name || p.username || '';
  }

  function label(list, value) {
    var it = list.filter(function (x) { return x[0] === value; })[0];
    return it ? t(it[1]) : '';
  }

  function pick(title, options, value, onPick) {
    var s = ui.sheet({
      title: title,
      content: h('div', { class: 'pick-list' }, options.map(function (o) {
        var on = o[0] === value;
        return ui.row({
          title: t(o[1]),
          meta: o[2] ? t(o[2]) : null,
          active: on,
          trailing: on ? ui.icon('check', 20, 'pick-check') : h('span'),
          onClick: function () {
            s.close();
            if (!on) onPick(o[0]);
          }
        });
      }))
    });
    return s;
  }

  function pickRow(icon, title, options, value, onPick) {
    var r = ui.row({
      icon: icon,
      cls: icon && 'pref-' + icon,
      title: t(title),
      value: label(options, value) || '',
      chevron: true,
      onClick: function () {
        pick(title, options, value, function (v) {
          value = v;
          var val = r.querySelector('.row-value');
          if (val) val.textContent = label(options, v);
          onPick(v);
        });
      }
    });
    return r;
  }

  function navRow(icon, title, meta, href) {
    return ui.row({ icon: icon, cls: 'pref-' + icon, title: t(title), meta: meta ? t(meta) : null, chevron: true, onClick: function () { BK.go(href); } });
  }

  function banner(kind, text, action) {
    return h('div', { class: 'st-banner ' + kind, role: 'status' },
      ui.icon(kind === 'ok' ? 'circle-check' : 'alert-triangle', 20),
      h('div', { class: 'st-banner-text' }, h('span', null, text), action || null));
  }

  function statusDot(kind) {
    return h('span', { class: 'st-dot ' + kind });
  }

  function copyText(text) {
    var done = function () { ui.toast(t('Zkopírováno do schránky')); };
    var fallback = function () {
      var ta = h('textarea', { class: 'st-clip', readonly: true });
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      if (ok) done();
      else BK.native.share(text).catch(function () {});
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }

  function themeOptions() {
    var group = BK.themes.group();
    return BK.themes.listPresets().filter(function (p) { return p.custom || p.group === group; })
      .map(function (p) { return [p.id, p.label]; });
  }

  function startOptions() {
    var opts = [[BK.home, 'Přehled']];
    (BK.visibleModules ? BK.visibleModules() : []).forEach(function (m) {
      if (!m.web && m.route && m.route.indexOf('?') < 0) opts.push([m.route, m.label]);
    });
    return opts;
  }

  function schoolName() {
    var n = (BK.profile && BK.profile.schoolName) || (u().data && u().data.SchoolOrganizationName) || '';
    return /^n[aá]zev [sš]koly$/i.test(String(n).trim()) ? '' : n;
  }

  function connection() {
    if (navigator.onLine === false) return t('Žádné připojení');
    var c = navigator.connection;
    var type = c && c.type;
    if (type === 'wifi' || type === 'ethernet') return t('Wi-Fi');
    if (type === 'cellular') return t('Datové připojení');
    if (type === 'none') return t('Žádné připojení');
    return t('Jiné, neznámé');
  }

  function lastSyncText() {
    var ts = BK.setting('sync.last', 0);
    if (!ts) return t('Zatím neproběhla ručně');
    var d = new Date(ts);
    return t('Naposledy {time}', { time: BK.util.sameDay(d, new Date()) ? BK.util.fmtTime(d) : BK.util.fmtDateTime(d) });
  }

  function syncNow(row) {
    if (row.disabled) return;
    row.disabled = true;
    row.classList.add('st-busy');
    BK.native.syncNow().then(function (r) {
      if (r && r.ok) {
        BK.setSetting('sync.last', Date.now());
        ui.toast(r.notified ? t('Synchronizováno, nová upozornění: {n}', { n: r.notified }) : t('Synchronizováno, žádné novinky'));
        if (BK.updateBadges) BK.updateBadges(false);
      } else {
        ui.toast((r && r.error) || t('Synchronizace se nezdařila'));
      }
    }, function (e) {
      ui.toast(ui.errorText(e));
    }).then(function () {
      row.disabled = false;
      row.classList.remove('st-busy');
      var meta = row.querySelector('.row-meta');
      if (meta) meta.textContent = lastSyncText();
    });
  }

  function syncRow() {
    var r = ui.row({ icon: 'refresh', title: t('Synchronizovat nyní'), meta: lastSyncText(), onClick: function () { syncNow(r); }, chevron: false });
    r.classList.add('st-sync');
    return r;
  }

  function systemState() {
    return Promise.all([
      BK.native.notificationsAllowed().catch(function () { return null; }),
      BK.ios ? BK.native.call('backgroundRefresh').catch(function () { return null; }) :
        BK.native.batteryOptimized().catch(function () { return null; })
    ]).then(function (r) { return { notify: r[0], battery: BK.ios ? null : r[1], refreshOff: BK.ios && r[1] === false }; });
  }

  function onReturn(fn) {
    var handler = function () { if (document.visibilityState === 'visible') fn(); };
    if (BK.ios) {
      BK.events.on('resume', fn);
      return function () { BK.events.off('resume', fn); };
    }
    document.addEventListener('visibilitychange', handler);
    return function () { document.removeEventListener('visibilitychange', handler); };
  }

  var refreshWarning = 'Aktualizace na pozadí jsou vypnuté. Zkontrolujte nastavení iPhonu a režim nízké spotřeby.';
  function refreshSettingsButton() {
    return ui.button({ label: 'Otevřít nastavení', kind: 'tertiary', size: 's', onClick: function () {
      BK.native.call('openAppSettings').then(function (ok) { if (!ok) ui.toast(ui.errorText()); }, function () { ui.toast(ui.errorText()); });
    } });
  }

  function renderNotifications(el) {
    if (!BK.profile || BK.profile.oneTime) return BK.go('#/nastaveni', true);
    var warn = h('div', { class: 'st-warn-slot' });
    var seg = ui.segmented({
      items: [{ id: 15, label: '15 min' }, { id: 30, label: '30 min' }, { id: 60, label: '60 min' }],
      value: +BK.setting('syncMinutes', 30),
      onChange: function (v) { BK.setSetting('syncMinutes', v); }
    });
    var interval = t(BK.ios ? 'Nejkratší interval kontroly' : 'Kontrolovat změny každých');
    var syncCard = ui.card([
      h('div', { class: 'st-card-head' }, h('span', { class: 'st-card-title' }, interval)),
      seg.el,
      BK.ios ? h('p', { class: 'muted' }, t('Čas kontroly na pozadí určuje iOS.')) : null
    ], { cls: 'st-syncard' });
    seg.el.setAttribute('aria-label', interval);
    el.append(warn, notificationControls(BK.profile), syncCard, ui.list([syncRow()]));

    function refreshWarn() {
      systemState().then(function (s) {
        warn.textContent = '';
        if (s.notify === false) {
          warn.appendChild(banner('warn', t('Notifikace v systému nejsou povoleny'),
            ui.button({ label: 'Povolit notifikace', kind: 'tertiary', size: 's', onClick: function () { BK.native.requestNotificationPermission().then(refreshWarn, function () {}); } })));
        } else if (s.refreshOff) {
          warn.appendChild(banner('warn', t(refreshWarning), refreshSettingsButton()));
        } else if (s.battery === true) {
          warn.appendChild(banner('warn', t('Aplikace má zapnuté optimalizace baterie. Nastavení změňte pro hladký chod aplikace.'),
            ui.button({ label: 'Otevřít nastavení', kind: 'tertiary', size: 's', onClick: function () { BK.native.openBatterySettings().catch(function () {}); } })));
        }
      });
    }
    refreshWarn();
    return onReturn(refreshWarn);
  }

  function renderSettings(el) {
    var logged = !!BK.profile;
    var modern = daybook();
    var user = u();
    var accounts = modern && logged ? ui.row({
      lead: avatarOf(BK.profile, 58), cls: 'st-profile', title: profName(BK.profile),
      meta: [t('Účty'), !BK.mod('privacy') && BK.profile.className].filter(Boolean).join(' · '), href: '#/ucty'
    }) : navRow('users', 'Účty', logged ? null : 'Přidat nový profil', '#/ucty');
    if (modern) el.appendChild(ui.list([accounts]));
    var general = [
      navRow('palette', 'Vzhled', null, '#/vzhled'),
      pickRow('sun', 'Motiv', themeOptions(), BK.themes.active(), function (v) {
        var group = BK.themes.group();
        BK.themes.apply(v);
        if (BK.themes.group() !== group) BK.router.refresh();
      }),
      pickRow('language', 'Jazyk', BK.languages.map(function (l) { return [l.id, l.label]; }), BK.lang, function (v) { BK.setLanguage(v); })
    ];
    var defaults = modern ? [] : general;
    var notifications;
    if (logged) {
      general.unshift(navRow('adjustments', 'Úpravy Baka', null, '#/mods'));
      if (modern && !BK.profile.oneTime) {
        notifications = navRow('bell', 'Notifikace', null, '#/nastaveni/notifikace');
        general.push(notifications);
      }
      defaults.push(pickRow('home', 'Úvodní obrazovka', startOptions(), BK.setting('startScreen', BK.home), function (v) {
        BK.setSetting('startScreen', v);
      }));
      if (user.data && user.hasModule('Timetable')) {
        defaults.push(pickRow('layout-board', 'Zobrazení rozvrhu', [['week', 'Týden'], ['day', 'Den']],
          BK.setting('timetableView', 'week') === 'day' ? 'day' : 'week', function (v) { BK.setSetting('timetableView', v); }));
      }
    }
    if (!modern) el.appendChild(ui.section('Obecné'));
    el.appendChild(ui.list(general, { cls: 'list st-options' }));

    var cleanup;
    if (!modern && logged && !BK.profile.oneTime) {
      el.appendChild(ui.section('Notifikace'));
      cleanup = renderNotifications(el);
    }

    if (logged) {
      var personalRows = modern ? defaults : [];
      var showName = !modern && PERSONAL.some(function (m) { return user.data && m.ok(user); });
      personalRows.push(navRow(modern ? 'calendar' : 'adjustments', 'Výchozí záložky a týden',
        showName ? t('Pro účet {name}', { name: profName(BK.profile) }) : null, '#/nastaveni/uzivatelske'));
      if (user.data && (user.hasModule('Subjects') || user.hasModule('Timetable'))) {
        personalRows.push(navRow('books', 'Předměty', modern ? null : 'Vlastní přezdívky a barvy předmětů', '#/vzhled/predmety'));
      }
      if (window.Android && !BK.profile.oneTime && user.hasModule('Timetable')) {
        personalRows.push(ui.row({ icon: modern ? 'plus' : 'layout-board', cls: 'pref-widget', title: t('Přidat widget rozvrhu'), chevron: !modern, onClick: function () {
          BK.native.pinWidget().then(function (ok) {
            if (!ok) ui.toast(t('Přidejte widget z domovské obrazovky.'));
          });
        } }));
      }
      el.append(ui.section('Uživatelské nastavení'), ui.list(personalRows, { cls: 'list st-options' }));
    }

    var trouble = ui.row({ icon: 'bug', title: t('Řešení potíží'), chevron: true, onClick: function () { BK.go('#/nastaveni/potize'); } });
    var other = [trouble, navRow('info-circle', 'O aplikaci', null, '#/o-aplikaci')];
    if (!modern) other.unshift(accounts);
    el.append(ui.section('Ostatní'), ui.list(other, { cls: 'list st-options' }));
    systemState().then(function (s) {
      var bad = s.notify === false || s.battery === true || s.refreshOff;
      var lead = (notifications || trouble).querySelector('.row-icon');
      if (lead && (s.notify !== null || s.battery !== null)) lead.appendChild(statusDot(bad ? 'warn' : 'ok'));
      if (notifications && bad) notifications.querySelector('.row-text').appendChild(h('span', { class: 'row-meta' },
        t(s.notify === false ? 'Notifikace v systému nejsou povoleny' : s.refreshOff ? refreshWarning : 'Optimalizace baterie')));
    });
    return cleanup;
  }

  function profileById(id) {
    return (BK.profiles || []).filter(function (p) { return p.id === id; })[0] || (BK.profile && BK.profile.id === id ? BK.profile : null);
  }

  function targetId(query) {
    var q = query && query.profil;
    return q && profileById(q) ? q : pid();
  }

  function onceName(p) {
    if (!p) return '';
    return oneTimeIds().indexOf(p.id) >= 0 ? t('Jednorázové přihlášení - {name}', { name: profName(p) }) : profName(p);
  }

  function personalMeta(m, id) {
    var meta = t('Výchozí záložka') + ': ' + label(m.tabs, tabOf(m, id));
    if (m.id === 'timetable') meta += ' | ' + t('Zobrazit rozvrh na další týden od:') + ' ' + label(WEEK_START, weekOf(id));
    return meta;
  }

  function renderPersonal(el, params, query) {
    var id = targetId(query);
    var p = profileById(id);
    var profs = BK.profiles || [];
    if (id !== pid()) ui.setSubtitle(profName(p));
    var who = ui.row({
      lead: p ? avatarOf(p, 40, id === pid()) : ui.avatar('', 40),
      title: onceName(p),
      meta: BK.mod('privacy') ? null : [p && p.className, p && p.schoolName].filter(Boolean).join(' | ') || null,
      value: profs.length > 1 ? t('Změnit') : null,
      chevron: profs.length > 1,
      onClick: profs.length > 1 ? function () {
        pick('Účet', profs.map(function (o) {
          return [o.id, onceName(o), o.id === pid() ? 'Aktivní účet' : (!BK.mod('privacy') && o.schoolName || null)];
        }), id, function (v) { BK.go('#/nastaveni/uzivatelske' + (v === pid() ? '' : '?profil=' + BK.util.enc(v)), true); });
      } : null
    });
    var photo = p && !BK.mod('privacy') ? photoRow(p, function () { BK.go(location.hash, true); }) : null;
    el.append(ui.section('Účet'), ui.list(photo ? [who, photo] : [who]));
    var mods = modsOf(id);
    if (mods === null) {
      el.append(ui.card(h('div', { class: 'state' }, h('p', null, t('Žádné položky')))));
      return;
    }
    if (!mods.length) {
      el.append(ui.card(h('div', { class: 'state' }, h('p', null, t('Žádné položky')))));
      return;
    }
    var q = id === pid() ? '' : '?profil=' + BK.util.enc(id);
    el.append(ui.section('Moduly'), ui.list(mods.map(function (m) {
      return ui.row({
        lead: ui.miniTile({ gradient: m.gradient, icon: m.icon }),
        title: t(m.label),
        meta: daybook() ? null : personalMeta(m, id),
        value: daybook() ? label(m.tabs, tabOf(m, id)) : null,
        chevron: true,
        onClick: function () { BK.go('#/nastaveni/uzivatelske/' + m.id + q); }
      });
    })));
  }

  function radioList(title, options, value, onPick) {
    var rows = [];
    options.forEach(function (o) {
      var r = ui.row({ title: t(o[1]), trailing: daybook() ? ui.icon('check', 21, 'st-tick') : h('span', { class: 'st-radio' }), onClick: function () {
        rows.forEach(function (x) {
          x.classList.toggle('on', x === r);
          x.setAttribute('aria-checked', x === r ? 'true' : 'false');
          x.tabIndex = x === r ? 0 : -1;
        });
        onPick(o[0]);
      } });
      r.classList.add('st-radio-row');
      r.setAttribute('role', 'radio');
      r.setAttribute('aria-checked', o[0] === value ? 'true' : 'false');
      r.tabIndex = o[0] === value ? 0 : -1;
      if (o[0] === value) r.classList.add('on');
      rows.push(r);
    });
    var l = ui.list(rows);
    l.setAttribute('role', 'radiogroup');
    l.setAttribute('aria-label', t(title));
    l.addEventListener('keydown', function (e) {
      var index = rows.indexOf(e.target);
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') index++;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') index--;
      else return;
      e.preventDefault();
      var next = rows[(index + rows.length) % rows.length];
      next.focus();
      next.click();
    });
    return [ui.section(title), l];
  }

  function renderPersonalDetail(el, params, query) {
    var id = targetId(query);
    var m = pmod(params.module);
    var mods = modsOf(id) || [];
    if (!m || mods.indexOf(m) < 0) {
      el.appendChild(ui.card(ui.errorState({ status: 403 })));
      return;
    }
    ui.setTitle(t(m.label), id === pid() ? undefined : profName(profileById(id)));
    el.append(...radioList('Výchozí záložka', m.tabs, tabOf(m, id), function (v) {
      setTab(m, id, v);
      ui.toast(t('Uloženo'));
    }));
    if (m.id === 'timetable') {
      el.append(...radioList('Zobrazit rozvrh na další týden od:', WEEK_START, weekOf(id), function (v) {
        setWeek(id, v);
        ui.toast(t('Uloženo'));
      }));
    }
  }

  function systemLabel(a) {
    return a.sdk ? (BK.ios ? 'iOS ' : 'Android SDK ') + a.sdk : '';
  }

  function renderTrouble(el) {
    var logged = !!BK.profile;
    var canSync = logged && !(BK.ios && BK.profile.oneTime);
    var notifBox = h('div', { class: 'st-checks' });
    var battBox = h('div', { class: 'st-checks' });
    var info = h('div', { class: 'kv-list' });
    var state = { app: null, api: logged && BK.profile.apiVersion ? BK.profile.apiVersion : null, notify: null, battery: null, mods: [] };
    var modBox = h('div', { class: 'kv-list' });

    function check(kind, title, text, action) {
      return h('div', { class: 'st-check' }, statusDot(kind),
        h('div', { class: 'st-check-text' }, h('span', { class: 'st-check-title' }, title), text ? h('span', { class: 'label' }, text) : null, action || null));
    }

    function kv(k, v) {
      return h('div', { class: 'kv' }, h('span', { class: 'k' }, t(k)), h('span', { class: 'v' }, v === null || v === undefined || v === '' ? '-' : String(v)));
    }

    function renderInfo() {
      var a = state.app || {};
      info.textContent = '';
      info.append(
        kv('Verze aplikace', a.versionName ? a.versionName + ' (' + a.versionCode + ')' : null),
        kv('Systém', systemLabel(a)),
        kv('Zařízení', a.device),
        kv('Notifikace', state.notify === null ? null : t(state.notify ? 'Ano' : 'Ne'))
      );
      if (!BK.ios) info.append(kv('Optimalizace baterie', state.battery === null ? null : t(state.battery ? 'Ano' : 'Ne')));
      info.append(kv('Připojení', connection()));
      if (logged) {
        info.append(
          kv('Škola', BK.mod('privacy') ? null : schoolName()),
          kv('Verze školního API', state.api),
          kv('Role', u().data && u().data.UserTypeText),
          kv('ID profilu', BK.mod('privacy') ? null : BK.profile.id)
        );
      }
    }

    function bgText() {
      if (!BK.profile || BK.profile.oneTime) return t('Vypnuto');
      var n = notificationPrefs(BK.profile.id);
      var on = BK.mod('tomorrowBriefing') || NOTIFY.concat(reminders()).some(function (x) { return !!n[x.id] && availableNotification(x); });
      return on ? t(BK.ios ? 'Nejdříve za {n} min, podle iOS' : 'Zapnuto, každých {n} min', { n: +BK.setting('syncMinutes', 30) || 30 }) : t('Vypnuto, žádné notifikace nejsou zapnuté');
    }

    function renderMods() {
      modBox.textContent = '';
      modBox.append(kv('Automatická kontrola', bgText()));
      state.mods.forEach(function (m) {
        modBox.appendChild(kv(m.label, m.ts ? BK.util.fmtDateTime(m.ts) + ' (' + BK.util.fmtRel(m.ts) + ')' : t('Zatím nestaženo')));
      });
    }

    function loadMods() {
      var list = NOTIFY.filter(availableNotification);
      Promise.all(list.map(function (n) {
        var spec = SYNC_SPEC[n.id]();
        return Promise.resolve(BK.api.peek(spec.method, spec.path, spec.body)).then(function (r) { return r && r.ts ? r.ts : null; }, function () { return null; });
      })).then(function (ts) {
        state.mods = list.map(function (n, i) { return { id: n.id, label: SYNC_LABEL[n.id] || n.label, ts: ts[i] }; });
        renderMods();
      });
    }

    function refresh() {
      systemState().then(function (s) {
        state.notify = s.notify;
        state.battery = s.battery;
        notifBox.textContent = '';
        if (s.notify === false) {
          notifBox.append(check('bad', t('Notifikace v systému nejsou povoleny'), null,
            ui.button({ label: 'Povolit notifikace', kind: 'secondary', size: 's', onClick: function () { BK.native.requestNotificationPermission().then(refresh, function () {}); } })));
        } else if (s.notify === true) {
          notifBox.append(check('ok', t('Notifikace jsou povoleny'), t(BK.ios ? 'Čas kontroly na pozadí určuje iOS.' : "Pokud máte stále problém s příjmem notifikací zkontrolujte nastavení 'Optimalizace baterie'.")));
        } else {
          notifBox.append(check('warn', t('Stav notifikací nelze zjistit'), null));
        }
        if (BK.ios) {
          if (s.refreshOff) notifBox.append(check('warn', t(refreshWarning), null, refreshSettingsButton()));
          return renderInfo();
        }
        battBox.textContent = '';
        if (s.battery === true) {
          battBox.append(check('warn', t('Omezení na pozadí může zpozdit upozornění. Povolte aplikaci Baka běh na pozadí.'), null,
            ui.button({ label: 'Otevřít nastavení', kind: 'secondary', size: 's', onClick: function () { BK.native.openBatterySettings().catch(function () {}); } })));
        } else if (s.battery === false) {
          battBox.append(check('ok', t('Telefon neomezuje běh aplikace. Nastavení je v pořádku.'), null));
        } else {
          battBox.append(check('warn', t('Stav optimalizace baterie nelze zjistit'), null));
        }
        renderInfo();
      });
    }

    if (!BK.ios) el.append(ui.section('Optimalizace baterie'), ui.card(battBox));
    if (!BK.ios || canSync) el.append(ui.section('Notifikace'), ui.card(notifBox));
    if (canSync) {
      el.append(ui.section('Synchronizace'), ui.card(modBox),
        ui.list([syncRow()]));
      renderMods();
      loadMods();
    }
    el.append(ui.section('Technické informace'), ui.card(info),
      h('div', { class: 'st-actions' }, ui.button({ label: 'Kopírovat diagnostiku', kind: 'tertiary', icon: 'copy', onClick: function () {
        var a = state.app || {};
        var lines = [
          'Baka ' + (a.versionName || '?') + ' (' + (a.versionCode || '?') + ')',
          (systemLabel(a) || '?') + ', ' + (a.device || '?'),
          t('Verze školního API') + ': ' + (state.api || '-'),
          t('Role') + ': ' + (logged ? BK.user.role() : '-'),
          t('ID profilu') + ': ' + (logged && !BK.mod('privacy') ? BK.profile.id : '-'),
          t('Automatická kontrola') + ': ' + (logged ? bgText() : '-'),
          t('Ruční synchronizace') + ': ' + (logged ? lastSyncText() : '-')
        ].concat(state.mods.map(function (m) {
          return t(m.label) + ': ' + (m.ts ? new Date(m.ts).toISOString() : '-');
        })).concat([
          t('Notifikace') + ': ' + (state.notify === null ? '-' : t(state.notify ? 'Ano' : 'Ne')),
          ...BK.ios ? [] : [t('Systémové optimalizace baterie') + ': ' + (state.battery === null ? '-' : t(state.battery ? 'Ano' : 'Ne'))],
          t('Připojení') + ': ' + connection(),
          t('Jazyk') + ': ' + BK.lang
        ]);
        copyText(lines.join('\n'));
      } })));

    BK.native.appInfo().then(function (a) { state.app = a || {}; renderInfo(); }, function () {});
    if (logged) {
      BK.load(BK.Q.apiInfo, function (d) {
        if (d && d.ApiVersion) state.api = d.ApiVersion;
        renderInfo();
      }, { error: function () {} });
    }
    renderInfo();
    refresh();
    return onReturn(refresh);
  }

  function miniPreview(p) {
    if (p && p.family === 'baka') return [
      h('span', { class: 'mp-db-class' }, h('span', null, '8:55'), h('b', null, t('Fyzika'))),
      h('span', { class: 'mp-original' }, ui.icon('mail', 16), h('span', { class: 'mp-line' }),
        ui.icon('calendar', 16), h('span', { class: 'mp-line' }))
    ];
    if (p && p.uiStyle === 'modern') return [
      h('span', { class: 'mp-db-days' }, nt('P Ú S Č P', 'M T W T F', 'П В С Ч П', 'T2 T3 T4 T5 T6').split(' ').map(function (d, i) {
        return h('span', null, d, h('b', null, i + 7));
      })),
      h('span', { class: 'mp-db-class' },
        h('span', null, '8:55', h('small', null, '9:40')),
        h('span', null, h('b', null, t('Fyzika')), h('small', null, '107')))
    ];
    return [
      h('span', { class: 'mp-bar' }, ui.icon('menu-2', 14), 'Bakaláři'),
      h('span', { class: 'mp-tiles' }, BK.modules.slice(0, 6).map(ui.miniTile))
    ];
  }

  function stylePreview(id) {
    var theme = BK.themes.resolve(id);
    var colors = theme.startsWith('custom:') ? BK.themes.vars(id) : null;
    var p = BK.themes.basePreset(colors ? colors.base : theme);
    var style = p ? p.uiStyle : BK.uiStyle.current();
    var family = p ? p.family : style === 'modern' ? 'apple' : 'classic';
    var sample;
    if (family === 'classic') {
      sample = BK.modules.slice(0, 6).map(ui.miniTile);
    } else if (family === 'baka') {
      sample = [h('b', null, t('Dnes')),
        h('span', { class: 'mp-db-class' }, '8:55', h('b', null, t('Fyzika'))),
        h('span', { class: 'mp-db-class' }, '10:00', h('b', null, t('Matematika')))];
    } else {
      sample = miniPreview(p || { uiStyle: style });
    }
    var pv = h('span', { class: 'vz-pv', 'aria-hidden': 'true', 'data-theme': p ? p.id : 'custom',
      'data-family': family, 'data-ui': style, 'data-history': p && p.history }, sample);
    if (colors) applyVarsTo(pv, colors);
    return pv;
  }

  var lastTheme = 'V nabídce musí zůstat alespoň jeden motiv.';

  function themeNameSheet(name, options) {
    var field = ui.field({ label: 'Název motivu', value: name, maxlength: 40, onEnter: submit });
    function submit() {
      var value = BK.themes.cleanName(field.value());
      if (!value) return field.setError(t('Zadejte název motivu'));
      if (options.taken && options.taken(value)) return field.setError(t('Motiv již existuje'));
      sheet.close();
      options.save(value);
    }
    var sheet = ui.sheet({ title: options.title, content: field.el, actions: [
      ui.button({ label: options.action, size: 'l', block: true, onClick: submit }),
      ui.button({ label: 'Zrušit', kind: 'tertiary', onClick: function () { sheet.close(); } })
    ] });
    field.focus();
  }

  function manageThemes() {
    var presets = BK.themes.listPresets(true);
    var edits = new Map();
    function save() {
      var hidden = presets.filter(function (p) { return !p.box.checked(); }).map(function (p) { return p.id; });
      if (BK.themes.setHidden(hidden, edits)) return true;
      ui.toast(t(lastTheme));
      return false;
    }
    function edit(p) {
      function open() { BK.go('#/vzhled/editor?edit=' + encodeURIComponent(p.label)); }
      if (!edits.size && !presets.some(function (item) { return item.box.checked() === item.hidden; })) return open();
      ui.dialog({ title: 'Uložit změny v seznamu před úpravou motivu?',
        actions: [{ label: 'Zrušit', value: false }, { label: 'Uložit', value: true }] }).then(function (yes) {
        if (yes && save()) open();
      });
    }
    function familyRow(f) {
      var custom = f.id === 'custom';
      var choices = presets.filter(function (p) { return custom ? p.custom : p.family === f.id; });
      if (!choices.length) return null;
      var count = h('span', { class: 'style-count' });
      var bulk = h('button', { type: 'button', class: 'style-bulk', onclick: function () {
        var restore = !choices.some(function (p) { return p.box.checked(); });
        choices.forEach(function (p) { p.box.input.checked = restore; });
        update();
      } });
      function update() {
        var shown = choices.filter(function (p) { return p.box.checked(); }).length;
        count.textContent = shown + ' / ' + choices.length;
        bulk.textContent = t(shown ? 'Skrýt vše' : 'Zobrazit vše');
        bulk.setAttribute('aria-label', bulk.textContent + ': ' + f.label);
      }
      var list = h('div', { class: 'style-variants', hidden: !custom });
      var expand = h('button', { type: 'button', class: 'style-expand', 'aria-expanded': String(custom), onclick: function () {
        list.hidden = !list.hidden;
        expand.setAttribute('aria-expanded', String(!list.hidden));
      } }, ui.icon('chevron-down', 18), h('span', null, f.label), count);
      var family = h('div', { class: 'style-family', 'data-family-id': f.id }, h('div', { class: 'style-family-head' }, expand, bulk), list);
      choices.forEach(function (p) {
        var name = p.family === 'classic' || p.family === 'material' ? p.label.replace(/^(Bakaláři|Material) /, '') : p.shortLabel;
        var box = p.box = ui.checkbox({ label: name, checked: !p.hidden, onChange: update });
        box.input.dataset.id = p.id;
        if (!custom) return list.appendChild(box.el);
        var original = p.label;
        var label = h('span', { class: 'cb-label' }, original);
        box.el.appendChild(label);
        function title() { return t('Možnosti motivu: {name}', { name: p.label }); }
        var options = ui.iconButton('dots-vertical', title(), function () {
          customActions(p, {
            edit: function () { edit(p); },
            rename: function () {
              themeNameSheet(p.label, {
                title: 'Přejmenovat', action: 'Přejmenovat',
                taken: function (value) { return choices.some(function (other) { return other !== p && other.label === value; }); },
                save: function (value) {
                  if (value === original) edits.delete(original);
                  else edits.set(original, value);
                  p.label = label.textContent = value;
                  options.title = title();
                  options.setAttribute('aria-label', options.title);
                }
              });
            },
            remove: function () {
              edits.set(original, null);
              choices.splice(choices.indexOf(p), 1);
              row.remove();
              family.hidden = !choices.length;
              update();
              (choices.length ? expand : sheet.foot.firstElementChild).focus({ preventScroll: true });
            }
          });
        }, 'style-options');
        var row = h('div', { class: 'style-custom' }, box.el, options);
        list.appendChild(row);
      });
      update();
      return family;
    }
    var sheet = ui.sheet({
      cls: 'style-manager', title: 'Spravovat motivy',
      content: [h('p', { class: 'sheet-text' }, t('Zaškrtněte motivy, které chcete v nabídce ponechat.')),
        familyRow({ id: 'custom', label: t('Vlastní motivy') }), BK.themes.allFamilies.map(familyRow)],
      actions: [
        ui.button({ label: 'Uložit', block: true, onClick: function () {
          var row = document.querySelector('.ob-style-row');
          if (!save()) return;
          if (row.isConnected) BK.router.refresh();
          row = document.querySelector('.ob-style-row');
          row.focus({ preventScroll: true });
          row.click();
        } }),
        ui.button({ label: 'Zrušit', kind: 'tertiary', onClick: function () { sheet.close(); } })
      ]
    });
  }

  function styleName() {
    var id = BK.themes.active();
    if (id.startsWith('custom:')) return id.slice(7);
    return BK.themes.allFamilies.find(function (f) { return f.id === BK.themes.family(); }).label;
  }

  function interfaceStyleRow(presets) {
    var row = ui.row({ icon: 'layout-board', title: t('Styl rozhraní'), value: styleName(), cls: 'ob-style-row', onClick: function () {
      var active = BK.themes.active();
      function option(id, name) {
        var selected = id === active;
        return h('button', { type: 'button', class: 'style-option', 'data-id': id, 'aria-pressed': String(selected), onclick: function () {
          sheet.close();
          if (selected) return;
          BK.themes.apply(id);
          document.querySelector('.ob-style-row').focus({ preventScroll: true });
        } }, stylePreview(id), h('span', { class: 'style-name' }, name, selected ? ui.icon('check', 20) : null));
      }
      var families = BK.themes.families;
      var custom = presets.filter(function (p) { return p.custom; });
      var sheet = ui.sheet({
        cls: 'style-picker', title: 'Styl rozhraní',
        headAction: ui.iconButton('x', 'Zavřít', function () { sheet.close(); }),
        content: [
          families.length ? h('div', { class: 'style-grid' }, families.map(function (f) {
            return option(BK.themes.forFamily(f.id), f.label);
          })) : null,
          custom.length ? ui.section('Vlastní motivy') : null,
          custom.length ? h('div', { class: 'style-grid' }, custom.map(function (p) { return option(p.id, p.label); })) : null
        ],
        actions: [
          h('div', { class: 'style-tools' },
            ui.button({ label: 'Nový motiv', cls: 'style-new', kind: 'secondary', size: 's', icon: 'plus', onClick: function () {
              sheet.close();
              BK.go('#/vzhled/editor?new=1');
            } }),
            ui.button({ label: 'Importovat kód', cls: 'style-import-code', kind: 'secondary', size: 's', icon: 'download', onClick: function () {
              importCodeSheet(function () {
                if (row.isConnected) BK.router.refresh();
                document.querySelector('.ob-style-row').focus({ preventScroll: true });
              });
            } }),
            ui.button({ label: 'Spravovat motivy', cls: 'style-manage', kind: 'tertiary', size: 's', onClick: manageThemes }))
        ]
      });
      sheet.body.querySelector('.style-option[aria-pressed="true"]').scrollIntoView({ block: 'nearest' });
    } });
    row.setAttribute('aria-haspopup', 'dialog');
    return ui.list([row, navRow('adjustments', 'Přizpůsobit rozhraní', 'Barvy, rozložení a pohyb ve všech motivech', '#/vzhled/rozhrani')]);
  }

  function applyVarsTo(node, vars) {
    Object.keys(vars || {}).forEach(function (k) {
      if (k.indexOf('--') === 0) node.style.setProperty(k, vars[k]);
    });
    if (vars && vars['color-scheme']) node.style.colorScheme = vars['color-scheme'];
  }

  function presetCard(p, onPick) {
    var pv;
    if (p.auto) {
      pv = h('span', { class: 'vz-pv split' },
        h('span', { class: 'vz-half l', 'data-theme': p.lightId, 'data-family': p.family, 'data-ui': p.uiStyle }, miniPreview(p)),
        h('span', { class: 'vz-half r', 'data-theme': p.darkId, 'data-family': p.family, 'data-ui': p.uiStyle }, miniPreview(p)));
    } else if (p.custom) {
      var colors = p.vars || BK.themes.vars(p.id);
      var base = BK.themes.basePreset(colors.base);
      pv = h('span', { class: 'vz-pv', 'data-theme': base ? base.id : 'custom', 'data-family': base && base.family, 'data-ui': base && base.uiStyle, 'data-history': base && base.history }, miniPreview(base));
      applyVarsTo(pv, colors);
    } else {
      pv = h('span', { class: 'vz-pv', 'data-theme': p.id, 'data-family': p.family, 'data-ui': p.uiStyle, 'data-history': p.history || null }, miniPreview(p));
    }
    var card = h('button', { type: 'button', class: 'vz-preset', 'aria-pressed': 'false', 'aria-label': p.label, title: p.label, onclick: function () { onPick(p, card); } },
      pv, h('span', { class: 'vz-check' }, ui.icon('check', 14)),
      h('span', { class: 'vz-pl' }, p.shortLabel || p.label,
        p.uiStyle === 'classic' ? h('small', null, p.edition.replace(/^Bakaláři /, '')) : null));
    card.dataset.id = p.id;
    return card;
  }

  function customActions(p, manager) {
    var name = p.label;
    var s = ui.sheet({
      cls: 'style-actions', title: t('Možnosti motivu: {name}', { name: name }),
      content: h('div', { class: 'pick-list' },
        ui.row({ icon: 'palette', cls: 'style-edit', title: t('Upravit motiv'), onClick: function () {
          s.close();
          if (manager) manager.edit();
          else BK.go('#/vzhled/editor');
        } }),
        manager ? ui.row({ icon: 'pencil', cls: 'style-rename', title: t('Přejmenovat'), onClick: function () { s.close(); manager.rename(); } }) :
          ui.row({ icon: 'share', title: t('Sdílet kód'), onClick: function () { s.close(); shareCode(p.id); } }),
        ui.row({ icon: 'trash', cls: 'style-delete', title: t('Smazat motiv'), iconColor: '--danger', onClick: function () {
          s.close();
          ui.dialog({ title: 'Smazat motiv?', body: t('Motiv {name} bude odstraněn.', { name: name }),
            actions: [{ label: 'Zrušit', value: false }, { label: 'Smazat', value: true, kind: 'danger' }] }).then(function (yes) {
            if (!yes) return;
            if (manager) return manager.remove();
            if (!BK.themes.deleteCustom(name)) return ui.toast(t(lastTheme));
            BK.router.refresh();
          });
        } }))
    });
  }

  function shareCode(id, code) {
    try { if (!code) code = BK.themes.exportCode(id || BK.themes.active()); } catch (e) {
      ui.toast(e.message);
      return;
    }
    var box = ui.field({ label: 'Kód motivu', type: 'textarea', rows: 4, value: code, readonly: true, mono: true });
    var s = ui.sheet({
      title: 'Sdílet kód',
      content: [h('p', { class: 'sheet-text' }, t('Kód obsahuje barvy motivu a vlastní CSS.')), box.el],
      actions: [
        ui.button({ label: 'Sdílet', icon: 'share', size: 'l', block: true, onClick: function () { BK.native.share(code).catch(function () { copyText(code); }); } }),
        ui.button({ label: 'Kopírovat', kind: 'tertiary', icon: 'copy', onClick: function () { copyText(code); s.close(); } })
      ]
    });
  }

  function importCodeSheet(after) {
    var f = ui.field({ label: 'Kód motivu', type: 'textarea', rows: 4, mono: true, placeholder: 'BAKATHEME1:...' });
    var go = ui.button({ label: 'Vložit a použít', size: 'l', block: true, onClick: function () {
      var parsed;
      try { parsed = BK.themes.parseCode(f.value()); } catch (e) {
        f.setError(e.message);
        return;
      }
      var finish = function (withCss) {
        if (withCss) {
          try { BK.themes.setCustomCss(parsed.css); } catch (e) {
            f.setError(e.message);
            return;
          }
        }
        var res = BK.themes.importCode(f.value());
        BK.themes.apply(res.id, { restore: true });
        s.close();
        ui.toast(t('Motiv {name} byl uložen a použit', { name: res.name }));
        if (after) after(res);
      };
      var cssErr = parsed.css && parsed.css.trim() ? cssError(parsed.css) : null;
      if (cssErr) {
        f.setError(t('CSS v kódu nelze použít: {error}', { error: cssErr }));
        ui.dialog({ title: 'CSS v kódu nelze použít', body: t('{error}. Použít jen barvy motivu?', { error: cssErr }),
          actions: [{ label: 'Zrušit', value: false }, { label: 'Jen barvy', value: true }] }).then(function (v) {
          if (v) finish(false);
        });
      } else if (parsed.css && parsed.css.trim()) {
        ui.dialog({ title: 'Kód obsahuje vlastní CSS', body: t('Nahradí vaše současné CSS. Použít ho?'),
          actions: [{ label: 'Jen barvy', value: 'no' }, { label: 'Použít i CSS', value: 'yes' }] }).then(function (v) {
          if (v) finish(v === 'yes');
        });
      } else finish(false);
    } });
    var s = ui.sheet({
      title: 'Vložit kód',
      content: [h('p', { class: 'sheet-text' }, t('Vložte kód motivu, který začíná BAKATHEME1:')), f.el],
      actions: [go, ui.button({ label: 'Zrušit', kind: 'tertiary', onClick: function () { s.close(); } })]
    });
    setTimeout(function () { f.focus(); }, 300);
  }

  var appIcons = {
    anime: 'Natsuki', chibi: 'Natsuki chibi', classic: 'Bakaláři',
    'rose-anime': 'Růže', rose: 'Růže chibi', mono: 'Mono',
    night: 'Noc', paper: 'Papír', mint: 'Máta'
  };

  function appIconImage(id) {
    return h('img', { src: 'icons/app-' + id + '.svg', alt: '', width: 64, height: 64 });
  }

  // keep one pending launcher change across appearance screen refreshes
  var pendingIcon = null, iconTimer, writingIcon = false;

  function markAppIcon(group) {
    var selected = pendingIcon || BK.setting('appIcon', 'anime');
    Array.prototype.forEach.call(group.children, function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.id === selected));
    });
    group.setAttribute('aria-busy', String(!!pendingIcon));
  }

  function queueAppIcon(id) {
    clearTimeout(iconTimer);
    pendingIcon = id;
    if (!writingIcon) {
      if (id === BK.setting('appIcon', 'anime')) pendingIcon = null;
      if (pendingIcon) iconTimer = setTimeout(saveAppIcon, 600);
    }
    document.querySelectorAll('.vz-icons').forEach(markAppIcon);
  }

  async function saveAppIcon() {
    var id = pendingIcon;
    writingIcon = true;
    try {
      var result = await BK.native.setSetting('appIcon', JSON.stringify(id));
      if (!result || result.ok !== true) throw new Error(result && result.error || '');
      BK.settings.appIcon = id;
      BK.events.emit('setting', { key: 'appIcon', value: id });
    } catch (error) {
      ui.toast(t('Ikonu se nepodařilo změnit.') + ' ' + ui.errorText(error));
    } finally {
      writingIcon = false;
      queueAppIcon(pendingIcon === id ? null : pendingIcon);
    }
  }

  function appIconPicker() {
    var group = h('div', { class: 'vz-icons', role: 'group', 'aria-label': t('Ikona aplikace') });
    Object.keys(appIcons).forEach(function (id) {
      group.appendChild(h('button', { type: 'button', class: 'vz-app-icon', 'data-id': id, onclick: function () {
        if (id !== (pendingIcon || BK.setting('appIcon', 'anime'))) queueAppIcon(id);
      } },
      appIconImage(id),
      h('span', { class: 'vz-check' }, ui.icon('check', 14)), h('span', null, t(appIcons[id]))));
    });
    markAppIcon(group);
    return group;
  }

  async function chooseShortcut(event) {
    var row = event.currentTarget;
    row.disabled = true;
    try {
      var file = await BK.native.pickStyle('icon');
      if (file.cancelled || !row.isConnected) return;
      if (!file.ok) return ui.toast(t('Obrázek se nepodařilo načíst'));
      var image = new Image();
      image.src = file.data;
      await image.decode();
      if (row.isConnected) cropShortcut(image);
    } catch (e) {
      if (row.isConnected) ui.toast(t('Obrázek se nepodařilo načíst'));
    } finally {
      row.disabled = false;
    }
  }

  function cropShortcut(image) {
    var canvas = h('canvas', { class: 'vz-crop no-swipe', width: 256, height: 256, tabindex: 0,
      'aria-label': t('Posunutím obrázku upravte výřez.') });
    var ctx = canvas.getContext('2d');
    var x = image.width / 2, y = image.height / 2, fit = Math.min(image.width, image.height), side = fit;
    function draw() {
      x = Math.max(side / 2, Math.min(image.width - side / 2, x));
      y = Math.max(side / 2, Math.min(image.height - side / 2, y));
      ctx.clearRect(0, 0, 256, 256);
      ctx.drawImage(image, x - side / 2, y - side / 2, side, side, 0, 0, 256, 256);
    }
    draw();
    var start;
    canvas.onpointerdown = function (e) {
      if (!e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      start = { x: e.clientX, y: e.clientY };
    };
    canvas.onpointermove = function (e) {
      if (!e.isPrimary || !canvas.hasPointerCapture(e.pointerId)) return;
      x -= (e.clientX - start.x) * side / canvas.clientWidth;
      y -= (e.clientY - start.y) * side / canvas.clientHeight;
      start.x = e.clientX;
      start.y = e.clientY;
      draw();
    };
    canvas.onkeydown = function (e) {
      if (e.key === 'ArrowLeft') x += side / 20;
      else if (e.key === 'ArrowRight') x -= side / 20;
      else if (e.key === 'ArrowUp') y += side / 20;
      else if (e.key === 'ArrowDown') y -= side / 20;
      else return;
      e.preventDefault();
      draw();
    };
    var shape = ui.segmented({
      items: [{ id: 'circle', label: 'Kruh' }, { id: 'square', label: 'Čtverec' }],
      value: 'circle', onChange: function (id) { canvas.classList.toggle('square', id === 'square'); }
    });
    shape.el.setAttribute('aria-label', t('Tvar náhledu'));
    var zoom = ui.slider({ label: 'Přiblížení', min: 100, max: 300, step: 5, value: 100,
      format: function (v) { return v + ' %'; }, onInput: function (v) { side = fit * 100 / v; draw(); } });
    var pin = ui.button({ label: 'Použít na ploše', size: 'l', block: true, onClick: async function () {
      pin.disabled = true;
      try {
        var result = await BK.native.pinAppIcon(canvas.toDataURL('image/png'));
        if (result.unsupported) return ui.toast(t('Spouštěč nepodporuje přidání zástupce.'));
        if (!result.ok) return ui.toast(t('Ikonu zástupce se nepodařilo nastavit.'));
        sheet.close();
        if (result.updated) ui.toast(t('Zástupce byl aktualizován.'));
      } catch (e) {
        ui.toast(t('Ikonu zástupce se nepodařilo nastavit.'));
      } finally {
        pin.disabled = false;
      }
    } });
    var sheet = ui.sheet({ title: 'Vlastní ikona na ploše', cls: 'vz-shortcut',
      headAction: ui.iconButton('x', 'Zavřít', function () { sheet.close(); }),
      content: [shape.el, canvas, zoom.el, h('p', { class: 'sheet-text' },
        t('Posunutím obrázku upravte výřez.') + ' ' + t('Tvar na ploše určuje spouštěč.'))],
      actions: [pin] });
  }

  function renderCustomize(el) {
    var prefs = BK.themes.cleanAppearance(BK.setting('appearance'));
    var colors = [['', 'Podle motivu'], ['#2474EA', 'Modrá'], ['#009674', 'Zelená'],
      ['#E57822', 'Oranžová'], ['#DD417D', 'Růžová'], ['#8953DF', 'Fialová']];
    var palette = h('div', { class: 'vz-accents', role: 'group', 'aria-label': t('Barva zvýraznění') });
    colors.forEach(function (pair) {
      var name = t(pair[1]);
      palette.appendChild(h('button', { type: 'button', title: name, 'aria-label': name,
        onclick: function () { change('accent', pair[0]); } },
        h('span', { style: pair[0] ? { background: pair[0] } : null },
          ui.icon(pair[0] ? 'check' : 'palette', 20))));
    });
    var customValue = h('span', { class: 'vz-hex' });
    var custom = ui.row({ title: t('Vlastní barva'), trailing: customValue, chevron: true, onClick: function () {
      var accent = prefs.accent || getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
      colorSheet(t('Barva zvýraznění'), accent, function (value) { change('accent', value); }, true);
    } });
    function update() {
      var selected = colors.findIndex(function (pair) { return pair[0] === (prefs.accent || ''); });
      colors.forEach(function (_, i) { palette.children[i].setAttribute('aria-pressed', String(i === selected)); });
      customValue.textContent = selected < 0 ? prefs.accent : '';
      reset.disabled = !Object.keys(prefs).length;
    }
    function change(key, value) {
      if (prefs[key] === value || (!value && !prefs[key])) return;
      prefs = Object.assign({}, prefs);
      if (value) prefs[key] = value;
      else delete prefs[key];
      BK.setSetting('appearance', prefs);
      update();
    }
    function choice(key, title, fallback) {
      var options = [['', fallback || 'Podle motivu']].concat(BK.themes.appearanceOptions[key]);
      return pickRow(null, title, options, prefs[key] || '', function (v) { change(key, v); });
    }
    var reset = ui.button({ label: 'Obnovit nastavení této stránky', kind: 'tertiary', icon: 'refresh', onClick: function () {
      var before = prefs;
      var session = BK.session;
      var cleared = {};
      BK.setSetting('appearance', cleared);
      BK.router.refresh();
      ui.toast(t('Nastavení rozhraní obnoveno'), { action: 'Vrátit', onAction: function () {
        if (BK.session !== session || BK.setting('appearance') !== cleared) return;
        BK.setSetting('appearance', before);
        if (BK.router.current().pattern === '#/vzhled/rozhrani') BK.router.refresh();
      } });
    } });
    update();
    var navigation = [choice('navigation', 'Navigační lišta'), choice('motion', 'Přechody stránek', 'Posun')];
    if (BK.profile) navigation.push(navRow('layout-board', 'Zkratky na liště', null, '#/mods/customNavigation'));
    el.append(ui.section('Barva zvýraznění'), ui.list([palette, custom]),
      ui.section('Rozložení'), ui.list([
        choice('spacing', 'Rozestupy'), choice('corners', 'Rohy'), choice('titles', 'Velikost nadpisů'),
        ui.toggle({ label: 'Obrysy karet', checked: prefs.outlines, onChange: function (v) { change('outlines', v); } }).el
      ]),
      ui.section('Navigace'), ui.list(navigation), h('div', { class: 'st-actions' }, reset));
  }

  function renderAppearance(el, params, query) {
    if (query.safe === '1' && !BK.themes.isSafe()) BK.themes.setSafe(true);
    var logged = !!BK.profile;
    if (BK.themes.isSafe()) {
      el.appendChild(banner('warn', t('Nouzový režim je zapnutý, vlastní CSS se nepoužívá.'),
        BK.setting('mod.safeMode', false) ? null :
          ui.button({ label: 'Vypnout nouzový režim', kind: 'tertiary', size: 's', onClick: function () { BK.themes.setSafe(false); BK.router.refresh(); } })));
    }
    var strip = h('div', { class: 'vz-presets hscroll no-swipe' });
    var presets = BK.themes.listPresets();
    var styles = interfaceStyleRow(presets);
    function mark() {
      var act = BK.themes.active();
      styles.querySelector('.ob-style-row .row-value').textContent = styleName();
      Array.prototype.forEach.call(strip.querySelectorAll('.vz-tint'), function (dot) {
        dot.dataset.theme = BK.themes.resolve(BK.themes.forFamily('material', act, dot.dataset.group));
      });
      Array.prototype.forEach.call(strip.querySelectorAll('.vz-preset'), function (c) {
        var on = c.dataset.id === act;
        c.classList.toggle('on', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    var group = BK.themes.group();
    var modern = daybook();
    var colors = BK.themes.family() === 'material' ? BK.themes.materialColors : null;
    if (colors && colors.length) {
      strip.appendChild(h('div', { class: 'vz-colors' }, colors.map(function (c) {
        return h('button', { type: 'button', class: 'chip' + (group === c.group ? ' on' : ''), 'aria-pressed': String(group === c.group),
          onclick: function () { if (group !== c.group) BK.themes.apply(BK.themes.forFamily('material', null, c.group)); } },
        h('span', { class: 'vz-tint', 'aria-hidden': 'true', 'data-group': c.group, 'data-family': 'material' }), c.label);
      })));
    }
    presets.forEach(function (p) {
      if (!p.custom && p.group !== group) return;
      strip.appendChild(presetCard(p, function (pp) {
        if (BK.themes.active() === pp.id) {
          if (pp.custom) customActions(pp);
          return;
        }
        BK.themes.apply(pp.id);
      }));
    });
    strip.appendChild(h('button', { type: 'button', class: 'vz-preset add', onclick: function () { BK.go('#/vzhled/editor?new=1'); } },
      h('span', { class: 'vz-pv add' }, ui.icon('plus', 28)), h('span', { class: 'vz-pl' }, t('Nový motiv'))));
    mark();
    el.append(ui.section('Motiv'), styles, strip);
    el.append(ui.section('Ikona aplikace'), appIconPicker());
    if (!BK.ios) el.append(h('p', { class: 'vz-icon-hint' }, t('Změní ikonu ve spouštěči Androidu. Některé spouštěče změnu zobrazí se zpožděním.')));
    if (window.Android) el.appendChild(ui.list([ui.row({ icon: 'camera', cls: 'vz-custom-icon',
      title: t('Vlastní ikona na ploše'), meta: t('Vyberte obrázek pro zástupce. V seznamu aplikací zůstane ikona vybraná výše.'),
      onClick: chooseShortcut })]));

    var sample = h('p', { class: 'vz-sample' }, t('Matematika | Test z goniometrie | Váha 3'));
    var fontVal = BK.setting('font', 'source-sans');
    var fonts = BK.themes.FONTS.map(function (f) { return [f.id, f.label]; });
    if (!fonts.some(function (f) { return f[0] === fontVal; })) fontVal = 'source-sans';
    var fontRow = logged && BK.mod('fontSwitcher') ? ui.row({ icon: 'typography', title: t('Vlastní písma'),
      value: BK.setting('style.font') ? t('Místní písmo') : label(fonts, fontVal), href: '#/mods/fontSwitcher' }) :
      pickRow('typography', 'Písmo', fonts, fontVal, BK.themes.setFont);
    var scale = +BK.setting('fontScale', 1) || 1;
    var slider = ui.slider({
      label: 'Velikost písma', min: 0.85, max: 1.3, step: 0.05, value: scale,
      format: function (v) { return Math.round(v * 100) + ' %'; },
      onInput: function (v) { sample.style.setProperty('--preview-scale', v / scale); },
      onChange: function (v) {
        scale = Math.round(v * 100) / 100;
        sample.style.removeProperty('--preview-scale');
        BK.themes.setFontScale(scale);
      }
    });
    el.appendChild(ui.section('Písmo'));
    if (modern) el.appendChild(ui.list([fontRow, h('div', { class: 'vz-fontcard' }, sample, slider.el)]));
    else el.append(ui.list([fontRow]), ui.card([slider.el, sample], { cls: 'vz-fontcard' }));

    var css = BK.setting('customCss', '');
    var cssMeta = BK.themes.isSafe() ? 'Nouzový režim' : (css && css.trim() ? 'Zapnuto' : 'Vypnuto');
    var rows = [
      navRow('palette', 'Upravit motiv', null, '#/vzhled/editor'),
      ui.row({ icon: 'code', title: t('Vlastní CSS'), value: t(cssMeta), chevron: true, onClick: function () { BK.go('#/vzhled/css'); } })
    ];
    if (logged && BK.mod('customBackgrounds')) rows.push(navRow('palette', 'Tapeta', null, '#/mods/customBackgrounds'));
    if (logged) rows.push(navRow('books', 'Předměty', 'Vlastní přezdívky a barvy předmětů', '#/vzhled/predmety'));
    el.append(ui.section('Přizpůsobení'), ui.list(rows));

    if (logged) {
      el.append(ui.list([
        ui.toggle({ label: 'Přehled Dnes na úvodní obrazovce', checked: BK.setting('home.today', true) !== false,
          onChange: function (on) { BK.setSetting('home.today', on); } }).el,
        BK.user.hasRight('Campaign', 'ShowCampaign') ? ui.toggle({ label: 'Dlaždice Infokanál', meta: 'Bannery od Bakalářů', checked: BK.setting('home.campaign', false) === true,
          onChange: function (on) { BK.setSetting('home.campaign', on); } }).el : null
      ].filter(Boolean)));
    }

    el.append(ui.section('Sdílení motivu'), ui.list([
      ui.row({ icon: 'share', title: t('Sdílet kód'), onClick: function () { shareCode(); } }),
      logged && BK.mod('themeStore') ? navRow('download', 'Galerie motivů', 'Vložit kód', '#/mods/themeStore') :
        ui.row({ icon: 'download', title: t('Vložit kód'), onClick: function () { importCodeSheet(function () { BK.router.refresh(); }); } })
    ]));

    var onTheme = function () {
      if (BK.themes.group() !== group) return BK.router.refresh();
      mark();
    };
    BK.events.on('theme', onTheme);
    return function () { BK.events.off('theme', onTheme); };
  }

  function hsvToRgb(hh, s, v) {
    var f = function (n) {
      var k = (n + hh / 60) % 6;
      return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
    };
    return [Math.round(f(5) * 255), Math.round(f(3) * 255), Math.round(f(1) * 255)];
  }

  function rgbToHsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b);
    var d = max - Math.min(r, g, b);
    var hh = 0;
    if (d) {
      if (max === r) hh = ((g - b) / d) % 6;
      else if (max === g) hh = (b - r) / d + 2;
      else hh = (r - g) / d + 4;
      hh *= 60;
      if (hh < 0) hh += 360;
    }
    return [hh, max ? d / max : 0, max];
  }

  function hex2(n) {
    var s = Math.max(0, Math.min(255, Math.round(n))).toString(16).toUpperCase();
    return s.length < 2 ? '0' + s : s;
  }

  function fmtColor(rgb, a) {
    if (a >= 0.995) return '#' + hex2(rgb[0]) + hex2(rgb[1]) + hex2(rgb[2]);
    return 'rgba(' + rgb[0] + ', ' + rgb[1] + ', ' + rgb[2] + ', ' + (Math.round(a * 100) / 100) + ')';
  }

  function colorSheet(title, value, onApply, opaque) {
    var c = BK.sanitize.parseColor(value) || [0, 162, 226, 1];
    var hsv = rgbToHsv(c[0], c[1], c[2]);
    var alpha = c[3] === undefined ? 1 : c[3];
    var knob = h('span', { class: 'cp-knob' });
    var sv = h('div', { class: 'cp-sv no-swipe no-ptr' }, h('span', { class: 'cp-white' }), h('span', { class: 'cp-black' }), knob);
    var hue = h('input', { type: 'range', class: 'cp-hue', min: 0, max: 360, step: 1, 'aria-label': nt('Odstín', 'Hue', 'Відтінок', 'Sắc độ') });
    var alp = h('input', { type: 'range', class: 'cp-alpha', min: 0, max: 100, step: 1, 'aria-label': t('Krytí') });
    var swatch = h('span', { class: 'cp-swatch' });
    var hexF = ui.field({ label: 'Hodnota', value: '', mono: true, maxlength: 40, counter: false });
    function cur() { return fmtColor(hsvToRgb(hsv[0], hsv[1], hsv[2]), opaque ? 1 : alpha); }
    function paint(skipField) {
      var rgb = hsvToRgb(hsv[0], hsv[1], hsv[2]);
      sv.style.background = 'hsl(' + hsv[0] + ', 100%, 50%)';
      knob.style.left = 'clamp(11px, ' + (hsv[1] * 100) + '%, 100% - 11px)';
      knob.style.top = 'clamp(11px, ' + ((1 - hsv[2]) * 100) + '%, 100% - 11px)';
      knob.style.background = fmtColor(rgb, 1);
      hue.value = hsv[0];
      alp.value = Math.round(alpha * 100);
      alp.style.setProperty('--c', fmtColor(rgb, 1));
      swatch.style.setProperty('--c', cur());
      if (!skipField) {
        hexF.value(cur());
        if (hexF.input.getAttribute('aria-invalid') === 'true') hexF.setError('');
      }
    }
    function fromPoint(e) {
      var r = sv.getBoundingClientRect();
      hsv[1] = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      hsv[2] = 1 - Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      paint();
    }
    sv.addEventListener('pointerdown', function (e) {
      if (!e.isPrimary || e.button !== 0) return;
      sv.setPointerCapture(e.pointerId);
      fromPoint(e);
    });
    sv.addEventListener('pointermove', function (e) {
      if (e.isPrimary && sv.hasPointerCapture(e.pointerId)) fromPoint(e);
    });
    sv.addEventListener('touchmove', function (e) { e.stopPropagation(); }, { passive: true });
    hue.addEventListener('input', function () { hsv[0] = +hue.value; paint(); });
    alp.addEventListener('input', function () { alpha = +alp.value / 100; paint(); });
    hexF.input.addEventListener('input', function () {
      var p = BK.sanitize.parseColor(hexF.value());
      if (!p) return;
      hsv = rgbToHsv(p[0], p[1], p[2]);
      alpha = p[3] === undefined ? 1 : p[3];
      paint(true);
    });
    var s = ui.sheet({
      title: title,
      cls: 'cp-sheet',
      content: h('div', { class: 'cp' }, sv,
        h('div', { class: 'cp-row' }, swatch, h('div', { class: 'cp-sliders' }, hue, opaque ? null : alp)),
        hexF.el),
      actions: [
        ui.button({ label: 'Použít', size: 'l', block: true, onClick: function () {
          if (!BK.sanitize.parseColor(hexF.value())) {
            hexF.setError(t('Neplatná barva'));
            return;
          }
          s.close();
          onApply(cur());
        } }),
        ui.button({ label: 'Zrušit', kind: 'tertiary', onClick: function () { s.close(); } })
      ]
    });
    paint();
    return s;
  }

  function textSheet(title, value, onApply) {
    var f = ui.field({ label: 'Hodnota', value: value, mono: true, maxlength: 290, counter: false });
    var s = ui.sheet({
      title: title,
      content: f.el,
      actions: [
        ui.button({ label: 'Použít', size: 'l', block: true, onClick: function () {
          var v = f.value().trim();
          if (!v || /[;{}<>\\]|url\s*\(|expression|@import/i.test(v)) {
            f.setError(t('Neplatná hodnota'));
            return;
          }
          s.close();
          onApply(v);
        } }),
        ui.button({ label: 'Zrušit', kind: 'tertiary', onClick: function () { s.close(); } })
      ]
    });
  }

  function editorPreview() {
    return h('div', { class: 'ed-preview', 'aria-hidden': 'true' },
      h('div', { class: 'ed-pv-bar' }, ui.icon('arrow-left', 20), h('span', { class: 'ed-pv-title' }, t('Náhled')),
        h('span', { class: 'ed-pv-badge' }, '3')),
      h('div', { class: 'ed-pv-tabs' }, h('span', { class: 'on' }, t('Tento týden')), h('span', null, t('Stálý'))),
      h('div', { class: 'ed-pv-body' },
        daybook() ? null : h('div', { class: 'ed-pv-tiles' }, ['komens', 'marks', 'timetable', 'homework'].map(function (g) {
          return h('span', { class: 'ed-pv-tile', style: { background: 'var(--tile-' + g + ', var(--surface))' } });
        })),
        h('div', { class: 'ed-pv-lessons' },
          h('span', { class: 'ed-l' }, h('b', null, 'M'), h('i', null, 'S106')),
          h('span', { class: 'ed-l ch' }, h('b', null, 'ČJ'), h('i', null, 'S204'), h('em', null, 'S')),
          h('span', { class: 'ed-l ca' }, h('b', null, 'F'), h('i', null, t('Odpadá'))),
          h('span', { class: 'ed-l ad' }, h('b', null, 'IT'), h('i', null, 'L3'), h('em', null, 'N'))),
        h('div', { class: 'ed-pv-card' },
          h('span', { class: 'ed-mark' }, '1'),
          h('span', { class: 'ed-mtext' }, h('span', null, t('Matematika')), h('span', { class: 'ed-meta' }, t('Test | 30. 9.'))),
          h('span', { class: 'ed-w' }, t('Váha: 3'))),
        h('div', { class: 'ed-pv-states' },
          h('span', { style: { color: 'var(--ok)' } }, t('Úspěch')), h('span', { style: { color: 'var(--warn)' } }, t('Upozornění')),
          h('span', { style: { color: 'var(--danger)' } }, t('Chyba'))),
        h('span', { class: 'ed-pv-btn' }, t('Tlačítko'))));
  }

  function renderEditor(el, params, query) {
    var active = BK.themes.active();
    var real = BK.themes.resolve(active);
    if (query.edit) {
      real = 'custom:' + query.edit;
      if (!BK.themes.listPresets(true).some(function (p) { return p.id === real; })) {
        BK.go('#/vzhled', true);
        return;
      }
    }
    var editing = !query.new && real.indexOf('custom:') === 0 ? real.slice(7) : null;
    var initial = BK.themes.vars(query.edit ? real : active);
    if (BK.themes.basePreset(real)) initial.base = real;
    var base = BK.themes.basePreset(initial.base);
    if (!initial['color-scheme']) initial['color-scheme'] = (base ? base.dark : BK.themes.isDark()) ? 'dark' : 'light';
    var draft = clone(initial);
    var session = BK.session, timer, restored;
    var saved = BK.setting('vzhled.editorDraft', null);
    if (saved && saved.vars && (saved.base || null) === editing && !query.new) {
      draft = clone(saved.vars);
      restored = setTimeout(function () {
        ui.toast(t('Obnoven rozpracovaný motiv'), { action: 'Zahodit', onAction: function () {
          if (el.isConnected && session === BK.session) resetDraft();
        } });
      }, 300);
    }
    function saveDraft() {
      timer = null;
      if (session === BK.session) BK.setSetting('vzhled.editorDraft', { base: editing, vars: draft });
    }
    function persist() {
      clearTimeout(timer);
      timer = setTimeout(saveDraft, 600);
    }
    function dropDraft() {
      clearTimeout(timer);
      timer = null;
      BK.setSetting('vzhled.editorDraft', null);
    }
    function resetDraft() {
      draft = clone(initial);
      dropDraft();
      refreshAll();
    }

    var baseLabel = editing || t('Podle motivu {name}', { name: BK.themes.listPresets().find(function (p) { return p.id === active; }).label });
    ui.setTitle(editing ? t('Upravit motiv') : t('Nový motiv'), false);

    var preview = editorPreview();
    var updaters = {};
    function paintPreview() {
      preview.removeAttribute('style');
      var base = BK.themes.basePreset(draft.base);
      if (base) {
        preview.dataset.theme = base.id;
        preview.dataset.family = base.family;
        preview.dataset.ui = base.uiStyle;
      } else {
        delete preview.dataset.theme;
        delete preview.dataset.family;
        delete preview.dataset.ui;
      }
      applyVarsTo(preview, draft);
    }
    function change(k, v) {
      if (v === null) delete draft[k];
      else draft[k] = v;
      persist();
      if (k === 'color-scheme') preview.style.colorScheme = v;
      else if (v === null) preview.style.removeProperty(k);
      else preview.style.setProperty(k, v);
      if (updaters[k]) updaters[k]();
    }
    function refreshAll() {
      paintPreview();
      Object.values(updaters).forEach(function (f) { f(); });
      scheme.set(draft['color-scheme'] || 'dark');
    }

    var scheme = ui.segmented({
      items: [{ id: 'light', label: 'Světlý' }, { id: 'dark', label: 'Tmavý' }],
      value: draft['color-scheme'] || 'dark',
      onChange: function (v) { change('color-scheme', v); }
    });

    scheme.el.setAttribute('aria-label', t('Režim'));

    function varRow(k) {
      var ext = BK.themes.EXT_VARS.indexOf(k) >= 0;
      var name = VAR_LABELS[k] ? t(VAR_LABELS[k]) : k;
      var isRadius = /^--radius/.test(k);
      var sw = h('span', { class: 'ed-sw' });
      var val = h('span', { class: 'ed-val' });
      var reset = ext ? h('button', { type: 'button', class: 'ed-reset', 'aria-label': t('Odvodit') + ': ' + name,
        onclick: function () {
          change(k, null);
          (slider || row.firstElementChild).focus({ preventScroll: true });
        } }, t('Odvodit')) : null;
      var lead = isRadius ? h('span', { class: 'ed-rad' }) : sw;
      var row = h(isRadius ? 'div' : 'button', { type: isRadius ? null : 'button', class: 'ed-row', onclick: isRadius ? null : function () {
        var v = draft[k] || '';
        var title = daybook() && name !== k ? name + ' · ' + k : name;
        if (BK.sanitize.parseColor(v) || (!v && !/^--(font|shadow|tab)/.test(k))) colorSheet(title, v || '#00A2E2', function (nv) { change(k, nv); });
        else textSheet(title, v, function (nv) { change(k, nv); });
      } }, lead, h('span', { class: 'ed-text' }, h('span', { class: 'ed-name', title: k }, name),
        !daybook() ? h('span', { class: 'ed-key' }, k) : null), val);
      var slider = null;
      if (isRadius) {
        slider = h('input', { type: 'range', class: 'slider ed-slider', min: 0, max: 24, step: 1, 'aria-label': name });
        slider.addEventListener('input', function () {
          slider.style.setProperty('--p', (slider.value / 24 * 100) + '%');
          change(k, slider.value + 'px');
        });
      }
      function upd() {
        var v = draft[k];
        var shown = v === undefined ? t('odvozeno') : v;
        val.textContent = shown;
        val.classList.toggle('derived', v === undefined);
        if (reset) reset.hidden = v === undefined;
        if (isRadius) {
          var n = parseFloat(v);
          if (isNaN(n)) n = 0;
          lead.style.borderTopLeftRadius = Math.min(n, 16) + 'px';
          if (slider && document.activeElement !== slider) {
            slider.value = n;
            slider.style.setProperty('--p', (n / 24 * 100) + '%');
          }
        } else {
          var col = v !== undefined && BK.sanitize.parseColor(v);
          sw.style.background = col ? v : '';
          sw.classList.toggle('none', !col);
          if (!col && v !== undefined) sw.textContent = 'Aa';
          else sw.textContent = '';
        }
      }
      updaters[k] = upd;
      upd();
      if (reset) row = h('div', { class: 'ed-override' }, row, reset);
      return slider ? h('div', { class: 'ed-wrap' }, row, slider) : row;
    }

    function group(title, keys, open) {
      var body = h('div', { class: 'ed-body' }, keys.map(function (k) { return varRow(k); }));
      var g = h('div', { class: 'card flush ed-group' + (open ? ' open' : '') },
        h('button', { type: 'button', class: 'ed-head', 'aria-expanded': String(open), onclick: function () {
          var expanded = g.classList.toggle('open');
          this.setAttribute('aria-expanded', String(expanded));
          body.classList.toggle('bk-reveal', expanded);
        } },
          h('span', null, t(title)), h('span', { class: 'ed-count' }, String(keys.length)), ui.icon('chevron-down', 20, 'chev')),
        body);
      return g;
    }

    var grouped = {};
    BK.themes.GROUPS.forEach(function (gr) { gr.vars.forEach(function (k) { grouped[k] = true; }); });
    var rest = BK.themes.EXT_VARS.filter(function (k) { return !grouped[k]; });
    var groups = BK.themes.GROUPS.map(function (gr, i) { return group(gr.label, gr.vars, i === 0); });

    function saveAs(name, apply) {
      var exists = BK.themes.listPresets(true).some(function (p) { return p.custom && p.label === name; });
      var doSave = function () {
        try {
          var id = BK.themes.saveCustom(name, draft);
          dropDraft();
          if (apply) BK.themes.apply(id, { restore: true });
          ui.toast(t(apply ? 'Motiv {name} byl uložen a použit' : 'Motiv {name} byl uložen', { name: name }));
          BK.go('#/vzhled', true);
        } catch (e) {
          ui.toast(e.message);
        }
      };
      if (exists && name !== editing) {
        ui.dialog({ title: 'Motiv již existuje', body: t('Motiv {name} již existuje. Přepsat ho?', { name: name }),
          actions: [{ label: 'Zrušit', value: false }, { label: 'Přepsat', value: true }] }).then(function (y) { if (y) doSave(); });
      } else doSave();
    }

    function askName() {
      themeNameSheet(editing || '', { title: 'Uložit jako', action: 'Uložit a použít', save: function (name) { saveAs(name, true); } });
    }

    var actions = h('div', { class: 'ed-actions' },
      editing ? ui.button({ label: 'Uložit', size: 'l', block: true, onClick: function () { saveAs(editing); } }) : null,
      ui.button({ label: editing ? 'Uložit jako nový' : 'Uložit jako', kind: editing ? 'secondary' : 'primary', size: editing ? 'm' : 'l', block: true, onClick: askName }),
      h('div', { class: 'hrow ed-minor' },
        ui.button({ label: 'Sdílet kód', kind: 'tertiary', icon: 'share', onClick: function () {
          var code = BK.themes.encodeCode(editing || t('Můj motiv'), draft, BK.setting('customCss', ''), draft.base || real);
          BK.native.share(code).catch(function () { copyText(code); });
        } }),
        ui.button({ label: 'Vložit kód', kind: 'tertiary', icon: 'download', onClick: function () {
          var f = ui.field({ label: 'Kód motivu', type: 'textarea', rows: 4, mono: true });
          var s = ui.sheet({ title: 'Vložit kód', content: [h('p', { class: 'sheet-text' }, t('Uloží se až tlačítkem Uložit.')), f.el], actions: [
            ui.button({ label: 'Načíst do editoru', size: 'l', block: true, onClick: function () {
              try {
                var p = BK.themes.parseCode(f.value());
                draft = clone(p.vars);
                persist();
                refreshAll();
                s.close();
              } catch (e) { f.setError(e.message); }
            } }),
            ui.button({ label: 'Zrušit', kind: 'tertiary', onClick: function () { s.close(); } })
          ] });
        } }),
        ui.button({ label: 'Obnovit', kind: 'tertiary', icon: 'history', onClick: function () {
          ui.dialog({ title: 'Obnovit motiv?', body: t('Všechny neuložené změny v editoru budou zahozeny.'),
            actions: [{ label: 'Zrušit', value: false }, { label: 'Obnovit', value: true }] }).then(function (y) {
            if (y) resetDraft();
          });
        } })));

    el.append(
      h('div', { class: 'ed-sticky' }, h('div', { class: 'ed-base' }, ui.icon('palette', 16), h('span', null, baseLabel)), preview),
      ui.card(h('div', { class: 'ed-scheme' }, h('span', { class: 'st-card-title' }, t('Režim')), scheme.el), { dense: true }),
      h('div', { class: 'ed-groups' }, groups, group('Pokročilé', rest, false)),
      actions);
    paintPreview();
    return function () {
      clearTimeout(restored);
      if (timer) {
        clearTimeout(timer);
        saveDraft();
      }
    };
  }

  function renderCss(el) {
    var applied = BK.setting('customCss', '') || '';
    var draft = BK.setting('vzhled.cssDraft', null);
    var session = BK.session;
    var token = BK.router.token();
    var live = BK.mod('customCss');
    var previewing = false;
    function current() { return session === BK.session && token === BK.router.token(); }
    var f = ui.field({ label: 'Vlastní CSS', type: 'textarea', rows: 14, mono: true, spellcheck: false, value: typeof draft === 'string' ? draft : applied,
      placeholder: '.card { border-radius: 16px; }' });
    f.input.setAttribute('autocapitalize', 'off');
    f.input.classList.add('css-input');
    var status = h('div', { class: 'css-status', role: 'status' });
    function paintStatus() {
      var cur = BK.setting('customCss', '') || '';
      var changed = f.value() !== cur;
      status.textContent = '';
      var kind = BK.themes.isSafe() ? 'warn' : (cur.trim() ? 'ok' : 'off');
      var txt = BK.themes.isSafe() ? t('Nouzový režim: CSS se nepoužívá') : (cur.trim() ? t('Vlastní CSS je aktivní') : t('Žádné vlastní CSS není použito'));
      status.append(statusDot(kind), h('span', null, previewing && changed ? t('Živý náhled') : txt));
      if (restore) restore.disabled = !changed;
      if (changed) status.append(h('span', { class: 'css-dirty' }, t('Neuložené změny')));
    }
    var timer = null;
    function save() {
      timer = null;
      var v = f.value();
      if (session === BK.session && v.length <= 100000) BK.setSetting('vzhled.cssDraft', v === (BK.setting('customCss', '') || '') ? null : v);
    }
    function persist() {
      clearTimeout(timer);
      timer = setTimeout(save, 600);
    }
    function dropDraft() {
      clearTimeout(timer);
      timer = null;
      BK.setSetting('vzhled.cssDraft', null);
    }
    function updatePreview() {
      if (live) {
        var css = f.value();
        var error = css.length > 100000 ? t('CSS je příliš dlouhé') : cssError(css);
        f.setError(error);
        previewing = !error && !BK.themes.isSafe() && preview.checked();
        BK.themes.previewCss(previewing ? css : null);
      }
      paintStatus();
    }
    function edited() { updatePreview(); persist(); }
    var preview = live && ui.toggle({ label: 'Živý náhled', meta: 'Změny uvidíte při psaní. Uložíte je tlačítkem Použít.',
      checked: typeof draft !== 'string', disabled: BK.themes.isSafe(), onChange: updatePreview });
    var restore = live && ui.button({ label: 'Obnovit uložené CSS', kind: 'secondary', onClick: function () {
      f.value(BK.setting('customCss', '') || '');
      dropDraft();
      updatePreview();
    } });
    f.input.addEventListener('input', edited);
    f.input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && previewing) {
        e.preventDefault();
        preview.input.checked = false;
        updatePreview();
      } else if (e.key === 'Tab' && !e.shiftKey && !live) {
        e.preventDefault();
        var s = f.input.selectionStart;
        f.input.setRangeText('  ', s, f.input.selectionEnd, 'end');
        edited();
      }
    });
    var safe = ui.toggle({ label: 'Nouzový režim', meta: 'Vypne vlastní CSS až do restartu aplikace', checked: BK.themes.isSafe(),
      disabled: BK.setting('mod.safeMode', false), onChange: function (on) {
        BK.themes.setSafe(on);
        if (preview) {
          preview.input.disabled = BK.themes.isSafe();
          preview.input.checked = false;
          previewing = false;
        }
        paintStatus();
      } });
    var apply = ui.button({ label: 'Použít', size: 'l', block: true, onClick: function () {
      var v = f.value();
      if (v.length > 100000) {
        f.setError(t('CSS je příliš dlouhé'));
        return;
      }
      try { BK.themes.setCustomCss(v); } catch (e) {
        f.setError(e.message);
        return;
      }
      dropDraft();
      previewing = false;
      paintStatus();
      var prev = applied;
      ui.toast(t('Vlastní CSS bylo použito'), { action: 'Zpět', onAction: function () {
        if (!current() || BK.setting('customCss') !== v) return;
        try { BK.themes.setCustomCss(prev); } catch (e) { BK.themes.setCustomCss(''); }
        f.value(prev);
        applied = prev;
        dropDraft();
        updatePreview();
      } });
      applied = v;
    } });
    var clear = ui.button({ label: 'Vypnout CSS', kind: 'tertiary', icon: 'trash', onClick: function () {
      ui.dialog({ title: 'Odstranit vlastní CSS?', body: t('Vlastní CSS bude smazáno a vzhled se vrátí k motivu.'),
        actions: [{ label: 'Zrušit', value: false }, { label: 'Odstranit', value: true, kind: 'danger' }] }).then(function (y) {
        if (!y || !current()) return;
        BK.themes.setCustomCss('');
        dropDraft();
        f.value('');
        f.setError('');
        applied = '';
        previewing = false;
        paintStatus();
      });
    } });
    el.append(
      ui.card([status, preview && preview.el, f.el], { cls: 'css-card' }),
      h('div', { class: 'st-actions col' }, apply, restore, clear),
      ui.list([safe.el]));
    paintStatus();
    return function () {
      if (live) BK.themes.previewCss(null);
      if (timer) {
        clearTimeout(timer);
        save();
      }
    };
  }

  BK.themeUi = { renderCss: renderCss, presetCard: presetCard, applyVarsTo: applyVarsTo, shareCode: shareCode };

  function subjectList(data) {
    if (!data) return [];
    var out = [];
    if (Array.isArray(data.Subjects)) {
      data.Subjects.forEach(function (s) {
        var id = s.SubjectID !== undefined ? s.SubjectID : s.Id;
        if (id === undefined || id === null) return;
        out.push({ id: String(id), name: s.SubjectName || s.Name || '', abbrev: s.SubjectAbbrev || s.Abbrev || '' });
      });
    }
    var seen = {};
    return out.filter(function (s) {
      if (seen[s.id]) return false;
      seen[s.id] = true;
      return true;
    }).sort(function (a, b) { return a.name.localeCompare(b.name, 'cs'); });
  }

  function subjectSheet(s, onDone) {
    var all = BK.setting('subjects', {}) || {};
    var cur = all[s.id] || {};
    var color = cur.color || '';
    var nick = ui.field({ label: 'Přezdívka', value: cur.nick || '', maxlength: 24, placeholder: s.abbrev || s.name });
    var choices = ['', ...SUBJECT_COLORS];
    var buttons = choices.map(function (c) {
      return h('button', { type: 'button', class: c ? 'sj-c' : 'sj-c none', style: c ? { '--c': c } : null,
        'aria-label': c || t('Bez barvy'), onclick: function () { selectColor(c); } }, ui.icon(c ? 'check' : 'x', 16));
    });
    var more = h('button', { type: 'button', class: 'sj-c more', 'aria-label': t('Vlastní barva'), onclick: function () {
      colorSheet(t('Barva předmětu'), color || '#00A2E2', selectColor);
    } });
    buttons.push(more);
    var chips = h('div', { class: 'sj-colors', role: 'group', 'aria-label': t('Barva') }, buttons);
    function selectColor(value) {
      color = value;
      var index = choices.indexOf(color.toUpperCase());
      var custom = index < 0;
      more.style.setProperty('--c', custom ? color : '');
      more.replaceChildren(ui.icon(custom ? 'check' : 'palette', 16));
      buttons.forEach(function (button, i) {
        var selected = custom ? button === more : i === index;
        button.classList.toggle('on', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
    }
    selectColor(color);
    var sh = ui.sheet({
      title: s.name,
      content: [nick.el,
        h('div', { class: 'label sj-lbl' }, t('Barva')), chips],
      actions: [
        ui.button({ label: 'Uložit', size: 'l', block: true, onClick: function () {
          var next = clone(BK.setting('subjects', {}) || {});
          var n = nick.value().trim();
          if (n || color) next[s.id] = { nick: n, color: color };
          else delete next[s.id];
          BK.setSetting('subjects', next);
          sh.close();
          onDone();
        } }),
        cur.nick || cur.color ? ui.button({ label: 'Obnovit původní', kind: 'tertiary', onClick: function () {
          var next = clone(BK.setting('subjects', {}) || {});
          delete next[s.id];
          BK.setSetting('subjects', next);
          sh.close();
          onDone();
        } }) : ui.button({ label: 'Zrušit', kind: 'tertiary', onClick: function () { sh.close(); } })
      ]
    });
  }

  function renderSubjects(el) {
    var user = u();
    var spec = user.hasModule('Subjects') ? BK.Q.subjects : (user.hasModule('Timetable') ? BK.Q.timetableThisWeek() : null);
    var box = h('div', { class: 'sj-box' });
    el.appendChild(box);
    if (!spec) {
      box.appendChild(ui.card(h('div', { class: 'state' }, h('p', null, t('Seznam předmětů je prázdný')))));
      return;
    }
    var last = null;
    function paint(data) {
      last = data;
      var list = subjectList(data);
      var map = BK.setting('subjects', {}) || {};
      box.textContent = '';
      if (!list.length) {
        box.appendChild(ui.card(h('div', { class: 'state' }, h('p', null, t('Seznam předmětů je prázdný')))));
        return;
      }
      var custom = list.filter(function (s) { return map[s.id]; }).length;
      box.append(ui.section(custom ? t('Upraveno {n} z {total}', { n: custom, total: list.length }) : t('Názvy a barvy předmětů')),
        ui.list(list.map(function (s) {
          var c = map[s.id] || {};
          var lead = h('span', { class: 'sj-lead' + (c.color ? ' has' : ''), style: c.color ? { '--c': c.color } : null }, (c.nick || s.abbrev || '?').slice(0, 3));
          return ui.row({
            lead: lead,
            title: c.nick ? c.nick : s.name,
            meta: c.nick ? s.name + (s.abbrev ? ' | ' + s.abbrev : '') : (s.abbrev && s.abbrev.length > 3 ? s.abbrev : null),
            trailing: ui.icon('pencil', 18, 'chev'),
            onClick: function () { subjectSheet(s, function () { paint(last); }); }
          });
        })));
    }
    BK.load(spec, function (data) { paint(data); }, { el: box, skeleton: 'list' });
  }

  var PROFILE_MAPS = ['accounts.names', 'accounts.avatars', 'personal', 'personal.mods'];

  function pruneOrphans() {
    var session = BK.session;
    return Promise.resolve(BK.native.profiles()).then(function (list) {
      if (session !== BK.session) return;
      if (!Array.isArray(list) || !list.length) return;
      var alive = {};
      list.forEach(function (p) { if (p && p.id) alive[p.id] = true; });
      if (BK.profile && !alive[BK.profile.id]) return;
      PROFILE_MAPS.forEach(function (k) {
        var p = obj(k);
        var dead = Object.keys(p).filter(function (id) { return !alive[id]; });
        if (!dead.length) return;
        p = clone(p);
        dead.forEach(function (id) { delete p[id]; });
        BK.setSetting(k, p);
      });
    }).catch(function () {});
  }

  var TRANSFER_PREFIX = 'BAKAPROFILY1:';
  var TRANSFER_LIMIT = 4 * 1024 * 1024;
  var TRANSFER_LARGE = 'Přenos může mít nejvýše 4 MB.';
  var QR_ERROR = 'QR kód se nepodařilo přečíst. Použijte soubor nebo vložte kód.';

  function accKey(p, legacy) {
    var url = p.url.replace(/\/+$/, '');
    // Earlier v1 codes have no stable profile ID. Do not fold case-sensitive school paths or logins.
    return legacy || !p.id ? url + '|' + p.username : JSON.stringify([url, p.username, p.id]);
  }

  function savedProfiles() {
    return (BK.profiles || []).filter(function (p) { return !p.oneTime; });
  }

  function transferSettings(source) {
    var out = {};
    if (source.appearance) out.appearance = BK.themes.cleanAppearance(source.appearance);
    ['theme', 'customCss', 'font', 'language', 'startScreen', 'timetableView'].forEach(function (k) {
      if (typeof source[k] === 'string') out[k] = source[k];
    });
    ['fontScale', 'syncMinutes'].forEach(function (k) {
      if (typeof source[k] === 'number') out[k] = source[k];
    });
    ['home.today', 'home.campaign'].forEach(function (k) {
      if (typeof source[k] === 'boolean') out[k] = source[k];
    });
    if (source.notify && typeof source.notify === 'object') {
      out.notify = {};
      NOTIFY.forEach(function (n) {
        if (typeof source.notify[n.id] === 'boolean') out.notify[n.id] = source.notify[n.id];
      });
    }
    ['subjects', 'customThemes'].forEach(function (key) {
      var values = source[key];
      if (!values || typeof values !== 'object' || Array.isArray(values)) return;
      var map = out[key] = Object.create(null);
      Object.keys(values).forEach(function (id) {
        var entry = values[id];
        if (!entry || typeof entry !== 'object' || id in Object.prototype) return;
        var clean = {};
        Object.keys(entry).forEach(function (k) {
          if (typeof entry[k] !== 'string') return;
          if (key === 'subjects' ? k === 'nick' || k === 'color' : /^--[a-z0-9-]+$|^color-scheme$/.test(k)) clean[k] = entry[k];
        });
        map[id] = clean;
      });
    });
    return out;
  }

  function profileExtras(x) {
    var out = {};
    if (typeof x.alias === 'string' && x.alias) out.alias = x.alias;
    if (Number.isInteger(x.avatar)) out.avatar = x.avatar;
    if (Array.isArray(x.mods)) out.mods = x.mods.filter(function (id) { return !!pmod(id); });
    if (x.personal) {
      out.personal = {};
      PERSONAL.forEach(function (m) {
        var pref = x.personal[m.id];
        if (!pref) return;
        var tab = valid(m.tabs, pref.tab, null);
        var week = m.id === 'timetable' && valid(WEEK_START, pref.weekStart, null);
        if (!tab && !week) return;
        var target = out.personal[m.id] = {};
        if (tab) target.tab = tab;
        if (week) target.weekStart = week;
      });
    }
    return out;
  }

  function exportProfile(p) {
    var extra = profileExtras({ alias: names()[p.id], avatar: obj('accounts.avatars')[p.id],
      personal: obj('personal')[p.id], mods: obj('personal.mods')[p.id] });
    return Object.assign({ id: p.id, url: p.url, username: p.username, schoolName: p.schoolName || '', name: p.name || '' }, extra);
  }

  function putExtras(id, o) {
    var map = { alias: 'accounts.names', avatar: 'accounts.avatars', personal: 'personal', mods: 'personal.mods' };
    Object.keys(map).forEach(function (f) {
      var all = obj(map[f]);
      if (o[f] === undefined && !(id in all)) return;
      all = clone(all);
      if (o[f] === undefined) delete all[id];
      else all[id] = o[f];
      BK.setSetting(map[f], all);
    });
  }

  function applyTransfer() {
    var p = BK.profile;
    if (!p || p.oneTime) return;
    var pend = obj('transfer.pending');
    var k = accKey(p);
    if (!pend[k]) {
      k = accKey(p, true);
      if (!pend[k] || savedProfiles().filter(function (x) { return accKey(x, true) === k; }).length !== 1) return;
    }
    putExtras(p.id, profileExtras(pend[k]));
    pend = clone(pend);
    delete pend[k];
    delete pend[accKey(p, true)];
    BK.setSetting('transfer.pending', pend);
  }

  function b64bytes(bytes) {
    var bin = '';
    for (var i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function unb64bytes(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function deriveKey(pass, salt) {
    var c = window.crypto && window.crypto.subtle;
    if (!c) return Promise.reject(new Error(t('Šifrování není v tomto zařízení dostupné.')));
    return c.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return c.deriveKey({ name: 'PBKDF2', salt: salt, iterations: 200000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }

  function sealTransfer(payload, pass) {
    if (!window.crypto || !window.crypto.subtle) return Promise.reject(new Error(t('Šifrování není v tomto zařízení dostupné.')));
    var plain = new TextEncoder().encode(JSON.stringify(payload));
    if (TRANSFER_PREFIX.length + Math.ceil((plain.length + 44) * 4 / 3) > TRANSFER_LIMIT) return Promise.reject(new Error(t(TRANSFER_LARGE)));
    var salt = crypto.getRandomValues(new Uint8Array(16));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return deriveKey(pass, salt).then(function (key) {
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, plain);
    }).then(function (buf) {
      var ct = new Uint8Array(buf);
      var all = new Uint8Array(28 + ct.length);
      all.set(salt, 0);
      all.set(iv, 16);
      all.set(ct, 28);
      return TRANSFER_PREFIX + b64bytes(all);
    });
  }

  function transferCode(text) {
    if (text.length > TRANSFER_LIMIT) throw new Error(t(TRANSFER_LARGE));
    var code = text.replace(/\s+/g, '');
    if (code.indexOf(TRANSFER_PREFIX) !== 0 || !/^[A-Za-z0-9_-]{60,}$/.test(code.slice(TRANSFER_PREFIX.length))) {
      throw new Error(t('Neplatný kód pro přenos profilů'));
    }
    return code;
  }

  function validTransferProfile(p) {
    if (!p || p.oneTime || typeof p.username !== 'string' || !p.username || typeof p.url !== 'string') return false;
    if (p.id !== undefined && (typeof p.id !== 'string' || !p.id)) return false;
    var url = new URL(p.url);
    return url.protocol === 'https:' && !url.username && !url.password && !url.search && !url.hash && !p.url.includes('|');
  }

  function openTransfer(code, pass) {
    var invalid = t('Neplatný kód pro přenos profilů');
    var bytes;
    try {
      bytes = unb64bytes(transferCode(code).slice(TRANSFER_PREFIX.length));
    } catch (e) {
      return Promise.reject(new Error(code.length > TRANSFER_LIMIT ? t(TRANSFER_LARGE) : invalid));
    }
    return deriveKey(pass, bytes.subarray(0, 16)).then(function (key) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(16, 28) }, key, bytes.subarray(28));
    }).then(function (buf) {
      try {
        var data = JSON.parse(new TextDecoder().decode(buf));
        if (data && data.v === 1 && Array.isArray(data.profiles) && data.profiles.every(validTransferProfile)) {
          data.settings = transferSettings(data.settings || {});
          return data;
        }
      } catch (e) { /* Invalid JSON or school URL. */ }
      throw new Error(invalid);
    }, function (e) {
      if (e.name === 'OperationError') throw new Error(t('Špatné heslo nebo poškozený kód'));
      throw e;
    });
  }

  function transferBusy(button, busy) {
    button.disabled = busy;
    button.classList.toggle('busy', busy);
  }

  function saveTransfer(code) {
    if (window.Android || BK.ios) return BK.native.transferFile(code);
    var a = h('a', { download: 'baka-profiles.txt' });
    a.href = URL.createObjectURL(new Blob([code], { type: 'text/plain' }));
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    return Promise.resolve({ ok: true });
  }

  function copyTransfer(text, box) {
    var done = function () { ui.toast(t('Zkopírováno do schránky')); };
    var failed = function () { ui.toast(t('Kopírování se nezdařilo')); };
    var select = function () {
      var input = box ? box.input : h('textarea', { class: 'st-clip', readonly: true });
      if (!box) {
        input.value = text;
        document.body.appendChild(input);
      }
      input.focus();
      input.select();
      try { if (document.execCommand('copy')) return done(); }
      catch (e) { return failed(); }
      finally { if (!box) input.remove(); }
      failed();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, select);
    else select();
  }

  function showTransfer(code) {
    var box = ui.field({ label: 'Kód pro přenos', type: 'textarea', rows: 3, value: code, readonly: true, spellcheck: false, mono: true });
    var save = ui.button({ label: 'Uložit do souboru', icon: 'download', size: 'l', block: true, onClick: function () {
      transferBusy(save, true);
      Promise.resolve().then(function () { return saveTransfer(code); }).then(function (r) {
        if (r && r.cancelled) return;
        if (!r || !r.ok) throw new Error();
        if (window.Android || BK.ios) ui.toast(t('Soubor byl uložen.'));
      }).catch(function () {
        ui.toast(t('Soubor se nepodařilo uložit. Zkuste zkopírovat kód.'));
      }).then(function () { transferBusy(save, false); });
    } });
    var copy = ui.button({ label: 'Kopírovat', kind: 'tertiary', icon: 'copy', onClick: function () { copyTransfer(code, box); } });
    // The local payment encoder uses QR byte mode, level M, up to version 40.
    var fits = code.length <= 2331;
    var qr;
    if (fits && BK.payQr) {
      try { qr = BK.payQr.svg(code); } catch (e) { qr = null; }
    }
    if (qr) qr.setAttribute('aria-label', t('Kód pro přenos'));
    var hint = qr ? 'Na druhém zařízení načtěte QR kód offline čtečkou a vložte jeho text při importu.' :
      fits ? 'QR kód není dostupný. Uložte přenos do souboru.' : 'Přenos se do QR kódu nevejde. Uložte ho do souboru.';
    ui.sheet({ title: 'Exportovat profily', cls: 'tr-sheet',
      content: [h('p', { class: 'sheet-text' }, t(hint)), qr ? h('div', { class: 'tr-qr' }, qr) : null, box.el],
      actions: [save, copy] });
  }

  function exportSheet() {
    var owner = pid();
    var profiles = savedProfiles();
    if (!profiles.length || (BK.profile && BK.profile.oneTime)) return ui.toast(t('Nejdřív se přepněte na uložený profil.'));
    var choices = profiles.map(function (p) {
      return ui.checkbox({ label: p.username + ' · ' + p.url, checked: p.id === owner, onChange: update });
    });
    var settings = ui.checkbox({ label: 'Přenést i nastavení aplikace', checked: true });
    var pass = ui.field({ label: 'Heslo pro přenos', type: 'password', helper: 'Alespoň 6 znaků, budete ho potřebovat při importu' });
    var pass2 = ui.field({ label: 'Heslo znovu', type: 'password' });
    function update() {
      go.disabled = !choices.some(function (c) { return c.checked(); });
    }
    var go = ui.button({ label: 'Vytvořit kód', size: 'l', block: true, onClick: function () {
      if (pass.value().length < 6) return pass.setError(t('Heslo musí mít alespoň 6 znaků'));
      if (pass.value() !== pass2.value()) return pass2.setError(t('Hesla se neshodují'));
      var selected = profiles.filter(function (p, i) { return choices[i].checked(); });
      var current = savedProfiles();
      if (pid() !== owner || selected.some(function (p) { return !current.some(function (x) { return accKey(p) === accKey(x); }); })) {
        s.close();
        return ui.toast(t('Nejdřív se přepněte na uložený profil.'));
      }
      var payload = { v: 1, at: Date.now(), settings: settings.checked() ? transferSettings(BK.settings) : {}, profiles: selected.map(exportProfile) };
      transferBusy(go, true);
      choices.forEach(function (c) { c.input.disabled = true; });
      settings.input.disabled = pass.input.disabled = pass2.input.disabled = true;
      sealTransfer(payload, pass.value()).then(function (code) {
        if (s.closed) return;
        s.close();
        if (pid() === owner) showTransfer(code);
      }, function (e) {
        transferBusy(go, false);
        choices.forEach(function (c) { c.input.disabled = false; });
        settings.input.disabled = pass.input.disabled = pass2.input.disabled = false;
        pass.setError(e.message);
      });
    } });
    update();
    var s = ui.sheet({
      title: 'Exportovat profily',
      cls: 'tr-sheet',
      content: [h('p', { class: 'sheet-text' }, t('Vyberte profily k přenosu. Hesla k účtům ani koncepty se nepřenášejí.')),
        h('div', { class: 'tr-choices' }, choices.map(function (c) { return c.el; }), settings.el), pass.el, pass2.el],
      actions: [go]
    });
  }

  function readTransferFile(image) {
    if (window.Android || BK.ios) {
      return BK.native.transferFile(image ? 'qr' : '').then(function (r) {
        if (r && r.cancelled) return null;
        if (r && r.error === 'invalid') throw new Error(t('Neplatný kód pro přenos profilů'));
        if (!r || !r.ok) throw new Error(t(r && r.error === 'large' ? TRANSFER_LARGE : 'Soubor nelze otevřít.'));
        if (BK.ios || !image) return r.code;
        var img = new Image();
        img.src = r.image;
        return img.decode().then(function () { return img; });
      });
    }
    return new Promise(function (resolve, reject) {
      var picker = h('input', { type: 'file', accept: image ? 'image/*' : '.txt,text/plain' });
      picker.oncancel = function () { resolve(null); };
      picker.onchange = function () {
        var file = picker.files[0];
        if (!file) return resolve(null);
        if (!image && file.size > TRANSFER_LIMIT) return reject(new Error(t(TRANSFER_LARGE)));
        if (image) resolve(createImageBitmap(file));
        else file.text().then(resolve, function () { reject(new Error(t('Soubor nelze otevřít.'))); });
      };
      picker.click();
    });
  }

  function importSheet(rerender) {
    if (BK.profile && BK.profile.oneTime) return ui.toast(t('Nejdřív se přepněte na uložený profil.'));
    var owner = pid();
    var code = ui.field({ label: 'Kód pro přenos', type: 'textarea', rows: 4, mono: true, spellcheck: false, placeholder: TRANSFER_PREFIX + '...' });
    var pass = ui.field({ label: 'Heslo pro přenos', type: 'password' });
    var load = ui.button({ label: 'Načíst ze souboru', kind: 'secondary', icon: 'upload', block: true, onClick: function () { pick(false); } });
    var qr = ui.button({ label: 'Načíst QR kód z obrázku', kind: 'tertiary', block: true, onClick: function () { pick(true); } });
    var sources = h('div', { class: 'tr-sources' }, load);
    if (BK.ios) sources.appendChild(qr);
    else if (window.BarcodeDetector && BarcodeDetector.getSupportedFormats && (window.Android || window.createImageBitmap)) {
      BarcodeDetector.getSupportedFormats().then(function (formats) {
        if (formats.indexOf('qr_code') >= 0) sources.appendChild(qr);
      }, function () { /* Use an offline scanner and paste instead. */ });
    }
    function busy(button, state) {
      transferBusy(button, state);
      load.disabled = qr.disabled = go.disabled = code.input.disabled = pass.input.disabled = state;
    }
    function pick(image) {
      var button = image ? qr : load;
      busy(button, true);
      readTransferFile(image).then(function (value) {
        if (BK.ios || !image || !value) return value;
        return new BarcodeDetector({ formats: ['qr_code'] }).detect(value).then(function (codes) {
          if (codes.length !== 1) throw new Error();
          return codes[0].rawValue;
        }).finally(function () { if (value.close) value.close(); });
      }).then(function (value) {
        if (value === null || s.closed) return;
        code.value(transferCode(value));
        code.setError('');
        pass.setError('');
      }).catch(function (e) {
        code.value('');
        code.setError(image ? t(QR_ERROR) : e.message || t('Soubor nelze otevřít.'));
      }).then(function () { busy(button, false); });
    }
    var go = ui.button({ label: 'Importovat', size: 'l', block: true, onClick: function () {
      if (!code.value().trim()) return code.setError(t('Neplatný kód pro přenos profilů'));
      if (!pass.value()) return pass.setError(t('Vyplňte heslo'));
      busy(go, true);
      openTransfer(code.value(), pass.value()).then(function (data) {
        busy(go, false);
        if (s.closed) return;
        if (pid() !== owner || (BK.profile && BK.profile.oneTime)) return s.close();
        var summary = h('div', { class: 'tr-summary' },
          h('p', null, t('Nastavení těchto profilů se přepíše. K novým účtům se musíte přihlásit.')),
          Object.keys(data.settings).length ? h('p', null, t('Přepíše se i nastavení aplikace.')) : null,
          data.profiles.map(function (p) { return h('p', null, p.username + ' · ' + p.url); }));
        return ui.dialog({ title: 'Importovat profily?', body: summary,
          actions: [{ label: 'Zrušit', value: false }, { label: 'Importovat', value: true, kind: 'danger' }] }).then(function (yes) {
          if (!yes || s.closed) return;
          if (pid() !== owner || (BK.profile && BK.profile.oneTime)) return s.close();
          var missing = restoreTransfer(data);
          s.close();
          transferResult(missing);
          rerender();
        });
      }, function (e) {
        busy(go, false);
        if (e.message === t('Špatné heslo nebo poškozený kód')) pass.setError(e.message);
        else code.setError(e.message);
      });
    } });
    var s = ui.sheet({
      title: 'Importovat profily',
      cls: 'tr-sheet',
      content: [h('p', { class: 'sheet-text' }, t('Načtěte soubor nebo vložte kód. QR kód můžete načíst offline čtečkou a vložit jeho text sem.')),
        sources, code.el, pass.el],
      actions: [go, ui.button({ label: 'Zrušit', kind: 'tertiary', onClick: function () { s.close(); } })]
    });
  }

  function restoreTransfer(data) {
    var st = data.settings;
    Object.keys(st).forEach(function (k) {
      if (k !== 'customCss' && k !== 'theme' && k !== 'language') BK.setSetting(k, st[k]);
    });
    if (typeof st.customCss === 'string') {
      try { BK.themes.setCustomCss(st.customCss); } catch (e) { ui.toast(t('CSS v kódu nelze použít: {error}', { error: e.message })); }
    }
    if (typeof st.theme === 'string') BK.themes.apply(st.theme);
    if (typeof st.language === 'string' && st.language !== BK.lang && BK.languages.some(function (l) { return l.id === st.language; })) BK.setLanguage(st.language);
    var local = savedProfiles();
    var pend = clone(obj('transfer.pending'));
    var missing = [];
    data.profiles.forEach(function (x) {
      var key = accKey(x);
      var matches = local.filter(function (p) { return accKey(p, !x.id) === key; });
      var hit = matches.length === 1 ? matches[0] : null;
      var ex = profileExtras(x);
      if (ex.alias && BK.login && BK.login.aliasError && BK.login.aliasError(ex.alias, hit ? hit.id : null)) delete ex.alias;
      if (hit) {
        putExtras(hit.id, ex);
        delete pend[key];
        delete pend[accKey(hit, true)];
      } else {
        pend[key] = ex;
        missing.push(x);
      }
    });
    BK.setSetting('transfer.pending', pend);
    return missing;
  }

  function transferResult(missing) {
    if (!missing.length) {
      ui.toast(t('Profily byly importovány'));
      return;
    }
    var s = ui.sheet({
      title: 'Přihlaste se k účtům',
      content: [h('p', { class: 'sheet-text' }, t('Přihlaste se k těmto účtům znovu.')),
        ui.list(missing.map(function (x) {
          return ui.row({ icon: 'school', title: x.alias || x.name || x.username, meta: [x.schoolName || x.url, x.username].filter(Boolean).join(' | '),
            trailing: ui.icon('copy', 18, 'chev'), onClick: function () { copyTransfer(x.url + '\n' + x.username); } });
        }))],
      actions: [ui.button({ label: 'Přidat nový profil', icon: 'plus', size: 'l', block: true, onClick: function () { s.close(); BK.go('#/login?add=1'); } })]
    });
  }

  function avatarOf(p, size, ring) {
    if (BK.mod('privacy')) return BK.avatar.el(p, size, ring);
    if (BK.avatar) {
      var ph = BK.avatar.photo(p.id, size, ring);
      if (ph) return ph;
    }
    var a = BK.login && BK.login.avatar ? BK.login.avatar(p.id, size) : null;
    return a || ui.avatar(profName(p), size, ring);
  }

  function photoRow(p, done) {
    if (!BK.avatar) return null;
    var has = !!BK.avatar.get(p.id);
    var pickIt = function () { BK.avatar.pick(p.id).then(function (ok) { if (ok && done) done(); }); };
    return ui.row({
      icon: 'camera',
      title: t('Profilová fotka'),
      meta: t('Zůstane jen v tomto telefonu, nikam se neodesílá'),
      value: t(has ? 'Změnit' : 'Vybrat'),
      chevron: true,
      onClick: function () {
        if (!has) return pickIt();
        var sh = ui.sheet({
          title: 'Profilová fotka',
          content: [
            h('div', { class: 'acc-photo-prev', style: { display: 'flex', justifyContent: 'center', padding: '4px 0 12px' } }, BK.avatar.photo(p.id, 96)),
            h('p', { class: 'label', style: { textAlign: 'center', margin: '0 0 12px' } }, t('Fotka zůstane jen v tomto telefonu. Nikdo jiný ji neuvidí.'))
          ],
          actions: [
            ui.button({ label: 'Vybrat z galerie', icon: 'camera', size: 'l', block: true, onClick: function () { sh.close(); pickIt(); } }),
            ui.button({ label: 'Odebrat', kind: 'danger', icon: 'trash', size: 'l', block: true, onClick: function () {
              sh.close();
              BK.avatar.remove(p.id);
              if (done) done();
            } })
          ]
        });
      }
    });
  }

  function removeProfile(p, rerender, logout) {
    var ask = logout
      ? { title: 'Odhlásit se?', body: t('Účet {name} bude z tohoto zařízení odebrán včetně uložených dat.', { name: profName(p) }),
        actions: [{ label: 'Zrušit', value: false }, { label: 'Odhlásit', value: true }] }
      : { title: 'Vymazat účet?', body: 'Profil bude ze zařízení trvale odstraněn.',
        actions: [{ label: 'Zrušit', value: false }, { label: 'Ano', value: true, kind: 'danger' }] };
    return ui.dialog(ask).then(function (yes) {
      if (!yes) return null;
      var wasActive = BK.profile && BK.profile.id === p.id;
      return BK.removeAccount(p.id).then(function () {
        if (!logout) ui.toast(t('Účet byl odstraněn'));
        if (!wasActive) rerender();
      });
    }).catch(function () {
      ui.toast(t('Smazání profilu se nezdařilo.'));
    });
  }

  function editProfile(p, rerender) {
    var active = BK.profile && BK.profile.id === p.id;
    var f = ui.field({ label: 'Vaše pojmenování účtu', value: profName(p), maxlength: 200, helper: 'Zobrazuje se jen v tomto zařízení' });
    var av = h('span', { class: 'acc-edit-av' });
    function paintAv() {
      av.textContent = '';
      av.appendChild(avatarOf(p, 48, active));
    }
    paintAv();
    var extra = [];
    var photo = photoRow(p, function () { s.close(); });
    if (photo) extra.push(photo);
    if (BK.login && BK.login.pickAvatar) {
      extra.push(ui.row({ icon: 'user-circle', title: t('Obrázek účtu'), value: t('Změnit'), chevron: true, onClick: function () {
        BK.login.pickAvatar(p.id, function () { paintAv(); });
      } }));
    }
    if (active && BK.login && BK.login.relogin) {
      extra.push(ui.row({ icon: 'lock', title: t('Změnit uložené heslo'), chevron: true, onClick: function () {
        s.close();
        BK.login.relogin(p).then(function () { rerender(); }, function () {});
      } }));
    }
    var s = ui.sheet({
      title: 'Upravit účet',
      content: [
        h('div', { class: 'acc-edit-head' }, av,
          h('div', { class: 'acc-edit-text' }, h('span', { class: 'acc-name' }, p.name || p.username || ''),
            h('span', { class: 'label' }, [p.schoolName, p.username].filter(Boolean).join(' | ')))),
        f.el,
        extra.length ? h('div', { class: 'acc-extra' }, ui.list(extra)) : null
      ],
      onClose: function () { rerender(); },
      actions: [
        ui.button({ label: 'Uložit', size: 'l', block: true, onClick: function () {
          var v = f.value().replace(/[\u0000-\u001f]/g, '');
          if (v.normalize) v = v.normalize('NFC');
          v = v.trim();
          var err = BK.login && BK.login.aliasError ? BK.login.aliasError(v, p.id) : '';
          if (!err && v.length > 200) err = t('Max. délka je 200 znaků');
          if (!err && (BK.profiles || []).some(function (o) { return o.id !== p.id && v && profName(o).toLowerCase() === v.toLowerCase(); })) err = t('Tento název již používá jiný profil.');
          if (err) {
            f.setError(err);
            return;
          }
          var n = clone(names());
          if (!v || v === p.name) delete n[p.id];
          else n[p.id] = v;
          BK.setSetting('accounts.names', n);
          s.close();
        } }),
        ui.button({ label: 'Vymazat účet', kind: 'danger', icon: 'trash', onClick: function () {
          s.close();
          removeProfile(p, rerender);
        } })
      ]
    });
  }

  function oneTimeIds() {
    return BK.profiles.filter(function (p) { return p.oneTime; }).map(function (p) { return p.id; });
  }

  function renderAccounts(el) {
    var busy = false;
    function open(p) {
      if (busy) return;
      busy = true;
      ui.toast(t('Přihlašuji...'), { ms: 1500 });
      Promise.resolve(BK.switchProfile(p.id)).then(function () { busy = false; }, function () { busy = false; });
    }
    function paint() {
      el.textContent = '';
      var list = BK.profiles || [];
      var once = oneTimeIds();
      var masked = BK.mod('privacy');
      if (!list.length) {
        el.appendChild(ui.card(h('div', { class: 'state' }, h('p', null, t('Seznam účtů je prázdný')))));
      } else {
        el.appendChild(h('div', { class: 'acc-list' }, list.map(function (p) {
          var active = BK.profile && p.id === BK.profile.id;
          var ut = String(p.userType || '').toLowerCase();
          var type = TYPE_TEXT[ut] || p.userType || '';
          var kids = !masked && Array.isArray(p.students) && ROLE_RING[ut] === 'parent' ? p.students.filter(Boolean) : [];
          var meta = masked ? '' : [kids.length ? null : p.className, p.schoolName].filter(Boolean).join(' | ') || p.url || '';
          if (daybook()) {
            var details = [type && t(type), active && t('Aktivní'), p.unread && t('{n} nepřečteno', { n: p.unread }),
              p.oneTime && t('Jednorázové přihlášení')].filter(Boolean);
            var info = h('span', { class: 'acc-text' }, h('span', { class: 'acc-name' }, profName(p)),
              meta ? h('span', null, meta) : null, kids.length ? h('span', null, kids.join(' · ')) : null,
              details.length ? h('span', null, details.join(' · ')) : null,
              p.authRequired ? h('span', { class: 'acc-expired' }, t('Přihlášení vypršelo')) : null);
            return h('div', { class: 'acc-entry' },
              h(active ? 'div' : 'button', { class: 'acc-choice', type: active ? null : 'button', onclick: active ? null : function () { open(p); } },
                avatarOf(p, 48), info, active ? ui.icon('check', 20, 'st-tick') : null),
              masked ? null : ui.iconButton('pencil', t('Upravit účet') + ': ' + profName(p), function () { editProfile(p, paint); }));
          }
          return ui.card([
            h('div', { class: 'acc-row' },
              h('span', { class: 'acc-av' + (active ? ' on' : '') + (ROLE_RING[ut] ? ' ' + ROLE_RING[ut] : '') }, avatarOf(p, 40, true)),
              h('div', { class: 'acc-text' },
                h('span', { class: 'acc-name' }, profName(p)),
                meta ? h('span', { class: 'label' }, meta) : null,
                h('span', { class: 'acc-tags' },
                  type ? ui.tag(t(type), '--text-2') : null,
                  p.unread ? ui.tag(t('{n} nepřečteno', { n: p.unread }), '--accent') : null,
                  active ? ui.tag('Aktivní', '--ok') : null,
                  once.indexOf(p.id) >= 0 ? ui.tag('Jednorázové přihlášení', '--warn') : null,
                  p.authRequired ? ui.tag('Přihlášení vypršelo', '--danger') : null)),
              masked ? null : ui.iconButton('pencil', 'Upravit účet', function (e) { e.stopPropagation(); editProfile(p, paint); })),
            kids.length ? h('div', { class: 'acc-kids' }, kids.map(function (k) { return h('span', null, ui.icon('user', 14), k); })) : null
          ], { cls: 'acc-card' + (active ? ' on' : ''), onClick: active ? null : function () { open(p); } });
        })));
      }
      var logout = BK.profile && (!masked || BK.profile.oneTime);
      function signOut() { removeProfile(BK.profile, paint, true); }
      if (daybook()) {
        el.appendChild(ui.list([
          ui.row({ title: t('Přidat nový profil'), href: '#/login?add=1', cls: 'st-action', chevron: false }),
          ui.row({ title: t('Jednorázové přihlášení'), href: '#/login?once=1', cls: 'st-action', chevron: false })
        ]));
        if (logout) el.appendChild(ui.list([ui.row({ title: t('Odhlásit'), cls: 'st-destructive', onClick: signOut, chevron: false })]));
      } else {
        el.appendChild(h('div', { class: 'st-actions col' },
          ui.button({ label: 'Přidat nový profil', icon: 'plus', size: 'l', block: true, onClick: function () { BK.go('#/login?add=1'); } }),
          ui.button({ label: 'Jednorázové přihlášení', kind: 'secondary', icon: 'user-circle', block: true, onClick: function () { BK.go('#/login?once=1'); } }),
          logout ? ui.button({ label: 'Odhlásit', kind: 'tertiary', icon: 'logout', onClick: signOut }) : null));
      }
      if (masked) {
        el.appendChild(ui.list([ui.row({ title: t('Režim pro snímky obrazovky'), href: '#/mods',
          meta: t('Pro úpravy a přenos účtů vypněte tento režim.') })]));
        return;
      }
      el.append(ui.section('Přenos profilů'),
        ui.list([
          ui.row({ icon: 'upload', title: t('Exportovat profily'), chevron: true, onClick: exportSheet }),
          ui.row({ icon: 'download', title: t('Importovat profily'), chevron: true, onClick: function () { importSheet(paint); } })
        ]),
        ui.list([navRow('settings', 'Nastavení', null, '#/nastaveni')]));
    }
    paint();
    BK.loadProfiles().then(function () {
      pruneOrphans();
      paint();
    });
  }

  var OFL_TEXT = "Source Sans 3\nCopyright 2010-2024 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source'.\nBundled as WOFF2 subsets from the @fontsource-variable/source-sans-3 5.3.0 package.\n\nThis Font Software is licensed under the SIL Open Font License, Version 1.1.\nThis license is copied below, and is also available with a FAQ at:\nhttp://scripts.sil.org/OFL\n\n\n-----------------------------------------------------------\nSIL OPEN FONT LICENSE Version 1.1 - 26 February 2007\n-----------------------------------------------------------\n\nPREAMBLE\nThe goals of the Open Font License (OFL) are to stimulate worldwide\ndevelopment of collaborative font projects, to support the font creation\nefforts of academic and linguistic communities, and to provide a free and\nopen framework in which fonts may be shared and improved in partnership\nwith others.\n\nThe OFL allows the licensed fonts to be used, studied, modified and\nredistributed freely as long as they are not sold by themselves. The\nfonts, including any derivative works, can be bundled, embedded,\nredistributed and/or sold with any software provided that any reserved\nnames are not used by derivative works. The fonts and derivatives,\nhowever, cannot be released under any other type of license. The\nrequirement for fonts to remain under this license does not apply\nto any document created using the fonts or their derivatives.\n\nDEFINITIONS\n\"Font Software\" refers to the set of files released by the Copyright\nHolder(s) under this license and clearly marked as such. This may\ninclude source files, build scripts and documentation.\n\n\"Reserved Font Name\" refers to any names specified as such after the\ncopyright statement(s).\n\n\"Original Version\" refers to the collection of Font Software components as\ndistributed by the Copyright Holder(s).\n\n\"Modified Version\" refers to any derivative made by adding to, deleting,\nor substituting -- in part or in whole -- any of the components of the\nOriginal Version, by changing formats or by porting the Font Software to a\nnew environment.\n\n\"Author\" refers to any designer, engineer, programmer, technical\nwriter or other person who contributed to the Font Software.\n\nPERMISSION & CONDITIONS\nPermission is hereby granted, free of charge, to any person obtaining\na copy of the Font Software, to use, study, copy, merge, embed, modify,\nredistribute, and sell modified and unmodified copies of the Font\nSoftware, subject to the following conditions:\n\n1) Neither the Font Software nor any of its individual components,\nin Original or Modified Versions, may be sold by itself.\n\n2) Original or Modified Versions of the Font Software may be bundled,\nredistributed and/or sold with any software, provided that each copy\ncontains the above copyright notice and this license. These can be\nincluded either as stand-alone text files, human-readable headers or\nin the appropriate machine-readable metadata fields within text or\nbinary files as long as those fields can be easily viewed by the user.\n\n3) No Modified Version of the Font Software may use the Reserved Font\nName(s) unless explicit written permission is granted by the corresponding\nCopyright Holder. This restriction only applies to the primary font name as\npresented to the users.\n\n4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font\nSoftware shall not be used to promote, endorse or advertise any\nModified Version, except to acknowledge the contribution(s) of the\nCopyright Holder(s) and the Author(s) or with their explicit written\npermission.\n\n5) The Font Software, modified or unmodified, in part or in whole,\nmust be distributed entirely under this license, and must not be\ndistributed under any other license. The requirement for fonts to\nremain under this license does not apply to any document created\nusing the Font Software.\n\nTERMINATION\nThis license becomes null and void if any of the above conditions are\nnot met.\n\nDISCLAIMER\nTHE FONT SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND,\nEXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF\nMERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT\nOF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE\nCOPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,\nINCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL\nDAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING\nFROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM\nOTHER DEALINGS IN THE FONT SOFTWARE.\n";

  var MIT_TERMS = "Permission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the \"Software\"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.\n";

  var LICENSES = [
    { name: 'Baka', meta: 'MIT License, tesy', text: 'MIT License\n\nCopyright (c) 2026 tesy\n\n' + MIT_TERMS },
    { name: 'Source Sans 3 / Daybook Sans', meta: 'SIL Open Font License 1.1, Adobe', text: OFL_TEXT },
    { name: 'Tabler Icons', meta: 'MIT License, Paweł Kuna', text:
      'Tabler Icons 3.48.0 (outline subset embedded in js/ui.js as path data)\n\nMIT License\n\nCopyright (c) 2020-2026 Paweł Kuna\n\n' + MIT_TERMS },
    { name: 'Natsuki / DDLC', meta: '© Team Salvato', text:
      'Natsuki is from Doki Doki Literature Club! Artwork © Team Salvato; character art by Satchely.\n\n' +
      'These are noncommercial fan-made icons. Team Salvato does not sponsor or endorse Baka. The MIT license for the code does not cover this artwork or grant permission to redistribute it.\n\n' +
      'Original illustration: https://doki-doki-literature-club.fandom.com/wiki/Natsuki_(DDLC)\n' +
      'Chibi artwork: https://ddlc.moe/images/sticker_n.png\n' +
      'Guidelines: https://teamsalvato.com/ip-guidelines' },
    { name: 'Bakaláři', meta: 'Ikona aplikace', text:
      'These personal icon variants use the Bakaláři logo. The artwork and trademarks belong to their respective owners and are not covered by the MIT license for the code.\n\n' +
      'Baka is independent of Bakaláři.\n\nhttps://www.bakalari.cz/' }
  ];

  function licenseSheet(l) {
    ui.sheet({ title: l.name, content: h('pre', { class: 'lic-text' }, l.text), cls: 'lic-sheet' });
  }

  function renderAbout(el) {
    var verV = h('span', { class: 'v num' }, '-');
    var apiV = h('span', { class: 'v num' }, BK.profile && BK.profile.apiVersion ? BK.profile.apiVersion : '-');
    var devV = h('span', { class: 'v ab-device' }, '-');
    var timer = null;
    var verRow = h('div', { class: 'kv ab-ver' }, h('span', { class: 'k' }, t('Verze aplikace')), verV);
    var start = function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var on = !BK.themes.isSafe();
        BK.themes.setSafe(on);
        BK.native.haptic('confirm').catch(function () {});
        ui.toast(on ? t('Nouzový režim zapnut') : t('Nouzový režim vypnut'));
      }, 700);
    };
    var stop = function () { clearTimeout(timer); };
    verRow.addEventListener('pointerdown', start);
    verRow.addEventListener('pointerup', stop);
    verRow.addEventListener('pointerleave', stop);
    verRow.addEventListener('pointercancel', stop);
    verRow.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    el.append(
      h('div', { class: 'ab-hero' },
        h('span', { class: 'ab-mark' }, appIconImage(BK.setting('appIcon', 'anime'))),
        h('h2', { class: 'ab-name' }, 'Baka'),
        h('p', { class: 'ab-tag' }, t('Neoficiální aplikace pro Bakaláře')),
        h('p', { class: 'ab-tag' }, t('Jméno odkazuje na Bakaláře a japonské ばか.'))),
      ui.card(h('div', { class: 'kv-list' }, verRow,
        h('div', { class: 'kv' }, h('span', { class: 'k' }, t('Verze školního API')), apiV),
        h('div', { class: 'kv' }, h('span', { class: 'k' }, t('Zařízení')), devV))),
      ...(BK.ios ? [ui.list([ui.row({ icon: 'external-link', title: t('Instalace a aktualizace pro iPhone'), onClick: function () {
        var readme = BK.lang === 'cs' ? 'README.md' : 'README.en.md';
        BK.native.openWeb('https://github.com/ItsTesy/baka/blob/main/' + readme + '#iphone', 'Baka').then(function (ok) {
          if (!ok) ui.toast(ui.errorText());
        }, function () { ui.toast(ui.errorText()); });
      } })])] : []),
      ui.section('Licence a grafika'),
      ui.list(LICENSES.map(function (l) {
        return ui.row({ icon: 'file-text', title: l.name, meta: t(l.meta), onClick: function () { licenseSheet(l); } });
      })),
      ui.list([
        ui.row({ icon: 'external-link', title: t('Zásady ochrany osobních údajů systému Bakaláři'), onClick: function () {
          BK.native.openWeb('https://www.bakalari.cz/Static/GDPR/deklarace', t('Zásady ochrany osobních údajů systému Bakaláři')).catch(function (e) { BK.ui.toast(BK.ui.errorText(e)); });
        } })
      ]));

    BK.native.appInfo().then(function (a) {
      if (!a) return;
      verV.textContent = a.versionName ? a.versionName + ' (' + a.versionCode + ')' : '-';
      devV.textContent = [a.device, systemLabel(a)].filter(Boolean).join('\n') || '-';
    }, function () {});
    if (BK.profile) {
      BK.load(BK.Q.apiInfo, function (d) {
        if (d && d.ApiVersion) apiV.textContent = d.ApiVersion;
      }, { error: function () {} });
    }
    return stop;
  }

  function needUser(render) {
    return function (el, params, query) {
      if (BK.user.data || !BK.profile) return render(el, params, query);
      var token = BK.router.token();
      var done = false;
      var inner = null;
      function live() { return !done && token === BK.router.token(); }
      function go(d) {
        if (!d || !live()) return;
        done = true;
        BK.events.off('user', go);
        el.textContent = '';
        inner = render(el, params, query);
      }
      function attempt() {
        el.textContent = '';
        el.appendChild(ui.skeleton('list'));
        var hit = null;
        try { hit = BK.api.peek(BK.Q.user.method, BK.Q.user.path, BK.Q.user.body); } catch (e) { hit = null; }
        Promise.resolve(hit).then(function (c) {
          if (!live()) return;
          if (c && c.data && typeof c.data === 'object' && !BK.user.data) BK.user.set(c.data);
          if (BK.user.data) return null;
          return BK.api.fetch(BK.Q.user).then(function (r) {
            if (!live()) return;
            if (r && r.data && typeof r.data === 'object') BK.user.set(r.data);
            else throw new Error(t('Chyba'));
          });
        }).catch(function (err) {
          if (!live() || BK.user.data) return;
          el.textContent = '';
          el.appendChild(ui.errorState(err, attempt));
        });
      }
      BK.events.on('user', go);
      attempt();
      return function () {
        done = true;
        BK.events.off('user', go);
        if (typeof inner === 'function') inner();
      };
    };
  }

  BK.route('#/nastaveni', { title: 'Nastavení', cls: 'st', render: needUser(renderSettings) });
  BK.route('#/nastaveni/notifikace', { title: 'Notifikace', cls: 'st', subtitle: false, render: needUser(renderNotifications) });
  BK.route('#/nastaveni/uzivatelske', { title: 'Uživatelské nastavení', cls: 'st', render: needUser(renderPersonal) });
  BK.route('#/nastaveni/uzivatelske/:module', { title: 'Uživatelské nastavení', cls: 'st', render: needUser(renderPersonalDetail) });
  BK.route('#/nastaveni/potize', { title: 'Řešení potíží', cls: 'st', render: renderTrouble });
  BK.route('#/vzhled', { title: 'Vzhled', cls: 'st', render: needUser(renderAppearance) });
  BK.route('#/vzhled/rozhrani', { title: 'Přizpůsobit rozhraní', cls: 'st', subtitle: false, render: renderCustomize });
  BK.route('#/vzhled/editor', { title: 'Upravit motiv', cls: 'st ed', render: renderEditor });
  BK.route('#/vzhled/css', { title: 'Vlastní CSS', cls: 'st', render: renderCss });
  BK.route('#/vzhled/predmety', { title: 'Předměty', cls: 'st', render: needUser(renderSubjects) });
  BK.route('#/ucty', { title: 'Účty', subtitle: false, cls: 'st', render: renderAccounts });
  BK.route('#/o-aplikaci', { title: 'O aplikaci', subtitle: false, cls: 'st', render: renderAbout });
})();
