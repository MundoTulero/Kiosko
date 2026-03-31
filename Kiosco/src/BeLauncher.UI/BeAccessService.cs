using System;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using System.Windows.Threading;
using Serilog;

namespace BeLauncher.UI;

public enum BeAccessState
{
    NotRunning,
    Login,
    Ready
}

public class BeAccessService : IDisposable
{
    private readonly DispatcherTimer _timer;
    private BeAccessState _currentState = BeAccessState.NotRunning;
    private int _notRunningCounter = 0;
    
    // Evento para notificar cambios de estado
    public event Action<BeAccessState>? OnStateChanged;

    public BeAccessState CurrentState => _currentState;

    public BeAccessService()
    {
        _timer = new DispatcherTimer
        {
            Interval = TimeSpan.FromSeconds(2) // Verificar cada 2 segundos
        };
        _timer.Tick += Timer_Tick;
    }

    public void StartMonitoring()
    {
        _timer.Start();
        CheckStatus(); // Chequeo inicial inmediato
    }

    public void StopMonitoring()
    {
        _timer.Stop();
    }

    public void LaunchBeAccess()
    {
        try
        {
            // Estrategia de lanzamiento:
            // 1. Buscar en Escritorio del usuario actual (BeAccess.appref-ms o Be Access.appref-ms)
            // 2. Buscar en C:\Be Access\Be Access.appref-ms (Ruta fija conocida)
            
            string desktopPath = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
            string[] candidates = new[]
            {
                Path.Combine(desktopPath, "BeAccess.appref-ms"),
                Path.Combine(desktopPath, "Be Access.appref-ms"),
                Path.Combine(desktopPath, "Beacces.appref-ms"), // Posible nombre alternativo
                @"C:\Be Access\Be Access.appref-ms"
            };

            string? targetPath = candidates.FirstOrDefault(File.Exists);

            if (targetPath != null)
            {
                Log.Information("Iniciando Be Access desde: {Path}", targetPath);
                Process.Start(new ProcessStartInfo(targetPath) { UseShellExecute = true });
            }
            else
            {
                Log.Error("No se encontró el acceso directo de Be Access en el escritorio ni en la ruta predeterminada.");
            }
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error al intentar iniciar Be Access");
        }
    }

    private void Timer_Tick(object? sender, EventArgs e)
    {
        CheckStatus();
    }

    private void CheckStatus()
    {
        var newState = GetCurrentStatus();

        if (newState != _currentState)
        {
            Log.Information("Be Access Estado cambiado: {Old} -> {New}", _currentState, newState);
            _currentState = newState;
            OnStateChanged?.Invoke(_currentState);
            
            // Reiniciar contador si cambiamos de estado
            _notRunningCounter = 0;
        }
        
        // Lógica de auto-relanzamiento si se cerró accidentalmente
        if (newState == BeAccessState.NotRunning)
        {
            _notRunningCounter++;
            // Si lleva 3 chequeos (6 segundos) sin correr, intentamos relanzar UNA vez
            // Evitamos bucle infinito si la app falla al abrir
            if (_notRunningCounter == 3) 
            {
                Log.Warning("Be Access detectado como cerrado por más de 6 segundos. Intentando auto-recuperación...");
                LaunchBeAccess();
            }
        }
        else
        {
            _notRunningCounter = 0;
        }
    }

    private BeAccessState GetCurrentStatus()
    {
        try
        {
            // Buscamos procesos que contengan "Access" en el nombre (Access.exe es el nombre real del binario ClickOnce)
            // Filtramos aquellos que tengan ventana visible para evitar procesos fantasmas o background
            var processes = Process.GetProcesses()
                .Where(p => p.ProcessName.Contains("Access", StringComparison.OrdinalIgnoreCase) && 
                            p.MainWindowHandle != IntPtr.Zero)
                .ToList();

            foreach (var p in processes)
            {
                // Refrescamos para obtener el título actual
                p.Refresh();
                string title = p.MainWindowTitle;

                if (string.IsNullOrWhiteSpace(title)) continue;

                // Criterios basados en las imágenes del usuario
                if (title.Contains("Be Access", StringComparison.OrdinalIgnoreCase) || title.Contains("READY", StringComparison.OrdinalIgnoreCase))
                {
                    // Validación adicional de ruta (opcional, pero recomendada por seguridad)
                    // Verificamos que corra desde AppData local para confirmar que es la app ClickOnce correcta
                    try
                    {
                        if (p.MainModule?.FileName.Contains("AppData\\Local\\Apps", StringComparison.OrdinalIgnoreCase) == true)
                        {
                            return BeAccessState.Ready;
                        }
                    }
                    catch 
                    {
                        // Si no podemos leer el módulo (permisos), confiamos en el título
                        return BeAccessState.Ready;
                    }
                }
                
                if (title.Contains("Login", StringComparison.OrdinalIgnoreCase))
                {
                    return BeAccessState.Login;
                }
            }
        }
        catch (Exception ex)
        {
            Log.Warning(ex, "Error verificando estado de Be Access");
        }

        return BeAccessState.NotRunning;
    }

    public void Dispose()
    {
        _timer.Stop();
    }
}

