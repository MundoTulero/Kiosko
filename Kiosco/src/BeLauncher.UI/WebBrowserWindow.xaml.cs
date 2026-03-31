using System;
using System.IO;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.Wpf;

namespace BeLauncher.UI;

public partial class WebBrowserWindow : Window
{
    private CoreWebView2Environment? _sharedEnvironment;
    private bool _isEnvironmentReady = false;

    public WebBrowserWindow(string initialUrl)
    {
        InitializeComponent();
        
        // Habilitar atajos de teclado como F5
        this.KeyDown += WebBrowserWindow_KeyDown;

        // Inicializar el entorno asíncronamente
        InitializeAndOpen(initialUrl);
    }

    private void WebBrowserWindow_KeyDown(object sender, System.Windows.Input.KeyEventArgs e)
    {
        if (e.Key == System.Windows.Input.Key.F5)
        {
            ReloadCurrentTab();
        }
    }

    private void BtnReload_Click(object sender, RoutedEventArgs e)
    {
        ReloadCurrentTab();
    }

    private void ReloadCurrentTab()
    {
        if (Tabs.SelectedItem is TabItem tab && tab.Content is WebView2 wv && wv.CoreWebView2 != null)
        {
            try { wv.Reload(); } catch { }
        }
    }

    private async void InitializeAndOpen(string url)
    {
        try
        {
            await EnsureEnvironmentAsync();
            AddTab(url);
        }
        catch (Exception ex)
        {
            System.Windows.MessageBox.Show($"Error fatal iniciando el navegador: {ex.Message}", "Error BeLauncher", System.Windows.MessageBoxButton.OK, System.Windows.MessageBoxImage.Error);
            Close();
        }
    }

    private async Task EnsureEnvironmentAsync()
    {
        if (_isEnvironmentReady && _sharedEnvironment != null) return;

        try
        {
            // ESTRATEGIA ROBUSTA DE CARPETA DE DATOS (USER DATA FOLDER)
            // Usamos %TEMP% porque es la ubicación con permisos más garantizados en entornos restrictivos (GPO, Dominio).
            string tempPath = Path.GetTempPath();
            string userDataFolder = Path.Combine(tempPath, "BeLauncherBrowser_V2_Data");

            // Asegurar que existe y limpiar si es necesario (opcional, por ahora solo crear)
            if (!Directory.Exists(userDataFolder))
            {
                Directory.CreateDirectory(userDataFolder);
            }

            // Crear el entorno
            // Nota: No especificamos browserExecutableFolder (null) para usar el runtime instalado (Evergreen)
            _sharedEnvironment = await CoreWebView2Environment.CreateAsync(null, userDataFolder);
            _isEnvironmentReady = true;
        }
        catch (Exception ex)
        {
            // Fallback extremo: Intentar sin especificar carpeta (WebView2 usará la default, que suele fallar en GPO, pero es el último recurso)
            try 
            {
                _sharedEnvironment = await CoreWebView2Environment.CreateAsync(null, null);
                _isEnvironmentReady = true;
            }
            catch
            {
                throw new Exception($"No se pudo inicializar WebView2. Error original: {ex.Message}");
            }
        }
    }

    public async void AddTab(string url)
    {
        if (!_isEnvironmentReady)
        {
            // Si el entorno no está listo, intentamos inicializarlo (caso de re-apertura o carrera)
            await EnsureEnvironmentAsync();
        }

        var tabItem = new TabItem();
        var webView = new WebView2();
        
        // Configurar WebView
        webView.CoreWebView2InitializationCompleted += (s, e) =>
        {
            if (e.IsSuccess)
            {
                var core = webView.CoreWebView2;
                
                // Configurar eventos
                core.DocumentTitleChanged += (_, __) => 
                {
                    tabItem.Header = string.IsNullOrEmpty(core.DocumentTitle) ? "Nueva Pestaña" : core.DocumentTitle;
                    UpdateAddressBar();
                };
                
                core.SourceChanged += (_, __) => UpdateAddressBar();
                
                // Abrir nuevas ventanas como pestañas
                core.NewWindowRequested += (sender, args) =>
                {
                    args.Handled = true;
                    AddTab(args.Uri);
                };

                // Deshabilitar características no deseadas
                core.Settings.AreDevToolsEnabled = false;
                core.Settings.AreDefaultContextMenusEnabled = false;
                core.Settings.IsStatusBarEnabled = false;
            }
            else
            {
                System.Windows.MessageBox.Show($"Error inicializando pestaña: {e.InitializationException?.Message}", "Error Navegador", System.Windows.MessageBoxButton.OK, System.Windows.MessageBoxImage.Warning);
            }
        };

        tabItem.Content = webView;
        tabItem.Header = "Cargando...";
        
        Tabs.Items.Add(tabItem);
        Tabs.SelectedItem = tabItem;

        // Inicializar ESTA instancia con el entorno compartido
        await webView.EnsureCoreWebView2Async(_sharedEnvironment);
        
        // Navegar
        if (webView.CoreWebView2 != null)
        {
            webView.CoreWebView2.Navigate(url);
        }
    }

    private void UpdateAddressBar()
    {
        if (Tabs.SelectedItem is TabItem tab && tab.Content is WebView2 wv && wv.CoreWebView2 != null)
        {
            TxtCurrentUrl.Text = wv.Source.ToString();
        }
    }

    private void Tabs_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        UpdateAddressBar();
    }

    private void BtnCloseTab_Click(object sender, RoutedEventArgs e)
    {
        if (sender is System.Windows.Controls.Button btn && btn.Tag is TabItem tab)
        {
            // Limpiar recursos del WebView
            if (tab.Content is WebView2 wv)
            {
                wv.Dispose();
            }
            
            Tabs.Items.Remove(tab);

            if (Tabs.Items.Count == 0)
            {
                Close();
            }
        }
    }

    private void BtnMinimize_Click(object sender, RoutedEventArgs e)
    {
        this.WindowState = WindowState.Minimized;
    }

    private void BtnClose_Click(object sender, RoutedEventArgs e)
    {
        Close();
    }

    protected override void OnClosed(EventArgs e)
    {
        base.OnClosed(e);
        // Limpieza final si fuera necesaria
    }
}

