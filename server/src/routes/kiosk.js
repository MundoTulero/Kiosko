import { Router } from 'express';
import pool from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.get('/apps', authMiddleware, async (req, res) => {
  const [rows] = await pool.query(
    'SELECT id, name, exe_path AS exePath, icon_path AS iconPath, is_active AS isActive, created_at AS createdAt FROM apps ORDER BY name'
  );
  // load assignments
  const [assign] = await pool.query('SELECT app_id, project_id FROM portal_app_projects');
  const mapping = assign.reduce((acc, r) => {
    if (!acc[r.app_id]) acc[r.app_id] = [];
    acc[r.app_id].push(r.project_id);
    return acc;
  }, {});
  res.json(rows.map(r => ({ ...r, projectIds: mapping[r.id] || [] })));
});

router.get('/apps/:id/projects', authMiddleware, async (req, res) => {
  const { id } = req.params;
  const [rows] = await pool.query(
    `SELECT p.id, p.name, p.area_id, a.name AS areaName
     FROM portal_app_projects ap
     JOIN portal_projects p ON p.id = ap.project_id
     LEFT JOIN portal_areas a ON a.id = p.area_id
     WHERE ap.app_id = ?`,
    [id]
  );
  res.json(rows);
});

router.put('/apps/:id/projects', authMiddleware, async (req, res) => {
  const { id } = req.params;
  const { projectIds } = req.body || {};
  if (!Array.isArray(projectIds)) {
    return res.status(400).json({ error: 'projectIds debe ser un array' });
  }
  const uniq = [...new Set(projectIds.map((p) => Number(p)))].filter(n => !Number.isNaN(n));
  await pool.query('DELETE FROM portal_app_projects WHERE app_id = ?', [id]);
  if (uniq.length) {
    const values = uniq.map((p) => [id, p]);
    await pool.query('INSERT INTO portal_app_projects (app_id, project_id) VALUES ?', [values]);
  }
  res.json({ ok: true });
});

router.post('/apps', authMiddleware, async (req, res) => {
  const { name, exePath, iconPath, isActive = true } = req.body || {};
  if (!name || !exePath) return res.status(400).json({ error: 'name y exePath son requeridos' });
  const [ins] = await pool.query(
    'INSERT INTO apps (name, exe_path, icon_path, is_active) VALUES (?, ?, ?, ?)',
    [name, exePath, iconPath || null, isActive ? 1 : 0]
  );
  res.status(201).json({ id: ins.insertId });
});

router.patch('/apps/:id', authMiddleware, async (req, res) => {
  const { id } = req.params;
  const { name, exePath, iconPath, isActive } = req.body || {};
  const fields = [];
  const params = [];
  if (name !== undefined) { fields.push('name = ?'); params.push(name); }
  if (exePath !== undefined) { fields.push('exe_path = ?'); params.push(exePath); }
  if (iconPath !== undefined) { fields.push('icon_path = ?'); params.push(iconPath); }
  if (isActive !== undefined) { fields.push('is_active = ?'); params.push(isActive ? 1 : 0); }
  if (fields.length) {
    params.push(id);
    await pool.query(`UPDATE apps SET ${fields.join(', ')} WHERE id = ?`, params);
  }
  res.json({ ok: true });
});

// Daily Summary (Grouped by User and Date)
router.get('/daily-summary', authMiddleware, async (req, res) => {
    try {
        const page = Math.max(Number(req.query.page || 1), 1);
        const limit = Math.min(Number(req.query.limit || 50), 1000);
        const offset = (page - 1) * limit;
        const { date, search } = req.query;

        let whereClause = '1=1';
        const params = [];

        if (date) {
            // Adjust filter to match local date
            whereClause += ' AND DATE(CONVERT_TZ(l.start_time, "+00:00", "-05:00")) = ?';
            params.push(date);
        }

        if (search) {
            whereClause += ' AND (u.username LIKE ? OR u.display_name LIKE ?)';
            params.push(`%${search}%`, `%${search}%`);
        }

        // Count total groups
        const [countResult] = await pool.query(`
            SELECT COUNT(DISTINCT l.user_id, DATE(CONVERT_TZ(l.start_time, "+00:00", "-05:00"))) as total
            FROM user_time_logs l
            JOIN users u ON u.id = l.user_id
            WHERE ${whereClause}
        `, params);
        
        const total = countResult[0]?.total || 0;

        // Fetch grouped data
        const [rows] = await pool.query(`
            SELECT 
                l.user_id,
                u.username,
                u.display_name,
                DATE(CONVERT_TZ(l.start_time, '+00:00', '-05:00')) as log_date,
                MIN(l.start_time) as first_activity,
                MAX(l.end_time) as last_activity,
                SUM(l.duration_seconds) as total_duration,
                COUNT(*) as events_count
            FROM user_time_logs l
            JOIN users u ON u.id = l.user_id
            WHERE ${whereClause}
            GROUP BY l.user_id, DATE(CONVERT_TZ(l.start_time, '+00:00', '-05:00'))
            ORDER BY log_date DESC, u.display_name ASC
            LIMIT ? OFFSET ?
        `, [...params, limit, offset]);

        res.json({
            data: rows.map(r => ({
                userId: r.user_id,
                username: r.username,
                displayName: r.display_name,
                date: r.log_date, // This will be local date
                firstActivity: r.first_activity,
                lastActivity: r.last_activity,
                totalDurationSeconds: r.total_duration,
                eventsCount: r.events_count
            })),
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Daily Details (Specific logs for a user and date)
        router.get('/daily-details', authMiddleware, async (req, res) => {
            try {
                const { userId, date } = req.query;
                if (!userId || !date) {
                    return res.status(400).json({ error: 'userId and date are required' });
                }
        
                // Filter by local date (-05:00)
                const [rows] = await pool.query(`
                    SELECT 
                        l.id,
                        l.status_code,
                        l.start_time,
                        l.end_time,
                        l.duration_seconds
                    FROM user_time_logs l
                    WHERE l.user_id = ? 
                      AND DATE(CONVERT_TZ(l.start_time, '+00:00', '-05:00')) = ?
                    ORDER BY l.start_time DESC
                `, [userId, date]);
        
                res.json(rows.map(r => ({
                    id: r.id,
                    status: String(r.status_code || '').toLowerCase(), // Ensure status_code is string
                    startTime: r.start_time,
                    endTime: r.end_time,
                    durationSeconds: r.duration_seconds
                })));
            } catch (error) {
                console.error(error);
                res.status(500).json({ error: 'Internal Server Error' });
            }
        });

// Legacy endpoint kept for compatibility if needed, but updated to support pagination
router.get('/time-logs', authMiddleware, async (req, res) => {
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Number(req.query.limit || 50), 1000);
  const offset = (page - 1) * limit;

  // Optional: Filter by user or date range
  const { userId, from, to } = req.query;
  
  let whereClause = '1=1';
  const params = [];

  if (userId) {
    whereClause += ' AND l.user_id = ?';
    params.push(userId);
  }

  // Count total for pagination
  const [countResult] = await pool.query(
    `SELECT COUNT(*) as total FROM user_time_logs l WHERE ${whereClause}`,
    params
  );
  const total = countResult[0].total;

  // Fetch logs
  const [rows] = await pool.query(
    `SELECT l.id, l.user_id, l.status_code, l.start_time, l.end_time, l.duration_seconds,
            u.username, u.domain_name, u.display_name
     FROM user_time_logs l
     LEFT JOIN users u ON u.id = l.user_id
     WHERE ${whereClause}
     ORDER BY l.start_time DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  res.json({
    data: rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      username: r.username,
      displayName: r.display_name,
      domain: r.domain_name,
      status: String(r.status_code).toLowerCase(),
      startTime: r.start_time,
      endTime: r.end_time,
      durationSeconds: r.duration_seconds
    })),
    pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
    }
  });
});

export default router;
