using System;
using System.Windows;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Serilog;
using BeLauncher.Domain;
using BeLauncher.Application.Services;
using BeLauncher.Infrastructure.Data;
using BeLauncher.Infrastructure.Repositories;
using MessageBox = System.Windows.MessageBox;

namespace BeLauncher.UI;

public partial class App : System.Windows.Application
{
    private IHost? _host;

    protected override void OnStartup(StartupEventArgs e)
    {
        // Global exception handling
        AppDomain.CurrentDomain.UnhandledException += (s, args) =>
        {
            var ex = (Exception)args.ExceptionObject;
            Log.Fatal(ex, "Unhandled Exception in AppDomain");
            MessageBox.Show($"Error crítico: {ex.Message}\nVer log para detalles.", "BeLauncher Agent Error", MessageBoxButton.OK, MessageBoxImage.Error);
        };

        DispatcherUnhandledException += (s, args) =>
        {
            Log.Fatal(args.Exception, "Unhandled Exception in Dispatcher");
            MessageBox.Show($"Error UI: {args.Exception.Message}\nVer log para detalles.", "BeLauncher Agent Error", MessageBoxButton.OK, MessageBoxImage.Error);
            args.Handled = true; 
        };

        base.OnStartup(e);

        // Configurar logger con ruta absoluta en ProgramData o carpeta local de usuario
        // para evitar problemas de permisos en Program Files.
        string logPath = System.IO.Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData), 
            "BeLauncherAgent", 
            "logs", 
            "BeLauncher-agent.log");

        Log.Logger = new LoggerConfiguration()
            .MinimumLevel.Information()
            .WriteTo.File(logPath, rollingInterval: RollingInterval.Day, shared: true, flushToDiskInterval: TimeSpan.FromSeconds(1))
            .CreateLogger();
            
        Log.Information("BeLauncher Agent iniciando... Log path: {LogPath}", logPath);

        try 
        {
            _host = Host.CreateDefaultBuilder()
            .ConfigureAppConfiguration(cfg =>
            {
                cfg.AddJsonFile("appsettings.json", optional: true, reloadOnChange: true);
            })
            .ConfigureServices(services =>
            {
                services.AddSingleton<IDbConnectionFactory, MySqlConnectionFactory>();
                // DbSeeder eliminado por solicitud: los roles se gestionan directo en BD
                services.AddSingleton<IUsersRepository, UsersRepository>();
                services.AddSingleton<IDevicesRepository, DevicesRepository>();
                services.AddSingleton<IAppsRepository, AppsRepository>();
                services.AddSingleton<ISessionsRepository, SessionsRepository>();
                services.AddSingleton<IAuditRepository, AuditRepository>();
                services.AddSingleton<IUserTimeLogRepository, UserTimeLogRepository>();

                services.AddSingleton<IUserIdentityService, WindowsIdentityService>();
                services.AddSingleton<IAuthorizationService, AuthorizationService>();
                services.AddSingleton<ISessionService, SessionService>();
                services.AddSingleton<IAuditService, AuditService>();
                services.AddSingleton<IAppLauncherService, AppLauncherService>();

                services.AddSingleton<MainWindow>();
            })
            .Build();

            _host.Start();

            var cfg = _host.Services.GetRequiredService<IConfiguration>();
            var dbHost = cfg["Database:Host"];
            var dbUser = cfg["Database:User"];
            var dbPass = cfg["Database:Password"];
            if (string.IsNullOrWhiteSpace(dbHost) || string.IsNullOrWhiteSpace(dbUser) || string.IsNullOrWhiteSpace(dbPass))
            {
                var dlg = new DbConfigDialog();
                dlg.Owner = null;
                dlg.ShowDialog();
                if (!dlg.Saved)
                {
                    MessageBox.Show("No se configuró la conexión a la base de datos.", "BeLauncher Agent", MessageBoxButton.OK, MessageBoxImage.Warning);
                    Shutdown();
                    return;
                }
            }
            
            // Ejecutar migraciones críticas de esquema (para solucionar problemas de ENUM truncado)
            try
            {
                var factory = _host.Services.GetRequiredService<IDbConnectionFactory>();
                using var conn = factory.CreateConnection();
                conn.Open();
                
                // Migración sessions.end_reason
                try 
                {
                    // Intentamos cambiar la columna de ENUM a VARCHAR(64) para soportar más estados
                    // Usamos Dapper.Execute
                    Dapper.SqlMapper.Execute(conn, "ALTER TABLE sessions MODIFY COLUMN end_reason VARCHAR(64) NOT NULL DEFAULT 'UNKNOWN'");
                    Log.Information("Migración: sessions.end_reason actualizada a VARCHAR(64).");
                } 
                catch (Exception ex) 
                {
                     Log.Warning(ex, "Migración sessions.end_reason: Posiblemente ya aplicada o error menor.");
                }

                // Migración user_time_logs.status_code
                try 
                {
                    Dapper.SqlMapper.Execute(conn, "ALTER TABLE user_time_logs MODIFY COLUMN status_code VARCHAR(64) NOT NULL DEFAULT 'READY'");
                    Log.Information("Migración: user_time_logs.status_code actualizada a VARCHAR(64).");
                } 
                catch (Exception ex) 
                {
                     Log.Warning(ex, "Migración user_time_logs.status_code: Posiblemente ya aplicada o error menor.");
                }

                // Migración sessions_log: eliminar PRIMARY KEY en 'id' para permitir múltiples registros del mismo session_id
                try
                {
                    // 1. Verificar si existe la PK
                    var pkExists = Dapper.SqlMapper.ExecuteScalar<int>(conn, 
                        "SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'sessions_log' AND CONSTRAINT_TYPE = 'PRIMARY KEY'");
                    
                    if (pkExists > 0)
                    {
                        // 2. Eliminar la PK existente
                        Dapper.SqlMapper.Execute(conn, "ALTER TABLE sessions_log DROP PRIMARY KEY");
                        Log.Information("Migración: sessions_log PRIMARY KEY eliminada para permitir duplicados.");
                        
                        // 3. Agregar una nueva columna ID autoincremental propia para logs
                        Dapper.SqlMapper.Execute(conn, "ALTER TABLE sessions_log ADD COLUMN log_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY FIRST");
                        Log.Information("Migración: sessions_log log_id agregado.");
                    }
                }
                catch (Exception ex)
                {
                    Log.Warning(ex, "Migración sessions_log (PK): Posiblemente ya aplicada o error menor.");
                }
            }
            catch (Exception ex)
            {
                Log.Error(ex, "Error ejecutando migraciones de esquema al inicio.");
            }

            var main = _host.Services.GetRequiredService<MainWindow>();
            main.Show();
        }
        catch (Exception ex)
        {
            Log.Fatal(ex, "Failed to start application");
            MessageBox.Show($"Error fatal al iniciar: {ex.Message}", "BeLauncher Agent", MessageBoxButton.OK, MessageBoxImage.Error);
            Shutdown();
        }
    }

    protected override void OnExit(ExitEventArgs e)
    {
        _host?.Dispose();
        Log.CloseAndFlush();
        base.OnExit(e);
    }
}

