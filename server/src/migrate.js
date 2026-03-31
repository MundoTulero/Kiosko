import pool from './db.js';
import argon2 from 'argon2';

export async function runPortalMigrations() {
  const stmts = [
    `CREATE TABLE IF NOT EXISTS portal_users (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      email VARCHAR(191) NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      full_name VARCHAR(191) NOT NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_portal_users_email (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS portal_roles (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      name VARCHAR(64) NOT NULL,
      description VARCHAR(255) DEFAULT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_portal_roles_name (name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS portal_user_roles (
      user_id BIGINT UNSIGNED NOT NULL,
      role_id BIGINT UNSIGNED NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, role_id),
      KEY fk_portal_user_roles_role (role_id),
      CONSTRAINT fk_portal_user_roles_user FOREIGN KEY (user_id) REFERENCES portal_users (id) ON DELETE CASCADE,
      CONSTRAINT fk_portal_user_roles_role FOREIGN KEY (role_id) REFERENCES portal_roles (id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS portal_sessions (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      user_id BIGINT UNSIGNED NOT NULL,
      token_hash CHAR(64) NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      expires_at DATETIME NOT NULL,
      revoked_at DATETIME DEFAULT NULL,
      PRIMARY KEY (id),
      UNIQUE KEY uq_portal_sessions_token (token_hash),
      KEY idx_portal_sessions_user (user_id, created_at),
      CONSTRAINT fk_portal_sessions_user FOREIGN KEY (user_id) REFERENCES portal_users (id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `ALTER TABLE portal_users 
      ADD COLUMN IF NOT EXISTS document_id VARCHAR(64) DEFAULT NULL`,
    `CREATE TABLE IF NOT EXISTS portal_user_status_changes (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      portal_user_id BIGINT UNSIGNED NOT NULL,
      status_code ENUM('online','offline','break','meeting','ready','lunch','bath','training') NOT NULL DEFAULT 'online',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_status_changes_user_time (portal_user_id, created_at),
      CONSTRAINT fk_status_changes_portal_user FOREIGN KEY (portal_user_id) REFERENCES portal_users (id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS portal_role_pages (
      role_id BIGINT UNSIGNED NOT NULL,
      page_key VARCHAR(64) NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (role_id, page_key),
      CONSTRAINT fk_role_pages_role FOREIGN KEY (role_id) REFERENCES portal_roles (id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS portal_areas (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      name VARCHAR(128) NOT NULL,
      description VARCHAR(255) DEFAULT NULL,
      manager VARCHAR(128) DEFAULT NULL,
      employee_count INT NOT NULL DEFAULT 0,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_portal_areas_name (name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS portal_projects (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      name VARCHAR(128) NOT NULL,
      description VARCHAR(255) DEFAULT NULL,
      area_id BIGINT UNSIGNED NOT NULL,
      status ENUM('Active','Planned','Archived') NOT NULL DEFAULT 'Active',
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_portal_projects_area (area_id),
      CONSTRAINT fk_portal_projects_area FOREIGN KEY (area_id) REFERENCES portal_areas (id) ON DELETE RESTRICT
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `ALTER TABLE portal_users 
      ADD COLUMN IF NOT EXISTS area_id BIGINT UNSIGNED NULL,
      ADD COLUMN IF NOT EXISTS project_id BIGINT UNSIGNED NULL`,
    `CREATE TABLE IF NOT EXISTS portal_app_projects (
      app_id BIGINT UNSIGNED NOT NULL,
      project_id BIGINT UNSIGNED NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (app_id, project_id),
      KEY idx_app_projects_project (project_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `ALTER TABLE portal_users 
      ADD COLUMN IF NOT EXISTS password_changed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP`,
    `CREATE TABLE IF NOT EXISTS portal_password_history (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      user_id BIGINT UNSIGNED NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_password_history_user (user_id),
      CONSTRAINT fk_password_history_user FOREIGN KEY (user_id) REFERENCES portal_users (id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `INSERT IGNORE INTO portal_roles (id, name, description) VALUES
      (1, 'ADMIN', 'Acceso completo'),
      (2, 'MANAGER', 'Gestión'),
      (3, 'AGENT', 'Operativo')`
  ];

  for (const sql of stmts) {
    // eslint-disable-next-line no-await-in-loop
    await pool.query(sql);
  }

  // Ensure foreign keys on portal_users are present (MariaDB doesn't support IF NOT EXISTS for FKs)
  const [fkRows] = await pool.query(
    `SELECT CONSTRAINT_NAME
     FROM information_schema.table_constraints
     WHERE table_schema = DATABASE()
       AND table_name = 'portal_users'
       AND constraint_type = 'FOREIGN KEY'`
  );
  const existingFks = new Set(fkRows.map((r) => r.CONSTRAINT_NAME));
  if (!existingFks.has('fk_portal_users_area')) {
    await pool.query(
      'ALTER TABLE portal_users ADD CONSTRAINT fk_portal_users_area FOREIGN KEY (area_id) REFERENCES portal_areas (id) ON DELETE SET NULL'
    );
  }
  if (!existingFks.has('fk_portal_users_project')) {
    await pool.query(
      'ALTER TABLE portal_users ADD CONSTRAINT fk_portal_users_project FOREIGN KEY (project_id) REFERENCES portal_projects (id) ON DELETE SET NULL'
    );
  }

  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME || 'Administrador';

  if (adminEmail && adminPassword) {
    const [rows] = await pool.query('SELECT id FROM portal_users WHERE email = ?', [adminEmail]);
    if (rows.length === 0) {
      const hash = await argon2.hash(adminPassword);
      const [res] = await pool.query(
        'INSERT INTO portal_users (email, password_hash, full_name, is_active) VALUES (?, ?, ?, 1)',
        [adminEmail, hash, adminName]
      );
      const userId = res.insertId;
      // assign ADMIN role (id 1) if exists
      await pool.query('INSERT IGNORE INTO portal_user_roles (user_id, role_id) VALUES (?, 1)', [userId]);
    }
  }

  // Seed default role->pages if empty
  const pages = ['dashboard', 'monitoring', 'access', 'roles', 'analytics', 'logs', 'apps', 'structure', 'users', 'profile'];
  const [countRows] = await pool.query('SELECT COUNT(*) AS c FROM portal_role_pages');
  if (countRows[0].c === 0) {
    // ADMIN: all pages
    const adminValues = pages.map((p) => [1, p]);
    if (adminValues.length) {
      await pool.query('INSERT INTO portal_role_pages (role_id, page_key) VALUES ?', [adminValues]);
    }
    // MANAGER: subset
    const manager = ['dashboard', 'monitoring', 'logs', 'analytics', 'apps', 'structure', 'profile'];
    await pool.query('INSERT INTO portal_role_pages (role_id, page_key) VALUES ?', [manager.map((p) => [2, p])]);
    // AGENT: minimal
    const agent = ['dashboard', 'monitoring', 'profile'];
    await pool.query('INSERT INTO portal_role_pages (role_id, page_key) VALUES ?', [agent.map((p) => [3, p])]);
  }
  await pool.query('INSERT IGNORE INTO portal_role_pages (role_id, page_key) VALUES (1, "roles")');
}

