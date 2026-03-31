# Ejemplos de Uso

Este documento proporciona ejemplos prácticos de configuración y uso de BeLauncher Agent.

## Escenarios Comunes

### Escenario 1: Kiosco de Biblioteca

**Requisito**: Permitir solo navegador web en modo kiosco para consulta de catálogo.

#### 1. Registrar aplicación

```sql
INSERT INTO apps (name, exe_path, args_default, icon_path, is_active) 
VALUES (
  'Catálogo Web',
  'C:\Program Files\Google\Chrome\Application\chrome.exe',
  '--kiosk https://biblioteca.ejemplo.com/catalogo --disable-pinch --overscroll-history-navigation=0',
  'C:\Program Files\Google\Chrome\Application\chrome.exe',
  1
);
```

#### 2. Crear rol específico

```sql
INSERT INTO roles (name, description) 
VALUES ('USUARIO_BIBLIOTECA', 'Acceso solo a catálogo web');

-- Obtener IDs
SET @role_id = LAST_INSERT_ID();
SET @app_id = (SELECT id FROM apps WHERE name = 'Catálogo Web');

-- Asignar permiso
INSERT INTO role_apps (role_id, app_id, can_launch) 
VALUES (@role_id, @app_id, 1);
```

#### 3. Configurar usuario público

```sql
-- Crear usuario local
INSERT INTO users (username, domain_name, display_name, user_type, status) 
VALUES ('publico', 'KIOSKO-BIBLIOTECA', 'Usuario Público', 'LOCAL', 'ACTIVE');

-- Asignar rol
INSERT INTO user_roles (user_id, role_id) 
VALUES (LAST_INSERT_ID(), @role_id);
```

#### 4. Configurar Windows para auto-login

```powershell
# Configurar auto-login (ejecutar como admin)
$RegPath = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon"
Set-ItemProperty $RegPath "AutoAdminLogon" -Value "1" -type String
Set-ItemProperty $RegPath "DefaultUsername" -Value "publico" -type String
Set-ItemProperty $RegPath "DefaultPassword" -Value "password" -type String
```

---

### Escenario 2: Punto de Venta (POS)

**Requisito**: Operadores pueden usar software de ventas y calculadora. Supervisores además pueden usar Excel.

#### 1. Registrar aplicaciones

```sql
-- Software de ventas
INSERT INTO apps (name, exe_path, is_active) VALUES
  ('Sistema POS', 'C:\POS\pos.exe', 1),
  ('Calculadora', 'C:\Windows\System32\calc.exe', 1),
  ('Excel', 'C:\Program Files\Microsoft Office\root\Office16\EXCEL.EXE', 1);
```

#### 2. Crear roles

```sql
-- Rol operador
INSERT INTO roles (name, description) 
VALUES ('OPERADOR_POS', 'Operador de punto de venta');

SET @operador_id = LAST_INSERT_ID();

-- Rol supervisor
INSERT INTO roles (name, description) 
VALUES ('SUPERVISOR_POS', 'Supervisor de punto de venta');

SET @supervisor_id = LAST_INSERT_ID();
```

#### 3. Asignar permisos

```sql
-- Permisos de operador (POS + Calculadora)
INSERT INTO role_apps (role_id, app_id, can_launch) 
SELECT @operador_id, id, 1 FROM apps 
WHERE name IN ('Sistema POS', 'Calculadora');

-- Permisos de supervisor (POS + Calculadora + Excel)
INSERT INTO role_apps (role_id, app_id, can_launch) 
SELECT @supervisor_id, id, 1 FROM apps 
WHERE name IN ('Sistema POS', 'Calculadora', 'Excel');
```

#### 4. Asignar usuarios

```sql
-- Operadores
INSERT INTO user_roles (user_id, role_id)
SELECT id, @operador_id FROM users 
WHERE username IN ('operador1', 'operador2', 'operador3');

-- Supervisores
INSERT INTO user_roles (user_id, role_id)
SELECT id, @supervisor_id FROM users 
WHERE username IN ('supervisor1', 'supervisor2');
```

---

### Escenario 3: Centro de Llamadas

**Requisito**: Agentes solo pueden usar CRM y softphone. Necesitan acceso temporal a otras apps con aprobación.

#### 1. Configuración base

```sql
-- Aplicaciones
INSERT INTO apps (name, exe_path, is_active) VALUES
  ('CRM', 'C:\CRM\crm.exe', 1),
  ('Softphone', 'C:\Softphone\phone.exe', 1),
  ('Notepad++', 'C:\Program Files\Notepad++\notepad++.exe', 1);

-- Rol agente
INSERT INTO roles (name, description) 
VALUES ('AGENTE_CALLCENTER', 'Agente de centro de llamadas');

-- Permisos base
INSERT INTO role_apps (role_id, app_id, can_launch)
SELECT 
  (SELECT id FROM roles WHERE name = 'AGENTE_CALLCENTER'),
  id,
  1
FROM apps 
WHERE name IN ('CRM', 'Softphone');
```

#### 2. Dar acceso temporal a un agente

```sql
-- Permitir Notepad++ temporalmente al agente con ID 5
INSERT INTO user_apps (user_id, app_id, policy) 
VALUES (
  5,
  (SELECT id FROM apps WHERE name = 'Notepad++'),
  'ALLOW'
);

-- Revocar después
DELETE FROM user_apps 
WHERE user_id = 5 
  AND app_id = (SELECT id FROM apps WHERE name = 'Notepad++');
```

---

### Escenario 4: Laboratorio de Computación

**Requisito**: Estudiantes pueden usar apps educativas. Profesores pueden usar todas las apps.

#### 1. Configuración

```sql
-- Aplicaciones educativas
INSERT INTO apps (name, exe_path, is_active) VALUES
  ('GeoGebra', 'C:\Program Files\GeoGebra\GeoGebra.exe', 1),
  ('Scratch', 'C:\Program Files\Scratch\Scratch.exe', 1),
  ('Visual Studio Code', 'C:\Program Files\Microsoft VS Code\Code.exe', 1),
  ('Chrome', 'C:\Program Files\Google\Chrome\Application\chrome.exe', 1);

-- Roles
INSERT INTO roles (name, description) VALUES
  ('ESTUDIANTE', 'Estudiante con acceso limitado'),
  ('PROFESOR', 'Profesor con acceso completo');

-- Permisos estudiante (solo apps educativas)
INSERT INTO role_apps (role_id, app_id, can_launch)
SELECT 
  (SELECT id FROM roles WHERE name = 'ESTUDIANTE'),
  id,
  1
FROM apps 
WHERE name IN ('GeoGebra', 'Scratch', 'Visual Studio Code');

-- Permisos profesor (todas las apps)
INSERT INTO role_apps (role_id, app_id, can_launch)
SELECT 
  (SELECT id FROM roles WHERE name = 'PROFESOR'),
  id,
  1
FROM apps;
```

#### 2. Asignar por grupo de AD

```sql
-- Asignar rol a usuarios del dominio ESCUELA
UPDATE users 
SET status = 'ACTIVE'
WHERE domain_name = 'ESCUELA' 
  AND status = 'PENDING';

-- Estudiantes (asumiendo que username empieza con 'est')
INSERT INTO user_roles (user_id, role_id)
SELECT 
  u.id,
  (SELECT id FROM roles WHERE name = 'ESTUDIANTE')
FROM users u
WHERE u.domain_name = 'ESCUELA' 
  AND u.username LIKE 'est%';

-- Profesores
INSERT INTO user_roles (user_id, role_id)
SELECT 
  u.id,
  (SELECT id FROM roles WHERE name = 'PROFESOR')
FROM users u
WHERE u.domain_name = 'ESCUELA' 
  AND u.username LIKE 'prof%';
```

---

## Consultas Útiles

### Ver permisos efectivos de un usuario

```sql
SELECT 
  u.username,
  a.name as app_name,
  CASE 
    WHEN ua.policy = 'ALLOW' THEN 'Permitido (Excepción)'
    WHEN ua.policy = 'DENY' THEN 'Denegado (Excepción)'
    WHEN ra.can_launch = 1 THEN 'Permitido (Rol)'
    ELSE 'Denegado (Por defecto)'
  END as permission,
  COALESCE(ua.policy, 'ROLE') as source
FROM users u
CROSS JOIN apps a
LEFT JOIN user_apps ua ON ua.user_id = u.id AND ua.app_id = a.id
LEFT JOIN user_roles ur ON ur.user_id = u.id
LEFT JOIN role_apps ra ON ra.role_id = ur.role_id AND ra.app_id = a.id
WHERE u.id = 1  -- Cambiar por ID del usuario
  AND a.is_active = 1
ORDER BY a.name;
```

### Reporte de uso por aplicación

```sql
SELECT 
  a.name,
  COUNT(DISTINCT ala.user_id) as unique_users,
  COUNT(*) as total_launches,
  SUM(CASE WHEN ala.allowed = 1 THEN 1 ELSE 0 END) as successful,
  SUM(CASE WHEN ala.allowed = 0 THEN 1 ELSE 0 END) as denied,
  DATE(ala.requested_at) as date
FROM app_launch_audit ala
JOIN apps a ON a.id = ala.app_id
WHERE ala.requested_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
GROUP BY a.id, DATE(ala.requested_at)
ORDER BY date DESC, total_launches DESC;
```

### Usuarios más activos

```sql
SELECT 
  CONCAT(COALESCE(u.domain_name,''), '\\', u.username) as user,
  COUNT(DISTINCT DATE(s.session_start)) as days_active,
  SUM(s.duration_seconds) / 3600 as total_hours,
  AVG(s.duration_seconds) / 3600 as avg_hours_per_session,
  COUNT(s.id) as total_sessions
FROM sessions s
JOIN users u ON u.id = s.user_id
WHERE s.session_start >= DATE_SUB(NOW(), INTERVAL 30 DAY)
GROUP BY u.id
ORDER BY total_hours DESC
LIMIT 10;
```

### Detectar sesiones anormalmente largas

```sql
SELECT 
  s.id,
  CONCAT(COALESCE(u.domain_name,''), '\\', u.username) as user,
  d.hostname,
  s.session_start,
  COALESCE(s.session_end, NOW()) as session_end,
  TIMESTAMPDIFF(HOUR, s.session_start, COALESCE(s.session_end, NOW())) as hours,
  s.end_reason
FROM sessions s
JOIN users u ON u.id = s.user_id
JOIN devices d ON d.id = s.device_id
WHERE TIMESTAMPDIFF(HOUR, s.session_start, COALESCE(s.session_end, NOW())) > 8
ORDER BY hours DESC;
```

### Aplicaciones nunca usadas

```sql
SELECT 
  a.name,
  a.exe_path,
  a.created_at
FROM apps a
LEFT JOIN app_launch_audit ala ON ala.app_id = a.id
WHERE ala.id IS NULL
  AND a.is_active = 1
ORDER BY a.created_at DESC;
```

---

## Scripts de Mantenimiento

### Cerrar sesiones huérfanas

```sql
-- Sesiones sin heartbeat en 15 minutos
UPDATE sessions s
SET 
  session_end = NOW(),
  duration_seconds = TIMESTAMPDIFF(SECOND, session_start, NOW()),
  end_reason = 'TIMEOUT'
WHERE s.session_end IS NULL
  AND s.id NOT IN (
    SELECT DISTINCT session_id 
    FROM session_heartbeats 
    WHERE beat_at >= DATE_SUB(NOW(), INTERVAL 15 MINUTE)
  );
```

### Limpiar datos antiguos

```sql
-- Crear procedimiento de limpieza
DELIMITER $$

CREATE PROCEDURE cleanup_old_data()
BEGIN
  -- Eliminar heartbeats de más de 90 días
  DELETE FROM session_heartbeats
  WHERE created_at < DATE_SUB(NOW(), INTERVAL 90 DAY);
  
  -- Eliminar auditoría de más de 1 año
  DELETE FROM app_launch_audit
  WHERE requested_at < DATE_SUB(NOW(), INTERVAL 1 YEAR);
  
  -- Log de limpieza
  SELECT 
    'Limpieza completada' as status,
    ROW_COUNT() as rows_deleted,
    NOW() as timestamp;
END$$

DELIMITER ;

-- Ejecutar limpieza
CALL cleanup_old_data();
```

### Programar limpieza automática

```sql
-- Crear evento (requiere event_scheduler = ON)
CREATE EVENT cleanup_weekly
ON SCHEDULE EVERY 1 WEEK
STARTS CURRENT_TIMESTAMP
DO
  CALL cleanup_old_data();

-- Verificar eventos
SHOW EVENTS;

-- Habilitar scheduler
SET GLOBAL event_scheduler = ON;
```

---

## Integración con PowerShell

### Script para agregar usuarios masivamente

```powershell
# add-users.ps1
param(
    [string]$CsvPath = "users.csv",
    [string]$RoleName = "OPERADOR"
)

# Leer CSV (formato: username,domain,displayname)
$users = Import-Csv $CsvPath

foreach ($user in $users) {
    $sql = @"
    INSERT IGNORE INTO users (username, domain_name, display_name, user_type, status)
    VALUES ('$($user.username)', '$($user.domain)', '$($user.displayname)', 'DOMAIN', 'ACTIVE');
    
    INSERT IGNORE INTO user_roles (user_id, role_id)
    SELECT u.id, r.id
    FROM users u
    CROSS JOIN roles r
    WHERE u.username = '$($user.username)'
      AND u.domain_name = '$($user.domain)'
      AND r.name = '$RoleName';
"@
    
    mysql -u root -p -e $sql BeLauncher_control
}

Write-Host "Usuarios agregados: $($users.Count)"
```

### Script para generar reporte de uso

```powershell
# generate-report.ps1
param(
    [int]$Days = 7,
    [string]$OutputPath = "reporte.html"
)

$sql = @"
SELECT 
  CONCAT(COALESCE(u.domain_name,''), '\\\\', u.username) as Usuario,
  COUNT(DISTINCT DATE(s.session_start)) as 'Días Activos',
  ROUND(SUM(s.duration_seconds) / 3600, 2) as 'Horas Totales',
  COUNT(s.id) as 'Sesiones'
FROM sessions s
JOIN users u ON u.id = s.user_id
WHERE s.session_start >= DATE_SUB(NOW(), INTERVAL $Days DAY)
GROUP BY u.id
ORDER BY 'Horas Totales' DESC
"@

$result = mysql -u root -p --html -e $sql BeLauncher_control

$html = @"
<!DOCTYPE html>
<html>
<head>
    <title>Reporte de Uso - Últimos $Days días</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        h1 { color: #333; }
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #4CAF50; color: white; }
        tr:nth-child(even) { background-color: #f2f2f2; }
    </style>
</head>
<body>
    <h1>Reporte de Uso - Últimos $Days días</h1>
    <p>Generado: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')</p>
    $result
</body>
</html>
"@

$html | Out-File -FilePath $OutputPath -Encoding UTF8
Write-Host "Reporte generado: $OutputPath"
```

---

## Integración con Active Directory

### Sincronizar usuarios de AD

```powershell
# sync-ad-users.ps1
Import-Module ActiveDirectory

# Obtener usuarios de AD de un grupo específico
$adUsers = Get-ADGroupMember -Identity "Usuarios_Kiosco" -Recursive | 
    Where-Object { $_.objectClass -eq 'user' } |
    ForEach-Object {
        Get-ADUser $_ -Properties DisplayName, SamAccountName
    }

foreach ($adUser in $adUsers) {
    $sql = @"
    INSERT INTO users (username, domain_name, display_name, user_type, status)
    VALUES (
        '$($adUser.SamAccountName)',
        '$($env:USERDOMAIN)',
        '$($adUser.DisplayName)',
        'DOMAIN',
        'ACTIVE'
    )
    ON DUPLICATE KEY UPDATE
        display_name = '$($adUser.DisplayName)',
        updated_at = NOW();
"@
    
    mysql -u root -p -e $sql BeLauncher_control
}

Write-Host "Sincronizados $($adUsers.Count) usuarios de AD"
```

---

## Monitoreo con Socket.IO

### Cliente Node.js para monitoreo

```javascript
// monitor.js
const io = require('socket.io-client');

const socket = io('http://10.0.99.5:4001');

socket.on('connect', () => {
  console.log('Conectado al servidor de monitoreo');
});

socket.on('heartbeat', (data) => {
  console.log(`Heartbeat recibido:`, data);
  // {
  //   deviceId: 1,
  //   hostname: 'KIOSKO-01',
  //   sessionId: 123,
  //   timestamp: '2026-03-31T10:30:00Z'
  // }
});

socket.on('app_launch', (data) => {
  console.log(`Aplicación lanzada:`, data);
  // {
  //   userId: 5,
  //   username: 'jlopez',
  //   appName: 'Chrome',
  //   allowed: true,
  //   timestamp: '2026-03-31T10:31:00Z'
  // }
});

socket.on('session_start', (data) => {
  console.log(`Sesión iniciada:`, data);
});

socket.on('session_end', (data) => {
  console.log(`Sesión finalizada:`, data);
});

socket.on('disconnect', () => {
  console.log('Desconectado del servidor');
});
```

---

## Configuraciones Avanzadas

### Múltiples roles por usuario

```sql
-- Un usuario puede tener múltiples roles
-- Los permisos se combinan (OR lógico)

-- Asignar múltiples roles
INSERT INTO user_roles (user_id, role_id) VALUES
  (1, 2),  -- OPERADOR
  (1, 3);  -- ADMIN_APP

-- El usuario tendrá acceso a apps de ambos roles
```

### Horarios de acceso (extensión futura)

```sql
-- Tabla para horarios (no implementada aún)
CREATE TABLE role_schedules (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_id BIGINT UNSIGNED NOT NULL,
  day_of_week TINYINT NOT NULL,  -- 0=Domingo, 6=Sábado
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  PRIMARY KEY (id),
  FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- Ejemplo: OPERADOR solo de 8am a 6pm, lunes a viernes
INSERT INTO role_schedules (role_id, day_of_week, start_time, end_time)
SELECT 
  (SELECT id FROM roles WHERE name = 'OPERADOR'),
  day,
  '08:00:00',
  '18:00:00'
FROM (SELECT 1 as day UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5) days;
```

### Límite de sesiones concurrentes

```sql
-- Verificar sesiones activas antes de permitir login
SELECT COUNT(*) as active_sessions
FROM sessions
WHERE user_id = 1
  AND session_end IS NULL;

-- Si active_sessions >= limite, denegar acceso
```

---

Para más ejemplos y casos de uso, consulta la documentación completa o crea un issue en GitHub.
