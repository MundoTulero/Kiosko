# Preguntas Frecuentes (FAQ)

## General

### ¿Qué es BeLauncher Agent?

BeLauncher Agent es un sistema de control de acceso tipo kiosco para Windows que permite administrar qué aplicaciones pueden ejecutar los usuarios, registrar sesiones y auditar el uso del sistema.

### ¿En qué versiones de Windows funciona?

- Windows 10 (versión 1809 o superior)
- Windows 11
- Windows Server 2019/2022

### ¿Requiere conexión a internet?

No necesariamente. Solo requiere conexión a la red local donde está el servidor de base de datos MariaDB. La conexión a internet es opcional para el servidor de monitoreo.

### ¿Es gratuito?

Sí, BeLauncher Agent es software de código abierto bajo licencia MIT.

## Instalación

### ¿Necesito permisos de administrador?

Sí, la instalación requiere permisos de administrador porque:
- Instala archivos en Program Files
- Configura inicio automático
- Puede configurar hooks de teclado a nivel de sistema

### ¿Puedo instalar sin el instalador?

Sí, puedes copiar manualmente los archivos publicados y configurar `appsettings.json`, pero el instalador facilita el proceso.

### ¿Cómo instalo en múltiples equipos?

Opciones:
1. Instalación silenciosa con script
2. Despliegue por GPO (Group Policy)
3. Herramientas de despliegue como SCCM o PDQ Deploy

```powershell
# Instalación silenciosa
BeLauncherAgentSetup.exe /VERYSILENT /NORESTART /TASKS="autostart"
```

### ¿Puedo usar MySQL en lugar de MariaDB?

Sí, MySQL 8.0+ es compatible. Solo ajusta la cadena de conexión en `appsettings.json`.

## Configuración

### ¿Cómo agrego una nueva aplicación?

```sql
INSERT INTO apps (name, exe_path, args_default, is_active) 
VALUES (
  'Mi Aplicación',
  'C:\Program Files\MiApp\app.exe',
  '--parametro valor',
  1
);
```

### ¿Cómo permito una aplicación a un rol?

```sql
-- Obtener IDs
SELECT id FROM roles WHERE name = 'OPERADOR';
SELECT id FROM apps WHERE name = 'Mi Aplicación';

-- Asignar permiso
INSERT INTO role_apps (role_id, app_id, can_launch) 
VALUES (2, 5, 1);
```

### ¿Cómo activo un usuario nuevo?

Los usuarios se crean automáticamente con estado PENDING al iniciar sesión por primera vez:

```sql
-- Ver usuarios pendientes
SELECT * FROM users WHERE status = 'PENDING';

-- Activar usuario
UPDATE users 
SET status = 'ACTIVE' 
WHERE id = 1;

-- Asignar rol
INSERT INTO user_roles (user_id, role_id) VALUES (1, 2);
```

### ¿Puedo dar permisos especiales a un usuario específico?

Sí, usando la tabla `user_apps`:

```sql
-- Permitir app que su rol no tiene
INSERT INTO user_apps (user_id, app_id, policy) 
VALUES (1, 5, 'ALLOW');

-- Denegar app que su rol tiene
INSERT INTO user_apps (user_id, app_id, policy) 
VALUES (1, 3, 'DENY');
```

### ¿Cómo cambio el intervalo de heartbeat?

En `appsettings.json`:

```json
{
  "Heartbeat": {
    "IntervalMinutes": 10
  }
}
```

## Uso

### ¿Cómo salgo del modo kiosco?

Por defecto, requiere un PIN de administrador. Configurable en `appsettings.json`:

```json
{
  "Kiosk": {
    "RequireAdminPinToExit": true,
    "AdminPin": "1234"
  }
}
```

### ¿Las restricciones de teclado son infalibles?

No. Las restricciones a nivel de aplicación pueden ser evadidas por usuarios con conocimientos técnicos. Para mayor seguridad:

1. Usar Políticas de Grupo (GPO)
2. Configurar Windows Assigned Access
3. Usar AppLocker
4. Implementar restricciones de hardware (BIOS)

### ¿Qué pasa si pierdo conexión a la base de datos?

- La aplicación intentará reconectar automáticamente
- Los heartbeats se pausarán
- Las sesiones activas se marcarán como timeout después de N minutos sin heartbeat
- Se registrará en los logs

### ¿Puedo ejecutar aplicaciones con argumentos?

Sí, configura `args_default` en la tabla `apps`:

```sql
UPDATE apps 
SET args_default = '--kiosk https://example.com' 
WHERE id = 1;
```

## Seguridad

### ¿Las contraseñas están cifradas?

Las contraseñas de base de datos en `appsettings.json` están en texto plano por defecto. Recomendamos:

1. Usar Windows Credential Manager
2. Cifrar con DPAPI
3. Usar variables de entorno
4. Proteger el archivo con permisos NTFS

### ¿Se registran las contraseñas en los logs?

No. El sistema está diseñado para NO loguear información sensible como contraseñas.

### ¿Cómo protejo contra SQL injection?

El sistema usa Dapper con consultas parametrizadas, lo que previene SQL injection automáticamente.

### ¿Puedo usar SSL para la conexión a base de datos?

Sí, configura en `appsettings.json`:

```json
{
  "Database": {
    "SslMode": "Required",
    "SslCert": "path/to/cert.pem",
    "SslKey": "path/to/key.pem",
    "SslCa": "path/to/ca.pem"
  }
}
```

## Auditoría y Reportes

### ¿Cómo veo qué aplicaciones usa más un usuario?

```sql
SELECT 
  a.name,
  COUNT(*) as launch_count
FROM app_launch_audit ala
JOIN apps a ON a.id = ala.app_id
WHERE ala.user_id = 1
  AND ala.allowed = 1
  AND ala.requested_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
GROUP BY a.id
ORDER BY launch_count DESC;
```

### ¿Cómo veo el tiempo de uso por usuario?

```sql
SELECT * FROM v_daily_user_time
WHERE day >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
ORDER BY day DESC, total_hours DESC;
```

### ¿Cómo detecto intentos de acceso no autorizado?

```sql
SELECT 
  u.username,
  a.name as app_name,
  ala.requested_at,
  ala.decision_src
FROM app_launch_audit ala
JOIN users u ON u.id = ala.user_id
JOIN apps a ON a.id = ala.app_id
WHERE ala.allowed = 0
  AND ala.requested_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
ORDER BY ala.requested_at DESC;
```

### ¿Puedo exportar reportes?

Sí, desde MySQL/MariaDB:

```bash
# Exportar a CSV
mysql -u root -p -e "SELECT * FROM v_daily_user_time" BeLauncher_control > reporte.csv

# Exportar con formato
mysql -u root -p --table -e "SELECT * FROM v_daily_user_time" BeLauncher_control > reporte.txt
```

## Mantenimiento

### ¿Cómo hago backup de la base de datos?

```bash
# Backup completo
mysqldump -u root -p BeLauncher_control > backup_$(date +%Y%m%d).sql

# Backup comprimido
mysqldump -u root -p BeLauncher_control | gzip > backup_$(date +%Y%m%d).sql.gz
```

### ¿Cómo limpio datos antiguos?

```sql
-- Eliminar heartbeats de más de 90 días
DELETE FROM session_heartbeats
WHERE created_at < DATE_SUB(NOW(), INTERVAL 90 DAY);

-- Eliminar auditoría de más de 1 año
DELETE FROM app_launch_audit
WHERE requested_at < DATE_SUB(NOW(), INTERVAL 1 YEAR);
```

### ¿Cómo actualizo a una nueva versión?

1. Hacer backup de base de datos
2. Hacer backup de `appsettings.json`
3. Desinstalar versión anterior
4. Instalar nueva versión
5. Verificar que `appsettings.json` se mantuvo
6. Aplicar scripts de migración de BD si los hay

### ¿Los logs crecen indefinidamente?

No, Serilog está configurado para:
- Rotar diariamente
- Mantener solo los últimos 30 días
- Limitar tamaño máximo por archivo

Configurable en `appsettings.json`:

```json
{
  "Logging": {
    "File": {
      "RollingInterval": "Day",
      "RetainedFileCountLimit": 30,
      "FileSizeLimitBytes": 10485760
    }
  }
}
```

## Problemas Comunes

### Error: "No se puede conectar a la base de datos"

Verificar:
1. MariaDB está ejecutándose: `sc query MySQL`
2. Credenciales correctas en `appsettings.json`
3. Firewall permite conexión al puerto 3306/3307
4. Usuario tiene permisos en la base de datos

```sql
SHOW GRANTS FOR 'belauncher'@'%';
```

### Error: "Usuario en estado PENDING"

El usuario debe ser activado manualmente:

```sql
UPDATE users SET status = 'ACTIVE' WHERE id = 1;
INSERT INTO user_roles (user_id, role_id) VALUES (1, 2);
```

### La aplicación no inicia automáticamente

Verificar entrada en registro:

```powershell
Get-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Run" -Name "BeLauncherAgent"
```

Si no existe, agregar:

```powershell
Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Run" `
  -Name "BeLauncherAgent" `
  -Value '"C:\Program Files\BeLauncherAgent\BeLauncher.UI.exe"'
```

### Las restricciones de teclado no funcionan

1. Verificar que la aplicación se ejecute como administrador
2. Verificar configuración:

```json
{
  "Kiosk": {
    "EnableKeyboardRestrictions": true
  }
}
```

3. Considerar usar GPO o Windows Assigned Access para mayor seguridad

### Sesiones no se cierran automáticamente

Verificar que los heartbeats se estén enviando:

```sql
SELECT * FROM session_heartbeats 
WHERE session_id = 1 
ORDER BY beat_at DESC 
LIMIT 10;
```

Si no hay heartbeats recientes, verificar:
- Configuración de intervalo en `appsettings.json`
- Logs de la aplicación
- Conexión a base de datos

### Error: "Access denied for user"

El usuario de base de datos no tiene permisos:

```sql
GRANT SELECT, INSERT, UPDATE ON BeLauncher_control.* TO 'belauncher'@'%';
FLUSH PRIVILEGES;
```

## Desarrollo

### ¿Cómo compilo el proyecto?

```powershell
cd Kiosco
.\compile.ps1
```

O manualmente:

```bash
dotnet publish src/BeLauncher.UI/BeLauncher.UI.csproj -c Release -r win-x64 --self-contained
```

### ¿Cómo agrego una nueva funcionalidad?

1. Crear issue en GitHub describiendo la funcionalidad
2. Fork del repositorio
3. Crear rama: `git checkout -b feature/mi-funcionalidad`
4. Desarrollar siguiendo la arquitectura en capas
5. Agregar tests si es posible
6. Crear Pull Request

Ver [CONTRIBUTING.md](../CONTRIBUTING.md) para más detalles.

### ¿Cómo ejecuto en modo debug?

```bash
dotnet run --project src/BeLauncher.UI/BeLauncher.UI.csproj
```

O desde Visual Studio: F5

### ¿Dónde están los logs en desarrollo?

En la carpeta del proyecto:
```
Kiosco/src/BeLauncher.UI/bin/Debug/net8.0-windows/kiosco-agent{fecha}.log
```

## Integración

### ¿Puedo integrar con Active Directory?

Sí, el sistema ya detecta usuarios de dominio automáticamente. Para sincronización avanzada, puedes:

1. Crear script que consulte AD y actualice la tabla `users`
2. Usar LDAP para validación adicional
3. Sincronizar grupos de AD con roles

### ¿Puedo integrar con un sistema de tickets?

Sí, puedes:

1. Consultar la tabla `app_launch_audit` desde tu sistema
2. Crear triggers en la base de datos
3. Usar el servidor de monitoreo Socket.IO para eventos en tiempo real

### ¿Hay API REST disponible?

No en la versión actual, pero está en el roadmap. Mientras tanto, puedes:

1. Acceder directamente a la base de datos
2. Crear tu propia API que consulte las tablas
3. Usar el cliente Socket.IO para eventos

### ¿Puedo usar con Docker?

La aplicación cliente es Windows-only (WPF), pero puedes:

1. Ejecutar MariaDB en Docker
2. Ejecutar el servidor de monitoreo en Docker
3. Los clientes Windows se conectan a los contenedores

## Soporte

### ¿Dónde reporto bugs?

Crea un issue en GitHub: https://github.com/MundoTulero/Kiosko/issues

Incluye:
- Descripción del problema
- Pasos para reproducir
- Versión de Windows y .NET
- Logs relevantes (sin datos sensibles)

### ¿Dónde pido nuevas funcionalidades?

Crea un issue en GitHub con la etiqueta "enhancement".

### ¿Hay soporte comercial disponible?

[Especificar si hay soporte comercial o consultoría disponible]

### ¿Cómo contribuyo al proyecto?

Ver [CONTRIBUTING.md](../CONTRIBUTING.md) para guía completa de contribución.

## Licencia

### ¿Puedo usar esto comercialmente?

Sí, la licencia MIT permite uso comercial.

### ¿Puedo modificar el código?

Sí, puedes modificar y distribuir versiones modificadas bajo los términos de la licencia MIT.

### ¿Debo compartir mis cambios?

No es obligatorio, pero es apreciado. Considera contribuir mejoras al proyecto principal.

## Roadmap

### ¿Qué funcionalidades están planeadas?

- Dashboard web de administración
- API REST completa
- Soporte para aplicaciones web (URLs permitidas)
- Integración mejorada con Active Directory
- Reportes avanzados y analytics
- Soporte para múltiples monitores
- Modo quiosco mejorado con más restricciones

### ¿Cuándo saldrá la próxima versión?

Revisa el roadmap en GitHub para fechas estimadas y progreso.

### ¿Puedo solicitar una funcionalidad específica?

Sí, crea un issue en GitHub describiendo tu caso de uso.
