using System;
using System.IO;
using System.Text.Json;
using System.Windows;
using MessageBox = System.Windows.MessageBox;

namespace BeLauncher.UI;

public partial class DbConfigDialog : Window
{
    public bool Saved { get; private set; }

    public DbConfigDialog()
    {
        InitializeComponent();
        TxtPort.Text = "3306";
        TxtName.Text = "BeLauncher_control";
    }

    private void BtnCancel_Click(object sender, RoutedEventArgs e)
    {
        Saved = false;
        Close();
    }

    private void BtnSave_Click(object sender, RoutedEventArgs e)
    {
        var host = TxtHost.Text?.Trim();
        var port = TxtPort.Text?.Trim();
        var name = TxtName.Text?.Trim();
        var user = TxtUser.Text?.Trim();
        var pass = PbPassword.Password ?? "";
        if (string.IsNullOrWhiteSpace(host) || string.IsNullOrWhiteSpace(user) || string.IsNullOrWhiteSpace(pass))
        {
            MessageBox.Show("Host, usuario y contraseña son obligatorios", "Configuración", MessageBoxButton.OK, MessageBoxImage.Warning);
            return;
        }
        if (!int.TryParse(port, out var portInt) || portInt <= 0)
        {
            MessageBox.Show("Puerto inválido", "Configuración", MessageBoxButton.OK, MessageBoxImage.Warning);
            return;
        }
        var dest = Path.Combine(AppContext.BaseDirectory, "appsettings.json");
        var obj = new
        {
            Database = new
            {
                Host = host,
                Port = portInt,
                Name = string.IsNullOrWhiteSpace(name) ? "BeLauncher_control" : name,
                SslMode = "Preferred",
                User = user,
                Password = pass
            },
            Heartbeat = new
            {
                IntervalMinutes = 5
            }
        };
        var json = JsonSerializer.Serialize(obj, new JsonSerializerOptions { WriteIndented = true });
        File.WriteAllText(dest, json);
        Saved = true;
        Close();
    }
}


