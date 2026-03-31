# Documentación de Base de Datos

Este documento describe el esquema de base de datos de BeLauncher Agent.

## Diagrama de Relaciones

```
┌─────────────┐         ┌─────────────┐         ┌─────────────┐
│   devices   │         │    users    │         │    roles    │
│─────────────│         │─────────────│         │─────────────│
│ id (PK)     │         │ id (PK)     │         │ id (PK)     │
│ hostname    │         │ username    │         │ name        │
│ ip_address  │         │ domain_name │         │ description │
│ mac_address │         │ user_type   │         │ is_active   │
│ is_active   │         │ status      │         └─────────────┘
│ last_seen_at│         └─────────────┘                │
└─────────────┘                │                       │
       │                       │                       │
       │                       └───────┬───────────────┘
       │                               │
       │                        ┌──────────────┐
       │                        │ user_roles   │
       │                        │──────────────│
       │                        │ user_id (FK) │
       │                        │ role_id (FK) │
       │                        └──────────────┘
       │                               │
       │                               │
       │                        ┌─────────────┐
       │                        │    apps     │
       │                        │─────────────│
       │                        │ id (PK)     │
       │                        │ name        │
       │                        │ exe_path    │
       │                        │ is_active   │
       │                        └─────────────┘
       │                          │         │
       │                          │         │
       │                   ┌──────┴─────┐   │
       │                   │            │   │
       │            ┌──────────────┐ ┌──────────────┐
       │            │  role_apps   │ │  user_apps   │
       │            │──────────────│ │──────────────│
       │            │ role_id (FK) │ │ user_id (FK) │
       │            │ app_id (FK)  │ │ app_id (FK)  │
       │            │ can_launch   │ │ policy       │
       │            └──────────────┘ └──────────────┘
       │                                     │
       │                                     │
       └─────────┬───────────────────────────┘
                 │
          ┌──────────────┐
          │   sessions   │
          │──────────────│
          │ id (PK)      │
          │ user_id (FK) │
          │ device_id(FK)│
          │ session_start│
          │ session_end  │
          │ end_reason   │
          └──────────────┘
                 │
        ┌────────┴────────┐
        │                 │
┌───────────────────┐ ┌──────────────────┐
│session_heartbeats │ │app_launch_audit  │
│───────────────────│ │──────────────────│
│ id (PK)           │ │ id (PK)          │
│ session_id (FK)   │ │ session_id (FK)  │
│ beat_at           │ │ user_id (FK)     │
└───────────────────┘ │ device_id (FK)   │
                      │ app_id (FK)      │
                      │ allowed          │
                      │ decision_src     │
                      └──────────────────┘
```

## Tablas

### devices

Almacena información de los equipos donde se ejecuta el agente.

```sql
CREATE TABLE devices (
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
```

**Campos**:
- `id`: Identificador único del dispositivo
- `hostname`: Nombre del equipo (único)
- `domain_name`: Dominio al que pertenece (si aplica)
- `ip_address`: Dirección IP actual
- `mac_address`: Dirección MAC de la interfaz principal
- `os_version`: Versión del sistema operativo
- `agent_version`: Versión del agente instalado
- `is_active`: Si el dispositivo está activo
- `last_seen_at`: Última vez que envió heartbeat
- `created_at`: Fecha de primer registro
- `updated_at`: Fecha de última actualización

**Índices**:
- PRIMARY KEY en `id`
- UNIQUE en `hostname`

### users

Almacena usuarios del sistema (dominio o locales).

```sql
CREATE TABLE users (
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
```

**Campos**:
- `id`: Identificador único del usuario
- `username`: Nombre de usuario sin dominio (ej: jlopez)
- `domain_name`: Dominio o nombre del PC si es local
- `display_name`: Nombre completo del usuario
- `windows_sid`: SID de Windows del usuario
- `user_type`: DOMAIN (usuario de dominio) o LOCAL (usuario local)
- `status`: 
  - PENDING: Usuario nuevo, requiere activación
  - ACTIVE: Usuario activo, puede usar el sistema
  - BLOCKED: Usuario bloqueado, no puede acceder
- `last_login_at`: Última vez que inició sesión
- `created_at`: Fecha de creación del registro
- `updated_at`: Fecha de última actualización

**Índices**:
- PRIMARY KEY en `id`
- UNIQUE en `(domain_name, username)`
- INDEX en `status`

**Ejemplo de datos**:
```sql
INSERT INTO users (username, domain_name, display_name, user_type, status) 
VALUES 
  ('jlopez', 'MI_DOMINIO', 'Juan López', 'DOMAIN', 'ACTIVE'),
  ('admin', 'PC-KIOSKO-01', 'Administrador', 'LOCAL', 'ACTIVE');
```

### roles

Define roles de acceso en el sistema.

```sql
CREATE TABLE roles (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name         VARCHAR(64) NOT NULL,
  description  VARCHAR(255) NULL,
  is_active    TINYINT(1) NOT NULL DEFAULT 1,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_roles_name (name)
) ENGINE=InnoDB;
```

**Campos**:
- `id`: Identificador único del rol
- `name`: Nombre del rol (único)
- `description`: Descripción del propósito del rol
- `is_active`: Si el rol está activo
- `created_at`: Fecha de creación
- `updated_at`: Fecha de última actualización

**Roles predefinidos**:
```sql
INSERT INTO roles (name, description) VALUES
  ('DEFAULT_DENY', 'Rol base sin permisos (deny by default)'),
  ('OPERADOR', 'Acceso a apps operativas'),
  ('ADMIN_APP', 'Administra el BeLauncher (no el PC)');
```

### user_roles

Relación muchos a muchos entre usuarios y roles.

```sql
CREATE TABLE user_roles (
  user_id     BIGINT UNSIGNED NOT NULL,
  role_id     BIGINT UNSIGNED NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, role_id),
  CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) 
    REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id) 
    REFERENCES roles(id) ON DELETE RESTRICT
) ENGINE=InnoDB;
```

**Campos**:
- `user_id`: ID del usuario
- `role_id`: ID del rol
- `created_at`: Fecha de asignación

**Ejemplo**:
```sql
-- Asignar rol OPERADOR al usuario con ID 1
INSERT INTO user_roles (user_id, role_id) VALUES (1, 2);
```

### apps

Catálogo de aplicaciones disponibles en el sistema.

```sql
CREATE TABLE apps (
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
```

**Campos**:
- `id`: Identificador único de la aplicación
- `name`: Nombre descriptivo de la aplicación
- `exe_path`: Ruta completa al ejecutable (único)
- `args_default`: Argumentos por defecto al lanzar
- `working_dir`: Directorio de trabajo
- `icon_path`: Ruta al icono de la aplicación
- `is_active`: Si la aplicación está disponible
- `created_at`: Fecha de registro
- `updated_at`: Fecha de última actualización

**Ejemplo**:
```sql
INSERT INTO apps (name, exe_path, args_default, icon_path) VALUES
  ('Google Chrome', 
   'C:\Program Files\Google\Chrome\Application\chrome.exe',
   '--kiosk https://example.com',
   'C:\Program Files\Google\Chrome\Application\chrome.exe'),
  ('Notepad++',
   'C:\Program Files\Notepad++\notepad++.exe',
   NULL,
   'C:\Program Files\Notepad++\notepad++.exe');
```

### role_apps

Define qué aplicaciones puede lanzar cada rol.

```sql
CREATE TABLE role_apps (
  role_id     BIGINT UNSIGNED NOT NULL,
  app_id      BIGINT UNSIGNED NOT NULL,
  can_launch  TINYINT(1) NOT NULL DEFAULT 1,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (role_id, app_id),
  CONSTRAINT fk_role_apps_role FOREIGN KEY (role_id) 
    REFERENCES roles(id) ON DELETE RESTRICT,
  CONSTRAINT fk_role_apps_app FOREIGN KEY (app_id) 
    REFERENCES apps(id) ON DELETE RESTRICT
) ENGINE=InnoDB;
```

**Campos**:
- `role_id`: ID del rol
- `app_id`: ID de la aplicación
- `can_launch`: Si el rol puede lanzar la app (1=sí, 0=no)
- `created_at`: Fecha de asignación

**Ejemplo**:
```sql
-- Permitir Chrome al rol OPERADOR
INSERT INTO role_apps (role_id, app_id, can_launch) VALUES (2, 1, 1);
```

### user_apps

Excepciones de permisos por usuario (sobrescribe permisos de rol).

```sql
CREATE TABLE user_apps (
  user_id     BIGINT UNSIGNED NOT NULL,
  app_id      BIGINT UNSIGNED NOT NULL,
  policy      ENUM('ALLOW','DENY') NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, app_id),
  CONSTRAINT fk_user_apps_user FOREIGN KEY (user_id) 
    REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_apps_app FOREIGN KEY (app_id) 
    REFERENCES apps(id) ON DELETE RESTRICT
) ENGINE=InnoDB;
```

**Campos**:
- `user_id`: ID del usuario
- `app_id`: ID de la aplicación
- `policy`: ALLOW (permitir) o DENY (denegar)
- `created_at`: Fecha de la excepción

**Ejemplo**:
```sql
-- Permitir app específica a usuario (aunque su rol no la tenga)
INSERT INTO user_apps (user_id, app_id, policy) VALUES (1, 5, 'ALLOW');

-- Denegar app específica a usuario (aunque su rol la tenga)
INSERT INTO user_apps (user_id, app_id, policy) VALUES (1, 3, 'DENY');
```

### sessions

Registra sesiones de usuario en dispositivos.

```sql
CREATE TABLE sessions (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id          BIGINT UNSIGNED NOT NULL,
  device_id        BIGINT UNSIGNED NOT NULL,
  session_start    DATETIME NOT NULL,
  session_end      DATETIME NULL,
  duration_seconds INT UNSIGNED NULL,
  end_reason       ENUM('LOGOUT','APP_EXIT','SHUTDOWN','RESTART',
                        'CRASH','TIMEOUT','UNKNOWN') NOT NULL DEFAULT 'UNKNOWN',
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_sessions_user_date (user_id, session_start),
  KEY idx_sessions_device_date (device_id, session_start),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) 
    REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT fk_sessions_device FOREIGN KEY (device_id) 
    REFERENCES devices(id) ON DELETE RESTRICT
) ENGINE=InnoDB;
```

**Campos**:
- `id`: Identificador único de la sesión
- `user_id`: ID del usuario
- `device_id`: ID del dispositivo
- `session_start`: Fecha/hora de inicio de sesión
- `session_end`: Fecha/hora de fin de sesión (NULL si activa)
- `duration_seconds`: Duración en segundos
- `end_reason`: Razón del cierre de sesión
  - LOGOUT: Usuario cerró sesión normalmente
  - APP_EXIT: Aplicación cerrada por usuario
  - SHUTDOWN: Sistema apagado
  - RESTART: Sistema reiniciado
  - CRASH: Aplicación crasheó
  - TIMEOUT: Sesión cerrada por timeout
  - UNKNOWN: Razón desconocida
- `created_at`: Fecha de creación del registro
- `updated_at`: Fecha de última actualización

**Índices**:
- PRIMARY KEY en `id`
- INDEX en `(user_id, session_start)`
- INDEX en `(device_id, session_start)`

### session_heartbeats

Registra latidos de sesión para detectar desconexiones.

```sql
CREATE TABLE session_heartbeats (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  session_id  BIGINT UNSIGNED NOT NULL,
  beat_at     DATETIME NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_heartbeats_session_time (session_id, beat_at),
  CONSTRAINT fk_heartbeats_session FOREIGN KEY (session_id) 
    REFERENCES sessions(id) ON DELETE CASCADE
) ENGINE=InnoDB;
```

**Campos**:
- `id`: Identificador único del heartbeat
- `session_id`: ID de la sesión
- `beat_at`: Fecha/hora del heartbeat
- `created_at`: Fecha de registro

**Uso**:
- El agente envía heartbeats cada N minutos (configurable)
- Permite detectar sesiones huérfanas (sin heartbeat reciente)
- Útil para cerrar sesiones automáticamente

### app_launch_audit

Auditoría de intentos de lanzamiento de aplicaciones.

```sql
CREATE TABLE app_launch_audit (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  session_id    BIGINT UNSIGNED NULL,
  user_id       BIGINT UNSIGNED NOT NULL,
  device_id     BIGINT UNSIGNED NOT NULL,
  app_id        BIGINT UNSIGNED NOT NULL,
  requested_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  allowed       TINYINT(1) NOT NULL,
  decision_src  ENUM('USER_EXCEPTION','ROLE','DEFAULT_DENY') 
                NOT NULL DEFAULT 'DEFAULT_DENY',
  message       VARCHAR(255) NULL,
  PRIMARY KEY (id),
  KEY idx_audit_user_time (user_id, requested_at),
  KEY idx_audit_device_time (device_id, requested_at),
  CONSTRAINT fk_audit_session FOREIGN KEY (session_id) 
    REFERENCES sessions(id) ON DELETE SET NULL,
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) 
    REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT fk_audit_device FOREIGN KEY (device_id) 
    REFERENCES devices(id) ON DELETE RESTRICT,
  CONSTRAINT fk_audit_app FOREIGN KEY (app_id) 
    REFERENCES apps(id) ON DELETE RESTRICT
) ENGINE=InnoDB;
```

**Campos**:
- `id`: Identificador único del registro de auditoría
- `session_id`: ID de la sesión (puede ser NULL)
- `user_id`: ID del usuario que intentó lanzar
- `device_id`: ID del dispositivo
- `app_id`: ID de la aplicación
- `requested_at`: Fecha/hora del intento
- `allowed`: Si se permitió (1) o denegó (0)
- `decision_src`: Fuente de la decisión
  - USER_EXCEPTION: Excepción de usuario (user_apps)
  - ROLE: Permiso de rol (role_apps)
  - DEFAULT_DENY: Denegado por defecto
- `message`: Mensaje adicional (opcional)

**Índices**:
- PRIMARY KEY en `id`
- INDEX en `(user_id, requested_at)`
- INDEX en `(device_id, requested_at)`

## Vistas

### v_daily_user_time

Vista que calcula el tiempo de uso diario por usuario.

```sql
CREATE OR REPLACE VIEW v_daily_user_time AS
SELECT
  u.id AS user_id,
  CONCAT(
    COALESCE(u.domain_name,''), 
    CASE WHEN u.domain_name IS NULL OR u.domain_name='' 
      THEN '' ELSE '\\' END, 
    u.username
  ) AS full_user,
  DATE(s.session_start) AS day,
  SUM(COALESCE(s.duration_seconds, 0)) AS total_seconds,
  ROUND(SUM(COALESCE(s.duration_seconds, 0)) / 60, 2) AS total_minutes,
  ROUND(SUM(COALESCE(s.duration_seconds, 0)) / 3600, 2) AS total_hours
FROM sessions s
JOIN users u ON u.id = s.user_id
GROUP BY u.id, DATE(s.session_start);
```

**Uso**:
```sql
-- Tiempo de uso por usuario en los últimos 7 días
SELECT * FROM v_daily_user_time
WHERE day >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
ORDER BY day DESC, total_hours DESC;
```

## Consultas Comunes

### Obtener aplicaciones permitidas para un usuario

```sql
SELECT DISTINCT a.*
FROM apps a
LEFT JOIN user_apps ua ON ua.app_id = a.id AND ua.user_id = ?
LEFT JOIN user_roles ur ON ur.user_id = ?
LEFT JOIN role_apps ra ON ra.role_id = ur.role_id AND ra.app_id = a.id
WHERE a.is_active = 1
  AND (
    -- Excepción de usuario: ALLOW
    (ua.policy = 'ALLOW')
    OR
    -- Sin excepción de usuario, pero rol permite
    (ua.policy IS NULL AND ra.can_launch = 1)
  )
  -- Excluir si hay excepción DENY
  AND NOT EXISTS (
    SELECT 1 FROM user_apps ua2 
    WHERE ua2.user_id = ? 
      AND ua2.app_id = a.id 
      AND ua2.policy = 'DENY'
  );
```

### Sesiones activas

```sql
SELECT 
  s.id,
  CONCAT(COALESCE(u.domain_name,''), '\\', u.username) AS user,
  d.hostname,
  s.session_start,
  TIMESTAMPDIFF(MINUTE, s.session_start, NOW()) AS minutes_active
FROM sessions s
JOIN users u ON u.id = s.user_id
JOIN devices d ON d.id = s.device_id
WHERE s.session_end IS NULL
ORDER BY s.session_start DESC;
```

### Cerrar sesiones huérfanas

```sql
-- Sesiones sin heartbeat en los últimos 15 minutos
UPDATE sessions s
SET 
  session_end = NOW(),
  duration_seconds = TIMESTAMPDIFF(SECOND, session_start, NOW()),
  end_reason = 'TIMEOUT'
WHERE s.session_end IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM session_heartbeats h
    WHERE h.session_id = s.id
      AND h.beat_at >= DATE_SUB(NOW(), INTERVAL 15 MINUTE)
  );
```

### Aplicaciones más usadas

```sql
SELECT 
  a.name,
  COUNT(*) AS launch_count,
  SUM(CASE WHEN ala.allowed = 1 THEN 1 ELSE 0 END) AS allowed_count,
  SUM(CASE WHEN ala.allowed = 0 THEN 1 ELSE 0 END) AS denied_count
FROM app_launch_audit ala
JOIN apps a ON a.id = ala.app_id
WHERE ala.requested_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
GROUP BY a.id, a.name
ORDER BY launch_count DESC
LIMIT 10;
```

### Usuarios con más intentos denegados

```sql
SELECT 
  CONCAT(COALESCE(u.domain_name,''), '\\', u.username) AS user,
  COUNT(*) AS denied_count,
  COUNT(DISTINCT ala.app_id) AS distinct_apps
FROM app_launch_audit ala
JOIN users u ON u.id = ala.user_id
WHERE ala.allowed = 0
  AND ala.requested_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
GROUP BY u.id
ORDER BY denied_count DESC
LIMIT 10;
```

## Mantenimiento

### Limpieza de heartbeats antiguos

```sql
-- Eliminar heartbeats de más de 90 días
DELETE FROM session_heartbeats
WHERE created_at < DATE_SUB(NOW(), INTERVAL 90 DAY);
```

### Limpieza de auditoría antigua

```sql
-- Eliminar auditoría de más de 1 año
DELETE FROM app_launch_audit
WHERE requested_at < DATE_SUB(NOW(), INTERVAL 1 YEAR);
```

### Backup

```bash
# Backup completo
mysqldump -u root -p BeLauncher_control > backup_$(date +%Y%m%d).sql

# Backup solo estructura
mysqldump -u root -p --no-data BeLauncher_control > schema_$(date +%Y%m%d).sql

# Backup solo datos
mysqldump -u root -p --no-create-info BeLauncher_control > data_$(date +%Y%m%d).sql
```

### Restore

```bash
mysql -u root -p BeLauncher_control < backup_20260331.sql
```

## Optimización

### Índices Recomendados

Los índices ya están incluidos en el esquema, pero si se agregan nuevas consultas frecuentes, considerar:

```sql
-- Si se consulta frecuentemente por SID de Windows
CREATE INDEX idx_users_sid ON users(windows_sid);

-- Si se consulta frecuentemente por versión de agente
CREATE INDEX idx_devices_agent_version ON devices(agent_version);

-- Si se consulta frecuentemente auditoría por app
CREATE INDEX idx_audit_app_time ON app_launch_audit(app_id, requested_at);
```

### Particionamiento

Para tablas muy grandes (millones de registros), considerar particionamiento por fecha:

```sql
-- Particionar session_heartbeats por mes
ALTER TABLE session_heartbeats
PARTITION BY RANGE (TO_DAYS(created_at)) (
  PARTITION p202601 VALUES LESS THAN (TO_DAYS('2026-02-01')),
  PARTITION p202602 VALUES LESS THAN (TO_DAYS('2026-03-01')),
  PARTITION p202603 VALUES LESS THAN (TO_DAYS('2026-04-01')),
  PARTITION p_future VALUES LESS THAN MAXVALUE
);
```
