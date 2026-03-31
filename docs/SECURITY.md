# Política de Seguridad

## Versiones Soportadas

| Versión | Soportada          |
| ------- | ------------------ |
| 1.0.6   | :white_check_mark: |
| < 1.0   | :x:                |

## Reportar una Vulnerabilidad

Si descubres una vulnerabilidad de seguridad en BeLauncher Agent, por favor repórtala de manera responsable:

1. **NO** crear un issue público
2. Enviar un email a: [tu-email-de-seguridad@ejemplo.com]
3. Incluir:
   - Descripción detallada de la vulnerabilidad
   - Pasos para reproducir
   - Impacto potencial
   - Versión afectada
   - Sugerencias de mitigación (si las tienes)

Responderemos dentro de 48 horas y trabajaremos contigo para resolver el problema.

## Mejores Prácticas de Seguridad

### Configuración de Base de Datos

1. **Usar Usuario Dedicado**
   ```sql
   CREATE USER 'belauncher'@'localhost' IDENTIFIED BY 'password_fuerte';
   GRANT SELECT, INSERT, UPDATE ON BeLauncher_control.* TO 'belauncher'@'localhost';
   ```

2. **Conexiones Cifradas**
   ```json
   {
     "Database": {
       "SslMode": "Required",
       "SslCert": "path/to/client-cert.pem",
       "SslKey": "path/to/client-key.pem",
       "SslCa": "path/to/ca-cert.pem"
     }
   }
   ```

3. **Credenciales Seguras**
   - Usar Windows Credential Manager
   - O cifrar con DPAPI
   - Nunca hardcodear contraseñas

### Protección de Credenciales

#### Opción 1: Windows Credential Manager

```csharp
// Guardar credencial
var credential = new Credential
{
    Target = "BeLauncher_DB",
    Username = "belauncher",
    Password = "password_seguro",
    Type = CredentialType.Generic,
    PersistanceType = PersistanceType.LocalComputer
};
credential.Save();

// Leer credencial
var cred = new Credential { Target = "BeLauncher_DB" };
cred.Load();
var password = cred.Password;
```

#### Opción 2: DPAPI

```csharp
// Cifrar
byte[] entropy = new byte[20];
using (var rng = new RNGCryptoServiceProvider())
{
    rng.GetBytes(entropy);
}

byte[] encrypted = ProtectedData.Protect(
    Encoding.UTF8.GetBytes(password),
    entropy,
    DataProtectionScope.LocalMachine);

// Descifrar
byte[] decrypted = ProtectedData.Unprotect(
    encrypted,
    entropy,
    DataProtectionScope.LocalMachine);
string password = Encoding.UTF8.GetString(decrypted);
```

### Restricciones de Kiosco

#### Nivel 1: Aplicación (Actual)

- Ventana full-screen y top-most
- Hook de teclado para bloquear combinaciones
- Requiere PIN de administrador para salir

**Limitaciones**:
- Usuarios técnicos pueden evadir
- No protege contra Task Manager
- No bloquea acceso físico al hardware

#### Nivel 2: Políticas de Grupo (Recomendado)

```powershell
# Deshabilitar Task Manager
Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Policies\System" `
  -Name "DisableTaskMgr" -Value 1

# Deshabilitar cambio de usuario
Set-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System" `
  -Name "HideFastUserSwitching" -Value 1

# Ocultar unidades
Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" `
  -Name "NoDrives" -Value 67108863
```

#### Nivel 3: Windows Assigned Access (Máxima Seguridad)

Para Windows 10/11 Pro/Enterprise:

```powershell
# Configurar kiosk mode
$config = @"
<?xml version="1.0" encoding="utf-8" ?>
<AssignedAccessConfiguration xmlns="http://schemas.microsoft.com/AssignedAccess/2017/config">
  <Profiles>
    <Profile Id="{GUID}">
      <AllAppsList>
        <AllowedApps>
          <App AppUserModelId="BeLauncher.UI_8wekyb3d8bbwe!App"/>
        </AllowedApps>
      </AllAppsList>
      <StartLayout>
        <![CDATA[<LayoutModificationTemplate>...</LayoutModificationTemplate>]]>
      </StartLayout>
      <Taskbar ShowTaskbar="false"/>
    </Profile>
  </Profiles>
  <Configs>
    <Config>
      <Account>kiosk-user</Account>
      <DefaultProfile Id="{GUID}"/>
    </Config>
  </Configs>
</AssignedAccessConfiguration>
"@

Set-AssignedAccess -Configuration $config
```

### Auditoría y Monitoreo

1. **Revisar Logs Regularmente**
   ```sql
   -- Intentos de acceso denegados
   SELECT * FROM app_launch_audit 
   WHERE allowed = 0 
     AND requested_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
   ORDER BY requested_at DESC;
   ```

2. **Alertas de Seguridad**
   ```sql
   -- Usuarios con muchos intentos denegados
   SELECT 
     u.username,
     COUNT(*) as denied_count
   FROM app_launch_audit ala
   JOIN users u ON u.id = ala.user_id
   WHERE ala.allowed = 0
     AND ala.requested_at >= DATE_SUB(NOW(), INTERVAL 1 HOUR)
   GROUP BY u.id
   HAVING denied_count > 10;
   ```

3. **Monitoreo de Sesiones Anómalas**
   ```sql
   -- Sesiones muy largas (posible olvido de cierre)
   SELECT 
     s.id,
     u.username,
     d.hostname,
     s.session_start,
     TIMESTAMPDIFF(HOUR, s.session_start, NOW()) as hours_active
   FROM sessions s
   JOIN users u ON u.id = s.user_id
   JOIN devices d ON d.id = s.device_id
   WHERE s.session_end IS NULL
     AND TIMESTAMPDIFF(HOUR, s.session_start, NOW()) > 12;
   ```

### Hardening del Sistema

#### Firewall

```powershell
# Permitir solo conexión a base de datos
New-NetFirewallRule -DisplayName "BeLauncher - MariaDB" `
  -Direction Outbound `
  -RemoteAddress 10.0.99.5 `
  -RemotePort 3307 `
  -Protocol TCP `
  -Action Allow

# Permitir servidor de monitoreo
New-NetFirewallRule -DisplayName "BeLauncher - Monitoring" `
  -Direction Outbound `
  -RemoteAddress 10.0.99.5 `
  -RemotePort 4001 `
  -Protocol TCP `
  -Action Allow

# Bloquear todo lo demás para la aplicación
New-NetFirewallRule -DisplayName "BeLauncher - Block Other" `
  -Direction Outbound `
  -Program "C:\Program Files\BeLauncherAgent\BeLauncher.UI.exe" `
  -Action Block
```

#### AppLocker

```powershell
# Permitir solo aplicaciones autorizadas
$rules = @"
<AppLockerPolicy Version="1">
  <RuleCollection Type="Exe" EnforcementMode="Enabled">
    <FilePathRule Id="..." Name="BeLauncher" 
      Description="Allow BeLauncher" 
      UserOrGroupSid="S-1-1-0" 
      Action="Allow">
      <Conditions>
        <FilePathCondition Path="C:\Program Files\BeLauncherAgent\*"/>
      </Conditions>
    </FilePathRule>
  </RuleCollection>
</AppLockerPolicy>
"@

Set-AppLockerPolicy -XmlPolicy $rules
```

### Actualizaciones

1. **Mantener Sistema Actualizado**
   - Windows Updates automáticos
   - .NET Runtime actualizado
   - MariaDB con últimos parches

2. **Actualizar BeLauncher**
   - Suscribirse a releases en GitHub
   - Probar en entorno de prueba primero
   - Hacer backup antes de actualizar

3. **Revisar Dependencias**
   ```powershell
   # Verificar paquetes NuGet desactualizados
   dotnet list package --outdated
   ```

### Backup y Recuperación

1. **Backup Regular de Base de Datos**
   ```bash
   # Diario
   mysqldump -u root -p BeLauncher_control | gzip > backup_$(date +%Y%m%d).sql.gz
   
   # Copiar a ubicación segura
   scp backup_*.sql.gz backup-server:/backups/belauncher/
   ```

2. **Backup de Configuración**
   ```powershell
   # Backup de appsettings.json
   Copy-Item "C:\Program Files\BeLauncherAgent\appsettings.json" `
     -Destination "\\backup-server\configs\belauncher_$(Get-Date -Format 'yyyyMMdd').json"
   ```

3. **Plan de Recuperación**
   - Documentar procedimiento de restore
   - Probar recuperación regularmente
   - Mantener instalador offline disponible

### Segregación de Red

Para máxima seguridad:

```
┌─────────────────┐
│  Kiosk Clients  │
│   (VLAN 100)    │
└────────┬────────┘
         │
    ┌────▼────┐
    │ Firewall│
    └────┬────┘
         │ Allow: 3307/tcp, 4001/tcp
         │ Deny: All other
         │
┌────────▼────────┐
│  DB + Monitor   │
│   (VLAN 200)    │
└─────────────────┘
```

### Logging Seguro

1. **No Loguear Datos Sensibles**
   ```csharp
   // MAL
   _logger.LogInformation("User {User} logged in with password {Password}", 
     user, password);
   
   // BIEN
   _logger.LogInformation("User {User} logged in successfully", user);
   ```

2. **Proteger Archivos de Log**
   ```powershell
   # Solo administradores pueden leer logs
   $acl = Get-Acl "C:\Program Files\BeLauncherAgent\logs"
   $acl.SetAccessRuleProtection($true, $false)
   $rule = New-Object System.Security.AccessControl.FileSystemAccessRule(
     "Administrators", "FullControl", "Allow")
   $acl.AddAccessRule($rule)
   Set-Acl "C:\Program Files\BeLauncherAgent\logs" $acl
   ```

3. **Rotación de Logs**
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

### Validación de Entrada

```csharp
// Validar rutas de aplicaciones
public bool IsValidAppPath(string path)
{
    // Solo permitir rutas en Program Files
    var allowedPaths = new[]
    {
        Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),
        Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86)
    };
    
    var fullPath = Path.GetFullPath(path);
    return allowedPaths.Any(allowed => 
        fullPath.StartsWith(allowed, StringComparison.OrdinalIgnoreCase));
}

// Sanitizar argumentos
public string SanitizeArguments(string args)
{
    // Remover caracteres peligrosos
    var dangerous = new[] { "|", "&", ";", ">", "<", "`", "$", "(", ")" };
    foreach (var c in dangerous)
    {
        args = args.Replace(c, "");
    }
    return args;
}
```

### SQL Injection Prevention

```csharp
// SIEMPRE usar parámetros
// MAL
var sql = $"SELECT * FROM users WHERE username = '{username}'";

// BIEN
var sql = "SELECT * FROM users WHERE username = @Username";
var user = await connection.QueryFirstOrDefaultAsync<User>(
    sql, 
    new { Username = username });
```

## Checklist de Seguridad

### Instalación
- [ ] Usuario de BD con permisos mínimos
- [ ] Conexión SSL a base de datos
- [ ] Credenciales en Credential Manager o cifradas
- [ ] Firewall configurado
- [ ] Logs protegidos

### Configuración
- [ ] PIN de administrador fuerte
- [ ] Restricciones de teclado habilitadas
- [ ] Aplicaciones permitidas revisadas
- [ ] Usuarios en estado PENDING por defecto
- [ ] Auditoría habilitada

### Operación
- [ ] Revisar logs diariamente
- [ ] Monitorear intentos denegados
- [ ] Backup automático configurado
- [ ] Actualizaciones programadas
- [ ] Plan de respuesta a incidentes

### Avanzado
- [ ] GPO configuradas
- [ ] AppLocker habilitado
- [ ] Windows Assigned Access (si aplica)
- [ ] Segregación de red
- [ ] SIEM integrado

## Contacto

Para reportar vulnerabilidades o consultas de seguridad:
- Email: [seguridad@ejemplo.com]
- PGP Key: [fingerprint]

## Referencias

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [CIS Windows Benchmarks](https://www.cisecurity.org/benchmark/microsoft_windows_desktop)
- [Microsoft Security Baselines](https://docs.microsoft.com/en-us/windows/security/threat-protection/windows-security-baselines)
