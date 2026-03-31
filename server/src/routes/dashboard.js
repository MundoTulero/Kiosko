import { Router } from 'express';
import pool from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// Dashboard Stats
router.get('/dashboard/stats', authMiddleware, async (req, res) => {
  try {
    // 1. Total Users (Portal Users - Employees)
    const [totalRows] = await pool.query('SELECT COUNT(*) as count FROM portal_users WHERE is_active = 1');
    const totalUsers = totalRows[0].count;

    // 2. Connected Users (Kiosk Sessions)
    // Active sessions in 'sessions' table linked to active portal_users
    // Assuming users.username = portal_users.document_id based on typical setup
    const [connectedRows] = await pool.query(`
      SELECT COUNT(DISTINCT pu.id) as count 
      FROM portal_users pu
      JOIN users u ON u.username = pu.document_id
      JOIN sessions s ON s.user_id = u.id
      WHERE pu.is_active = 1 AND s.session_end IS NULL
    `);
    const connectedUsers = connectedRows[0].count;

    const [trendRows] = await pool.query(`
      SELECT DATE(session_start) as day, COUNT(DISTINCT user_id) as count
      FROM sessions
      WHERE session_start >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
      GROUP BY DATE(session_start)
      ORDER BY DATE(session_start)
    `);
    const trendMap = new Map(trendRows.map(r => [String(r.day), Number(r.count)]));
    const trends = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const key = d.toISOString().slice(0, 10);
      return {
        time: key,
        users: trendMap.get(key) || 0
      };
    });

    // 3. Distribution by Project
    const [projectRows] = await pool.query(`
      SELECT p.name as projectName, COUNT(pu.id) as count
      FROM portal_users pu
      LEFT JOIN portal_projects p ON p.id = pu.project_id
      WHERE pu.is_active = 1
      GROUP BY p.name
      ORDER BY count DESC
    `);

    const distribution = projectRows.map(row => ({
      name: row.projectName || 'Sin Proyecto',
      value: row.count,
      percentage: totalUsers > 0 ? Math.round((row.count / totalUsers) * 100) : 0
    }));

    res.json({
      users: {
        total: totalUsers,
        connected: connectedUsers,
        disconnected: totalUsers - connectedUsers
      },
      trends,
      distribution
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Monitoring Data (Real-time Status)
router.get('/dashboard/monitoring', authMiddleware, async (req, res) => {
  try {
    const { search } = req.query;
    // Main query joining 4 tables as requested:
    // portal_users (employees) -> users (kiosk accounts) -> sessions (active session) -> user_time_logs (status)
    let query = `
      SELECT 
        pu.id as portal_id,
        u.id as kiosk_user_id,
        pu.full_name as name, 
        pu.email,
        pu.document_id as documentId,
        a.name as department,
        p.name as project,
        r.name as role,
        
        -- Device Info
        d.ip_address,
        d.mac_address,
        d.hostname,

        -- Connection Status (from sessions table)
        CASE WHEN s.id IS NOT NULL THEN 1 ELSE 0 END as is_connected,
        
        -- Last Activity Status (from user_time_logs)
        (SELECT status_code FROM user_time_logs utl WHERE utl.user_id = u.id ORDER BY utl.start_time DESC LIMIT 1) as last_status_code,
        (SELECT start_time FROM user_time_logs utl WHERE utl.user_id = u.id ORDER BY utl.start_time DESC LIMIT 1) as status_start_time,
        
        -- Duration in current status
        TIMESTAMPDIFF(SECOND, 
          (SELECT start_time FROM user_time_logs utl WHERE utl.user_id = u.id ORDER BY utl.start_time DESC LIMIT 1), 
          NOW()
        ) as status_duration_seconds

      FROM portal_users pu
      LEFT JOIN users u ON u.username = pu.document_id
      LEFT JOIN sessions s ON s.user_id = u.id AND s.session_end IS NULL
      LEFT JOIN devices d ON d.id = s.device_id
      LEFT JOIN portal_areas a ON a.id = pu.area_id
      LEFT JOIN portal_projects p ON p.id = pu.project_id
      LEFT JOIN portal_user_roles ur ON ur.user_id = pu.id
      LEFT JOIN portal_roles r ON r.id = ur.role_id
      WHERE pu.is_active = 1
    `;

    const params = [];
    if (search) {
      query += ` AND (pu.full_name LIKE ? OR a.name LIKE ? OR p.name LIKE ? OR d.ip_address LIKE ? OR d.hostname LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ` GROUP BY pu.id ORDER BY is_connected DESC, pu.full_name ASC LIMIT 100`;

    const [rows] = await pool.query(query, params);

    const users = rows.map(row => {
      // Determine effective status
      let status = 'offline';
      if (row.is_connected) {
        // If connected, use last log status, default to 'online' if no logs found but session is active
        status = row.last_status_code ? row.last_status_code.toLowerCase() : 'online';
      } else {
        status = 'offline';
      }

      // Calculate connection time string
      let connectionTime = '-';
      if (row.is_connected && row.status_duration_seconds) {
        const hours = Math.floor(row.status_duration_seconds / 3600);
        const minutes = Math.floor((row.status_duration_seconds % 3600) / 60);
        connectionTime = `${hours}h ${minutes}m`;
      }

      return {
        id: row.portal_id,
        kioskUserId: row.kiosk_user_id,
        name: row.name,
        email: row.email,
        department: row.department || 'General',
        role: row.role || 'Usuario',
        status: status,
        project: row.project,
        connectionTime: connectionTime,
        documentId: row.documentId,
        ipAddress: row.ip_address,
        macAddress: row.mac_address,
        hostname: row.hostname
      };
    });

    res.json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

export default router;
