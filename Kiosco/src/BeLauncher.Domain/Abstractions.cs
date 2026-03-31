using System;
using System.Collections.Generic;

namespace BeLauncher.Domain;

// Entidades de dominio (coinciden con la BBDD MariaDB)
public sealed class User
{
    public long Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public string? Hostname { get; set; }
    public string? SerialNumber { get; set; }
    public string? DomainName { get; set; }
    public string? DisplayName { get; set; }
    public string? WindowsSid { get; set; }
    public string UserType { get; set; } = "LOCAL"; // DOMAIN | LOCAL
    public string Status { get; set; } = "PENDING"; // PENDING | ACTIVE | BLOCKED
    public DateTime? LastLoginAt { get; set; }
    public long? CampaignId { get; set; }
}

public sealed class Server
{
    public long Id { get; set; }
    public string Name { get; set; } = string.Empty;
}

public sealed class Campaign
{
    public long Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public long ServerId { get; set; }
}

public sealed class UserTimeLog
{
    public long Id { get; set; }
    public long UserId { get; set; }
    public string StatusCode { get; set; } = "READY";
    public DateTime StartTime { get; set; }
    public DateTime? EndTime { get; set; }
    public uint? DurationSeconds { get; set; }
}

public sealed class Role
{
    public long Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsActive { get; set; } = true;
}

public sealed class AppEntity
{
    public long Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string ExePath { get; set; } = string.Empty;
    public string? ArgsDefault { get; set; }
    public string? WorkingDir { get; set; }
    public string? IconPath { get; set; }
    public bool IsActive { get; set; } = true;
}

public sealed class Device
{
    public long Id { get; set; }
    public string Hostname { get; set; } = string.Empty;
    public string? DomainName { get; set; }
    public string? IpAddress { get; set; }
    public string? MacAddress { get; set; }
    public string? OsVersion { get; set; }
    public string? AgentVersion { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime? LastSeenAt { get; set; }
}

public sealed class Session
{
    public long Id { get; set; }
    public long UserId { get; set; }
    public long DeviceId { get; set; }
    public DateTime SessionStart { get; set; }
    public DateTime? SessionEnd { get; set; }
    public uint? DurationSeconds { get; set; }
    public string EndReason { get; set; } = "UNKNOWN";
}

public sealed class AppLaunchAudit
{
    public long Id { get; set; }
    public long? SessionId { get; set; }
    public long UserId { get; set; }
    public long DeviceId { get; set; }
    public long AppId { get; set; }
    public DateTime RequestedAt { get; set; }
    public bool Allowed { get; set; }
    public string DecisionSrc { get; set; } = "DEFAULT_DENY";
    public string? Message { get; set; }
}

// Interfaces de servicios de aplicación
public interface IUserIdentityService
{
    (string? Domain, string Username, string Sid, string Machine) GetCurrentWindowsIdentity();
}

public interface IAuthorizationService
{
    bool IsAppAllowedForUser(long userId, long appId);
    IReadOnlyList<AppEntity> GetAllowedAppsForUser(long userId);
}

public interface ISessionService
{
    long StartSession(long userId, long deviceId);
    void Heartbeat(long sessionId, DateTime beatAt);
    void EndSession(long sessionId, string endReason);
    (long? SessionId, long? DeviceId) GetActiveSessionForUser(long userId);
    (long? SessionId, long? DeviceId) GetConcurrentSession(long userId, long currentDeviceId);
    bool IsSessionActive(long sessionId);
    void CloseActiveSessionsForUserExcept(long userId, long currentDeviceId, string reason);
}

public interface IAuditService
{
    void RecordAppLaunch(long? sessionId, long userId, long deviceId, long appId, bool allowed, string decisionSrc, string? message);
}

public interface IAppLauncherService
{
    bool TryLaunch(AppEntity app, out string? error);
}

// Repositorios (Dapper)
public interface IDbConnectionFactory
{
    System.Data.IDbConnection CreateConnection();
}

public interface IUsersRepository
{
    User? GetByDomainAndUsername(string? domain, string username);
    long EnsureUserRegistered(string? domain, string username, string sid, string userType);
    (string? Campaign, string? Server) GetUserCampaign(long userId);
}

public interface IUserTimeLogRepository
{
    long StartLog(long userId, string statusCode, DateTime startTime);
    void EndLog(long logId, DateTime endTime);
}

public interface IDevicesRepository
{
    long EnsureDeviceRegistered(string hostname, string serialNumber, string? domainName, string? osVersion, string? agentVersion, string? ipAddress, string? macAddress);
    void UpdateNetworkInfo(long deviceId, string ip, string mac);
}

public interface IAppsRepository
{
    IReadOnlyList<AppEntity> GetAppsAllowedByUser(long userId);
    bool IsAppAllowed(long userId, long appId);
}

public interface ISessionsRepository
{
    long InsertSession(Session s);
    void UpdateSessionEnd(long sessionId, DateTime end, string endReason, uint durationSeconds);
    void InsertHeartbeat(long sessionId, DateTime beatAt);
    (long? SessionId, long? DeviceId) GetActiveSessionForUser(long userId);
    (long? SessionId, long? DeviceId) GetConcurrentSession(long userId, long currentDeviceId);
    bool IsSessionActive(long sessionId);
    void CloseActiveSessionsForUserExcept(long userId, long currentDeviceId, string reason);
}

public interface IAuditRepository
{
    void InsertAppLaunch(AppLaunchAudit audit);
}

