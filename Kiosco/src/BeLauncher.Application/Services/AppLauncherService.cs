using System.Diagnostics;
using BeLauncher.Domain;

namespace BeLauncher.Application.Services;

/// <summary>
/// Lanza procesos con configuración controlada.
/// </summary>
public sealed class AppLauncherService : IAppLauncherService
{
    public bool TryLaunch(AppEntity app, out string? error)
    {
        try
        {
            var psi = new ProcessStartInfo
            {
                FileName = app.ExePath,
                Arguments = string.IsNullOrWhiteSpace(app.ArgsDefault) ? "" : app.ArgsDefault,
                WorkingDirectory = string.IsNullOrWhiteSpace(app.WorkingDir) ? System.IO.Path.GetDirectoryName(app.ExePath) : app.WorkingDir,
                UseShellExecute = true,
                CreateNoWindow = false
            };
            Process.Start(psi);
            error = null;
            return true;
        }
        catch (System.Exception ex)
        {
            error = ex.Message;
            return false;
        }
    }
}

