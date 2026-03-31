-- 1. Habilitar acceso remoto para el usuario 'root' (o crear uno nuevo)
-- Reemplaza '%' por la IP específica '10.0.84.228' si quieres restringirlo más.
-- La contraseña es la que indicaste.

GRANT ALL PRIVILEGES ON *.* TO 'root'@'%' IDENTIFIED BY 'T3cn0l0g14.Pereira1999*' WITH GRANT OPTION;
FLUSH PRIVILEGES;

-- 2. Crear Roles solicitados
USE BeLauncher_control;

INSERT IGNORE INTO roles (name, description) VALUES
('ADMINISTRADOR', 'Control total'),
('AGENTE', 'Perfil base (acceso limitado)'),
('SUPERVISOR', 'Supervisión'),
('COORDINADOR', 'Coordinación'),
('GTR', 'Perfil GTR'),
('CALIDAD', 'Calidad');

-- 3. Registrar Google Chrome (si no existe)
INSERT INTO apps (name, exe_path, icon_path, is_active)
VALUES (
    'Google Chrome', 
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 
    1
)
ON DUPLICATE KEY UPDATE is_active = 1;

-- 4. Asignar permiso de Chrome al rol AGENTE
INSERT IGNORE INTO role_apps (role_id, app_id, can_launch)
SELECT r.id, a.id, 1
FROM roles r
JOIN apps a ON a.name = 'Google Chrome'
WHERE r.name = 'AGENTE';

