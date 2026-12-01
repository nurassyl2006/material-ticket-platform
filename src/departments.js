/**
 * Core School Operations Departments & Subcategories Specification
 * Synchronized with School Operations Helpdesk Standards.
 * Fully localized across English, Russian, and Kazakh to enable seamless
 * communication between English-speaking teachers and Russian/Kazakh-speaking engineers.
 */

export const DEPARTMENTS = {
  "it_helpdesk": {
    id: "it_helpdesk",
    key: "it_helpdesk",
    name: "IT Helpdesk",
    emoji: "💻",
    color: "#38bdf8",
    translations: {
      en: "IT Helpdesk",
      ru: "IT Helpdesk",
      kk: "IT Helpdesk"
    },
    subcategories: [
      "Сброс пароля",
      "Проблема с ноутбуком",
      "Проблема с принтером",
      "Проблема с интерактивной доской",
      "Не работает интернет/Wi-Fi",
      "Не работает проектор",
      "Проблема с колонками/микрофоном",
      "Не работает школьный сайт/электронный журнал",
      "Создание СКУД карты",
      "Прочее"
    ],
    subcategoriesLocalized: {
      en: [
        "Password reset",
        "Laptop issue",
        "Printer issue",
        "Interactive whiteboard / Smartboard",
        "Internet / Wi-Fi disconnected",
        "Projector not working",
        "Speakers / Microphone issue",
        "School portal / Gradebook not loading",
        "RFID keycard / Access card issue",
        "Other IT issue"
      ],
      ru: [
        "Сброс пароля",
        "Проблема с ноутбуком",
        "Проблема с принтером",
        "Проблема с интерактивной доской",
        "Не работает интернет/Wi-Fi",
        "Не работает проектор",
        "Проблема с колонками/микрофоном",
        "Не работает школьный сайт/электронный журнал",
        "Создание СКУД карты",
        "Прочее"
      ],
      kk: [
        "Құпиясөзді қалпына келтіру",
        "Ноутбук мәселесі",
        "Принтер мәселесі",
        "Интерактивті тақта мәселесі",
        "Интернет/Wi-Fi жұмыс істемейді",
        "Проектор жұмыс істемейді",
        "Динамиктер/микрофон мәселесі",
        "Мектеп сайты/электронды журнал істемейді",
        "СКУД картасын жасау",
        "Басқа IT мәселесі"
      ]
    }
  },
  "plumbing": {
    id: "plumbing",
    key: "plumbing",
    name: "Сантехнические работы",
    emoji: "🔧",
    color: "#06b6d4",
    translations: {
      en: "Plumbing Works",
      ru: "Сантехнические работы",
      kk: "Сантехникалық жұмыстар"
    },
    subcategories: [
      "Засор в унитазе/раковине",
      "Протекает смеситель/труба",
      "Протекает унитаз",
      "Кнопка слива не работает",
      "Нет горячей/холодной воды",
      "Запах из канализации",
      "Не работает полотенцесушитель",
      "Проблемы с системой отопления (холодные батареи)",
      "Проблемы с системой отопления (текут батареи)",
      "Прочее"
    ],
    subcategoriesLocalized: {
      en: [
        "Clogged toilet / sink",
        "Leaking faucet / pipe",
        "Toilet bowl leaking",
        "Flush button broken / not flushing",
        "No hot / cold water",
        "Sewage odor in restroom",
        "Towel warmer not heating",
        "Heating problem (radiators cold)",
        "Heating problem (radiators leaking)",
        "Other plumbing issue"
      ],
      ru: [
        "Засор в унитазе/раковине",
        "Протекает смеситель/труба",
        "Протекает унитаз",
        "Кнопка слива не работает",
        "Нет горячей/холодной воды",
        "Запах из канализации",
        "Не работает полотенцесушитель",
        "Проблемы с системой отопления (холодные батареи)",
        "Проблемы с системой отопления (текут батареи)",
        "Прочее"
      ],
      kk: [
        "Әжетхана/раковина бітелуі",
        "Шүмек/құбыр ағуы",
        "Әжетхананың ағуы",
        "Ағызу түймесі істемейді",
        "Ыстық/суық су жоқ",
        "Кәріз иісі шығады",
        "Сүлгі кептіргіш жұмыс істемейді",
        "Жылыту мәселесі (салқын батареялар)",
        "Жылыту мәселесі (батареядан су ағу)",
        "Басқа сантехникалық жұмыс"
      ]
    }
  },
  "electrical": {
    id: "electrical",
    key: "electrical",
    name: "Электротехнические работы",
    emoji: "💡",
    color: "#fbbf24",
    translations: {
      en: "Electrical Works",
      ru: "Электротехнические работы",
      kk: "Электротехникалық жұмыстар"
    },
    subcategories: [
      "Отсутствует электричество в кабинете",
      "Сгорела/мигает лампа",
      "Не работает розетка/выключатель",
      "Не работает звонок",
      "Проблемы с освещением в коридоре",
      "Не работает электрический чайник/микроволновка",
      "Проблемы с системой пожарной сигнализации",
      "Прочее"
    ],
    subcategoriesLocalized: {
      en: [
        "No electricity in classroom / power outage",
        "Light bulb burned out / flickering",
        "Wall socket / light switch not working",
        "School bell not working",
        "Hallway / corridor lighting issue",
        "Appliance not working (kettle / microwave)",
        "Fire alarm system issue",
        "Other electrical issue"
      ],
      ru: [
        "Отсутствует электричество в кабинете",
        "Сгорела/мигает лампа",
        "Не работает розетка/выключатель",
        "Не работает звонок",
        "Проблемы с освещением в коридоре",
        "Не работает электрический чайник/микроволновка",
        "Проблемы с системой пожарной сигнализации",
        "Прочее"
      ],
      kk: [
        "Кабинетте жарық/электр жоқ",
        "Шам күйіп кетті/жыпылықтайды",
        "Розетка/қосқыш жұмыс істемейді",
        "Мектеп қоңырауы жұмыс істемейді",
        "Дәліздегі жарықтандыру мәселесі",
        "Электр шәйнегі/микротолқынды пеш істемейді",
        "Өрт дабылы жүйесінің мәселесі",
        "Басқа электротехникалық жұмыс"
      ]
    }
  },
  "carpentry": {
    id: "carpentry",
    key: "carpentry",
    name: "Плотницкие работы",
    emoji: "🪚",
    color: "#f97316",
    translations: {
      en: "Carpentry & Furniture",
      ru: "Плотницкие работы",
      kk: "Ағаш ұсталық жұмыстары"
    },
    subcategories: [
      "Ремонт мебели (стул, стол, шкаф)",
      "Регулировка/ремонт двери",
      "Ремонт ручки окна",
      "Расшаталась/сломалась вешалка",
      "Ремонт доски/полки",
      "Крепление карниза/штор",
      "Проблемы с окнами (не закрывается, сквозит)",
      "Прочее"
    ],
    subcategoriesLocalized: {
      en: [
        "Furniture repair (chair, desk, closet)",
        "Door adjustment / repair",
        "Window handle repair",
        "Coat rack / hook loose or broken",
        "Blackboard / shelf repair",
        "Curtain rod / blinds mounting",
        "Window won't close / draft",
        "Other carpentry issue"
      ],
      ru: [
        "Ремонт мебели (стул, стол, шкаф)",
        "Регулировка/ремонт двери",
        "Ремонт ручки окна",
        "Расшаталась/сломалась вешалка",
        "Ремонт доски/полки",
        "Крепление карниза/штор",
        "Проблемы с окнами (не закрывается, сквозит)",
        "Прочее"
      ],
      kk: [
        "Жиһаз жөндеу (орындық, үстел, шкаф)",
        "Есікті реттеу/жөндеу",
        "Терезе тұтқасын жөндеу",
        "Киім ілгіш босаған/сынған",
        "Тақта/сөрені жөндеу",
        "Карниз/пердені бекіту",
        "Терезе жабылмайды/жел соғады",
        "Басқа ұсталық жұмыс"
      ]
    }
  },
  "cleaning": {
    id: "cleaning",
    key: "cleaning",
    name: "Уборка школы",
    emoji: "🧹",
    color: "#34d399",
    translations: {
      en: "School Cleaning",
      ru: "Уборка школы",
      kk: "Мектепті тазалау"
    },
    subcategories: [
      "Уборка кабинета",
      "Уборка санузла",
      "Уборка в холле/коридоре",
      "Вынос мусора",
      "Мойка окон",
      "Чистка ковровых покрытий",
      "Уборка после ремонта/мероприятия",
      "Прочее"
    ],
    subcategoriesLocalized: {
      en: [
        "Classroom cleaning",
        "Restroom sanitization / cleaning",
        "Corridor / hallway cleaning",
        "Trash / waste removal",
        "Window washing",
        "Carpet vacuuming / cleaning",
        "Post-event / post-repair cleanup",
        "Other cleaning request"
      ],
      ru: [
        "Уборка кабинета",
        "Уборка санузла",
        "Уборка в холле/коридоре",
        "Вынос мусора",
        "Мойка окон",
        "Чистка ковровых покрытий",
        "Уборка после ремонта/мероприятия",
        "Прочее"
      ],
      kk: [
        "Кабинетті тазалау",
        "Әжетхананы тазалау",
        "Дәлізді/холлды тазалау",
        "Қоқыс шығару",
        "Терезе жуу",
        "Кілемдерді тазалау",
        "Шарадан/жөндеуден кейінгі тазалық",
        "Басқа тазалық жұмысы"
      ]
    }
  },
  "stationary": {
    id: "stationary",
    key: "stationary",
    name: "Канцелярия (Заказ в кабинет)",
    emoji: "✏️",
    color: "#3b82f6",
    translations: {
      en: "Stationery & Lesson Supplies",
      ru: "Канцелярия (Заказ в кабинет)",
      kk: "Кеңсе тауарлары (Кабинетке)"
    },
    subcategories: [
      // Постоянная выдача (Канцелярия и бумага без возврата)
      "Бумага А4 (пачки)",
      "Маркеры для досок",
      "Губка / спрей для доски",
      "Канцелярский набор (ручки, карандаши, скрепки)",
      "Тетради / блокноты",
      "Файлы и папки",
      "Батарейки (AA, AAA)",
      "Мел / меловые маркеры",
      "Картридж для принтера",
      // Временные материалы на 1-2 урока (С возвратом)
      "Кликер / лазерная указка (на 1-2 урока • с возвратом)",
      "Степлер настольный / дырокол (на 1-2 урока • с возвратом)",
      "Комплект калькуляторов на класс (на 1-2 урока • с возвратом)",
      "Демонстрационный глобус / макет (на 1-2 урока • с возвратом)",
      "Секундомер / таймер урока (на 1-2 урока • с возвратом)",
      "Удлинитель / переходник (на урок • с возвратом)",
      "Прочие канцтовары и учебные принадлежности"
    ],
    subcategoriesLocalized: {
      en: [
        // Consumable (Given to teacher permanently)
        "A4 Paper (packs)",
        "Whiteboard markers",
        "Board eraser / cleaning spray",
        "Stationery kit (pens, pencils, clips)",
        "Notebooks / Notepads",
        "Document folders & sheet protectors",
        "Batteries (AA, AAA)",
        "Chalk / Liquid chalk markers",
        "Printer toner / ink cartridge",
        // Temporary lesson loan (Must be returned)
        "Wireless Clicker / Laser Pointer (1-2 lessons • Returnable)",
        "Desktop Stapler / Hole Puncher (1-2 lessons • Returnable)",
        "Classroom Calculators Set (1-2 lessons • Returnable)",
        "Demonstration Globe / Model (1-2 lessons • Returnable)",
        "Digital Lesson Timer / Stopwatch (1-2 lessons • Returnable)",
        "Extension cord / power strip (for lesson • Returnable)",
        "Other stationery & lesson supplies"
      ],
      ru: [
        // Постоянная выдача (Канцелярия без возврата)
        "Бумага А4 (пачки)",
        "Маркеры для досок",
        "Губка / спрей для доски",
        "Канцелярский набор (ручки, карандаши, скрепки)",
        "Тетради / блокноты",
        "Файлы и папки",
        "Батарейки (AA, AAA)",
        "Мел / меловые маркеры",
        "Картридж для принтера",
        // Временные материалы на 1-2 урока (С возвратом)
        "Кликер / лазерная указка (на 1-2 урока • с возвратом)",
        "Степлер настольный / дырокол (на 1-2 урока • с возвратом)",
        "Комплект калькуляторов на класс (на 1-2 урока • с возвратом)",
        "Демонстрационный глобус / макет (на 1-2 урока • с возвратом)",
        "Секундомер / таймер урока (на 1-2 урока • с возвратом)",
        "Удлинитель / переходник (на урок • с возвратом)",
        "Прочие канцтовары и учебные принадлежности"
      ],
      kk: [
        // Мұғалімге берілетін (Қайтарылмайтын)
        "А4 қағазы (бума)",
        "Тақтаға арналған маркерлер",
        "Тақта губкасы / тазартқыш спрей",
        "Кеңсе тауарлары жинағы (қаламдар, қарындаштар)",
        "Дәптерлер / блокноттар",
        "Файлдар мен папкалар",
        "Батареялар (AA, AAA)",
        "Бор / бор маркерлері",
        "Принтер картриджі",
        // 1-2 сабаққа уақытша (Қайтарылатын)
        "Лазерлік сілтегіш / кликер (1-2 сабаққа • қайтарумен)",
        "Үстел степлері / тескіш (1-2 сабаққа • қайтарумен)",
        "Сынып калькуляторлар жинағы (1-2 сабаққа • қайтарумен)",
        "Демонстрациялық глобус / макет (1-2 сабаққа • қайтарумен)",
        "Сабақ таймері / секундөлшер (1-2 сабаққа • қайтарумен)",
        "Ұзартқыш / өткізгіш (сабаққа • қайтарумен)",
        "Басқа кеңсе тауарлары мен оқу құралдары"
      ]
    }
  },
  "storage": {
    id: "storage",
    key: "storage",
    name: "Склад (Хозтовары, мебель, прочее)",
    emoji: "📦",
    color: "#f59e0b",
    translations: {
      en: "General Warehouse & Supplies",
      ru: "Склад (Хозтовары, мебель, прочее)",
      kk: "Жалпы қойма (Жиһаз, маркетинг, басқа)"
    },
    subcategories: [
      "Мебель со склада (парты, стулья, тумбы, трибуна)",
      "Маркетинговые и промо-материалы (баннеры, мерч, буклеты)",
      "Салфетки / мыло / антисептик",
      "Доставка воды для кулеров (бутыли 19л)",
      "Хозтовары и расходники для уборки",
      "Лабораторные и STEM материалы",
      "Электроника и запасное оборудование со склада",
      "Прочие складские позиции"
    ],
    subcategoriesLocalized: {
      en: [
        "Furniture & desks from storage (chairs, desks, podiums)",
        "Marketing & promotional materials (banners, swag, brochures)",
        "Wipes / Soap / Hand sanitizer",
        "Water cooler refill bottle (19L)",
        "Cleaning & maintenance warehouse supplies",
        "Science & STEM lab supplies",
        "Electronics & spare equipment from storage",
        "Other general warehouse items"
      ],
      ru: [
        "Мебель со склада (парты, стулья, тумбы, трибуна)",
        "Маркетинговые и промо-материалы (баннеры, мерч, буклеты)",
        "Салфетки / мыло / антисептик",
        "Доставка воды для кулеров (бутыли 19л)",
        "Хозтовары и расходники для уборки",
        "Лабораторные и STEM материалы",
        "Электроника и запасное оборудование со склада",
        "Прочие складские позиции"
      ],
      kk: [
        "Қоймадағы жиһаз (парталар, орындықтар, мінбер)",
        "Маркетингтік және жарнамалық материалдар (баннерлер, кәдесыйлар)",
        "Майлықтар / сабын / антисептик",
        "Куллерге арналған су (19л бөтелке)",
        "Шаруашылық және тазалық тауарлары",
        "Зертханалық және STEM материалдары",
        "Қоймадағы электроника және қосалқы жабдықтар",
        "Басқа жалпы қойма тауарлары"
      ]
    }
  },
  "event_prep": {
    id: "event_prep",
    key: "event_prep",
    name: "Подготовка помещений и оборудования",
    emoji: "🎭",
    color: "#a78bfa",
    translations: {
      en: "Room & Equipment Preparation",
      ru: "Подготовка помещений и оборудования",
      kk: "Бөлмелер мен құралдарды дайындау"
    },
    subcategories: [
      "Подготовка актового зала/помещения",
      "Установка звукового оборудования",
      "Установка проекционного оборудования",
      "Прочее"
    ],
    subcategoriesLocalized: {
      en: [
        "Assembly hall / room preparation",
        "Sound & speaker equipment setup",
        "Projector & screen setup",
        "Other event prep"
      ],
      ru: [
        "Подготовка актового зала/помещения",
        "Установка звукового оборудования",
        "Установка проекционного оборудования",
        "Прочее"
      ],
      kk: [
        "Акт залын/бөлмені дайындау",
        "Дыбыстық құралдарды орнату",
        "Проекциялық құралдарды орнату",
        "Басқа дайындық жұмысы"
      ]
    }
  },
  "grounds": {
    id: "grounds",
    key: "grounds",
    name: "Благоустройство территории",
    emoji: "🌳",
    color: "#10b981",
    translations: {
      en: "Campus & Grounds Maintenance",
      ru: "Благоустройство территории",
      kk: "Аумақты абаттандыру"
    },
    subcategories: [
      "Уборка снега с дорожек",
      "Уборка снега с крыльца/ступеней",
      "Посыпка дорожек песком/солью (гололед)",
      "Уборка льда с тротуаров",
      "Очистка крыши от сосулек/снега",
      "Расчистка подъездных путей",
      "Прочее"
    ],
    subcategoriesLocalized: {
      en: [
        "Snow shoveling on pathways",
        "Porch / stairs snow clearing",
        "De-icing / spreading salt & sand",
        "Ice chipping on sidewalks",
        "Icicle / roof snow clearing",
        "Driveway & parking clearing",
        "Other grounds maintenance"
      ],
      ru: [
        "Уборка снега с дорожек",
        "Уборка снега с крыльца/ступеней",
        "Посыпка дорожек песком/солью (гололед)",
        "Уборка льда с тротуаров",
        "Очистка крыши от сосулек/снега",
        "Расчистка подъездных путей",
        "Прочее"
      ],
      kk: [
        "Жолдардағы қарды тазалау",
        "Баспалдақтан қар тазалау",
        "Мұзға тұз/құм себу (көктайғақ)",
        "Тротуардағы мұзды жою",
        "Шатырдан мұз/қар түсіру",
        "Көлік жолдарын қардан тазарту",
        "Басқа абаттандыру жұмысы"
      ]
    }
  },
  "security": {
    id: "security",
    key: "security",
    name: "Вопросы охраны",
    emoji: "🚨",
    color: "#f87171",
    translations: {
      en: "Campus Security",
      ru: "Вопросы охраны",
      kk: "Күзет мәселелері"
    },
    subcategories: [
      "Вызвать охрану",
      "Проблемы с камерами видеонаблюдения",
      "Доступ в помещение (забыл ключ)",
      "Подозрительные лица на территории",
      "Проблемы с турникетом",
      "Утеря/кража вещей",
      "Неисправность системы контроля доступа",
      "Прочее"
    ],
    subcategoriesLocalized: {
      en: [
        "Call security guard",
        "CCTV security camera issue",
        "Room access / forgot keys",
        "Suspicious individuals on campus",
        "Entrance turnstile barrier issue",
        "Lost and found / missing item",
        "Access control system failure",
        "Other security request"
      ],
      ru: [
        "Вызвать охрану",
        "Проблемы с камерами видеонаблюдения",
        "Доступ в помещение (забыл ключ)",
        "Подозрительные лица на территории",
        "Проблемы с турникетом",
        "Утеря/кража вещей",
        "Неисправность системы контроля доступа",
        "Прочее"
      ],
      kk: [
        "Күзетті шақыру",
        "Бейнебақылау камерасы мәселесі",
        "Бөлмеге кіру (кілтті ұмыттым)",
        "Аумақтағы күдікті адамдар",
        "Турникет мәселесі",
        "Заттың жоғалуы/ұрлануы",
        "Қолжетімділікті бақылау жүйесінің ақауы",
        "Басқа күзет мәселесі"
      ]
    }
  },
  "admin": {
    id: "admin",
    key: "admin",
    name: "Администрация",
    emoji: "🏢",
    color: "#818cf8",
    translations: {
      en: "Administration",
      ru: "Администрация",
      kk: "Әкімшілік"
    },
    subcategories: [
      "Вопросы к директору",
      "Вопросы к завхозу",
      "Запрос документов/справок",
      "Вопросы по аренде помещений",
      "Прочее"
    ],
    subcategoriesLocalized: {
      en: [
        "Inquiry for Principal / Director",
        "Inquiry for Facilities Manager",
        "Document / Certificate request",
        "Room rental inquiry",
        "Other admin inquiry"
      ],
      ru: [
        "Вопросы к директору",
        "Вопросы к завхозу",
        "Запрос документов/справок",
        "Вопросы по аренде помещений",
        "Прочее"
      ],
      kk: [
        "Директорға сұрақ",
        "Шаруашылық меңгерушісіне сұрақ",
        "Құжат/анықтама сұрау",
        "Бөлме жалдау сұрағы",
        "Басқа әкімшілік сұрақ"
      ]
    }
  },
  "other": {
    id: "other",
    key: "other",
    name: "Прочее/Другие работы",
    emoji: "📋",
    color: "#94a3b8",
    translations: {
      en: "Other / General Works",
      ru: "Прочее/Другие работы",
      kk: "Басқа жұмыстар"
    },
    subcategories: [
      "Доставка воды куллерам",
      "Другая проблема",
      "Неопределенная категория"
    ],
    subcategoriesLocalized: {
      en: [
        "Water cooler refill delivery",
        "Other facility issue",
        "Uncategorized request"
      ],
      ru: [
        "Доставка воды куллерам",
        "Другая проблема",
        "Неопределенная категория"
      ],
      kk: [
        "Куллерлерге су жеткізу",
        "Басқа мәселе",
        "Анықталмаған санат"
      ]
    }
  }
};

// Aliases for backward compatibility with legacy tickets
export const DEPARTMENT_ALIASES = {
  "it": "it_helpdesk",
  "engineering": "electrical",
  "facilities": "carpentry",
  "stationary": "stationary",
  "stationery": "stationary",
  "stationary_loan": "stationary",
  "Канцелярия": "stationary",
  "Канцелярия (Заказ в кабинет)": "stationary",
  "Stationery": "stationary",
  "Stationery & Supplies": "stationary",
  "Stationery & Lesson Supplies": "stationary",
  "Кеңсе тауарлары": "stationary",
  "Кеңсе тауарлары (Кабинетке)": "stationary",
  "storage": "storage",
  "IT Helpdesk": "it_helpdesk",
  "Склад": "storage",
  "Склад (Заказ в кабинет)": "storage",
  "Склад (Хозтовары, мебель, прочее)": "storage",
  "Склад материалов": "storage",
  "Warehouse & Supplies": "storage",
  "General Warehouse & Supplies": "storage",
  "Қойма": "storage",
  "Қойма (Кабинетке зат тапсырыс)": "storage",
  "Жалпы қойма (Жиһаз, маркетинг, басқа)": "storage",
  "Материалдар қоймасы": "storage",
  "Сантехнические работы": "plumbing",
  "Электротехнические работы": "electrical",
  "Плотницкие работы": "carpentry",
  "Уборка школы": "cleaning",
  "Подготовка помещений и оборудования": "event_prep",
  "Благоустройство территории": "grounds",
  "Вопросы охраны": "security",
  "Администрация": "admin",
  "Обращение в BI Education": "other",
  "bi_education": "other",
  "Прочее/Другие работы": "other"
};

/**
 * Resolve any department identifier (ID, Russian name, legacy alias)
 */
export function resolveDepartment(rawId) {
  if (!rawId) return DEPARTMENTS.other;
  if (DEPARTMENTS[rawId]) return DEPARTMENTS[rawId];
  const alias = DEPARTMENT_ALIASES[rawId];
  if (alias && DEPARTMENTS[alias]) return DEPARTMENTS[alias];
  return DEPARTMENTS.other;
}

/**
 * Get localized subcategories for a given department
 */
export function getSubcategories(deptIdOrObj, lang = 'ru') {
  const dept = typeof deptIdOrObj === 'string' ? resolveDepartment(deptIdOrObj) : deptIdOrObj;
  if (!dept) return [];
  if (dept.subcategoriesLocalized && dept.subcategoriesLocalized[lang]) {
    return dept.subcategoriesLocalized[lang];
  }
  return dept.subcategories || [];
}

/**
 * Translate any subcategory across languages in 0ms using the cross-index
 */
export function translateSubcategory(subcatText, targetLang = 'ru') {
  if (!subcatText) return '';
  const clean = subcatText.trim().toLowerCase();

  for (const dept of Object.values(DEPARTMENTS)) {
    const loc = dept.subcategoriesLocalized;
    if (!loc) continue;

    for (const [langKey, list] of Object.entries(loc)) {
      const idx = list.findIndex(item => item.toLowerCase() === clean);
      if (idx !== -1) {
        if (loc[targetLang] && loc[targetLang][idx]) {
          return loc[targetLang][idx];
        }
        return list[idx];
      }
    }
  }

  return subcatText;
}

/**
 * Get department list with localized name
 */
export function getDepartmentsList(lang = 'ru') {
  return Object.values(DEPARTMENTS).map(d => ({
    ...d,
    label: d.translations?.[lang] || d.translations?.ru || d.name
  }));
}

/**
 * Check if a subcategory belongs to temporary lesson supplies (requires return to warehouse)
 */
export function isReturnableSubcategory(subcat = '') {
  if (!subcat) return false;
  const s = String(subcat).toLowerCase();
  return s.includes('возврат') || 
         s.includes('return') || 
         s.includes('қайтару') ||
         s.includes('кликер') || 
         s.includes('clicker') || 
         s.includes('указка') || 
         s.includes('pointer') ||
         s.includes('степлер') || 
         s.includes('stapler') || 
         s.includes('дырокол') || 
         s.includes('puncher') ||
         s.includes('калькулятор') || 
         s.includes('calculator') || 
         s.includes('секундомер') || 
         s.includes('таймер') || 
         s.includes('stopwatch') ||
         s.includes('timer') || 
         s.includes('глобус') || 
         s.includes('globe') || 
         s.includes('удлинитель') || 
         s.includes('extension cord');
}
