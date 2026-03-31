import { Router } from 'express';
import pool from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// Areas
router.get('/areas', authMiddleware, async (req, res) => {
  const [rows] = await pool.query(
    `SELECT id, name, description, manager, employee_count, is_active
     FROM portal_areas
     WHERE is_active = 1
     ORDER BY id DESC`
  );
  res.json(
    rows.map(r => ({
      id: r.id,
      name: r.name,
      description: r.description || '',
      manager: r.manager || 'Sin Asignar',
      employeeCount: r.employee_count || 0
    }))
  );
});

router.post('/areas', authMiddleware, async (req, res) => {
  const { name, description, manager, employeeCount = 0 } = req.body || {};
  if (!name) return res.status(400).json({ error: 'name es requerido' });
  try {
    const [ins] = await pool.query(
      'INSERT INTO portal_areas (name, description, manager, employee_count, is_active) VALUES (?, ?, ?, ?, 1)',
      [name, description || null, manager || null, Number(employeeCount) || 0]
    );
    res.status(201).json({ id: ins.insertId });
  } catch (e) {
    res.status(500).json({ error: 'Internal' });
  }
});

router.patch('/areas/:id', authMiddleware, async (req, res) => {
  const { id } = req.params;
  const { name, description, manager, employeeCount, isActive } = req.body || {};
  const fields = [];
  const params = [];
  if (name != null) { fields.push('name = ?'); params.push(name); }
  if (description !== undefined) { fields.push('description = ?'); params.push(description || null); }
  if (manager !== undefined) { fields.push('manager = ?'); params.push(manager || null); }
  if (employeeCount !== undefined) { fields.push('employee_count = ?'); params.push(Number(employeeCount) || 0); }
  if (isActive !== undefined) { fields.push('is_active = ?'); params.push(isActive ? 1 : 0); }
  if (!fields.length) return res.json({ ok: true });
  params.push(id);
  await pool.query(`UPDATE portal_areas SET ${fields.join(', ')} WHERE id = ?`, params);
  res.json({ ok: true });
});

router.delete('/areas/:id', authMiddleware, async (req, res) => {
  const { id } = req.params;
  await pool.query('UPDATE portal_areas SET is_active = 0 WHERE id = ?', [id]);
  res.json({ ok: true });
});

// Projects
router.get('/projects', authMiddleware, async (req, res) => {
  const { areaId } = req.query;
  const where = ['is_active = 1'];
  const params = [];
  if (areaId) { where.push('area_id = ?'); params.push(areaId); }
  const [rows] = await pool.query(
    `SELECT id, name, description, area_id, status, is_active
     FROM portal_projects
     WHERE ${where.join(' AND ')}
     ORDER BY id DESC`,
    params
  );
  res.json(
    rows.map(r => ({
      id: r.id,
      name: r.name,
      description: r.description || '',
      areaId: String(r.area_id),
      status: r.status
    }))
  );
});

router.post('/projects', authMiddleware, async (req, res) => {
  const { name, description, areaId, status = 'Active' } = req.body || {};
  if (!name || !areaId) return res.status(400).json({ error: 'name y areaId son requeridos' });
  await pool.query(
    'INSERT INTO portal_projects (name, description, area_id, status, is_active) VALUES (?, ?, ?, ?, 1)',
    [name, description || null, areaId, status]
  );
  res.status(201).json({ ok: true });
});

router.patch('/projects/:id', authMiddleware, async (req, res) => {
  const { id } = req.params;
  const { name, description, areaId, status, isActive } = req.body || {};
  const fields = [];
  const params = [];
  if (name != null) { fields.push('name = ?'); params.push(name); }
  if (description !== undefined) { fields.push('description = ?'); params.push(description || null); }
  if (areaId !== undefined) { fields.push('area_id = ?'); params.push(areaId); }
  if (status !== undefined) { fields.push('status = ?'); params.push(status); }
  if (isActive !== undefined) { fields.push('is_active = ?'); params.push(isActive ? 1 : 0); }
  if (!fields.length) return res.json({ ok: true });
  params.push(id);
  await pool.query(`UPDATE portal_projects SET ${fields.join(', ')} WHERE id = ?`, params);
  res.json({ ok: true });
});

router.delete('/projects/:id', authMiddleware, async (req, res) => {
  const { id } = req.params;
  await pool.query('UPDATE portal_projects SET is_active = 0 WHERE id = ?', [id]);
  res.json({ ok: true });
});

export default router;
