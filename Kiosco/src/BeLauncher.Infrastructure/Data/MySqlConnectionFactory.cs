using System;
using System.Runtime.InteropServices;
using Microsoft.Extensions.Configuration;
using MySqlConnector;
using Serilog;
using BeLauncher.Domain;

namespace BeLauncher.Infrastructure.Data;

/// <summary>
/// Crea conexiones a MariaDB/MySQL.
/// - Usa Microsoft.Extensions.Configuration para leer settings locales.
/// - En producción, las credenciales deben almacenarse en Windows Credential Manager o DPAPI.
/// - Para desarrollo, se admiten variables de entorno BeLauncher_DB_*.
/// </summary>
public sealed class MySqlConnectionFactory : IDbConnectionFactory
{
    private readonly IConfiguration _config;

    public MySqlConnectionFactory(IConfiguration config)
    {
        _config = config;
    }

    public System.Data.IDbConnection CreateConnection()
    {
        var host = _config["Database:Host"] ?? Environment.GetEnvironmentVariable("BeLauncher_DB_HOST");
        var portStr = _config["Database:Port"] ?? Environment.GetEnvironmentVariable("BeLauncher_DB_PORT");
        var db   = _config["Database:Name"] ?? Environment.GetEnvironmentVariable("BeLauncher_DB_NAME") ?? "BeLauncher_control";
        var user = _config["Database:User"] ?? Environment.GetEnvironmentVariable("BeLauncher_DB_USER");
        var pass = _config["Database:Password"] ?? Environment.GetEnvironmentVariable("BeLauncher_DB_PASSWORD");
        var sslMode = _config["Database:SslMode"] ?? "Preferred"; // None | Preferred | Required

        if (string.IsNullOrWhiteSpace(host) || string.IsNullOrWhiteSpace(user) || string.IsNullOrWhiteSpace(pass))
        {
            Log.Error("Credenciales de DB no configuradas correctamente. Revise appsettings.json o variables de entorno BeLauncher_DB_*.");
            throw new InvalidOperationException("Missing DB credentials");
        }

        uint port = 3306;
        if (!string.IsNullOrEmpty(portStr) && uint.TryParse(portStr, out var p))
        {
            port = p;
        }

        var csb = new MySqlConnectionStringBuilder
        {
            Server = host,
            Port = port,
            Database = db,
            UserID = user,
            Password = pass,
            SslMode = Enum.TryParse<MySqlSslMode>(sslMode, out var mode) ? mode : MySqlSslMode.Preferred,
            Pooling = true,
            MinimumPoolSize = 0,
            MaximumPoolSize = 50,
            ConnectionTimeout = 10,
            DefaultCommandTimeout = 30
        };

        return new MySqlConnection(csb.ConnectionString);
    }
}


