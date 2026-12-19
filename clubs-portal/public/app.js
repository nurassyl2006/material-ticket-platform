'use strict';

const T = {
  ru: {
    appTitle: 'Школьные кружки и секции',
    appSub: 'Запись детей на дополнительные занятия',
    authHeading: 'Личный кабинет родителя',
    authIntro: 'Войдите или создайте аккаунт, чтобы записать ребёнка на кружки и управлять своими записями.',
    login: 'Войти',
    register: 'Регистрация',
    logout: 'Выйти',
    changePwd: 'Пароль',
    email: 'Электронная почта (Email)',
    password: 'Пароль (минимум 8 символов)',
    consent: 'Я даю согласие на сбор и обработку персональных данных моих и моего ребёнка для записи в школьные кружки в соответствии с Законом РК «О персональных данных и их защите».',
    tabCourses: 'Доступные кружки',
    tabMyRegs: 'Мои записи',
    tabAdmin: 'Панель администратора',
    coursesHeading: 'Доступные кружки и секции',
    coursesHint: 'Оплата производится отдельно через бухгалтерию школы после записи.',
    teacher: 'Преподаватель',
    schedule: 'Расписание',
    price: 'Цена',
    grades: 'Классы',
    freePlaces: 'Свободно мест',
    full: 'Мест нет',
    hidden: 'Скрыт',
    enroll: 'Записаться',
    edit: 'Редактировать',
    cancelReg: 'Отменить запись',
    restoreReg: 'Восстановить',
    confirmCancel: 'Отменить эту запись? Место в кружке освободится.',
    newRegTitle: 'Запись на кружок',
    editRegTitle: 'Редактирование записи',
    back: 'Назад',
    autofilled: 'Данные подставлены из вашей прошлой записи — измените только то, что отличается.',
    pickChild: 'Быстрая подстановка ребёнка (если у вас несколько детей):',
    newChildChip: '+ Другой ребёнок',
    course: 'Кружок',
    parentName: 'ФИО родителя',
    phone: 'Телефон родителя',
    childName: 'ФИО ребёнка',
    childClass: 'Класс ребёнка (например, 5А)',
    notes: 'Комментарий (необязательно)',
    save: 'Сохранить',
    cancel: 'Отмена',
    myRegsHeading: 'Мои записи',
    myRegsPrivacyNote: 'Здесь отображаются только ваши записи и данные ваших детей.',
    noRegs: 'У вас пока нет записей на кружки.',
    statusActive: 'Активна',
    statusCancelled: 'Отменена',
    savedOk: 'Изменения сохранены!',
    enrolledOk: 'Ребёнок успешно записан на кружок!',
    cancelledOk: 'Запись отменена, место освобождено.',
    statCourses: 'Активных кружков',
    statActiveRegs: 'Активных записей',
    statParents: 'Родителей',
    statFreeSeats: 'Свободных мест',
    adminAddCourse: 'Добавить / редактировать кружок',
    clearForm: 'Очистить форму',
    maxSeats: 'Макс. мест',
    courseActive: 'Показывать родителям',
    saveCourse: 'Сохранить кружок',
    adminRegsHeading: 'Все записи родителей',
    exportExcel: 'Скачать в Excel (.csv)',
    allCourses: 'Все кружки',
    allStatuses: 'Все статусы',
    searchPlaceholder: 'Поиск по ребёнку, родителю, классу или телефону...',
    noMatchingRegs: 'Записей по фильтру не найдено.',
    colDate: 'Дата',
    colCourse: 'Кружок',
    colChild: 'Ребёнок',
    colClass: 'Класс',
    colParent: 'Родитель',
    colPhone: 'Телефон',
    colStatus: 'Статус',
    colActions: 'Действия',
    adminUsersHeading: 'Аккаунты родителей (сброс забытого пароля)',
    resetPwd: 'Сбросить пароль',
    resetPwdPrompt: 'Введите новый временный пароль (мин. 8 символов) для родителя:',
    resetPwdDone: 'Временный пароль обновлён! Сообщите его родителю.',
    pwdModalTitle: 'Смена пароля',
    curPwd: 'Текущий пароль',
    newPwd: 'Новый пароль (мин. 8 символов)',
    pwdChanged: 'Пароль успешно изменён!',
    installApp: '📲 Установить',
    accountTab: 'Профиль',
    navCoursesShort: 'Кружки',
    navMyShort: 'Мои записи',
    navAdminShort: 'Админ',
    closeBtn: 'Закрыть',
    moreInfo: 'Подробнее',
    additionalInfoTitle: 'Дополнительная информация о кружке',
    noAdditionalInfo: 'Дополнительная информация пока не добавлена.',
    adminPhotos: 'Фотографии кружка (до 6 фото)',
    photosMaxHint: 'Можно добавить максимум 6 фотографий для одного кружка.',
    iosInstallTitle: 'Установить на iPhone / iPad',
    iosInstallSteps: '1. Нажмите кнопку «Поделиться» (⬆️) внизу экрана Safari.\n2. Выберите «На экран „Домой“» (Add to Home Screen).\n3. Нажмите «Добавить» — иконка появится на главном экране как обычное приложение!'
  },
  kk: {
    appTitle: 'Мектеп үйірмелері мен секциялары',
    appSub: 'Балаларды қосымша сабақтарға тіркеу',
    authHeading: 'Ата-ананың жеке кабинеті',
    authIntro: 'Балаңызды үйірмелерге тіркеу және жазбаларды басқару үшін кіріңіз немесе тіркеліңіз.',
    login: 'Кіру',
    register: 'Тіркелу',
    logout: 'Шығу',
    changePwd: 'Құпия сөз',
    email: 'Электрондық пошта (Email)',
    password: 'Құпия сөз (кемінде 8 таңба)',
    consent: 'Мен ҚР «Дербес деректер және оларды қорғау туралы» Заңына сәйкес үйірмелерге жазылу үшін өзімнің және баламның дербес деректерін өңдеуге келісім беремін.',
    tabCourses: 'Қолжетімді үйірмелер',
    tabMyRegs: 'Менің жазбаларым',
    tabAdmin: 'Әкімші панелі',
    coursesHeading: 'Қолжетімді үйірмелер мен секциялар',
    coursesHint: 'Төлем тіркелгеннен кейін мектеп бухгалтериясы арқылы бөлек жүргізіледі.',
    teacher: 'Оқытушы',
    schedule: 'Кесте',
    price: 'Бағасы',
    grades: 'Сыныптар',
    freePlaces: 'Бос орындар',
    full: 'Орын жоқ',
    hidden: 'Жасырын',
    enroll: 'Жазылу',
    edit: 'Өзгерту',
    cancelReg: 'Жазбадан бас тарту',
    restoreReg: 'Қалпына келтіру',
    confirmCancel: 'Бұл жазбадан бас тартасыз ба? Үйірмедегі орын босайды.',
    newRegTitle: 'Үйірмеге жазылу',
    editRegTitle: 'Жазбаны өңдеу',
    back: 'Артқа',
    autofilled: 'Алдыңғы жазбаңыздан деректер автоматты түрде толтырылды — тек өзгергенін түзетіңіз.',
    pickChild: 'Баланы жылдам таңдау (бірнеше балаңыз болса):',
    newChildChip: '+ Басқа бала',
    course: 'Үйірме',
    parentName: 'Ата-ананың аты-жөні',
    phone: 'Ата-ананың телефоны',
    childName: 'Баланың аты-жөні',
    childClass: 'Баланың сыныбы (мысалы, 5А)',
    notes: 'Түсініктеме (міндетті емес)',
    save: 'Сақтау',
    cancel: 'Болдырмау',
    myRegsHeading: 'Менің жазбаларым',
    myRegsPrivacyNote: 'Мұнда тек сіздің және балаларыңыздың жазбалары көрсетіледі.',
    noRegs: 'Әзірге үйірмелерге жазбаларыңыз жоқ.',
    statusActive: 'Белсенді',
    statusCancelled: 'Бас тартылды',
    savedOk: 'Өзгерістер сақталды!',
    enrolledOk: 'Бала үйірмеге сәтті тіркелді!',
    cancelledOk: 'Жазба тоқтатылды, орын босады.',
    statCourses: 'Белсенді үйірмелер',
    statActiveRegs: 'Белсенді жазбалар',
    statParents: 'Ата-аналар',
    statFreeSeats: 'Бос орындар',
    adminAddCourse: 'Үйірме қосу / өңдеу',
    clearForm: 'Форманы тазалау',
    maxSeats: 'Макс. орын',
    courseActive: 'Ата-аналарға көрсету',
    saveCourse: 'Үйірмені сақтау',
    adminRegsHeading: 'Барлық ата-ана жазбалары',
    exportExcel: 'Excel-ге жүктеу (.csv)',
    allCourses: 'Барлық үйірмелер',
    allStatuses: 'Барлық мәртебелер',
    searchPlaceholder: 'Бала, ата-ана, сынып немесе телефон бойынша іздеу...',
    noMatchingRegs: 'Сүзгі бойынша жазба табылмады.',
    colDate: 'Күні',
    colCourse: 'Үйірме',
    colChild: 'Бала',
    colClass: 'Сынып',
    colParent: 'Ата-ана',
    colPhone: 'Телефон',
    colStatus: 'Мәртебе',
    colActions: 'Әрекеттер',
    adminUsersHeading: 'Ата-ана аккаунттары (ұмытылған құпия сөзді қалпына келтіру)',
    resetPwd: 'Құпия сөзді өзгерту',
    resetPwdPrompt: 'Ата-ана үшін жаңа уақытша құпия сөз енгізіңіз (кемінде 8 таңба):',
    resetPwdDone: 'Уақытша құпия сөз жаңартылды! Оны ата-анаға хабарлаңыз.',
    pwdModalTitle: 'Құпия сөзді өзгерту',
    curPwd: 'Қазіргі құпия сөз',
    newPwd: 'Жаңа құпия сөз (кемінде 8 таңба)',
    pwdChanged: 'Құпия сөз сәтті өзгертілді!',
    installApp: '📲 Орнату',
    accountTab: 'Профиль',
    navCoursesShort: 'Үйірмелер',
    navMyShort: 'Жазбалар',
    navAdminShort: 'Әкімші',
    closeBtn: 'Жабу',
    moreInfo: 'Толығырақ',
    additionalInfoTitle: 'Үйірме туралы қосымша ақпарат',
    noAdditionalInfo: 'Қосымша ақпарат әзірге қосылмаған.',
    adminPhotos: 'Үйірме фотосуреттері (6 фотоға дейін)',
    photosMaxHint: 'Бір үйірмеге ең көбі 6 фото қосуға болады.',
    iosInstallTitle: 'iPhone / iPad-қа орнату',
    iosInstallSteps: '1. Safari төменгі жағындағы «Бөлісу» (⬆️) батырмасын басыңыз.\n2. «Басты экранға қосу» (Add to Home Screen) тармағын таңдаңыз.\n3. «Қосу» батырмасын басыңыз — қосымша белгішесі басты экранда пайда болады!'
  },
  en: {
    appTitle: 'School Clubs & Extra Courses',
    appSub: 'After-school club registration portal',
    authHeading: 'Parent Portal',
    authIntro: 'Log in or create an account to sign up your children for clubs and manage your registrations.',
    login: 'Log In',
    register: 'Create Account',
    logout: 'Log Out',
    changePwd: 'Password',
    email: 'Email Address',
    password: 'Password (min 8 characters)',
    consent: 'I consent to the collection and processing of my and my child’s personal data for school club registration under the Law of the Republic of Kazakhstan "On Personal Data and Their Protection".',
    tabCourses: 'Available Courses',
    tabMyRegs: 'My Registrations',
    tabAdmin: 'Admin Panel',
    coursesHeading: 'Available Clubs & Extra Classes',
    coursesHint: 'Payment is arranged separately with school accounting after registration.',
    teacher: 'Teacher',
    schedule: 'Schedule',
    price: 'Price',
    grades: 'Grades',
    freePlaces: 'Free places',
    full: 'Full',
    hidden: 'Hidden',
    enroll: 'Sign Up',
    edit: 'Edit',
    cancelReg: 'Cancel',
    restoreReg: 'Restore',
    confirmCancel: 'Cancel this registration? The seat will be released.',
    newRegTitle: 'Register for a Course',
    editRegTitle: 'Edit Registration',
    back: 'Back',
    autofilled: 'Autofilled from your previous registration — only change what is different.',
    pickChild: 'Quick-fill child (for families with multiple children):',
    newChildChip: '+ Another child',
    course: 'Course',
    parentName: 'Parent Full Name',
    phone: 'Parent Phone',
    childName: 'Child Full Name',
    childClass: 'Child Class (e.g. 5A)',
    notes: 'Notes (optional)',
    save: 'Save',
    cancel: 'Cancel',
    myRegsHeading: 'My Registrations',
    myRegsPrivacyNote: 'Only your own account and your children’s registrations are shown here.',
    noRegs: 'You have not registered for any courses yet.',
    statusActive: 'Active',
    statusCancelled: 'Cancelled',
    savedOk: 'Saved successfully!',
    enrolledOk: 'Child registered successfully!',
    cancelledOk: 'Registration cancelled and seat released.',
    statCourses: 'Active Courses',
    statActiveRegs: 'Active Sign-ups',
    statParents: 'Parents',
    statFreeSeats: 'Free Seats Left',
    adminAddCourse: 'Add / Edit Course',
    clearForm: 'Clear Form',
    maxSeats: 'Max Seats',
    courseActive: 'Visible to parents',
    saveCourse: 'Save Course',
    adminRegsHeading: 'All Parent Registrations',
    exportExcel: 'Export to Excel (.csv)',
    allCourses: 'All courses',
    allStatuses: 'All statuses',
    searchPlaceholder: 'Search by child, parent, class, or phone...',
    noMatchingRegs: 'No registrations match your filter.',
    colDate: 'Date',
    colCourse: 'Course',
    colChild: 'Child',
    colClass: 'Class',
    colParent: 'Parent',
    colPhone: 'Phone',
    colStatus: 'Status',
    colActions: 'Actions',
    adminUsersHeading: 'Parent Accounts (Reset Forgotten Passwords)',
    resetPwd: 'Reset Password',
    resetPwdPrompt: 'Enter a new temporary password (min 8 chars) for this parent:',
    resetPwdDone: 'Temporary password updated! Share it securely with the parent.',
    pwdModalTitle: 'Change Password',
    curPwd: 'Current Password',
    newPwd: 'New Password (min 8 characters)',
    pwdChanged: 'Password updated successfully!',
    installApp: '📲 Install App',
    accountTab: 'Account',
    navCoursesShort: 'Courses',
    navMyShort: 'My Sign-ups',
    navAdminShort: 'Admin',
    closeBtn: 'Close',
    moreInfo: 'More Info',
    additionalInfoTitle: 'Additional Course Information',
    noAdditionalInfo: 'No additional details added yet.',
    adminPhotos: 'Course Photos (up to 6 images)',
    photosMaxHint: 'You can add up to 6 photos per course.',
    iosInstallTitle: 'Install on iPhone / iPad',
    iosInstallSteps: '1. Tap the Share button (⬆️) at the bottom of Safari.\n2. Scroll down and tap "Add to Home Screen".\n3. Tap "Add" — the app icon will appear on your home screen!'
  }
};

const state = {
  lang: localStorage.getItem('clubs_lang') || 'ru',
  authMode: 'login',
  user: null,
  tab: 'courses',
  courses: [],
  registrations: [],
  adminUsers: [],
  filterCourse: '',
  filterStatus: '',
  filterSearch: ''
};

const $ = (id) => document.getElementById(id);
const t = (key) => (T[state.lang] || T.ru)[key] || key;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

function courseTitle(c) {
  if (!c) return '';
  if (state.lang === 'kk') return c.nameKk || c.nameRu;
  if (state.lang === 'en') return c.nameEn || c.nameRu;
  return c.nameRu;
}

function courseDesc(c) {
  if (!c) return '';
  if (state.lang === 'kk') return c.descKk || c.descRu || '';
  if (state.lang === 'en') return c.descEn || c.descRu || '';
  return c.descRu || '';
}

function courseDetails(c) {
  if (!c) return '';
  if (state.lang === 'kk') return c.detailsKk || c.detailsRu || c.detailsEn || '';
  if (state.lang === 'en') return c.detailsEn || c.detailsRu || c.detailsKk || '';
  return c.detailsRu || c.detailsKk || c.detailsEn || '';
}

let toastTimer = null;
function showToast(msg, isError = false) {
  const box = $('toast');
  if (!msg) {
    box.classList.add('hidden');
    return;
  }
  box.textContent = msg;
  box.className = `toast ${isError ? 'err' : 'ok'}`;
  clearTimeout(toastTimer);
  if (!isError) {
    toastTimer = setTimeout(() => box.classList.add('hidden'), 3500);
  }
}

async function api(url, opts = {}) {
  const relUrl = url.startsWith('/') ? `.${url}` : url;
  const res = await fetch(relUrl, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    ...opts
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function setLang(newLang) {
  state.lang = newLang;
  localStorage.setItem('clubs_lang', newLang);
  document.documentElement.lang = newLang;
  renderStaticTexts();
  renderAll();
}

function renderStaticTexts() {
  document.querySelectorAll('.lang-switch button').forEach((b) => {
    b.classList.toggle('active', b.dataset.lang === state.lang);
  });

  $('appTitle').textContent = t('appTitle');
  $('appSub').textContent = state.user?.schoolName || t('appSub');
  $('btnLogout').textContent = t('logout');
  $('btnChangePwd').textContent = t('changePwd');

  $('authHeading').textContent = t('authHeading');
  $('authIntro').textContent = t('authIntro');
  $('tabLogin').textContent = t('login');
  $('tabRegister').textContent = t('register');
  $('lblEmail').textContent = t('email');
  $('lblPassword').textContent = t('password');
  $('lblConsent').textContent = t('consent');
  $('btnAuthSubmit').textContent = state.authMode === 'login' ? t('login') : t('register');

  $('coursesHeading').textContent = t('coursesHeading');
  $('coursesHint').textContent = t('coursesHint');
  $('btnBackToCourses').textContent = t('back');
  $('lblCourse').textContent = t('course');
  $('lblParentName').textContent = t('parentName');
  $('lblPhone').textContent = t('phone');
  $('lblChildName').textContent = t('childName');
  $('lblChildClass').textContent = t('childClass');
  $('lblNotes').textContent = t('notes');
  $('btnSaveReg').textContent = t('save');
  $('btnCancelForm').textContent = t('cancel');

  $('myRegsHeading').textContent = t('myRegsHeading');
  $('myRegsPrivacyNote').textContent = t('myRegsPrivacyNote');

  $('adminCourseFormTitle').textContent = t('adminAddCourse');
  $('btnResetCourseForm').textContent = t('clearForm');
  $('lblAdminTeacher').textContent = t('teacher');
  $('lblAdminSchedule').textContent = t('schedule');
  $('lblAdminPrice').textContent = t('price') || 'Price';
  $('lblAdminGrades').textContent = t('grades');
  $('lblAdminSeats').textContent = t('maxSeats');
  $('lblAdminActive').textContent = t('courseActive');
  $('lblAdminPhotos').textContent = t('adminPhotos');
  $('btnSaveCourse').textContent = t('saveCourse');
  $('adminRegsHeading').textContent = t('adminRegsHeading');
  $('btnExportCsv').textContent = t('exportExcel');
  $('filterSearch').placeholder = t('searchPlaceholder');
  $('adminUsersHeading').textContent = t('adminUsersHeading');

  $('pwdModalTitle').textContent = t('pwdModalTitle');
  $('lblCurPwd').textContent = t('curPwd');
  $('lblNewPwd').textContent = t('newPwd');
  $('btnSavePwd').textContent = t('save');
  $('btnClosePwd').textContent = t('cancel');

  $('btnInstallApp').textContent = t('installApp');
  $('btnMobileInstall').textContent = t('installApp');
  $('accountModalTitle').textContent = t('accountTab');
  $('btnMobileChangePwd').textContent = `🔑 ${t('pwdModalTitle')}`;
  $('btnMobileLogout').textContent = t('logout');
  $('btnCloseAccount').textContent = t('closeBtn');
  $('iosInstallTitle').textContent = t('iosInstallTitle');
  $('iosInstallSteps').textContent = t('iosInstallSteps');
  $('btnCloseIosInstall').textContent = t('closeBtn');
  $('btnCloseCourseInfo').textContent = t('closeBtn');
  $('btnCiEnroll').textContent = t('enroll');
  $('ciDetailsHeading').textContent = t('additionalInfoTitle');
}

function setAuthMode(mode) {
  state.authMode = mode;
  $('tabLogin').classList.toggle('active', mode === 'login');
  $('tabRegister').classList.toggle('active', mode === 'register');
  $('consentBox').classList.toggle('hidden', mode === 'login');
  $('authConsent').required = mode === 'register';
  $('authPassword').autocomplete = mode === 'login' ? 'current-password' : 'new-password';
  renderStaticTexts();
}

function showTab(tabName) {
  state.tab = tabName;
  $('panelCourses').classList.toggle('hidden', tabName !== 'courses');
  $('panelForm').classList.toggle('hidden', tabName !== 'form');
  $('panelMyRegs').classList.toggle('hidden', tabName !== 'my');
  $('panelAdmin').classList.toggle('hidden', tabName !== 'admin');
  renderNavTabs();
}

function renderNavTabs() {
  if (!state.user) return;
  const myCount = state.registrations.filter((r) => r.parentId === state.user.id && r.status === 'active').length;
  const tabs = [
    { id: 'courses', label: t('tabCourses') },
    { id: 'my', label: `${t('tabMyRegs')}${myCount ? ` (${myCount})` : ''}` }
  ];
  if (state.user.role === 'admin') {
    tabs.push({ id: 'admin', label: t('tabAdmin') });
  }
  $('mainNav').innerHTML = tabs
    .map((item) => `<button type="button" class="nav-tab ${state.tab === item.id ? 'active' : ''}" data-tab="${item.id}">${esc(item.label)}</button>`)
    .join('');

  // Render Fixed Mobile Bottom Navigation Bar
  const mobileItems = [
    { id: 'courses', icon: '🎓', label: t('navCoursesShort') },
    { id: 'my', icon: '📋', label: t('navMyShort'), badge: myCount }
  ];
  if (state.user.role === 'admin') {
    mobileItems.push({ id: 'admin', icon: '⚙️', label: t('navAdminShort') });
  }
  mobileItems.push({ id: 'account', icon: '👤', label: t('accountTab') });

  const bottomNav = $('mobileBottomNav');
  bottomNav.classList.remove('hidden');
  bottomNav.innerHTML = mobileItems
    .map((it) => `
      <button type="button" class="mb-nav-btn ${state.tab === it.id ? 'active' : ''}" data-mobile-tab="${it.id}">
        <span class="mb-ico">${it.icon}</span>
        <span>${esc(it.label)}</span>
        ${it.badge ? `<span class="mb-badge">${it.badge}</span>` : ''}
      </button>
    `)
    .join('');
}

async function refreshAllData() {
  try {
    state.user = await api('/api/me');
    const calls = [api('/api/courses'), api('/api/registrations')];
    if (state.user.role === 'admin') calls.push(api('/api/admin/users'));
    const [courses, regs, users] = await Promise.all(calls);
    state.courses = courses;
    state.registrations = regs;
    state.adminUsers = users || [];
  } catch {
    state.user = null;
    state.courses = [];
    state.registrations = [];
    state.adminUsers = [];
  }
  renderStaticTexts();
  renderAll();
}

function getOwnRegistrations() {
  if (!state.user) return [];
  return state.registrations.filter((r) => r.parentId === state.user.id);
}

function getDistinctChildren(ownRegs) {
  const seen = new Map();
  for (const r of ownRegs) {
    const key = `${r.childName.trim().toLowerCase()}|${r.childClass.trim().toLowerCase()}`;
    if (!seen.has(key)) {
      seen.set(key, {
        parentName: r.parentName,
        phone: r.phone,
        childName: r.childName,
        childClass: r.childClass
      });
    }
  }
  return Array.from(seen.values());
}

function populateCourseSelect(selectedId) {
  const available = state.courses.filter((c) => c.active !== false || c.id === selectedId);
  $('regCourse').innerHTML = available
    .map((c) => `<option value="${esc(c.id)}" ${c.id === selectedId ? 'selected' : ''}>${esc(courseTitle(c))} — ${esc(c.price)} (${t('freePlaces')}: ${c.freeSeats})</option>`)
    .join('');
}

function openEnrollForm(courseId) {
  $('editRegId').value = '';
  $('formTitle').textContent = t('newRegTitle');
  populateCourseSelect(courseId);

  const ownRegs = getOwnRegistrations();
  const children = getDistinctChildren(ownRegs);
  const latest = ownRegs[0] || null;

  if (latest) {
    $('regParentName').value = latest.parentName || '';
    $('regPhone').value = latest.phone || '';
    $('regChildName').value = latest.childName || '';
    $('regChildClass').value = latest.childClass || '';
    $('regNotes').value = '';
    $('autofillBanner').textContent = t('autofilled');
    $('autofillBanner').classList.remove('hidden');

    // Render quick sibling switcher chips
    $('siblingPickerLabel').textContent = t('pickChild');
    $('siblingChips').innerHTML =
      children
        .map(
          (ch, idx) =>
            `<button type="button" class="chip ${idx === 0 ? 'active' : ''}" data-child-idx="${idx}">👤 ${esc(ch.childName)} (${esc(ch.childClass)})</button>`
        )
        .join('') +
      `<button type="button" class="chip" data-child-idx="new">${esc(t('newChildChip'))}</button>`;
    $('siblingPickerWrap').classList.remove('hidden');
  } else {
    $('regParentName').value = '';
    $('regPhone').value = '';
    $('regChildName').value = '';
    $('regChildClass').value = '';
    $('regNotes').value = '';
    $('autofillBanner').classList.add('hidden');
    $('siblingPickerWrap').classList.add('hidden');
  }

  showTab('form');
}

function openEditRegForm(regId) {
  const reg = state.registrations.find((r) => r.id === regId);
  if (!reg) return;
  $('editRegId').value = reg.id;
  $('formTitle').textContent = t('editRegTitle');
  populateCourseSelect(reg.courseId);
  $('regParentName').value = reg.parentName || '';
  $('regPhone').value = reg.phone || '';
  $('regChildName').value = reg.childName || '';
  $('regChildClass').value = reg.childClass || '';
  $('regNotes').value = reg.notes || '';
  $('autofillBanner').classList.add('hidden');
  $('siblingPickerWrap').classList.add('hidden');
  showTab('form');
}

let adminDraftPhotos = [];

function renderAdminPhotoPreviews() {
  const wrap = $('cPhotosPreview');
  if (!adminDraftPhotos.length) {
    wrap.innerHTML = '';
    wrap.classList.add('hidden');
    return;
  }
  wrap.classList.remove('hidden');
  wrap.innerHTML = adminDraftPhotos
    .map(
      (src, idx) => `
      <div class="photo-thumb-item">
        <img src="${src}" alt="Course preview ${idx + 1}" />
        <button type="button" class="photo-remove-btn" data-remove-photo="${idx}" aria-label="Remove">✕</button>
      </div>
    `
    )
    .join('');
}

function compressImageFile(file, maxDim = 1000, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function loadCourseIntoAdminForm(courseId) {
  const c = state.courses.find((x) => x.id === courseId);
  if (!c) return;
  $('editCourseId').value = c.id;
  $('cNameRu').value = c.nameRu || '';
  $('cNameKk').value = c.nameKk || '';
  $('cNameEn').value = c.nameEn || '';
  $('cDescRu').value = c.descRu || '';
  $('cDescKk').value = c.descKk || '';
  $('cDescEn').value = c.descEn || '';
  $('cDetailsRu').value = c.detailsRu || '';
  $('cDetailsKk').value = c.detailsKk || '';
  $('cDetailsEn').value = c.detailsEn || '';
  $('cTeacher').value = c.teacher || '';
  $('cSchedule').value = c.schedule || '';
  $('cPrice').value = c.price || '';
  $('cGrades').value = c.grades || '';
  $('cMaxSeats').value = c.maxSeats || 20;
  $('cActive').checked = c.active !== false;
  adminDraftPhotos = Array.isArray(c.photos) ? [...c.photos] : [];
  $('cPhotosInput').value = '';
  renderAdminPhotoPreviews();
  showTab('admin');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetCourseForm() {
  $('editCourseId').value = '';
  ['cNameRu', 'cNameKk', 'cNameEn', 'cDescRu', 'cDescKk', 'cDescEn', 'cDetailsRu', 'cDetailsKk', 'cDetailsEn', 'cTeacher', 'cSchedule', 'cPrice', 'cGrades'].forEach((id) => {
    $(id).value = '';
  });
  $('cMaxSeats').value = 20;
  $('cActive').checked = true;
  adminDraftPhotos = [];
  $('cPhotosInput').value = '';
  renderAdminPhotoPreviews();
}

let activeInfoCourseId = '';
let activeInfoPhotos = [];
function renderCourseInfoGallery(selectedIdx = 0) {
  const gallery = $('ciGallery');
  if (!activeInfoPhotos.length) {
    gallery.classList.add('hidden');
    return;
  }
  gallery.classList.remove('hidden');
  const idx = Math.max(0, Math.min(activeInfoPhotos.length - 1, selectedIdx));
  $('ciMainPhoto').src = activeInfoPhotos[idx];
  const thumbs = $('ciThumbs');
  if (activeInfoPhotos.length <= 1) {
    thumbs.innerHTML = '';
    thumbs.classList.add('hidden');
  } else {
    thumbs.classList.remove('hidden');
    thumbs.innerHTML = activeInfoPhotos
      .map(
        (src, i) => `
        <button type="button" class="ci-thumb-btn ${i === idx ? 'active' : ''}" data-ci-photo="${i}">
          <img src="${src}" alt="Photo ${i + 1}" />
        </button>
      `
      )
      .join('');
  }
}

function openCourseInfoModal(courseId) {
  const c = state.courses.find((x) => x.id === courseId);
  if (!c) return;
  activeInfoCourseId = c.id;
  activeInfoPhotos = Array.isArray(c.photos) ? c.photos : [];

  $('ciTitle').textContent = courseTitle(c);
  const badge = $('ciSeatsBadge');
  if (c.active === false) {
    badge.className = 'badge badge-warn';
    badge.textContent = t('hidden');
  } else if (c.freeSeats > 0) {
    badge.className = 'badge badge-ok';
    badge.textContent = `${t('freePlaces')}: ${c.freeSeats} / ${c.maxSeats}`;
  } else {
    badge.className = 'badge badge-full';
    badge.textContent = t('full');
  }

  renderCourseInfoGallery(0);

  $('ciMeta').innerHTML = `
    <div><strong>${esc(t('teacher'))}:</strong> ${esc(c.teacher)}</div>
    <div><strong>${esc(t('schedule'))}:</strong> ${esc(c.schedule)}</div>
    ${c.grades ? `<div><strong>${esc(t('grades'))}:</strong> ${esc(c.grades)}</div>` : ''}
    <div><strong>${esc(t('price'))}:</strong> <span class="price-tag">${esc(c.price)}</span></div>
  `;

  const desc = courseDesc(c);
  $('ciDesc').textContent = desc;
  $('ciDesc').classList.toggle('hidden', !desc);

  const details = courseDetails(c);
  $('ciDetailsHeading').textContent = t('additionalInfoTitle');
  $('ciDetailsBody').textContent = details || t('noAdditionalInfo');
  $('ciDetailsWrap').classList.remove('hidden');

  const canEnroll = c.active !== false && c.freeSeats > 0;
  $('btnCiEnroll').classList.toggle('hidden', !canEnroll);
  $('courseInfoModal').classList.remove('hidden');
}

function renderAll() {
  const loggedIn = Boolean(state.user);
  $('authSection').classList.toggle('hidden', loggedIn);
  $('portalSection').classList.toggle('hidden', !loggedIn);
  $('userControls').classList.toggle('hidden', !loggedIn);
  $('mobileBottomNav').classList.toggle('hidden', !loggedIn);
  $('userEmail').textContent = loggedIn ? state.user.email : '';
  $('accountModalEmail').textContent = loggedIn ? state.user.email : '';
  if (!loggedIn) return;

  renderNavTabs();
  showTab(state.tab);
  renderCourses();
  renderMyRegistrations();
  if (state.user.role === 'admin') {
    renderAdminPanel();
  }
}

function renderCourses() {
  const isAdmin = state.user?.role === 'admin';
  $('coursesGrid').innerHTML = state.courses
    .map((c) => {
      const desc = courseDesc(c);
      const seatBadge =
        c.active === false
          ? `<span class="badge badge-warn">${esc(t('hidden'))}</span>`
          : c.freeSeats > 0
          ? `<span class="badge badge-ok">${esc(t('freePlaces'))}: ${c.freeSeats} / ${c.maxSeats}</span>`
          : `<span class="badge badge-full">${esc(t('full'))}</span>`;

      const photos = Array.isArray(c.photos) ? c.photos : [];
      const coverHtml = photos.length
        ? `
          <div class="course-cover-wrap" data-course-info="${esc(c.id)}">
            <img class="course-cover-img" src="${photos[0]}" alt="${esc(courseTitle(c))}" loading="lazy" />
            ${photos.length > 1 ? `<span class="course-photo-count">📷 ${photos.length}</span>` : ''}
          </div>
        `
        : '';

      return `
        <article class="card course-card">
          <div>
            ${coverHtml}
            <div class="course-top">
              <div class="course-title">${esc(courseTitle(c))}</div>
              ${seatBadge}
            </div>
            ${desc ? `<p class="course-desc">${esc(desc)}</p>` : ''}
          </div>

          <div class="course-meta">
            <div><strong>${esc(t('teacher'))}:</strong> ${esc(c.teacher)}</div>
            <div><strong>${esc(t('schedule'))}:</strong> ${esc(c.schedule)}</div>
            ${c.grades ? `<div><strong>${esc(t('grades'))}:</strong> ${esc(c.grades)}</div>` : ''}
          </div>

          <div class="course-footer">
            <div class="price-tag">${esc(c.price)}</div>
            <div class="row-wrap">
              <button type="button" class="btn btn-info-soft btn-sm" data-course-info="${esc(c.id)}">ℹ️ ${esc(t('moreInfo'))}</button>
              ${c.active !== false && c.freeSeats > 0 ? `<button type="button" class="btn btn-primary btn-sm" data-enroll="${esc(c.id)}">${esc(t('enroll'))}</button>` : ''}
              ${isAdmin ? `<button type="button" class="btn btn-outline btn-sm" data-edit-course="${esc(c.id)}">${esc(t('edit'))}</button>` : ''}
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

function renderMyRegistrations() {
  const courseMap = Object.fromEntries(state.courses.map((c) => [c.id, c]));
  const mine = getOwnRegistrations();

  if (!mine.length) {
    $('myRegsList').innerHTML = `<div class="card muted">${esc(t('noRegs'))}</div>`;
    return;
  }

  $('myRegsList').innerHTML = mine
    .map((r) => {
      const c = courseMap[r.courseId];
      const isCancelled = r.status === 'cancelled';
      return `
        <article class="card">
          <div class="course-top">
            <div>
              <div class="course-title">${esc(c ? courseTitle(c) : r.courseId)}</div>
              ${c ? `<div class="muted">${esc(c.schedule)} • ${esc(c.price)}</div>` : ''}
            </div>
            <span class="badge ${isCancelled ? 'badge-full' : 'badge-ok'}">
              ${esc(isCancelled ? t('statusCancelled') : t('statusActive'))}
            </span>
          </div>

          <div class="course-meta" style="margin:12px 0;">
            <div><strong>${esc(t('childName'))}:</strong> ${esc(r.childName)} (${esc(r.childClass)})</div>
            <div><strong>${esc(t('parentName'))}:</strong> ${esc(r.parentName)} • ${esc(r.phone)}</div>
            ${r.notes ? `<div><strong>${esc(t('notes'))}:</strong> ${esc(r.notes)}</div>` : ''}
          </div>

          <div class="row-wrap">
            <button type="button" class="btn btn-outline btn-sm" data-edit-reg="${esc(r.id)}">${esc(t('edit'))}</button>
            ${
              isCancelled
                ? `<button type="button" class="btn btn-success btn-sm" data-restore-reg="${esc(r.id)}">${esc(t('restoreReg'))}</button>`
                : `<button type="button" class="btn btn-danger btn-sm" data-cancel-reg="${esc(r.id)}">${esc(t('cancelReg'))}</button>`
            }
          </div>
        </article>
      `;
    })
    .join('');
}

function renderAdminPanel() {
  const activeCourses = state.courses.filter((c) => c.active !== false);
  const activeRegs = state.registrations.filter((r) => r.status === 'active');
  const totalFree = activeCourses.reduce((sum, c) => sum + c.freeSeats, 0);

  $('adminStats').innerHTML = `
    <div class="stat-card"><div class="stat-val">${activeCourses.length}</div><div class="stat-lbl">${esc(t('statCourses'))}</div></div>
    <div class="stat-card"><div class="stat-val">${activeRegs.length}</div><div class="stat-lbl">${esc(t('statActiveRegs'))}</div></div>
    <div class="stat-card"><div class="stat-val">${state.adminUsers.length}</div><div class="stat-lbl">${esc(t('statParents'))}</div></div>
    <div class="stat-card"><div class="stat-val">${totalFree}</div><div class="stat-lbl">${esc(t('statFreeSeats'))}</div></div>
  `;

  // Filters
  $('filterCourse').innerHTML =
    `<option value="">${esc(t('allCourses'))}</option>` +
    state.courses.map((c) => `<option value="${esc(c.id)}" ${state.filterCourse === c.id ? 'selected' : ''}>${esc(courseTitle(c))}</option>`).join('');

  $('filterStatus').innerHTML = `
    <option value="" ${state.filterStatus === '' ? 'selected' : ''}>${esc(t('allStatuses'))}</option>
    <option value="active" ${state.filterStatus === 'active' ? 'selected' : ''}>${esc(t('statusActive'))}</option>
    <option value="cancelled" ${state.filterStatus === 'cancelled' ? 'selected' : ''}>${esc(t('statusCancelled'))}</option>
  `;

  // Update Export CSV URL to match filters
  const qs = new URLSearchParams();
  if (state.filterCourse) qs.set('courseId', state.filterCourse);
  if (state.filterStatus) qs.set('status', state.filterStatus);
  $('btnExportCsv').href = `./api/export.csv${qs.toString() ? `?${qs.toString()}` : ''}`;

  const courseMap = Object.fromEntries(state.courses.map((c) => [c.id, c]));
  const q = state.filterSearch.trim().toLowerCase();
  const filtered = state.registrations.filter((r) => {
    if (state.filterCourse && r.courseId !== state.filterCourse) return false;
    if (state.filterStatus && r.status !== state.filterStatus) return false;
    if (q) {
      const hay = `${r.childName} ${r.childClass} ${r.parentName} ${r.phone} ${r.parentEmail} ${r.notes}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (!filtered.length) {
    $('adminRegsTableWrap').innerHTML = `<p class="muted">${esc(t('noMatchingRegs'))}</p>`;
  } else {
    $('adminRegsTableWrap').innerHTML = `
      <table>
        <thead>
          <tr>
            <th>${esc(t('colDate'))}</th>
            <th>${esc(t('colCourse'))}</th>
            <th>${esc(t('colChild'))}</th>
            <th>${esc(t('colClass'))}</th>
            <th>${esc(t('colParent'))}</th>
            <th>${esc(t('colPhone'))}</th>
            <th>${esc(t('colStatus'))}</th>
            <th>${esc(t('colActions'))}</th>
          </tr>
        </thead>
        <tbody>
          ${filtered
            .map((r) => {
              const c = courseMap[r.courseId];
              return `
                <tr>
                  <td>${esc((r.createdAt || '').slice(0, 10))}</td>
                  <td>${esc(c ? courseTitle(c) : r.courseId)}</td>
                  <td><strong>${esc(r.childName)}</strong></td>
                  <td>${esc(r.childClass)}</td>
                  <td>${esc(r.parentName)}<br/><span class="muted" style="font-size:12px;">${esc(r.parentEmail)}</span></td>
                  <td>${esc(r.phone)}</td>
                  <td><span class="badge ${r.status === 'active' ? 'badge-ok' : 'badge-full'}">${esc(r.status === 'active' ? t('statusActive') : t('statusCancelled'))}</span></td>
                  <td><button type="button" class="btn btn-outline btn-sm" data-edit-reg="${esc(r.id)}">${esc(t('edit'))}</button></td>
                </tr>
              `;
            })
            .join('')}
        </tbody>
      </table>
      <div class="mobile-cards-list">
        ${filtered
          .map((r) => {
            const c = courseMap[r.courseId];
            return `
              <div class="m-record-card">
                <div class="m-record-top">
                  <strong>${esc(r.childName)} (${esc(r.childClass)})</strong>
                  <span class="badge ${r.status === 'active' ? 'badge-ok' : 'badge-full'}">${esc(r.status === 'active' ? t('statusActive') : t('statusCancelled'))}</span>
                </div>
                <div><strong>${esc(t('colCourse'))}:</strong> ${esc(c ? courseTitle(c) : r.courseId)}</div>
                <div class="muted" style="margin:0;">${esc(r.parentName)} • <a href="tel:${esc(r.phone)}">${esc(r.phone)}</a></div>
                <div class="muted" style="margin:0;font-size:12px;">${esc(r.parentEmail)} • ${esc((r.createdAt || '').slice(0, 10))}</div>
                <div style="margin-top:4px;">
                  <button type="button" class="btn btn-outline btn-sm btn-block" data-edit-reg="${esc(r.id)}">${esc(t('edit'))}</button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  // Parent accounts list
  if (!state.adminUsers.length) {
    $('adminUsersTableWrap').innerHTML = `<p class="muted">—</p>`;
  } else {
    $('adminUsersTableWrap').innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Email</th>
            <th>${esc(t('colParent'))}</th>
            <th>${esc(t('colPhone'))}</th>
            <th>${esc(t('statActiveRegs'))}</th>
            <th>${esc(t('colActions'))}</th>
          </tr>
        </thead>
        <tbody>
          ${state.adminUsers
            .map(
              (u) => `
              <tr>
                <td><strong>${esc(u.email)}</strong></td>
                <td>${esc(u.parentName || '—')}</td>
                <td>${esc(u.phone || '—')}</td>
                <td>${u.activeCount} / ${u.totalCount}</td>
                <td><button type="button" class="btn btn-outline btn-sm" data-reset-user="${esc(u.id)}" data-reset-email="${esc(u.email)}">${esc(t('resetPwd'))}</button></td>
              </tr>
            `
            )
            .join('')}
        </tbody>
      </table>
      <div class="mobile-cards-list">
        ${state.adminUsers
          .map(
            (u) => `
            <div class="m-record-card">
              <div class="m-record-top">
                <strong>${esc(u.parentName || u.email)}</strong>
                <span class="badge badge-ok">${u.activeCount} / ${u.totalCount}</span>
              </div>
              <div class="muted" style="margin:0;">${esc(u.email)}${u.phone ? ` • ${esc(u.phone)}` : ''}</div>
              <button type="button" class="btn btn-outline btn-sm btn-block" data-reset-user="${esc(u.id)}" data-reset-email="${esc(u.email)}">${esc(t('resetPwd'))}</button>
            </div>
          `
          )
          .join('')}
      </div>
    `;
  }
}

// -------------------------------------------------------------
// Event Bindings (No inline handlers — 100% CSP compliant)
// -------------------------------------------------------------
document.querySelectorAll('.lang-switch button').forEach((btn) => {
  btn.addEventListener('click', () => setLang(btn.dataset.lang));
});

$('tabLogin').addEventListener('click', () => setAuthMode('login'));
$('tabRegister').addEventListener('click', () => setAuthMode('register'));

$('authForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  showToast('');
  try {
    const endpoint = state.authMode === 'login' ? '/api/login' : '/api/register';
    await api(endpoint, {
      method: 'POST',
      body: JSON.stringify({
        email: $('authEmail').value,
        password: $('authPassword').value,
        consent: $('authConsent').checked
      })
    });
    $('authPassword').value = '';
    state.tab = 'courses';
    await refreshAllData();
  } catch (err) {
    showToast(err.message, true);
  }
});

$('btnLogout').addEventListener('click', async () => {
  await api('/api/logout', { method: 'POST' }).catch(() => {});
  state.user = null;
  showToast('');
  renderAll();
});

$('mainNav').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-tab]');
  if (btn) showTab(btn.dataset.tab);
});

$('btnBackToCourses').addEventListener('click', () => showTab('courses'));
$('btnCancelForm').addEventListener('click', () => showTab($('editRegId').value ? 'my' : 'courses'));

// Sibling quick-fill chips
$('siblingChips').addEventListener('click', (e) => {
  const chip = e.target.closest('button[data-child-idx]');
  if (!chip) return;
  $('siblingChips').querySelectorAll('.chip').forEach((el) => el.classList.remove('active'));
  chip.classList.add('active');

  const idx = chip.dataset.childIdx;
  if (idx === 'new') {
    $('regChildName').value = '';
    $('regChildClass').value = '';
    $('regChildName').focus();
    return;
  }
  const children = getDistinctChildren(getOwnRegistrations());
  const picked = children[Number(idx)];
  if (picked) {
    $('regParentName').value = picked.parentName;
    $('regPhone').value = picked.phone;
    $('regChildName').value = picked.childName;
    $('regChildClass').value = picked.childClass;
  }
});

$('regForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  showToast('');
  const editId = $('editRegId').value;
  const payload = {
    courseId: $('regCourse').value,
    parentName: $('regParentName').value,
    phone: $('regPhone').value,
    childName: $('regChildName').value,
    childClass: $('regChildClass').value,
    notes: $('regNotes').value
  };
  try {
    await api(editId ? `/api/registrations/${editId}` : '/api/registrations', {
      method: editId ? 'PUT' : 'POST',
      body: JSON.stringify(payload)
    });
    showToast(editId ? t('savedOk') : t('enrolledOk'));
    await refreshAllData();
    showTab(state.user?.role === 'admin' && editId ? 'admin' : 'my');
  } catch (err) {
    showToast(err.message, true);
  }
});

$('courseForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  showToast('');
  const editId = $('editCourseId').value;
  const payload = {
    nameRu: $('cNameRu').value,
    nameKk: $('cNameKk').value,
    nameEn: $('cNameEn').value,
    descRu: $('cDescRu').value,
    descKk: $('cDescKk').value,
    descEn: $('cDescEn').value,
    detailsRu: $('cDetailsRu').value,
    detailsKk: $('cDetailsKk').value,
    detailsEn: $('cDetailsEn').value,
    photos: adminDraftPhotos,
    teacher: $('cTeacher').value,
    schedule: $('cSchedule').value,
    price: $('cPrice').value,
    grades: $('cGrades').value,
    maxSeats: Number($('cMaxSeats').value),
    active: $('cActive').checked
  };
  try {
    await api(editId ? `/api/courses/${editId}` : '/api/courses', {
      method: editId ? 'PUT' : 'POST',
      body: JSON.stringify(payload)
    });
    resetCourseForm();
    showToast(t('savedOk'));
    await refreshAllData();
    showTab('admin');
  } catch (err) {
    showToast(err.message, true);
  }
});

$('btnResetCourseForm').addEventListener('click', resetCourseForm);

$('cPhotosInput').addEventListener('change', async (e) => {
  const files = Array.from(e.target.files || []);
  if (!files.length) return;
  for (const file of files) {
    if (adminDraftPhotos.length >= 6) {
      showToast(t('photosMaxHint'), true);
      break;
    }
    try {
      const dataUrl = await compressImageFile(file);
      adminDraftPhotos.push(dataUrl);
    } catch {}
  }
  $('cPhotosInput').value = '';
  renderAdminPhotoPreviews();
});

$('cPhotosPreview').addEventListener('click', (e) => {
  const rmBtn = e.target.closest('button[data-remove-photo]');
  if (!rmBtn) return;
  adminDraftPhotos.splice(Number(rmBtn.dataset.removePhoto), 1);
  renderAdminPhotoPreviews();
});

$('ciThumbs').addEventListener('click', (e) => {
  const thumbBtn = e.target.closest('button[data-ci-photo]');
  if (!thumbBtn) return;
  renderCourseInfoGallery(Number(thumbBtn.dataset.ciPhoto));
});

// Delegated click handlers for dynamic buttons
document.body.addEventListener('click', async (e) => {
  const infoTrigger = e.target.closest('[data-course-info]');
  if (infoTrigger) {
    openCourseInfoModal(infoTrigger.dataset.courseInfo);
    return;
  }

  const enrollBtn = e.target.closest('button[data-enroll]');
  if (enrollBtn) {
    openEnrollForm(enrollBtn.dataset.enroll);
    return;
  }

  const editCourseBtn = e.target.closest('button[data-edit-course]');
  if (editCourseBtn) {
    loadCourseIntoAdminForm(editCourseBtn.dataset.editCourse);
    return;
  }

  const editRegBtn = e.target.closest('button[data-edit-reg]');
  if (editRegBtn) {
    openEditRegForm(editRegBtn.dataset.editReg);
    return;
  }

  const cancelBtn = e.target.closest('button[data-cancel-reg]');
  if (cancelBtn) {
    if (!window.confirm(t('confirmCancel'))) return;
    try {
      await api(`/api/registrations/${cancelBtn.dataset.cancelReg}`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'cancelled' })
      });
      showToast(t('cancelledOk'));
      await refreshAllData();
    } catch (err) {
      showToast(err.message, true);
    }
    return;
  }

  const restoreBtn = e.target.closest('button[data-restore-reg]');
  if (restoreBtn) {
    try {
      await api(`/api/registrations/${restoreBtn.dataset.restoreReg}`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'active' })
      });
      showToast(t('savedOk'));
      await refreshAllData();
    } catch (err) {
      showToast(err.message, true);
    }
    return;
  }

  const resetUserBtn = e.target.closest('button[data-reset-user]');
  if (resetUserBtn) {
    const email = resetUserBtn.dataset.resetEmail;
    const tempPwd = window.prompt(`${t('resetPwdPrompt')} (${email})`);
    if (!tempPwd) return;
    try {
      await api(`/api/admin/users/${resetUserBtn.dataset.resetUser}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ newPassword: tempPwd })
      });
      showToast(t('resetPwdDone'));
    } catch (err) {
      showToast(err.message, true);
    }
  }
});

$('filterCourse').addEventListener('change', (e) => {
  state.filterCourse = e.target.value;
  renderAdminPanel();
});
$('filterStatus').addEventListener('change', (e) => {
  state.filterStatus = e.target.value;
  renderAdminPanel();
});
$('filterSearch').addEventListener('input', (e) => {
  state.filterSearch = e.target.value;
  renderAdminPanel();
});

// Change password modal
$('btnChangePwd').addEventListener('click', () => {
  $('curPwd').value = '';
  $('newPwd').value = '';
  $('pwdModal').classList.remove('hidden');
});
$('btnClosePwd').addEventListener('click', () => $('pwdModal').classList.add('hidden'));
$('pwdForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/change-password', {
      method: 'POST',
      body: JSON.stringify({
        currentPassword: $('curPwd').value,
        newPassword: $('newPwd').value
      })
    });
    $('pwdModal').classList.add('hidden');
    showToast(t('pwdChanged'));
  } catch (err) {
    showToast(err.message, true);
  }
});

// Mobile bottom nav + account modal + PWA install prompt
$('mobileBottomNav').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-mobile-tab]');
  if (!btn) return;
  const tab = btn.dataset.mobileTab;
  if (tab === 'account') {
    $('accountModal').classList.remove('hidden');
    return;
  }
  showTab(tab);
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

$('btnCloseAccount').addEventListener('click', () => $('accountModal').classList.add('hidden'));
$('btnMobileChangePwd').addEventListener('click', () => {
  $('accountModal').classList.add('hidden');
  $('curPwd').value = '';
  $('newPwd').value = '';
  $('pwdModal').classList.remove('hidden');
});
$('btnMobileLogout').addEventListener('click', () => {
  $('accountModal').classList.add('hidden');
  $('btnLogout').click();
});

// PWA Service Worker + Install Banner (Android native prompt + iOS Safari guide)
let deferredInstallPrompt = null;
const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);

function showInstallButtons(visible) {
  $('btnInstallApp').classList.toggle('hidden', !visible);
  $('btnMobileInstall').classList.toggle('hidden', !visible);
}

if (!isStandalone && isIos) {
  showInstallButtons(true);
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (!isStandalone) showInstallButtons(true);
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  showInstallButtons(false);
});

async function handleInstallClick() {
  $('accountModal').classList.add('hidden');
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice.catch(() => {});
    deferredInstallPrompt = null;
    showInstallButtons(false);
  } else if (isIos) {
    $('iosInstallModal').classList.remove('hidden');
  }
}

$('btnInstallApp').addEventListener('click', handleInstallClick);
$('btnMobileInstall').addEventListener('click', handleInstallClick);
$('btnCloseIosInstall').addEventListener('click', () => $('iosInstallModal').classList.add('hidden'));
$('btnCloseCourseInfo').addEventListener('click', () => $('courseInfoModal').classList.add('hidden'));
$('courseInfoModal').addEventListener('click', (e) => {
  if (e.target === $('courseInfoModal')) $('courseInfoModal').classList.add('hidden');
});
$('btnCiEnroll').addEventListener('click', () => {
  $('courseInfoModal').classList.add('hidden');
  if (activeInfoCourseId) openEnrollForm(activeInfoCourseId);
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// Initial Boot
renderStaticTexts();
refreshAllData();
