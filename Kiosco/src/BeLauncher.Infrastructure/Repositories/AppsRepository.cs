using System.Collections.Generic;
using Dapper;
using BeLauncher.Domain;

namespace BeLauncher.Infrastructure.Repositories;

public sealed class AppsRepository : IAppsRepository
{
    private readonly IDbConnectionFactory _factory;
    public AppsRepository(IDbConnectionFactory factory) => _factory = factory;

    public IReadOnlyList<AppEntity> GetAppsAllowedByUser(long userId)
    {
        using var conn = _factory.CreateConnection();
        var sql = @"
SELECT a.id, a.name AS Name, a.exe_path AS ExePath, a.args_default AS ArgsDefault,
       a.working_dir AS WorkingDir, a.icon_path AS IconPath, a.is_active AS IsActive
FROM apps a
WHERE a.is_active = 1
  AND (
        -- Lógica Nueva: Apps por Campaña (Project) desde portal_users -> users.portal_project_id
                EXISTS (
                    SELECT 1 
                    FROM users u
                    JOIN portal_app_projects pap ON u.portal_project_id = pap.project_id
                    WHERE u.id = @userId AND pap.app_id = a.id
                )
        OR
        -- Lógica Legacy: User Apps directas
        EXISTS (SELECT 1 FROM user_apps ua WHERE ua.user_id = @userId AND ua.app_id = a.id AND ua.policy = 'ALLOW')
     OR (
        -- Lógica Legacy: Roles
        EXISTS (
            SELECT 1
            FROM user_roles ur
            JOIN role_apps ra ON ra.role_id = ur.role_id
            WHERE ur.user_id = @userId AND ra.app_id = a.id AND ra.can_launch = 1
        )
        AND NOT EXISTS (SELECT 1 FROM user_apps ua2 WHERE ua2.user_id = @userId AND ua2.app_id = a.id AND ua2.policy = 'DENY')
     )
  )";
        return conn.Query<AppEntity>(sql, new { userId }).AsList();
    }

    public bool IsAppAllowed(long userId, long appId)
    {
        using var conn = _factory.CreateConnection();
        var sql = @"
SELECT
    CASE
        -- Nueva lógica: Campaña
        WHEN EXISTS (
            SELECT 1 
            FROM users u
            JOIN portal_app_projects pap ON u.campaign_id = pap.project_id
            WHERE u.id = @userId AND pap.app_id = @appId
        ) THEN 1
        -- Lógica Legacy
        WHEN EXISTS (SELECT 1 FROM user_apps ua WHERE ua.user_id = @userId AND ua.app_id = @appId AND ua.policy = 'DENY') THEN 0
        WHEN EXISTS (SELECT 1 FROM user_apps ua WHERE ua.user_id = @userId AND ua.app_id = @appId AND ua.policy = 'ALLOW') THEN 1
        WHEN EXISTS (
            SELECT 1
            FROM user_roles ur
            JOIN role_apps ra ON ra.role_id = ur.role_id
            WHERE ur.user_id = @userId AND ra.app_id = @appId AND ra.can_launch = 1
        ) THEN 1
        ELSE 0
    END AS allowed;";
        return conn.ExecuteScalar<int>(sql, new { userId, appId }) == 1;
    }
}

