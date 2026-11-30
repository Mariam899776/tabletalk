import crypto from 'node:crypto';
import { db } from './db.js';

const SESSION_DAYS = 7;

/**
 * Passwords are hashed with scrypt from Node's built-in crypto module:
 * a random salt per password, no extra dependency, and no plain text stored.
 */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  const [salt, hash] = String(stored || '').split(':');
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = crypto.scryptSync(String(password), salt, 64);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

export function createSession(ownerId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token, owner_id, expires_at) VALUES (?, ?, ?)').run(
    token,
    ownerId,
    expiresAt,
  );
  return token;
}

export function deleteSession(token) {
  db.prepare('DELETE FROM sessions WHERE token = ?').run(String(token || ''));
}

export function ownerFromToken(token) {
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT o.id AS owner_id, o.email, o.restaurant_id, r.slug, r.name, s.expires_at
         FROM sessions s
         JOIN owners o      ON o.id = s.owner_id
         JOIN restaurants r ON r.id = o.restaurant_id
        WHERE s.token = ?`,
    )
    .get(String(token));
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    deleteSession(token);
    return null;
  }
  return row;
}

/** Express middleware: requires "Authorization: Bearer <token>". */
export function requireOwner(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const owner = ownerFromToken(token);
  if (!owner) return res.status(401).json({ error: 'unauthorized' });
  req.owner = owner;
  req.restaurantId = owner.restaurant_id;
  next();
}
