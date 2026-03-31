import crypto from 'crypto';
import pool from '../db.js';

export async function authMiddleware(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  try {
    const [rows] = await pool.query(
      'SELECT id, user_id FROM portal_sessions WHERE token_hash = ? AND revoked_at IS NULL AND expires_at > NOW()',
      [tokenHash]
    );
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    req.userId = rows[0].user_id;
    next();
  } catch {
    res.status(500).json({ error: 'Internal' });
  }
}

