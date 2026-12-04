import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { config } from './config.js';
import { get, nowIso, run } from './db.js';

/* ---------------- Roles & permissions ---------------- */
export const ROLES = {
  owner: 'صاحب المطعم',
  manager: 'مدير فرع',
  cashier: 'كاشير',
  kitchen: 'مطبخ',
  driver: 'مندوب',
};

// الصلاحية → الأدوار المسموح لها
export const PERMISSIONS = {
  orders:    ['owner', 'manager', 'cashier', 'kitchen', 'driver'],
  kitchen:   ['owner', 'manager', 'cashier', 'kitchen'],
  delivery:  ['owner', 'manager', 'cashier', 'driver'],
  catalog:   ['owner', 'manager'],
  inventory: ['owner', 'manager', 'kitchen'],
  offers:    ['owner', 'manager'],
  customers: ['owner', 'manager', 'cashier'],
  reviews:   ['owner', 'manager'],
  reports:   ['owner', 'manager'],
  cms:       ['owner', 'manager'],
  staff:     ['owner'],
  settings:  ['owner'],
  logs:      ['owner', 'manager'],
  dashboard: ['owner', 'manager', 'cashier'],
};
export const permissionsFor = (role) => Object.keys(PERMISSIONS).filter((p) => PERMISSIONS[p].includes(role));

/* ---------------- Passwords (scrypt) ---------------- */
export function hashPassword(pw) {
  const salt = randomBytes(16);
  const hash = scryptSync(pw, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}
export function verifyPassword(pw, stored) {
  const [alg, saltHex, hashHex] = String(stored).split('$');
  if (alg !== 'scrypt') return false;
  const hash = scryptSync(pw, Buffer.from(saltHex, 'hex'), 64);
  return timingSafeEqual(hash, Buffer.from(hashHex, 'hex'));
}
export const validPassword = (pw) => typeof pw === 'string' && pw.length >= 8 && pw.length <= 128;

/* ---------------- Signed tokens (HMAC-SHA256) ---------------- */
const b64 = (s) => Buffer.from(s).toString('base64url');
const sign = (data) => createHmac('sha256', config.authSecret).update(data).digest('base64url');

export function issueToken(user) {
  const payload = { uid: user.id, v: user.token_version, exp: Date.now() + config.tokenHours * 3600_000 };
  const body = b64(JSON.stringify(payload));
  return `${body}.${sign(body)}`;
}

export function readToken(token) {
  if (!token || typeof token !== 'string') return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = sign(body);
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  let p;
  try { p = JSON.parse(Buffer.from(body, 'base64url').toString()); } catch { return null; }
  if (!p.exp || p.exp < Date.now()) return null;
  const user = get('SELECT id, name, email, role, active, token_version FROM users WHERE id = ?', p.uid);
  if (!user || !user.active || user.token_version !== p.v) return null;
  return user;
}

/* ---------------- Express middleware ---------------- */
let lastSeenWrite = new Map();
export function requireAuth(req, res, next) {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : req.query.token;
  const user = readToken(token);
  if (!user) return res.status(401).json({ error: 'لازم تسجّل دخول تاني' });
  req.user = user;
  const last = lastSeenWrite.get(user.id) || 0;
  if (Date.now() - last > 60_000) {
    lastSeenWrite.set(user.id, Date.now());
    run('UPDATE users SET last_seen = ? WHERE id = ?', nowIso(), user.id);
  }
  next();
}

export const can = (perm) => (req, res, next) => {
  if (!PERMISSIONS[perm]?.includes(req.user?.role)) return res.status(403).json({ error: 'مش عندك صلاحية للعملية دي' });
  next();
};

/* ---------------- Simple in-memory rate limiter ---------------- */
export function rateLimit({ windowMs, max, message }) {
  const hits = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  }, windowMs).unref();
  return (req, res, next) => {
    const key = req.ip;
    const now = Date.now();
    const h = hits.get(key);
    if (!h || h.reset < now) { hits.set(key, { n: 1, reset: now + windowMs }); return next(); }
    h.n += 1;
    if (h.n > max) {
      res.set('Retry-After', Math.ceil((h.reset - now) / 1000));
      return res.status(429).json({ error: message || 'محاولات كتير — استنى شوية وجرّب تاني' });
    }
    next();
  };
}
