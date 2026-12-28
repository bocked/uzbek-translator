/* ============================================================================
   i18n.js — interfeys tilini boshqarish (faqat brauzerda)
   ----------------------------------------------------------------------------
   Til localStorage'da saqlanadi. Hech qanday tarmoq so'rovi yuborilmaydi:
   barcha tarjimalar shu fayl ichida. Har bir satr tartibi:
   uz | uz-yangi | uz-kirill | ru | en
   ========================================================================== */
(function () {
    'use strict';

    var CODES = ['uz', 'uz-yangi', 'uz-kirill', 'ru', 'en'];
    var KEY = 'yerlikoglon:lang:v1';

    var META = {
        'uz':       { flag: 'uz', lang: 'uz',      code: 'UZ' },
        'uz-yangi': { flag: 'uz', lang: 'uz',      code: 'YÖ' },
        'uz-kirill':{ flag: 'uz', lang: 'uz-Cyrl', code: 'ЎЗ' },
        'ru':       { flag: 'ru', lang: 'ru',      code: 'RU' },
        'en':       { flag: 'gb', lang: 'en',      code: 'EN' }
    };

    var ROWS = {
        /* --- meta / header ------------------------------------------------ */
        'meta.title': [
            "Yangi o'zbek alifbosi — Tarjimon va fayl o'giruvchi",
            "Yangi özbek alifbosi — Tarjimon va fayl ögiruvçi",
            "Янги ўзбек алифбоси — Таржимон ва файл ўгирувчи",
            "Новый узбекский алфавит — переводчик и конвертер файлов",
            "New Uzbek Alphabet — Text & File Converter"
        ],
        'meta.desc': [
            "Matn, Word (.docx) va Excel (.xlsx) fayllarini yangi o'zbek alifbosiga (Ö ö, Ş ş, Ç ç, Ğ ğ) o'giradi. To'liq brauzerda, fayllar hech qayerga yuborilmaydi.",
            "Matn, Word (.docx) va Excel (.xlsx) fayllarini yangi özbek alifbosiga (Ö ö, Ş ş, Ç ç, Ğ ğ) ögiradi. To'liq brauzerda, fayllar heç qayerga yuborilmaydi.",
            "Матн, Word (.docx) ва Excel (.xlsx) файлларини янги ўзбек алифбосига (Ö ö, Ş ş, Ç ç, Ğ ğ) ўгиради. Тўлиқ браузерда, файллар ҳеч қаерга юборилмайди.",
            "Переводит текст и файлы Word (.docx) / Excel (.xlsx) в новый узбекский алфавит (Ö ö, Ş ş, Ç ç, Ğ ğ). Всё работает в браузере, файлы никуда не отправляются.",
            "Converts text and Word (.docx) / Excel (.xlsx) files to the new Uzbek alphabet (Ö ö, Ş ş, Ç ç, Ğ ğ). Runs entirely in your browser — files are never uploaded."
        ],
        'brand.name': [
            "Yangi alifbo", "Yangi alifbo", "Янги алифбо", "Новый алфавит", "New alphabet"
        ],
        'brand.sub': [
            "o'zbek yozuvi o'giruvchisi",
            "özbek yozuvi ögiruvçisi",
            "ўзбек ёзуви ўгирувчиси",
            "конвертер узбекской письменности",
            "Uzbek script converter"
        ],
        'head.note': [
            "Fayllar brauzerda qoladi", "Fayllar brauzerda qoladi",
            "Файллар браузерда қолади", "Файлы остаются в браузере", "Files stay in your browser"
        ],

        /* --- intro / setup ------------------------------------------------ */
        'intro.eyebrow': [
            "Matn · Word · Excel", "Matn · Word · Excel",
            "Матн · Word · Excel", "Текст · Word · Excel", "Text · Word · Excel"
        ],
        'intro.title': [
            "Yozuvni yangi o'zbek alifbosiga o'giring",
            "Yozuvni yangi özbek alifbosiga ögiring",
            "Ёзувни янги ўзбек алифбосига ўгиринг",
            "Переведите текст в новый узбекский алфавит",
            "Convert text to the new Uzbek alphabet"
        ],
        'intro.desc': [
            "Eski lotin yoki kirill yozuvidagi matnni, Word va Excel hujjatlarini bir zumda yangi alifboga o'tkazing. Hech narsa serverga yuborilmaydi.",
            "Eski lotin yoki kirill yozuvidagi matnni, Word va Excel hujjatlarini bir zumda yangi alifboga ötkazing. Heç narsa serverga yuborilmaydi.",
            "Эски лотин ёки кирилл ёзувидаги матнни, Word ва Excel ҳужжатларини бир зумда янги алифбога ўтказинг. Ҳеч нарса серверга юборилмайди.",
            "Мгновенно переводите текст со старой латиницы или кириллицы, а также документы Word и Excel в новый алфавит. Ничего не отправляется на сервер.",
            "Instantly convert text from old Latin or Cyrillic, plus Word and Excel documents, to the new alphabet. Nothing is sent to a server."
        ],
        'setup.label': [
            "Yo'nalish", "Yönaliş", "Йўналиш", "Направление", "Direction"
        ],
        'setup.aria': [
            "O'girish yo'nalishi", "Ögiriş yönalişi", "Ўгириш йўналиши",
            "Направление преобразования", "Conversion direction"
        ],
        'mode.lotin': [
            "Lotin → Yangi", "Lotin → Yangi", "Лотин → Янги", "Латиница → Новая", "Latin → New"
        ],
        'mode.kirill': [
            "Kirill → Yangi", "Kirill → Yangi", "Кирилл → Янги", "Кириллица → Новая", "Cyrillic → New"
        ],
        'mode.orqaga': [
            "Yangi → Lotin", "Yangi → Lotin", "Янги → Лотин", "Новая → Латиница", "New → Latin"
        ],
        'dir.auto': [
            "Avto", "Avto", "Авто", "Авто", "Auto"
        ],
        'dir.eski': [
            "Eski lotin", "Eski lotin", "Эски лотин", "Старая латиница", "Old Latin"
        ],
        'dir.kirill': [
            "Kirill", "Kirill", "Кирилл", "Кириллица", "Cyrillic"
        ],
        'dir.yangi': [
            "Yangi alifbo", "Yangi alifbo", "Янги алифбо", "Новый алфавит", "New alphabet"
        ],
        'dir.from': [
            "Manba yozuvi", "Manba yözüvi", "Манба ёзуви", "Исходный алфавит", "Source script"
        ],
        'dir.to': [
            "Natija yozuvi", "Netiçe yözüvi", "Натижа ёзуви", "Целевой алфавит", "Target script"
        ],
        'dir.swap': [
            "Yo'nalishni almashtirish", "Yönalişni almaştiriş", "Йўналишни алмаштириш",
            "Поменять направление", "Swap direction"
        ],
        'opt.links': [
            "Havolalarni saqlash", "Havolalarni saqlaş", "Ҳаволаларни сақлаш",
            "Сохранять ссылки", "Keep links"
        ],

        /* --- tabs / editor ------------------------------------------------ */
        'tabs.aria': [
            "Bo'limlar", "Bölimlar", "Бўлимлар", "Разделы", "Sections"
        ],
        'tab.matn': ["Matn", "Matn", "Матн", "Текст", "Text"],
        'tab.fayl': ["Fayl", "Fayl", "Файл", "Файл", "File"],
        'tab.qoida': ["Qoidalar", "Qoidalar", "Қоидалар", "Правила", "Rules"],
        'pane.src': ["Manba matn", "Manba matn", "Манба матн", "Исходный текст", "Source text"],
        'pane.out': ["Natija", "Natija", "Натижа", "Результат", "Result"],
        'ph.src': [
            "Matnni shu yerga yozing yoki qo'ying…",
            "Matnni şu yerga yozing yoki qo'ying…",
            "Матнни шу ерга ёзинг ёки қўйинг…",
            "Введите или вставьте текст здесь…",
            "Type or paste text here…"
        ],
        'ph.out': [
            "Natija shu yerda paydo bo'ladi",
            "Natija şu yerda paydo bo'ladi",
            "Натижа шу ерда пайдо бўлади",
            "Результат появится здесь",
            "The result will appear here"
        ],
        'btn.copy': ["Nusxa olish", "Nusxa oliş", "Нусха олиш", "Копировать", "Copy"],
        'btn.swap': [
            "Natijani manbaga", "Natijani manbaga", "Натижани манбага",
            "Результат в источник", "Use result as source"
        ],
        'btn.clear': ["Tozalash", "Tozalash", "Тозалаш", "Очистить", "Clear"],

        /* --- file view ---------------------------------------------------- */
        'drop.title': [
            "Faylni tanlang yoki bu yerga tashlang tilni yuklab olishda tanlaysiz",
            "Faylni tanlang yoki bu yerga taşlang tilni yuklab olişda tanlaysiz",
            "Файлни танланг ёки бу ерга ташланг, тилни юклаб олишда танлайсиз",
            "Выберите файл или перетащите его сюда — язык будет выбран при скачивании",
            "Choose a file or drop it here — you'll pick the language when downloading"
        ],
        'drop.desc': [
            "Word yoki Excel hujjati — bir nechta faylni birga yuklash mumkin",
            "Word yoki Excel hujjati — bir neçta faylni birga yuklaş mumkin",
            "Word ёки Excel ҳужжати — бир нечта файлни бирга юклаш мумкин",
            "Документ Word или Excel — можно загрузить несколько файлов одновременно",
            "Word or Excel document — you can upload multiple files at once"
        ],
        'drop.multi': [
            "bir nechta fayl", "bir neçta fayl", "бир нечта файл",
            "несколько файлов", "multiple files"
        ],
        'zip.group': [
            "ZIP yuklab olish", "ZIP yuklab oliş", "ZIP юклаб олиш",
            "Скачать ZIP", "Download ZIP"
        ],
        'zip.aria': [
            "ZIP uchun alifbo tanlash", "ZIP uchun alifbo tanlaş", "ZIP учун алифбо танлаш",
            "Выбрать алфавит для ZIP", "Choose alphabet for ZIP"
        ],
        'zip.menuAria': [
            "ZIP uchun alifbo", "ZIP uchun alifbo", "ZIP учун алифбо",
            "Алфавит для ZIP", "ZIP alphabet"
        ],
        'zip.default': [
            "Hammasini yuklab olish (.zip)", "Hammasini yuklab oliş (.zip)",
            "Ҳаммасини юклаб олиш (.zip)", "Скачать все (.zip)", "Download all (.zip)"
        ],
        'zip.count': [
            "Hammasini yuklab olish ({n} fayl)", "Hammasini yuklab oliş ({n} fayl)",
            "Ҳаммасини юклаб олиш ({n} файл)", "Скачать все ({n} файлов)",
            "Download all ({n} files)"
        ],
        'clear.files': [
            "Ro'yxatni tozalash", "Ro'yxatni tozalaş", "Рўйхатни тозалаш",
            "Очистить список", "Clear list"
        ],
        'file.note': [
            "Fayl ichidagi shrift, rang, jadval va kataklar o'zgartirilmaydi — faqat harflar almashtiriladi. Har bir fayl yonidagi <b>▾</b> tugmasi bilan, shuningdek ZIP yuklab olish tugmasi yonidagi <b>▾</b> bilan natija alifbosini tanlashingiz mumkin. Eski <b>.doc</b> va <b>.xls</b> formatlari qo'llab-quvvatlanmaydi; ularni avval Word yoki Excel'da <b>.docx</b> / <b>.xlsx</b> qilib saqlang.",
            "Fayl içidagi şrift, rang, jadval va kataklar özgartirilmaydi — faqat harflar almaştiriladi. Har bir fayl yonidagi <b>▾</b> tugmasi bilan, şuningdek ZIP yuklab oliş tugmasi yonidagi <b>▾</b> bilan natija alifbosini tanlaşingiz mumkin. Eski <b>.doc</b> va <b>.xls</b> formatlari qo'llab-quvvatlanmaydi; ularni avval Word yoki Excel'da <b>.docx</b> / <b>.xlsx</b> qilib saqlang.",
            "Файл ичидаги шрифт, ранг, жадвал ва катаклар ўзгартирилмайди — фақат ҳарфлар алмаштирилади. Ҳар бир файл ёнидаги <b>▾</b> тугмаси билан, шунингдек ZIP юклаб олиш тугмаси ёнидаги <b>▾</b> билан натижа алифбосини танлашингиз мумкин. Эски <b>.doc</b> ва <b>.xls</b> форматлари қўллаб-қувватланмайди; уларни аввал Word ёки Excel'да <b>.docx</b> / <b>.xlsx</b> қилиб сақланг.",
            "Шрифт, цвет, таблицы и ячейки внутри файла не меняются — заменяются только буквы. Выбрать алфавит результата можно кнопкой <b>▾</b> рядом с каждым файлом, а также кнопкой <b>▾</b> рядом с ZIP. Старые форматы <b>.doc</b> и <b>.xls</b> не поддерживаются — сначала сохраните их как <b>.docx</b> / <b>.xlsx</b> в Word или Excel.",
            "Fonts, colours, tables and cells inside the file stay untouched — only letters are replaced. Choose the output alphabet with the <b>▾</b> button next to each file, or the <b>▾</b> next to the ZIP button. Old <b>.doc</b> and <b>.xls</b> formats are not supported — save them as <b>.docx</b> / <b>.xlsx</b> in Word or Excel first."
        ],

        /* --- rules view --------------------------------------------------- */
        'rules.h1': [
            "Eski yozuv", "Eski yozuv", "Эски ёзув", "Старый алфавит", "Old script"
        ],
        'rules.h2': [
            "Yangi alifbo", "Yangi alifbo", "Янги алифбо", "Новый алфавит", "New alphabet"
        ],
        'rules.h3': ["Misol", "Misol", "Мисол", "Пример", "Example"],
        'rules.note': [
            "Tutuq belgisi (ʼ) va boshqa tinish belgilari o'zgartirilmaydi. <b>ng</b> harf birikmasi ham o'zgartirilmaydi: <i>tong → tong</i>.",
            "Tutuq belgisi (ʼ) va başqa tinış belgilari özgartirilmaydi. <b>ng</b> harf birikmasi ham özgartirilmaydi: <i>tong → tong</i>.",
            "Тутуқ белгиси (ʼ) ва бошқа тиниш белгилари ўзгартирилмайди. <b>ng</b> ҳарф бирикмаси ҳам ўзгартирилмайди: <i>tong → tong</i>.",
            "Апостроф (ʼ) и другие знаки препинания не меняются. Сочетание <b>ng</b> тоже не меняется: <i>tong → tong</i>.",
            "The apostrophe (ʼ) and other punctuation are unchanged. The <b>ng</b> letter pair is also unchanged: <i>tong → tong</i>."
        ],
        'rules.d1': [
            "Kirill alifbosidan o'girish jadvali",
            "Kirill alifbosidan ögiriş jadvali",
            "Кирилл алифбосидан ўгириш жадвали",
            "Таблица перевода с кириллицы",
            "Cyrillic conversion table"
        ],
        'rules.d1note': [
            "«е, ё, ю, я» harflari soʻz boshida yoki unlidan keyin <b>ye, yo, yu, ya</b> shaklida, undoshdan keyin esa <b>e, o, u, a</b> shaklida yoziladi: <i>елка → yelka</i>, <i>келди → keldi</i>. Keyin natijaga yuqoridagi yangi alifbo qoidalari qoʻllanadi.",
            "«е, ё, ю, я» harflari söź başida yoki unlidan keyin <b>ye, yo, yu, ya</b> şaklida, undoşdan keyin esa <b>e, o, u, a</b> şaklida yoziladi: <i>елка → yelka</i>, <i>келди → keldi</i>. Keyin natijaga yuqoridagi yangi alifbo qoidalari qo'llanadi.",
            "«е, ё, ю, я» ҳарфлари сўз бошида ёки унлидан кейин <b>ye, yo, yu, ya</b> шаклида, ундошдан кейин эса <b>e, o, u, a</b> шаклида ёзилади: <i>елка → yelka</i>, <i>келди → keldi</i>. Кейин натижага юқоридаги янги алифбо қоидалари қўлланади.",
            "Буквы «е, ё, ю, я» в начале слова или после гласной пишутся как <b>ye, yo, yu, ya</b>, а после согласной — как <b>e, o, u, a</b>: <i>елка → yelka</i>, <i>келди → keldi</i>. Затем к результату применяются правила нового алфавита выше.",
            "The letters «е, ё, ю, я» are written as <b>ye, yo, yu, ya</b> at the start of a word or after a vowel, and as <b>e, o, u, a</b> after a consonant: <i>елка → yelka</i>, <i>келди → keldi</i>. The new alphabet rules above are then applied to the result."
        ],
        'rules.d2': [
            "Nima uchun ba'zi so'zlar noto'g'ri chiqishi mumkin",
            "Nima üçün ba'zi sözlar noto'g'ri çiqışi mumkin",
            "Нима учун баъзи сўзлар нотўғри чиқиши мумкин",
            "Почему некоторые слова могут переводиться неточно",
            "Why some words may come out wrong"
        ],
        'rules.d2note': [
            "O'girish qoidalar asosida ishlaydi, lug'at asosida emas. Inglizcha yoki boshqa tildagi so'zlarda ham <b>sh</b>, <b>ch</b> uchrab qolsa, ular ham almashtiriladi (masalan <i>ship → şip</i>). Shuning uchun aralash tilli hujjatlar bilan natijani ko'zdan kechirib chiqish tavsiya etiladi.",
            "Ögiriş qoidalar asosida işlaydi, lug'at asosida emas. Inglizça yoki başqa tildagi sözlar ham <b>sh</b>, <b>ch</b> bilan kelsa, ular ham almaştiriladi (masalan <i>ship → şip</i>). Şuning üçün aralaş tilli hujjatlar bilan natijani közdan keçirib çiqış tavsiya etiladi.",
            "Ўгириш қоидалар асосида ишлайди, луғат асосида эмас. Инглизча ёки бошқа тилдаги сўзларда ҳам <b>sh</b>, <b>ch</b> учраб қолса, улар ҳам алмаштирилади (масалан <i>ship → şip</i>). Шунинг учун аралаш тилли ҳужжатлар билан натижани кўздан кечириб чиқиш тавсия этилади.",
            "Преобразование работает по правилам, а не по словарю. Если в английских или других словах встречаются <b>sh</b> и <b>ch</b>, они тоже заменяются (например <i>ship → şip</i>). Поэтому результат для смешанных документов стоит проверять вручную.",
            "Conversion follows rules, not a dictionary. If <b>sh</b> or <b>ch</b> appear in English or other words, they are replaced too (for example <i>ship → şip</i>). That's why it's a good idea to review the result for mixed-language documents."
        ],

        /* --- footer / lang ----------------------------------------------- */
        'footer.line': [
            "<b>Yangi o'zbek alifbosi</b> · hammasi brauzerda ishlaydi · fayllar hech qayerga yuborilmaydi",
            "<b>Yangi özbek alifbosi</b> · hammasi brauzerda işlaydi · fayllar heç qayerga yuborilmaydi",
            "<b>Янги ўзбек алифбоси</b> · ҳаммаси браузерда ишлайди · файллар ҳеч қаерга юборилмайди",
            "<b>Новый узбекский алфавит</b> · всё работает в браузере · файлы никуда не отправляются",
            "<b>New Uzbek alphabet</b> · runs entirely in your browser · files are never uploaded"
        ],
        'visits.title': [
            "Har bir tashrifchi 24 soatda bir marta hisoblanadi",
            "Har bir taşrifçi 24 soatda bir marta hisoblanadi",
            "Ҳар бир ташрифчи 24 соатда бир марта ҳисобланади",
            "Каждый посетитель учитывается один раз в 24 часа",
            "Each visitor is counted once every 24 hours"
        ],
        'visits.label': [
            "Tashriflar soni:", "Taşriflar soni:", "Ташрифлар сони:",
            "Посещений:", "Visits:"
        ],
        'lang.aria': [
            "Tilni tanlash", "Tilni tanlaş", "Тилни танлаш",
            "Выбрать язык", "Choose language"
        ],
        'lang.menuAria': [
            "Interfeys tili", "Interfeys tili", "Интерфейс тили",
            "Язык интерфейса", "Interface language"
        ],
        'lang.current': [
            "{code} — Til: {name}", "{code} — Til: {name}", "{code} — Тил: {name}",
            "{code} — Язык: {name}", "{code} — Language: {name}"
        ],
        'lang.name.uz': [
            "O'zbekcha (Lotin)", "O'zbekcha (Lotin)", "O'zbekcha (Lotin)",
            "O'zbekcha (Lotin)", "O'zbekcha (Lotin)"
        ],
        'lang.name.uz-yangi': [
            "O'zbekcha (Yangi lotin)", "O'zbekcha (Yangi lotin)", "O'zbekcha (Yangi lotin)",
            "O'zbekcha (Yangi lotin)", "O'zbekcha (Yangi lotin)"
        ],
        'lang.name.uz-kirill': [
            "O'zbekcha (Kiril)", "O'zbekcha (Kiril)", "O'zbekcha (Kiril)",
            "O'zbekcha (Kiril)", "O'zbekcha (Kiril)"
        ],
        'lang.name.ru': ["Русский", "Русский", "Русский", "Русский", "Русский"],
        'lang.name.en': ["English", "English", "English", "English", "English"],
        'lang.note.uz': ["", "", "", "", ""],
        'lang.note.uz-yangi': [
            "Ö, Ş, Ç, Ğ", "Ö, Ş, Ç, Ğ", "Ö, Ş, Ç, Ğ", "Ö, Ş, Ç, Ğ", "Ö, Ş, Ç, Ğ"
        ],
        'lang.note.uz-kirill': [
            "Ўзбекча", "Ўзбекча", "Ўзбекча", "Ўзбекча", "Ўзбекча"
        ],
        'lang.note.ru': ["", "", "", "", ""],
        'lang.note.en': ["", "", "", "", ""],
        'lang.code.uz': ["UZ", "UZ", "UZ", "UZ", "UZ"],
        'lang.code.uz-yangi': ["YÖ", "YÖ", "YÖ", "YÖ", "YÖ"],
        'lang.code.uz-kirill': ["ЎЗ", "ЎЗ", "ЎЗ", "ЎЗ", "ЎЗ"],
        'lang.code.ru': ["RU", "RU", "RU", "RU", "RU"],
        'lang.code.en': ["EN", "EN", "EN", "EN", "EN"],

        /* --- dynamic (app.js) -------------------------------------------- */
        'alpha.kirill': [
            "Kiril alifbosi", "Kiril alifbosi", "Кирилл алифбоси", "Кириллица", "Cyrillic"
        ],
        'alpha.eski': [
            "Eski lotin alifbosi", "Eski lotin alifbosi", "Эски лотин алифбоси",
            "Старая латиница", "Old Latin alphabet"
        ],
        'alpha.yangi': [
            "Yangi o'zbek alifbosi", "Yangi özbek alifbosi", "Янги ўзбек алифбоси",
            "Новый узбекский алфавит", "New Uzbek alphabet"
        ],
        'alphaOption.kirill': [
            "Kiril alifbosiga", "Kiril alifbosiga", "Кирилл алифбосига",
            "В кириллицу", "To Cyrillic"
        ],
        'alphaOption.eski': [
            "Eski lotin alifbosiga", "Eski lotin alifbosiga", "Эски лотин алифбосига",
            "В старую латиницу", "To old Latin"
        ],
        'alphaOption.yangi': [
            "Yangi o'zbek alifbosiga", "Yangi özbek alifbosiga", "Янги ўзбек алифбосига",
            "В новую латиницу", "To new Uzbek Latin"
        ],
        'unit.char': ["belgi", "belgi", "белги", "символов", "characters"],
        'unit.word': ["so'z", "söz", "сўз", "слов", "words"],
        'status.changed': [
            "o'girildi", "ögirildi", "ўгирилди", "преобразовано", "converted"
        ],
        'status.same': [
            "o'zgarish yo'q", "özgariş yo'q", "ўзгариш йўқ",
            "изменений нет", "no changes"
        ],
        'out.yangi': [
            "yangi alifbo", "yangi alifbo", "янги алифбо", "новый алфавит", "new alphabet"
        ],
        'out.eski': [
            "eski lotin", "eski lotin", "эски лотин", "старая латиница", "old Latin"
        ],
        'out.kirill': [
            "kirill", "kirill", "кирилл", "кириллица", "Cyrillic"
        ],
        'file.converting': [
            "o'girilmoqda…", "ögirilmoqda…", "ўгирилмоқда…", "преобразование…", "converting…"
        ],
        'file.detecting': [
            "Alifbo aniqlanmoqda…", "Alifbo aniqlanmoqda…", "Алифбо аниқланмоқда…",
            "Определение алфавита…", "Detecting alphabet…"
        ],
        'file.detected': [
            "Fayl {alpha}da aniqlandi", "Fayl {alpha}da aniqlandi", "Файл {alpha}да аниқланди",
            "Файл определён как {alpha}", "Detected as {alpha}"
        ],
        'file.guess': [
            " (taxmin)", " (taxmin)", " (тахмин)", " (предположительно)", " (best guess)"
        ],
        'file.notDetected': [
            "Alifbo aniqlanmadi", "Alifbo aniqlanmadi", "Алифбо аниқланмади",
            "Алфавит не определён", "Alphabet not detected"
        ],
        'file.parts': [
            "{n} qism o'zgartirildi", "{n} qism özgartirildi", "{n} қисм ўзгартирилди",
            "Изменено частей: {n}", "Parts changed: {n}"
        ],
        'file.noChange': [
            "o'zgarish topilmadi", "özgariş topilmadi", "ўзгариш топилмади",
            "изменений не найдено", "no changes found"
        ],
        'dl.group': [
            "Faylni yuklab olish", "Faylni yuklab oliş", "Файлни юклаб олиш",
            "Скачать файл", "Download file"
        ],
        'dl.btn': ["Yuklab olish", "Yuklab oliş", "Юклаб олиш", "Скачать", "Download"],
        'dl.caret': [
            "Yuklab olish alifbosini tanlash", "Yuklab oliş alifbosini tanlaş",
            "Юклаб олиш алифбосини танлаш", "Выбрать алфавит для скачивания",
            "Choose download alphabet"
        ],
        'dl.menu': [
            "Yuklab olish alifbosi", "Yuklab oliş alifbosi", "Юклаб олиш алифбоси",
            "Алфавит для скачивания", "Download alphabet"
        ],
        'toast.download': [
            "Yuklab olinmoqda: {name}", "Yuklab olinmoqda: {name}", "Юклаб олинмоқда: {name}",
            "Скачивание: {name}", "Downloading: {name}"
        ],
        'toast.fail': [
            "O'girib bo'lmadi: {msg}", "Ögirib bo'lmadi: {msg}", "Ўгириб бўлмади: {msg}",
            "Не удалось преобразовать: {msg}", "Could not convert: {msg}"
        ],
        'toast.zipReady': [
            "Arxiv tayyor: {name}", "Arxiv tayyor: {name}", "Архив тайёр: {name}",
            "Архив готов: {name}", "Archive ready: {name}"
        ],
        'toast.zipFail': [
            "Arxivlab bo'lmadi: {msg}", "Arxivlab bo'lmadi: {msg}", "Архивлаб бўлмади: {msg}",
            "Не удалось создать архив: {msg}", "Could not create archive: {msg}"
        ],
        'toast.copyEmpty': [
            "Nusxa olish uchun matn yo'q", "Nusxa oliş üçün matn yo'q",
            "Нусха олиш учун матн йўқ", "Нет текста для копирования", "No text to copy"
        ],
        'toast.copied': ["Nusxa olindi", "Nusxa olindi", "Нусха олинди", "Скопировано", "Copied"],
        'toast.copyFail': [
            "Nusxa olib bo'lmadi", "Nusxa olib bo'lmadi", "Нусха олиб бўлмади",
            "Не удалось скопировать", "Could not copy"
        ],
        'toast.swapped': [
            "Natija manbaga ko'chirildi", "Natija manbaga köçirildi",
            "Натижа манбага кўчирилди", "Результат перенесён в источник",
            "Result moved to source"
        ],
        'zip.packing': [
            "Paketlanmoqda…", "Paketlanmoqda…", "Пакетланмоқда…", "Упаковка…", "Packaging…"
        ],
        'file.unknown': [
            "Noma'lum xatolik", "Noma'lum xatolik", "Номаълум хатолик",
            "Неизвестная ошибка", "Unknown error"
        ],
        'file.skipped': [
            "{n} ta fayl .docx/.xlsx emas", "{n} ta fayl .docx/.xlsx emas",
            "{n} та файл .docx/.xlsx эмас", "Файлов не в формате .docx/.xlsx: {n}",
            "{n} file(s) are not .docx/.xlsx"
        ],
        'file.ready': [
            "Tayyor: {n} ta fayl", "Tayyor: {n} ta fayl", "Тайёр: {n} та файл",
            "Готово файлов: {n}", "Ready: {n} file(s)"
        ],

        /* --- yangi imkoniyatlar (matn asboblari / tema / tarix) ------------ */
        'btn.themeDark': [
            "Tungi rejim", "Tungi rejim", "Тунги режим", "Тёмная тема", "Dark mode"
        ],
        'btn.themeLight': [
            "Kunduzgi rejim", "Kunduzgi rejim", "Кундузги режим",
            "Светлая тема", "Light mode"
        ],
        'btn.history': [
            "Tarix", "Tarih", "Тарих", "История", "History"
        ],
        'tools.aria': [
            "Matnni tozalash", "Matnni tozalaş", "Матнни тозалаш",
            "Очистка текста", "Text cleanup"
        ],
        'opt.apos': [
            "Apostroflarni to'g'rilash", "Apostroflarni töğrilaş",
            "Апострофларни тўғрилаш", "Исправить апострофы", "Normalise apostrophes"
        ],
        'opt.spaces': [
            "Bo'shliqlarni tozalash", "Boşliqlarni tozalaş",
            "Бўшлиқларни тозалаш", "Убрать лишние пробелы", "Clean up whitespace"
        ],
        'btn.paste': [
            "Joylashtirish", "Joylaştirish", "Жойлаштириш", "Вставить", "Paste"
        ],
        'btn.diff': [
            "Farq", "Farq", "Фарқ", "Различия", "Diff"
        ],
        'btn.txt': [
            ".txt yuklab olish", ".txt yuklab oliş", ".txt юклаб олиш",
            "Скачать .txt", "Download .txt"
        ],
        'font.aria': [
            "Shrift o'lchami", "Şrift ölçemi", "Шрифт ўлчами",
            "Размер шрифта", "Font size"
        ],
        'font.down': [
            "Shriftni kichraytirish (A−)", "Şriftni kiçraytiriş (A−)",
            "Шрифтни кичирайтриш (A−)", "Уменьшить шрифт (A−)", "Decrease font size (A−)"
        ],
        'font.up': [
            "Shriftni kattalashtirish (A+)", "Şriftni kattalaştiriş (A+)",
            "Шрифтни катталаштириш (A+)", "Увеличить шрифт (A+)", "Increase font size (A+)"
        ],
        'diff.aria': [
            "O'zgargan joylar", "Özgargan joylar", "Ўзгарган жойлар",
            "Изменения", "Changed parts"
        ],
        'tip.paste': [
            "Joylashtirish (Ctrl+Shift+V)", "Joylaştirish (Ctrl+Shift+V)",
            "Жойлаштириш (Ctrl+Shift+V)", "Вставить (Ctrl+Shift+V)", "Paste (Ctrl+Shift+V)"
        ],
        'tip.copy': [
            "Nusxa olish (Ctrl+Shift+C)", "Nusxa oliş (Ctrl+Shift+C)",
            "Нусха олиш (Ctrl+Shift+C)", "Копировать (Ctrl+Shift+C)", "Copy (Ctrl+Shift+C)"
        ],
        'tip.txt': [
            "Natijani .txt fayl sifatida yuklab olish",
            "Natijani .txt fayl sifatida yuklab oliş",
            "Натижани .txt файл сифатида юклаб олиш",
            "Скачать результат как .txt",
            "Download the result as a .txt file"
        ],
        'tip.swap': [
            "Natijani manba maydoniga ko'chirish",
            "Natijani manba maydoniga köçirish",
            "Натижани манба майдонига кўчириш",
            "Перенести результат в поле источника",
            "Move the result into the source field"
        ],
        'tip.clear': [
            "Matnni tozalash (Esc)", "Matnni tozalaş (Esc)",
            "Матнни тозалаш (Esc)", "Очистить текст (Esc)", "Clear text (Esc)"
        ],
        'tip.diff': [
            "O'zgargan harflarni ajratib ko'rsatish",
            "Özgargan harflarni ayırıp körsatiş",
            "Ўзгарган ҳарфларни ажратиб кўрсатиш",
            "Подсветить изменённые буквы",
            "Highlight changed letters"
        ],
        'tip.download': [
            "Alifboni tanlab yuklab olish", "Alifboni tanlap yuklab oliş",
            "Алифбони танлаб юклаб олиш", "Выбрать алфавит и скачать",
            "Choose alphabet and download"
        ],
        'tip.zip': [
            "ZIP uchun alifboni tanlash", "ZIP üçün alifboni tanlaş",
            "ZIP учун алифбони танлаш", "Выбрать алфавит для ZIP",
            "Choose alphabet for ZIP"
        ],
        'hist.title': [
            "Konvertatsiya tarixi", "Konvertatsiya tarihi",
            "Конвертация тарихи", "История конвертаций", "Conversion history"
        ],
        'hist.close': [
            "Yopish", "Yopiş", "Ёпиш", "Закрыть", "Close"
        ],
        'hist.clear': [
            "Tarixni tozalash", "Tarihni tozalaş", "Тарихни тозалаш",
            "Очистить историю", "Clear history"
        ],
        'hist.empty': [
            "Hali konvertatsiya yo'q", "Hali konvertatsiya yo'q",
            "Ҳали конвертация йўқ", "Пока нет конвертаций", "No conversions yet"
        ],
        'hist.restore': [
            "Manbaga", "Manbaga", "Манбага", "В источник", "Restore"
        ],
        'hist.kind.copy': [
            "Matn", "Matn", "Матн", "Текст", "Text"
        ],
        'hist.kind.txt': [
            ".txt fayl", ".txt fayl", ".txt файл", ".txt файл", ".txt file"
        ],
        'hist.kind.file': [
            "Fayl", "Fayl", "Файл", "Файл", "File"
        ],
        'hist.kind.zip': [
            "ZIP arxiv", "ZIP arhiv", "ZIP архив", "ZIP-архив", "ZIP archive"
        ],
        'toast.pasted': [
            "Matn joylashtirildi", "Matn joylaştirildi", "Матн жойлаштирилди",
            "Текст вставлен", "Text pasted"
        ],
        'toast.pasteHint': [
            "Ctrl+V bilan joylashtiring", "Ctrl+V bilan joylaştiring",
            "Ctrl+V билан жойлаштиринг", "Вставьте через Ctrl+V", "Paste with Ctrl+V"
        ],
        'toast.histCleared': [
            "Tarix tozalandi", "Tarih tozalandi", "Тарих тозаланди",
            "История очищена", "History cleared"
        ],
        'toast.restored': [
            "Matn manbaga qaytarildi", "Matn manbaga qaytarildi",
            "Матн манбага қайтарилди", "Текст перенесён в источник",
            "Text restored to source"
        ],

        /* --- PDF vositalari ---------------------------------------------- */
        'meta.pdf.title': [
            "PDF vositalari — hammasi brauzerda",
            "PDF vasitalari — hammasi brauzerda",
            "PDF воситалари — ҳаммаси браузерда",
            "PDF-инструменты — всё в браузере",
            "PDF Tools — All in Your Browser"
        ],
        'meta.pdf.desc': [
            "PDF birlashtirish, bo‘lish, siqish, rasmga va Word’ga o‘girish, sahifa raqami, suv belgisi va tahrirlash — 100% brauzerda, fayllar serverga yuborilmaydi.",
            "PDF birleştirme, böliş, sıkıştırma, rasmga ve Word’ga ögiriş, sahife raqamı, suv belgisi ve tahrir — 100% brauzerda, failliyler serverga yuborilmaydi.",
            "PDF бирлаштириш, бўлиш, сиқиш, расмга ва Word’га ўгириш, саҳифа рақами, сув белгиси ва таҳрирлаш — 100% браузерда, файллар серверга юборилмайди.",
            "Объединение, разделение, сжатие, экспорт в изображения и Word, нумерация, водяной знак и редактирование PDF — 100% в браузере, файлы не загружаются на сервер.",
            "Merge, split, compress, convert to images or Word, add page numbers, watermarks and annotations to PDF — 100% in your browser, files are never uploaded."
        ],
        'nav.pdf': [
            "PDF vositalari", "PDF vasitalari", "PDF воситалари",
            "PDF-инструменты", "PDF tools"
        ],
        'nav.home': [
            "Alifbo o‘girgich", "Alifbo ögirgüç", "Алифбо ўгирувчи",
            "Конвертер алфавита", "Alphabet converter"
        ],
        'pdf.eyebrow': [
            "PDF · Vositalar", "PDF · Vasitalar", "PDF · Воситалари",
            "PDF · Инструменты", "PDF · Tools"
        ],
        'pdf.title': [
            "PDF vositalari", "PDF vasitalari", "PDF воситалари",
            "PDF-инструменты", "PDF tools"
        ],
        'pdf.desc': [
            "Hujjatlaringizni birlashtiring, bo‘ling, siqing, tahrirlang va boshqa formatlarga o‘tkazing — hammasi bitta sahifada.",
            "Hüccätleriňizni birleştirip, bölsip, sıqsıp, tahrirlep, başqa formatlara ötkäzing — hamması bir sahifada.",
            "Ҳужжатларингизни бирлаштиринг, бўлинг, сиқинг, таҳрирланг ва бошқа форматларга ўтказинг — ҳаммаси бир саҳифада.",
            "Объединяйте, разделяйте, сжимайте, редактируйте и конвертируйте документы — всё на одной странице.",
            "Merge, split, compress, annotate and convert your documents — all on one page."
        ],
        'pdf.trust': [
            "Fayllaringiz serverga yuklanmaydi — hammasi brauzeringizda xavfsiz bajariladi",
            "Failliyleriniz serverga yüklenmeydi — hamması brauzeriñizde xavfsiz bajarıladi",
            "Файлларингиз серверга юкланмайди — ҳаммаси браузерингизда хавфсиз бажарилади",
            "Ваши файлы не загружаются на сервер — всё безопасно выполняется в браузере",
            "Your files are never uploaded — everything runs securely in your browser"
        ],
        'tool.merge': ["PDF birlashtirish", "PDF birleştirme", "PDF бирлаштириш", "Объединить PDF", "Merge PDF"],
        'tool.merge.desc': [
            "Bir nechta PDF’ni tartib bilan bitta faylga qo‘shing",
            "Bir neçe PDF’ni tertip bilen bir faylga qoşuñ",
            "Бир неча PDF’ни тартиб билан битта файлга қўшинг",
            "Соедините несколько PDF в один файл в нужном порядке",
            "Combine multiple PDFs into one file in your order"
        ],
        'tool.split': ["Bo‘lish / ajratish", "Böliş / ayırış", "Бўлиш / ажратиш", "Разделить PDF", "Split PDF"],
        'tool.split.desc': [
            "Sahifalarni tanlab bitta PDF yoki alohida PDF’lar (ZIP) oling",
            "Sahifalarnı seçip bir PDF yaki ayrı PDF’ler (ZIP) alıñ",
            "Саҳифаларни танлаб битта PDF ёки алоҳида PDF’лар (ZIP) олинг",
            "Извлеките нужные страницы в один PDF или отдельные файлы (ZIP)",
            "Extract selected pages as one PDF or separate files (ZIP)"
        ],
        'tool.compress': ["PDF siqish", "PDF sıkıştırma", "PDF сиқиш", "Сжать PDF", "Compress PDF"],
        'tool.compress.desc': [
            "Sifatni moslashtirib fayl hajmini kamaytiring",
            "Sıfatnı moslaştırıp fayl hajminı azaltıñ",
            "Сифатни мослаштириб файл ҳажмини камайтиринг",
            "Уменьшите размер файла, выбрав нужное качество",
            "Reduce file size while choosing the quality level"
        ],
        'tool.pdf2img': ["PDF → Rasm", "PDF → Rasm", "PDF → Расм", "PDF → Изображение", "PDF → Image"],
        'tool.pdf2img.desc': [
            "Sahifalarni JPG yoki PNG qilib yuklab oling",
            "Sahifalarnı JPG yaki PNG qılıp yüklenip alıñ",
            "Саҳифаларни JPG ёки PNG қилиб юклаб олинг",
            "Сохраните страницы как JPG или PNG",
            "Export pages as JPG or PNG images"
        ],
        'tool.img2pdf': ["Rasm → PDF", "Rasm → PDF", "Расм → PDF", "Изображение → PDF", "Image → PDF"],
        'tool.img2pdf.desc': [
            "JPG, PNG, WebP rasmlardan PDF yarating",
            "JPG, PNG, WebP rasmalardan PDF yaratıñ",
            "JPG, PNG, WebP расмлардан PDF яратинг",
            "Создайте PDF из JPG, PNG, WebP",
            "Create a PDF from JPG, PNG or WebP images"
        ],
        'tool.rotate': ["Aylantirish / tartib", "Aylandırış / tertip", "Айлантириш / тартиб", "Поворот и порядок", "Rotate & Reorder"],
        'tool.rotate.desc': [
            "Sahifalarni 90° burang, o‘chiring va o‘rnini almashtiring",
            "Sahifalarnı 90° burıp, öçürüp, ornın almastırıñ",
            "Саҳифаларни 90° буринг, ўчиринг ва ўрнини алмаштиринг",
            "Поворачивайте на 90°, удаляйте и меняйте страницы местами",
            "Rotate 90°, remove and reorder pages"
        ],
        'tool.edit': ["Tahrirlash / muhr", "Tahrirleme / möhür", "Таҳрирлаш / муҳр", "Редактировать / печать", "Edit / Annotate"],
        'tool.edit.desc': [
            "Matn, imzo yoki muhr qo‘ying, kerakli joyni yoping",
            "Matn, imza yaki möhür qoyıp, kerekli joynı yapıñ",
            "Матн, имзо ёки муҳр қўйинг, керакли жойни ёпинг",
            "Добавьте текст, подпись или печать, скройте участок",
            "Add text, signature or stamp, cover an area"
        ],
        'tool.number': ["Raqam va Watermark", "Raqam ve Watermark", "Рақам ва Watermark", "Номера и водяной знак", "Numbers & Watermark"],
        'tool.number.desc': [
            "Sahifa raqami va suv belgisini qo‘shing",
            "Sahife raqamı ve suv belgisini qoşuñ",
            "Саҳифа рақами ва сув белгисини қўшинг",
            "Добавьте нумерацию и водяной знак",
            "Add page numbers and a watermark"
        ],
        'tool.docx': ["PDF → Word (Beta)", "PDF → Word (Beta)", "PDF → Word (Beta)", "PDF → Word (Beta)", "PDF → Word (Beta)"],
        'tool.docx.desc': [
            "Matnli PDF’dan .docx hujjati yarating",
            "Matnlı PDF’dan .docx hüccäti yaratıñ",
            "Матнли PDF’дан .docx ҳужжати яратинг",
            "Создайте .docx из PDF с текстом",
            "Create a .docx document from a text-based PDF"
        ],
        'pdf.back': ["Barcha vositalar", "Barça vasitalar", "Барча воситалари", "Все инструменты", "All tools"],
        'pdf.drop.title': ["Faylni tanlang yoki bu yerga tashlang", "Faylnı seçiñ yaki bu yerge taşlañ", "Файлни танланг ёки бу ерга ташланг", "Выберите файл или перетащите сюда", "Choose a file or drop it here"],
        'pdf.drop.desc': ["Bir nechta faylni birga yuklash mumkin", "Bir neçe faylnı birge yüklemek mümkün", "Бир неча файлни бирга юклаш мумкин", "Можно загрузить несколько файлов", "You can upload multiple files"],
        'pdf.files': ["Fayllar", "Faillar", "Файллар", "Файлы", "Files"],
        'pdf.addMore': ["Fayl qo‘shish", "Fayl qoşuş", "Файл қўшиш", "Добавить файлы", "Add files"],
        'pdf.remove': ["O‘chirish", "Öçürüş", "Ўчириш", "Удалить", "Remove"],
        'pdf.up': ["Yuqoriga", "Yukarığa", "Юқорига", "Выше", "Move up"],
        'pdf.down': ["Pastga", "Aşağığa", "Пастга", "Ниже", "Move down"],
        'pdf.process': ["Bajarish", "Bajarış", "Бажариш", "Выполнить", "Process"],
        'pdf.download': ["Yuklab olish", "Yüklenip aliş", "Юклаб олиш", "Скачать", "Download"],
        'pdf.downloadZip': ["ZIP yuklab olish", "ZIP yüklenip aliş", "ZIP юклаб олиш", "Скачать ZIP", "Download ZIP"],
        'pdf.clear': ["Tozalash", "Tozalaş", "Тозалаш", "Очистить", "Clear"],
        'pdf.progress': ["{done} / {total} sahifa qayta ishlanmoqda…", "{done} / {total} sahife qayta işlenmekte…", "{done} / {total} саҳифа қайта ишланмоқда…", "Обработка: {done} / {total} стр.…", "Processing {done} / {total} pages…"],
        'pdf.ready': ["Tayyor", "Tayyar", "Тайёр", "Готово", "Ready"],
        'pdf.empty': ["Avval fayl yuklang", "Avval fayl yükleniñ", "Аввал файл юкланг", "Сначала загрузите файл", "Upload a file first"],
        'pdf.fileInfo': ["{name} · {pages} sahifa · {size}", "{name} · {pages} sahife · {size}", "{name} · {pages} саҳифа · {size}", "{name} · {pages} стр. · {size}", "{name} · {pages} pages · {size}"],
        'pdf.pageCount': ["{n} sahifa", "{n} sahife", "{n} саҳифа", "{n} стр.", "{n} pages"],
        'pdf.err.ext': ["Faqat {ext} formatidagi fayllar qabul qilinadi", "Faqat {ext} formatındakı faillar qabul qılınadı", "Фақат {ext} форматидаги файллар қабул қилинади", "Поддерживаются только файлы {ext}", "Only {ext} files are accepted"],
        'pdf.err.password': ["Bu PDF parol bilan himoyalangan — avval parolini olib tashlang", "Bu PDF parol bilen qorğalğan — avval parolnı alıp taşlañ", "Бу PDF парол билан ҳимояланган — аввал паролни олиб ташланг", "Этот PDF защищён паролем — сначала снимите пароль", "This PDF is password-protected — remove the password first"],
        'pdf.err.empty': ["Fayl bo‘sh yoki o‘qib bo‘lmaydi", "Fayl boş yaki oqılamaydı", "Файл бўш ёки ўқиб бўлмайди", "Файл пуст или не читается", "The file is empty or cannot be read"],
        'pdf.err.lib': ["Kutubxona yuklanmadi — internet aloqasini tekshiring", "Kütüphane yüklenmedi — internet alaqasını tekshiriñ", "Кутубхона юкланмади — интернет алоқасини текширинг", "Не удалось загрузить библиотеку — проверьте интернет", "A library failed to load — check your connection"],
        'pdf.err.pages': ["Kamida {n} ta sahifa kerak", "Kamında {n} sahife kerek", "Камида {n} та саҳифа керак", "Нужно минимум {n} стр.", "At least {n} page(s) required"],
        'pdf.err.noSelection': ["Kamida bitta sahifani tanlang", "Kamında bir sahifenı seçiñ", "Камида битта саҳифани танланг", "Выберите хотя бы одну страницу", "Select at least one page"],
        'merge.hint': ["Fayllarni sudrab tartibini o‘zgartiring", "Faillarnı sürüp tertipinı özgartiriñ", "Файлларни судраб тартибини ўзгайтиринг", "Перетащите файлы, чтобы изменить порядок", "Drag files to change their order"],
        'split.select': ["Sahifalarni bosing yoki diapazon kiriting", "Sahifalarnı basıñ yaki diapazon kiritiñ", "Саҳифаларни босинг ёки диапазон киритинг", "Нажимайте на страницы или введите диапазон", "Click pages or enter a range"],
        'split.range': ["Diapazon (masalan: 1, 3-5, 8)", "Diapazon (meselen: 1, 3-5, 8)", "Диапазон (масалан: 1, 3-5, 8)", "Диапазон (например: 1, 3-5, 8)", "Range (e.g. 1, 3-5, 8)"],
        'split.rangePh': ["1, 3-5, 8", "1, 3-5, 8", "1, 3-5, 8", "1, 3-5, 8", "1, 3-5, 8"],
        'split.all': ["Hammasini tanlash", "Hammasını seçme", "Ҳаммасини танлаш", "Выбрать все", "Select all"],
        'split.none': ["Tanlovni tozalash", "Seçimni tozalaş", "Танловни тозалаш", "Снять выбор", "Clear selection"],
        'split.single': ["Bitta PDF", "Bir PDF", "Битта PDF", "Один PDF", "Single PDF"],
        'split.separate': ["Alohida PDF’lar (ZIP)", "Ayrı PDF’ler (ZIP)", "Алоҳида PDF’лар (ZIP)", "Отдельные PDF (ZIP)", "Separate PDFs (ZIP)"],
        'split.count': ["{n} ta sahifa tanlandi", "{n} sahife seçildi", "{n} та саҳифа танланди", "Выбрано страниц: {n}", "{n} page(s) selected"],
        'comp.level': ["Siqish darajasi", "Sıkıştırma derecesi", "Сиқиш даражаси", "Степень сжатия", "Compression level"],
        'comp.light': ["Yengil (yuqori sifat)", "Yengil (yuqarı sıfat)", "Енгил (юқори сифат)", "Лёгкое (высокое качество)", "Light (high quality)"],
        'comp.medium': ["O‘rtacha (tavsiya etilgan)", "Ortança (tavsiye etilgen)", "Ўртача (тавсия этилган)", "Среднее (рекомендуется)", "Medium (recommended)"],
        'comp.strong': ["Kuchli (minimal hajm)", "Küçli (minimal hajım)", "Кучли (минимал ҳажм)", "Сильное (минимум размера)", "Strong (smallest size)"],
        'comp.size': ["Asl hajm → Yangi hajm", "Asıl hajım → Yaña hajım", "Асл ҳажм → Янги ҳажм", "Исходный размер → Новый размер", "Original → Compressed"],
        'comp.saved': ["{p}% kamaydi", "{p}% azaldı", "{p}% камайди", "−{p}%", "{p}% smaller"],
        'comp.bigger': ["Siqilgan fayl aslidan kichik emas — asl fayl saqlandi", "Sıkıştırılğan fayl asıldan kiçik emes — asıl fayl saqlandı", "Сиқилган файл аслидан кичик эмас — асл файл сақланди", "Сжатый файл не меньше исходного — сохранён оригинал", "Compressed file is not smaller — keeping the original"],
        'img.format': ["Format", "Format", "Формат", "Формат", "Format"],
        'img.quality': ["Sifat (JPG)", "Sıfat (JPG)", "Сифат (JPG)", "Качество (JPG)", "Quality (JPG)"],
        'img.dpi': ["Aniqlik (DPI)", "Anıqlıq (DPI)", "Аниқлик (DPI)", "Разрешение (DPI)", "Resolution (DPI)"],
        'img.page': ["Sahifa", "Sahife", "Саҳифа", "Страница", "Page"],
        'img.one': ["Bitta sahifani yuklab olish", "Bir sahifeni yüklenip aliş", "Битта саҳифани юклаб олиш", "Скачать одну страницу", "Download one page"],
        'img.all': ["Hammasini ZIP qilib yuklab olish", "Hammasını ZIP qılıp yüklenip aliş", "Ҳаммасини ZIP қилиб юклаб олиш", "Скачать все в ZIP", "Download all as ZIP"],
        'img2pdf.size': ["Sahifa o‘lchami", "Sahife ölçemi", "Саҳифа ўлчами", "Размер страницы", "Page size"],
        'img2pdf.a4': ["A4", "A4", "A4", "A4", "A4"],
        'img2pdf.auto': ["Avto (rasm bo‘yicha)", "Avto (rasm boyınça)", "Авто (расм бўйича)", "Авто (по размеру картинки)", "Auto (image size)"],
        'img2pdf.orient': ["Yo‘nalish", "Yönaliş", "Йўналиш", "Ориентация", "Orientation"],
        'img2pdf.portrait': ["Kitob", "Kitap", "Китоб", "Книжная", "Portrait"],
        'img2pdf.landscape': ["Albom", "Albom", "Альбом", "Альбомная", "Landscape"],
        'img2pdf.margin': ["Chekka bo‘shliq", "Çekke boşluq", "Чекка бўшлиқ", "Поля", "Margin"],
        'img2pdf.m0': ["Yo‘q", "Yoq", "Йўқ", "Нет", "None"],
        'img2pdf.m1': ["Kichik", "Kiçik", "Кичик", "Малые", "Small"],
        'img2pdf.m2': ["Katta", "Katta", "Катта", "Большие", "Large"],
        'rot.left': ["90° chapga", "90° çepke", "90° чапга", "90° влево", "90° left"],
        'rot.right': ["90° o‘ngga", "90° oñğa", "90° ўнгга", "90° вправо", "90° right"],
        'rot.delete': ["O‘chirish", "Öçürüş", "Ўчириш", "Удалить", "Remove"],
        'edit.page': ["Sahifa", "Sahife", "Саҳифа", "Страница", "Page"],
        'edit.addText': ["Matn qo‘shish", "Matn qoşuş", "Матн қўшиш", "Добавить текст", "Add text"],
        'edit.addStamp': ["Muhr / imzo (PNG)", "Möhür / imza (PNG)", "Муҳр / имзо (PNG)", "Печать / подпись (PNG)", "Stamp / signature (PNG)"],
        'edit.whiteout': ["Oq to‘rtburchak", "Aq törtburchaq", "Оқ тўртбурчак", "Белый прямоугольник", "Whiteout box"],
        'edit.textVal': ["Matn", "Matn", "Матн", "Текст", "Text"],
        'edit.textSize': ["O‘lcham", "Ölçem", "Ўлчам", "Размер", "Size"],
        'edit.color': ["Rang", "Reñ", "Ранг", "Цвет", "Color"],
        'edit.hint': ["Elementni bosing va sudrab joylashtiring; burchakdan o‘lchamini o‘zgartiring", "Elementnı basıp sürüp joyalaştırıñ; burçaqdan ölçemin özgartiriñ", "Элементни босинг ва судраб жойлаштиринг; бурчакдан ўлчамини ўзгайтиринг", "Нажмите и перетащите элемент; измените размер за угол", "Click and drag an element; resize from its corner"],
        'edit.deleteSel': ["Tanlanganini o‘chirish", "Seçilgenini öçürüş", "Танланганини ўчириш", "Удалить выбранное", "Delete selected"],
        'edit.reset': ["O‘zgarishlarni bekor qilish", "Özgerişlerni biqar qılış", "Ўзгаришларни бекор қилиш", "Отменить изменения", "Reset changes"],
        'edit.mode.edit': ["Matnni tahrirlash", "Matnı tahrirleme", "Матнни таҳрирлаш", "Редактировать текст", "Edit text"],
        'edit.mode.add': ["Matn qo‘shish (overlay)", "Matn qoşuş (overlay)", "Матн қўшиш (overlay)", "Добавить текст (оверлей)", "Add text (overlay)"],
        'edit.detecting': ["Matn bloklari aniqlanmoqda…", "Matn blokları anıqlanmaqtа…", "Матн блоклари аниқланмоқда…", "Определение блоков текста…", "Detecting text blocks…"],
        'edit.noText': ["Bu sahifada tahrirlanadigan matn topilmadi", "Bu sahifede tahrirlenedigan matn tapılmadı", "Бу саҳифада таҳрирланадиган матн топилмади", "На этой странице редактируемый текст не найден", "No editable text found on this page"],
        'edit.font': ["Shrift", "Şrift", "Шрифт", "Шрифт", "Font"],
        'edit.bold': ["Qalin", "Qalın", "Қалин", "Жирный", "Bold"],
        'edit.italic': ["Yotiq", "Yatıq", "Ётиқ", "Курсив", "Italic"],
        'edit.alignL': ["Chap", "Çep", "Чап", "Слева", "Left"],
        'edit.alignC': ["O‘rta", "Orta", "Ўрта", "По центру", "Center"],
        'edit.alignR': ["O‘ng", "Oñ", "Ўнг", "Справа", "Right"],
        'edit.apply': ["Qo‘llash", "Qollau", "Қўллаш", "Применить", "Apply"],
        'edit.editHint': ["Mavjud matnni bosib tahrirlang; yangi yozuv/rasm uchun «Matn qo‘shish» rejimini tanlang", "Mavjud matnı basıp tahrirleñ; yaña yazuv/rasm üşün «Matn qoşuş» rejimini tanlañ", "Мавжуд матнни босиб таҳрирланг; янги ёзув/расм учун «Матн қўшиш» режимини танланг", "Нажмите на существующий текст для редактирования; для новой надписи выберите режим «Добавить текст»", "Click existing text to edit it; choose “Add text” mode for new overlays"],
        'num.enable': ["Sahifa raqami qo‘shish", "Sahife raqamı qoşuş", "Саҳифа рақамини қўшиш", "Добавить нумерацию", "Add page numbers"],
        'num.format': ["Ko‘rinish", "Köriniş", "Кўриниш", "Формат", "Format"],
        'num.plain': ["1", "1", "1", "1", "1"],
        'num.total': ["1 / N", "1 / N", "1 / N", "1 / N", "1 / N"],
        'num.pos': ["Joylashuv", "Joylaşuv", "Жойлашув", "Расположение", "Position"],
        'num.bottom': ["Pastki", "Aşağı", "Пастки", "Снизу", "Bottom"],
        'num.top': ["Yuqori", "Yukarı", "Юқори", "Сверху", "Top"],
        'num.left': ["Chap", "Çep", "Чап", "Слева", "Left"],
        'num.center': ["O‘rta", "Orta", "Ўрта", "По центру", "Center"],
        'num.right': ["O‘ng", "Oñ", "Ўнг", "Справа", "Right"],
        'wm.enable': ["Suv belgisi (Watermark)", "Suv belgisi (Watermark)", "Сув белгиси (Watermark)", "Водяной знак", "Watermark"],
        'wm.text': ["Matn", "Matn", "Матн", "Текст", "Text"],
        'wm.opacity': ["Shaffoflik", "Şeffaflıq", "Шаффофлик", "Прозрачность", "Opacity"],
        'wm.angle': ["Burchak", "Burçaq", "Бурчак", "Наклон", "Angle"],
        'wm.diagonal': ["Qiya", "Qıya", "Қия", "Диагональный", "Diagonal"],
        'wm.flat': ["Gorizontal", "Gorizontal", "Горизонтал", "Горизонтальный", "Horizontal"],
        'docx.warn': [
            "Eslatma: skanerlangan yoki murakkab jadvalli PDF’larda matn va formatlash to‘liq saqlanmasligi mumkin (Beta).",
            "Eslatma: skanerlenip yaki muräkkep cavallı PDF’lerde matn ve formatlash tolıq saqlanması mumkin emes (Beta).",
            "Эслатма: сканерланган ёки мураккаб жадвалларли PDF’ларда матн ва форматлаш тўлиқ сақланмаслиги мумкин (Beta).",
            "Примечание: в отсканированных PDF и документах со сложными таблицами текст и форматирование могут сохраниться не полностью (Beta).",
            "Note: scanned PDFs or complex tables may not preserve text and formatting completely (Beta)."
        ],
        'gate.title': [
            "Kodni kiriting",
            "Kodnı kiritiñ",
            "Кодни киритинг",
            "Введите код",
            "Enter code"
        ],
        'gate.desc': [
            "PDF tahrirlash natijasini yuklab olish uchun @yerlikoglon_bot orqali kanalga obuna bo‘ling va 7 kunlik bepul kod oling.",
            "PDF tahrirleme natijasını yüklenip alış üşün @yerlikoglon_bot arqalı kanalğa obuna bolıñ ve 7 künlik bepul kod alıñ.",
            "PDF таҳрирлаш натижасини юклаб олиш учун @yerlikoglon_bot орқали каналга обуна бўлинг ва 7 кунлик бепул код олинг.",
            "Чтобы скачать результат редактирования PDF, подпишитесь на канал через @yerlikoglon_bot и получите бесплатный 7-дневный код.",
            "To download the edited PDF, subscribe to the channel via @yerlikoglon_bot and get a free 7-day code."
        ],
        'gate.openBot': [
            "Botga o‘tish",
            "Botqa ötiş",
            "Ботга ўтиш",
            "Открыть бота",
            "Open bot"
        ],
        'gate.codeLabel': [
            "Kod",
            "Kod",
            "Код",
            "Код",
            "Code"
        ],
        'gate.placeholder': [
            "YERK-XXXX-XXXX",
            "YERK-XXXX-XXXX",
            "YERK-XXXX-XXXX",
            "YERK-XXXX-XXXX",
            "YERK-XXXX-XXXX"
        ],
        'gate.verify': [
            "Tasdiqlash",
            "Tastıqlau",
            "Тасдиқлаш",
            "Подтвердить",
            "Verify"
        ],
        'gate.checking': [
            "Tekshirilmoqda…",
            "Tekşirilmekte…",
            "Текширилмоқда…",
            "Проверка…",
            "Checking…"
        ],
        'gate.invalid': [
            "Kod noto‘g‘ri yoki topilmadi.",
            "Kod noturı yaki tapılmadı.",
            "Код нотўғри ёки топилмади.",
            "Код неверный или не найден.",
            "The code is invalid or was not found."
        ],
        'gate.expired': [
            "Kod muddati tugagan. Bot orqali yangi kod oling.",
            "Kodnıñ müddeti bitken. Bot arqalı yaña kod alıñ.",
            "Код муддати тугаган. Бот орқали янги код олинг.",
            "Срок действия кода истёк. Получите новый код в боте.",
            "This code has expired. Get a new code from the bot."
        ],
        'gate.left': [
            "Siz kanal obunasidan chiqib ketgansiz. Kod bekor qilindi — qayta obuna bo‘lib, yangi kod oling.",
            "Siz kanal obunasınan şıqıp ketkensiiz. Kod biqar qılındı — qayta obuna bolıp, yaña kod alıñ.",
            "Сиз канал обунасидан чиқиб кетгансиз. Код бекор қилинди — қайта обуна бўлиб, янги код олинг.",
            "Вы отписались от канала. Код отменён — подпишитесь снова и получите новый код.",
            "You left the channel. The code was revoked — subscribe again and get a new code."
        ],
        'gate.notMember': [
            "Kanal obunasi tasdiqlanmadi. Avval obuna bo‘ling.",
            "Kanal obunası tastıqlanmadı. Avval obuna bolıñ.",
            "Канал обунаси тасдиқланмади. Аввал обуна бўлинг.",
            "Подписка на канал не подтверждена. Сначала подпишитесь.",
            "Channel subscription is not confirmed. Please subscribe first."
        ],
        'gate.error': [
            "Tekshirishda xatolik. Internetni tekshirib, qayta urinib ko‘ring.",
            "Tekşirişte qatelik. Internetti tekşirip, qayta urınıp köriñ.",
            "Текширишда хатолик. Интернетни текшириб, қайта уриниб кўринг.",
            "Ошибка проверки. Проверьте интернет и попробуйте снова.",
            "Verification failed. Check your connection and try again."
        ],
        'gate.ok': [
            "Kod tasdiqlandi. Yuklab olish boshlandi.",
            "Kod tastıqlandı. Yüklenip alış başlandı.",
            "Код тасдиқланди. Юклаб олиш бошланди.",
            "Код подтверждён. Загрузка началась.",
            "Code verified. Download started."
        ],
        'gate.note': [
            "Kod 7 kun amal qiladi. Faqat PDF tahrirlash yuklab olish uchun talab qilinadi; boshqa vositalar bepul.",
            "Kod 7 kün amal qıladı. Faqat PDF tahrirleme yüklenip alış üşün talap qılınadı; başqa vasitalar bepul.",
            "Код 7 кун амал қилади. Фақат PDF таҳрирлаш юклаб олиш учун талаб қилинади; бошқа воситалар бепул.",
            "Код действует 7 дней. Он нужен только для скачивания отредактированного PDF; остальные инструменты бесплатны.",
            "The code is valid for 7 days. It is required only for downloading edited PDFs; other tools remain free."
        ],
        'pro.badge': [
            "PRO",
            "PRO",
            "PRO",
            "PRO",
            "PRO"
        ],
        'pro.tooltip': [
            "PRO · Obuna kodi bilan ochiladi",
            "PRO · Obuna kodımen açıladı",
            "PRO · Обуна коди билан очилади",
            "PRO · Открывается по коду подписки",
            "PRO · Unlock with a subscription code"
        ],
        'pro.download': [
            "PRO kod bilan yuklab olish",
            "PRO kodımen yüklenip alış",
            "PRO код билан юклаб олиш",
            "Скачать с PRO-кодом",
            "Download with PRO code"
        ]
    };

    /* satrlardan til bo'yicha lug'atlar yasash */
    var DICT = {};
    CODES.forEach(function (code, i) {
        var d = DICT[code] = {};
        Object.keys(ROWS).forEach(function (key) { d[key] = ROWS[key][i]; });
    });

    function read() {
        try { return window.localStorage.getItem(KEY); } catch (e) { return null; }
    }
    function save(code) {
        try { window.localStorage.setItem(KEY, code); } catch (e) { /* private mode */ }
    }

    var current = CODES.indexOf(read()) !== -1 ? read() : 'uz';

    function t(key, vars) {
        var own = DICT[current] && Object.prototype.hasOwnProperty.call(DICT[current], key)
            ? DICT[current][key]
            : (Object.prototype.hasOwnProperty.call(DICT.uz, key) ? DICT.uz[key] : key);
        var s = own;
        if (vars) {
            s = s.replace(/\{(\w+)\}/g, function (m, k) {
                return Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m;
            });
        }
        return s;
    }

    function each(sel, fn) {
        Array.prototype.forEach.call(document.querySelectorAll(sel), fn);
    }

    function apply() {
        var meta = META[current];
        document.documentElement.lang = meta.lang;
        var pg = document.body && document.body.getAttribute('data-page');
        document.title = t(pg === 'pdf' ? 'meta.pdf.title' : 'meta.title');

        each('[data-i18n]', function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
        each('[data-i18n-html]', function (el) { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
        each('[data-i18n-placeholder]', function (el) {
            el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
        });
        each('[data-i18n-aria]', function (el) {
            el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
        });
        each('[data-i18n-title]', function (el) {
            el.setAttribute('title', t(el.getAttribute('data-i18n-title')));
        });
        each('[data-i18n-content]', function (el) {
            el.setAttribute('content', t(el.getAttribute('data-i18n-content')));
        });

        var trigger = document.getElementById('langBtn');
        if (trigger) {
            trigger.setAttribute('aria-label', t('lang.current', {
                code: meta.code,
                name: t('lang.name.' + current)
            }));
            trigger.setAttribute('title', t('lang.name.' + current));
            var code = document.getElementById('langCode');
            if (code) code.textContent = meta.code;
            var use = document.getElementById('langFlagUse');
            if (use) use.setAttribute('href', '#flag-' + meta.flag);
        }

        each('#langMenu button[data-lang]', function (b) {
            var code = b.getAttribute('data-lang');
            var name = b.querySelector('.lang-name');
            if (name) name.textContent = t('lang.name.' + code);
            var note = b.querySelector('.lang-note');
            if (note) {
                note.textContent = t('lang.note.' + code);
                note.hidden = !note.textContent;
            }
            if (code === current) b.setAttribute('aria-current', 'true');
            else b.removeAttribute('aria-current');
        });

        document.dispatchEvent(new CustomEvent('i18n:change', {
            detail: { code: current, lang: meta.lang }
        }));
    }

    function set(code) {
        if (CODES.indexOf(code) === -1 || code === current) return;
        current = code;
        save(code);
        apply();
    }

    window.I18N = {
        codes: CODES,
        get current() { return current; },
        t: t,
        set: set,
        apply: apply,
        meta: META
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', apply);
    } else {
        apply();
    }
})();
