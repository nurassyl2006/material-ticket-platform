import { createRequire } from 'module';
import db from './db.js';
import { resolveDepartment } from '../src/departments.js';

const require = createRequire(import.meta.url);
const webpush = require('web-push');

const VAPID_PUBLIC_SETTING = 'vapid_public_key';
const VAPID_PRIVATE_SETTING = 'vapid_private_key';
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:support@ardingly.edu.kz';

let vapidKeys = null;

function initVapidKeys() {
  if (vapidKeys) return vapidKeys;

  const envPub = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const envPriv = (process.env.VAPID_PRIVATE_KEY || '').trim();
  if (envPub && envPriv) {
    vapidKeys = { publicKey: envPub, privateKey: envPriv };
    webpush.setVapidDetails(VAPID_SUBJECT, vapidKeys.publicKey, vapidKeys.privateKey);
    return vapidKeys;
  }

  let publicKey = db.prepare('SELECT value FROM settings WHERE key = ?').get(VAPID_PUBLIC_SETTING)?.value || '';
  let privateKey = db.prepare('SELECT value FROM settings WHERE key = ?').get(VAPID_PRIVATE_SETTING)?.value || '';

  if (!publicKey || !privateKey) {
    const generated = webpush.generateVAPIDKeys();
    publicKey = generated.publicKey;
    privateKey = generated.privateKey;
    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(VAPID_PUBLIC_SETTING, publicKey);
    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(VAPID_PRIVATE_SETTING, privateKey);
    console.log('🔔 Generated and persisted new VAPID key pair for Web Push notifications.');
  }

  vapidKeys = { publicKey, privateKey };
  webpush.setVapidDetails(VAPID_SUBJECT, vapidKeys.publicKey, vapidKeys.privateKey);
  return vapidKeys;
}

export function getVapidPublicKey() {
  return initVapidKeys().publicKey;
}

export function savePushSubscription(user, subscription, userAgent = '') {
  if (!user || !subscription || !subscription.endpoint || !subscription.keys?.p256dh || !subscription.keys?.auth) {
    throw new Error('Invalid push subscription payload');
  }

  const endpoint = String(subscription.endpoint).trim();
  if (!/^https:\/\//i.test(endpoint) || endpoint.length > 2000) {
    throw new Error('Invalid push subscription endpoint');
  }

  const p256dh = String(subscription.keys.p256dh).trim().slice(0, 500);
  const auth = String(subscription.keys.auth).trim().slice(0, 500);
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO push_subscriptions (
      endpoint, userId, roleKey, role, userName, userEmail, p256dh, auth, userAgent, createdAt, updatedAt
    ) VALUES (
      @endpoint, @userId, @roleKey, @role, @userName, @userEmail, @p256dh, @auth, @userAgent, @createdAt, @updatedAt
    )
    ON CONFLICT(endpoint) DO UPDATE SET
      userId = excluded.userId,
      roleKey = excluded.roleKey,
      role = excluded.role,
      userName = excluded.userName,
      userEmail = excluded.userEmail,
      p256dh = excluded.p256dh,
      auth = excluded.auth,
      userAgent = excluded.userAgent,
      updatedAt = excluded.updatedAt
  `).run({
    endpoint,
    userId: String(user.id || ''),
    roleKey: String(user.roleKey || user.id || ''),
    role: String(user.role || 'teacher'),
    userName: String(user.name || ''),
    userEmail: String(user.email || '').toLowerCase(),
    p256dh,
    auth,
    userAgent: String(userAgent || '').slice(0, 300),
    createdAt: now,
    updatedAt: now
  });

  return { success: true };
}

export function removePushSubscription(endpoint, userId = null) {
  if (!endpoint) return { removed: 0 };
  if (userId) {
    const info = db.prepare('DELETE FROM push_subscriptions WHERE endpoint = ? AND userId = ?').run(endpoint, userId);
    return { removed: info.changes };
  }
  const info = db.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').run(endpoint);
  return { removed: info.changes };
}

export function removePushSubscriptionsForUser(userId, roleKey = null) {
  if (!userId && !roleKey) return;
  try {
    db.prepare('DELETE FROM push_subscriptions WHERE userId = ? OR roleKey = ?').run(userId || '', roleKey || userId || '');
  } catch {}
}

export function getUserPushSubscriptionCount(userId) {
  if (!userId) return 0;
  try {
    return db.prepare('SELECT COUNT(*) as count FROM push_subscriptions WHERE userId = ?').get(userId)?.count || 0;
  } catch {
    return 0;
  }
}

async function sendToSubscriptions(rows, payload) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return { sent: 0, failed: 0, pruned: 0 };
  }

  initVapidKeys();

  const body = JSON.stringify({
    title: payload.title || 'EduOps Notification',
    message: payload.message || payload.body || 'You have a new update in EduOps.',
    ticketId: payload.ticketId || '',
    tag: payload.tag || (payload.ticketId ? `ticket-${payload.ticketId}` : `eduops-${Date.now()}`),
    url: payload.url || (payload.ticketId ? '/requests' : '/dashboard'),
    timestamp: Date.now()
  });

  let sent = 0;
  let failed = 0;
  let pruned = 0;

  await Promise.allSettled(
    rows.map(async (row) => {
      const pushSub = {
        endpoint: row.endpoint,
        keys: {
          p256dh: row.p256dh,
          auth: row.auth
        }
      };

      try {
        await webpush.sendNotification(pushSub, body, { TTL: 60 * 60 * 12 });
        sent += 1;
      } catch (err) {
        const statusCode = err?.statusCode || err?.status;
        if (statusCode === 404 || statusCode === 410) {
          try {
            db.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').run(row.endpoint);
            pruned += 1;
          } catch {}
        } else {
          failed += 1;
          console.warn(`[WebPush] Delivery failed (${statusCode || 'err'}) for ${row.userName || row.userId}:`, err?.message || err);
        }
      }
    })
  );

  return { sent, failed, pruned };
}

export async function sendPushToUser(userId, payload) {
  if (!userId) return { sent: 0, failed: 0, pruned: 0 };
  const rows = db.prepare('SELECT * FROM push_subscriptions WHERE userId = ?').all(userId);
  return sendToSubscriptions(rows, payload);
}

function shouldSubReceiveTicketEvent(sub, ticket, eventType = 'update') {
  const role = String(sub.role || '').toLowerCase();
  const subName = String(sub.userName || '').trim().toLowerCase();
  const subEmail = String(sub.userEmail || '').trim().toLowerCase();

  // Leadership and read-only observers receive all campus ticket notifications
  if (role === 'director' || role === 'admin' || role === 'observer') {
    return true;
  }

  // Ticket creator always receives updates about their own request
  if (ticket.createdById && sub.userId && ticket.createdById === sub.userId) {
    return true;
  }
  const tTeacher = String(ticket.teacherName || '').trim().toLowerCase();
  const tEmail = String(ticket.teacherEmail || '').trim().toLowerCase();
  if (subEmail && tEmail && subEmail === tEmail) return true;
  if (subName && tTeacher && (subName === tTeacher || (subName.length > 3 && (tTeacher.includes(subName) || subName.includes(tTeacher))))) {
    return true;
  }

  // Assigned worker receives updates
  const tWorker = String(ticket.assignedWorker || '').trim().toLowerCase();
  if (subName && tWorker && (subName === tWorker || (subName.length > 3 && (tWorker.includes(subName) || subName.includes(tWorker))))) {
    return true;
  }
  if (ticket.assignedRole && String(ticket.assignedRole).toLowerCase() === role) {
    return true;
  }

  // Responsible department staff receive new requests & department updates
  const deptId = resolveDepartment(ticket.department)?.id || String(ticket.department || '').toLowerCase();
  const catId = String(ticket.category || '').toLowerCase();

  if (role === 'it_support' && ['it_helpdesk', 'it'].includes(deptId)) return true;
  if ((role === 'cleaning' || role === 'cleaning_head') && deptId === 'cleaning') return true;
  if ((role === 'engineer' || role === 'head_engineer') && ['plumbing', 'electrical', 'engineering', 'carpentry', 'facilities'].includes(deptId)) return true;
  if (role === 'facilities_manager' && ['carpentry', 'event_prep', 'grounds', 'facilities', 'cleaning', 'plumbing', 'electrical'].includes(deptId)) return true;
  if (role === 'stationary_manager' && (deptId === 'stationary' || ['stationary', 'stationary_loan'].includes(catId))) return true;
  if ((role === 'storage_manager' || role === 'workerA' || role === 'workerB') && deptId !== 'stationary' && (['storage', 'other', 'furniture', 'marketing'].includes(deptId) || ['furniture', 'marketing'].includes(catId))) {
    return true;
  }
  if ((role === 'finance' || role === 'accountant') && (ticket.status === 'purchasing' || eventType === 'purchasing')) {
    return true;
  }

  return false;
}

export async function dispatchWebPushForTicketEvent({ ticket, title, message, eventType = 'update', actorUserId = null }) {
  if (!ticket) return { sent: 0, failed: 0, pruned: 0 };
  try {
    const allSubs = db.prepare('SELECT * FROM push_subscriptions').all();
    if (allSubs.length === 0) return { sent: 0, failed: 0, pruned: 0 };

    const recipients = allSubs.filter((sub) => {
      if (actorUserId && sub.userId === actorUserId) return false;
      return shouldSubReceiveTicketEvent(sub, ticket, eventType);
    });

    if (recipients.length === 0) return { sent: 0, failed: 0, pruned: 0 };

    return await sendToSubscriptions(recipients, {
      title,
      message,
      ticketId: ticket.id,
      tag: `ticket-${ticket.id}-${eventType}`,
      url: '/requests'
    });
  } catch (err) {
    console.error('[WebPush] dispatchWebPushForTicketEvent error:', err?.message || err);
    return { sent: 0, failed: 0, pruned: 0 };
  }
}

export async function dispatchWebPushForNotification(notif, actorUserId = null) {
  if (!notif) return { sent: 0, failed: 0, pruned: 0 };
  try {
    if (notif.ticketId) {
      const ticket = db.prepare('SELECT * FROM tickets WHERE id = ?').get(notif.ticketId);
      if (ticket) {
        return await dispatchWebPushForTicketEvent({
          ticket,
          title: notif.title,
          message: notif.message,
          eventType: notif.status || 'info',
          actorUserId
        });
      }
    }

    const allSubs = db.prepare('SELECT * FROM push_subscriptions').all();
    const recip = String(notif.recipientName || '').trim().toLowerCase();
    const isBroadcast = !recip || recip === 'all' || recip.includes('everyone') || recip.includes('all staff');

    const recipients = allSubs.filter((sub) => {
      if (actorUserId && sub.userId === actorUserId) return false;
      const role = String(sub.role || '').toLowerCase();
      const name = String(sub.userName || '').trim().toLowerCase();
      if (isBroadcast || role === 'director' || role === 'admin' || role === 'observer') return true;
      if (name && (recip === name || (name.length > 3 && (recip.includes(name) || name.includes(recip))))) return true;
      if (role === 'it_support' && (recip.includes('it') || recip.includes('helpdesk'))) return true;
      if ((role === 'cleaning' || role === 'cleaning_head') && recip.includes('clean')) return true;
      if ((role === 'engineer' || role === 'head_engineer') && (recip.includes('engineer') || recip.includes('maintenance') || recip.includes('plumb') || recip.includes('electric'))) return true;
      if (role === 'stationary_manager' && (recip.includes('station') || recip.includes('канцеляр'))) return true;
      if ((role === 'storage_manager' || role === 'workerA' || role === 'workerB') && (recip.includes('storage') || recip.includes('warehouse'))) return true;
      if (role === 'facilities_manager' && recip.includes('facilities')) return true;
      return false;
    });

    if (recipients.length === 0) return { sent: 0, failed: 0, pruned: 0 };
    return await sendToSubscriptions(recipients, {
      title: notif.title,
      message: notif.message,
      ticketId: notif.ticketId || '',
      tag: notif.id,
      url: '/dashboard'
    });
  } catch (err) {
    console.error('[WebPush] dispatchWebPushForNotification error:', err?.message || err);
    return { sent: 0, failed: 0, pruned: 0 };
  }
}
