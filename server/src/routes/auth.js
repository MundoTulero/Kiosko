import { Router } from 'express';
import pool from '../db.js';
import argon2 from 'argon2';
import crypto from 'crypto';
import { randomUUID } from 'node:crypto';

const router = Router();

const hashToken = (t) => crypto.createHash('sha256').update(t).digest('hex');

const validatePassword = (password) => {
  const minLength = 14;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  return password.length >= minLength && hasUpper && hasLower && hasNumber && hasSpecial;
};

router.post('/bootstrap', async (req, res) => {
  try {
    const token = req.headers['x-bootstrap-token'];
    if (!process.env.BOOTSTRAP_TOKEN || token !== process.env.BOOTSTRAP_TOKEN) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const { email, password, fullName } = req.body || {};
    if (!email || !password || !fullName) {
      return res.status(400).json({ error: 'Missing fields' });
    }
    const [exists] = await pool.query('SELECT id FROM portal_users WHERE email = ?', [email]);
    if (exists.length > 0) {
      return res.json({ ok: true });
    }
    const password_hash = await argon2.hash(password);
    const [result] = await pool.query(
      'INSERT INTO portal_users (email, password_hash, full_name, is_active, password_changed_at) VALUES (?, ?, ?, 1, NOW())',
      [email, password_hash, fullName]
    );
    // Add to history
    await pool.query('INSERT INTO portal_password_history (user_id, password_hash) VALUES (?, ?)', [result.insertId, password_hash]);
    res.json({ ok: true, userId: result.insertId });
  } catch (e) {
    res.status(500).json({ error: 'Internal' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Missing credentials' });
    }
    const [rows] = await pool.query(
      `SELECT u.id, u.email, u.password_hash, u.full_name, u.password_changed_at,
              a.name AS area_name, p.name AS project_name
       FROM portal_users u
       LEFT JOIN portal_areas a ON a.id = u.area_id
       LEFT JOIN portal_projects p ON p.id = u.project_id
       WHERE u.email = ? AND u.is_active = 1`,
      [email]
    );
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const user = rows[0];
    const isValid = await argon2.verify(user.password_hash, password);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check if password expired (30 days)
    const now = new Date();
    const passwordChangedAt = user.password_changed_at ? new Date(user.password_changed_at) : now;
    const thirtyDaysInMs = 30 * 24 * 60 * 60 * 1000;
    const requirePasswordChange = (now.getTime() - passwordChangedAt.getTime()) > thirtyDaysInMs;

    const token = randomUUID();
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + (Number(process.env.SESSION_TTL_MS) || 28800000));
    await pool.query(
      'INSERT INTO portal_sessions (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
      [user.id, tokenHash, expiresAt]
    );
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        areaName: user.area_name,
        projectName: user.project_name
      },
      requirePasswordChange
    });
  } catch (e) {
    res.status(500).json({ error: 'Internal' });
  }
});

router.post('/change-password', async (req, res) => {
  try {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    const tokenHash = hashToken(token);
    const [sessions] = await pool.query(
      'SELECT user_id FROM portal_sessions WHERE token_hash = ? AND revoked_at IS NULL AND expires_at > NOW()',
      [tokenHash]
    );
    if (sessions.length === 0) return res.status(401).json({ error: 'Unauthorized' });
    const userId = sessions[0].user_id;

    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Missing fields' });

    const [users] = await pool.query('SELECT password_hash FROM portal_users WHERE id = ?', [userId]);
    const user = users[0];

    const currentOk = await argon2.verify(user.password_hash, currentPassword);
    if (!currentOk) return res.status(400).json({ error: 'Current password incorrect' });

    if (!validatePassword(newPassword)) {
      return res.status(400).json({ error: 'Password does not meet requirements (min 14 chars, uppercase, lowercase, numbers, special)' });
    }

    // Check history (cannot repeat previous passwords)
    const [history] = await pool.query('SELECT password_hash FROM portal_password_history WHERE user_id = ?', [userId]);
    for (const h of history) {
      if (await argon2.verify(h.password_hash, newPassword)) {
        return res.status(400).json({ error: 'Cannot reuse a previous password' });
      }
    }

    const newHash = await argon2.hash(newPassword);
    await pool.query(
      'UPDATE portal_users SET password_hash = ?, password_changed_at = NOW() WHERE id = ?',
      [newHash, userId]
    );
    await pool.query('INSERT INTO portal_password_history (user_id, password_hash) VALUES (?, ?)', [userId, newHash]);

    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'Internal' });
  }
});

router.post('/reset-password/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body || {};
    if (!newPassword) return res.status(400).json({ error: 'Missing new password' });

    if (!validatePassword(newPassword)) {
      return res.status(400).json({ error: 'Password does not meet requirements' });
    }

    const newHash = await argon2.hash(newPassword);
    await pool.query(
      'UPDATE portal_users SET password_hash = ?, password_changed_at = DATE_SUB(NOW(), INTERVAL 31 DAY) WHERE id = ?',
      [newHash, id]
    );

    await pool.query('INSERT INTO portal_password_history (user_id, password_hash) VALUES (?, ?)', [id, newHash]);

    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'Internal' });
  }
});

router.post('/logout', async (req, res) => {
  try {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!token) {
      return res.json({ ok: true });
    }
    const tokenHash = hashToken(token);
    await pool.query('UPDATE portal_sessions SET revoked_at = NOW() WHERE token_hash = ?', [tokenHash]);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'Internal' });
  }
});

export default router;
