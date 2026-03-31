using System;
using Dapper;
using BeLauncher.Domain;
using Serilog;
using System.Linq;

namespace BeLauncher.Infrastructure.Repositories;

public sealed class UsersRepository : IUsersRepository
{
    private readonly IDbConnectionFactory _factory;

    public UsersRepository(IDbConnectionFactory factory)
    {
        _factory = factory;
    }

    public User? GetByDomainAndUsername(string? domain, string username)
    {
        using var conn = _factory.CreateConnection();
        var userCol = ResolveColumn(conn, "users", new[] { "username", "user_name", "name", "login" });
        var domainCol = ResolveColumn(conn, "users", new[] { "domain_name", "domain" });

        var sql = $@"
SELECT id,
       {userCol} AS Username,
       {domainCol} AS DomainName,
       display_name AS DisplayName,
       windows_sid AS WindowsSid,
       user_type AS UserType,
       status AS Status,
       last_login_at AS LastLoginAt
FROM users
WHERE ({domainCol} <=> @domain) AND {userCol} = @username";
        return conn.QueryFirstOrDefault<User>(sql, new { domain, username });
    }

    public (string? Campaign, string? Server) GetUserCampaign(long userId)
    {
        using var conn = _factory.CreateConnection();
        // Intentamos obtener la campaña desde portal_projects (nueva lógica)
        // Si no existe, intentamos desde campaigns (lógica legacy)
        
        var sql = @"
                SELECT p.name AS Campaign, NULL AS Server
                FROM users u
                JOIN portal_projects p ON u.portal_project_id = p.id
                WHERE u.id = @userId

                UNION

                SELECT c.name AS Campaign, s.name AS Server
                FROM users u
                JOIN campaigns c ON u.campaign_id = c.id
                JOIN servers s ON c.server_id = s.id
                WHERE u.id = @userId";

        var result = conn.QueryFirstOrDefault(sql, new { userId });

        if (result is null) return (null, null);
        return (result.Campaign, result.Server);
    }

    public long EnsureUserRegistered(string? domain, string username, string sid, string userType)
    {
        using var conn = _factory.CreateConnection();
        conn.Open();

        var userCol = ResolveColumn(conn, "users", new[] { "username", "user_name", "name", "login" });
        var domainCol = ResolveColumn(conn, "users", new[] { "domain_name", "domain" });

        using var tx = conn.BeginTransaction();
        try
        {
            var selectSql = $@"
SELECT id,
       {userCol} AS Username,
       {domainCol} AS DomainName,
       windows_sid AS WindowsSid,
       user_type AS UserType
FROM users
WHERE ({domainCol} <=> @domain) AND {userCol} = @username";

            var existing = conn.QueryFirstOrDefault<User>(selectSql, new { domain, username }, tx);
            long userId;

            if (existing is null)
            {
                var insertSql = $@"
INSERT INTO users ({userCol}, {domainCol}, windows_sid, user_type, status, last_login_at)
VALUES (@username, @domain, @sid, @userType, 'ACTIVE', NOW());
SELECT LAST_INSERT_ID();";
                userId = conn.ExecuteScalar<long>(insertSql, new { username, domain, sid, userType }, tx);

                // Asignar rol 'AGENTE' por defecto (Legacy)
                conn.Execute(
                    @"INSERT INTO user_roles (user_id, role_id)
                      SELECT @userId, id FROM roles WHERE name = 'AGENTE'
                      ON DUPLICATE KEY UPDATE user_id = user_id",
                    new { userId }, tx);

                Log.Information("Usuario registrado: {Domain}\\{User} (id={Id})", domain ?? "(local)", username, userId);
            }
            else
            {
                userId = existing.Id;
                conn.Execute(
                    @"UPDATE users
                      SET windows_sid = @sid,
                          user_type   = @userType,
                          last_login_at = NOW()
                      WHERE id = @id",
                    new { sid, userType, id = userId }, tx);
                Log.Information("Usuario actualizado: {Domain}\\{User} (id={Id})", domain ?? "(local)", username, userId);
            }

            // Lógica nueva: Validar contra portal_users y actualizar campaign_id
            // Buscamos coincidencia por email (username + %) O por document_id
            var portalUserSql = @"
                SELECT project_id 
                FROM portal_users 
                WHERE email LIKE CONCAT(@username, '%') 
                   OR email LIKE CONCAT(@username, '@%')
                   OR document_id = @username
                LIMIT 1";
            
            var projectId = conn.ExecuteScalar<long?>(portalUserSql, new { username }, tx);

            if (projectId.HasValue)
            {
                // Actualizamos portal_project_id en lugar de campaign_id para evitar conflictos FK con tabla legacy campaigns
                conn.Execute("UPDATE users SET portal_project_id = @projectId WHERE id = @userId", 
                    new { projectId, userId }, tx);
                Log.Information("Usuario {User} vinculado a campaña (portal_project_id={Pid}) desde portal_users", username, projectId);
            }
            else
            {
                Log.Warning("No se encontró usuario en portal_users para {User}. No se asignó campaña.", username);
            }

            tx.Commit();
            return userId;
        }
        catch (Exception ex)
        {
            tx.Rollback();
            Log.Error(ex, "Error registrando usuario {Domain}\\{User}", domain ?? "(local)", username);
            throw;
        }
    }

    private static string ResolveColumn(System.Data.IDbConnection conn, string table, string[] candidates)
    {
        var existing = conn.Query<string>(
            @"SELECT COLUMN_NAME 
              FROM information_schema.COLUMNS 
              WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = @table",
            new { table }).ToHashSet(StringComparer.OrdinalIgnoreCase);
        foreach (var c in candidates)
        {
            if (existing.Contains(c)) return c;
        }
        throw new InvalidOperationException($"No se encontró ninguna columna válida [{string.Join(",", candidates)}] en la tabla {table}.");
    }
}

