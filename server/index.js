import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import http from 'http';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import db, { resetDatabase, hashPassword, verifyPassword, hashSessionToken, recordDeletedUser, unmarkDeletedUser } from './db.js';
import {
  getVapidPublicKey,
  savePushSubscription,
  removePushSubscription,
  removePushSubscriptionsForUser,
  getUserPushSubscriptionCount,
  sendPushToUser,
  dispatchWebPushForTicketEvent,
  dispatchWebPushForNotification
} from './webPush.js';
import { resolveDepartment } from '../src/departments.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5001;
const IS_PROD = process.env.NODE_ENV === 'production';

// Hide Express fingerprint and trust reverse proxy (Nginx / Apache / Cloudflare)
app.disable('x-powered-by');
app.set('trust proxy', 1);

// -------------------------------------------------------------
// Security Headers Middleware (CSP, HSTS, Frame, MIME, Permissions)
// -------------------------------------------------------------
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(), payment=()');
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; media-src 'self' data: blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
  );
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// -------------------------------------------------------------
// Strict CORS Configuration (same-origin + official school domains)
// -------------------------------------------------------------
const DEFAULT_ALLOWED_ORIGINS = [
  'https://support.ardingly.edu.kz',
  'https://ardingly.service.kz',
  'http://10.1.13.50'
];
const EXPLICIT_ALLOWED_ORIGINS = Array.from(new Set([
  ...DEFAULT_ALLOWED_ORIGINS,
  ...(process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean)
]));

app.use((req, res, next) => {
  const origin = req.headers.origin;
  const host = req.headers.host;
  const isSameOrigin = Boolean(origin && host && (origin === `https://${host}` || origin === `http://${host}`));
  const isAllowed = !origin || isSameOrigin || EXPLICIT_ALLOWED_ORIGINS.includes(origin) || (!IS_PROD && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin));

  if (origin && isAllowed) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Session-Token, Accept');
  }
  if (req.method === 'OPTIONS') {
    return res.sendStatus(isAllowed ? 204 : 403);
  }
  next();
});

// Default conservative body size limit (larger 15MB parser attached only to photo upload endpoints)
const defaultJsonParser = express.json({ limit: '1mb' });
const photoJsonParser = express.json({ limit: '15mb' });
app.use((req, res, next) => {
  const isPhotoRoute =
    (req.method === 'POST' && (req.path === '/api/tickets' || req.path === '/api/inventory' || /^\/api\/inventory\/[^/]+\/photos$/.test(req.path))) ||
    ((req.method === 'PATCH' || req.method === 'PUT' || req.method === 'POST') && /^\/api\/tickets\/[^/]+(\/update)?$/.test(req.path)) ||
    (req.method === 'PATCH' && /^\/api\/inventory\/[^/]+$/.test(req.path)) ||
    (req.method === 'PATCH' && /^\/api\/users\/[^/]+$/.test(req.path));
  return (isPhotoRoute ? photoJsonParser : defaultJsonParser)(req, res, next);
});
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// -------------------------------------------------------------
// In-Memory Sliding-Window Rate Limiter (Brute-Force & DoS Protection)
// -------------------------------------------------------------
const rateLimitBuckets = new Map();

function createRateLimiter({ name, windowMs, max, keyFn = null, message = 'Too many requests, please try again later.' }) {
  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const key = `${name}:${keyFn ? keyFn(req, ip) : ip}`;
    const now = Date.now();
    let timestamps = rateLimitBuckets.get(key) || [];
    timestamps = timestamps.filter(ts => now - ts < windowMs);
    if (timestamps.length >= max) {
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - timestamps[0])) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({ error: message });
    }
    timestamps.push(now);
    rateLimitBuckets.set(key, timestamps);
    next();
  };
}

// Periodically prune stale rate-limit buckets & expired sessions
const securityCleanupInterval = setInterval(() => {
  const now = Date.now();
  for (const [key, list] of rateLimitBuckets.entries()) {
    const kept = list.filter(ts => now - ts < 30 * 60 * 1000);
    if (kept.length === 0) rateLimitBuckets.delete(key);
    else rateLimitBuckets.set(key, kept);
  }
  try {
    db.prepare('DELETE FROM sessions WHERE expiresAt <= ?').run(new Date().toISOString());
  } catch {}
}, 10 * 60 * 1000);
if (securityCleanupInterval.unref) securityCleanupInterval.unref();

const apiGeneralLimiter = createRateLimiter({
  name: 'api-general',
  windowMs: 60 * 1000,
  max: 600,
  // Key by authenticated session token hash when available so staff behind the same school NAT IP
  // never exhaust each other's API quota; fall back to client IP for unauthenticated traffic.
  keyFn: (req, ip) => {
    const token = extractSessionToken(req);
    return token ? `sess:${hashSessionToken(token).slice(0, 16)}` : `ip:${ip}`;
  }
});
const authLimiter = createRateLimiter({
  name: 'auth',
  windowMs: 15 * 60 * 1000,
  max: 150,
  message: 'Too many authentication attempts. Please wait 15 minutes and try again.'
});
const authAccountLimiter = createRateLimiter({
  name: 'auth-account',
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyFn: (req, ip) => `${ip}:${String(req.body?.identifier || req.body?.email || req.body?.roleKey || '').trim().toLowerCase()}`,
  message: 'Too many failed login attempts for this account. Please try again later.'
});
const publicTicketCreateLimiter = createRateLimiter({
  name: 'public-ticket-create',
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: 'Too many requests submitted. Please wait a few minutes before submitting another request.'
});
const translateLimiter = createRateLimiter({
  name: 'translate',
  windowMs: 5 * 60 * 1000,
  max: 60,
  message: 'Translation rate limit exceeded. Please try again shortly.'
});

app.use('/api', (req, res, next) => {
  if (req.path === '/health') return next();
  return apiGeneralLimiter(req, res, next);
});

// Safe internal server error response (never leak raw SQL/stack details to clients)
function handleServerError(res, err, context = 'API') {
  console.error(`[${context}] Error:`, err?.message || err);
  return res.status(500).json({ error: 'Internal server error' });
}

// Escape HTML entities for safe Telegram HTML formatting
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Clamp string length safely
function clampStr(val, maxLen = 500) {
  if (val === undefined || val === null) return '';
  return String(val).trim().slice(0, maxLen);
}

// Validate photo array (max 5 base64 image data URLs, <= 2MB each)
function sanitizePhotoArray(input, maxCount = 5) {
  if (!Array.isArray(input)) return [];
  const safe = [];
  for (const item of input) {
    if (safe.length >= maxCount) break;
    if (typeof item === 'string' && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(item) && item.length <= 2_500_000) {
      safe.push(item);
    }
  }
  return safe;
}

// Helper: safe JSON parsing
function safeJsonParse(val, fallback) {
  if (!val) return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch (e) {
    return fallback;
  }
}

// Format ticket row for API response
function formatTicket(row) {
  if (!row) return null;
  return {
    ...row,
    quantity: Number(row.quantity) || 1,
    purchaseCost: Number(row.purchaseCost) || 0,
    photos: safeJsonParse(row.photos, []),
    completionPhotos: safeJsonParse(row.completionPhotos, []),
    moveDetails: safeJsonParse(row.moveDetails, null),
    isReturnable: Boolean(row.isReturnable),
    returnStatus: row.returnStatus || 'none',
    borrowedAt: row.borrowedAt || null,
    returnedAt: row.returnedAt || null,
    returnConfirmedAt: row.returnConfirmedAt || null,
    returnConfirmedBy: row.returnConfirmedBy || null,
    createdById: row.createdById || null,
    createdByRole: row.createdByRole || null,
    declineReason: row.declineReason || '',
    declinedBy: row.declinedBy || null,
    declinedAt: row.declinedAt || null,
    completedAt: row.completedAt || (['completed', 'delivered', 'issued'].includes(row.status) ? row.updatedAt : null)
  };
}

// Format inventory row for API response
function formatInventory(row) {
  if (!row) return null;
  return {
    ...row,
    quantity: Number(row.quantity) || 0,
    minLevel: Number(row.minLevel) || 5,
    photos: safeJsonParse(row.photos, []),
    isReturnable: Boolean(row.isReturnable)
  };
}

// Format user row for API response (strip passwordHash and salt)
function formatUser(row) {
  if (!row) return null;
  const { passwordHash, salt, ...safeUser } = row;
  return safeUser;
}

// Extract session token from X-Session-Token (preferred, avoids collision with reverse-proxy HTTP Basic Auth)
// or Authorization: Bearer <token> fallback
function extractSessionToken(req) {
  const customHeader = req.headers['x-session-token'];
  if (typeof customHeader === 'string' && customHeader.trim().length >= 32) {
    return customHeader.trim();
  }
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && /^Bearer\s+/i.test(authHeader)) {
    const bearer = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (bearer.length >= 32) return bearer;
  }
  return '';
}

// Authenticate session from X-Session-Token or Bearer token (stored SHA-256 hashed in DB)
function authenticateSession(req) {
  const token = extractSessionToken(req);
  if (!token) return null;

  const now = new Date().toISOString();
  const tokenHash = hashSessionToken(token);
  const session = db.prepare('SELECT * FROM sessions WHERE (token = ? OR token = ?) AND expiresAt > ?').get(tokenHash, token, now);
  if (!session) return null;

  const user = db.prepare('SELECT * FROM users WHERE roleKey = ? OR id = ?').get(session.roleKey, session.roleKey);
  return user ? { user: formatUser(user), token, tokenHash, roleKey: user.roleKey, role: user.role, userId: user.id } : null;
}

function requireAuth(req, res) {
  const auth = authenticateSession(req);
  if (!auth) {
    res.status(401).json({ error: 'Authentication required' });
    return null;
  }
  return auth;
}

function isDirector(auth) {
  return Boolean(auth && (auth.role === 'director' || auth.role === 'admin' || auth.roleKey === 'director'));
}

function isObserver(auth) {
  return Boolean(auth && auth.role === 'observer');
}

function isOperationalStaff(auth) {
  return Boolean(auth && !['teacher', 'parent', 'guest', 'observer'].includes(auth.role));
}

function canManageStockRole(auth) {
  if (!auth || isObserver(auth)) return false;
  if (isDirector(auth)) return true;
  return [
    'storage_manager', 'stationary_manager', 'workerA', 'workerB',
    'facilities_manager', 'head_engineer', 'engineer', 'cleaning_head',
    'it_head', 'finance', 'accountant'
  ].includes(auth.role);
}

// Server-side row-level authorization check for tickets (prevents IDOR)
function canUserAccessTicket(ticket, auth) {
  if (!ticket || !auth) return false;
  if (isDirector(auth) || isObserver(auth)) return true;

  const role = auth.role;
  const myId = auth.userId;
  const myName = (auth.user?.name || '').trim().toLowerCase();
  const myEmail = (auth.user?.email || '').trim().toLowerCase();
  const teacherName = (ticket.teacherName || '').trim().toLowerCase();
  const teacherEmail = (ticket.teacherEmail || '').trim().toLowerCase();
  const assignedWorker = (ticket.assignedWorker || '').trim().toLowerCase();

  // Ticket creator
  if (myId && ticket.createdById && ticket.createdById === myId) return true;
  if (myEmail && teacherEmail && myEmail === teacherEmail) return true;
  if (myName && teacherName && myName === teacherName && myName.length > 3) return true;

  // Assigned technician / role
  if (myName && assignedWorker && (assignedWorker === myName || (myName.length > 3 && assignedWorker.includes(myName)))) return true;
  if (ticket.assignedRole && ticket.assignedRole === role) return true;

  // Department specialists
  const resolvedDept = resolveDepartment(ticket.department)?.id || ticket.department;
  const cat = (ticket.category || '').toLowerCase();

  if ((role === 'it_support' || role === 'it_head') && ['it_helpdesk', 'it', 'event_prep', 'other'].includes(resolvedDept)) return true;
  if ((role === 'cleaning' || role === 'cleaning_head') && ['cleaning', 'grounds', 'event_prep', 'other'].includes(resolvedDept)) return true;
  if ((role === 'engineer' || role === 'head_engineer') && ['plumbing', 'electrical', 'engineering', 'carpentry', 'facilities', 'grounds', 'event_prep', 'other'].includes(resolvedDept)) return true;
  if (role === 'stationary_manager' && (resolvedDept === 'stationary' || ['stationary', 'stationary_loan'].includes(cat))) return true;
  if ((role === 'storage_manager' || role === 'workerA' || role === 'workerB') && resolvedDept !== 'stationary' && (
    resolvedDept === 'storage' || resolvedDept === 'other' ||
    ticket.status === 'purchasing' || ticket.status === 'issued' ||
    Number(ticket.purchaseCost) > 0 || ticket.handledAction === 'purchased' || ticket.handledAction === 'issued'
  )) return true;
  if (role === 'facilities_manager' && (
    ['carpentry', 'event_prep', 'grounds', 'facilities', 'plumbing', 'electrical', 'cleaning', 'storage', 'other'].includes(resolvedDept) ||
    ticket.moveDetails !== null
  )) return true;
  if ((role === 'security_head' || role === 'security') && ['security', 'other'].includes(resolvedDept)) return true;
  if ((role === 'finance' || role === 'accountant') && (
    Number(ticket.purchaseCost) > 0 || ticket.status === 'purchasing' || ticket.handledAction === 'purchased' ||
    resolvedDept === 'storage' || resolvedDept === 'stationary' || resolvedDept === 'admin'
  )) return true;

  return false;
}

function canUserModifyTicket(ticket, auth) {
  if (!ticket || !auth) return false;
  if (isObserver(auth)) return false;
  if (isDirector(auth)) return true;
  if (!isOperationalStaff(auth)) return false;
  return canUserAccessTicket(ticket, auth);
}

// Settings helper functions
function getSetting(key) {
  try {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
    return row ? row.value : null;
  } catch {
    return null;
  }
}

function setSetting(key, value) {
  try {
    db.prepare(`
      INSERT INTO settings (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `).run(key, value);
    return true;
  } catch {
    return false;
  }
}

// Telegram Alert Dispatcher (sends instant alerts directly to staff/director smartphones)
async function sendTelegramAlert(textHtml) {
  try {
    const token = getSetting('telegram_bot_token') || process.env.TELEGRAM_BOT_TOKEN;
    const chatId = getSetting('telegram_chat_id') || process.env.TELEGRAM_CHAT_ID;
    if (!token || !chatId) return false;

    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: textHtml,
        parse_mode: 'HTML'
      })
    });
    return res.ok;
  } catch (err) {
    console.error('Telegram notification error:', err.message);
    return false;
  }
}

// -------------------------------------------------------------
// Health & Diagnostic Endpoint
// -------------------------------------------------------------
app.get('/api/health', (req, res) => {
  try {
    const auth = authenticateSession(req);
    const payload = {
      status: 'ok',
      db: 'connected',
      timestamp: new Date().toISOString()
    };
    // Only expose internal DB counts to authenticated Directors
    if (isDirector(auth)) {
      payload.counts = {
        tickets: db.prepare('SELECT COUNT(*) as count FROM tickets').get().count,
        inventory: db.prepare('SELECT COUNT(*) as count FROM inventory').get().count,
        users: db.prepare('SELECT COUNT(*) as count FROM users').get().count
      };
    }
    res.json(payload);
  } catch (error) {
    handleServerError(res, error, 'GET /api/health');
  }
});

// -------------------------------------------------------------
// Authentication & Authorization Endpoints
// -------------------------------------------------------------

// POST /api/auth/register (Standard registration - assigns default role 'teacher')
app.post('/api/auth/register', authLimiter, (req, res) => {
  try {
    const { name, email, department, password } = req.body || {};
    const cleanName = clampStr(name, 100);
    const cleanEmail = clampStr(email, 120).toLowerCase();
    const rawPassword = typeof password === 'string' ? password.trim() : '';

    if (!cleanName || cleanName.length < 2) {
      return res.status(400).json({ error: 'Full name is required (min 2 characters)' });
    }
    if (!cleanEmail || cleanEmail.length < 3) {
      return res.status(400).json({ error: 'Valid email or username is required' });
    }
    if (!rawPassword || rawPassword.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long' });
    }
    if (rawPassword.length > 128) {
      return res.status(400).json({ error: 'Password is too long' });
    }

    const existing = db.prepare(`
      SELECT id FROM users 
      WHERE LOWER(email) = ? OR LOWER(name) = ? OR LOWER(roleKey) = ?
    `).get(cleanEmail, cleanName.toLowerCase(), cleanEmail);

    if (existing) {
      return res.status(400).json({ error: 'An account with this email or name already exists' });
    }

    const id = `usr-${Date.now()}-${crypto.randomInt(100, 999)}`;
    const roleKey = id;
    const defaultRole = 'teacher';
    const now = new Date().toISOString();
    const { salt, hash } = hashPassword(rawPassword);

    db.prepare(`
      INSERT INTO users (roleKey, id, name, role, department, email, phone, avatar, passwordHash, salt, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, '', '', ?, ?, ?, ?)
    `).run(roleKey, id, cleanName, defaultRole, clampStr(department, 100) || 'General Staff', cleanEmail, hash, salt, now, now);

    unmarkDeletedUser([cleanEmail, id, roleKey]);

    // Auto-login session (store SHA-256 hash of token in DB)
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashSessionToken(token);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    db.prepare(`
      INSERT INTO sessions (token, roleKey, createdAt, expiresAt)
      VALUES (?, ?, ?, ?)
    `).run(tokenHash, id, now, expiresAt);

    const created = db.prepare('SELECT * FROM users WHERE id = ?').get(id);

    res.status(201).json({
      success: true,
      token,
      user: formatUser(created),
      message: 'Registration successful! Assigned role: Teacher. Elevated permissions are managed by the Directorate.'
    });
  } catch (error) {
    handleServerError(res, error, 'POST /api/auth/register');
  }
});

// POST /api/auth/login (Strict cryptographic password verification — zero backdoors)
app.post('/api/auth/login', authLimiter, authAccountLimiter, (req, res) => {
  try {
    const { identifier, roleKey, email, password } = req.body || {};
    const searchId = clampStr(email || identifier || roleKey, 120);
    const rawPassword = typeof password === 'string' ? password.trim() : '';

    if (!searchId || !rawPassword) {
      return res.status(400).json({ error: 'Email/username and password are required' });
    }

    let normalizedKey = searchId;
    if (normalizedKey === 'storage@school.edu') normalizedKey = 'storage_manager';
    if (normalizedKey === 'stationary@school.edu' || normalizedKey === 'stationery@school.edu') normalizedKey = 'stationary_manager';
    if (normalizedKey === 'cleaning.head@school.edu') normalizedKey = 'cleaning_head';
    if (normalizedKey === 'admin' || normalizedKey === 'director@school.edu') normalizedKey = 'director';

    const user = db.prepare(`
      SELECT * FROM users 
      WHERE roleKey = ? 
         OR id = ? 
         OR LOWER(email) = LOWER(?) 
         OR LOWER(name) = LOWER(?)
         OR LOWER(email) = LOWER(?) || '@ardingly.edu.kz'
         OR LOWER(email) = LOWER(?) || '@school.edu'
         OR (role = 'director' AND LOWER(?) IN ('director', 'director@school.edu', 'admin', 'b.kassimov', 'balkan'))
         OR (role = 'director' AND LOWER(?) IN ('maratov2.2006@gmail.com', 'n.maratov@ardingly.edu.kz', 'n.maratov', 'nurassyl', 'maratov'))
         OR ((role = 'engineer' OR roleKey = 'engineer' OR id = 'usr-eng1') AND LOWER(?) IN ('engineer', 'engineer@school.edu', 'василий', 'vasiliy', 'vasily', 'head_engineer', 'head of engineering'))
         OR ((role = 'cleaning_head' OR roleKey = 'cleaning_head' OR id = 'usr-cl-head') AND LOWER(?) IN ('cleaning_head', 'cleaning.head@school.edu', 'cleaning_head@school.edu', 'ainur', 'akilova', 'акилова', 'айнур', 'head of cleaning'))
         OR ((role = 'it_support' OR roleKey = 'it_support' OR id = 'usr-it1') AND LOWER(?) IN ('it', 'it_support', 'it.support@school.edu', 'it@school.edu', 'head of it'))
         OR ((role = 'finance' OR roleKey = 'finance' OR id = 'usr-fin1') AND LOWER(?) IN ('finance', 'finance@school.edu', 'accountant', 'head of finance'))
         OR ((role = 'storage_manager' OR roleKey = 'storage_manager' OR id = 'usr-w1') AND LOWER(?) IN ('storage', 'storage@school.edu', 'storage_manager', 'head of storage'))
         OR ((role = 'stationary_manager' OR roleKey = 'stationary_manager' OR id = 'usr-stat1') AND LOWER(?) IN ('stationary', 'stationery', 'stationary@school.edu', 'stationery@school.edu', 'stationary_manager', 'stationery_manager', 'канцелярия'))
         OR (email = 'workera' AND LOWER(?) IN ('workera', 'worker a'))
         OR (email = 'workerb' AND LOWER(?) IN ('workerb', 'worker b'))
         OR (email = 'cleaning1' AND LOWER(?) IN ('cleaning1', 'cleaner 1', 'cleaner1'))
         OR (email = 'cleaning2' AND LOWER(?) IN ('cleaning2', 'cleaner 2', 'cleaner2'))
         OR (roleKey = 'facilities_manager' AND LOWER(?) IN ('facilities', 'facilities@school.edu', 'facilities_manager'))
    `).get(
      normalizedKey,
      searchId,
      searchId,
      searchId,
      searchId,
      searchId,
      searchId,
      searchId,
      searchId,
      searchId,
      searchId,
      searchId,
      searchId,
      searchId,
      searchId,
      searchId,
      searchId,
      searchId,
      searchId
    );

    // Strictly verify scrypt password hash; return generic message to prevent user enumeration
    const isValid = Boolean(user && verifyPassword(rawPassword, user.salt, user.passwordHash));
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid email/username or password.' });
    }

    // Generate 7-day session token (store SHA-256 hash in DB)
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashSessionToken(token);
    const now = new Date();
    const createdAt = now.toISOString();
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();

    db.prepare(`
      INSERT INTO sessions (token, roleKey, createdAt, expiresAt)
      VALUES (?, ?, ?, ?)
    `).run(tokenHash, user.id, createdAt, expiresAt);

    res.json({
      success: true,
      token,
      user: formatUser(user)
    });
  } catch (error) {
    handleServerError(res, error, 'POST /api/auth/login');
  }
});

// GET /api/auth/me (Check current session token)
app.get('/api/auth/me', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    res.json({
      success: true,
      user: auth.user
    });
  } catch (error) {
    handleServerError(res, error, 'GET /api/auth/me');
  }
});

// POST /api/auth/change-password (Requires authenticated session; only changes caller's own password)
app.post('/api/auth/change-password', authLimiter, (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || typeof currentPassword !== 'string') {
      return res.status(400).json({ error: 'Current password is required' });
    }
    if (!newPassword || typeof newPassword !== 'string' || newPassword.trim().length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters long' });
    }
    if (newPassword.length > 128) {
      return res.status(400).json({ error: 'New password is too long' });
    }

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(auth.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const isValid = verifyPassword(currentPassword, user.salt, user.passwordHash);
    if (!isValid) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    const { salt: newSalt, hash: newHash } = hashPassword(newPassword.trim());
    const now = new Date().toISOString();
    db.prepare('UPDATE users SET passwordHash = ?, salt = ?, updatedAt = ? WHERE id = ?')
      .run(newHash, newSalt, now, user.id);

    // Revoke all other active sessions for this user except the current one
    db.prepare('DELETE FROM sessions WHERE (roleKey = ? OR roleKey = ?) AND token != ? AND token != ?')
      .run(user.id, user.roleKey, auth.tokenHash, auth.token);

    res.json({
      success: true,
      message: 'Password updated successfully'
    });
  } catch (error) {
    handleServerError(res, error, 'POST /api/auth/change-password');
  }
});

// POST /api/auth/logout
app.post('/api/auth/logout', (req, res) => {
  try {
    const token = extractSessionToken(req);
    if (token) {
      const tokenHash = hashSessionToken(token);
      db.prepare('DELETE FROM sessions WHERE token = ? OR token = ?').run(tokenHash, token);
    }
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    handleServerError(res, error, 'POST /api/auth/logout');
  }
});

// -------------------------------------------------------------
// Tickets API Endpoints
// -------------------------------------------------------------

// GET all tickets (authenticated only; strictly scoped to caller's role/ownership)
app.get('/api/tickets', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const { status, department, createdById, search } = req.query;
    let query = 'SELECT * FROM tickets WHERE 1=1';
    const params = {};

    if (status) {
      query += ' AND status = @status';
      params.status = clampStr(status, 40);
    }
    if (department) {
      query += ' AND department = @department';
      params.department = clampStr(department, 40);
    }
    if (createdById && isDirector(auth)) {
      query += ' AND createdById = @createdById';
      params.createdById = clampStr(createdById, 80);
    }
    if (search) {
      query += ' AND (LOWER(itemTitle) LIKE @search OR LOWER(description) LIKE @search OR LOWER(teacherName) LIKE @search)';
      params.search = `%${clampStr(search, 120).toLowerCase()}%`;
    }

    query += ' ORDER BY createdAt DESC';
    const rows = db.prepare(query).all(params);
    const formatted = rows.map(formatTicket).filter(ticket => canUserAccessTicket(ticket, auth));
    res.json(formatted);
  } catch (error) {
    handleServerError(res, error, 'GET /api/tickets');
  }
});

// GET single ticket by ID (authenticated & authorized only)
app.get('/api/tickets/:id', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const row = db.prepare('SELECT * FROM tickets WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'Ticket not found' });
    const formatted = formatTicket(row);
    if (!canUserAccessTicket(formatted, auth)) {
      return res.status(403).json({ error: 'Access denied to this ticket' });
    }
    res.json(formatted);
  } catch (error) {
    handleServerError(res, error, 'GET /api/tickets/:id');
  }
});

// POST create new ticket (authenticated staff/teachers, or strictly rate-limited guest/parent submission)
app.post('/api/tickets', (req, res, next) => {
  const auth = authenticateSession(req);
  if (auth) {
    req._auth = auth;
    return next();
  }
  return publicTicketCreateLimiter(req, res, next);
}, (req, res) => {
  try {
    const auth = req._auth || authenticateSession(req);
    const body = req.body || {};
    const now = new Date().toISOString();
    const id = `TCK-${crypto.randomInt(1000, 9999)}`;
    const itemTitle = clampStr(body.itemTitle, 200);
    if (!itemTitle) {
      return res.status(400).json({ error: 'Request title is required' });
    }

    const canSetAdminFields = Boolean(auth && isOperationalStaff(auth));
    const safePhotos = sanitizePhotoArray(body.photos, 5);
    const safeCompletionPhotos = canSetAdminFields ? sanitizePhotoArray(body.completionPhotos, 5) : [];

    const newTicket = {
      id,
      department: clampStr(body.department, 40) || 'other',
      itemTitle,
      subcategory: clampStr(body.subcategory, 160),
      category: clampStr(body.category, 60) || 'other',
      quantity: Math.min(10000, Math.max(1, Number(body.quantity) || 1)),
      unit: clampStr(body.unit, 24) || 'pcs',
      urgency: ['low', 'medium', 'high', 'critical'].includes(body.urgency) ? body.urgency : 'medium',
      roomNumber: clampStr(body.roomNumber, 160),
      moveDetails: body.moveDetails && typeof body.moveDetails === 'object' ? JSON.stringify(body.moveDetails).slice(0, 1000) : null,
      description: clampStr(body.description, 2000),
      photos: JSON.stringify(safePhotos),
      completionPhotos: JSON.stringify(safeCompletionPhotos),
      isReturnable: body.isReturnable ? 1 : 0,
      returnStatus: body.isReturnable ? 'pending_issue' : 'none',
      borrowedAt: null,
      returnedAt: null,
      returnConfirmedAt: null,
      returnConfirmedBy: null,
      teacherName: auth ? (auth.user.name || clampStr(body.teacherName, 120)) : (clampStr(body.teacherName, 120) || 'Visitor'),
      teacherPhone: clampStr(body.teacherPhone || auth?.user?.phone || '', 40),
      createdById: auth ? auth.userId : null,
      createdByRole: auth ? auth.role : (body.createdByRole === 'parent' ? 'parent' : 'guest'),
      status: canSetAdminFields && ['pending', 'in_progress', 'issued', 'purchasing', 'completed'].includes(body.status) ? body.status : 'pending',
      assignedWorker: canSetAdminFields ? (clampStr(body.assignedWorker, 120) || null) : null,
      assignedRole: canSetAdminFields ? (clampStr(body.assignedRole, 40) || null) : null,
      handledAction: canSetAdminFields ? (clampStr(body.handledAction, 40) || null) : null,
      purchaseCost: canSetAdminFields ? Math.max(0, Number(body.purchaseCost) || 0) : 0,
      supplier: canSetAdminFields ? clampStr(body.supplier, 160) : '',
      notes: canSetAdminFields ? clampStr(body.notes, 2000) : '',
      createdAt: now,
      updatedAt: now,
      completedAt: null
    };

    const stmt = db.prepare(`
      INSERT INTO tickets (
        id, department, itemTitle, subcategory, category, quantity, unit, urgency, roomNumber,
        moveDetails, description, photos, completionPhotos,
        isReturnable, returnStatus, borrowedAt, returnedAt, returnConfirmedAt, returnConfirmedBy,
        teacherName, teacherPhone,
        createdById, createdByRole,
        status, assignedWorker, assignedRole, handledAction, purchaseCost, supplier, notes,
        createdAt, updatedAt, completedAt
      ) VALUES (
        @id, @department, @itemTitle, @subcategory, @category, @quantity, @unit, @urgency, @roomNumber,
        @moveDetails, @description, @photos, @completionPhotos,
        @isReturnable, @returnStatus, @borrowedAt, @returnedAt, @returnConfirmedAt, @returnConfirmedBy,
        @teacherName, @teacherPhone,
        @createdById, @createdByRole,
        @status, @assignedWorker, @assignedRole, @handledAction, @purchaseCost, @supplier, @notes,
        @createdAt, @updatedAt, @completedAt
      )
    `);

    stmt.run(newTicket);

    // Auto-create notification for staff and directors
    const notifId = `notif-${Date.now()}-${crypto.randomInt(100, 999)}`;
    const targetDept = newTicket.department === 'it' || newTicket.department === 'it_helpdesk' ? 'IT Specialist'
      : newTicket.department === 'cleaning' ? 'Cleaning Staff'
      : newTicket.department === 'facilities' || newTicket.department === 'carpentry' ? 'Facilities Manager'
      : newTicket.department === 'stationary' ? 'Stationery Manager'
      : newTicket.department === 'storage' ? 'Storage Manager'
      : newTicket.department === 'engineering' || newTicket.department === 'electrical' || newTicket.department === 'plumbing' ? 'Maintenance Engineer'
      : 'All';

    db.prepare(`
      INSERT INTO notifications (id, recipientName, ticketId, title, message, status, read, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, 0, ?)
    `).run(
      notifId,
      targetDept,
      id,
      `New Request: ${newTicket.itemTitle}`,
      `${newTicket.teacherName || 'Teacher'} requested "${newTicket.itemTitle}" (Room ${newTicket.roomNumber || 'General'})`,
      'pending',
      now
    );

    // Dispatch Telegram push alert with HTML-escaped values
    sendTelegramAlert(
      `🔔 <b>New Request in EduOps</b>\n` +
      `<b>Item:</b> ${escapeHtml(newTicket.itemTitle)}\n` +
      `<b>Location:</b> Room ${escapeHtml(newTicket.roomNumber || 'General')}\n` +
      `<b>Teacher:</b> ${escapeHtml(newTicket.teacherName || 'Staff')}\n` +
      `<b>Urgency:</b> ${escapeHtml(newTicket.urgency || 'medium')}\n` +
      `<b>Dept:</b> ${escapeHtml(targetDept)}\n` +
      (newTicket.description ? `<b>Details:</b> ${escapeHtml(newTicket.description)}\n` : '')
    ).catch(() => {});

    // Dispatch background Web Push notifications to relevant department staff & leadership
    dispatchWebPushForTicketEvent({
      ticket: newTicket,
      title: `New Request: ${newTicket.itemTitle}`,
      message: `${newTicket.teacherName || 'Staff'} • Room ${newTicket.roomNumber || 'General'} (${targetDept})`,
      eventType: 'created',
      actorUserId: auth?.userId || null
    }).catch(() => {});

    const createdRow = db.prepare('SELECT * FROM tickets WHERE id = ?').get(id);
    res.status(201).json(formatTicket(createdRow));
  } catch (error) {
    handleServerError(res, error, 'POST /api/tickets');
  }
});

// PATCH / PUT / POST update ticket handler (Authenticated & authorized operational staff / Director)
function handleUpdateTicket(req, res) {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const { id } = req.params;
    const existing = db.prepare('SELECT * FROM tickets WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    if (!canUserModifyTicket(formatTicket(existing), auth)) {
      return res.status(403).json({ error: 'You do not have permission to update this ticket' });
    }

    const updates = req.body || {};
    const now = new Date().toISOString();

    const allowedFields = [
      'department', 'itemTitle', 'subcategory', 'category', 'quantity', 'unit', 'urgency',
      'roomNumber', 'moveDetails', 'description', 'photos', 'completionPhotos',
      'isReturnable', 'returnStatus', 'borrowedAt', 'returnedAt', 'returnConfirmedAt', 'returnConfirmedBy',
      'status', 'assignedWorker', 'assignedRole', 'handledAction', 'declineReason', 'declinedBy', 'declinedAt',
      'purchaseCost', 'supplier', 'notes', 'completedAt'
    ];

    if (['completed', 'delivered', 'issued'].includes(updates.status) && !updates.completedAt && !existing.completedAt) {
      updates.completedAt = now;
    }

    const fieldsToSet = [];
    const values = {};

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        fieldsToSet.push(`${field} = @${field}`);
        if (field === 'photos' || field === 'completionPhotos') {
          const parsedPhotos = Array.isArray(updates[field]) ? sanitizePhotoArray(updates[field], 5) : safeJsonParse(updates[field], []);
          values[field] = JSON.stringify(sanitizePhotoArray(parsedPhotos, 5));
        } else if (field === 'moveDetails') {
          values[field] = updates[field] && typeof updates[field] === 'object' ? JSON.stringify(updates[field]).slice(0, 1000) : null;
        } else if (field === 'quantity' || field === 'purchaseCost') {
          values[field] = Math.max(0, Number(updates[field]) || 0);
        } else if (field === 'isReturnable') {
          values[field] = updates[field] ? 1 : 0;
        } else {
          values[field] = typeof updates[field] === 'string' ? updates[field].slice(0, 2000) : updates[field];
        }
      }
    }

    fieldsToSet.push('updatedAt = @updatedAt');
    values.updatedAt = now;
    values.id = id;

    const sql = `UPDATE tickets SET ${fieldsToSet.join(', ')} WHERE id = @id`;
    db.prepare(sql).run(values);

    // If ticket status changed, record notification and send push
    if (updates.status && updates.status !== existing.status) {
      try {
        const notifId = `notif-${Date.now()}-${crypto.randomInt(100, 999)}`;
        const statusTitle = `Request Status: ${String(updates.status).toUpperCase()}`;
        const statusMsg = `Ticket "${existing.itemTitle}" status updated to ${updates.status} by ${updates.assignedWorker || auth.user.name || 'staff'}.`;

        db.prepare(`
          INSERT INTO notifications (id, recipientName, ticketId, title, message, status, read, createdAt)
          VALUES (?, ?, ?, ?, ?, ?, 0, ?)
        `).run(
          notifId,
          existing.teacherName || 'All',
          id,
          statusTitle,
          statusMsg,
          updates.status,
          now
        );
      } catch {}

      sendTelegramAlert(
        `📌 <b>Status Updated in EduOps</b>\n` +
        `<b>Item:</b> ${escapeHtml(existing.itemTitle)}\n` +
        `<b>New Status:</b> ${escapeHtml(String(updates.status).toUpperCase())}\n` +
        `<b>Staff:</b> ${escapeHtml(updates.assignedWorker || auth.user.name || 'Specialist')}\n` +
        (updates.notes ? `<b>Notes:</b> ${escapeHtml(updates.notes)}\n` : '')
      ).catch(() => {});

      const updatedTicketForPush = db.prepare('SELECT * FROM tickets WHERE id = ?').get(id) || existing;
      dispatchWebPushForTicketEvent({
        ticket: updatedTicketForPush,
        title: `Request ${String(updates.status).replace(/_/g, ' ').toUpperCase()}: ${existing.itemTitle}`,
        message: `Updated by ${updates.assignedWorker || auth.user.name || 'staff'}${existing.roomNumber ? ` • Room ${existing.roomNumber}` : ''}`,
        eventType: updates.status,
        actorUserId: auth.userId
      }).catch(() => {});
    } else if (updates.assignedWorker && updates.assignedWorker !== existing.assignedWorker) {
      const updatedTicketForPush = db.prepare('SELECT * FROM tickets WHERE id = ?').get(id) || existing;
      dispatchWebPushForTicketEvent({
        ticket: updatedTicketForPush,
        title: `Assigned: ${existing.itemTitle}`,
        message: `Assigned to ${updates.assignedWorker}${existing.roomNumber ? ` • Room ${existing.roomNumber}` : ''}`,
        eventType: 'assigned',
        actorUserId: auth.userId
      }).catch(() => {});
    }

    const updatedRow = db.prepare('SELECT * FROM tickets WHERE id = ?').get(id);
    res.json(formatTicket(updatedRow));
  } catch (error) {
    handleServerError(res, error, 'PATCH /api/tickets/:id');
  }
}

app.patch('/api/tickets/:id', handleUpdateTicket);
app.put('/api/tickets/:id', handleUpdateTicket);
app.post('/api/tickets/:id/update', handleUpdateTicket);

// POST decline ticket with required reason (Authorized operational staff / Director)
app.post('/api/tickets/:id/decline', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const { id } = req.params;
    const { reason } = req.body || {};
    if (!reason || typeof reason !== 'string' || !reason.trim()) {
      return res.status(400).json({ error: 'Decline reason is required' });
    }

    const ticket = db.prepare('SELECT * FROM tickets WHERE id = ?').get(id);
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    if (!canUserModifyTicket(formatTicket(ticket), auth)) {
      return res.status(403).json({ error: 'You do not have permission to decline this ticket' });
    }

    const now = new Date().toISOString();
    const cleanReason = clampStr(reason, 500);
    const who = auth.user.name || 'Specialist';
    const updatedNotes = ticket.notes 
      ? `${ticket.notes} | Declined by ${who}: ${cleanReason}` 
      : `Declined by ${who}: ${cleanReason}`;

    db.prepare(`
      UPDATE tickets 
      SET status = 'rejected', declineReason = ?, declinedBy = ?, declinedAt = ?, notes = ?, updatedAt = ?
      WHERE id = ?
    `).run(cleanReason, who, now, updatedNotes, now, id);

    if (ticket.teacherName) {
      const notifId = `notif-${Date.now()}-${crypto.randomInt(100, 999)}`;
      db.prepare(`
        INSERT INTO notifications (id, recipientName, ticketId, title, message, status, read, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, 0, ?)
      `).run(
        notifId,
        ticket.teacherName,
        id,
        'Request Declined',
        `Request "${ticket.itemTitle}" was declined by ${who}. Reason: ${cleanReason}`,
        'rejected',
        now
      );
    }

    sendTelegramAlert(
      `🚫 <b>Ticket Declined in EduOps</b>\n` +
      `<b>Item:</b> ${escapeHtml(ticket.itemTitle)}\n` +
      `<b>Department:</b> ${escapeHtml(ticket.department || 'General')}\n` +
      `<b>Staff:</b> ${escapeHtml(who)}\n` +
      `<b>Requester:</b> ${escapeHtml(ticket.teacherName || 'Staff')}\n` +
      `<b>Reason:</b> ${escapeHtml(cleanReason)}\n`
    ).catch(() => {});

    const updated = db.prepare('SELECT * FROM tickets WHERE id = ?').get(id);
    dispatchWebPushForTicketEvent({
      ticket: updated || ticket,
      title: `Request Declined: ${ticket.itemTitle}`,
      message: `Declined by ${who}: ${cleanReason}`,
      eventType: 'rejected',
      actorUserId: auth.userId
    }).catch(() => {});

    res.json(formatTicket(updated));
  } catch (error) {
    handleServerError(res, error, 'POST /api/tickets/:id/decline');
  }
});

// POST mark ticket item returned by teacher (Authenticated creator or staff)
app.post('/api/tickets/:id/return-by-teacher', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const { id } = req.params;
    const { notes } = req.body || {};
    const ticket = db.prepare('SELECT * FROM tickets WHERE id = ?').get(id);
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    if (!canUserAccessTicket(formatTicket(ticket), auth)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const now = new Date().toISOString();
    const safeNotes = clampStr(notes, 500);
    const updatedNotes = safeNotes 
      ? (ticket.notes ? `${ticket.notes} | Teacher note: ${safeNotes}` : `Teacher note: ${safeNotes}`)
      : (ticket.notes || 'Teacher returned borrowed item to warehouse.');

    db.prepare(`
      UPDATE tickets 
      SET returnStatus = 'returned_by_teacher', returnedAt = ?, notes = ?, updatedAt = ?
      WHERE id = ?
    `).run(now, updatedNotes, now, id);

    // Notify stationery or storage manager and leadership
    const notifId = `notif-${Date.now()}-${crypto.randomInt(100, 999)}`;
    const returnRecipient = (ticket.department === 'stationary' || ticket.category === 'stationary' || ticket.category === 'stationary_loan')
      ? 'Stationery Manager'
      : 'Storage Manager';
    db.prepare(`
      INSERT INTO notifications (id, recipientName, ticketId, title, message, status, read, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, 0, ?)
    `).run(
      notifId,
      returnRecipient,
      id,
      'Equipment Return Awaiting Confirmation',
      `${ticket.teacherName || auth.user.name || 'Teacher'} has returned "${ticket.itemTitle}". Please inspect and confirm receipt.`,
      'returned_by_teacher',
      now
    );

    sendTelegramAlert(
      `🔄 <b>Equipment Return Reported in EduOps</b>\n` +
      `<b>Item:</b> ${escapeHtml(ticket.itemTitle)}\n` +
      `<b>Teacher:</b> ${escapeHtml(ticket.teacherName || auth.user.name || 'Staff')}\n` +
      `<b>Status:</b> Awaiting Confirmation\n` +
      (safeNotes ? `<b>Note:</b> ${escapeHtml(safeNotes)}\n` : '')
    ).catch(() => {});

    const updated = db.prepare('SELECT * FROM tickets WHERE id = ?').get(id);
    res.json(formatTicket(updated));
  } catch (error) {
    handleServerError(res, error, 'POST /api/tickets/:id/return-by-teacher');
  }
});

// POST confirm return of borrowed item by storage/stationery manager or director (restores stock)
app.post('/api/tickets/:id/confirm-return', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (!isDirector(auth) && !['storage_manager', 'stationary_manager', 'workerA', 'workerB', 'facilities_manager'].includes(auth.role)) {
      return res.status(403).json({ error: 'Only Storage Manager, Stationery Manager, or Director can confirm returns' });
    }

    const { id } = req.params;
    const { notes } = req.body || {};
    const ticket = db.prepare('SELECT * FROM tickets WHERE id = ?').get(id);
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    const now = new Date().toISOString();
    const who = auth.user.name || 'Storage Manager';
    const safeNotes = clampStr(notes, 500);
    const updatedNotes = safeNotes 
      ? (ticket.notes ? `${ticket.notes} | Return confirmed by ${who}: ${safeNotes}` : `Return confirmed by ${who}: ${safeNotes}`)
      : (ticket.notes ? `${ticket.notes} | Return confirmed by ${who}.` : `Return confirmed by ${who} - item received back.`);

    db.prepare(`
      UPDATE tickets 
      SET returnStatus = 'returned', status = 'completed', returnConfirmedAt = ?, returnConfirmedBy = ?, notes = ?, updatedAt = ?
      WHERE id = ?
    `).run(now, who, updatedNotes, now, id);

    // Automatically restore warehouse inventory stock (+quantity)
    const matchingItem = db.prepare(`
      SELECT * FROM inventory 
      WHERE LOWER(name) = LOWER(?) OR LOWER(?) LIKE '%' || LOWER(name) || '%' OR LOWER(name) LIKE '%' || LOWER(?) || '%'
      LIMIT 1
    `).get(ticket.itemTitle, ticket.itemTitle, ticket.itemTitle);

    if (matchingItem) {
      const restoredQty = Number(matchingItem.quantity || 0) + (Number(ticket.quantity) || 1);
      db.prepare('UPDATE inventory SET quantity = ?, updatedAt = ? WHERE id = ?')
        .run(restoredQty, now, matchingItem.id);
    }

    if (ticket.teacherName) {
      const notifId = `notif-${Date.now()}-${crypto.randomInt(100, 999)}`;
      db.prepare(`
        INSERT INTO notifications (id, recipientName, ticketId, title, message, status, read, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, 0, ?)
      `).run(
        notifId,
        ticket.teacherName,
        id,
        'Equipment Return Receipt Confirmed',
        `${who} confirmed return of "${ticket.itemTitle}". Stock restored. Thank you!`,
        'completed',
        now
      );
    }

    sendTelegramAlert(
      `✅ <b>Equipment Return Confirmed</b>\n` +
      `<b>Item:</b> ${escapeHtml(ticket.itemTitle)}\n` +
      `<b>Confirmed By:</b> ${escapeHtml(who)}\n` +
      `<b>Teacher:</b> ${escapeHtml(ticket.teacherName || 'Staff')}\n` +
      `<b>Stock Restored:</b> +${Number(ticket.quantity) || 1}\n`
    ).catch(() => {});

    const updated = db.prepare('SELECT * FROM tickets WHERE id = ?').get(id);
    res.json(formatTicket(updated));
  } catch (error) {
    handleServerError(res, error, 'POST /api/tickets/:id/confirm-return');
  }
});

// DELETE ticket silently (Director ONLY)
app.delete('/api/tickets/:id', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (!isDirector(auth)) {
      return res.status(403).json({ error: 'Only the Director can delete tickets' });
    }
    const { id } = req.params;
    const info = db.prepare('DELETE FROM tickets WHERE id = ?').run(id);
    db.prepare('DELETE FROM notifications WHERE ticketId = ?').run(id);
    res.json({ success: true, id, deleted: info.changes });
  } catch (error) {
    handleServerError(res, error, 'DELETE /api/tickets/:id');
  }
});

// POST bulk delete tickets silently (Director ONLY)
app.post('/api/tickets/bulk-delete', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (!isDirector(auth)) {
      return res.status(403).json({ error: 'Only the Director can bulk delete tickets' });
    }
    const { ids } = req.body || {};
    if (!Array.isArray(ids) || ids.length === 0 || ids.length > 500) {
      return res.status(400).json({ error: 'Expected non-empty array of ticket ids (max 500)' });
    }
    const delTicketStmt = db.prepare('DELETE FROM tickets WHERE id = ?');
    const delNotifStmt = db.prepare('DELETE FROM notifications WHERE ticketId = ?');
    const runBulkDelete = db.transaction((ticketIds) => {
      let deletedCount = 0;
      for (const tid of ticketIds) {
        if (!tid || typeof tid !== 'string') continue;
        const info = delTicketStmt.run(tid);
        delNotifStmt.run(tid);
        deletedCount += info.changes;
      }
      return deletedCount;
    });
    const deleted = runBulkDelete(ids);
    res.json({ success: true, ids, deleted });
  } catch (error) {
    handleServerError(res, error, 'POST /api/tickets/bulk-delete');
  }
});

// Bulk upsert tickets (Director ONLY)
app.post('/api/tickets/bulk', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (!isDirector(auth)) {
      return res.status(403).json({ error: 'Only the Director can bulk import tickets' });
    }
    const tickets = req.body;
    if (!Array.isArray(tickets) || tickets.length > 1000) {
      return res.status(400).json({ error: 'Expected array of tickets (max 1000)' });
    }

    const upsertStmt = db.prepare(`
      INSERT INTO tickets (
        id, department, itemTitle, subcategory, category, quantity, unit, urgency, roomNumber,
        moveDetails, description, photos, completionPhotos,
        isReturnable, returnStatus, borrowedAt, returnedAt, returnConfirmedAt, returnConfirmedBy,
        teacherName, teacherPhone,
        createdById, createdByRole,
        status, assignedWorker, assignedRole, handledAction, purchaseCost, supplier, notes,
        createdAt, updatedAt
      ) VALUES (
        @id, @department, @itemTitle, @subcategory, @category, @quantity, @unit, @urgency, @roomNumber,
        @moveDetails, @description, @photos, @completionPhotos,
        @isReturnable, @returnStatus, @borrowedAt, @returnedAt, @returnConfirmedAt, @returnConfirmedBy,
        @teacherName, @teacherPhone,
        @createdById, @createdByRole,
        @status, @assignedWorker, @assignedRole, @handledAction, @purchaseCost, @supplier, @notes,
        @createdAt, @updatedAt
      )
      ON CONFLICT(id) DO UPDATE SET
        department = excluded.department,
        itemTitle = excluded.itemTitle,
        subcategory = excluded.subcategory,
        category = excluded.category,
        quantity = excluded.quantity,
        unit = excluded.unit,
        urgency = excluded.urgency,
        roomNumber = excluded.roomNumber,
        moveDetails = excluded.moveDetails,
        description = excluded.description,
        photos = excluded.photos,
        completionPhotos = excluded.completionPhotos,
        isReturnable = excluded.isReturnable,
        returnStatus = excluded.returnStatus,
        borrowedAt = excluded.borrowedAt,
        returnedAt = excluded.returnedAt,
        returnConfirmedAt = excluded.returnConfirmedAt,
        returnConfirmedBy = excluded.returnConfirmedBy,
        teacherName = excluded.teacherName,
        teacherPhone = excluded.teacherPhone,
        createdById = COALESCE(excluded.createdById, tickets.createdById),
        createdByRole = COALESCE(excluded.createdByRole, tickets.createdByRole),
        status = excluded.status,
        assignedWorker = excluded.assignedWorker,
        assignedRole = excluded.assignedRole,
        handledAction = excluded.handledAction,
        purchaseCost = excluded.purchaseCost,
        supplier = excluded.supplier,
        notes = excluded.notes,
        updatedAt = excluded.updatedAt
    `);

    const now = new Date().toISOString();
    const runBulk = db.transaction((list) => {
      for (const t of list) {
        if (!t || !t.id) continue;
        upsertStmt.run({
          id: t.id,
          department: t.department || 'storage',
          itemTitle: t.itemTitle || '',
          subcategory: t.subcategory || '',
          category: t.category || 'other',
          quantity: Number(t.quantity) || 1,
          unit: t.unit || 'pcs',
          urgency: t.urgency || 'medium',
          roomNumber: t.roomNumber || '',
          moveDetails: t.moveDetails ? JSON.stringify(t.moveDetails) : null,
          description: t.description || '',
          photos: Array.isArray(t.photos) ? JSON.stringify(t.photos) : (typeof t.photos === 'string' ? t.photos : '[]'),
          completionPhotos: Array.isArray(t.completionPhotos) ? JSON.stringify(t.completionPhotos) : (typeof t.completionPhotos === 'string' ? t.completionPhotos : '[]'),
          isReturnable: t.isReturnable ? 1 : 0,
          returnStatus: t.returnStatus || (t.isReturnable ? 'pending_issue' : 'none'),
          borrowedAt: t.borrowedAt || null,
          returnedAt: t.returnedAt || null,
          returnConfirmedAt: t.returnConfirmedAt || null,
          returnConfirmedBy: t.returnConfirmedBy || null,
          teacherName: t.teacherName || '',
          teacherPhone: t.teacherPhone || '',
          createdById: t.createdById || null,
          createdByRole: t.createdByRole || null,
          status: t.status || 'pending',
          assignedWorker: t.assignedWorker || null,
          assignedRole: t.assignedRole || null,
          handledAction: t.handledAction || null,
          purchaseCost: Number(t.purchaseCost) || 0,
          supplier: t.supplier || '',
          notes: t.notes || '',
          createdAt: t.createdAt || now,
          updatedAt: t.updatedAt || now
        });
      }
    });

    runBulk(tickets);
    const all = db.prepare('SELECT * FROM tickets ORDER BY createdAt DESC').all();
    res.json(all.map(formatTicket));
  } catch (error) {
    handleServerError(res, error, 'POST /api/tickets/bulk');
  }
});

// -------------------------------------------------------------
// Storage List of Goods (Inventory) API Endpoints
// -------------------------------------------------------------

// GET inventory items (authenticated only; supports ?category=... filter)
app.get('/api/inventory', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const { category } = req.query;
    let rows;
    if (category && category !== 'all') {
      rows = db.prepare('SELECT * FROM inventory WHERE category = ? ORDER BY name ASC').all(clampStr(category, 60));
    } else {
      rows = db.prepare('SELECT * FROM inventory ORDER BY category ASC, name ASC').all();
    }
    res.json(rows.map(formatInventory));
  } catch (error) {
    handleServerError(res, error, 'GET /api/inventory');
  }
});

// GET inventory categories breakdown & statistics (authenticated only)
app.get('/api/inventory/categories', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const stats = db.prepare(`
      SELECT 
        category,
        COUNT(*) as itemCount,
        COALESCE(SUM(quantity), 0) as totalQty,
        SUM(CASE WHEN quantity <= minLevel THEN 1 ELSE 0 END) as lowStockCount,
        SUM(CASE WHEN quantity = 0 THEN 1 ELSE 0 END) as outOfStockCount
      FROM inventory
      GROUP BY category
      ORDER BY category ASC
    `).all();
    res.json(stats);
  } catch (error) {
    handleServerError(res, error, 'GET /api/inventory/categories');
  }
});

// POST add new inventory item (stock managers & director only)
app.post('/api/inventory', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (!canManageStockRole(auth)) {
      return res.status(403).json({ error: 'Only authorized stock managers or Directors can add inventory items' });
    }

    const body = req.body || {};
    const now = new Date().toISOString();
    const id = `inv-${Date.now()}-${crypto.randomInt(100, 999)}`;

    const newItem = {
      id,
      name: clampStr(body.name, 200) || 'New Item',
      category: clampStr(body.category, 60) || 'stationary',
      quantity: Math.max(0, Number(body.quantity) || 0),
      unit: clampStr(body.unit, 24) || 'pcs',
      minLevel: Math.max(0, Number(body.minLevel) || 5),
      location: clampStr(body.location, 160),
      photos: JSON.stringify(sanitizePhotoArray(body.photos, 5)),
      isReturnable: body.isReturnable ? 1 : 0,
      createdAt: now,
      updatedAt: now
    };

    db.prepare(`
      INSERT INTO inventory (id, name, category, quantity, unit, minLevel, location, photos, isReturnable, createdAt, updatedAt)
      VALUES (@id, @name, @category, @quantity, @unit, @minLevel, @location, @photos, @isReturnable, @createdAt, @updatedAt)
    `).run(newItem);

    const created = db.prepare('SELECT * FROM inventory WHERE id = ?').get(id);
    res.status(201).json(formatInventory(created));
  } catch (error) {
    handleServerError(res, error, 'POST /api/inventory');
  }
});

// PATCH update inventory item (stock managers & director only)
app.patch('/api/inventory/:id', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (!canManageStockRole(auth)) {
      return res.status(403).json({ error: 'Only authorized stock managers or Directors can update inventory' });
    }

    const { id } = req.params;
    const existing = db.prepare('SELECT * FROM inventory WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Item not found in inventory' });
    }

    const updates = req.body || {};
    const now = new Date().toISOString();
    const allowed = ['name', 'category', 'quantity', 'unit', 'minLevel', 'location', 'photos', 'isReturnable'];
    const fieldsToSet = [];
    const values = {};

    for (const field of allowed) {
      if (updates[field] !== undefined) {
        fieldsToSet.push(`${field} = @${field}`);
        if (field === 'quantity' || field === 'minLevel') {
          values[field] = Math.max(0, Number(updates[field]) || 0);
        } else if (field === 'photos') {
          const arr = Array.isArray(updates[field]) ? updates[field] : safeJsonParse(updates[field], []);
          values[field] = JSON.stringify(sanitizePhotoArray(arr, 5));
        } else if (field === 'isReturnable') {
          values[field] = updates[field] ? 1 : 0;
        } else {
          values[field] = clampStr(updates[field], 200);
        }
      }
    }

    fieldsToSet.push('updatedAt = @updatedAt');
    values.updatedAt = now;
    values.id = id;

    const sql = `UPDATE inventory SET ${fieldsToSet.join(', ')} WHERE id = @id`;
    db.prepare(sql).run(values);

    const updated = db.prepare('SELECT * FROM inventory WHERE id = ?').get(id);
    res.json(formatInventory(updated));
  } catch (error) {
    handleServerError(res, error, 'PATCH /api/inventory/:id');
  }
});

// POST add photo(s) to an existing inventory item (stock managers & director only)
app.post('/api/inventory/:id/photos', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (!canManageStockRole(auth)) {
      return res.status(403).json({ error: 'Only authorized stock managers or Directors can add inventory photos' });
    }

    const { id } = req.params;
    const { photos } = req.body || {};
    const existing = db.prepare('SELECT * FROM inventory WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Item not found in inventory' });
    }

    const currentPhotos = safeJsonParse(existing.photos, []);
    const incomingPhotos = sanitizePhotoArray(Array.isArray(photos) ? photos : [photos], 5);
    const updatedPhotos = [...currentPhotos, ...incomingPhotos].slice(0, 8);

    const now = new Date().toISOString();
    db.prepare('UPDATE inventory SET photos = ?, updatedAt = ? WHERE id = ?')
      .run(JSON.stringify(updatedPhotos), now, id);

    const updated = db.prepare('SELECT * FROM inventory WHERE id = ?').get(id);
    res.json(formatInventory(updated));
  } catch (error) {
    handleServerError(res, error, 'POST /api/inventory/:id/photos');
  }
});

// PATCH adjust inventory quantity directly (stock managers & director only)
app.patch('/api/inventory/:id/quantity', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (!canManageStockRole(auth)) {
      return res.status(403).json({ error: 'Only authorized stock managers or Directors can adjust stock quantities' });
    }

    const { id } = req.params;
    const { quantity, delta } = req.body || {};
    const existing = db.prepare('SELECT * FROM inventory WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Item not found in inventory' });
    }

    let newQty;
    if (quantity !== undefined) {
      newQty = Math.max(0, Number(quantity) || 0);
    } else if (delta !== undefined) {
      newQty = Math.max(0, Number(existing.quantity) + (Number(delta) || 0));
    } else {
      return res.status(400).json({ error: 'Missing quantity or delta parameter' });
    }

    const now = new Date().toISOString();
    db.prepare('UPDATE inventory SET quantity = ?, updatedAt = ? WHERE id = ?').run(newQty, now, id);

    const updated = db.prepare('SELECT * FROM inventory WHERE id = ?').get(id);
    res.json(formatInventory(updated));
  } catch (error) {
    handleServerError(res, error, 'PATCH /api/inventory/:id/quantity');
  }
});

// DELETE inventory item (Director or Storage/Stationery Manager only)
app.delete('/api/inventory/:id', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (!isDirector(auth) && !['storage_manager', 'stationary_manager', 'facilities_manager'].includes(auth.role)) {
      return res.status(403).json({ error: 'Only Storage/Stationery Manager or Director can delete inventory items' });
    }

    const { id } = req.params;
    const info = db.prepare('DELETE FROM inventory WHERE id = ?').run(id);
    if (info.changes === 0) {
      return res.status(404).json({ error: 'Item not found in inventory' });
    }
    res.json({ success: true, id });
  } catch (error) {
    handleServerError(res, error, 'DELETE /api/inventory/:id');
  }
});

// -------------------------------------------------------------
// Users API Endpoints
// -------------------------------------------------------------

// Helper: Determine staff management scope for Director, Head of Engineering, and Head of Cleaning
// SECURITY: Never grant access to unauthenticated requests!
function getStaffManagementScope(auth) {
  if (!auth || !auth.user) return null;
  const r = auth.user.role || auth.roleKey || '';
  const id = auth.user.id || '';
  const email = (auth.user.email || '').toLowerCase();
  const name = (auth.user.name || '').toLowerCase();

  if (r === 'director' || r === 'admin' || auth.roleKey === 'director') {
    return 'all';
  }
  if (
    r === 'head_engineer' ||
    auth.roleKey === 'head_engineer' ||
    id === 'usr-eng1' ||
    auth.roleKey === 'engineer' ||
    email === 'engineer@school.edu' ||
    (r === 'engineer' && (name.includes('head') || name.includes('василий') || name.includes('главный')))
  ) {
    return 'engineering';
  }
  if (
    r === 'cleaning_head' ||
    auth.roleKey === 'cleaning_head' ||
    id === 'usr-cl-head' ||
    email === 'cleaning.head@school.edu' ||
    (r === 'cleaning' && (name.includes('head') || name.includes('айнур') || name.includes('акилова') || name.includes('заведующ')))
  ) {
    return 'cleaning';
  }
  return null;
}

// GET users (Authenticated only; PII strictly scoped to role permissions)
app.get('/api/users', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const scope = getStaffManagementScope(auth);
    const rows = db.prepare('SELECT * FROM users ORDER BY createdAt ASC').all();

    let visibleUsers;
    if (scope === 'all') {
      visibleUsers = rows.map(formatUser);
    } else if (scope === 'engineering') {
      visibleUsers = rows
        .filter(u => u.id === auth.userId || ['engineer', 'head_engineer', 'facilities_manager'].includes(u.role || u.roleKey))
        .map(formatUser);
    } else if (scope === 'cleaning') {
      visibleUsers = rows
        .filter(u => u.id === auth.userId || ['cleaning', 'cleaning_head'].includes(u.role || u.roleKey))
        .map(formatUser);
    } else if (isOperationalStaff(auth)) {
      // Operational staff get full own profile + minimal name/role for department worker assignment (no other users' email/phone)
      visibleUsers = rows
        .filter(u => u.id === auth.userId || !['teacher', 'parent', 'guest'].includes(u.role || u.roleKey))
        .map(u => {
          if (u.id === auth.userId) return formatUser(u);
          return {
            id: u.id,
            roleKey: u.roleKey,
            name: u.name,
            role: u.role,
            department: u.department
          };
        });
    } else {
      // Teachers only receive their own profile
      visibleUsers = rows.filter(u => u.id === auth.userId).map(formatUser);
    }

    const map = {};
    for (const user of visibleUsers) {
      map[user.roleKey] = user;
      map[user.id] = user;
    }
    if (map.storage_manager) map.workerA = map.storage_manager;
    if (map.director) map.admin = map.director;

    res.json({
      map,
      list: visibleUsers
    });
  } catch (error) {
    handleServerError(res, error, 'GET /api/users');
  }
});

// GET user by id or roleKey (Authenticated; self, Director, or authorized department head only)
app.get('/api/users/:id', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;

    let { id } = req.params;
    if (id === 'workerA') id = 'storage_manager';
    if (id === 'admin') id = 'director';

    const row = db.prepare('SELECT * FROM users WHERE id = ? OR roleKey = ?').get(id, id);
    if (!row) return res.status(404).json({ error: 'User not found' });

    const scope = getStaffManagementScope(auth);
    const isSelf = row.id === auth.userId;
    const isDeptMatch =
      (scope === 'engineering' && ['engineer', 'head_engineer'].includes(row.role)) ||
      (scope === 'cleaning' && ['cleaning', 'cleaning_head'].includes(row.role));

    if (!isSelf && scope !== 'all' && !isDeptMatch) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json(formatUser(row));
  } catch (error) {
    handleServerError(res, error, 'GET /api/users/:id');
  }
});

// POST create new user (Authenticated Director, Head of Engineering, or Head of Cleaning)
app.post('/api/users', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const scope = getStaffManagementScope(auth);
    if (!scope) {
      return res.status(403).json({ error: 'Only the Director, Head of Engineering, or Head of Cleaning can add staff members' });
    }

    let { name, email, role = 'teacher', department = '', phone = '', password = '' } = req.body || {};
    const cleanName = clampStr(name, 100);
    if (!cleanName) {
      return res.status(400).json({ error: 'Name is required' });
    }

    // Enforce department role restrictions for Head of Engineering and Head of Cleaning
    if (scope === 'engineering') {
      role = 'engineer';
      department = clampStr(department, 100) || 'Engineering, Electrical & HVAC Utilities';
    } else if (scope === 'cleaning') {
      role = 'cleaning';
      department = clampStr(department, 100) || 'Campus Hygiene & Sanitization';
    } else {
      role = clampStr(role, 40) || 'teacher';
    }

    // If login/email was left blank by department head, auto-generate a simple login from name or phone
    let cleanEmail = clampStr(email, 120).toLowerCase();
    if (!cleanEmail) {
      const cleanPhoneDigits = (phone || '').replace(/\D/g, '');
      if (cleanPhoneDigits.length >= 4) {
        cleanEmail = `${role}_${cleanPhoneDigits.slice(-4)}`;
      } else {
        cleanEmail = `${role}_${crypto.randomInt(100, 999)}`;
      }
    }

    const rawPassword = typeof password === 'string' ? password.trim() : '';
    if (!rawPassword || rawPassword.length < 6) {
      return res.status(400).json({ error: 'A password of at least 6 characters is required' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = ? OR LOWER(name) = ?').get(cleanEmail, cleanName.toLowerCase());
    if (existing) {
      return res.status(400).json({ error: 'User with this login/email or name already exists' });
    }

    const id = `usr-${Date.now()}-${crypto.randomInt(100, 999)}`;
    const roleKey = id;
    const now = new Date().toISOString();
    const { salt, hash } = hashPassword(rawPassword);

    db.prepare(`
      INSERT INTO users (roleKey, id, name, role, department, email, phone, avatar, passwordHash, salt, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?)
    `).run(roleKey, id, cleanName, role, clampStr(department, 100), cleanEmail, clampStr(phone, 40), hash, salt, now, now);

    unmarkDeletedUser([cleanEmail, id, roleKey]);

    const created = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    res.status(201).json(formatUser(created));
  } catch (error) {
    handleServerError(res, error, 'POST /api/users');
  }
});

// PATCH change user role (Authenticated Director ONLY)
app.patch('/api/users/:id/role', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (!isDirector(auth)) {
      return res.status(403).json({ error: 'Only the Director can change user roles' });
    }

    const { id } = req.params;
    const newRole = clampStr(req.body?.role, 40);
    if (!newRole) {
      return res.status(400).json({ error: 'Role is required' });
    }

    const user = db.prepare('SELECT * FROM users WHERE id = ? OR roleKey = ?').get(id, id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const now = new Date().toISOString();
    db.prepare('UPDATE users SET role = ?, updatedAt = ? WHERE id = ? OR roleKey = ?').run(newRole, now, user.id, user.roleKey);

    try {
      db.prepare(`
        INSERT INTO notifications (id, recipientName, ticketId, title, message, status, read, createdAt)
        VALUES (?, ?, '', ?, ?, 'info', 0, ?)
      `).run(
        `notif-${Date.now()}-${crypto.randomInt(100, 999)}`,
        user.name,
        'Role Updated',
        `Your system role was changed to "${newRole}" by the Director.`,
        now
      );
    } catch {}

    const updated = db.prepare('SELECT * FROM users WHERE id = ? OR roleKey = ?').get(user.id, user.roleKey);
    res.json(formatUser(updated));
  } catch (error) {
    handleServerError(res, error, 'PATCH /api/users/:id/role');
  }
});

// POST reset user password (Authenticated Director, Head of Engineering, or Head of Cleaning)
app.post('/api/users/:id/reset-password', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const scope = getStaffManagementScope(auth);
    if (!scope) {
      return res.status(403).json({ error: 'Unauthorized to reset passwords' });
    }

    const { id } = req.params;
    const { newPassword } = req.body || {};
    if (!newPassword || typeof newPassword !== 'string' || newPassword.trim().length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long' });
    }

    const user = db.prepare('SELECT * FROM users WHERE id = ? OR roleKey = ?').get(id, id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (scope === 'engineering' && user.role !== 'engineer') {
      return res.status(403).json({ error: 'Head of Engineering can only reset passwords for Engineering workers' });
    }
    if (scope === 'cleaning' && user.role !== 'cleaning') {
      return res.status(403).json({ error: 'Head of Cleaning can only reset passwords for Cleaning workers' });
    }

    const { salt, hash } = hashPassword(newPassword.trim());
    const now = new Date().toISOString();
    db.prepare('UPDATE users SET passwordHash = ?, salt = ?, updatedAt = ? WHERE id = ? OR roleKey = ?')
      .run(hash, salt, now, user.id, user.roleKey);
    // Revoke existing sessions for the reset user so they must log in with the new password
    db.prepare('DELETE FROM sessions WHERE roleKey = ? OR roleKey = ?').run(user.id, user.roleKey);

    res.json({ success: true, message: `Password for ${user.name} has been reset.` });
  } catch (error) {
    handleServerError(res, error, 'POST /api/users/:id/reset-password');
  }
});

// DELETE user (Authenticated Director, Head of Engineering, or Head of Cleaning)
app.delete('/api/users/:id', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const scope = getStaffManagementScope(auth);
    if (!scope) {
      return res.status(403).json({ error: 'Unauthorized to delete users' });
    }

    const { id } = req.params;
    const user = db.prepare('SELECT * FROM users WHERE id = ? OR roleKey = ?').get(id, id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (scope === 'engineering' && (user.role !== 'engineer' || user.id === 'usr-eng1' || user.roleKey === 'engineer')) {
      return res.status(403).json({ error: 'Head of Engineering can only remove Engineering workers' });
    }
    if (scope === 'cleaning' && (user.role !== 'cleaning' || user.id === 'usr-cl-head' || user.roleKey === 'cleaning_head')) {
      return res.status(403).json({ error: 'Head of Cleaning can only remove Cleaning workers' });
    }

    if (user.roleKey === 'director' && user.role === 'director') {
      return res.status(400).json({ error: 'Cannot delete the main Director account' });
    }

    db.prepare('DELETE FROM sessions WHERE roleKey = ? OR roleKey = ?').run(user.roleKey, user.id);
    db.prepare('DELETE FROM users WHERE id = ? OR roleKey = ?').run(user.id, user.roleKey);
    removePushSubscriptionsForUser(user.id, user.roleKey);
    recordDeletedUser(user);

    res.json({ success: true, id: user.id });
  } catch (error) {
    handleServerError(res, error, 'DELETE /api/users/:id');
  }
});

// PATCH update user profile (Authenticated; self or Director ONLY; role CANNOT be changed here!)
app.patch('/api/users/:id', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;

    let { id } = req.params;
    if (id === 'workerA') id = 'storage_manager';
    if (id === 'admin') id = 'director';

    const existing = db.prepare('SELECT * FROM users WHERE id = ? OR roleKey = ?').get(id, id);
    if (!existing) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (existing.id !== auth.userId && !isDirector(auth)) {
      return res.status(403).json({ error: 'You can only update your own profile' });
    }

    const updates = req.body || {};
    const now = new Date().toISOString();
    // SECURITY: 'role' is strictly excluded here to prevent self-privilege escalation
    const allowed = ['name', 'department', 'email', 'phone', 'avatar'];
    const fieldsToSet = [];
    const values = {};

    for (const field of allowed) {
      if (updates[field] !== undefined) {
        fieldsToSet.push(`${field} = @${field}`);
        if (field === 'avatar') {
          const av = typeof updates[field] === 'string' && (updates[field] === '' || /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(updates[field]))
            ? updates[field].slice(0, 1_500_000)
            : '';
          values[field] = av;
        } else {
          values[field] = clampStr(updates[field], 140);
        }
      }
    }

    if (fieldsToSet.length === 0) {
      return res.json(formatUser(existing));
    }

    fieldsToSet.push('updatedAt = @updatedAt');
    values.updatedAt = now;
    values.targetId = existing.id;

    const sql = `UPDATE users SET ${fieldsToSet.join(', ')} WHERE id = @targetId OR roleKey = @targetId`;
    db.prepare(sql).run(values);

    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(existing.id);
    res.json(formatUser(updated));
  } catch (error) {
    handleServerError(res, error, 'PATCH /api/users/:id');
  }
});

// -------------------------------------------------------------
// Notifications API Endpoints (Authenticated & Scoped)
// -------------------------------------------------------------

// GET notifications (Authenticated only; strictly scoped to caller)
app.get('/api/notifications', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const rows = db.prepare('SELECT * FROM notifications ORDER BY createdAt DESC LIMIT 100').all();
    const formatted = rows.map(n => ({ ...n, read: Boolean(n.read) }));

    if (isDirector(auth) || isObserver(auth)) {
      return res.json(formatted);
    }

    const myName = (auth.user?.name || '').trim().toLowerCase();
    const role = auth.role;
    const filtered = formatted.filter(n => {
      if (n.ticketId) {
        const ticketRow = db.prepare('SELECT * FROM tickets WHERE id = ?').get(n.ticketId);
        if (ticketRow) {
          return canUserAccessTicket(formatTicket(ticketRow), auth);
        }
      }
      const recip = (n.recipientName || '').trim().toLowerCase();
      if (myName && recip && (recip === myName || (myName.length > 3 && recip.includes(myName)))) return true;
      if ((role === 'it_support' || role === 'it_head') && (recip.includes('it') || recip.includes('helpdesk'))) return true;
      if ((role === 'cleaning' || role === 'cleaning_head') && recip.includes('clean')) return true;
      if ((role === 'engineer' || role === 'head_engineer') && (recip.includes('engineer') || recip.includes('maintenance'))) return true;
      if (role === 'stationary_manager' && (recip.includes('station') || recip.includes('канцеляр'))) return true;
      if ((role === 'storage_manager' || role === 'workerA' || role === 'workerB') && (recip.includes('storage') || recip.includes('warehouse'))) return true;
      if (role === 'facilities_manager' && recip.includes('facilities')) return true;
      return false;
    });

    res.json(filtered);
  } catch (error) {
    handleServerError(res, error, 'GET /api/notifications');
  }
});

// POST add notification (Authenticated operational staff / Director only)
app.post('/api/notifications', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (!isOperationalStaff(auth) && !isDirector(auth)) {
      return res.status(403).json({ error: 'Only staff can create notifications' });
    }

    const body = req.body || {};
    const id = `notif-${Date.now()}-${crypto.randomInt(100, 999)}`;
    const now = new Date().toISOString();

    const notif = {
      id,
      recipientName: clampStr(body.recipientName, 120) || 'All',
      ticketId: clampStr(body.ticketId, 60),
      title: clampStr(body.title, 200),
      message: clampStr(body.message, 1000),
      status: clampStr(body.status, 40) || 'info',
      read: body.read ? 1 : 0,
      createdAt: now
    };

    db.prepare(`
      INSERT INTO notifications (id, recipientName, ticketId, title, message, status, read, createdAt)
      VALUES (@id, @recipientName, @ticketId, @title, @message, @status, @read, @createdAt)
    `).run(notif);

    dispatchWebPushForNotification(notif, auth.userId).catch(() => {});

    res.status(201).json({ ...notif, read: Boolean(notif.read) });
  } catch (error) {
    handleServerError(res, error, 'POST /api/notifications');
  }
});

// PATCH mark notification as read (Authenticated only)
app.patch('/api/notifications/:id/read', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    db.prepare('UPDATE notifications SET read = 1 WHERE id = ?').run(req.params.id);
    res.json({ success: true, id: req.params.id });
  } catch (error) {
    handleServerError(res, error, 'PATCH /api/notifications/:id/read');
  }
});

// POST mark all notifications as read (Authenticated only; Director marks all, others mark their own)
app.post('/api/notifications/read-all', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (isDirector(auth)) {
      db.prepare('UPDATE notifications SET read = 1').run();
    } else if (auth.user?.name) {
      db.prepare('UPDATE notifications SET read = 1 WHERE LOWER(recipientName) = LOWER(?)').run(auth.user.name);
    }
    res.json({ success: true });
  } catch (error) {
    handleServerError(res, error, 'POST /api/notifications/read-all');
  }
});

// DELETE clear all notifications (Director ONLY)
app.delete('/api/notifications', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (!isDirector(auth)) {
      return res.status(403).json({ error: 'Only the Director can clear all notifications' });
    }
    db.prepare('DELETE FROM notifications').run();
    res.json({ success: true });
  } catch (error) {
    handleServerError(res, error, 'DELETE /api/notifications');
  }
});

// -------------------------------------------------------------
// Telegram Push Notifications Configuration Endpoints (Director ONLY)
// -------------------------------------------------------------

// GET Telegram integration status (Director ONLY)
app.get('/api/notifications/telegram', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (!isDirector(auth)) {
      return res.status(403).json({ error: 'Only the Director can view Telegram integration settings' });
    }

    const token = getSetting('telegram_bot_token') || process.env.TELEGRAM_BOT_TOKEN || '';
    const chatId = getSetting('telegram_chat_id') || process.env.TELEGRAM_CHAT_ID || '';
    res.json({
      configured: Boolean(token && chatId),
      chatId: chatId,
      botTokenMasked: token ? `${token.substring(0, 6)}...${token.slice(-4)}` : ''
    });
  } catch (error) {
    handleServerError(res, error, 'GET /api/notifications/telegram');
  }
});

// POST update Telegram configuration (Director ONLY)
app.post('/api/notifications/telegram', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (!isDirector(auth)) {
      return res.status(403).json({ error: 'Only the Director can modify Telegram integration settings' });
    }

    const { botToken, chatId } = req.body || {};
    if (botToken !== undefined) setSetting('telegram_bot_token', clampStr(botToken, 200));
    if (chatId !== undefined) setSetting('telegram_chat_id', clampStr(chatId, 80));
    res.json({
      success: true,
      configured: Boolean((botToken || getSetting('telegram_bot_token')) && (chatId || getSetting('telegram_chat_id')))
    });
  } catch (error) {
    handleServerError(res, error, 'POST /api/notifications/telegram');
  }
});

// POST dispatch test Telegram alert (Director ONLY)
app.post('/api/notifications/telegram/test', async (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (!isDirector(auth)) {
      return res.status(403).json({ error: 'Only the Director can send test Telegram alerts' });
    }

    const sent = await sendTelegramAlert(
      `🔔 <b>EduOps Test Alert</b>\n` +
      `Your device is successfully connected to the EduOps Facilities Platform!\n` +
      `You will receive real-time updates for school requests and maintenance directly on this device.`
    );
    if (sent) {
      res.json({ success: true, message: 'Test alert delivered to Telegram!' });
    } else {
      res.status(400).json({
        error: 'Failed to send Telegram message. Please check your Bot Token and Chat ID.'
      });
    }
  } catch (error) {
    handleServerError(res, error, 'POST /api/notifications/telegram/test');
  }
});

// -------------------------------------------------------------
// Background Web Push Notifications API (VAPID / PushManager)
// -------------------------------------------------------------
app.get('/api/push/vapid-public-key', (req, res) => {
  try {
    res.json({ publicKey: getVapidPublicKey() });
  } catch (error) {
    handleServerError(res, error, 'GET /api/push/vapid-public-key');
  }
});

app.get('/api/push/status', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const subscriptions = getUserPushSubscriptionCount(auth.userId);
    res.json({
      enabled: subscriptions > 0,
      subscriptions,
      publicKey: getVapidPublicKey()
    });
  } catch (error) {
    handleServerError(res, error, 'GET /api/push/status');
  }
});

app.post('/api/push/subscribe', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const subscription = req.body?.subscription || req.body;
    savePushSubscription(auth.user, subscription, req.headers['user-agent'] || '');
    res.status(201).json({
      success: true,
      subscriptions: getUserPushSubscriptionCount(auth.userId)
    });
  } catch (error) {
    if (String(error?.message || '').includes('Invalid push subscription')) {
      return res.status(400).json({ error: error.message });
    }
    handleServerError(res, error, 'POST /api/push/subscribe');
  }
});

app.post('/api/push/unsubscribe', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const endpoint = typeof req.body?.endpoint === 'string' ? req.body.endpoint.trim() : '';
    if (!endpoint) {
      return res.status(400).json({ error: 'Subscription endpoint is required' });
    }
    const result = removePushSubscription(endpoint, auth.userId);
    res.json({ success: true, ...result });
  } catch (error) {
    handleServerError(res, error, 'POST /api/push/unsubscribe');
  }
});

app.post('/api/push/test', async (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const result = await sendPushToUser(auth.userId, {
      title: '🔔 EduOps Background Push Active',
      message: `Hello ${auth.user.name || 'Staff'}! You will receive alerts here even when the browser tab is closed.`,
      tag: 'eduops-push-test',
      url: '/dashboard'
    });
    res.json({ success: result.sent > 0, ...result });
  } catch (error) {
    handleServerError(res, error, 'POST /api/push/test');
  }
});

// -------------------------------------------------------------
// Roles & Permissions Matrix Configuration API (Director Write Controls)
// -------------------------------------------------------------
app.get('/api/roles', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const raw = getSetting('roles_config');
    const roles = raw ? safeJsonParse(raw, null) : null;
    res.json({ roles });
  } catch (error) {
    handleServerError(res, error, 'GET /api/roles');
  }
});

app.post('/api/roles', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (!isDirector(auth)) {
      return res.status(403).json({ error: 'Only the Director can modify roles configuration' });
    }
    const { roles } = req.body || {};
    if (!roles || typeof roles !== 'object' || Array.isArray(roles)) {
      return res.status(400).json({ error: 'Valid roles configuration object is required' });
    }
    setSetting('roles_config', JSON.stringify(roles));
    res.json({ success: true, roles });
  } catch (error) {
    handleServerError(res, error, 'POST /api/roles');
  }
});

// -------------------------------------------------------------
// Storage Categories Configuration API (Director Write Controls)
// -------------------------------------------------------------
app.get('/api/categories', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const raw = getSetting('storage_categories');
    const categories = raw ? safeJsonParse(raw, null) : null;
    res.json({ categories });
  } catch (error) {
    handleServerError(res, error, 'GET /api/categories');
  }
});

app.post('/api/categories', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (!isDirector(auth) && !['storage_manager', 'stationary_manager'].includes(auth.role)) {
      return res.status(403).json({ error: 'Only the Director or Storage/Stationery Manager can update categories' });
    }
    const { categories } = req.body || {};
    if (!Array.isArray(categories)) {
      return res.status(400).json({ error: 'Categories must be an array' });
    }
    setSetting('storage_categories', JSON.stringify(categories));
    res.json({ success: true, categories });
  } catch (error) {
    handleServerError(res, error, 'POST /api/categories');
  }
});


// -------------------------------------------------------------
// Translation API Endpoint (Authenticated & Rate-Limited)
// -------------------------------------------------------------
const serverTranslationCache = new Map();

app.post('/api/translate', translateLimiter, async (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const { text, from = 'auto', to = 'ru' } = req.body || {};
    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.json({ translatedText: text || '', from, to });
    }

    const allowedLangs = new Set(['auto', 'en', 'ru', 'kk']);
    const safeFrom = allowedLangs.has(from) ? from : 'auto';
    const safeTo = allowedLangs.has(to) && to !== 'auto' ? to : 'ru';
    const trimmed = text.trim().slice(0, 1500);
    const cacheKey = `${safeFrom}:${safeTo}:${trimmed}`;
    if (serverTranslationCache.has(cacheKey)) {
      return res.json({
        translatedText: serverTranslationCache.get(cacheKey),
        from: safeFrom,
        to: safeTo,
        cached: true
      });
    }

    let source = safeFrom;
    if (source === 'auto') {
      if (/[әғқңөұүһіӘҒҚҢӨҰҮҺІ]/.test(trimmed)) {
        source = 'kk';
      } else if (/[а-яёА-ЯЁ]/.test(trimmed)) {
        source = 'ru';
      } else {
        source = 'en';
      }
    }

    if (source === safeTo) {
      return res.json({ translatedText: trimmed, from: source, to: safeTo, isSame: true });
    }

    const langpair = `${source}|${safeTo}`;
    const myMemoryUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(trimmed)}&langpair=${langpair}`;

    const response = await fetch(myMemoryUrl, {
      headers: { 'User-Agent': 'EduOps-Ticket-Platform/1.0' },
      signal: AbortSignal.timeout(9000)
    });

    if (!response.ok) {
      return res.json({ translatedText: trimmed, from: safeFrom, to: safeTo, fallback: true });
    }

    const data = await response.json();
    let translated = data?.responseData?.translatedText;

    if (translated && !data.quotaFinished && translated.toLowerCase() !== 'null') {
      translated = translated
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>');

      serverTranslationCache.set(cacheKey, translated);
      if (serverTranslationCache.size > 2000) {
        const firstKey = serverTranslationCache.keys().next().value;
        serverTranslationCache.delete(firstKey);
      }

      return res.json({ translatedText: translated, from: safeFrom, to: safeTo, cached: false });
    }

    res.json({ translatedText: trimmed, from: safeFrom, to: safeTo, fallback: true });
  } catch (error) {
    res.json({ translatedText: clampStr(req.body?.text, 1500), from: req.body?.from || 'auto', to: req.body?.to || 'ru', fallback: true });
  }
});

// -------------------------------------------------------------
// Database Reset Endpoint (Protected - Requires Director role & confirmation)
// -------------------------------------------------------------
app.post('/api/reset', (req, res) => {
  try {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (!isDirector(auth)) {
      return res.status(403).json({ error: 'Access denied: Only Directors can perform administrative reset' });
    }
    const { confirm } = req.body || {};
    if (confirm !== 'PERMANENT_RESET') {
      return res.status(400).json({ error: 'Missing explicit confirmation: confirm: "PERMANENT_RESET"' });
    }
    resetDatabase();
    res.json({ success: true, message: 'Administrative reset completed; all school staff and tickets preserved safely' });
  } catch (error) {
    handleServerError(res, error, 'POST /api/reset');
  }
});

// Tunnel Status Endpoint (Director ONLY)
app.get('/api/tunnel-status', (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  if (!isDirector(auth)) {
    return res.status(403).json({ error: 'Access denied' });
  }
  try {
    const tunnelFile = path.resolve(__dirname, 'data/tunnel_url.txt');
    if (fs.existsSync(tunnelFile)) {
      const url = fs.readFileSync(tunnelFile, 'utf8').trim();
      if (url) {
        return res.json({ active: true, url });
      }
    }
  } catch (e) {}
  res.json({ active: false, url: '' });
});

// -------------------------------------------------------------
// Production Static Serving
// -------------------------------------------------------------
const distDir = path.resolve(__dirname, '../dist');
if (fs.existsSync(distDir)) {
  app.use('/material-ticket-platform', express.static(distDir));
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    // If request is a GET/HEAD and does not start with /api, serve index.html
    if ((req.method === 'GET' || req.method === 'HEAD') && !req.path.startsWith('/api')) {
      return res.sendFile(path.resolve(distDir, 'index.html'));
    }
    next();
  });
}

// -------------------------------------------------------------
// Athenaeum Library System Supervisor & Keep-Alive Engine
// Ensures Library System (port 5002) is always running and healthy
// -------------------------------------------------------------
const LIBRARY_PORT = process.env.LIBRARY_PORT || 5002;
let libraryProcess = null;
let libraryRestartTimeout = null;
let isShuttingDown = false;

function checkLibraryHealth() {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${LIBRARY_PORT}/api/health`, { timeout: 2500 }, (res) => {
      resolve(res.statusCode >= 200 && res.statusCode < 400);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function startLibrarySupervisor() {
  if (isShuttingDown) return;
  const isHealthy = await checkLibraryHealth();
  if (isHealthy) {
    console.log(`📖 [Library Supervisor] Athenaeum Library System confirmed active & healthy on port ${LIBRARY_PORT}.`);
    return;
  }

  const libraryScript = path.resolve(__dirname, '../library-system/server/index.js');
  if (!fs.existsSync(libraryScript)) {
    console.warn('⚠️ [Library Supervisor] library-system/server/index.js not found at:', libraryScript);
    return;
  }

  console.log(`🚀 [Library Supervisor] Athenaeum Library System is not detected on port ${LIBRARY_PORT}. Starting supervised instance...`);
  try {
    libraryProcess = spawn(process.execPath, [libraryScript], {
      cwd: path.resolve(__dirname, '../library-system'),
      stdio: ['ignore', 'inherit', 'inherit'],
      env: { ...process.env, LIBRARY_PORT: String(LIBRARY_PORT) }
    });

    libraryProcess.on('error', (err) => {
      console.error('❌ [Library Supervisor] Failed to spawn library system:', err.message);
    });

    libraryProcess.on('exit', (code, signal) => {
      libraryProcess = null;
      if (!isShuttingDown) {
        console.warn(`⚠️ [Library Supervisor] Library process exited (code: ${code}, signal: ${signal}). Re-evaluating in 3 seconds...`);
        clearTimeout(libraryRestartTimeout);
        libraryRestartTimeout = setTimeout(startLibrarySupervisor, 3000);
      }
    });
  } catch (err) {
    console.error('❌ [Library Supervisor] Error starting library server:', err);
    clearTimeout(libraryRestartTimeout);
    libraryRestartTimeout = setTimeout(startLibrarySupervisor, 5000);
  }
}

// Check every 20 seconds to guarantee it stays alive
const libraryHealthInterval = setInterval(async () => {
  if (isShuttingDown) return;
  const alive = await checkLibraryHealth();
  if (!alive && !libraryProcess) {
    console.warn('⚠️ [Library Supervisor] Library health check missed - restarting library server...');
    startLibrarySupervisor();
  }
}, 20000);

// Endpoint to check library system status from platform (Director ONLY)
app.get('/api/library/status', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  if (!isDirector(auth)) {
    return res.status(403).json({ error: 'Access denied' });
  }
  const isHealthy = await checkLibraryHealth();
  res.json({
    online: isHealthy,
    port: Number(LIBRARY_PORT),
    supervisor: 'active',
    timestamp: new Date().toISOString()
  });
});

// Global Express error handler (prevents leaking stack traces on malformed JSON or oversized payloads)
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request payload too large' });
  }
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON payload' });
  }
  if (err) {
    return handleServerError(res, err, 'Express');
  }
  next();
});

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`EduOps Server & SQLite Database running on http://0.0.0.0:${PORT}`);
  console.log(`API endpoints accessible at http://localhost:${PORT}/api/`);
  // Ensure library system is up immediately upon server start
  startLibrarySupervisor();
});

// Graceful process termination (prevents SQLite WAL corruption on reload)
const handleShutdown = (signal) => {
  console.log(`\nReceived ${signal}. Gracefully stopping EduOps server...`);
  isShuttingDown = true;
  clearInterval(securityCleanupInterval);
  clearInterval(libraryHealthInterval);
  clearTimeout(libraryRestartTimeout);
  if (libraryProcess) {
    try {
      libraryProcess.kill('SIGTERM');
    } catch {}
  }
  server.close(() => {
    try {
      db.close();
    } catch {}
    console.log('Database and server closed.');
    process.exit(0);
  });
};

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));
