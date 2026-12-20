import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { query } from './db.js';

export const ROLES = [
  'super_admin',
  'principal',
  'deputy_principal',
  'hod',
  'accounts_officer',
  'bursar',
  'storekeeper',
  'teacher'
];

export const hashPassword = p => bcrypt.hash(p, 12);
export const verifyPassword = (p, h) => bcrypt.compare(p, h);

export const signToken = u => jwt.sign(
  { sub: u.id, role: u.role, email: u.email },
  process.env.JWT_SECRET,
  {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
    issuer: 'nyakiambi'
  }
);

export async function authenticate(req, res, next) {
  try {
    const h = req.headers.authorization || '';
    const t = h.startsWith('Bearer ') ? h.slice(7) : '';

    if (!t) {
      return res.status(401).json({ error: 'Please sign in.' });
    }

    const d = jwt.verify(t, process.env.JWT_SECRET, {
      issuer: 'nyakiambi'
    });

    const r = await query(
      'SELECT id,email,full_name,role,is_active FROM staff WHERE id=$1',
      [d.sub]
    );

    if (!r.rows[0] || !r.rows[0].is_active) {
      return res.status(401).json({ error: 'Account inactive.' });
    }

    req.user = r.rows[0];
    next();
  } catch {
    return res.status(401).json({
      error: 'Session expired. Sign in again.'
    });
  }
}

export const allow = (...roles) => (req, res, next) =>
  req.user && roles.includes(req.user.role)
    ? next()
    : res.status(403).json({ error: 'Insufficient permission.' });

export const leadership = allow(
  'super_admin',
  'principal',
  'deputy_principal'
);
