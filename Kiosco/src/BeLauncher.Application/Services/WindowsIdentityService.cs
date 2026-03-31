using System;
using System.Security.Principal;
using BeLauncher.Domain;

namespace BeLauncher.Application.Services;

/// <summary>
/// Detecta el usuario actual de Windows: DOMAIN\username o MACHINE\username, y el SID.
/// </summary>
public sealed class WindowsIdentityService : IUserIdentityService
{
    public (string? Domain, string Username, string Sid, string Machine) GetCurrentWindowsIdentity()
    {
        var wi = WindowsIdentity.GetCurrent();
        if (wi == null)
            throw new InvalidOperationException("No se pudo obtener WindowsIdentity");

        var nt = wi.Name; // e.g. DOMAIN\username o MACHINE\username
        var sid = wi.User?.Value ?? string.Empty;
        var machine = Environment.MachineName;

        string? domain = null;
        string username = nt;
        var idx = nt.IndexOf('\\');
        if (idx > 0)
        {
            domain = nt.Substring(0, idx);
            username = nt.Substring(idx + 1);
        }
        return (domain, username, sid, machine);
    }
}

