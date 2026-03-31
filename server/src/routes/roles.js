import { Router } from 'express';
import pool from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.get('/roles', authMiddleware, async (req, res) => {
  const [rows] = await pool.query('SELECT id, name, description FROM portal_roles ORDER BY id');
  res.json(rows);
});

router.get('/roles/:id/pages', authMiddleware, async (req, res) => {
  const { id } = req.params;
  const [rows] = await pool.query('SELECT page_key FROM portal_role_pages WHERE role_id = ?', [id]);
  res.json(rows.map((r) => r.page_key));
});

router.put('/roles/:id/pages', authMiddleware, async (req, res) => {
  const { id } = req.params;
  const { pages } = req.body || {};
  if (!Array.isArray(pages)) {
    return res.status(400).json({ error: 'pages debe ser un array' });
  }
  const uniq = [...new Set(pages.map((p) => String(p)))];
  await pool.query('DELETE FROM portal_role_pages WHERE role_id = ?', [id]);
  if (uniq.length) {
    const values = uniq.map((p) => [id, p]);
    await pool.query('INSERT INTO portal_role_pages (role_id, page_key) VALUES ?', [values]);
  }
  res.json({ ok: true });
});

router.get('/me/pages', authMiddleware, async (req, res) => {
  const userId = req.userId;
  const [rows] = await pool.query(
    `SELECT DISTINCT prp.page_key
     FROM portal_user_roles pur
     JOIN portal_role_pages prp ON prp.role_id = pur.role_id
     WHERE pur.user_id = ?`,
    [userId]
  );
  res.json(rows.map((r) => r.page_key));
});

router.post('/roles', authMiddleware, async (req, res) => {
  const { name } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Falta el nombre' });
  const up = String(name).toUpperCase();
  try {
    const [exists] = await pool.query('SELECT id FROM portal_roles WHERE name = ?', [up]);
    if (exists.length) return res.status(409).json({ error: 'El rol ya existe' });
    const [ins] = await pool.query('INSERT INTO portal_roles (name) VALUES (?)', [up]);
    res.status(201).json({ id: ins.insertId, name: up });
  } catch {
    res.status(500).json({ error: 'Error interno' });
  }
});

export default router;

