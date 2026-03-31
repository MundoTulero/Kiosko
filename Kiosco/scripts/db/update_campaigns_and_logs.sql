-- Actualización para Campañas, Servidores y Logs de Tiempo
-- Ejecutar en la base de datos 'BeLauncher_control'

USE BeLauncher_control;

-- ==========================================
-- 1. CREACIÓN DE TABLAS
-- ==========================================

-- Tabla de Servidores (Carpetas en C:\OCM)
CREATE TABLE IF NOT EXISTS servers (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name        VARCHAR(64) NOT NULL, -- Ej: Basilisco, Centauro
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_servers_name (name)
) ENGINE=InnoDB;

-- Tabla de Campañas asociadas a un Servidor
CREATE TABLE IF NOT EXISTS campaigns (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name        VARCHAR(128) NOT NULL, -- Ej: Entel, ETB
  server_id   BIGINT UNSIGNED NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_campaigns_name_server (name, server_id),
  CONSTRAINT fk_campaigns_server FOREIGN KEY (server_id) REFERENCES servers(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Actualizar tabla Users para asignar Campaña
-- Bloque seguro para agregar columna si no existe
SET @exist := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA='BeLauncher_control' AND TABLE_NAME='users' AND COLUMN_NAME='campaign_id');
SET @sql := IF (@exist = 0, 'ALTER TABLE users ADD COLUMN campaign_id BIGINT UNSIGNED NULL, ADD CONSTRAINT fk_users_campaign FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE SET NULL', 'SELECT "Column campaign_id already exists"');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Tabla para Logs de Estados de Usuario
CREATE TABLE IF NOT EXISTS user_time_logs (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id          BIGINT UNSIGNED NOT NULL,
  status_code      VARCHAR(64) NOT NULL DEFAULT 'READY',
  start_time       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  end_time         DATETIME NULL,
  duration_seconds INT UNSIGNED NULL,
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_timelogs_user_date (user_id, start_time),
  CONSTRAINT fk_timelogs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ==========================================
-- 2. POBLADO DE DATOS (Servidores y Campañas)
-- ==========================================

-- Insertar Servidores (Basado en carpetas de C:\OCM)
INSERT IGNORE INTO servers (name) VALUES 
('Basilisco'), 
('Cerbero'), 
('Hidra'), 
('Quimera'), 
('Fenix'), 
('España'), 
('EspañaCol'),
('Centauro'); -- Agregado por si acaso, aunque no tiene campañas asignadas en la lista

-- Insertar Campañas
-- Usamos variables para obtener los IDs correctos dinámicamente

-- 1. Basilisco (Entel, ETB)
SET @srv_id = (SELECT id FROM servers WHERE name = 'Basilisco');
INSERT IGNORE INTO campaigns (name, server_id) VALUES ('Entel', @srv_id), ('ETB', @srv_id);

-- 2. Cerbero (Tigo Movi)
SET @srv_id = (SELECT id FROM servers WHERE name = 'Cerbero');
INSERT IGNORE INTO campaigns (name, server_id) VALUES ('Tigo Movi', @srv_id);

-- 3. Hidra (Tigo Home)
SET @srv_id = (SELECT id FROM servers WHERE name = 'Hidra');
INSERT IGNORE INTO campaigns (name, server_id) VALUES ('Tigo Home', @srv_id);

-- 4. Movistar (Quimera) -> Asumimos Servidor=Quimera, Campaña=Movistar
SET @srv_id = (SELECT id FROM servers WHERE name = 'Quimera');
INSERT IGNORE INTO campaigns (name, server_id) VALUES ('Movistar', @srv_id);

-- 5. Fenix (Claro)
SET @srv_id = (SELECT id FROM servers WHERE name = 'Fenix');
INSERT IGNORE INTO campaigns (name, server_id) VALUES ('Claro', @srv_id);

-- 6. España (Emais, Jazztel)
SET @srv_id = (SELECT id FROM servers WHERE name = 'España');
INSERT IGNORE INTO campaigns (name, server_id) VALUES ('Emais', @srv_id), ('Jazztel', @srv_id);

-- 7. EspañaCol (Repsol)
SET @srv_id = (SELECT id FROM servers WHERE name = 'EspañaCol');
INSERT IGNORE INTO campaigns (name, server_id) VALUES ('Repsol', @srv_id);

-- Confirmación
SELECT 'Script ejecutado correctamente. Tablas creadas y datos insertados.' AS Status;

