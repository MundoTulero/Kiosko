using System;
using BeLauncher.Domain;
using Serilog;

namespace BeLauncher.Application.Services;

public sealed class SessionService : ISessionService
{
    private readonly ISessionsRepository _repo;
    public SessionService(ISessionsRepository repo) => _repo = repo;

    public long StartSession(long userId, long deviceId)
    {
        var id = _repo.InsertSession(new Session
        {
            UserId = userId,
            DeviceId = deviceId,
            SessionStart = DateTime.UtcNow,
            EndReason = "UNKNOWN"
        });
        Log.Information("Sesión iniciada: user={UserId}, device={DeviceId}, sessionId={SessionId}", userId, deviceId, id);
        return id;
    }

    public void Heartbeat(long sessionId, DateTime beatAt)
    {
        _repo.InsertHeartbeat(sessionId, beatAt);
    }

    public void EndSession(long sessionId, string endReason)
    {
        var end = DateTime.UtcNow;
        // Para duración, se requiere leer session_start; aquí simplificamos a 0 y recomendamos cálculo en BLL o trigger/job.
        _repo.UpdateSessionEnd(sessionId, end, endReason, 0);
        Log.Information("Sesión cerrada: sessionId={SessionId}, reason={Reason}", sessionId, endReason);
    }

    public (long? SessionId, long? DeviceId) GetActiveSessionForUser(long userId)
    {
        return _repo.GetActiveSessionForUser(userId);
    }

    public (long? SessionId, long? DeviceId) GetConcurrentSession(long userId, long currentDeviceId)
    {
        return _repo.GetConcurrentSession(userId, currentDeviceId);
    }

    public bool IsSessionActive(long sessionId)
    {
        return _repo.IsSessionActive(sessionId);
    }

    public void CloseActiveSessionsForUserExcept(long userId, long currentDeviceId, string reason)
    {
        _repo.CloseActiveSessionsForUserExcept(userId, currentDeviceId, reason);
        Log.Information("Se cerraron sesiones concurrentes para user={UserId}, excepto device={DeviceId}", userId, currentDeviceId);
    }
}

