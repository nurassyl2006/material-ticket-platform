'use strict';

const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// Load simple .env file if present
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq > 0) {
      const k = line.slice(0, eq).trim();
      let v = line.slice(eq + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

const app = express();
const PORT = Number(process.env.PORT) || 5004;
const IS_PROD = process.env.NODE_ENV === 'production';
const SCHOOL_NAME = process.env.SCHOOL_NAME || 'Ardingly School Astana';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@school.edu.kz').trim().toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'VisitorAdmin!2026';
const RECEPTION_EMAIL = (process.env.RECEPTION_EMAIL || 'reception@school.edu.kz').trim().toLowerCase();
const RECEPTION_PASSWORD = process.env.RECEPTION_PASSWORD || 'Reception!2026';

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

app.disable('x-powered-by');
app.set('trust proxy', 1);

// Security Headers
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

app.use(express.json({ limit: '512kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// -------------------------------------------------------------
// Rate Limiters
// -------------------------------------------------------------
const rateBuckets = new Map();
function createLimiter({ name, windowMs, max, keyFn, message }) {
  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const key = `${name}:${keyFn ? keyFn(req, ip) : ip}`;
    const now = Date.now();
    const list = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (list.length >= max) {
      return res.status(429).json({ error: message || 'Too many requests. Please try again shortly.' });
    }
    list.push(now);
    rateBuckets.set(key, list);
    next();
  };
}

const staffLoginLimiter = createLimiter({
  name: 'staff-login',
  windowMs: 15 * 60 * 1000,
  max: 20,
  keyFn: (req, ip) => `${ip}:${String(req.body?.email || '').trim().toLowerCase()}`,
  message: 'Too many login attempts. Please wait 15 minutes.'
});

const guestCheckinLimiter = createLimiter({
  name: 'guest-checkin',
  windowMs: 10 * 60 * 1000,
  max: 60, // generous for a shared reception tablet
  message: 'Too many check-in submissions. Please ask reception for help.'
});

const autofillLimiter = createLimiter({
  name: 'guest-autofill',
  windowMs: 10 * 60 * 1000,
  max: 40,
  message: 'Too many lookup attempts. Please enter your details manually.'
});

// -------------------------------------------------------------
// Crypto & Helpers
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

function normalizePhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  // Normalize Kazakhstan 87... and +77... to 77...
  if (digits.length === 11 && digits.startsWith('8')) {
    return '7' + digits.slice(1);
  }
  return digits;
}

// -------------------------------------------------------------
// Default School Departments
// -------------------------------------------------------------
const DEFAULT_DEPARTMENTS = [
  { id: 'admissions', nameRu: 'Приёмная комиссия (Admissions)', nameKk: 'Қабылдау комиссиясы (Admissions)', nameEn: 'Admissions Office' },
  { id: 'directorate', nameRu: 'Дирекция / Администрация', nameKk: 'Дирекция / Әкімшілік', nameEn: 'Directorate / Administration' },
  { id: 'academic', nameRu: 'Учебная часть / Учителя', nameKk: 'Оқу бөлімі / Мұғалімдер', nameEn: 'Academic Office / Teachers' },
  { id: 'finance', nameRu: 'Бухгалтерия / Финансы', nameKk: 'Бухгалтерия / Қаржы', nameEn: 'Finance & Accounting' },
  { id: 'hr', nameRu: 'Отдел кадров (HR)', nameKk: 'Кадр бөлімі (HR)', nameEn: 'Human Resources (HR)' },
  { id: 'it', nameRu: 'IT-отдел', nameKk: 'IT бөлімі', nameEn: 'IT Department' },
  { id: 'facilities', nameRu: 'Хозяйственный отдел (АХЧ)', nameKk: 'Шаруашылық бөлімі (АХЧ)', nameEn: 'Facilities & Operations' },
  { id: 'medical', nameRu: 'Медпункт / Психолог', nameKk: 'Медпункт / Психолог', nameEn: 'Medical / Counselor' },
  { id: 'library', nameRu: 'Библиотека', nameKk: 'Кітапхана', nameEn: 'Library' },
  { id: 'other', nameRu: 'Другое / Мероприятие', nameKk: 'Басқа / Іс-шара', nameEn: 'Other / School Event' }
];

// -------------------------------------------------------------
// Atomic JSON Database
// -------------------------------------------------------------
let dbCache = null;

function loadDb() {
  if (dbCache) return dbCache;
  if (!fs.existsSync(DB_FILE)) {
    const now = new Date().toISOString();
    dbCache = {
      nextVisitSeq: 1,
      staff: [
        {
          id: 'staff-admin',
          name: 'School Admin',
          email: ADMIN_EMAIL,
          role: 'admin',
          department: 'all',
          passwordHash: hashPassword(ADMIN_PASSWORD),
          createdAt: now
        },
        {
          id: 'staff-reception',
          name: 'Registration Office',
          email: RECEPTION_EMAIL,
          role: 'reception',
          department: 'all',
          passwordHash: hashPassword(RECEPTION_PASSWORD),
          createdAt: now
        }
      ],
      sessions: [],
      departments: DEFAULT_DEPARTMENTS,
      profiles: [], // Returning visitor profiles indexed by normalizedPhone
      visits: []
    };
    saveDb(dbCache);
    return dbCache;
  }

  const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  if (!parsed.nextVisitSeq) parsed.nextVisitSeq = (parsed.visits?.length || 0) + 1;
  if (!Array.isArray(parsed.staff)) parsed.staff = [];
  if (!Array.isArray(parsed.sessions)) parsed.sessions = [];
  if (!Array.isArray(parsed.departments) || parsed.departments.length === 0) parsed.departments = DEFAULT_DEPARTMENTS;
  if (!Array.isArray(parsed.profiles)) parsed.profiles = [];
  if (!Array.isArray(parsed.visits)) parsed.visits = [];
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
// Staff Cookie Sessions
// -------------------------------------------------------------
const SESSION_MS = 12 * 60 * 60 * 1000; // 12 hours (one school workday)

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
    `visitor_sid=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(SESSION_MS / 1000)}${secureFlag}`
  );
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', 'visitor_sid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
}

function getCurrentStaff(req, db) {
  const token = parseCookies(req).visitor_sid;
  if (!token) return null;
  const tHash = hashToken(token);
  const now = Date.now();
  const sess = db.sessions.find((s) => s.tokenHash === tHash && s.expiresAt > now);
  if (!sess) return null;
  return db.staff.find((u) => u.id === sess.staffId) || null;
}

function requireStaff(req, res) {
  const db = loadDb();
  const staff = getCurrentStaff(req, db);
  if (!staff) {
    res.status(401).json({ error: 'Staff login required' });
    return null;
  }
  return { db, staff };
}

function requireAdmin(req, res) {
  const ctx = requireStaff(req, res);
  if (!ctx) return null;
  if (ctx.staff.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required' });
    return null;
  }
  return ctx;
}

function formatStaff(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    department: u.department,
    createdAt: u.createdAt
  };
}

// Upsert returning visitor profile when a visit is registered
function upsertVisitorProfile(db, visit) {
  const normPhone = normalizePhone(visit.phone);
  if (normPhone.length < 7) return 1;

  const now = new Date().toISOString();
  let profile = db.profiles.find((p) => p.normalizedPhone === normPhone);
  if (!profile) {
    profile = {
      id: `vp-${Date.now()}-${crypto.randomInt(100, 999)}`,
      normalizedPhone: normPhone,
      fullName: visit.fullName,
      phone: visit.phone,
      isParent: visit.isParent,
      relationship: visit.relationship,
      childName: visit.childName,
      childClass: visit.childClass,
      visitorType: visit.visitorType,
      organization: visit.organization,
      documentLast4: visit.documentLast4,
      visitCount: 1,
      lastVisitAt: now,
      createdAt: now
    };
    db.profiles.push(profile);
  } else {
    profile.fullName = visit.fullName;
    profile.phone = visit.phone;
    profile.isParent = visit.isParent;
    if (visit.isParent) {
      profile.relationship = visit.relationship || profile.relationship;
      profile.childName = visit.childName || profile.childName;
      profile.childClass = visit.childClass || profile.childClass;
    } else {
      profile.visitorType = visit.visitorType || profile.visitorType;
      profile.organization = visit.organization || profile.organization;
    }
    if (visit.documentLast4) profile.documentLast4 = visit.documentLast4;
    profile.visitCount = (Number(profile.visitCount) || 0) + 1;
    profile.lastVisitAt = now;
  }
  return profile.visitCount;
}

// Safe public status view for a visitor tracking their own check-in via secret statusToken
function formatPublicVisitStatus(visit, departments) {
  const dept = departments.find((d) => d.id === visit.department);
  return {
    id: visit.id,
    visitCode: visit.visitCode,
    fullName: visit.fullName,
    isParent: visit.isParent,
    department: visit.department,
    departmentNameRu: dept?.nameRu || visit.department,
    departmentNameKk: dept?.nameKk || visit.department,
    departmentNameEn: dept?.nameEn || visit.department,
    hostName: visit.hostName,
    reason: visit.reason,
    status: visit.status, // pending | checking | dept_ready | approved | declined | checked_out
    departmentReady: Boolean(visit.departmentReady),
    departmentNote: visit.departmentNote || '',
    receptionNote: visit.receptionNote || '',
    meetingRoom: visit.meetingRoom || '',
    badgeNumber: visit.badgeNumber || '',
    createdAt: visit.createdAt,
    approvedAt: visit.approvedAt || null,
    checkedOutAt: visit.checkedOutAt || null
  };
}

// -------------------------------------------------------------
// Public Endpoints (Guest Check-In, Autofill, Live Pass Status)
// -------------------------------------------------------------
app.get('/api/meta', (req, res) => {
  const db = loadDb();
  res.json({
    schoolName: SCHOOL_NAME,
    departments: db.departments
  });
});

app.get('/api/health', (req, res) => {
  const db = loadDb();
  res.json({
    status: 'ok',
    schoolName: SCHOOL_NAME,
    visitsToday: db.visits.filter((v) => (v.createdAt || '').slice(0, 10) === new Date().toISOString().slice(0, 10)).length,
    timestamp: new Date().toISOString()
  });
});

// Privacy-safe Returning Visitor Autofill:
// Requires BOTH phone number AND at least one matching word from the stored full name (e.g. surname or first name)
// so strangers cannot scrape visitor data by guessing random phone numbers.
app.post('/api/visitors/autofill', autofillLimiter, (req, res) => {
  const phone = normalizePhone(req.body?.phone);
  const nameHint = clampStr(req.body?.fullName, 120).toLowerCase();

  if (phone.length < 7 || nameHint.length < 2) {
    return res.status(400).json({ error: 'Enter both your phone number and your name to autofill.' });
  }

  const db = loadDb();
  const profile = db.profiles.find((p) => p.normalizedPhone === phone);
  if (!profile) {
    return res.status(404).json({ error: 'No previous visit found for these details.' });
  }

  const storedWords = String(profile.fullName || '').toLowerCase().split(/\s+/).filter((w) => w.length >= 2);
  const inputWords = nameHint.split(/\s+/).filter((w) => w.length >= 2);
  const nameMatches = inputWords.some((iw) => storedWords.some((sw) => sw.startsWith(iw) || iw.startsWith(sw)));

  if (!nameMatches) {
    return res.status(404).json({ error: 'No previous visit found for these details.' });
  }

  res.json({
    found: true,
    visitCount: profile.visitCount || 1,
    profile: {
      fullName: profile.fullName,
      phone: profile.phone,
      isParent: Boolean(profile.isParent),
      relationship: profile.relationship || '',
      childName: profile.childName || '',
      childClass: profile.childClass || '',
      visitorType: profile.visitorType || '',
      organization: profile.organization || ''
    }
  });
});

// Guest Check-In Submission
app.post('/api/visits', guestCheckinLimiter, (req, res) => {
  const b = req.body || {};
  const fullName = clampStr(b.fullName, 120);
  const phone = clampStr(b.phone, 40);
  const isParent = Boolean(b.isParent);
  const relationship = isParent ? clampStr(b.relationship, 40) : '';
  const childName = isParent ? clampStr(b.childName, 120) : '';
  const childClass = isParent ? clampStr(b.childClass, 30) : '';
  const visitorType = !isParent ? clampStr(b.visitorType, 60) : 'parent';
  const organization = !isParent ? clampStr(b.organization, 120) : '';
  const department = clampStr(b.department, 60) || 'other';
  const hostName = clampStr(b.hostName, 120);
  const reason = clampStr(b.reason, 400);
  const notes = clampStr(b.notes, 300);
  const documentLast4 = clampStr(b.documentLast4, 20);
  const consent = Boolean(b.consent);

  if (fullName.length < 2) return res.status(400).json({ error: 'Full name is required.' });
  if (normalizePhone(phone).length < 7) return res.status(400).json({ error: 'Valid phone number is required.' });
  if (isParent && (!childName || !childClass)) {
    return res.status(400).json({ error: 'Please enter your child’s name and class.' });
  }
  if (reason.length < 2) return res.status(400).json({ error: 'Please state the reason for your visit.' });
  if (!consent) return res.status(400).json({ error: 'Personal data consent is required to check in.' });

  const db = loadDb();
  const seq = db.nextVisitSeq++;
  const visitCode = `VIS-${String(seq).padStart(4, '0')}`;
  const statusToken = crypto.randomBytes(18).toString('hex');
  const now = new Date().toISOString();

  const visit = {
    id: `visit-${Date.now()}-${crypto.randomInt(100, 999)}`,
    visitCode,
    statusToken,
    fullName,
    phone,
    normalizedPhone: normalizePhone(phone),
    isParent,
    relationship,
    childName,
    childClass,
    visitorType,
    organization,
    department,
    hostName,
    reason,
    notes,
    documentLast4,
    status: 'pending', // pending -> checking -> dept_ready -> approved -> checked_out (or declined)
    departmentReady: false,
    departmentReadyBy: '',
    departmentNote: '',
    receptionNote: '',
    meetingRoom: '',
    badgeNumber: '',
    handledBy: '',
    previousVisits: 0,
    consentAt: now,
    createdAt: now,
    updatedAt: now,
    approvedAt: null,
    checkedOutAt: null
  };

  const totalVisitsForPerson = upsertVisitorProfile(db, visit);
  visit.previousVisits = Math.max(0, totalVisitsForPerson - 1);

  db.visits.push(visit);
  saveDb(db);

  res.status(201).json({
    statusToken,
    visit: formatPublicVisitStatus(visit, db.departments)
  });
});

// Guest Live Status Polling (requires secret statusToken returned upon check-in)
app.get('/api/visits/status/:token', (req, res) => {
  const token = clampStr(req.params.token, 80);
  if (!token) return res.status(400).json({ error: 'Invalid status token' });
  const db = loadDb();
  const visit = db.visits.find((v) => v.statusToken === token);
  if (!visit) return res.status(404).json({ error: 'Visit pass not found' });
  res.json(formatPublicVisitStatus(visit, db.departments));
});

// -------------------------------------------------------------
// Staff Auth API (Reception, Department Staff, Admin)
// -------------------------------------------------------------
app.post('/api/staff/login', staffLoginLimiter, (req, res) => {
  const email = clampStr(req.body?.email, 120).toLowerCase();
  const password = String(req.body?.password || '');

  const db = loadDb();
  const staff = db.staff.find((u) => u.email === email);
  if (!staff || !verifyPassword(password, staff.passwordHash)) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }

  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  db.sessions = db.sessions.filter((s) => s.expiresAt > now);
  db.sessions.push({
    tokenHash: hashToken(token),
    staffId: staff.id,
    createdAt: now,
    expiresAt: now + SESSION_MS
  });
  saveDb(db);
  setSessionCookie(req, res, token);

  res.json({ staff: formatStaff(staff), schoolName: SCHOOL_NAME });
});

app.post('/api/staff/logout', (req, res) => {
  const db = loadDb();
  const token = parseCookies(req).visitor_sid;
  if (token) {
    const tHash = hashToken(token);
    db.sessions = db.sessions.filter((s) => s.tokenHash !== tHash);
    saveDb(db);
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/staff/me', (req, res) => {
  const db = loadDb();
  const staff = getCurrentStaff(req, db);
  if (!staff) return res.status(401).json({ error: 'Not logged in' });
  res.json({ staff: formatStaff(staff), schoolName: SCHOOL_NAME });
});

// -------------------------------------------------------------
// Reception & Department Queue API (Staff Only)
// -------------------------------------------------------------
app.get('/api/staff/visits', (req, res) => {
  const ctx = requireStaff(req, res);
  if (!ctx) return;
  const { db, staff } = ctx;

  // Department accounts only see visitors directed to their department; Reception & Admin see all
  const rows = staff.role === 'department' && staff.department !== 'all'
    ? db.visits.filter((v) => v.department === staff.department)
    : db.visits;

  const clean = rows.slice().reverse().map(({ statusToken, ...rest }) => rest);
  res.json(clean);
});

// Receptionist returning-visitor directory search (Staff Only)
app.get('/api/staff/profiles', (req, res) => {
  const ctx = requireStaff(req, res);
  if (!ctx) return;
  if (ctx.staff.role === 'department') return res.status(403).json({ error: 'Reception or Admin only' });

  const q = clampStr(req.query.q, 80).toLowerCase();
  const normQ = normalizePhone(q);
  const matches = ctx.db.profiles
    .filter((p) => {
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        (normQ && p.normalizedPhone.includes(normQ)) ||
        (p.childName || '').toLowerCase().includes(q) ||
        (p.organization || '').toLowerCase().includes(q)
      );
    })
    .slice(0, 20);

  res.json(matches);
});

// Update visit status / department readiness / approve / decline / check out
app.patch('/api/staff/visits/:id', (req, res) => {
  const ctx = requireStaff(req, res);
  if (!ctx) return;
  const { db, staff } = ctx;

  const visit = db.visits.find((v) => v.id === req.params.id);
  if (!visit) return res.status(404).json({ error: 'Visit record not found.' });

  if (staff.role === 'department' && staff.department !== 'all' && visit.department !== staff.department) {
    return res.status(403).json({ error: 'This visitor is assigned to another department.' });
  }

  const b = req.body || {};
  const now = new Date().toISOString();
  const allowedStatuses = ['pending', 'checking', 'dept_ready', 'approved', 'declined', 'checked_out'];

  if (b.department && (staff.role === 'admin' || staff.role === 'reception')) {
    visit.department = clampStr(b.department, 60);
  }
  if (b.hostName !== undefined && (staff.role === 'admin' || staff.role === 'reception')) {
    visit.hostName = clampStr(b.hostName, 120);
  }

  if (b.departmentReady !== undefined) {
    visit.departmentReady = Boolean(b.departmentReady);
    visit.departmentReadyBy = staff.name;
  }
  if (b.departmentNote !== undefined) {
    visit.departmentNote = clampStr(b.departmentNote, 300);
  }
  if (b.receptionNote !== undefined && (staff.role === 'admin' || staff.role === 'reception')) {
    visit.receptionNote = clampStr(b.receptionNote, 300);
  }
  if (b.meetingRoom !== undefined) {
    visit.meetingRoom = clampStr(b.meetingRoom, 80);
  }
  if (b.badgeNumber !== undefined && (staff.role === 'admin' || staff.role === 'reception')) {
    visit.badgeNumber = clampStr(b.badgeNumber, 40);
  }

  if (b.status && allowedStatuses.includes(b.status)) {
    // Department staff can mark dept_ready or declined; Reception/Admin can set any status
    if (staff.role === 'department' && !['dept_ready', 'declined', 'checking'].includes(b.status)) {
      return res.status(403).json({ error: 'Only Reception can issue entry passes or check out guests.' });
    }
    visit.status = b.status;
    visit.handledBy = staff.name;
    if (b.status === 'dept_ready') {
      visit.departmentReady = true;
      visit.departmentReadyBy = staff.name;
    }
    if (b.status === 'approved' && !visit.approvedAt) {
      visit.approvedAt = now;
    }
    if (b.status === 'checked_out') {
      visit.checkedOutAt = now;
    }
  }

  visit.updatedAt = now;
  saveDb(db);

  const { statusToken, ...safeVisit } = visit;
  res.json(safeVisit);
});

// -------------------------------------------------------------
// Admin Staff Account Management
// -------------------------------------------------------------
app.get('/api/admin/staff', (req, res) => {
  const ctx = requireAdmin(req, res);
  if (!ctx) return;
  res.json(ctx.db.staff.map(formatStaff));
});

app.post('/api/admin/staff', (req, res) => {
  const ctx = requireAdmin(req, res);
  if (!ctx) return;
  const { db } = ctx;

  const name = clampStr(req.body?.name, 100);
  const email = clampStr(req.body?.email, 120).toLowerCase();
  const role = ['admin', 'reception', 'department'].includes(req.body?.role) ? req.body.role : 'department';
  const department = role === 'department' ? clampStr(req.body?.department, 60) || 'academic' : 'all';
  const password = String(req.body?.password || '');

  if (!name || !email.includes('@')) return res.status(400).json({ error: 'Name and valid email are required.' });
  if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  if (db.staff.some((s) => s.email === email)) return res.status(400).json({ error: 'Staff email already exists.' });

  const member = {
    id: `staff-${Date.now()}-${crypto.randomInt(100, 999)}`,
    name,
    email,
    role,
    department,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString()
  };
  db.staff.push(member);
  saveDb(db);
  res.status(201).json(formatStaff(member));
});

app.delete('/api/admin/staff/:id', (req, res) => {
  const ctx = requireAdmin(req, res);
  if (!ctx) return;
  const { db, staff } = ctx;
  if (req.params.id === staff.id) return res.status(400).json({ error: 'You cannot delete your own account.' });

  const idx = db.staff.findIndex((s) => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Staff member not found.' });
  const removed = db.staff.splice(idx, 1)[0];
  db.sessions = db.sessions.filter((s) => s.staffId !== removed.id);
  saveDb(db);
  res.json({ ok: true });
});

// -------------------------------------------------------------
// Excel Export (.csv with UTF-8 BOM + Formula Protection)
// -------------------------------------------------------------
function csvCell(val) {
  let s = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

app.get('/api/staff/export.csv', (req, res) => {
  const ctx = requireStaff(req, res);
  if (!ctx) return;
  if (ctx.staff.role === 'department') return res.status(403).json({ error: 'Reception or Admin only' });

  const { db } = ctx;
  const deptMap = Object.fromEntries(db.departments.map((d) => [d.id, d.nameRu]));
  const dateFilter = clampStr(req.query.date, 20);
  const statusFilter = clampStr(req.query.status, 30);

  const rows = db.visits.filter((v) => {
    if (dateFilter && (v.createdAt || '').slice(0, 10) !== dateFilter) return false;
    if (statusFilter && v.status !== statusFilter) return false;
    return true;
  });

  const header = [
    'Код / Code',
    'Дата / Date',
    'Время входа / Check-In',
    'Время выхода / Check-Out',
    'Статус / Status',
    'ФИО гостя / Full Name',
    'Телефон / Phone',
    'Родитель / Parent?',
    'Ребёнок / Child',
    'Класс / Class',
    'Организация / Org',
    'Отдел / Department',
    'К кому / Host',
    'Причина визита / Reason',
    'Кабинет / Room',
    'Бейдж / Badge #',
    'Кто оформил / Handled By'
  ];

  const lines = [header.map(csvCell).join(';')];
  for (const v of rows) {
    lines.push([
      v.visitCode,
      (v.createdAt || '').slice(0, 10),
      (v.createdAt || '').slice(11, 16),
      v.checkedOutAt ? v.checkedOutAt.slice(11, 16) : '',
      v.status,
      v.fullName,
      v.phone,
      v.isParent ? 'Да / Yes' : 'Нет / No',
      v.childName || '',
      v.childClass || '',
      v.organization || '',
      deptMap[v.department] || v.department,
      v.hostName || '',
      v.reason || '',
      v.meetingRoom || '',
      v.badgeNumber || '',
      v.handledBy || ''
    ].map(csvCell).join(';'));
  }

  const stamp = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="school-visitors-${stamp}.csv"`);
  res.send('\uFEFF' + lines.join('\r\n'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  loadDb();
  console.log(`✅ School Visitor Portal running on http://localhost:${PORT}`);
  console.log(`   Admin:     ${ADMIN_EMAIL}`);
  console.log(`   Reception: ${RECEPTION_EMAIL}`);
});
