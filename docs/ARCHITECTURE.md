# Arquitectura del Sistema

Este documento describe la arquitectura técnica de BeLauncher Agent.

## Visión General

BeLauncher Agent es una aplicación de escritorio Windows que implementa un sistema de control de acceso tipo kiosco con arquitectura en capas limpia (Clean Architecture).

```
┌─────────────────────────────────────────────────────────┐
│                    BeLauncher.UI (WPF)                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │   MainWindow │  │  AppLauncher │  │  LoginView   │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│              BeLauncher.Application                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ UserService  │  │ AuthService  │  │SessionService│  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│                BeLauncher.Domain                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │   Entities   │  │  Interfaces  │  │ ValueObjects │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
                           ▲
                           │
┌─────────────────────────────────────────────────────────┐
│            BeLauncher.Infrastructure                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ Repositories │  │ Dapper/MySQL │  │  OS Services │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
                           │
                           ▼
                    ┌──────────────┐
                    │   MariaDB    │
                    └──────────────┘
```

## Capas de la Arquitectura

### 1. Domain (Dominio)

**Responsabilidad**: Contiene la lógica de negocio central y las reglas del dominio.

**Características**:
- No tiene dependencias externas
- Define entidades, value objects e interfaces
- Contiene reglas de negocio puras
- Es el núcleo del sistema

**Componentes**:

```
BeLauncher.Domain/
├── Entities/
│   ├── User.cs              # Usuario del sistema
│   ├── Device.cs            # Dispositivo/equipo
│   ├── Role.cs              # Rol de acceso
│   ├── App.cs               # Aplicación del catálogo
│   ├── Session.cs           # Sesión de usuario
│   └── AppLaunchAudit.cs    # Registro de auditoría
├── Interfaces/
│   ├── IUserRepository.cs
│   ├── IDeviceRepository.cs
│   ├── ISessionRepository.cs
│   └── IAuditRepository.cs
└── ValueObjects/
    ├── UserType.cs          # DOMAIN/LOCAL
    ├── UserStatus.cs        # PENDING/ACTIVE/BLOCKED
    └── AppPolicy.cs         # ALLOW/DENY
```

**Ejemplo de Entidad**:

```csharp
public class User
{
    public long Id { get; set; }
    public string UserName { get; set; }
    public string? DomainName { get; set; }
    public string? DisplayName { get; set; }
    public string? WindowsSid { get; set; }
    public UserType UserType { get; set; }
    public UserStatus Status { get; set; }
    public DateTime? LastLoginAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    
    public string FullUserName => 
        string.IsNullOrEmpty(DomainName) 
            ? UserName 
            : $"{DomainName}\\{UserName}";
}
```

### 2. Application (Aplicación)

**Responsabilidad**: Orquesta los casos de uso y coordina el flujo de datos.

**Características**:
- Depende solo de Domain
- Implementa casos de uso de negocio
- Coordina entre repositorios y servicios
- No contiene lógica de infraestructura

**Componentes**:

```
BeLauncher.Application/
├── Services/
│   ├── UserService.cs           # Gestión de usuarios
│   ├── AuthorizationService.cs  # Autorización de apps
│   ├── SessionService.cs        # Gestión de sesiones
│   └── AuditService.cs          # Registro de auditoría
├── DTOs/
│   ├── UserDto.cs
│   ├── AppDto.cs
│   └── SessionDto.cs
└── Interfaces/
    ├── IUserService.cs
    ├── IAuthorizationService.cs
    └── ISessionService.cs
```

**Ejemplo de Servicio**:

```csharp
public class AuthorizationService : IAuthorizationService
{
    private readonly IUserRepository _userRepository;
    private readonly IAppRepository _appRepository;
    private readonly IAuditRepository _auditRepository;
    private readonly ILogger<AuthorizationService> _logger;

    public async Task<AuthorizationResult> CanLaunchAppAsync(
        long userId, 
        long appId)
    {
        // 1. Verificar excepción de usuario
        var userException = await _userRepository
            .GetUserAppPolicyAsync(userId, appId);
        
        if (userException != null)
        {
            return new AuthorizationResult
            {
                Allowed = userException.Policy == AppPolicy.Allow,
                DecisionSource = DecisionSource.UserException
            };
        }

        // 2. Verificar permisos de rol
        var roles = await _userRepository.GetUserRolesAsync(userId);
        var rolePermissions = await _appRepository
            .GetRoleAppPermissionsAsync(roles.Select(r => r.Id), appId);

        if (rolePermissions.Any(p => p.CanLaunch))
        {
            return new AuthorizationResult
            {
                Allowed = true,
                DecisionSource = DecisionSource.Role
            };
        }

        // 3. Deny by default
        return new AuthorizationResult
        {
            Allowed = false,
            DecisionSource = DecisionSource.DefaultDeny
        };
    }
}
```

### 3. Infrastructure (Infraestructura)

**Responsabilidad**: Implementa detalles técnicos y acceso a recursos externos.

**Características**:
- Depende de Domain
- Implementa interfaces definidas en Domain
- Acceso a base de datos, sistema operativo, red
- Contiene detalles de implementación

**Componentes**:

```
BeLauncher.Infrastructure/
├── Data/
│   ├── DbConnectionFactory.cs   # Factory de conexiones
│   └── DatabaseConfig.cs        # Configuración de BD
├── Repositories/
│   ├── UserRepository.cs        # Implementación con Dapper
│   ├── DeviceRepository.cs
│   ├── SessionRepository.cs
│   └── AuditRepository.cs
├── Services/
│   ├── WindowsIdentityService.cs  # Obtener usuario Windows
│   ├── DeviceInfoService.cs       # Info del dispositivo
│   └── MonitoringClient.cs        # Cliente Socket.IO
└── Persistence/
    └── DapperExtensions.cs        # Extensiones de Dapper
```

**Ejemplo de Repositorio**:

```csharp
public class UserRepository : IUserRepository
{
    private readonly IDbConnectionFactory _connectionFactory;
    private readonly ILogger<UserRepository> _logger;

    public async Task<User?> GetByIdAsync(long id)
    {
        using var connection = _connectionFactory.CreateConnection();
        
        const string sql = @"
            SELECT id, username, domain_name, display_name, 
                   windows_sid, user_type, status, last_login_at,
                   created_at, updated_at
            FROM users 
            WHERE id = @Id";

        return await connection.QueryFirstOrDefaultAsync<User>(
            sql, 
            new { Id = id });
    }

    public async Task<User?> GetByDomainAndUsernameAsync(
        string? domainName, 
        string userName)
    {
        using var connection = _connectionFactory.CreateConnection();
        
        const string sql = @"
            SELECT * FROM users 
            WHERE (domain_name = @DomainName OR 
                   (domain_name IS NULL AND @DomainName IS NULL))
              AND username = @UserName";

        return await connection.QueryFirstOrDefaultAsync<User>(
            sql, 
            new { DomainName = domainName, UserName = userName });
    }
}
```

### 4. UI (Interfaz de Usuario)

**Responsabilidad**: Presenta información al usuario y captura interacciones.

**Características**:
- Depende de Application, Domain e Infrastructure
- Implementada en WPF con patrón MVVM
- Maneja eventos de UI y del sistema
- Coordina servicios de aplicación

**Componentes**:

```
BeLauncher.UI/
├── Views/
│   ├── MainWindow.xaml          # Ventana principal
│   ├── LoginView.xaml           # Vista de login
│   ├── AppLauncherView.xaml     # Launcher de apps
│   └── AdminPinDialog.xaml      # Diálogo de PIN admin
├── ViewModels/
│   ├── MainViewModel.cs
│   ├── LoginViewModel.cs
│   └── AppLauncherViewModel.cs
├── Services/
│   ├── KeyboardHookService.cs   # Hook de teclado
│   ├── WindowService.cs         # Gestión de ventanas
│   └── NavigationService.cs     # Navegación entre vistas
├── Converters/
│   └── BoolToVisibilityConverter.cs
└── Resources/
    ├── Styles.xaml
    └── Icons/
```

**Ejemplo de ViewModel**:

```csharp
public class AppLauncherViewModel : ViewModelBase
{
    private readonly IAuthorizationService _authService;
    private readonly IAuditService _auditService;
    private readonly ISessionService _sessionService;
    
    public ObservableCollection<AppDto> AvailableApps { get; }
    
    public ICommand LaunchAppCommand { get; }

    private async Task LaunchAppAsync(AppDto app)
    {
        var currentUser = _sessionService.CurrentUser;
        var currentSession = _sessionService.CurrentSession;

        // Verificar autorización
        var authResult = await _authService
            .CanLaunchAppAsync(currentUser.Id, app.Id);

        // Registrar auditoría
        await _auditService.RecordAppLaunchAsync(new AppLaunchAudit
        {
            SessionId = currentSession.Id,
            UserId = currentUser.Id,
            DeviceId = currentSession.DeviceId,
            AppId = app.Id,
            Allowed = authResult.Allowed,
            DecisionSource = authResult.DecisionSource,
            RequestedAt = DateTime.Now
        });

        if (authResult.Allowed)
        {
            // Lanzar aplicación
            Process.Start(new ProcessStartInfo
            {
                FileName = app.ExePath,
                Arguments = app.ArgsDefault,
                WorkingDirectory = app.WorkingDir,
                UseShellExecute = true
            });
        }
        else
        {
            MessageBox.Show(
                "No tiene permisos para ejecutar esta aplicación",
                "Acceso Denegado",
                MessageBoxButton.OK,
                MessageBoxImage.Warning);
        }
    }
}
```

## Flujos Principales

### Flujo de Inicio de Sesión

```
1. Usuario inicia aplicación
   │
   ├─> WindowsIdentityService obtiene usuario actual de Windows
   │
   ├─> UserService busca o crea usuario en BD
   │   ├─> Si no existe: crea con status PENDING
   │   └─> Si existe: verifica status
   │
   ├─> Si status != ACTIVE: mostrar mensaje y cerrar
   │
   ├─> DeviceInfoService obtiene info del equipo
   │
   ├─> DeviceService registra/actualiza dispositivo
   │
   ├─> SessionService inicia nueva sesión
   │   ├─> Inserta registro en tabla sessions
   │   └─> Inicia timer de heartbeats
   │
   └─> Navegar a AppLauncherView
```

### Flujo de Lanzamiento de Aplicación

```
1. Usuario hace clic en aplicación
   │
   ├─> AuthorizationService.CanLaunchAppAsync()
   │   │
   │   ├─> Verificar excepción de usuario (user_apps)
   │   │   └─> Si existe: retornar ALLOW/DENY
   │   │
   │   ├─> Verificar permisos de roles (role_apps)
   │   │   └─> Si algún rol permite: retornar ALLOW
   │   │
   │   └─> Deny by default: retornar DENY
   │
   ├─> AuditService.RecordAppLaunchAsync()
   │   └─> Insertar en app_launch_audit
   │
   ├─> Si ALLOW:
   │   └─> Process.Start() con exe_path y args
   │
   └─> Si DENY:
       └─> Mostrar mensaje de error
```

### Flujo de Heartbeat

```
Timer cada N minutos:
   │
   ├─> SessionService.SendHeartbeatAsync()
   │   ├─> Insertar en session_heartbeats
   │   └─> Actualizar last_seen_at en devices
   │
   └─> MonitoringClient.SendHeartbeat()
       └─> Emitir evento Socket.IO al servidor
```

### Flujo de Cierre de Sesión

```
1. Usuario cierra aplicación o sistema se apaga
   │
   ├─> SessionService.EndSessionAsync()
   │   ├─> Calcular duration_seconds
   │   ├─> Establecer session_end
   │   ├─> Establecer end_reason
   │   └─> Actualizar registro en sessions
   │
   └─> Detener timer de heartbeats
```

## Patrones de Diseño

### Repository Pattern

Abstrae el acceso a datos detrás de interfaces:

```csharp
public interface IUserRepository
{
    Task<User?> GetByIdAsync(long id);
    Task<User?> GetByDomainAndUsernameAsync(string? domain, string userName);
    Task<long> CreateAsync(User user);
    Task UpdateAsync(User user);
    Task<IEnumerable<Role>> GetUserRolesAsync(long userId);
}
```

### Service Layer Pattern

Encapsula lógica de negocio en servicios:

```csharp
public interface ISessionService
{
    Task<Session> StartSessionAsync(long userId, long deviceId);
    Task SendHeartbeatAsync(long sessionId);
    Task EndSessionAsync(long sessionId, EndReason reason);
}
```

### Dependency Injection

Todas las dependencias se inyectan vía constructor:

```csharp
public class UserService : IUserService
{
    private readonly IUserRepository _userRepository;
    private readonly ILogger<UserService> _logger;
    
    public UserService(
        IUserRepository userRepository,
        ILogger<UserService> logger)
    {
        _userRepository = userRepository;
        _logger = logger;
    }
}
```

### Factory Pattern

Para crear conexiones a base de datos:

```csharp
public interface IDbConnectionFactory
{
    IDbConnection CreateConnection();
}

public class MySqlConnectionFactory : IDbConnectionFactory
{
    private readonly string _connectionString;
    
    public IDbConnection CreateConnection()
    {
        return new MySqlConnection(_connectionString);
    }
}
```

## Seguridad

### Principio de Deny by Default

```csharp
// Sin permisos explícitos, todo está denegado
public async Task<bool> CanLaunchAppAsync(long userId, long appId)
{
    // 1. Verificar excepciones explícitas
    // 2. Verificar permisos de rol
    // 3. Si nada coincide: DENY
    return false;
}
```

### Auditoría Completa

Todos los intentos de acceso se registran:

```csharp
await _auditService.RecordAppLaunchAsync(new AppLaunchAudit
{
    UserId = userId,
    AppId = appId,
    Allowed = result.Allowed,
    DecisionSource = result.DecisionSource,
    Message = result.Message
});
```

### Protección de Credenciales

```csharp
// Opción 1: Windows Credential Manager
var credential = CredentialManager.ReadCredential("BeLauncher_DB");

// Opción 2: DPAPI
var encrypted = ProtectedData.Protect(
    Encoding.UTF8.GetBytes(password),
    entropy,
    DataProtectionScope.LocalMachine);
```

## Logging

### Niveles de Log

```csharp
_logger.LogTrace("Detalle muy específico");
_logger.LogDebug("Información de depuración");
_logger.LogInformation("Evento normal");
_logger.LogWarning("Situación inusual pero manejable");
_logger.LogError(ex, "Error recuperable");
_logger.LogCritical(ex, "Error crítico del sistema");
```

### Structured Logging con Serilog

```csharp
_logger.LogInformation(
    "Usuario {UserName} lanzó app {AppName} - Resultado: {Allowed}",
    userName,
    appName,
    allowed);
```

## Configuración

### appsettings.json

```json
{
  "Database": {
    "Host": "localhost",
    "Port": 3306,
    "Name": "BeLauncher_control",
    "User": "belauncher",
    "Password": "encrypted_or_from_credential_manager"
  },
  "Heartbeat": {
    "IntervalMinutes": 5
  },
  "Monitoring": {
    "ServerUrl": "http://localhost:4001",
    "ReconnectDelay": 5000
  },
  "Kiosk": {
    "EnableKeyboardRestrictions": true,
    "RequireAdminPinToExit": true
  }
}
```

## Extensibilidad

### Agregar Nuevo Repositorio

1. Definir interfaz en Domain:
```csharp
public interface ICampaignRepository
{
    Task<Campaign?> GetByIdAsync(long id);
}
```

2. Implementar en Infrastructure:
```csharp
public class CampaignRepository : ICampaignRepository
{
    // Implementación con Dapper
}
```

3. Registrar en DI:
```csharp
services.AddScoped<ICampaignRepository, CampaignRepository>();
```

### Agregar Nuevo Servicio

1. Definir interfaz en Application:
```csharp
public interface ICampaignService
{
    Task<IEnumerable<Campaign>> GetActiveCampaignsAsync();
}
```

2. Implementar servicio:
```csharp
public class CampaignService : ICampaignService
{
    private readonly ICampaignRepository _repository;
    // Implementación
}
```

3. Registrar en DI:
```csharp
services.AddScoped<ICampaignService, CampaignService>();
```

## Performance

### Optimizaciones Implementadas

1. **Connection Pooling**: MySqlConnector maneja pool automáticamente
2. **Async/Await**: Todas las operaciones I/O son asíncronas
3. **Dapper**: Micro-ORM de alto rendimiento
4. **Índices de BD**: Índices en columnas frecuentemente consultadas
5. **Caching**: Caché de aplicaciones disponibles en memoria

### Métricas Típicas

- Inicio de sesión: < 500ms
- Verificación de autorización: < 100ms
- Lanzamiento de app: < 200ms
- Heartbeat: < 50ms

## Testing

### Unit Tests

```csharp
[Fact]
public async Task CanLaunchApp_WithUserException_ReturnsCorrectResult()
{
    // Arrange
    var mockRepo = new Mock<IUserRepository>();
    mockRepo.Setup(x => x.GetUserAppPolicyAsync(1, 1))
        .ReturnsAsync(new UserAppPolicy { Policy = AppPolicy.Allow });
    
    var service = new AuthorizationService(mockRepo.Object);
    
    // Act
    var result = await service.CanLaunchAppAsync(1, 1);
    
    // Assert
    Assert.True(result.Allowed);
    Assert.Equal(DecisionSource.UserException, result.DecisionSource);
}
```

### Integration Tests

```csharp
[Fact]
public async Task UserRepository_CreateAndRetrieve_WorksCorrectly()
{
    // Arrange
    using var connection = CreateTestConnection();
    var repository = new UserRepository(connection);
    
    var user = new User
    {
        UserName = "testuser",
        DomainName = "TESTDOMAIN",
        UserType = UserType.Domain,
        Status = UserStatus.Active
    };
    
    // Act
    var id = await repository.CreateAsync(user);
    var retrieved = await repository.GetByIdAsync(id);
    
    // Assert
    Assert.NotNull(retrieved);
    Assert.Equal(user.UserName, retrieved.UserName);
}
```

## Monitoreo

### Métricas Clave

- Sesiones activas
- Intentos de acceso denegados
- Tiempo promedio de sesión
- Aplicaciones más usadas
- Errores de conexión a BD
- Heartbeats perdidos

### Health Checks

```csharp
public async Task<HealthStatus> CheckHealthAsync()
{
    try
    {
        using var connection = _connectionFactory.CreateConnection();
        await connection.QueryAsync("SELECT 1");
        return HealthStatus.Healthy;
    }
    catch (Exception ex)
    {
        _logger.LogError(ex, "Health check failed");
        return HealthStatus.Unhealthy;
    }
}
```
