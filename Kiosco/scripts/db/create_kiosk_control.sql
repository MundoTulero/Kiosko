-- Crear base de datos y esquema para BeLauncher
CREATE DATABASE IF NOT EXISTS BeLauncher_control
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE BeLauncher_control;

CREATE TABLE IF NOT EXISTS devices (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  hostname        VARCHAR(128) NOT NULL,
  domain_name     VARCHAR(128) NULL,
  ip_address      VARCHAR(64) NULL,
  mac_address     VARCHAR(64) NULL,
  os_version      VARCHAR(128) NULL,
  agent_version   VARCHAR(32) NULL,
  is_active       TINYINT(1) NOT NULL DEFAULT 1,
  last_seen_at    DATETIME NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_devices_hostname (hostname)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  username          VARCHAR(128) NOT NULL,
  domain_name       VARCHAR(128) NULL,
  display_name      VARCHAR(256) NULL,
  windows_sid       VARCHAR(128) NULL,
  user_type         ENUM('DOMAIN','LOCAL') NOT NULL,
  status            ENUM('PENDING','ACTIVE','BLOCKED') NOT NULL DEFAULT 'PENDING',
  last_login_at     DATETIME NULL,
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_domain_username (domain_name, username),
  KEY idx_users_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS roles (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name         VARCHAR(64) NOT NULL,
  description  VARCHAR(255) NULL,
  is_active    TINYINT(1) NOT NULL DEFAULT 1,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_roles_name (name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_roles (
  user_id     BIGINT UNSIGNED NOT NULL,
  role_id     BIGINT UNSIGNED NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, role_id),
  CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS apps (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name            VARCHAR(128) NOT NULL,
  exe_path        VARCHAR(512) NOT NULL,
  args_default    VARCHAR(512) NULL,
  working_dir     VARCHAR(512) NULL,
  icon_path       VARCHAR(512) NULL,
  is_active       TINYINT(1) NOT NULL DEFAULT 1,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_apps_exe (exe_path),
  KEY idx_apps_active (is_active)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS role_apps (
  role_id     BIGINT UNSIGNED NOT NULL,
  app_id      BIGINT UNSIGNED NOT NULL,
  can_launch  TINYINT(1) NOT NULL DEFAULT 1,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (role_id, app_id),
  CONSTRAINT fk_role_apps_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT,
  CONSTRAINT fk_role_apps_app  FOREIGN KEY (app_id)  REFERENCES apps(id)  ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_apps (
  user_id     BIGINT UNSIGNED NOT NULL,
  app_id      BIGINT UNSIGNED NOT NULL,
  policy      ENUM('ALLOW','DENY') NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, app_id),
  CONSTRAINT fk_user_apps_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_apps_app  FOREIGN KEY (app_id)  REFERENCES apps(id)  ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sessions (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id          BIGINT UNSIGNED NOT NULL,
  device_id        BIGINT UNSIGNED NOT NULL,
  session_start    DATETIME NOT NULL,
  session_end      DATETIME NULL,
  duration_seconds INT UNSIGNED NULL,
  end_reason       VARCHAR(64) NOT NULL DEFAULT 'UNKNOWN',
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_sessions_user_date (user_id, session_start),
  KEY idx_sessions_device_date (device_id, session_start),
  CONSTRAINT fk_sessions_user   FOREIGN KEY (user_id)   REFERENCES users(id)   ON DELETE RESTRICT,
  CONSTRAINT fk_sessions_device FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS session_heartbeats (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  session_id  BIGINT UNSIGNED NOT NULL,
  beat_at     DATETIME NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_heartbeats_session_time (session_id, beat_at),
  CONSTRAINT fk_heartbeats_session FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS app_launch_audit (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  session_id    BIGINT UNSIGNED NULL,
  user_id       BIGINT UNSIGNED NOT NULL,
  device_id     BIGINT UNSIGNED NOT NULL,
  app_id        BIGINT UNSIGNED NOT NULL,
  requested_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  allowed       TINYINT(1) NOT NULL,
  decision_src  ENUM('USER_EXCEPTION','ROLE','DEFAULT_DENY') NOT NULL DEFAULT 'DEFAULT_DENY',
  message       VARCHAR(255) NULL,
  PRIMARY KEY (id),
  KEY idx_audit_user_time (user_id, requested_at),
  KEY idx_audit_device_time (device_id, requested_at),
  CONSTRAINT fk_audit_session FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE SET NULL,
  CONSTRAINT fk_audit_user    FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE RESTRICT,
  CONSTRAINT fk_audit_device  FOREIGN KEY (device_id)  REFERENCES devices(id)  ON DELETE RESTRICT,
  CONSTRAINT fk_audit_app     FOREIGN KEY (app_id)     REFERENCES apps(id)     ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE OR REPLACE VIEW v_daily_user_time AS
SELECT
  u.id AS user_id,
  CONCAT(COALESCE(u.domain_name,''), CASE WHEN u.domain_name IS NULL OR u.domain_name='' THEN '' ELSE '\\' END, u.username) AS full_user,
  DATE(s.session_start) AS day,
  SUM(COALESCE(s.duration_seconds, 0)) AS total_seconds,
  ROUND(SUM(COALESCE(s.duration_seconds, 0)) / 60, 2) AS total_minutes,
  ROUND(SUM(COALESCE(s.duration_seconds, 0)) / 3600, 2) AS total_hours
FROM sessions s
JOIN users u ON u.id = s.user_id
GROUP BY u.id, DATE(s.session_start);

INSERT IGNORE INTO roles (name, description) VALUES
('DEFAULT_DENY', 'Rol base sin permisos (deny by default)'),
('OPERADOR', 'Acceso a apps operativas'),
('ADMIN_APP', 'Administra el BeLauncher (no el PC)');

