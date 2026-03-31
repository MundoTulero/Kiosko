using System;
using Dapper;
using BeLauncher.Domain;
using Serilog;

namespace BeLauncher.Infrastructure.Repositories;

public sealed class DevicesRepository : IDevicesRepository
{
    private readonly IDbConnectionFactory _factory;

    public DevicesRepository(IDbConnectionFactory factory)
    {
        _factory = factory;
    }

    public long EnsureDeviceRegistered(string hostname, string serialNumber, string? domainName, string? osVersion, string? agentVersion, string? ipAddress, string? macAddress)
    {
        using var conn = _factory.CreateConnection();
        conn.Open();

        // Asegurar que la columna 'serial_number' existe (Migración automática)
        try {
            conn.Execute("ALTER TABLE devices ADD COLUMN IF NOT EXISTS serial_number VARCHAR(128) AFTER hostname");
            conn.Execute("ALTER TABLE devices ADD UNIQUE KEY IF NOT EXISTS uq_devices_serial (serial_number)");
        } catch { /* Ignorar si ya existe o falla el ADD IF NOT EXISTS */ }
        
        using var tx = conn.BeginTransaction();
        try
        {
            // Priorizar búsqueda por serial_number
            var existing = conn.QueryFirstOrDefault<Device>(
                "SELECT id AS Id, hostname AS Hostname, serial_number AS SerialNumber FROM devices WHERE serial_number = @serialNumber",
                new { serialNumber }, tx);

            // Si no se encuentra por serial, intentar por hostname (retrocompatibilidad)
            if (existing is null)
            {
                existing = conn.QueryFirstOrDefault<Device>(
                    "SELECT id AS Id, hostname AS Hostname, serial_number AS SerialNumber FROM devices WHERE hostname = @hostname",
                    new { hostname }, tx);
            }

            if (existing is null)
            {
                var id = conn.ExecuteScalar<long>(
                    @"INSERT INTO devices (hostname, serial_number, domain_name, ip_address, mac_address, os_version, agent_version, is_active, last_seen_at, created_at)
                      VALUES (@hostname, @serialNumber, @domainName, @ipAddress, @macAddress, @osVersion, @agentVersion, 1, NOW(), NOW());
                      SELECT LAST_INSERT_ID();",
                    new { hostname, serialNumber, domainName, ipAddress, macAddress, osVersion, agentVersion }, tx);
                
                if (id <= 0) throw new InvalidOperationException($"Insert device returned invalid ID: {id}");
                
                tx.Commit();
                Log.Information("Dispositivo registrado: {Serial} - {Hostname} (id={Id}, IP={IP})", serialNumber, hostname, id, ipAddress);
                return id;
            }
            else
            {
                if (existing.Id <= 0) throw new InvalidOperationException($"Existing device found but ID is invalid: {existing.Id}");

                conn.Execute(
                    @"UPDATE devices
                      SET hostname = @hostname,
                          serial_number = @serialNumber,
                          domain_name = COALESCE(@domainName, domain_name),
                          ip_address = @ipAddress,
                          mac_address = @macAddress,
                          os_version = COALESCE(@osVersion, os_version),
                          agent_version = COALESCE(@agentVersion, agent_version),
                          last_seen_at = NOW()
                      WHERE id = @id",
                    new { hostname, serialNumber, domainName, ipAddress, macAddress, osVersion, agentVersion, id = existing.Id }, tx);
                
                tx.Commit();
                Log.Information("Dispositivo actualizado: {Serial} - {Hostname} (id={Id}, IP={IP})", serialNumber, hostname, existing.Id, ipAddress);
                return existing.Id;
            }
        }
        catch (Exception ex)
        {
            tx.Rollback();
            Log.Error(ex, "Error registrando dispositivo {Hostname}", hostname);
            throw;
        }
    }

    public void UpdateNetworkInfo(long deviceId, string ip, string mac)
    {
        try
        {
            using var conn = _factory.CreateConnection();
            // Abrir y cerrar inmediatamente tras la ejecución
            conn.Execute(
                @"UPDATE devices 
                  SET ip_address = @ip, 
                      mac_address = @mac, 
                      last_seen_at = NOW() 
                  WHERE id = @deviceId",
                new { deviceId, ip, mac });
            
            // Log para debug
            Log.Debug("Network info actualizada para dispositivo {Id}: IP={IP}, MAC={MAC}", deviceId, ip, mac);
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error actualizando información de red para dispositivo {Id}", deviceId);
        }
    }
}

