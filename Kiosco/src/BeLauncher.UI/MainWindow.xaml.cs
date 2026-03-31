using System;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using BeLauncher.Domain;
using Serilog;
using Microsoft.Extensions.Configuration;
using System.Windows.Threading;
using System.Diagnostics;
using System.Net.NetworkInformation; // Para red
using System.Management;
using BeLauncher.Application.Services;
using Microsoft.Win32;
using System.Runtime.InteropServices; // Para Taskbar
// Alias para desambiguar
using MessageBox = System.Windows.MessageBox;
using Button = System.Windows.Controls.Button;
using Orientation = System.Windows.Controls.Orientation;
using HorizontalAlignment = System.Windows.HorizontalAlignment;
using Image = System.Windows.Controls.Image;

namespace BeLauncher.UI;

public partial class MainWindow : Window
{
    private readonly IUserIdentityService _identity;
    private readonly IUsersRepository _usersRepo;
    private readonly IDevicesRepository _devicesRepo; 
    private readonly IAuthorizationService _auth;
    private readonly IAppLauncherService _launcher;
    private readonly ISessionService _sessions;
    private readonly IUserTimeLogRepository _timeLogRepo;
    private readonly IConfiguration _config;

    private long _userId;
    private long _deviceId;
    private long _sessionId;
    private long _currentLogId;
    private DateTime _statusStartTime;
    private KeyboardHook? _keyboardHook;
    private DispatcherTimer? _heartbeatTimer;
    private DispatcherTimer? _securityTimer; // Timer para verificar sesión activa
    private DispatcherTimer? _clockTimer; // Timer para reloj
    private bool _authorizedExit = false;
    private bool _sessionEnded = false;
    private WebBrowserWindow? _browserWindow = null;
    private MonitoringService? _monitoring;
    private BeAccessService? _beAccessService;

    public MainWindow(IUserIdentityService identity,
                      IUsersRepository usersRepo,
                      IDevicesRepository devicesRepo, 
                      IAuthorizationService auth,
                      IAppLauncherService launcher,
                      ISessionService sessions,
                      IUserTimeLogRepository timeLogRepo,
                      IConfiguration config)
    {
        InitializeComponent();
        
        // Prioridad Normal (para evitar bloqueos)
        try {
            Process.GetCurrentProcess().PriorityClass = ProcessPriorityClass.Normal;
        } catch { /* Ignorar si falla */ }

        _identity = identity;
        _usersRepo = usersRepo;
        _devicesRepo = devicesRepo;
        _auth = auth;
        _launcher = launcher;
        _sessions = sessions;
        _timeLogRepo = timeLogRepo;
        _config = config;

        Loaded += OnLoaded;
        Closing += OnClosing; // Interceptar intento de cierre
        Closed += OnClosed;
    }

    private void OnLoaded(object sender, RoutedEventArgs e)
    {
        KillOtherInstances();
        // Protegemos el proceso contra cierre desde Task Manager
        ProcessSecurity.ProtectProcess();
        
        // Ocultar barra de tareas y escritorio
        Taskbar.Hide();

        _keyboardHook = new KeyboardHook();
        _keyboardHook.Start();
        
        // Bloquear pantallas secundarias
        BlockSecondaryScreens();

        // Asegurar que BeLauncher está en el fondo pero visible (como shell)
        // No forzamos Topmost para permitir que las apps hijas se vean encima
        // Pero usamos un timer para restaurar foco si no hay apps abiertas
        this.Topmost = false; 
        this.WindowState = WindowState.Maximized;

        SystemEvents.SessionEnding += OnSystemSessionEnding;
        SystemEvents.PowerModeChanged += OnPowerModeChanged;

        var (domain, username, sid, machine) = _identity.GetCurrentWindowsIdentity();
        var userType = string.IsNullOrWhiteSpace(domain) ? "LOCAL" : "DOMAIN";

        _userId = _usersRepo.EnsureUserRegistered(domain, username, sid, userType);

        // Obtener campaña y servidor
        var (campaign, server) = _usersRepo.GetUserCampaign(_userId);
        txtUserInfo.Text = $"{username} | {(campaign ?? "Sin Asignación")}";

        // Registro de dispositivo con REINTENTOS para asegurar captura de IP/MAC/Serial
        RegisterDeviceWithRetries(machine, domain);
    }

    private async void RegisterDeviceWithRetries(string hostname, string? domain)
    {
        string osVersion = Environment.OSVersion.ToString();
        string agentVersion = "1.0.6"; // Sincronizado con MyAppVersion en ISS
        
        int maxAttempts = 3;
        for (int i = 1; i <= maxAttempts; i++)
        {
            var (ip, mac) = GetNetworkInfo();
            string serial = GetBiosSerialNumber();

            bool isPartial = (ip == "0.0.0.0" || serial.StartsWith("UNKNOWN-"));
            
            _deviceId = _devicesRepo.EnsureDeviceRegistered(hostname, serial, domain, osVersion, agentVersion, ip, mac);
            
            if (!isPartial || i == maxAttempts)
            {
                Log.Information("Registro de dispositivo exitoso en intento {Attempt}: {Serial} - {IP}", i, serial, ip);
                break;
            }

            Log.Warning("Datos de dispositivo parciales detectados ({IP} / {Serial}). Reintentando registro ({Attempt}/{Max})...", ip, serial, i, maxAttempts);
            await Task.Delay(5000 * i); // Espera progresiva
        }

        // Buscar sesión concurrente en OTRO dispositivo primero
        var concurrent = _sessions.GetConcurrentSession(_userId, _deviceId);
        if (concurrent.SessionId.HasValue)
        {
            var result = MessageBox.Show(this, "Ya tienes una sesión activa en otro equipo. ¿Deseas cerrarla e iniciar aquí?", "Sesión Activa", MessageBoxButton.YesNo, MessageBoxImage.Question);
            if (result == MessageBoxResult.Yes)
            {
                try { _sessions.CloseActiveSessionsForUserExcept(_userId, _deviceId, "FORCE_REMOTE_LOGIN"); } 
                catch (Exception ex) { MessageBox.Show(this, "Error al cerrar sesión remota: " + ex.Message); }
            }
            else
            {
                _authorizedExit = true;
                try { Process.Start(new ProcessStartInfo("shutdown", "/l") { UseShellExecute = false, CreateNoWindow = true }); } catch { }
                Close();
                return;
            }
        }

        ProcessActiveSession();
    }

    private void ProcessActiveSession()
    {
        // Buscar sesión en ESTE dispositivo (reattach)
        var active = _sessions.GetActiveSessionForUser(_userId);
        if (active.SessionId.HasValue)
        {
                 // Si la sesión activa está en este dispositivo, simplemente la cerramos y abrimos una nueva (o podríamos reusarla)
                 // La lógica actual cierra con REATTACH y abre nueva.
                 try { _sessions.EndSession(active.SessionId.Value, "REATTACH"); } catch { }
        }

        _sessionId = _sessions.StartSession(_userId, _deviceId);

        // Iniciar log de tiempo (READY por defecto)
        _statusStartTime = DateTime.Now;
        _currentLogId = _timeLogRepo.StartLog(_userId, "READY", _statusStartTime);

        var allowed = _auth.GetAllowedAppsForUser(_userId);
        PopulateApps(allowed);

        // Obtener campaña y servidor para botón OCM
        var (_, server) = _usersRepo.GetUserCampaign(_userId);

        // Agregar botón OCM si corresponde
        if (!string.IsNullOrEmpty(server))
        {
            AddOcmButton(server);
        }

        var minutes = int.TryParse(_config["Heartbeat:IntervalMinutes"], out var m) ? m : 1; // Default a 1 minuto para mayor reactividad
        _heartbeatTimer = new DispatcherTimer
        {
            Interval = TimeSpan.FromMinutes(minutes)
        };
        _heartbeatTimer.Tick += (_, __) => 
        {
            _sessions.Heartbeat(_sessionId, DateTime.UtcNow);
            
            // Actualizar información de red periódicamente
            var (ip, mac) = GetNetworkInfo();
            _devicesRepo.UpdateNetworkInfo(_deviceId, ip, mac);

            CheckSessionValidity();
        };
        _heartbeatTimer.Start();
        // Enviar primer heartbeat inmediatamente
        _sessions.Heartbeat(_sessionId, DateTime.UtcNow);

        // Timer de seguridad para verificar validez de sesión frecuentemente (cada 15s)
        _securityTimer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(15) };
        _securityTimer.Tick += (_, __) => CheckSessionValidity();
        _securityTimer.Start();

        // Iniciar reloj y estado
        _clockTimer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(1) };
        _clockTimer.Tick += UpdateStatusBar;
        _clockTimer.Start();
        UpdateStatusBar(null, null!);

        // Inicializar servicio de monitoreo/chat
        try
        {
            string serverUrl = _config["Monitoring:ServerUrl"] ?? "http://localhost:4000";
            _monitoring = new MonitoringService(serverUrl, _userId);
            _monitoring.OnChatMessageReceived += (msg) =>
            {
                Dispatcher.Invoke(() =>
                {
                    MessageBox.Show(this, $"Mensaje del Administrador:\n\n{msg}", "Nuevo Mensaje de Chat", MessageBoxButton.OK, MessageBoxImage.Information);
                });
            };
            _monitoring.ConnectAsync().ConfigureAwait(false);
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error iniciando servicio de monitoreo");
        }

        // Iniciar Servicio de Control de Be Access
        InitializeBeAccessControl();
    }

    private void InitializeBeAccessControl()
    {
        _beAccessService = new BeAccessService();
        
        _beAccessService.OnStateChanged += (state) =>
        {
            Dispatcher.Invoke(() =>
            {
                bool enableButtons = (state == BeAccessState.Ready);
                UpdateKioskButtonsState(enableButtons);
                
                // Actualizar estado visual o mensaje si es necesario
                if (state == BeAccessState.Login)
                {
                    // Opcional: Mostrar que estamos esperando login
                }
            });
        };

        _beAccessService.StartMonitoring();
        
        // Intentar lanzar Be Access automáticamente
        _beAccessService.LaunchBeAccess();
    }

    private void UpdateKioskButtonsState(bool enabled)
    {
        foreach (var child in AppsGrid.Children)
        {
            if (child is Button btn && btn.Tag is AppEntity app)
            {
                // Identificar Be Access por nombre (ajustar según nombre real en BD)
                bool isBeAccess = app.Name.IndexOf("Access", StringComparison.OrdinalIgnoreCase) >= 0; 
                
                // Be Access siempre habilitado, el resto depende del estado
                if (!isBeAccess)
                {
                    btn.IsEnabled = enabled;
                    btn.Opacity = enabled ? 1.0 : 0.4;
                }
                else
                {
                    btn.IsEnabled = true;
                    btn.Opacity = 1.0;
                }
            }
        }
    }

    private void KillOtherInstances()
    {
        try
        {
            var current = Process.GetCurrentProcess();
            var name = System.IO.Path.GetFileNameWithoutExtension(current.MainModule?.FileName) ?? "BeLauncher.UI";
            foreach (var p in Process.GetProcessesByName(name))
            {
                try
                {
                    if (p.Id != current.Id && !p.HasExited)
                    {
                        p.CloseMainWindow();
                        if (!p.WaitForExit(500))
                        {
                            p.Kill(true);
                        }
                    }
                }
                catch { }
            }
        }
        catch { }
    }

    private void CheckSessionValidity()
    {
        try
        {
            if (!_sessions.IsSessionActive(_sessionId))
            {
                _authorizedExit = true; // Permitir salida sin password
                
                // Usar Dispatcher para asegurar ejecución en UI thread si es necesario (MessageBox)
                Dispatcher.Invoke(() => 
                {
                    // Cierre inmediato solicitado por el usuario, sin alerta bloqueante
                    // MessageBox.Show(this, "Tu sesión ha sido iniciada en otro equipo. Esta sesión se cerrará.", "Sesión Finalizada", MessageBoxButton.OK, MessageBoxImage.Warning);
                    
                    // Intentar cerrar sesión de Windows
                    try
                    {
                        Process.Start(new ProcessStartInfo("shutdown", "/l") { UseShellExecute = false, CreateNoWindow = true });
                    }
                    catch { }

                    Close();
                });
            }
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error verificando validez de sesión");
        }
    }

    private void AddOcmButton(string serverName)
    {
        string ocmPath = System.IO.Path.Combine(@"C:\OCM", serverName, "OCMAgent.exe");
        
        var btn = new Button
        {
            Content = $"OCM {serverName}", // OCM Basilisco, etc.
            Tag = ocmPath,
            Margin = new Thickness(8),
            Height = 100,
            MinWidth = 180
        };
        
        var tileStyle = TryFindResource("AppTileButton") as Style;
        if (tileStyle != null) btn.Style = tileStyle;

        btn.Click += (_, __) =>
        {
            if (System.IO.File.Exists(ocmPath))
            {
                try 
                {
                    var psi = new ProcessStartInfo(ocmPath) 
                    { 
                        WorkingDirectory = System.IO.Path.GetDirectoryName(ocmPath),
                        UseShellExecute = true 
                    };
                    var process = Process.Start(psi);
                    Log.Information("OCM Agent lanzado: {Path}", ocmPath);

                    if (process != null)
                    {
                        // Iniciar monitoreo del proceso para manejar ventanas
                        var monitorTimer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(500) };
                        monitorTimer.Tick += (s, args) => 
                        {
                            try
                            {
                                if (process.HasExited)
                                {
                                    monitorTimer.Stop();
                                    this.Topmost = true; // Restaurar BeLauncher TopMost
                                    this.Activate();
                                }
                                else
                                {
                                    // Buscar ventanas de este proceso y hacerlas TopMost
                                    bool foundVisible = false;
                                    WindowHelper.EnumWindows((hWnd, lParam) =>
                                    {
                                        WindowHelper.GetWindowThreadProcessId(hWnd, out uint pid);
                                        if (pid == process.Id && WindowHelper.IsWindowVisible(hWnd))
                                        {
                                            WindowHelper.SetTopMost(hWnd);
                                            foundVisible = true;
                                        }
                                        return true;
                                    }, IntPtr.Zero);

                                    if (foundVisible)
                                    {
                                        this.Topmost = false; // Ceder prioridad
                                    }
                                }
                            }
                            catch 
                            { 
                                monitorTimer.Stop(); 
                                this.Topmost = true;
                            }
                        };
                        monitorTimer.Start();
                    }
                }
                catch (Exception ex)
                {
                    MessageBox.Show($"Error al lanzar OCM: {ex.Message}", "Error", MessageBoxButton.OK, MessageBoxImage.Error);
                }
            }
            else
            {
                MessageBox.Show($"No se encuentra el ejecutable en:\n{ocmPath}", "Error", MessageBoxButton.OK, MessageBoxImage.Warning);
            }
        };

        AppsGrid.Children.Add(btn);
    }

    private System.Collections.Generic.List<BlackoutWindow> _blackoutWindows = new();

    private void BlockSecondaryScreens()
    {
        try 
        {
            var screens = System.Windows.Forms.Screen.AllScreens;
            if (screens.Length > 1)
            {
                // Asumimos que la ventana principal está en la pantalla primaria (o donde se abrió)
                // Cubrimos las demás
                
                foreach (var scr in screens)
                {
                    if (!scr.Primary)
                    {
                        var blackout = new BlackoutWindow();
                        blackout.Left = scr.Bounds.Left;
                        blackout.Top = scr.Bounds.Top;
                        blackout.Width = scr.Bounds.Width;
                        blackout.Height = scr.Bounds.Height;
                        
                        // IMPORTANTE: Permitir que apps se vean encima de este bloqueo
                        // Si se requiere que las apps se muevan, BlackoutWindow no debe ser Topmost absoluto
                        // O debe gestionarse el Z-Order.
                        // Para este requerimiento, quitamos Topmost=True del XAML y lo gestionamos aquí.
                        blackout.Topmost = false; 
                        
                        blackout.Show();
                        _blackoutWindows.Add(blackout);
                    }
                }
            }
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error al bloquear pantallas secundarias");
        }
    }

    private void UpdateStatusBar(object? sender, EventArgs e)
    {
        var now = DateTime.Now;
        txtDate.Text = $"Fecha: {now:dd/MM/yyyy}";
        txtTime.Text = $"Hora: {now:HH:mm:ss}";

        // Actualizar tiempo de estado
        var elapsed = now - _statusStartTime;
        txtStatusTime.Text = elapsed.ToString(@"hh\:mm\:ss");

        bool isConnected = NetworkInterface.GetIsNetworkAvailable();
        txtNetworkStatus.Text = isConnected ? "Conectado" : "Desconectado";
        txtNetworkStatus.Foreground = isConnected ? System.Windows.Media.Brushes.LightGreen : System.Windows.Media.Brushes.Red;
    }

    private (string IP, string MAC) GetNetworkInfo()
    {
        try
        {
            var allInterfaces = NetworkInterface.GetAllNetworkInterfaces();
            
            // Priorizar Ethernet y Wi-Fi que estén UP y no sean Loopback
            var candidates = allInterfaces
                .Where(n => n.OperationalStatus == OperationalStatus.Up && 
                           n.NetworkInterfaceType != NetworkInterfaceType.Loopback)
                .OrderByDescending(n => n.NetworkInterfaceType == NetworkInterfaceType.Ethernet)
                .ThenByDescending(n => n.NetworkInterfaceType == NetworkInterfaceType.Wireless80211)
                .ToList();

            foreach (var ni in candidates)
            {
                var ipProps = ni.GetIPProperties();
                var ipv4 = ipProps.UnicastAddresses
                    .FirstOrDefault(a => a.Address.AddressFamily == System.Net.Sockets.AddressFamily.InterNetwork);
                
                if (ipv4 != null)
                {
                    var ip = ipv4.Address.ToString();
                    var macBytes = ni.GetPhysicalAddress().GetAddressBytes();
                    var mac = string.Join(":", macBytes.Select(b => b.ToString("X2")));
                    
                    if (!string.IsNullOrEmpty(ip) && ip != "0.0.0.0" && macBytes.Length > 0)
                    {
                        Log.Information("Red detectada: Interfaz={Name}, IP={IP}, MAC={MAC}", ni.Name, ip, mac);
                        return (ip, mac);
                    }
                }
            }
            
            Log.Warning("No se encontró ninguna interfaz de red válida con IPv4.");
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error obteniendo información de red detallada");
        }
        return ("0.0.0.0", "00:00:00:00:00:00");
    }

    private string GetBiosSerialNumber()
    {
        // Métodos en orden de prioridad y robustez
        var queries = new[] { 
            "SELECT SerialNumber FROM Win32_BIOS",
            "SELECT SerialNumber FROM Win32_SystemEnclosure",
            "SELECT SerialNumber FROM Win32_BaseBoard"
        };

        foreach (var query in queries)
        {
            try
            {
                using var searcher = new ManagementObjectSearcher(query);
                foreach (var obj in searcher.Get())
                {
                    var serial = obj["SerialNumber"]?.ToString()?.Trim();
                    if (IsValidSerial(serial))
                    {
                        return serial!;
                    }
                }
            }
            catch (Exception ex)
            {
                Log.Error(ex, "Error ejecutando query WMI: {Query}", query);
            }
        }

        // Intento final con WMIC (como sugiere el usuario)
        var wmicSerial = GetSerialFromWmic();
        if (IsValidSerial(wmicSerial)) return wmicSerial!;

        return "UNKNOWN-" + Environment.MachineName;
    }

    private bool IsValidSerial(string? s)
    {
        if (string.IsNullOrWhiteSpace(s)) return false;
        var up = s.ToUpper();
        if (up == "TO BE FILLED BY O.E.M." || up == "DEFAULT STRING" || up == "NOT SPECIFIED" || up == "0000000000") return false;
        return s.Length >= 5;
    }

    private string? GetSerialFromWmic()
    {
        try
        {
            var psi = new ProcessStartInfo
            {
                FileName = "wmic",
                Arguments = "bios get serialnumber",
                UseShellExecute = false,
                RedirectStandardOutput = true,
                CreateNoWindow = true
            };
            using var p = Process.Start(psi);
            if (p != null)
            {
                var output = p.StandardOutput.ReadToEnd();
                p.WaitForExit(2000);
                var lines = output.Split(new[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries);
                foreach (var line in lines)
                {
                    var s = line.Trim();
                    if (s.Equals("SerialNumber", StringComparison.OrdinalIgnoreCase)) continue;
                    if (!string.IsNullOrWhiteSpace(s)) return s;
                }
            }
        }
        catch { }
        return null;
    }

    private void OnStatusChanged(object sender, SelectionChangedEventArgs e)
    {
        if (_timeLogRepo == null || _userId <= 0) return;

        if (cmbStatus.SelectedItem is ComboBoxItem item && item.Tag is string newStatus)
        {
            var now = DateTime.Now;
            if (_currentLogId > 0)
            {
                _timeLogRepo.EndLog(_currentLogId, now);
            }
            
            _statusStartTime = now;
            _currentLogId = _timeLogRepo.StartLog(_userId, newStatus, now);
        }
    }

    private void PopulateApps(System.Collections.Generic.IEnumerable<AppEntity> apps)
    {
        AppsGrid.Children.Clear();
        AppsGrid.RowDefinitions.Clear();
        AppsGrid.ColumnDefinitions.Clear();

        // 6 Columnas (más pequeñas para acomodar más)
        int cols = 6;
        for (int i = 0; i < cols; i++)
            AppsGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });

        int row = 0;
        int col = 0;
        
        // Agregar fila inicial
        AppsGrid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });

        foreach (var app in apps)
        {
            var btn = new Button
            {
                Margin = new Thickness(8),
                Padding = new Thickness(10),
                Background = new System.Windows.Media.SolidColorBrush(System.Windows.Media.Color.FromRgb(45, 45, 48)),
                Foreground = System.Windows.Media.Brushes.White,
                BorderThickness = new Thickness(0),
                Height = 110, // Más compacto
                Cursor = System.Windows.Input.Cursors.Hand,
                Tag = app // Guardamos la entidad App completa en el Tag para referencia
            };

            // Establecer estado inicial:
            // SI hay servicio de BeAccess activo Y NO estamos en estado Ready -> Deshabilitar todo excepto BeAccess
            // (La lógica anterior solo entraba si CurrentState != Ready, pero necesitamos asegurarnos que BeAccess SIEMPRE esté activo)
            
            bool isBeAccess = app.Name.IndexOf("Access", StringComparison.OrdinalIgnoreCase) >= 0 ||
                              app.Name.IndexOf("Beacces", StringComparison.OrdinalIgnoreCase) >= 0;

            if (isBeAccess)
            {
                // Be Access SIEMPRE habilitado y visible al 100%
                btn.IsEnabled = true;
                btn.Opacity = 1.0;
            }
            else if (_beAccessService != null && _beAccessService.CurrentState != BeAccessState.Ready)
            {
                btn.IsEnabled = false;
                btn.Opacity = 0.4;
            }

            // Efecto Hover
            var style = new Style(typeof(Button));
            var template = new ControlTemplate(typeof(Button));
            var factory = new FrameworkElementFactory(typeof(Border));
            factory.SetValue(Border.BackgroundProperty, new TemplateBindingExtension(Button.BackgroundProperty));
            factory.SetValue(Border.CornerRadiusProperty, new CornerRadius(8));
            var content = new FrameworkElementFactory(typeof(ContentPresenter));
            content.SetValue(ContentPresenter.HorizontalAlignmentProperty, HorizontalAlignment.Center);
            content.SetValue(ContentPresenter.VerticalAlignmentProperty, VerticalAlignment.Center);
            factory.AppendChild(content);
            template.VisualTree = factory;
            
            // Triggers para hover
            var trigger = new Trigger { Property = UIElement.IsMouseOverProperty, Value = true };
            trigger.Setters.Add(new Setter(Button.BackgroundProperty, new System.Windows.Media.SolidColorBrush(System.Windows.Media.Color.FromRgb(62, 62, 66))));
            style.Triggers.Add(trigger);
            style.Setters.Add(new Setter(System.Windows.Controls.Control.TemplateProperty, template));
            btn.Style = style;

            // Contenido: Icono + Texto
            var stack = new StackPanel { Orientation = Orientation.Vertical, HorizontalAlignment = HorizontalAlignment.Center };
            
            // Intentar cargar icono del EXE
            Image iconImage = new Image { Width = 48, Height = 48, Margin = new Thickness(0,0,0,10) };
            try 
            {
                if (!string.IsNullOrEmpty(app.IconPath) && System.IO.File.Exists(app.IconPath))
                {
                     // Si hay ruta de icono explícita
                     iconImage.Source = new System.Windows.Media.Imaging.BitmapImage(new Uri(app.IconPath));
                }
                else if (System.IO.File.Exists(app.ExePath))
                {
                    // Extraer icono del EXE
                    using (var icon = System.Drawing.Icon.ExtractAssociatedIcon(app.ExePath))
                    {
                        if (icon != null)
                        {
                            var bitmap = icon.ToBitmap();
                            var stream = new System.IO.MemoryStream();
                            bitmap.Save(stream, System.Drawing.Imaging.ImageFormat.Png);
                            stream.Position = 0;
                            var bitmapImage = new System.Windows.Media.Imaging.BitmapImage();
                            bitmapImage.BeginInit();
                            bitmapImage.StreamSource = stream;
                            bitmapImage.CacheOption = System.Windows.Media.Imaging.BitmapCacheOption.OnLoad;
                            bitmapImage.EndInit();
                            bitmapImage.Freeze(); // Importante para threads
                            iconImage.Source = bitmapImage;
                        }
                    }
                }
            }
            catch { /* Fallback si falla extracción */ }
            
            // Si no se pudo cargar icono, usar uno genérico o texto
            if (iconImage.Source == null)
            {
                 // Podríamos usar un recurso, pero por ahora dejamos vacío o un placeholder simple
            }

            stack.Children.Add(iconImage);
            
            var tb = new TextBlock 
            { 
                Text = app.Name, 
                TextWrapping = TextWrapping.Wrap, 
                TextAlignment = TextAlignment.Center,
                FontSize = 13,
                FontWeight = FontWeights.Medium
            };
            stack.Children.Add(tb);
            
            btn.Content = stack;
            btn.Click += (s, e) => LaunchApp(app);

            Grid.SetRow(btn, row);
            Grid.SetColumn(btn, col);
            AppsGrid.Children.Add(btn);

            col++;
            if (col >= cols)
            {
                col = 0;
                row++;
                AppsGrid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
            }
        }
    }

    private NotepadWindow? _notepadWindow = null;

    private void LaunchApp(AppEntity app)
    {
        // Detectar si es la aplicación de Notas
        if (app.Name.Equals("Notas", StringComparison.OrdinalIgnoreCase) || 
            app.ExePath.Equals("BeLauncher:notepad", StringComparison.OrdinalIgnoreCase))
        {
            if (_notepadWindow == null || !_notepadWindow.IsLoaded)
            {
                _notepadWindow = new NotepadWindow();
                _notepadWindow.Closed += (_, __) => _notepadWindow = null;
                _notepadWindow.Show();
            }
            else
            {
                if (_notepadWindow.WindowState == WindowState.Minimized)
                    _notepadWindow.WindowState = WindowState.Normal;
                _notepadWindow.Activate();
            }
            return;
        }

        // Detectar si es una aplicación Web (URL directa o Navegador con URL)
        bool isWebApp = false;
        string targetUrl = string.Empty;

        string exeLower = app.ExePath.ToLowerInvariant();
        string argsLower = (app.ArgsDefault ?? "").Trim().ToLowerInvariant();

        // Caso 1: Ruta es una URL
        if (exeLower.StartsWith("http") || exeLower.StartsWith("www"))
        {
            isWebApp = true;
            targetUrl = app.ExePath;
        }
        // Caso 2: Chrome/Edge con URL en argumentos
        else if ((exeLower.EndsWith("chrome.exe") || exeLower.EndsWith("msedge.exe")) && 
                 (argsLower.Contains("http") || argsLower.Contains("www")))
        {
            isWebApp = true;
            // Intentar extraer la URL de los argumentos
            // Buscamos cualquier token que empiece por http o www
            var parts = (app.ArgsDefault ?? "").Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries);
            targetUrl = parts.FirstOrDefault(p => p.StartsWith("http", StringComparison.OrdinalIgnoreCase) || p.StartsWith("www", StringComparison.OrdinalIgnoreCase)) ?? "";
            
            if (string.IsNullOrEmpty(targetUrl)) isWebApp = false; // Fallback
        }

        if (isWebApp)
        {
            if (_browserWindow == null || !_browserWindow.IsLoaded)
            {
                // Si no existe la ventana, crear una nueva
                _browserWindow = new WebBrowserWindow(targetUrl);
                _browserWindow.Closed += (_, ____) => { _browserWindow = null; };
                _browserWindow.Show();
            }
            else
            {
                // Si ya existe, restaurar si está minimizada y añadir nueva pestaña
                if (_browserWindow.WindowState == WindowState.Minimized)
                {
                    _browserWindow.WindowState = WindowState.Normal;
                }
                _browserWindow.Show();
                _browserWindow.Activate();
                
                // Añadir nueva pestaña en la misma ventana
                _browserWindow.AddTab(targetUrl);
            }
            Log.Information("Navegador interno abierto: {Url}", targetUrl);
            return;
        }

        if (_launcher.TryLaunch(app, out var error))
        {
            Log.Information("App lanzada: {App}", app.Name);
        }
        else
        {
            MessageBox.Show(this, $"No se pudo abrir {app.Name}\n{error}", "Error", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    private void OnClosing(object? sender, System.ComponentModel.CancelEventArgs e)
    {
        if (_authorizedExit) return; // Si ya se autorizó, permitir cierre.

        // Mostrar diálogo de autorización
        var dialog = new AdminPasswordDialog();
        dialog.Owner = this;
        dialog.ShowDialog();

        if (dialog.IsAuthorized)
        {
            _authorizedExit = true;
            // Forzar finalización de sesión ANTES de que la ventana comience a cerrarse
            EndCurrentStateAndSession("APP_EXIT");
        }
        else
        {
            e.Cancel = true; // Cancelar cierre si no hay autorización
        }
    }

    private void OnClosed(object? sender, EventArgs e)
    {
        _clockTimer?.Stop();
        _keyboardHook?.Stop();
        _heartbeatTimer?.Stop();
        _securityTimer?.Stop();
        _monitoring?.Dispose();
        _beAccessService?.Dispose();
        
        // Cerrar ventana del navegador si está abierta
        if (_browserWindow != null)
        {
            try { _browserWindow.Close(); } catch { }
            _browserWindow = null;
        }

        // Cerrar ventana de notas si está abierta
        if (_notepadWindow != null)
        {
            try { _notepadWindow.Close(); } catch { }
            _notepadWindow = null;
        }
        
        // Cerrar ventanas de bloqueo secundarias
        // Usar copia de la lista para evitar excepción por modificación de colección
        var blackoutList = _blackoutWindows.ToList();
        foreach(var w in blackoutList)
        {
            try { w.Close(); } catch { }
        }
        _blackoutWindows.Clear();

        // EnableTaskManager(); // Restaurar TaskMgr al cerrar
        Taskbar.Show(); // Restaurar Barra de tareas
        
        if (_authorizedExit)
        {
            TryCloseAdminProcesses();
            
            // Cerrar también todas las demás ventanas de la aplicación (incluyendo Blackout)
            foreach (Window w in System.Windows.Application.Current.Windows)
            {
                if (w != this)
                {
                    try { w.Close(); } catch { }
                }
            }
            
            // Restaurar Explorer.exe si fue cerrado o no está corriendo correctamente
            try 
            {
                var explorer = Process.GetProcessesByName("explorer");
                if (explorer.Length == 0)
                {
                    Log.Information("Restaurando explorer.exe...");
                    Process.Start(new ProcessStartInfo("explorer.exe") { UseShellExecute = true });
                }
            }
            catch (Exception ex)
            {
                Log.Error(ex, "Error al restaurar explorer.exe");
            }
        }
        
        // Intentar finalizar sesión si no se ha hecho ya (e.g. cierre externo)
        EndCurrentStateAndSession("APP_EXIT");
    }

    /*
    private void DisableTaskManager()
    {
        try
        {
            using (RegistryKey? key = Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Policies\System"))
            {
                if (key != null)
                {
                    key.SetValue("DisableTaskMgr", 1, RegistryValueKind.DWord);
                }
            }
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error al deshabilitar Task Manager");
        }
    }

    private void EnableTaskManager()
    {
        try
        {
            using (RegistryKey? key = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Policies\System", true))
            {
                if (key != null)
                {
                    key.DeleteValue("DisableTaskMgr", false);
                }
            }
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error al habilitar Task Manager");
        }
    }
    */

    private void OnExitClick(object sender, RoutedEventArgs e)
    {
        Close(); // Dispara OnClosing
    }

    private void OnPowerActionChanged(object sender, SelectionChangedEventArgs e)
    {
        if (cmbPower.SelectedItem is ComboBoxItem item && item.Tag is string action)
        {
            string msg = action == "RESTART" ? "¿Reiniciar el equipo ahora?" :
                         action == "SHUTDOWN" ? "¿Apagar el equipo ahora?" :
                         "¿Cerrar sesión ahora?";
            var result = MessageBox.Show(this, msg, "Confirmar", MessageBoxButton.YesNo, MessageBoxImage.Question);
            if (result == MessageBoxResult.Yes)
            {
                // Asegurar que la sesión se finaliza ANTES de cualquier comando de sistema
                try
                {
                    string endReason = "UNKNOWN";
                    if (action == "RESTART") endReason = "SYSTEM_RESTART";
                    else if (action == "SHUTDOWN") endReason = "SYSTEM_SHUTDOWN";
                    else if (action == "LOGOFF") endReason = "SYSTEM_LOGOFF";

                    // Finalizar sesión en BD
                    EndCurrentStateAndSession(endReason);
                    
                    Log.Information("Comando {Action} iniciado...", action);
                    
                    // Asegurar que los logs se escriban en disco antes de matar el proceso
                    Log.CloseAndFlush();
                    
                    // Pequeña espera para asegurar que la BD y logs se procesen
                    System.Threading.Thread.Sleep(2000); 

                    if (action == "RESTART")
                    {
                        Process.Start(new ProcessStartInfo("shutdown", "/r /t 0") { UseShellExecute = false, CreateNoWindow = true });
                    }
                    else if (action == "SHUTDOWN")
                    {
                        Process.Start(new ProcessStartInfo("shutdown", "/s /t 0") { UseShellExecute = false, CreateNoWindow = true });
                    }
                    else if (action == "LOGOFF")
                    {
                        Process.Start(new ProcessStartInfo("shutdown", "/l") { UseShellExecute = false, CreateNoWindow = true });
                    }
                }
                catch (Exception ex)
                {
                    // Como cerramos el log, usamos MessageBox si es posible, o re-abrimos log si fuera necesario (pero aquí ya estamos saliendo)
                    MessageBox.Show($"Error al ejecutar la acción: {ex.Message}", "Error", MessageBoxButton.OK, MessageBoxImage.Error);
                }
            }
            cmbPower.SelectedIndex = -1;
        }
    }

    private void EndCurrentStateAndSession(string reason)
    {
        if (!_sessionEnded)
        {
            var now = DateTime.Now;
            Log.Information("INICIO FINALIZACIÓN DE SESIÓN. Razón: {Reason}. SessionId: {SessionId}", reason, _sessionId);

            // 1. Cerrar el log actual de tiempo
            if (_currentLogId > 0)
            {
                try 
                { 
                    _timeLogRepo.EndLog(_currentLogId, now); 
                    Log.Information("Log de tiempo cerrado correctamente. LogId={LogId}", _currentLogId);
                } 
                catch (Exception ex)
                {
                    Log.Error(ex, "Error cerrando log de tiempo actual");
                }
                _currentLogId = 0;
            }

            // 2. Determinar si es un cierre final de sesión para registrar "SESSION_FINISHED" o "FIN_TURNO"
            // Razones que implican fin de turno real
            bool isFinalExit = reason == "SYSTEM_LOGOFF" || reason == "SYSTEM_RESTART" || reason == "SYSTEM_SHUTDOWN" || 
                               reason == "APP_EXIT" || reason == "SessionLogoff" || reason == "SystemShutdown";

            if (isFinalExit)
            {
                try 
                {
                     // Registramos un último log con estado "SESSION_FINISHED" para marcar claramente el fin en user_time_logs
                     // Usamos una pequeña duración para que quede registrado
                     var finId = _timeLogRepo.StartLog(_userId, "SESSION_FINISHED", now);
                     _timeLogRepo.EndLog(finId, now.AddSeconds(1));
                     Log.Information("Registro SESSION_FINISHED creado exitosamente. Reason={Reason}", reason);
                } 
                catch (Exception ex)
                {
                     Log.Error(ex, "Error al registrar SESSION_FINISHED");
                }
            }

            // 3. Finalizar la sesión principal en la tabla `sessions`
            try 
            { 
                // Aseguramos que _sessionId es válido
                if (_sessionId > 0)
                {
                    Log.Information("Intentando finalizar sesión en BD. ID={SessionId}, Reason={Reason}", _sessionId, reason);
                    _sessions.EndSession(_sessionId, reason);
                    
                    // Verificamos si realmente se cerró (doble check)
                    bool isActive = _sessions.IsSessionActive(_sessionId);
                    if (!isActive)
                        Log.Information("Sesión {SessionId} finalizada en BD (verificado). Reason={Reason}", _sessionId, reason);
                    else
                        Log.Error("Sesión {SessionId} NO se finalizó correctamente en BD a pesar de llamar a EndSession.", _sessionId);
                }
                else
                {
                    Log.Warning("Intento de finalizar sesión con ID inválido: {SessionId}", _sessionId);
                    // Intento de recuperación: buscar sesión activa por usuario
                    var active = _sessions.GetActiveSessionForUser(_userId);
                    if (active.SessionId.HasValue)
                    {
                        Log.Information("Recuperado ID de sesión activo: {NewId}. Intentando finalizar...", active.SessionId);
                        _sessions.EndSession(active.SessionId.Value, reason);
                        
                         // Verificamos de nuevo
                        bool isActive = _sessions.IsSessionActive(active.SessionId.Value);
                        if (!isActive)
                            Log.Information("Sesión RECUPERADA {SessionId} finalizada en BD (verificado).", active.SessionId.Value);
                        else
                            Log.Error("Sesión RECUPERADA {SessionId} NO se finalizó correctamente.", active.SessionId.Value);
                    }
                    else
                    {
                         Log.Error("No se encontró ninguna sesión activa para el usuario {UserId} para cerrar.", _userId);
                    }
                }
            } 
            catch (Exception ex)
            {
                Log.Error(ex, "EXCEPCIÓN CRÍTICA finalizando sesión en BD");
            }
            
            _sessionEnded = true;
            Log.Information("FIN PROCESO FINALIZACIÓN DE SESIÓN.");
        }
    }

    private void OnSystemSessionEnding(object? sender, SessionEndingEventArgs e)
    {
        _authorizedExit = true;
        EndCurrentStateAndSession(e.Reason.ToString());
    }

    private void OnPowerModeChanged(object? sender, PowerModeChangedEventArgs e)
    {
        if (e.Mode == PowerModes.Suspend)
        {
            EndCurrentStateAndSession("SYSTEM_SUSPEND");
        }
    }

    private void TryCloseAdminProcesses()
    {
        var names = new string[]
        {
            "OCMAgent","mmc","compmgmt","services","taskmgr","regedit","cmd","powershell","control","eventvwr","msconfig"
        };
        foreach (var name in names)
        {
            try
            {
                foreach (var p in Process.GetProcessesByName(name))
                {
                    try
                    {
                        if (!p.HasExited)
                        {
                            p.CloseMainWindow();
                            if (!p.WaitForExit(500))
                            {
                                p.Kill(true);
                            }
                        }
                    }
                    catch { }
                }
            }
            catch { }
        }
    }
}

