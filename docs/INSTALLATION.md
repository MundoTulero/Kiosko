# Guía de Instalación Detallada

Esta guía proporciona instrucciones paso a paso para instalar y configurar BeLauncher Agent.

## Requisitos Previos

### Software Requerido

1. **Sistema Operativo**
   - Windows 10 (versión 1809 o superior)
   - Windows 11
   - Windows Server 2019/2022

2. **.NET Runtime**
   - .NET 8.0 Runtime (incluido en instalador autocontenido)
   - O descargar desde: https://dotnet.microsoft.com/download/dotnet/8.0

3. **Base de Datos**
   - MariaDB 10.6 o superior
   - MySQL 8.0 o superior (compatible)

4. **Herramientas de Desarrollo** (solo para compilar)
   - Visual Studio 2022 o superior
   - .NET 8 SDK
   - Inno Setup 6 (para generar instalador)

### Hardware Recomendado

- Procesador: 2 GHz o superior
- RAM: 4 GB mínimo, 8 GB recomendado
- Disco: 500 MB de espacio libre
- Red: Conexión a red local para acceso a base de datos

## Instalación del Servidor de Base de Datos

### Opción 1: MariaDB en Windows

1. Descargar MariaDB desde https://mariadb.org/download/
2. Ejecutar el instalador
3. Durante la instalación:
   - Establecer contraseña de root
   - Configurar puerto (por defecto 3306)
   - Habilitar acceso remoto si es necesario

4. Verificar instalación:
   ```cmd
   mysql -u root -p
   ```

### Opción 2: MariaDB en Docker

```bash
docker run -d \
  --name mariadb-belauncher \
  -p 3307:3306 \
  -e MYSQL_ROOT_PASSWORD=tu_password \
  -e MYSQL_DATABASE=BeLauncher_control \
  -v mariadb_data:/var/lib/mysql \
  mariadb:10.11
```

### Configurar Base de Datos

1. Conectar a MariaDB:
   ```bash
   mysql -u root -p -h localhost -P 3307
   ```

2. Crear base de datos:
   ```sql
   CREATE DATABASE IF NOT EXISTS BeLauncher_control
     CHARACTER SET utf8mb4
     COLLATE utf8mb4_unicode_ci;
   ```

3. Crear usuario de aplicación:
   ```sql
   CREATE USER 'belauncher'@'%' IDENTIFIED BY 'password_seguro';
   GRANT ALL PRIVILEGES ON BeLauncher_control.* TO 'belauncher'@'%';
   FLUSH PRIVILEGES;
   ```

4. Aplicar esquema:
   ```bash
   cd Kiosco/scripts/db
   mysql -u root -p BeLauncher_control < create_kiosk_control.sql
   mysql -u root -p BeLauncher_control < create_sessions_log.sql
   mysql -u root -p BeLauncher_control < update_roles_and_permissions.sql
   ```

   O usar el script PowerShell:
   ```powershell
   .\scripts\db\apply_mariadb_schema.ps1
   ```

## Compilación desde Código Fuente

### 1. Clonar Repositorio

```bash
git clone https://github.com/MundoTulero/Kiosko.git
cd Kiosko/Kiosco
```

### 2. Restaurar Dependencias

```bash
dotnet restore src/BeLauncher.UI/BeLauncher.UI.csproj
```

### 3. Compilar Proyecto

```powershell
# Usando el script incluido
.\compile.ps1

# O manualmente
dotnet publish src/BeLauncher.UI/BeLauncher.UI.csproj `
  -c Release `
  -r win-x64 `
  --self-contained true `
  /p:PublishSingleFile=true `
  /p:IncludeNativeLibrariesForSelfExtract=true `
  /p:DebugType=none `
  -o artifacts/publish/win-x64
```

### 4. Generar Instalador

```powershell
# Configurar variables de entorno (opcional)
$env:BeLauncher_DB_HOST = "10.0.99.5"
$env:BeLauncher_DB_PORT = "3307"
$env:BeLauncher_DB_NAME = "BeLauncher_control"
$env:BeLauncher_DB_USER = "belauncher"
$env:BeLauncher_DB_PASSWORD = "tu_password"

# Generar instalador
.\build_installer.ps1
```

El instalador se generará en `installer/Output/BeLauncherAgentSetup.exe`

## Instalación en Equipos Cliente

### Instalación Interactiva

1. Ejecutar `BeLauncherAgentSetup.exe` como administrador
2. Seguir el asistente de instalación
3. En la pantalla de configuración de base de datos, ingresar:
   - **Host**: IP o nombre del servidor de base de datos
   - **Puerto**: Puerto de MariaDB (por defecto 3307)
   - **Base de Datos**: BeLauncher_control
   - **Usuario**: Usuario de base de datos
   - **Contraseña**: Contraseña del usuario
   - **Servidor de Monitoreo**: URL del servidor Socket.IO (ej: http://10.0.99.5:4001)

4. Seleccionar opciones:
   - ☑ Crear acceso directo en el escritorio
   - ☑ Iniciar con Windows (Run)

5. Completar instalación

### Instalación Silenciosa

Para instalación desatendida:

```cmd
BeLauncherAgentSetup.exe /VERYSILENT /NORESTART /TASKS="desktopicon,autostart"
```

Luego configurar manualmente `appsettings.json` en:
```
C:\Program Files\BeLauncherAgent\appsettings.json
```

### Instalación por GPO

1. Copiar el instalador a un recurso compartido de red
2. Crear GPO de instalación de software:
   - Computer Configuration → Policies → Software Settings → Software Installation
   - New → Package
   - Seleccionar el instalador
   - Configurar como "Assigned"

3. Configurar `appsettings.json` mediante GPO:
   - Computer Configuration → Preferences → Windows Settings → Files
   - Copiar archivo de configuración pre-configurado

## Configuración Post-Instalación

### 1. Verificar Conexión a Base de Datos

Revisar el log de la aplicación:
```
C:\Program Files\BeLauncherAgent\kiosco-agent{fecha}.log
```

Buscar líneas como:
```
[INF] Database connection successful
[INF] Device registered: HOSTNAME
```

### 2. Registrar Aplicaciones Permitidas

```sql
-- Agregar aplicación
INSERT INTO apps (name, exe_path, args_default, icon_path, is_active) 
VALUES (
  'Google Chrome',
  'C:\Program Files\Google\Chrome\Application\chrome.exe',
  '--kiosk https://example.com',
  'C:\Program Files\Google\Chrome\Application\chrome.exe',
  1
);

-- Obtener ID de la app
SELECT id FROM apps WHERE name = 'Google Chrome';

-- Permitir app al rol OPERADOR
INSERT INTO role_apps (role_id, app_id, can_launch) 
VALUES (2, LAST_INSERT_ID(), 1);
```

### 3. Configurar Usuarios

```sql
-- Los usuarios se registran automáticamente al iniciar sesión
-- Para activar un usuario pendiente:
UPDATE users 
SET status = 'ACTIVE' 
WHERE username = 'jlopez' AND domain_name = 'MI_DOMINIO';

-- Asignar rol
INSERT INTO user_roles (user_id, role_id)
SELECT id, 2 FROM users 
WHERE username = 'jlopez' AND domain_name = 'MI_DOMINIO';
```

### 4. Configurar Inicio Automático

Si no se seleccionó durante la instalación:

```cmd
reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Run" ^
  /v "BeLauncherAgent" ^
  /t REG_SZ ^
  /d "\"C:\Program Files\BeLauncherAgent\BeLauncher.UI.exe\"" ^
  /f
```

### 5. Configurar Firewall

Si el servidor de monitoreo está en otra red:

```powershell
New-NetFirewallRule -DisplayName "BeLauncher Agent" `
  -Direction Outbound `
  -Program "C:\Program Files\BeLauncherAgent\BeLauncher.UI.exe" `
  -Action Allow
```

## Actualización

### Actualizar Aplicación

1. Desinstalar versión anterior (mantiene configuración)
2. Instalar nueva versión
3. Verificar que `appsettings.json` se mantuvo

### Actualizar Base de Datos

1. Hacer backup:
   ```bash
   mysqldump -u root -p BeLauncher_control > backup_$(date +%Y%m%d).sql
   ```

2. Aplicar scripts de migración:
   ```bash
   mysql -u root -p BeLauncher_control < scripts/db/update_YYYYMMDD.sql
   ```

## Desinstalación

### Desinstalación Completa

1. Ejecutar desinstalador desde:
   - Panel de Control → Programas y Características
   - O: `C:\Program Files\BeLauncherAgent\unins000.exe`

2. Eliminar datos residuales (opcional):
   ```powershell
   Remove-Item "C:\Program Files\BeLauncherAgent" -Recurse -Force
   reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Run" /v "BeLauncherAgent" /f
   ```

### Mantener Base de Datos

La desinstalación no afecta la base de datos. Para eliminarla:

```sql
DROP DATABASE BeLauncher_control;
DROP USER 'belauncher'@'%';
```

## Solución de Problemas

### Error de Conexión a Base de Datos

1. Verificar que MariaDB esté ejecutándose:
   ```cmd
   sc query MySQL
   ```

2. Probar conexión manual:
   ```cmd
   mysql -h 10.0.99.5 -P 3307 -u belauncher -p
   ```

3. Verificar firewall del servidor de base de datos

### Aplicación No Inicia

1. Verificar logs en:
   ```
   C:\Program Files\BeLauncherAgent\kiosco-agent{fecha}.log
   ```

2. Verificar que .NET 8 Runtime esté instalado:
   ```cmd
   dotnet --list-runtimes
   ```

3. Ejecutar como administrador

### Restricciones de Teclado No Funcionan

1. Verificar que la aplicación se ejecute como administrador
2. Revisar configuración en `appsettings.json`:
   ```json
   "Kiosk": {
     "EnableKeyboardRestrictions": true
   }
   ```

3. Considerar usar Windows Assigned Access para mayor seguridad

### Sesiones No Se Registran

1. Verificar que el usuario esté en estado ACTIVE:
   ```sql
   SELECT * FROM users WHERE username = 'usuario';
   ```

2. Verificar que el dispositivo esté registrado:
   ```sql
   SELECT * FROM devices WHERE hostname = 'NOMBRE_PC';
   ```

3. Revisar logs de heartbeat

## Soporte Adicional

Para más ayuda:
- Revisar documentación en `/docs`
- Crear issue en GitHub
- Revisar logs de la aplicación
- Consultar FAQ en el README
