using System;
using Dapper;
using BeLauncher.Domain;

namespace BeLauncher.Infrastructure.Repositories;

public sealed class SessionsRepository : ISessionsRepository
{
    private readonly IDbConnectionFactory _factory;
    public SessionsRepository(IDbConnectionFactory factory) => _factory = factory;

    public (long? SessionId, long? DeviceId) GetActiveSessionForUser(long userId)
    {
        using var conn = _factory.CreateConnection();
        // Buscar cualquier sesión activa (session_end IS NULL)
        // Ordenamos por ID DESC para obtener la más reciente.
        var sql = @"
SELECT id AS Id, device_id AS DeviceId
FROM sessions
WHERE user_id = @userId AND session_end IS NULL
ORDER BY id DESC
LIMIT 1";
        var row = conn.QueryFirstOrDefault<(long Id, long DeviceId)>(sql, new { userId });
        if (row == default) return (null, null);
        return (row.Id, row.DeviceId);
    }

    public (long? SessionId, long? DeviceId) GetConcurrentSession(long userId, long currentDeviceId)
    {
        using var conn = _factory.CreateConnection();
        // Obtener TODAS las sesiones activas del usuario
        // Filtramos en memoria para evitar problemas con la consulta
        var sql = @"
SELECT id AS Id, device_id AS DeviceId
FROM sessions
WHERE user_id = @userId 
  AND session_end IS NULL";
        
        var activeSessions = conn.Query<(long Id, long DeviceId)>(sql, new { userId });
        
        // Buscar alguna que NO sea el dispositivo actual
        var other = activeSessions.FirstOrDefault(s => s.DeviceId != currentDeviceId);
        
        if (other == default) return (null, null);
        return (other.Id, other.DeviceId);
    }

    public long InsertSession(Session s)
    {
        using var conn = _factory.CreateConnection();
        var sql = @"
INSERT INTO sessions (user_id, device_id, session_start, end_reason)
VALUES (@UserId, @DeviceId, @SessionStart, @EndReason);
SELECT LAST_INSERT_ID();";
        return conn.ExecuteScalar<long>(sql, new
        {
            s.UserId,
            s.DeviceId,
            s.SessionStart,
            s.EndReason
        });
    }

    public void UpdateSessionEnd(long sessionId, DateTime end, string endReason, uint durationSeconds)
    {
        try
        {
            using var conn = _factory.CreateConnection();
            conn.Open();
            // Calcular duración directamente en la BD usando TIMESTAMPDIFF
            // GREATEST(0, ...) para evitar negativos si hay desincronización de reloj
            var rows = conn.Execute(@"
UPDATE sessions
SET session_end = @end,
    duration_seconds = GREATEST(0, TIMESTAMPDIFF(SECOND, session_start, @end)),
    end_reason = @endReason
WHERE id = @id", new { id = sessionId, end, endReason });

            if (rows > 0)
                Serilog.Log.Information("Sesión {Id} finalizada correctamente. Rows={Rows}", sessionId, rows);
            else
                Serilog.Log.Warning("No se pudo finalizar la sesión {Id}. Rows=0 (¿ID incorrecto o ya finalizada?)", sessionId);
        }
        catch (Exception ex)
        {
            Serilog.Log.Error(ex, "Error al actualizar fin de sesión {Id}", sessionId);
            throw;
        }
    }

    public void InsertHeartbeat(long sessionId, DateTime beatAt)
    {
        using var conn = _factory.CreateConnection();
        conn.Execute(@"
INSERT INTO session_heartbeats (session_id, beat_at)
VALUES (@sessionId, @beatAt)", new { sessionId, beatAt });
    }

    public bool IsSessionActive(long sessionId)
    {
        using var conn = _factory.CreateConnection();
        var count = conn.ExecuteScalar<int>(@"
SELECT COUNT(1) 
FROM sessions 
WHERE id = @sessionId AND session_end IS NULL", new { sessionId });
        return count > 0;
    }

    public void CloseActiveSessionsForUserExcept(long userId, long currentDeviceId, string reason)
    {
        using var conn = _factory.CreateConnection();
        // Cierra TODAS las sesiones activas del usuario en OTROS dispositivos
        // Se usa DELETE para forzar que el cliente en el otro equipo detecte la sesión inválida y se cierre inmediatamente.
        // El trigger trg_sessions_before_delete se encarga de mover la sesión a sessions_log.
        // Si hay un error "Duplicate entry" es porque el ID ya existe en sessions_log.
        // Usamos INSERT IGNORE en el trigger o manejamos la excepción aquí, pero lo mejor es asegurar que el trigger use REPLACE o INSERT IGNORE implícitamente.
        // Dado que no podemos cambiar el trigger fácilmente desde aquí sin privilegios DDL, capturamos la excepción.
        try 
        {
            var sql = @"
DELETE FROM sessions
WHERE user_id = @userId
  AND session_end IS NULL
  AND device_id <> @currentDeviceId";
            conn.Execute(sql, new { userId, currentDeviceId });
        }
        catch (MySqlConnector.MySqlException ex) when (ex.Number == 1062) // Duplicate entry
        {
            // Si falla por duplicado en sessions_log, es porque ya se había intentado borrar o mover.
            // Podemos ignorar este error específico ya que el objetivo es que no esté en sessions.
            Serilog.Log.Warning("Duplicate entry al cerrar sesiones remotas (probablemente conflicto en sessions_log): {Message}", ex.Message);
        }
    }
}

