'use strict';

const T = {
  ru: {
    appTitle: 'Регистрация посетителей',
    appSub: 'Электронный пропуск и ресепшен школы',
    modeGuest: 'Вход для гостей',
    modeStaff: 'Сотрудникам / Ресепшен',
    logout: 'Выйти',
    guestHeading: 'Регистрация посетителя',
    guestSubtitle: 'Заполните форму — ресепшен проверит готовность сотрудника или отдела и выдаст пропуск.',
    clearForm: 'Новый посетитель',
    localAutofill: 'Данные подставлены из вашего прошлого визита. Проверьте и укажите цель сегодняшнего визита.',
    fullName: 'ФИО полностью *',
    phone: 'Номер телефона *',
    autofillPrompt: 'Уже были в школе раньше? Введите ФИО и телефон и нажмите:',
    btnAutofill: 'Заполнить из прошлого визита',
    autofillFound: 'Добро пожаловать снова! Ваши данные заполнены (прошлых визитов: {n}).',
    areYouParent: 'Вы являетесь родителем / опекуном ученика?',
    parentYes: 'Да, я родитель / опекун',
    parentNo: 'Нет, я гость / посетитель',
    childName: 'ФИО ребёнка *',
    childClass: 'Класс (например, 5А) *',
    relationship: 'Кем приходитесь',
    relMother: 'Мама',
    relFather: 'Папа',
    relGuardian: 'Опекун / Представитель',
    visitorType: 'Категория посетителя',
    vtGuest: 'Официальный гость',
    vtProspective: 'Поступающие / Экскурсия',
    vtContractor: 'Подрядчик / Мастер',
    vtDelivery: 'Доставка / Курьер',
    vtAlumni: 'Выпускник',
    vtOther: 'Другое',
    org: 'Организация / Компания (необязательно)',
    department: 'Куда / в какой отдел вы пришли? *',
    hostName: 'К кому конкретно (ФИО сотрудника, если знаете)',
    reason: 'Цель визита *',
    reasons: ['Встреча с учителем', 'Поступление (Admissions)', 'Документы / Бухгалтерия', 'Встреча с директором', 'Доставка / Ремонт', 'Школьное мероприятие'],
    notes: 'Дополнительно (например, номер авто или комментарий)',
    consent: 'Я даю согласие на обработку моих персональных данных для оформления пропуска в соответствии с Законом РК «О персональных данных и их защите».',
    submitCheckin: 'Зарегистрироваться и ждать подтверждения',
    // Pass screen
    st_pending: 'Ожидает проверки ресепшена',
    st_checking: 'Ресепшен уточняет готовность',
    st_dept_ready: 'Отдел готов — подойдите к ресепшену',
    st_approved: 'Готово — можете пройти!',
    st_declined: 'Приём временно невозможен',
    st_checked_out: 'Визит завершён',
    passDesc_pending: 'Ваша заявка отправлена на ресепшен. Пожалуйста, подождите 1–2 минуты.',
    passDesc_checking: 'Сотрудник ресепшена связывается с выбранным отделом или специалистом.',
    passDesc_dept_ready: 'Отдел подтвердил готовность принять вас! Ресепшен оформляет ваш пропуск.',
    passDesc_approved: 'Вас готовы принять! Предъявите этот экран сотруднику охраны или ресепшена.',
    passDesc_declined: 'К сожалению, сотрудник сейчас не может принять. Обратитесь на ресепшен.',
    passDesc_checked_out: 'Спасибо за визит! Вы успешно отмечены на выходе.',
    roomLabel: 'Кабинет / Место встречи',
    badgeLabel: 'Номер пропуска (бейджа)',
    noteLabel: 'Сообщение от школы',
    autoRefresh: 'Статус обновляется автоматически каждые 4 сек.',
    refreshNow: 'Обновить',
    newCheckin: 'Новая регистрация',
    // Staff
    staffLoginHeading: 'Вход для ресепшена и отделов',
    staffLoginSub: 'Войдите под служебным аккаунтом, чтобы принимать гостей и подтверждать готовность.',
    staffEmail: 'Служебный Email',
    staffPwd: 'Пароль',
    loginBtn: 'Войти',
    dashHeading: 'Журнал посетителей и готовность отделов',
    soundOn: '🔔 Звук вкл',
    soundOff: '🔕 Звук выкл',
    exportExcel: 'Скачать журнал в Excel (.csv)',
    statWaiting: 'Ждут проверки',
    statChecking: 'На уточнении / Готов отдел',
    statInside: 'Сейчас в школе',
    statOutToday: 'Вышли сегодня',
    tabQueue: 'Посетители',
    tabStaffAdmin: 'Сотрудники и отделы',
    scopeToday: 'Только сегодня',
    scopeAll: 'Все даты',
    allStatuses: 'Все статусы',
    allDepts: 'Все отделы',
    searchPh: 'Поиск по ФИО, телефону, ребёнку, коду VIS...',
    noVisits: 'Посетителей по выбранному фильтру пока нет.',
    returningBadge: 'Повторный визит ({n} ранее)',
    parentTag: 'Родитель',
    guestTag: 'Гость',
    deptReadyConfirmed: 'Отдел подтвердил готовность',
    btnAskDept: 'Уточнить в отделе',
    btnDeptReady: 'Отдел готов принять',
    btnApprove: 'Готово — выдать пропуск',
    btnDecline: 'Заняты / Отказать',
    btnCheckOut: 'Отметить выход',
    roomPh: 'Кабинет (напр. B-204)',
    badgePh: 'Бейдж №',
    notePh: 'Комментарий гостю / причина',
    addStaffTitle: 'Добавить сотрудника (Ресепшен / Отдел / Админ)',
    nsName: 'Имя / Название отдела',
    nsRole: 'Роль',
    nsDept: 'Отдел',
    nsPass: 'Пароль (мин. 8 символов)',
    createStaffBtn: 'Создать аккаунт',
    staffListTitle: 'Служебные аккаунты',
    deleteBtn: 'Удалить',
    updatedOk: 'Статус обновлён!',
    installApp: '📲 Установить',
    navCheckin: 'Регистрация',
    navPass: 'Мой пропуск',
    navReception: 'Ресепшен',
    navStaff: 'Персонал',
    closeBtn: 'Закрыть',
    iosInstallTitle: 'Установить на iPhone / iPad',
    iosInstallSteps: '1. Нажмите «Поделиться» (⬆️) внизу Safari.\n2. Выберите «На экран „Домой“» (Add to Home Screen).\n3. Нажмите «Добавить» — портал откроется как отдельное приложение!'
  },
  kk: {
    appTitle: 'Келушілерді тіркеу',
    appSub: 'Электрондық рұқсаттама және мектеп ресепшені',
    modeGuest: 'Қонақтарға кіру',
    modeStaff: 'Қызметкерлер / Ресепшен',
    logout: 'Шығу',
    guestHeading: 'Келушіні тіркеу',
    guestSubtitle: 'Нысанды толтырыңыз — тіркеу бөлімі маманның немесе бөлімнің дайындығын тексереді.',
    clearForm: 'Жаңа келуші',
    localAutofill: 'Алдыңғы келуіңізден деректер автоматты толтырылды. Бүгінгі мақсатты көрсетіңіз.',
    fullName: 'Толық аты-жөніңіз *',
    phone: 'Телефон нөмірі *',
    autofillPrompt: 'Мектепте бұрын болдыңыз ба? Аты-жөніңіз бен телефонды жазып басыңыз:',
    btnAutofill: 'Бұрынғы деректерді толтыру',
    autofillFound: 'Қош келдіңіз! Деректеріңіз толтырылды (бұрынғы келулер: {n}).',
    areYouParent: 'Сіз оқушының ата-анасы / қамқоршысысыз ба?',
    parentYes: 'Иә, ата-ана / қамқоршымын',
    parentNo: 'Жоқ, қонақ / келушімін',
    childName: 'Баланың аты-жөні *',
    childClass: 'Сыныбы (мысалы, 5А) *',
    relationship: 'Кімі боласыз',
    relMother: 'Анасы',
    relFather: 'Әкесі',
    relGuardian: 'Қамқоршы / Өкіл',
    visitorType: 'Келуші санаты',
    vtGuest: 'Ресми қонақ',
    vtProspective: 'Оқуға түсуші / Экскурсия',
    vtContractor: 'Мердігер / Шебер',
    vtDelivery: 'Жеткізу / Курьер',
    vtAlumni: 'Түлек',
    vtOther: 'Басқа',
    org: 'Ұйым / Компания (міндетті емес)',
    department: 'Қай бөлімге келдіңіз? *',
    hostName: 'Кімге келдіңіз (қызметкердің аты-жөні)',
    reason: 'Келу мақсаты *',
    reasons: ['Мұғаліммен кездесу', 'Қабылдау комиссиясы', 'Құжаттар / Бухгалтерия', 'Директормен кездесу', 'Жеткізу / Жөндеу', 'Мектеп іс-шарасы'],
    notes: 'Қосымша ақпарат (міндетті емес)',
    consent: 'Мен ҚР «Дербес деректер және оларды қорғау туралы» Заңына сәйкес рұқсаттама рәсімдеу үшін дербес деректерімді өңдеуге келісім беремін.',
    submitCheckin: 'Тіркелу және растауды күту',
    st_pending: 'Ресепшен тексеруін күтуде',
    st_checking: 'Ресепшен бөлімнен нақтылауда',
    st_dept_ready: 'Бөлім дайын — ресепшенге келіңіз',
    st_approved: 'Дайын — өтуге болады!',
    st_declined: 'Қабылдау уақытша мүмкін емес',
    st_checked_out: 'Сапар аяқталды',
    passDesc_pending: 'Өтініміңіз ресепшенге жіберілді. 1–2 минут күте тұрыңыз.',
    passDesc_checking: 'Тіркеу бөлімі тиісті маманмен байланысуда.',
    passDesc_dept_ready: 'Бөлім сізді қабылдауға дайын! Ресепшен рұқсаттама дайындауда.',
    passDesc_approved: 'Сізді қабылдауға дайын! Осы экранды күзетке немесе ресепшенге көрсетіңіз.',
    passDesc_declined: 'Өкінішке орай, маман қазір бос емес. Ресепшенге хабарласыңыз.',
    passDesc_checked_out: 'Келгеніңізге рақмет! Шығу уақыты тіркелді.',
    roomLabel: 'Кабинет / Кездесу орны',
    badgeLabel: 'Бейдж нөмірі',
    noteLabel: 'Мектептен хабарлама',
    autoRefresh: 'Мәртебе әр 4 секунд сайын жаңартылады.',
    refreshNow: 'Жаңарту',
    newCheckin: 'Жаңа тіркелу',
    staffLoginHeading: 'Ресепшен және бөлімдерге кіру',
    staffLoginSub: 'Келушілерді қабылдау және дайындықты растау үшін кіріңіз.',
    staffEmail: 'Қызметтік Email',
    staffPwd: 'Құпия сөз',
    loginBtn: 'Кіру',
    dashHeading: 'Келушілер журналы және дайындық',
    soundOn: '🔔 Дыбыс қосулы',
    soundOff: '🔕 Дыбыс өшірулі',
    exportExcel: 'Excel-ге жүктеу (.csv)',
    statWaiting: 'Күтіп тұр',
    statChecking: 'Нақтылауда / Дайын',
    statInside: 'Қазір мектепте',
    statOutToday: 'Бүгін шықты',
    tabQueue: 'Келушілер',
    tabStaffAdmin: 'Қызметкерлер',
    scopeToday: 'Тек бүгін',
    scopeAll: 'Барлық күндер',
    allStatuses: 'Барлық мәртебелер',
    allDepts: 'Барлық бөлімдер',
    searchPh: 'Аты-жөні, телефон, бала немесе VIS коды бойынша іздеу...',
    noVisits: 'Таңдалған сүзгі бойынша келушілер жоқ.',
    returningBadge: 'Бұрын келген ({n} рет)',
    parentTag: 'Ата-ана',
    guestTag: 'Қонақ',
    deptReadyConfirmed: 'Бөлім дайын екенін растады',
    btnAskDept: 'Бөлімнен сұрау',
    btnDeptReady: 'Бөлім қабылдауға дайын',
    btnApprove: 'Дайын — рұқсат беру',
    btnDecline: 'Бос емес / Бас тарту',
    btnCheckOut: 'Шығуды белгілеу',
    roomPh: 'Кабинет (мыс. B-204)',
    badgePh: 'Бейдж №',
    notePh: 'Қонаққа хабарлама / себеп',
    addStaffTitle: 'Қызметкер қосу (Ресепшен / Бөлім / Әкімші)',
    nsName: 'Аты / Бөлім атауы',
    nsRole: 'Рөлі',
    nsDept: 'Бөлім',
    nsPass: 'Құпия сөз (кемінде 8 таңба)',
    createStaffBtn: 'Аккаунт ашу',
    staffListTitle: 'Қызметтік аккаунттар',
    deleteBtn: 'Жою',
    updatedOk: 'Мәртебе жаңартылды!',
    installApp: '📲 Орнату',
    navCheckin: 'Тіркелу',
    navPass: 'Рұқсаттамам',
    navReception: 'Ресепшен',
    navStaff: 'Қызметкерлер',
    closeBtn: 'Жабу',
    iosInstallTitle: 'iPhone / iPad-қа орнату',
    iosInstallSteps: '1. Safari төменгі жағындағы «Бөлісу» (⬆️) батырмасын басыңыз.\n2. «Басты экранға қосу» (Add to Home Screen) тармағын таңдаңыз.\n3. «Қосу» батырмасын басыңыз — қосымша басты экранда пайда болады!'
  },
  en: {
    appTitle: 'School Visitor Check-In',
    appSub: 'Digital visitor pass & reception desk',
    modeGuest: 'Guest Check-In',
    modeStaff: 'Staff / Reception',
    logout: 'Log Out',
    guestHeading: 'Visitor Registration',
    guestSubtitle: 'Fill in your details — the registration office will check if the person or department is ready for you.',
    clearForm: 'New Visitor',
    localAutofill: 'Autofilled from your previous visit. Please check your details and enter today’s reason.',
    fullName: 'Full Name *',
    phone: 'Phone Number *',
    autofillPrompt: 'Visited our school before? Enter your name & phone, then tap:',
    btnAutofill: 'Autofill from Past Visit',
    autofillFound: 'Welcome back! Your info was autofilled ({n} previous visit(s)).',
    areYouParent: 'Are you a parent / guardian of a student?',
    parentYes: 'Yes, I am a parent / guardian',
    parentNo: 'No, I am a guest / visitor',
    childName: 'Child’s Full Name *',
    childClass: 'Child’s Class (e.g. 5A) *',
    relationship: 'Relationship',
    relMother: 'Mother',
    relFather: 'Father',
    relGuardian: 'Guardian',
    visitorType: 'Visitor Type',
    vtGuest: 'Official Guest',
    vtProspective: 'Prospective Parent / Tour',
    vtContractor: 'Contractor / Maintenance',
    vtDelivery: 'Delivery / Courier',
    vtAlumni: 'Alumni',
    vtOther: 'Other',
    org: 'Organization / Company (optional)',
    department: 'Which department are you visiting? *',
    hostName: 'Person to meet (name, if known)',
    reason: 'Reason for visit *',
    reasons: ['Parent-Teacher Meeting', 'Admissions Inquiry', 'Documents / Finance', 'Meeting with Director', 'Delivery / Maintenance', 'School Event'],
    notes: 'Additional notes (optional)',
    consent: 'I consent to the processing of my personal data for school entry registration under the Law of the Republic of Kazakhstan "On Personal Data and Their Protection".',
    submitCheckin: 'Check In & Wait for Confirmation',
    st_pending: 'Waiting at Registration Office',
    st_checking: 'Checking with Department / Host',
    st_dept_ready: 'Department Ready — Awaiting Pass',
    st_approved: 'Ready — Please Proceed!',
    st_declined: 'Unavailable Right Now',
    st_checked_out: 'Checked Out',
    passDesc_pending: 'Your registration was sent to the reception desk. Please wait 1–2 minutes.',
    passDesc_checking: 'Reception is checking whether the person or department is ready to receive you.',
    passDesc_dept_ready: 'The department confirmed they are ready! Reception is issuing your entry pass.',
    passDesc_approved: 'You are cleared to enter! Please show this screen to Reception / Security.',
    passDesc_declined: 'The person/department cannot receive guests right now. Please check with Reception.',
    passDesc_checked_out: 'Thank you for visiting! Your departure has been recorded.',
    roomLabel: 'Room / Meeting Point',
    badgeLabel: 'Visitor Badge #',
    noteLabel: 'Message from School',
    autoRefresh: 'Status refreshes automatically every 4 seconds.',
    refreshNow: 'Refresh',
    newCheckin: 'New Check-In',
    staffLoginHeading: 'Reception & Department Login',
    staffLoginSub: 'Sign in with your school staff account to check visitors and confirm readiness.',
    staffEmail: 'Staff Email',
    staffPwd: 'Password',
    loginBtn: 'Log In',
    dashHeading: 'Visitor Queue & Department Readiness',
    soundOn: '🔔 Sound On',
    soundOff: '🔕 Sound Off',
    exportExcel: 'Export Log to Excel (.csv)',
    statWaiting: 'Waiting',
    statChecking: 'Checking / Dept Ready',
    statInside: 'Inside School',
    statOutToday: 'Checked Out Today',
    tabQueue: 'Visitors Queue',
    tabStaffAdmin: 'Staff Accounts',
    scopeToday: 'Today Only',
    scopeAll: 'All Dates',
    allStatuses: 'All Statuses',
    allDepts: 'All Departments',
    searchPh: 'Search name, phone, child, VIS code...',
    noVisits: 'No visitors match the current filter.',
    returningBadge: 'Returning ({n} prev. visits)',
    parentTag: 'Parent',
    guestTag: 'Guest',
    deptReadyConfirmed: 'Department confirmed ready',
    btnAskDept: 'Ask Dept / Checking',
    btnDeptReady: 'Department Ready',
    btnApprove: 'Ready — Issue Pass',
    btnDecline: 'Not Ready / Decline',
    btnCheckOut: 'Check Out',
    roomPh: 'Room (e.g. B-204)',
    badgePh: 'Badge #',
    notePh: 'Note for guest / reason',
    addStaffTitle: 'Add Staff Account (Reception / Department / Admin)',
    nsName: 'Name / Office Label',
    nsRole: 'Role',
    nsDept: 'Department',
    nsPass: 'Password (min 8 chars)',
    createStaffBtn: 'Create Account',
    staffListTitle: 'Staff Accounts',
    deleteBtn: 'Remove',
    updatedOk: 'Visit status updated!',
    installApp: '📲 Install',
    navCheckin: 'Check-In',
    navPass: 'My Pass',
    navReception: 'Reception',
    navStaff: 'Staff',
    closeBtn: 'Close',
    iosInstallTitle: 'Install on iPhone / iPad',
    iosInstallSteps: '1. Tap the Share button (⬆️) at the bottom of Safari.\n2. Scroll down and tap "Add to Home Screen".\n3. Tap "Add" — Visitor Pass will launch like a native app!'
  }
};

const state = {
  lang: localStorage.getItem('visitor_lang') || 'ru',
  mode: 'guest', // guest | staff
  schoolName: '',
  departments: [],
  isParent: true,
  activePassToken: localStorage.getItem('visitor_active_pass_token') || '',
  activePass: null,
  staff: null,
  staffTab: 'queue',
  visits: [],
  staffList: [],
  soundEnabled: localStorage.getItem('visitor_sound') !== 'false',
  knownPendingCount: null,
  filters: {
    scope: 'today',
    status: '',
    dept: '',
    search: ''
  },
  draftInputs: {},
  lastVisitsSig: '',
  pendingRenderAfterBlur: false
};

const $ = (id) => document.getElementById(id);
const t = (k) => (T[state.lang] || T.ru)[k] || k;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

function deptName(id) {
  const d = state.departments.find((x) => x.id === id);
  if (!d) return id || '';
  if (state.lang === 'kk') return d.nameKk || d.nameRu;
  if (state.lang === 'en') return d.nameEn || d.nameRu;
  return d.nameRu;
}

let toastTimer = null;
function showToast(msg, isErr = false) {
  const el = $('toast');
  if (!msg) { el.classList.add('hidden'); return; }
  el.textContent = msg;
  el.className = `toast ${isErr ? 'err' : 'ok'}`;
  clearTimeout(toastTimer);
  if (!isErr) toastTimer = setTimeout(() => el.classList.add('hidden'), 3500);
}

function playBeep() {
  if (!state.soundEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {}
}

async function api(url, opts = {}) {
  const relUrl = url.startsWith('/') ? `.${url}` : url;
  const res = await fetch(relUrl, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    ...opts
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
  return data;
}

function setLang(l) {
  state.lang = l;
  localStorage.setItem('visitor_lang', l);
  document.documentElement.lang = l;
  renderTexts();
  renderCurrentView();
}

function setParentMode(isParent) {
  state.isParent = isParent;
  $('btnIsParentYes').classList.toggle('active', isParent);
  $('btnIsParentNo').classList.toggle('active', !isParent);
  $('parentFields').classList.toggle('hidden', !isParent);
  $('externalFields').classList.toggle('hidden', isParent);
  $('vChildName').required = isParent;
  $('vChildClass').required = isParent;
}

function populateSelects() {
  const deptOpts = state.departments
    .map((d) => `<option value="${esc(d.id)}">${esc(deptName(d.id))}</option>`)
    .join('');

  const curVDept = $('vDepartment').value;
  $('vDepartment').innerHTML = deptOpts;
  if (curVDept) $('vDepartment').value = curVDept;

  const curNsDept = $('nsDept').value;
  $('nsDept').innerHTML = deptOpts;
  if (curNsDept) $('nsDept').value = curNsDept;

  const curRel = $('vRelationship').value;
  $('vRelationship').innerHTML = `
    <option value="Mother">${esc(t('relMother'))}</option>
    <option value="Father">${esc(t('relFather'))}</option>
    <option value="Guardian">${esc(t('relGuardian'))}</option>
  `;
  if (curRel) $('vRelationship').value = curRel;

  const curVt = $('vVisitorType').value;
  $('vVisitorType').innerHTML = `
    <option value="Official Guest">${esc(t('vtGuest'))}</option>
    <option value="Prospective Parent">${esc(t('vtProspective'))}</option>
    <option value="Contractor">${esc(t('vtContractor'))}</option>
    <option value="Delivery">${esc(t('vtDelivery'))}</option>
    <option value="Alumni">${esc(t('vtAlumni'))}</option>
    <option value="Other">${esc(t('vtOther'))}</option>
  `;
  if (curVt) $('vVisitorType').value = curVt;

  $('reasonChips').innerHTML = (T[state.lang]?.reasons || T.ru.reasons)
    .map((r) => `<button type="button" class="chip" data-reason="${esc(r)}">${esc(r)}</button>`)
    .join('');
}

function renderTexts() {
  document.querySelectorAll('.lang-switch button').forEach((b) => {
    b.classList.toggle('active', b.dataset.lang === state.lang);
  });

  $('appTitle').textContent = t('appTitle');
  $('appSub').textContent = state.schoolName || t('appSub');
  $('btnModeGuest').textContent = t('modeGuest');
  $('btnModeStaff').textContent = t('modeStaff');
  $('btnStaffLogout').textContent = t('logout');

  $('guestHeading').textContent = t('guestHeading');
  $('guestSubtitle').textContent = t('guestSubtitle');
  $('btnClearGuestForm').textContent = t('clearForm');
  $('lblFullName').textContent = t('fullName');
  $('lblPhone').textContent = t('phone');
  $('autofillPrompt').textContent = t('autofillPrompt');
  $('btnLookupReturning').textContent = t('btnAutofill');
  $('lblAreYouParent').textContent = t('areYouParent');
  $('btnIsParentYes').textContent = t('parentYes');
  $('btnIsParentNo').textContent = t('parentNo');
  $('lblChildName').textContent = t('childName');
  $('lblChildClass').textContent = t('childClass');
  $('lblRelationship').textContent = t('relationship');
  $('lblVisitorType').textContent = t('visitorType');
  $('lblOrg').textContent = t('org');
  $('lblDepartment').textContent = t('department');
  $('lblHostName').textContent = t('hostName');
  $('lblReason').textContent = t('reason');
  $('lblNotes').textContent = t('notes');
  $('lblConsent').textContent = t('consent');
  $('btnSubmitCheckin').textContent = t('submitCheckin');

  $('passAutoRefresh').textContent = t('autoRefresh');
  $('btnRefreshPass').textContent = t('refreshNow');
  $('btnNewCheckin').textContent = t('newCheckin');

  $('staffLoginHeading').textContent = t('staffLoginHeading');
  $('staffLoginSub').textContent = t('staffLoginSub');
  $('lblStaffEmail').textContent = t('staffEmail');
  $('lblStaffPwd').textContent = t('staffPwd');
  $('btnStaffLoginSubmit').textContent = t('loginBtn');

  $('staffDashHeading').textContent = t('dashHeading');
  $('btnToggleSound').textContent = state.soundEnabled ? t('soundOn') : t('soundOff');
  $('btnExportVisitors').textContent = t('exportExcel');
  $('fSearch').placeholder = t('searchPh');
  $('addStaffTitle').textContent = t('addStaffTitle');
  $('lblNsName').textContent = t('nsName');
  $('lblNsRole').textContent = t('nsRole');
  $('lblNsDept').textContent = t('nsDept');
  $('lblNsPass').textContent = t('nsPass');
  $('btnCreateStaff').textContent = t('createStaffBtn');
  $('staffListTitle').textContent = t('staffListTitle');

  $('btnInstallApp').textContent = t('installApp');
  $('iosInstallTitle').textContent = t('iosInstallTitle');
  $('iosInstallSteps').textContent = t('iosInstallSteps');
  $('btnCloseIosInstall').textContent = t('closeBtn');

  populateSelects();
}

function applyProfileToGuestForm(profile, bannerText) {
  if (!profile) return;
  $('vFullName').value = profile.fullName || '';
  $('vPhone').value = profile.phone || '';
  setParentMode(Boolean(profile.isParent));
  if (profile.isParent) {
    $('vChildName').value = profile.childName || '';
    $('vChildClass').value = profile.childClass || '';
    if (profile.relationship) $('vRelationship').value = profile.relationship;
  } else {
    if (profile.visitorType) $('vVisitorType').value = profile.visitorType;
    $('vOrg').value = profile.organization || '';
  }
  if (bannerText) {
    $('localAutofillBanner').textContent = bannerText;
    $('localAutofillBanner').classList.remove('hidden');
  }
  $('btnClearGuestForm').classList.remove('hidden');
}

function loadLocalSavedVisitor() {
  try {
    const raw = localStorage.getItem('visitor_profile_v1');
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved && saved.fullName && saved.phone) {
      applyProfileToGuestForm(saved, t('localAutofill'));
    }
  } catch {}
}

function clearGuestForm() {
  $('checkinForm').reset();
  setParentMode(true);
  $('localAutofillBanner').classList.add('hidden');
  $('btnClearGuestForm').classList.add('hidden');
  $('vFullName').focus();
}

function renderPassView() {
  const v = state.activePass;
  if (!v) return;

  const st = v.status || 'pending';
  $('passCode').textContent = v.visitCode;
  $('passStatusBadge').textContent = t(`st_${st}`);
  $('passStatusBadge').className = `pass-badge st-${st}`;
  $('passStatusTitle').textContent = t(`st_${st}`);
  $('passStatusDesc').textContent = t(`passDesc_${st}`);

  const hl = $('passHighlightBox');
  const noteParts = [];
  if (v.meetingRoom) noteParts.push(`<div>📍 ${esc(t('roomLabel'))}: <u>${esc(v.meetingRoom)}</u></div>`);
  if (v.badgeNumber) noteParts.push(`<div>🪪 ${esc(t('badgeLabel'))}: <u>${esc(v.badgeNumber)}</u></div>`);
  const combinedNote = v.receptionNote || v.departmentNote;
  if (combinedNote) noteParts.push(`<div>💬 ${esc(t('noteLabel'))}: ${esc(combinedNote)}</div>`);

  if (noteParts.length > 0) {
    hl.innerHTML = noteParts.join('');
    hl.className = `pass-highlight ${st === 'declined' ? 'declined' : ''}`;
  } else {
    hl.classList.add('hidden');
  }

  const dName = state.lang === 'kk' ? v.departmentNameKk : state.lang === 'en' ? v.departmentNameEn : v.departmentNameRu;
  $('passDetails').innerHTML = `
    <div><strong>${esc(t('fullName').replace(' *', ''))}:</strong> ${esc(v.fullName)}</div>
    <div><strong>${esc(t('department').replace(' *', ''))}:</strong> ${esc(dName)}</div>
    ${v.hostName ? `<div><strong>${esc(t('hostName'))}:</strong> ${esc(v.hostName)}</div>` : ''}
    <div><strong>${esc(t('reason').replace(' *', ''))}:</strong> ${esc(v.reason)}</div>
  `;
}

function renderStaffDashboard() {
  if (!state.staff) return;

  const roleLabel =
    state.staff.role === 'admin'
      ? 'Admin'
      : state.staff.role === 'reception'
      ? 'Registration Office'
      : deptName(state.staff.department);

  $('staffDashMeta').textContent = `${state.staff.name} (${roleLabel}) • ${state.staff.email}`;
  $('btnExportVisitors').classList.toggle('hidden', state.staff.role === 'department');

  const todayStr = new Date().toISOString().slice(0, 10);
  const todayVisits = state.visits.filter((v) => (v.createdAt || '').slice(0, 10) === todayStr);

  const cWaiting = todayVisits.filter((v) => v.status === 'pending').length;
  const cChecking = todayVisits.filter((v) => v.status === 'checking' || v.status === 'dept_ready').length;
  const cInside = todayVisits.filter((v) => v.status === 'approved').length;
  const cOut = todayVisits.filter((v) => v.status === 'checked_out').length;

  $('staffStats').innerHTML = `
    <div class="stat-card"><div class="stat-val" style="color:#ca8a04;">${cWaiting}</div><div class="stat-lbl">${esc(t('statWaiting'))}</div></div>
    <div class="stat-card"><div class="stat-val" style="color:#0284c7;">${cChecking}</div><div class="stat-lbl">${esc(t('statChecking'))}</div></div>
    <div class="stat-card"><div class="stat-val" style="color:#15803d;">${cInside}</div><div class="stat-lbl">${esc(t('statInside'))}</div></div>
    <div class="stat-card"><div class="stat-val" style="color:#475569;">${cOut}</div><div class="stat-lbl">${esc(t('statOutToday'))}</div></div>
  `;

  // Sub-tabs
  const tabs = [{ id: 'queue', label: t('tabQueue') }];
  if (state.staff.role === 'admin') tabs.push({ id: 'admin', label: t('tabStaffAdmin') });
  $('staffTabs').innerHTML = tabs
    .map((x) => `<button type="button" class="nav-tab ${state.staffTab === x.id ? 'active' : ''}" data-staff-tab="${x.id}">${esc(x.label)}</button>`)
    .join('');

  $('staffQueuePanel').classList.toggle('hidden', state.staffTab !== 'queue');
  $('staffAdminPanel').classList.toggle('hidden', state.staffTab !== 'admin');

  // Filter dropdowns
  $('fDateScope').innerHTML = `
    <option value="today" ${state.filters.scope === 'today' ? 'selected' : ''}>${esc(t('scopeToday'))}</option>
    <option value="all" ${state.filters.scope === 'all' ? 'selected' : ''}>${esc(t('scopeAll'))}</option>
  `;
  $('fStatus').innerHTML = `
    <option value="">${esc(t('allStatuses'))}</option>
    ${['pending', 'checking', 'dept_ready', 'approved', 'declined', 'checked_out']
      .map((s) => `<option value="${s}" ${state.filters.status === s ? 'selected' : ''}>${esc(t(`st_${s}`))}</option>`)
      .join('')}
  `;
  $('fDept').innerHTML =
    `<option value="">${esc(t('allDepts'))}</option>` +
    state.departments
      .map((d) => `<option value="${esc(d.id)}" ${state.filters.dept === d.id ? 'selected' : ''}>${esc(deptName(d.id))}</option>`)
      .join('');
  $('fDept').classList.toggle('hidden', state.staff.role === 'department');

  // Update export link
  const qs = new URLSearchParams();
  if (state.filters.scope === 'today') qs.set('date', todayStr);
  if (state.filters.status) qs.set('status', state.filters.status);
  $('btnExportVisitors').href = `./api/staff/export.csv${qs.toString() ? `?${qs.toString()}` : ''}`;

  // Apply filters
  const q = state.filters.search.trim().toLowerCase();
  const filtered = state.visits.filter((v) => {
    if (state.filters.scope === 'today' && (v.createdAt || '').slice(0, 10) !== todayStr) return false;
    if (state.filters.status && v.status !== state.filters.status) return false;
    if (state.filters.dept && v.department !== state.filters.dept) return false;
    if (q) {
      const hay = `${v.visitCode} ${v.fullName} ${v.phone} ${v.childName} ${v.childClass} ${v.organization} ${v.hostName} ${v.reason}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (!filtered.length) {
    $('visitsQueueList').innerHTML = `<div class="card muted">${esc(t('noVisits'))}</div>`;
  } else {
    const canIssuePass = state.staff.role === 'admin' || state.staff.role === 'reception';
    $('visitsQueueList').innerHTML = filtered
      .map((v) => {
        const timeIn = (v.createdAt || '').slice(11, 16);
        const timeOut = v.checkedOutAt ? v.checkedOutAt.slice(11, 16) : '';
        const returningHtml =
          v.previousVisits > 0
            ? `<span class="badge-xs st-checking" title="${esc(t('returningBadge').replace('{n}', v.previousVisits))}">↻${v.previousVisits}</span>`
            : '';
        const typeHtml = v.isParent
          ? `<span class="badge-xs st-approved">👨‍👩‍👧 ${esc(v.childName)} (${esc(v.childClass)})</span>`
          : `<span class="badge-xs st-checked_out">🏢 ${esc(v.organization || t('guestTag'))}</span>`;
        const deptReadyHtml = v.departmentReady
          ? `<span class="badge-xs st-dept_ready">✅ ${esc(t('deptReadyConfirmed'))}</span>`
          : '';
        const roomBadgeChip =
          v.meetingRoom || v.badgeNumber
            ? `<span class="badge-xs st-approved">${v.meetingRoom ? `📍${esc(v.meetingRoom)}` : ''}${v.meetingRoom && v.badgeNumber ? ' ' : ''}${v.badgeNumber ? `🪪${esc(v.badgeNumber)}` : ''}</span>`
            : '';

        const draft = state.draftInputs[v.id] || {};
        const valRoom = draft.meetingRoom !== undefined ? draft.meetingRoom : (v.meetingRoom || '');
        const valBadge = draft.badgeNumber !== undefined ? draft.badgeNumber : (v.badgeNumber || '');
        const valRecNote = draft.receptionNote !== undefined ? draft.receptionNote : (v.receptionNote || v.departmentNote || '');
        const valDeptNote = draft.departmentNote !== undefined ? draft.departmentNote : (v.departmentNote || '');

        const actionsHtml =
          v.status === 'checked_out'
            ? ''
            : canIssuePass
            ? `
              <div class="action-panel" data-visit-actions="${esc(v.id)}">
                <input type="text" class="inline-input" data-field="meetingRoom" value="${esc(valRoom)}" placeholder="${esc(t('roomPh'))}" />
                <input type="text" class="inline-badge-input" data-field="badgeNumber" value="${esc(valBadge)}" placeholder="${esc(t('badgePh'))}" />
                <input type="text" class="inline-note" data-field="receptionNote" value="${esc(valRecNote)}" placeholder="${esc(t('notePh'))}" />
                ${v.status === 'pending' ? `<button type="button" class="btn btn-info btn-xs" data-set-status="checking" data-id="${esc(v.id)}">📞 ${esc(t('btnAskDept'))}</button>` : ''}
                ${v.status !== 'approved' ? `<button type="button" class="btn btn-success btn-xs" data-set-status="approved" data-id="${esc(v.id)}">✅ ${esc(t('btnApprove'))}</button>` : ''}
                ${v.status !== 'declined' && v.status !== 'approved' ? `<button type="button" class="btn btn-danger btn-xs" data-set-status="declined" data-id="${esc(v.id)}">⏳ ${esc(t('btnDecline'))}</button>` : ''}
                ${v.status === 'approved' ? `<button type="button" class="btn btn-outline btn-xs" data-set-status="checked_out" data-id="${esc(v.id)}">🚪 ${esc(t('btnCheckOut'))}</button>` : ''}
              </div>
            `
            : `
              <div class="action-panel" data-visit-actions="${esc(v.id)}">
                <input type="text" class="inline-input" data-field="meetingRoom" value="${esc(valRoom)}" placeholder="${esc(t('roomPh'))}" />
                <input type="text" class="inline-note" data-field="departmentNote" value="${esc(valDeptNote)}" placeholder="${esc(t('notePh'))}" />
                ${v.status !== 'dept_ready' && v.status !== 'approved' ? `<button type="button" class="btn btn-purple btn-xs" data-set-status="dept_ready" data-id="${esc(v.id)}">✅ ${esc(t('btnDeptReady'))}</button>` : ''}
                ${v.status !== 'declined' && v.status !== 'approved' ? `<button type="button" class="btn btn-danger btn-xs" data-set-status="declined" data-id="${esc(v.id)}">⏳ ${esc(t('btnDecline'))}</button>` : ''}
              </div>
            `;

        const reasonFull = v.notes ? `${v.reason} (${v.notes})` : v.reason;

        return `
          <article class="card visit-card border-${esc(v.status)}">
            <div class="visit-line-top">
              <div class="visit-main-info">
                <span class="visit-code-sm">${esc(v.visitCode)}</span>
                <span class="visit-name-sm">${esc(v.fullName)}</span>
                <a class="visit-phone-sm" href="tel:${esc(v.phone)}">📞 ${esc(v.phone)}</a>
                ${typeHtml}
                ${returningHtml}
                ${deptReadyHtml}
                <span class="visit-meta-inline">
                  <span>→ <strong>${esc(deptName(v.department))}</strong>${v.hostName ? ` (${esc(v.hostName)})` : ''}</span>
                  <span>•</span>
                  <span class="visit-reason-text" title="${esc(reasonFull)}">${esc(reasonFull)}</span>
                </span>
                ${roomBadgeChip}
              </div>
              <div class="visit-right-meta">
                <span class="visit-time-sm">🕒 ${esc(timeIn)}${timeOut ? `→${esc(timeOut)}` : ''}</span>
                <span class="badge-xs st-${esc(v.status)}">${esc(t(`st_${v.status}`))}</span>
              </div>
            </div>
            ${actionsHtml}
          </article>
        `;
      })
      .join('');
  }

  // Admin staff table
  if (state.staff.role === 'admin' && state.staffTab === 'admin') {
    $('staffListWrap').innerHTML = `
      <table>
        <thead>
          <tr><th>${esc(t('nsName'))}</th><th>Email</th><th>${esc(t('nsRole'))}</th><th>${esc(t('nsDept'))}</th><th></th></tr>
        </thead>
        <tbody>
          ${state.staffList
            .map(
              (s) => `
              <tr>
                <td><strong>${esc(s.name)}</strong></td>
                <td>${esc(s.email)}</td>
                <td>${esc(s.role)}</td>
                <td>${esc(s.department === 'all' ? 'All' : deptName(s.department))}</td>
                <td>${s.id !== state.staff.id ? `<button type="button" class="btn btn-danger btn-sm" data-del-staff="${esc(s.id)}">${esc(t('deleteBtn'))}</button>` : ''}</td>
              </tr>
            `
            )
            .join('')}
        </tbody>
      </table>
      <div class="mobile-cards-list">
        ${state.staffList
          .map(
            (s) => `
            <div class="m-record-card">
              <div class="m-record-top">
                <strong>${esc(s.name)}</strong>
                <span class="badge st-checking">${esc(s.role)}</span>
              </div>
              <div class="muted" style="margin:0;">${esc(s.email)}</div>
              <div class="muted" style="margin:0;">${esc(s.department === 'all' ? 'All' : deptName(s.department))}</div>
              ${s.id !== state.staff.id ? `<button type="button" class="btn btn-danger btn-sm btn-block" data-del-staff="${esc(s.id)}">${esc(t('deleteBtn'))}</button>` : ''}
            </div>
          `
          )
          .join('')}
      </div>
    `;
  }
}

function renderMobileBottomNav() {
  const nav = $('mobileBottomNav');
  if (!nav) return;

  const pendingBadge = state.staff
    ? state.visits.filter((v) => v.status === 'pending' || v.status === 'dept_ready').length
    : 0;

  const items = [];
  if (state.activePass) {
    items.push({ key: 'pass', icon: '🎫', label: t('navPass'), active: state.mode === 'guest' && Boolean(state.activePass) });
  } else {
    items.push({ key: 'guest', icon: '📝', label: t('navCheckin'), active: state.mode === 'guest' });
  }
  items.push({
    key: 'reception',
    icon: '🛎️',
    label: t('navReception'),
    active: state.mode === 'staff' && (!state.staff || state.staffTab === 'queue'),
    badge: pendingBadge
  });
  if (state.staff?.role === 'admin') {
    items.push({
      key: 'admin',
      icon: '👥',
      label: t('navStaff'),
      active: state.mode === 'staff' && state.staffTab === 'admin'
    });
  }

  nav.innerHTML = items
    .map((it) => `
      <button type="button" class="mb-nav-btn ${it.active ? 'active' : ''}" data-mb-action="${it.key}">
        <span class="mb-ico">${it.icon}</span>
        <span>${esc(it.label)}</span>
        ${it.badge ? `<span class="mb-badge">${it.badge}</span>` : ''}
      </button>
    `)
    .join('');
}

function renderCurrentView() {
  const showGuestForm = state.mode === 'guest' && !state.activePass;
  const showGuestPass = state.mode === 'guest' && Boolean(state.activePass);
  const showStaffLogin = state.mode === 'staff' && !state.staff;
  const showStaffDash = state.mode === 'staff' && Boolean(state.staff);

  $('guestCheckinView').classList.toggle('hidden', !showGuestForm);
  $('guestPassView').classList.toggle('hidden', !showGuestPass);
  $('staffLoginView').classList.toggle('hidden', !showStaffLogin);
  $('staffDashView').classList.toggle('hidden', !showStaffDash);
  $('btnStaffLogout').classList.toggle('hidden', !state.staff);

  if (showGuestPass) renderPassView();
  if (showStaffDash) renderStaffDashboard();
  renderMobileBottomNav();
}

async function pollGuestPass() {
  if (!state.activePassToken || state.mode !== 'guest') return;
  try {
    state.activePass = await api(`/api/visits/status/${encodeURIComponent(state.activePassToken)}`);
    renderCurrentView();
  } catch {
    // Pass no longer exists
    state.activePassToken = '';
    state.activePass = null;
    localStorage.removeItem('visitor_active_pass_token');
    renderCurrentView();
  }
}

async function pollStaffVisits(forceRender = false) {
  if (!state.staff || state.mode !== 'staff') return;
  try {
    const visits = await api('/api/staff/visits');
    const pendingNow = visits.filter((v) => v.status === 'pending').length;
    if (state.knownPendingCount !== null && pendingNow > state.knownPendingCount) {
      playBeep();
    }
    state.knownPendingCount = pendingNow;
    state.visits = visits;

    const sig = JSON.stringify(visits);
    const changed = sig !== state.lastVisitsSig;
    state.lastVisitsSig = sig;

    // Never wipe/re-render the queue DOM while receptionist is actively typing in an inline input
    const activeEl = document.activeElement;
    const isTypingInQueue = Boolean(
      activeEl &&
      (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA') &&
      $('visitsQueueList')?.contains(activeEl)
    );

    if (isTypingInQueue && !forceRender) {
      if (changed) state.pendingRenderAfterBlur = true;
      return;
    }

    if (changed || forceRender) {
      state.pendingRenderAfterBlur = false;
      renderStaffDashboard();
    }
  } catch {}
}

async function refreshStaffSession() {
  try {
    const res = await api('/api/staff/me');
    state.staff = res.staff;
    state.schoolName = res.schoolName || state.schoolName;
    const calls = [api('/api/staff/visits')];
    if (state.staff.role === 'admin') calls.push(api('/api/admin/staff'));
    const [visits, staffList] = await Promise.all(calls);
    state.visits = visits;
    state.knownPendingCount = visits.filter((v) => v.status === 'pending').length;
    state.staffList = staffList || [];
  } catch {
    state.staff = null;
  }
  renderCurrentView();
}

// -------------------------------------------------------------
// Event Listeners
// -------------------------------------------------------------
document.querySelectorAll('.lang-switch button').forEach((b) => {
  b.addEventListener('click', () => setLang(b.dataset.lang));
});

$('btnModeGuest').addEventListener('click', () => {
  state.mode = 'guest';
  showToast('');
  renderCurrentView();
});

$('btnModeStaff').addEventListener('click', async () => {
  state.mode = 'staff';
  showToast('');
  await refreshStaffSession();
});

$('btnStaffLogout').addEventListener('click', async () => {
  await api('/api/staff/logout', { method: 'POST' }).catch(() => {});
  state.staff = null;
  state.visits = [];
  state.knownPendingCount = null;
  renderCurrentView();
});

$('btnIsParentYes').addEventListener('click', () => setParentMode(true));
$('btnIsParentNo').addEventListener('click', () => setParentMode(false));
$('btnClearGuestForm').addEventListener('click', clearGuestForm);

$('reasonChips').addEventListener('click', (e) => {
  const chip = e.target.closest('button[data-reason]');
  if (chip) $('vReason').value = chip.dataset.reason;
});

// Returning visitor lookup (requires Name + Phone match)
$('btnLookupReturning').addEventListener('click', async () => {
  showToast('');
  try {
    const res = await api('/api/visitors/autofill', {
      method: 'POST',
      body: JSON.stringify({
        fullName: $('vFullName').value,
        phone: $('vPhone').value
      })
    });
    if (res.found && res.profile) {
      applyProfileToGuestForm(res.profile, t('autofillFound').replace('{n}', res.visitCount));
      showToast(t('autofillFound').replace('{n}', res.visitCount));
    }
  } catch (err) {
    showToast(err.message, true);
  }
});

// Submit Guest Check-In
$('checkinForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  showToast('');
  const payload = {
    fullName: $('vFullName').value,
    phone: $('vPhone').value,
    isParent: state.isParent,
    relationship: $('vRelationship').value,
    childName: $('vChildName').value,
    childClass: $('vChildClass').value,
    visitorType: $('vVisitorType').value,
    organization: $('vOrg').value,
    department: $('vDepartment').value,
    hostName: $('vHostName').value,
    reason: $('vReason').value,
    notes: $('vNotes').value,
    consent: $('vConsent').checked
  };
  try {
    const res = await api('/api/visits', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    // Save visitor profile in this device's browser for instant autofill next time
    try {
      localStorage.setItem('visitor_profile_v1', JSON.stringify({
        fullName: payload.fullName,
        phone: payload.phone,
        isParent: payload.isParent,
        relationship: payload.relationship,
        childName: payload.childName,
        childClass: payload.childClass,
        visitorType: payload.visitorType,
        organization: payload.organization
      }));
      localStorage.setItem('visitor_active_pass_token', res.statusToken);
    } catch {}

    state.activePassToken = res.statusToken;
    state.activePass = res.visit;
    renderCurrentView();
  } catch (err) {
    showToast(err.message, true);
  }
});

$('btnRefreshPass').addEventListener('click', pollGuestPass);
$('btnNewCheckin').addEventListener('click', () => {
  state.activePassToken = '';
  state.activePass = null;
  localStorage.removeItem('visitor_active_pass_token');
  $('vReason').value = '';
  $('vHostName').value = '';
  $('vNotes').value = '';
  loadLocalSavedVisitor();
  renderCurrentView();
});

// Staff Login
$('staffLoginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  showToast('');
  try {
    await api('/api/staff/login', {
      method: 'POST',
      body: JSON.stringify({
        email: $('sEmail').value,
        password: $('sPassword').value
      })
    });
    $('sPassword').value = '';
    await refreshStaffSession();
  } catch (err) {
    showToast(err.message, true);
  }
});

$('btnToggleSound').addEventListener('click', () => {
  state.soundEnabled = !state.soundEnabled;
  localStorage.setItem('visitor_sound', String(state.soundEnabled));
  renderTexts();
  if (state.soundEnabled) playBeep();
});

$('staffTabs').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-staff-tab]');
  if (!btn) return;
  state.staffTab = btn.dataset.staffTab;
  renderStaffDashboard();
});

$('fDateScope').addEventListener('change', (e) => { state.filters.scope = e.target.value; renderStaffDashboard(); });
$('fStatus').addEventListener('change', (e) => { state.filters.status = e.target.value; renderStaffDashboard(); });
$('fDept').addEventListener('change', (e) => { state.filters.dept = e.target.value; renderStaffDashboard(); });
$('fSearch').addEventListener('input', (e) => { state.filters.search = e.target.value; renderStaffDashboard(); });

// Preserve typed Room / Badge / Note drafts so background polling never erases staff input
$('visitsQueueList').addEventListener('input', (e) => {
  const inp = e.target.closest('input[data-field]');
  if (!inp) return;
  const panel = inp.closest('[data-visit-actions]');
  const visitId = panel?.dataset?.visitActions;
  if (!visitId) return;
  if (!state.draftInputs[visitId]) state.draftInputs[visitId] = {};
  state.draftInputs[visitId][inp.dataset.field] = inp.value;
});

$('visitsQueueList').addEventListener('focusout', () => {
  if (!state.pendingRenderAfterBlur) return;
  setTimeout(() => {
    const activeEl = document.activeElement;
    const stillTyping = Boolean(
      activeEl &&
      (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA') &&
      $('visitsQueueList')?.contains(activeEl)
    );
    if (!stillTyping && state.pendingRenderAfterBlur) {
      state.pendingRenderAfterBlur = false;
      renderStaffDashboard();
    }
  }, 150);
});

// Staff Visit Action Buttons (Checking / Dept Ready / Approve / Decline / Check Out)
$('visitsQueueList').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-set-status]');
  if (!btn) return;
  const visitId = btn.dataset.id;
  const newStatus = btn.dataset.setStatus;
  const panel = btn.closest('[data-visit-actions]');

  const body = { status: newStatus };
  if (panel) {
    panel.querySelectorAll('input[data-field]').forEach((inp) => {
      body[inp.dataset.field] = inp.value;
    });
  }

  try {
    await api(`/api/staff/visits/${encodeURIComponent(visitId)}`, {
      method: 'PATCH',
      body: JSON.stringify(body)
    });
    delete state.draftInputs[visitId];
    showToast(t('updatedOk'));
    await pollStaffVisits(true);
  } catch (err) {
    showToast(err.message, true);
  }
});

// Admin Staff Role Selector Toggle
$('nsRole').addEventListener('change', (e) => {
  $('nsDeptWrap').classList.toggle('hidden', e.target.value !== 'department');
});

$('addStaffForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  showToast('');
  try {
    await api('/api/admin/staff', {
      method: 'POST',
      body: JSON.stringify({
        name: $('nsName').value,
        email: $('nsEmail').value,
        role: $('nsRole').value,
        department: $('nsDept').value,
        password: $('nsPass').value
      })
    });
    $('addStaffForm').reset();
    $('nsDeptWrap').classList.remove('hidden');
    showToast(t('updatedOk'));
    await refreshStaffSession();
  } catch (err) {
    showToast(err.message, true);
  }
});

$('staffListWrap').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-del-staff]');
  if (!btn) return;
  try {
    await api(`/api/admin/staff/${encodeURIComponent(btn.dataset.delStaff)}`, { method: 'DELETE' });
    await refreshStaffSession();
  } catch (err) {
    showToast(err.message, true);
  }
});

// Auto-refresh polling (pauses when tab is hidden)
setInterval(() => {
  if (document.hidden) return;
  if (state.mode === 'guest' && state.activePassToken) pollGuestPass();
  if (state.mode === 'staff' && state.staff && state.staffTab === 'queue') pollStaffVisits();
}, 4000);

// Mobile Bottom Navigation + PWA Install (Android native prompt & iOS Safari guide)
$('mobileBottomNav').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-mb-action]');
  if (!btn) return;
  const act = btn.dataset.mbAction;
  showToast('');
  if (act === 'guest' || act === 'pass') {
    state.mode = 'guest';
    renderCurrentView();
  } else if (act === 'reception') {
    state.mode = 'staff';
    state.staffTab = 'queue';
    if (!state.staff) await refreshStaffSession();
    else renderCurrentView();
  } else if (act === 'admin') {
    state.mode = 'staff';
    state.staffTab = 'admin';
    renderCurrentView();
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

let deferredInstallPrompt = null;
const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);

if (!isStandalone && isIos) {
  $('btnInstallApp').classList.remove('hidden');
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (!isStandalone) $('btnInstallApp').classList.remove('hidden');
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  $('btnInstallApp').classList.add('hidden');
});

$('btnInstallApp').addEventListener('click', async () => {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice.catch(() => {});
    deferredInstallPrompt = null;
    $('btnInstallApp').classList.add('hidden');
  } else if (isIos) {
    $('iosInstallModal').classList.remove('hidden');
  }
});

$('btnCloseIosInstall').addEventListener('click', () => $('iosInstallModal').classList.add('hidden'));

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// Boot
async function boot() {
  try {
    const meta = await api('/api/meta');
    state.schoolName = meta.schoolName || '';
    state.departments = meta.departments || [];
  } catch {}

  renderTexts();
  setParentMode(true);
  loadLocalSavedVisitor();

  if (state.activePassToken) {
    await pollGuestPass();
  }
  renderCurrentView();
}

boot();
