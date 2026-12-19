'use strict';

const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// Load simple .env file if present (no extra dependency needed)
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const envLines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const rawLine of envLines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx > 0) {
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

const app = express();
const PORT = Number(process.env.PORT) || 5003;
const IS_PROD = process.env.NODE_ENV === 'production';
const SCHOOL_NAME = process.env.SCHOOL_NAME || 'Ardingly School Astana';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@school.edu.kz').trim().toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'SchoolAdmin!2026';

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

app.disable('x-powered-by');
app.set('trust proxy', 1);

// -------------------------------------------------------------
// Security Headers
// -------------------------------------------------------------
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
  );
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// -------------------------------------------------------------
// Simple Sliding-Window Rate Limiter (protects against brute-force)
// -------------------------------------------------------------
const rateBuckets = new Map();
function createRateLimiter({ name, windowMs, max, keyFn, message }) {
  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const key = `${name}:${keyFn ? keyFn(req, ip) : ip}`;
    const now = Date.now();
    const list = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (list.length >= max) {
      return res.status(429).json({ error: message || 'Too many requests. Please try again later.' });
    }
    list.push(now);
    rateBuckets.set(key, list);
    next();
  };
}

const authIpLimiter = createRateLimiter({
  name: 'auth-ip',
  windowMs: 15 * 60 * 1000,
  max: 120, // generous for shared school Wi-Fi NAT
  message: 'Too many requests from this network. Please wait a few minutes.'
});

const authAccountLimiter = createRateLimiter({
  name: 'auth-account',
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyFn: (req, ip) => `${ip}:${String(req.body?.email || '').trim().toLowerCase()}`,
  message: 'Too many login attempts for this email. Please wait 15 minutes.'
});

// -------------------------------------------------------------
// Password Hashing (Node built-in scrypt + random salt)
// -------------------------------------------------------------
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = String(stored || '').split(':');
  if (!salt || !hash) return false;
  try {
    const candidate = crypto.scryptSync(password, salt, 64);
    const saved = Buffer.from(hash, 'hex');
    return candidate.length === saved.length && crypto.timingSafeEqual(candidate, saved);
  } catch {
    return false;
  }
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token || '')).digest('hex');
}

function clampStr(val, max = 200) {
  if (val === undefined || val === null) return '';
  return String(val).trim().slice(0, max);
}

function sanitizePhotos(input, maxCount = 6) {
  if (!Array.isArray(input)) return [];
  const out = [];
  for (const item of input) {
    if (out.length >= maxCount) break;
    if (typeof item === 'string' && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(item) && item.length <= 1_500_000) {
      out.push(item);
    }
  }
  return out;
}

// -------------------------------------------------------------
// Atomic JSON Database (zero compilation, 1-file backup)
// -------------------------------------------------------------
const DEFAULT_COURSES = [
  {
    id: 'course-robotics',
    nameRu: 'Робототехника и LEGO Engineering',
    nameKk: 'Робототехника және LEGO Engineering',
    nameEn: 'Robotics & LEGO Engineering',
    descRu: 'Сборка и программирование роботов, основы инженерии и логики.',
    descKk: 'Роботтарды құрастыру және бағдарламалау, инженерия негіздері.',
    descEn: 'Building and programming robots, engineering fundamentals and logic.',
    teacher: 'Алимов Данияр Серикович',
    schedule: 'Вт / Чт • 15:30–16:30',
    grades: '1–6',
    price: '18 000 ₸ / мес',
    maxSeats: 16,
    active: true
  },
  {
    id: 'course-chess',
    nameRu: 'Шахматный клуб',
    nameKk: 'Шахмат клубы',
    nameEn: 'Chess Club',
    descRu: 'Развитие стратегического мышления, подготовка к школьным и городским турнирам.',
    descKk: 'Стратегиялық ойлауды дамыту, мектеп және қалалық турнирлерге дайындық.',
    descEn: 'Strategic thinking and preparation for school and city tournaments.',
    teacher: 'Серікбаева Айжан Маратовна',
    schedule: 'Пн / Ср • 15:00–16:00',
    grades: '1–9',
    price: '12 000 ₸ / мес',
    maxSeats: 20,
    active: true
  },
  {
    id: 'course-art',
    nameRu: 'Арт-студия и живопись',
    nameKk: 'Арт-студия және кескіндеме',
    nameEn: 'Art Studio & Painting',
    descRu: 'Акварель, гуашь, скетчинг и творческие проекты для детей.',
    descKk: 'Акварель, гуашь, скетчинг және балаларға арналған шығармашылық жобалар.',
    descEn: 'Watercolor, gouache, sketching, and creative studio projects.',
    teacher: 'Иванова Елена Викторовна',
    schedule: 'Вт / Пт • 15:15–16:30',
    grades: '1–7',
    price: '14 000 ₸ / мес',
    maxSeats: 15,
    active: true
  },
  {
    id: 'course-debate',
    nameRu: 'Английский разговорный и дебаты',
    nameKk: 'Ағылшын тілі және дебат клубы',
    nameEn: 'English Speaking & Debate',
    descRu: 'Практика уверенной речи, публичные выступления и командные дебаты.',
    descKk: 'Еркін сөйлеу тәжірибесі, көпшілік алдында сөйлеу және командалық дебаттар.',
    descEn: 'Confident speaking practice, public speaking, and team debates.',
    teacher: 'Ms. Sarah Collins',
    schedule: 'Пн / Чт • 16:00–17:00',
    grades: '4–11',
    price: '16 000 ₸ / мес',
    maxSeats: 14,
    active: true
  },
  {
    id: 'course-football',
    nameRu: 'Школьная секция футбола',
    nameKk: 'Мектеп футбол секциясы',
    nameEn: 'School Football Team',
    descRu: 'Командные тренировки, техника владения мячом и физическая подготовка.',
    descKk: 'Командалық жаттығулар, допты меңгеру техникасы және дене шынықтыру.',
    descEn: 'Team drills, ball control technique, and athletic conditioning.',
    teacher: 'Нурланов Арман Кайратович',
    schedule: 'Ср / Пт • 16:00–17:15',
    grades: '2–8',
    price: '15 000 ₸ / мес',
    maxSeats: 22,
    active: true
  },
  {
    id: 'course-coding',
    nameRu: 'Программирование (Scratch и Python)',
    nameKk: 'Бағдарламалау (Scratch және Python)',
    nameEn: 'Coding Lab (Scratch & Python)',
    descRu: 'Создание первых игр, сайтов и проектов на Python.',
    descKk: 'Алғашқы ойындарды, сайттарды және Python жобаларын жасау.',
    descEn: 'Build your first games, websites, and Python projects.',
    teacher: 'Касымов Тимур Олегович',
    schedule: 'Ср / Пт • 15:30–16:45',
    grades: '3–9',
    price: '20 000 ₸ / мес',
    maxSeats: 16,
    active: true
  }
];

let dbCache = null;

function loadDb() {
  if (dbCache) return dbCache;
  if (!fs.existsSync(DB_FILE)) {
    dbCache = {
      users: [
        {
          id: 'admin-1',
          email: ADMIN_EMAIL,
          passwordHash: hashPassword(ADMIN_PASSWORD),
          role: 'admin',
          consentAt: new Date().toISOString(),
          createdAt: new Date().toISOString()
        }
      ],
      sessions: [],
      courses: DEFAULT_COURSES,
      registrations: []
    };
    saveDb(dbCache);
    return dbCache;
  }
  const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  if (!Array.isArray(parsed.users)) parsed.users = [];
  if (!Array.isArray(parsed.sessions)) parsed.sessions = [];
  if (!Array.isArray(parsed.courses)) parsed.courses = [];
  if (!Array.isArray(parsed.registrations)) parsed.registrations = [];
  dbCache = parsed;
  return dbCache;
}

function saveDb(db) {
  dbCache = db;
  const tmp = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, DB_FILE);
}

// -------------------------------------------------------------
// Cookie Sessions (persisted as SHA-256 hashes)
// -------------------------------------------------------------
const SESSION_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return out;
}

function setSessionCookie(req, res, token) {
  const isHttps = IS_PROD || req.secure || req.headers['x-forwarded-proto'] === 'https';
  const secureFlag = isHttps ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `club_sid=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(SESSION_MS / 1000)}${secureFlag}`
  );
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', 'club_sid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
}

function createSession(db, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  // Prune expired sessions occasionally
  db.sessions = db.sessions.filter((s) => s.expiresAt > now);
  db.sessions.push({
    tokenHash: hashToken(token),
    userId,
    createdAt: now,
    expiresAt: now + SESSION_MS
  });
  saveDb(db);
  return token;
}

function getCurrentUser(req, db) {
  const token = parseCookies(req).club_sid;
  if (!token) return null;
  const tHash = hashToken(token);
  const now = Date.now();
  const sess = db.sessions.find((s) => s.tokenHash === tHash && s.expiresAt > now);
  if (!sess) return null;
  return db.users.find((u) => u.id === sess.userId) || null;
}

function requireAuth(req, res) {
  const db = loadDb();
  const user = getCurrentUser(req, db);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return null;
  }
  return { db, user };
}

function requireAdmin(req, res) {
  const ctx = requireAuth(req, res);
  if (!ctx) return null;
  if (ctx.user.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required' });
    return null;
  }
  return ctx;
}

function countTakenSeats(db, courseId, excludeRegId = null) {
  return db.registrations.filter(
    (r) => r.courseId === courseId && r.status === 'active' && r.id !== excludeRegId
  ).length;
}

function formatCourse(db, c) {
  const takenSeats = countTakenSeats(db, c.id);
  const maxSeats = Math.max(1, Number(c.maxSeats) || 15);
  return {
    ...c,
    photos: Array.isArray(c.photos) ? c.photos : [],
    maxSeats,
    takenSeats,
    freeSeats: Math.max(0, maxSeats - takenSeats)
  };
}

// -------------------------------------------------------------
// Public Health & Meta
// -------------------------------------------------------------
app.get('/api/health', (req, res) => {
  const db = loadDb();
  res.json({
    status: 'ok',
    schoolName: SCHOOL_NAME,
    coursesCount: db.courses.filter((c) => c.active !== false).length,
    timestamp: new Date().toISOString()
  });
});

// -------------------------------------------------------------
// Auth API
// -------------------------------------------------------------
app.post('/api/register', authIpLimiter, authAccountLimiter, (req, res) => {
  const email = clampStr(req.body?.email, 120).toLowerCase();
  const password = String(req.body?.password || '');
  const consent = Boolean(req.body?.consent);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (password.length < 8 || password.length > 128) {
    return res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
  }
  if (!consent) {
    return res.status(400).json({ error: 'Parental consent for personal data processing is required.' });
  }

  const db = loadDb();
  if (db.users.some((u) => u.email === email)) {
    return res.status(400).json({ error: 'An account with this email already exists.' });
  }

  const now = new Date().toISOString();
  const user = {
    id: `parent-${Date.now()}-${crypto.randomInt(100, 999)}`,
    email,
    passwordHash: hashPassword(password),
    role: 'parent',
    consentAt: now,
    createdAt: now
  };
  db.users.push(user);
  const token = createSession(db, user.id);
  setSessionCookie(req, res, token);

  res.status(201).json({
    id: user.id,
    email: user.email,
    role: user.role,
    schoolName: SCHOOL_NAME
  });
});

app.post('/api/login', authIpLimiter, authAccountLimiter, (req, res) => {
  const email = clampStr(req.body?.email, 120).toLowerCase();
  const password = String(req.body?.password || '');

  const db = loadDb();
  const user = db.users.find((u) => u.email === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }

  const token = createSession(db, user.id);
  setSessionCookie(req, res, token);

  res.json({
    id: user.id,
    email: user.email,
    role: user.role,
    schoolName: SCHOOL_NAME
  });
});

app.post('/api/logout', (req, res) => {
  const db = loadDb();
  const token = parseCookies(req).club_sid;
  if (token) {
    const tHash = hashToken(token);
    db.sessions = db.sessions.filter((s) => s.tokenHash !== tHash);
    saveDb(db);
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/me', (req, res) => {
  const db = loadDb();
  const user = getCurrentUser(req, db);
  if (!user) return res.status(401).json({ error: 'Not logged in' });
  res.json({
    id: user.id,
    email: user.email,
    role: user.role,
    schoolName: SCHOOL_NAME
  });
});

app.post('/api/change-password', authIpLimiter, (req, res) => {
  const ctx = requireAuth(req, res);
  if (!ctx) return;
  const { db, user } = ctx;
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');

  if (!verifyPassword(currentPassword, user.passwordHash)) {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }
  if (newPassword.length < 8 || newPassword.length > 128) {
    return res.status(400).json({ error: 'New password must be at least 8 characters.' });
  }

  user.passwordHash = hashPassword(newPassword);
  // Revoke other sessions for this user
  const curToken = parseCookies(req).club_sid;
  const curHash = curToken ? hashToken(curToken) : '';
  db.sessions = db.sessions.filter((s) => s.userId !== user.id || s.tokenHash === curHash);
  saveDb(db);

  res.json({ ok: true });
});

// -------------------------------------------------------------
// Courses API
// -------------------------------------------------------------
app.get('/api/courses', (req, res) => {
  const ctx = requireAuth(req, res);
  if (!ctx) return;
  const { db, user } = ctx;

  const list = db.courses
    .filter((c) => user.role === 'admin' || c.active !== false)
    .map((c) => formatCourse(db, c));

  res.json(list);
});

app.post('/api/courses', (req, res) => {
  const ctx = requireAdmin(req, res);
  if (!ctx) return;
  const { db } = ctx;
  const b = req.body || {};

  const nameRu = clampStr(b.nameRu, 140);
  if (!nameRu) return res.status(400).json({ error: 'Course name (Russian) is required.' });

  const course = {
    id: `course-${Date.now()}-${crypto.randomInt(100, 999)}`,
    nameRu,
    nameKk: clampStr(b.nameKk, 140) || nameRu,
    nameEn: clampStr(b.nameEn, 140) || nameRu,
    descRu: clampStr(b.descRu, 400),
    descKk: clampStr(b.descKk, 400),
    descEn: clampStr(b.descEn, 400),
    detailsRu: clampStr(b.detailsRu, 4000),
    detailsKk: clampStr(b.detailsKk, 4000),
    detailsEn: clampStr(b.detailsEn, 4000),
    photos: sanitizePhotos(b.photos, 6),
    teacher: clampStr(b.teacher, 120),
    schedule: clampStr(b.schedule, 120),
    grades: clampStr(b.grades, 40),
    price: clampStr(b.price, 60),
    maxSeats: Math.max(1, Math.min(500, Number(b.maxSeats) || 15)),
    active: b.active !== false,
    createdAt: new Date().toISOString()
  };

  db.courses.push(course);
  saveDb(db);
  res.status(201).json(formatCourse(db, course));
});

app.put('/api/courses/:id', (req, res) => {
  const ctx = requireAdmin(req, res);
  if (!ctx) return;
  const { db } = ctx;
  const course = db.courses.find((c) => c.id === req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found.' });

  const b = req.body || {};
  if (b.nameRu !== undefined) course.nameRu = clampStr(b.nameRu, 140);
  if (b.nameKk !== undefined) course.nameKk = clampStr(b.nameKk, 140);
  if (b.nameEn !== undefined) course.nameEn = clampStr(b.nameEn, 140);
  if (b.descRu !== undefined) course.descRu = clampStr(b.descRu, 400);
  if (b.descKk !== undefined) course.descKk = clampStr(b.descKk, 400);
  if (b.descEn !== undefined) course.descEn = clampStr(b.descEn, 400);
  if (b.detailsRu !== undefined) course.detailsRu = clampStr(b.detailsRu, 4000);
  if (b.detailsKk !== undefined) course.detailsKk = clampStr(b.detailsKk, 4000);
  if (b.detailsEn !== undefined) course.detailsEn = clampStr(b.detailsEn, 4000);
  if (b.photos !== undefined) course.photos = sanitizePhotos(b.photos, 6);
  if (b.teacher !== undefined) course.teacher = clampStr(b.teacher, 120);
  if (b.schedule !== undefined) course.schedule = clampStr(b.schedule, 120);
  if (b.grades !== undefined) course.grades = clampStr(b.grades, 40);
  if (b.price !== undefined) course.price = clampStr(b.price, 60);
  if (b.maxSeats !== undefined) course.maxSeats = Math.max(1, Math.min(500, Number(b.maxSeats) || 15));
  if (b.active !== undefined) course.active = Boolean(b.active);
  course.updatedAt = new Date().toISOString();

  saveDb(db);
  res.json(formatCourse(db, course));
});

// -------------------------------------------------------------
// Registrations API (strict per-parent isolation + autofill profile)
// -------------------------------------------------------------
app.get('/api/registrations', (req, res) => {
  const ctx = requireAuth(req, res);
  if (!ctx) return;
  const { db, user } = ctx;

  // Strict privacy: parents ONLY ever receive their own registrations
  const rows = user.role === 'admin'
    ? db.registrations
    : db.registrations.filter((r) => r.parentId === user.id);

  res.json(rows.slice().reverse());
});

app.post('/api/registrations', (req, res) => {
  const ctx = requireAuth(req, res);
  if (!ctx) return;
  const { db, user } = ctx;
  const b = req.body || {};

  const course = db.courses.find((c) => c.id === b.courseId && c.active !== false);
  if (!course) return res.status(404).json({ error: 'Selected course is not available.' });

  const parentName = clampStr(b.parentName, 120);
  const phone = clampStr(b.phone, 40);
  const childName = clampStr(b.childName, 120);
  const childClass = clampStr(b.childClass, 30);
  const notes = clampStr(b.notes, 300);

  if (!parentName || !phone || !childName || !childClass) {
    return res.status(400).json({ error: 'Please fill in all required fields.' });
  }

  // Prevent accidentally enrolling the exact same child twice in the same active course
  const duplicate = db.registrations.find(
    (r) =>
      r.parentId === user.id &&
      r.courseId === course.id &&
      r.status === 'active' &&
      r.childName.toLowerCase() === childName.toLowerCase()
  );
  if (duplicate) {
    return res.status(400).json({ error: 'This child is already registered for this course.' });
  }

  const taken = countTakenSeats(db, course.id);
  if (taken >= Number(course.maxSeats)) {
    return res.status(400).json({ error: 'Sorry, no free places left in this course.' });
  }

  const now = new Date().toISOString();
  const reg = {
    id: `reg-${Date.now()}-${crypto.randomInt(100, 999)}`,
    parentId: user.id,
    parentEmail: user.email,
    courseId: course.id,
    parentName,
    phone,
    childName,
    childClass,
    notes,
    status: 'active',
    createdAt: now,
    updatedAt: now
  };

  db.registrations.push(reg);
  saveDb(db);
  res.status(201).json(reg);
});

app.put('/api/registrations/:id', (req, res) => {
  const ctx = requireAuth(req, res);
  if (!ctx) return;
  const { db, user } = ctx;

  const reg = db.registrations.find((r) => r.id === req.params.id);
  if (!reg) return res.status(404).json({ error: 'Registration not found.' });

  // Strict privacy: parents may ONLY modify their own registrations
  if (user.role !== 'admin' && reg.parentId !== user.id) {
    return res.status(403).json({ error: 'Access denied.' });
  }

  const b = req.body || {};
  const targetCourseId = b.courseId ? String(b.courseId) : reg.courseId;
  const targetStatus = (b.status === 'cancelled' || b.status === 'active') ? b.status : reg.status;
  const targetChildName = b.childName !== undefined ? clampStr(b.childName, 120) : reg.childName;

  if (targetStatus === 'active') {
    const course = db.courses.find((c) => c.id === targetCourseId && (user.role === 'admin' || c.active !== false));
    if (!course) return res.status(404).json({ error: 'Selected course is not available.' });

    const taken = countTakenSeats(db, course.id, reg.id);
    if (taken >= Number(course.maxSeats)) {
      return res.status(400).json({ error: 'Sorry, no free places left in this course.' });
    }

    const dup = db.registrations.find(
      (r) =>
        r.id !== reg.id &&
        r.parentId === reg.parentId &&
        r.courseId === course.id &&
        r.status === 'active' &&
        r.childName.toLowerCase() === targetChildName.toLowerCase()
    );
    if (dup) {
      return res.status(400).json({ error: 'This child is already registered for this course.' });
    }
  }

  reg.courseId = targetCourseId;
  reg.status = targetStatus;
  if (b.parentName !== undefined) reg.parentName = clampStr(b.parentName, 120);
  if (b.phone !== undefined) reg.phone = clampStr(b.phone, 40);
  reg.childName = targetChildName;
  if (b.childClass !== undefined) reg.childClass = clampStr(b.childClass, 30);
  if (b.notes !== undefined) reg.notes = clampStr(b.notes, 300);
  reg.updatedAt = new Date().toISOString();

  saveDb(db);
  res.json(reg);
});

// -------------------------------------------------------------
// Admin Parent Account Management & Password Reset
// -------------------------------------------------------------
app.get('/api/admin/users', (req, res) => {
  const ctx = requireAdmin(req, res);
  if (!ctx) return;
  const { db } = ctx;

  const list = db.users
    .filter((u) => u.role !== 'admin')
    .map((u) => {
      const myRegs = db.registrations.filter((r) => r.parentId === u.id);
      const latest = myRegs[myRegs.length - 1];
      return {
        id: u.id,
        email: u.email,
        parentName: latest?.parentName || '',
        phone: latest?.phone || '',
        activeCount: myRegs.filter((r) => r.status === 'active').length,
        totalCount: myRegs.length,
        consentAt: u.consentAt || '',
        createdAt: u.createdAt
      };
    })
    .reverse();

  res.json(list);
});

app.post('/api/admin/users/:id/reset-password', (req, res) => {
  const ctx = requireAdmin(req, res);
  if (!ctx) return;
  const { db } = ctx;

  const target = db.users.find((u) => u.id === req.params.id && u.role !== 'admin');
  if (!target) return res.status(404).json({ error: 'Parent account not found.' });

  const newPassword = String(req.body?.newPassword || '');
  if (newPassword.length < 8 || newPassword.length > 128) {
    return res.status(400).json({ error: 'Temporary password must be at least 8 characters.' });
  }

  target.passwordHash = hashPassword(newPassword);
  db.sessions = db.sessions.filter((s) => s.userId !== target.id);
  saveDb(db);
  res.json({ ok: true, email: target.email });
});

// -------------------------------------------------------------
// Admin Excel Export (.csv with UTF-8 BOM + Formula Protection)
// -------------------------------------------------------------
function csvCell(val) {
  let s = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

app.get('/api/export.csv', (req, res) => {
  const ctx = requireAdmin(req, res);
  if (!ctx) return;
  const { db } = ctx;

  const filterCourse = clampStr(req.query.courseId, 80);
  const filterStatus = clampStr(req.query.status, 20);
  const courseMap = Object.fromEntries(db.courses.map((c) => [c.id, c]));

  const rows = db.registrations.filter((r) => {
    if (filterCourse && r.courseId !== filterCourse) return false;
    if (filterStatus && r.status !== filterStatus) return false;
    return true;
  });

  const header = [
    'Дата / Date',
    'Статус / Status',
    'Кружок / Course',
    'Преподаватель / Teacher',
    'Расписание / Schedule',
    'Цена / Price',
    'ФИО ребёнка / Child Name',
    'Класс / Class',
    'ФИО родителя / Parent Name',
    'Телефон / Phone',
    'Email',
    'Комментарий / Notes'
  ];

  const lines = [header.map(csvCell).join(';')];
  for (const r of rows) {
    const c = courseMap[r.courseId] || {};
    lines.push([
      (r.createdAt || '').slice(0, 10),
      r.status === 'active' ? 'Активна / Active' : 'Отменена / Cancelled',
      c.nameRu || r.courseId,
      c.teacher || '',
      c.schedule || '',
      c.price || '',
      r.childName,
      r.childClass,
      r.parentName,
      r.phone,
      r.parentEmail,
      r.notes || ''
    ].map(csvCell).join(';'));
  }

  const stamp = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="clubs-registrations-${stamp}.csv"`);
  res.send('\uFEFF' + lines.join('\r\n'));
});

// Fallback to index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  loadDb();
  console.log(`✅ School Clubs Portal running on http://localhost:${PORT}`);
  console.log(`   Admin email: ${ADMIN_EMAIL}`);
});
