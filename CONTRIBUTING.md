# Guía de Contribución

Gracias por tu interés en contribuir a BeLauncher Agent. Esta guía te ayudará a empezar.

## Código de Conducta

- Sé respetuoso y profesional
- Acepta críticas constructivas
- Enfócate en lo mejor para el proyecto
- Muestra empatía hacia otros colaboradores

## Cómo Contribuir

### Reportar Bugs

Antes de crear un issue:
1. Verifica que el bug no haya sido reportado
2. Asegúrate de usar la última versión
3. Recopila información del sistema

Incluye en tu reporte:
- Descripción clara del problema
- Pasos para reproducir
- Comportamiento esperado vs actual
- Versión de Windows y .NET
- Logs relevantes (sin datos sensibles)
- Screenshots si aplica

### Sugerir Mejoras

Para nuevas funcionalidades:
1. Describe el caso de uso
2. Explica por qué sería útil
3. Proporciona ejemplos de uso
4. Considera alternativas

### Pull Requests

1. **Fork y Clone**
   ```bash
   git clone https://github.com/tu-usuario/Kiosko.git
   cd Kiosko
   ```

2. **Crear Rama**
   ```bash
   git checkout -b feature/mi-funcionalidad
   # o
   git checkout -b fix/mi-correccion
   ```

3. **Desarrollar**
   - Sigue las convenciones de código
   - Agrega tests si es posible
   - Actualiza documentación
   - Mantén commits atómicos y descriptivos

4. **Commit**
   ```bash
   git commit -m "feat: agrega funcionalidad X"
   git commit -m "fix: corrige problema Y"
   git commit -m "docs: actualiza README"
   ```

5. **Push y PR**
   ```bash
   git push origin feature/mi-funcionalidad
   ```
   Luego crea el Pull Request en GitHub

## Estándares de Código

### C# / .NET

- Usa C# 12 y .NET 8
- Sigue las convenciones de Microsoft
- Usa `nullable` reference types
- Prefiere `async/await` para operaciones I/O
- Usa `using` statements para IDisposable

### Nomenclatura

```csharp
// Clases: PascalCase
public class UserService { }

// Interfaces: I + PascalCase
public interface IUserRepository { }

// Métodos: PascalCase
public async Task<User> GetUserAsync(int id) { }

// Propiedades: PascalCase
public string UserName { get; set; }

// Campos privados: _camelCase
private readonly ILogger _logger;

// Parámetros y variables: camelCase
public void ProcessUser(string userName) 
{
    var userId = GetUserId(userName);
}

// Constantes: PascalCase
public const int MaxRetries = 3;
```

### Estructura de Archivos

- Un archivo por clase/interfaz
- Nombre de archivo = nombre de clase
- Organizar por feature/capa

### Comentarios

```csharp
// Usa XML comments para APIs públicas
/// <summary>
/// Obtiene un usuario por su ID
/// </summary>
/// <param name="id">ID del usuario</param>
/// <returns>Usuario encontrado o null</returns>
public async Task<User?> GetUserAsync(int id)
{
    // Comentarios inline solo cuando sea necesario
    // para explicar lógica compleja
}
```

### Manejo de Errores

```csharp
// Usa excepciones específicas
throw new ArgumentNullException(nameof(userName));
throw new InvalidOperationException("Usuario no encontrado");

// Loguea errores apropiadamente
try 
{
    await ProcessAsync();
}
catch (Exception ex)
{
    _logger.LogError(ex, "Error procesando usuario {UserId}", userId);
    throw;
}
```

## Arquitectura

### Capas

Respeta la separación de capas:

```
Domain → No depende de nadie
Application → Depende de Domain
Infrastructure → Depende de Domain
UI → Depende de Application, Domain, Infrastructure
```

### Inyección de Dependencias

```csharp
// Registra servicios en Program.cs o Startup
services.AddScoped<IUserRepository, UserRepository>();
services.AddScoped<IUserService, UserService>();

// Usa constructor injection
public class UserService : IUserService
{
    private readonly IUserRepository _repository;
    private readonly ILogger<UserService> _logger;
    
    public UserService(
        IUserRepository repository,
        ILogger<UserService> logger)
    {
        _repository = repository;
        _logger = logger;
    }
}
```

### Async/Await

```csharp
// Métodos async terminan en Async
public async Task<User> GetUserAsync(int id)
{
    return await _repository.GetByIdAsync(id);
}

// Usa ConfigureAwait(false) en bibliotecas
var user = await _repository
    .GetByIdAsync(id)
    .ConfigureAwait(false);
```

## Base de Datos

### Migraciones

- Crea scripts SQL en `scripts/db/`
- Usa nombres descriptivos con fecha
- Incluye rollback cuando sea posible
- Documenta cambios en el script

```sql
-- update_add_user_status_20260331.sql
-- Agrega columna status a tabla users

ALTER TABLE users 
ADD COLUMN status ENUM('ACTIVE','INACTIVE','BLOCKED') 
NOT NULL DEFAULT 'ACTIVE';

-- Rollback:
-- ALTER TABLE users DROP COLUMN status;
```

### Queries con Dapper

```csharp
// Usa parámetros para prevenir SQL injection
var user = await connection.QueryFirstOrDefaultAsync<User>(
    "SELECT * FROM users WHERE id = @Id",
    new { Id = userId });

// Usa transacciones cuando sea necesario
using var transaction = connection.BeginTransaction();
try
{
    await InsertUserAsync(user, transaction);
    await InsertRolesAsync(userId, roles, transaction);
    transaction.Commit();
}
catch
{
    transaction.Rollback();
    throw;
}
```

## Testing

### Unit Tests

```csharp
[Fact]
public async Task GetUserAsync_WithValidId_ReturnsUser()
{
    // Arrange
    var userId = 1;
    var expected = new User { Id = userId, UserName = "test" };
    _mockRepository
        .Setup(x => x.GetByIdAsync(userId))
        .ReturnsAsync(expected);
    
    // Act
    var result = await _service.GetUserAsync(userId);
    
    // Assert
    Assert.NotNull(result);
    Assert.Equal(expected.UserName, result.UserName);
}
```

## Documentación

- Actualiza README.md con cambios significativos
- Documenta nuevas configuraciones
- Agrega ejemplos de uso
- Actualiza diagramas si cambia arquitectura

## Proceso de Revisión

Los PRs serán revisados considerando:
- Funcionalidad correcta
- Calidad del código
- Tests adecuados
- Documentación actualizada
- Sin regresiones
- Rendimiento aceptable
- Seguridad

## Preguntas

Si tienes dudas:
1. Revisa la documentación existente
2. Busca en issues cerrados
3. Crea un issue con tu pregunta
4. Contacta a los mantenedores

## Licencia

Al contribuir, aceptas que tus contribuciones se licencien bajo la misma licencia del proyecto.
