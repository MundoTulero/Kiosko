# BeLauncher Agent - Carpeta del Proyecto

Esta carpeta contiene el código fuente y scripts de compilación del proyecto BeLauncher Agent.

## Estructura

```
Kiosco/
├── src/                          # Código fuente
│   ├── BeLauncher.Domain/        # Capa de dominio
│   ├── BeLauncher.Application/   # Capa de aplicación
│   ├── BeLauncher.Infrastructure/# Capa de infraestructura
│   └── BeLauncher.UI/            # Interfaz WPF
├── scripts/                      # Scripts de utilidad
│   ├── db/                       # Scripts de base de datos
│   └── publish_selfcontained.ps1 # Script de publicación
├── installer/                    # Configuración del instalador
│   ├── belauncher_agent.iss      # Script de Inno Setup
│   └── Output/                   # Instaladores generados
├── artifacts/                    # Artefactos de compilación
│   └── publish/                  # Binarios publicados
├── compile.ps1                   # Script de compilación
├── build_installer.ps1           # Script para generar instalador
├── add_package.ps1               # Agregar paquetes NuGet
├── add_webview.ps1               # Configurar WebView2
└── guia_bbdd.txt                 # Guía de base de datos
```

## Scripts Disponibles

### compile.ps1

Compila y publica el proyecto como ejecutable autocontenido.

```powershell
.\compile.ps1
```

Genera el ejecutable en: `artifacts/publish/win-x64/BeLauncher.UI.exe`

### build_installer.ps1

Genera el instalador usando Inno Setup.

```powershell
.\build_installer.ps1
```

Genera el instalador en: `installer/Output/BeLauncherAgentSetup.exe`

**Nota**: Requiere Inno Setup 6 instalado.

### add_package.ps1

Agrega un paquete NuGet a un proyecto.

```powershell
.\add_package.ps1 -PackageName "Serilog" -Version "3.1.1" -Project "BeLauncher.UI"
```

### add_webview.ps1

Configura WebView2 en el proyecto.

```powershell
.\add_webview.ps1
```

## Compilación Manual

### Requisitos

- .NET 8 SDK
- Visual Studio 2022 (opcional)
- Inno Setup 6 (para generar instalador)

### Pasos

1. **Restaurar dependencias**
   ```bash
   dotnet restore src/BeLauncher.UI/BeLauncher.UI.csproj
   ```

2. **Compilar en modo Debug**
   ```bash
   dotnet build src/BeLauncher.UI/BeLauncher.UI.csproj -c Debug
   ```

3. **Compilar en modo Release**
   ```bash
   dotnet build src/BeLauncher.UI/BeLauncher.UI.csproj -c Release
   ```

4. **Publicar autocontenido**
   ```bash
   dotnet publish src/BeLauncher.UI/BeLauncher.UI.csproj `
     -c Release `
     -r win-x64 `
     --self-contained true `
     /p:PublishSingleFile=true `
     /p:IncludeNativeLibrariesForSelfExtract=true `
     -o artifacts/publish/win-x64
   ```

## Configuración

### appsettings.json

Archivo de configuración principal (se genera durante la instalación):

```json
{
  "Database": {
    "Host": "localhost",
    "Port": 3306,
    "Name": "BeLauncher_control",
    "User": "belauncher",
    "Password": "tu_password"
  },
  "Heartbeat": {
    "IntervalMinutes": 5
  },
  "Monitoring": {
    "ServerUrl": "http://localhost:4001"
  }
}
```

### Variables de Entorno

El script `build_installer.ps1` puede leer configuración desde:

- `BeLauncher_DB_HOST`
- `BeLauncher_DB_PORT`
- `BeLauncher_DB_NAME`
- `BeLauncher_DB_USER`
- `BeLauncher_DB_PASSWORD`

O desde un archivo `.env` en `../server/.env`

## Base de Datos

### Aplicar Esquema

```powershell
cd scripts/db
.\apply_mariadb_schema.ps1
```

O manualmente:

```bash
mysql -u root -p BeLauncher_control < scripts/db/create_kiosk_control.sql
mysql -u root -p BeLauncher_control < scripts/db/create_sessions_log.sql
mysql -u root -p BeLauncher_control < scripts/db/update_roles_and_permissions.sql
```

### Scripts SQL Disponibles

- `create_kiosk_control.sql` - Esquema completo de base de datos
- `create_sessions_log.sql` - Tablas de sesiones y auditoría
- `update_roles_and_permissions.sql` - Roles y permisos
- `update_campaigns_and_logs.sql` - Campañas (si aplica)
- `fix_permissions_and_roles.sql` - Correcciones de permisos

## Desarrollo

### Agregar Nueva Capa/Proyecto

```bash
# Crear nuevo proyecto
dotnet new classlib -n BeLauncher.NuevaCapa -f net8.0

# Agregar referencia
dotnet add src/BeLauncher.UI/BeLauncher.UI.csproj reference src/BeLauncher.NuevaCapa/BeLauncher.NuevaCapa.csproj
```

### Agregar Paquete NuGet

```bash
dotnet add src/BeLauncher.UI/BeLauncher.UI.csproj package NombrePaquete
```

### Ejecutar en Modo Debug

```bash
dotnet run --project src/BeLauncher.UI/BeLauncher.UI.csproj
```

## Solución de Problemas

### Error: "No se encuentra dotnet"

Asegúrate de tener .NET 8 SDK instalado:

```bash
dotnet --version
```

Si no está instalado, descarga desde: https://dotnet.microsoft.com/download/dotnet/8.0

### Error: "No se encuentra ISCC.exe"

Instala Inno Setup 6 desde: https://jrsoftware.org/isdl.php

O actualiza la ruta en `build_installer.ps1`:

```powershell
$isccPath = "C:\Program Files (x86)\Inno Setup 6\ISCC.exe"
```

### Error de Compilación

Limpia y reconstruye:

```bash
dotnet clean
dotnet restore
dotnet build
```

### Error de Permisos

Ejecuta PowerShell como administrador:

```powershell
Start-Process powershell -Verb RunAs
```

## Testing

### Ejecutar Tests (si existen)

```bash
dotnet test
```

### Ejecutar con Logs Detallados

```bash
dotnet run --project src/BeLauncher.UI/BeLauncher.UI.csproj --verbosity detailed
```

## Documentación Adicional

- [README principal](../README.md) - Documentación general del proyecto
- [INSTALLATION.md](../docs/INSTALLATION.md) - Guía de instalación detallada
- [ARCHITECTURE.md](../docs/ARCHITECTURE.md) - Arquitectura del sistema
- [DATABASE.md](../docs/DATABASE.md) - Documentación de base de datos
- [SECURITY.md](../docs/SECURITY.md) - Políticas de seguridad

## Licencia

Ver [LICENSE](../LICENSE) en la raíz del repositorio.
