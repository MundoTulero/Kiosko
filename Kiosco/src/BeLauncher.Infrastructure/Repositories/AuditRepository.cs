using System;
using Dapper;
using BeLauncher.Domain;

namespace BeLauncher.Infrastructure.Repositories;

public sealed class AuditRepository : IAuditRepository
{
    private readonly IDbConnectionFactory _factory;
    public AuditRepository(IDbConnectionFactory factory) => _factory = factory;

    public void InsertAppLaunch(AppLaunchAudit audit)
    {
        using var conn = _factory.CreateConnection();
        conn.Execute(@"
INSERT INTO app_launch_audit (session_id, user_id, device_id, app_id, requested_at, allowed, decision_src, message)
VALUES (@SessionId, @UserId, @DeviceId, @AppId, @RequestedAt, @Allowed, @DecisionSrc, @Message)", new
        {
            audit.SessionId,
            audit.UserId,
            audit.DeviceId,
            audit.AppId,
            audit.RequestedAt,
            audit.Allowed,
            audit.DecisionSrc,
            audit.Message
        });
    }
}

