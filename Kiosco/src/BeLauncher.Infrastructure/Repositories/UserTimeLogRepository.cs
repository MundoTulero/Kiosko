using System;
using Dapper;
using BeLauncher.Domain;

namespace BeLauncher.Infrastructure.Repositories;

public sealed class UserTimeLogRepository : IUserTimeLogRepository
{
    private readonly IDbConnectionFactory _factory;

    public UserTimeLogRepository(IDbConnectionFactory factory)
    {
        _factory = factory;
    }

    public long StartLog(long userId, string statusCode, DateTime startTime)
    {
        using var conn = _factory.CreateConnection();
        var sql = @"
INSERT INTO user_time_logs (user_id, status_code, start_time)
VALUES (@userId, @statusCode, @startTime);
SELECT LAST_INSERT_ID();";
        return conn.ExecuteScalar<long>(sql, new { userId, statusCode, startTime });
    }

    public void EndLog(long logId, DateTime endTime)
    {
        try 
        {
            using var conn = _factory.CreateConnection();
            conn.Open();
            // Calculate duration in seconds
            var sql = @"
UPDATE user_time_logs
SET end_time = @endTime,
    duration_seconds = TIMESTAMPDIFF(SECOND, start_time, @endTime)
WHERE id = @logId";
            var rows = conn.Execute(sql, new { logId, endTime });
            if (rows == 0) Serilog.Log.Warning("No se actualizó user_time_log {Id}. Rows=0", logId);
        }
        catch (Exception ex)
        {
            Serilog.Log.Error(ex, "Error al finalizar log de tiempo {Id}", logId);
        }
    }
}
