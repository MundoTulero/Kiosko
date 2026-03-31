import { Router } from 'express';
import pool from '../db.js';
import { authMiddleware } from '../middleware/auth.js';
import argon2 from 'argon2';

const router = Router();

router.get('/users', authMiddleware, async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const search = req.query.search || '';
  const offset = (page - 1) * limit;

  const params = [];
  let whereSQL = '';

  if (search) {
    whereSQL = 'WHERE (u.email LIKE ? OR u.full_name LIKE ? OR u.document_id LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  // Get total count
  const [countRows] = await pool.query(
    `SELECT COUNT(DISTINCT u.id) as total FROM portal_users u ${whereSQL}`,
    params
  );
  const total = countRows[0].total;

  // Get data
  const [rows] = await pool.query(
    `SELECT u.id, u.email, u.full_name, u.document_id, u.is_active, u.area_id, u.project_id,
            a.name AS area_name, p.name AS project_name,
            GROUP_CONCAT(r.name ORDER BY r.name) AS roles
     FROM portal_users u
     LEFT JOIN portal_user_roles ur ON ur.user_id = u.id
     LEFT JOIN portal_roles r ON r.id = ur.role_id
     LEFT JOIN portal_areas a ON a.id = u.area_id
     LEFT JOIN portal_projects p ON p.id = u.project_id
     ${whereSQL}
     GROUP BY u.id
     ORDER BY u.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const data = rows.map((r) => ({
    id: r.id,
    email: r.email,
    fullName: r.full_name,
    documentId: r.document_id || null,
    active: !!r.is_active,
    roles: r.roles ? r.roles.split(',') : [],
    area: r.area_name || null,
    areaId: r.area_id || null,
    project: r.project_name || null,
    projectId: r.project_id || null
  }));

  res.json({
    data,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  });
});

router.post('/users', authMiddleware, async (req, res) => {
  const { email, fullName, documentId, password, roles = [], active = true, areaId = null, projectId = null } = req.body || {};
  if (!email || !fullName || !documentId || !password) {
    return res.status(400).json({ error: 'Faltan campos requeridos' });
  }
  try {
    const [exists] = await pool.query('SELECT id FROM portal_users WHERE email = ?', [email]);
    if (exists.length > 0) {
      return res.status(409).json({ error: 'El correo ya está registrado' });
    }
    const hash = await argon2.hash(password);
    const [ins] = await pool.query(
      'INSERT INTO portal_users (email, password_hash, full_name, document_id, is_active, area_id, project_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [email, hash, fullName, documentId, active ? 1 : 0, areaId, projectId]
    );
    const userId = ins.insertId;
    if (Array.isArray(roles) && roles.length) {
      // normaliza nombres a mayúsculas
      const up = roles.map((r) => String(r).toUpperCase());
      const [roleRows] = await pool.query(
        `SELECT id, name FROM portal_roles WHERE name IN (${up.map(() => '?').join(',')})`,
        up
      );
      if (roleRows.length) {
        const values = roleRows.map((r) => [userId, r.id]);
        await pool.query('INSERT IGNORE INTO portal_user_roles (user_id, role_id) VALUES ?', [values]);
      }
    }
    res.status(201).json({ id: userId });
  } catch {
    res.status(500).json({ error: 'Internal' });
  }
});

router.patch('/users/:id', authMiddleware, async (req, res) => {
  const { id } = req.params;
  const { email, fullName, documentId, password, active, roles, areaId, projectId } = req.body || {};
  try {
    // update main fields
    const fields = [];
    const params = [];
    if (email) { fields.push('email = ?'); params.push(email); }
    if (fullName) { fields.push('full_name = ?'); params.push(fullName); }
    if (documentId !== undefined) { fields.push('document_id = ?'); params.push(documentId || null); }
    if (typeof active === 'boolean') { fields.push('is_active = ?'); params.push(active ? 1 : 0); }
    if (areaId !== undefined) { fields.push('area_id = ?'); params.push(areaId || null); }
    if (projectId !== undefined) { fields.push('project_id = ?'); params.push(projectId || null); }
    if (password) {
      const hash = await argon2.hash(password);
      fields.push('password_hash = ?'); params.push(hash);
    }
    if (fields.length) {
      params.push(id);
      await pool.query(`UPDATE portal_users SET ${fields.join(', ')} WHERE id = ?`, params);
    }
    // replace roles if provided
    if (Array.isArray(roles)) {
      await pool.query('DELETE FROM portal_user_roles WHERE user_id = ?', [id]);
      if (roles.length) {
        const up = roles.map((r) => String(r).toUpperCase());
        const [roleRows] = await pool.query(
          `SELECT id FROM portal_roles WHERE name IN (${up.map(() => '?').join(',')})`,
          up
        );
        if (roleRows.length) {
          const values = roleRows.map((r) => [id, r.id]);
          await pool.query('INSERT IGNORE INTO portal_user_roles (user_id, role_id) VALUES ?', [values]);
        }
      }
    }
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Internal' });
  }
});

router.post('/users/:id/deactivate', authMiddleware, async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('UPDATE portal_users SET is_active = 0 WHERE id = ?', [id]);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Internal' });
  }
});

router.post('/events/status-change', authMiddleware, async (req, res) => {
  const { status } = req.body || {};
  if (!status) {
    return res.status(400).json({ error: 'Missing status' });
  }
  await pool.query(
    'INSERT INTO portal_user_status_changes (portal_user_id, status_code) VALUES (?, ?)',
    [req.userId, status]
  );
  res.json({ ok: true });
});

router.get('/me', authMiddleware, async (req, res) => {
  const userId = req.userId;
  const [rows] = await pool.query(
    `SELECT u.id, u.email, u.full_name, u.document_id, u.is_active, u.area_id, u.project_id,
            a.name AS area_name, p.name AS project_name,
            GROUP_CONCAT(r.name ORDER BY r.name) AS roles
     FROM portal_users u
     LEFT JOIN portal_user_roles ur ON ur.user_id = u.id
     LEFT JOIN portal_roles r ON r.id = ur.role_id
     LEFT JOIN portal_areas a ON a.id = u.area_id
     LEFT JOIN portal_projects p ON p.id = u.project_id
     WHERE u.id = ?
     GROUP BY u.id`,
    [userId]
  );
  if (!rows.length) return res.status(404).json({ error: 'Not found' });
  const u = rows[0];
  res.json({
    id: u.id,
    email: u.email,
    fullName: u.full_name,
    documentId: u.document_id || null,
    active: !!u.is_active,
    roles: u.roles ? u.roles.split(',') : [],
    area: u.area_name || null,
    areaId: u.area_id || null,
    project: u.project_name || null,
    projectId: u.project_id || null
  });
});

export default router;
