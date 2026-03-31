using System;
using BeLauncher.Domain;

namespace BeLauncher.Application.Services;

public sealed class AuditService : IAuditService
{
    private readonly IAuditRepository _repo;
    public AuditService(IAuditRepository repo) => _repo = repo;

    public void RecordAppLaunch(long? sessionId, long userId, long deviceId, long appId, bool allowed, string decisionSrc, string? message)
    {
        _repo.InsertAppLaunch(new AppLaunchAudit
        {
            SessionId = sessionId,
            UserId = userId,
            DeviceId = deviceId,
            AppId = appId,
            RequestedAt = DateTime.UtcNow,
            Allowed = allowed,
            DecisionSrc = decisionSrc,
            Message = message
        });
    }
}

