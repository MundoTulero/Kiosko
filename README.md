# BeLauncher Agent - Sistema de Control de Kiosco

Sistema de control y gestión de aplicaciones tipo kiosco para Windows, desarrollado en .NET 8 con WPF. Permite administrar el acceso de usuarios a aplicaciones específicas, registrar sesiones y auditar el uso del sistema.

## Características Principales

- **Control de Acceso Basado en Roles**: Sistema de permisos por roles y usuarios para controlar qué aplicaciones pueden ejecutarse
- **Gestión de Sesiones**: Registro automático de inicio/fin de sesión con duración y heartbeats
- **Auditoría Completa**: Registro detallado de todos los intentos de lanzamiento de aplicaciones (permitidos y denegados)
- **Modo Kiosco**: Interfaz WPF en pantalla completa con restricciones de teclado (Alt+Tab, Win, etc.)
- **Sincronización en Tiempo Real**: Comunicación con servidor de monitoreo vía Socket.IO
- **Instalador Automatizado**: Generación de instalador con Inno Setup que configura la base de datos

## Arquitectura

El proyecto sigue una arquitectura en capas limpia:

```
src/
├── BeLauncher.Domain/          # Modelos de dominio e interfaces
├── BeLauncher.Application/     # Lógica de negocio y casos de uso
├── BeLauncher.Infrastructure/  # Acceso a datos (Dapper + MariaDB)
└── BeLauncher.UI/             # Interfaz WPF y presentación
```

### Tecnologías

- **.NET 8** (Windows)
- **WPF** para la interfaz de usuario
- **MariaDB** como base de datos
- **Dapper** para acceso a datos
- **Serilog** para logging
- **Socket.IO** para comunicación en tiempo real
- **WebView2** para contenido web embebido
- **Inno Setup** para el instalador

## Requisitos

- Windows 10/11
- .NET 8 Runtime
- MariaDB 10.x o superior
- Permisos de administrador para instalación

## Instalación

### 1. Configurar Base de Datos

Ejecutar el script de creación de base de datos:

```bash
# Aplicar esquema completo
powershell -ExecutionPolicy Bypass -File scripts/db/apply_mariadb_schema.ps1
```

O manualmente con los scripts SQL en `scripts/db/`:
- `create_kiosk_control.sql` - Esquema base
- `create_sessions_log.sql` - Tablas de sesiones
- `update_roles_and_permissions.sql` - Roles y permisos
- `fix_permissions_and_roles.sql` - Correcciones

### 2. Compilar el Proyecto

```powershell
# Compilar y publicar
.\compile.ps1
```

Esto genera un ejecutable autocontenido en `artifacts/publish/win-x64/`

### 3. Generar Instalador

```powershell
# Crear instalador con Inno Setup
.\build_installer.ps1
```

El instalador se genera en `installer/Output/BeLauncherAgentSetup.exe`

### 4. Instalar en Equipos Cliente

Ejecutar el instalador y proporcionar:
- Host de base de datos
- Puerto (por defecto: 3307)
- Nombre de base de datos (por defecto: BeLauncher_control)
- Usuario y contraseña
- URL del servidor de monitoreo

## Configuración

### appsettings.json

```json
{
  "Database": {
    "Host": "localhost",
    "Port": 3307,
    "Name": "BeLauncher_control",
    "SslMode": "Preferred",
    "User": "root",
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

### Variables de Entorno (Opcional)

El instalador puede leer configuración desde variables de entorno:
- `BeLauncher_DB_HOST`
- `BeLauncher_DB_PORT`
- `BeLauncher_DB_NAME`
- `BeLauncher_DB_USER`
- `BeLauncher_DB_PASSWORD`

## Estructura de Base de Datos

### Tablas Principales

- **devices**: Equipos registrados en el sistema
- **users**: Usuarios del dominio o locales
- **roles**: Roles de acceso (DEFAULT_DENY, OPERADOR, ADMIN_APP)
- **apps**: Catálogo de aplicaciones disponibles
- **role_apps**: Permisos de aplicaciones por rol
- **user_apps**: Excepciones de permisos por usuario
- **sessions**: Registro de sesiones de usuario
- **session_heartbeats**: Latidos de sesión para detectar desconexiones
- **app_launch_audit**: Auditoría de lanzamientos de aplicaciones

### Vistas

- **v_daily_user_time**: Tiempo de uso diario por usuario

## Uso

### Inicio Automático

El instalador puede configurar el inicio automático con Windows mediante la tarea "autostart" que agrega una entrada en el registro:

```
HKCU\Software\Microsoft\Windows\CurrentVersion\Run\BeLauncherAgent
```

### Gestión de Roles

```sql
-- Crear un nuevo rol
INSERT INTO roles (name, description) VALUES ('VENDEDOR', 'Acceso a apps de ventas');

-- Asignar rol a usuario
INSERT INTO user_roles (user_id, role_id) VALUES (1, 2);

-- Permitir app a rol
INSERT INTO role_apps (role_id, app_id, can_launch) VALUES (2, 1, 1);
```

### Excepciones de Usuario

```sql
-- Permitir app específica a usuario (sobrescribe rol)
INSERT INTO user_apps (user_id, app_id, policy) VALUES (1, 5, 'ALLOW');

-- Denegar app específica a usuario
INSERT INTO user_apps (user_id, app_id, policy) VALUES (1, 3, 'DENY');
```

## Desarrollo

### Estructura del Código

```
BeLauncher.Domain/
├── Entities/          # Entidades de dominio
├── Interfaces/        # Contratos de servicios y repositorios
└── ValueObjects/      # Objetos de valor

BeLauncher.Application/
├── Services/          # Servicios de aplicación
└── DTOs/             # Objetos de transferencia de datos

BeLauncher.Infrastructure/
├── Repositories/      # Implementación de repositorios con Dapper
├── Data/             # Contexto y configuración de BD
└── Services/         # Servicios de infraestructura

BeLauncher.UI/
├── Views/            # Ventanas y controles WPF
├── ViewModels/       # ViewModels para MVVM
└── Services/         # Servicios de UI
```

### Agregar Paquetes NuGet

```powershell
.\add_package.ps1 -PackageName "NombrePaquete" -Version "1.0.0"
```

### Logging

Los logs se guardan en archivos diarios con Serilog:
- Ubicación: Carpeta de la aplicación
- Formato: `kiosco-agent{Date}.log`
- Nivel: Information (configurable)

## Scripts Útiles

- `compile.ps1` - Compila y publica el proyecto
- `build_installer.ps1` - Genera el instalador
- `add_package.ps1` - Agrega paquetes NuGet
- `add_webview.ps1` - Configura WebView2
- `scripts/publish_selfcontained.ps1` - Publicación autocontenida

## Seguridad

- **Deny by Default**: Sin permisos explícitos, ninguna app puede ejecutarse
- **Credenciales Protegidas**: Se recomienda usar Windows Credential Manager o DPAPI
- **Auditoría Completa**: Todos los intentos de acceso quedan registrados
- **Restricciones de Teclado**: Bloqueo de combinaciones comunes (Alt+Tab, Win, etc.)
- **Modo Kiosco**: Ventana siempre visible y en primer plano

## Limitaciones Conocidas

- Las restricciones de teclado no son infalibles sin GPO o Windows Assigned Access
- Requiere permisos de administrador para instalación
- El hook de teclado puede ser evadido por usuarios con conocimientos técnicos
- Para entornos de alta seguridad, se recomienda combinar con políticas de grupo

## Contribuir

1. Fork el repositorio
2. Crea una rama para tu feature (`git checkout -b feature/nueva-funcionalidad`)
3. Commit tus cambios (`git commit -am 'Agrega nueva funcionalidad'`)
4. Push a la rama (`git push origin feature/nueva-funcionalidad`)
5. Crea un Pull Request

## Licencia

[Especificar licencia]

## Soporte

Para reportar problemas o solicitar funcionalidades, crear un issue en el repositorio.

## Roadmap

- [ ] Integración con Active Directory
- [ ] Dashboard web de administración
- [ ] Soporte para múltiples monitores
- [ ] Reportes de uso avanzados
- [ ] API REST para gestión remota
- [ ] Soporte para aplicaciones web (URLs permitidas)
