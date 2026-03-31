-- Actualización de roles y permisos iniciales

-- 1. Crear roles solicitados
INSERT IGNORE INTO roles (name, description) VALUES
('ADMINISTRADOR', 'Control total del BeLauncher y configuración'),
('AGENTE', 'Perfil base para agentes (acceso limitado)'),
('SUPERVISOR', 'Perfil con permisos elevados para supervisión'),
('COORDINADOR', 'Perfil de coordinación de equipos'),
('GTR', 'Perfil GTR'),
('CALIDAD', 'Perfil de aseguramiento de calidad');

-- 2. Registrar Google Chrome (ruta estándar, puede variar por equipo)
-- Se usa ON DUPLICATE KEY UPDATE para no fallar si ya existe
INSERT INTO apps (name, exe_path, icon_path, is_active)
VALUES (
    'Google Chrome', 
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 
    1
)
ON DUPLICATE KEY UPDATE is_active = 1;

-- 3. Asignar permiso de Chrome al rol AGENTE
-- Obtenemos IDs dinámicamente para insertar en role_apps
INSERT IGNORE INTO role_apps (role_id, app_id, can_launch)
SELECT r.id, a.id, 1
FROM roles r
JOIN apps a ON a.name = 'Google Chrome'
WHERE r.name = 'AGENTE';

-- 4. Asegurar que el rol ADMINISTRADOR tenga acceso a Chrome también (opcional pero recomendado)
INSERT IGNORE INTO role_apps (role_id, app_id, can_launch)
SELECT r.id, a.id, 1
FROM roles r
JOIN apps a ON a.name = 'Google Chrome'
WHERE r.name = 'ADMINISTRADOR';

