using System;
using System.DirectoryServices.AccountManagement;
using System.Windows;
using MessageBox = System.Windows.MessageBox;

namespace BeLauncher.UI;

public partial class AdminPasswordDialog : Window
{
    public bool IsAuthorized { get; private set; } = false;

    public AdminPasswordDialog()
    {
        InitializeComponent();
        pbPassword.Focus();
    }

    private void BtnConfirm_Click(object sender, RoutedEventArgs e)
    {
        string password = pbPassword.Password;

        if (ValidateAdminCredentials(password))
        {
            IsAuthorized = true;
            Close();
        }
        else
        {
            MessageBox.Show("Contraseña incorrecta.", "Error", MessageBoxButton.OK, MessageBoxImage.Warning);
            pbPassword.Clear();
            pbPassword.Focus();
        }
    }

    private void BtnCancel_Click(object sender, RoutedEventArgs e)
    {
        IsAuthorized = false;
        Close();
    }

    private bool ValidateAdminCredentials(string password)
    {
        try
        {
            // Validar contra el usuario local "Tecnologia"
            using (var context = new PrincipalContext(ContextType.Machine))
            {
                // Nota: ValidateCredentials devuelve true si usuario y password son correctos
                return context.ValidateCredentials("Tecnologia", password);
            }
        }
        catch (Exception ex)
        {
            // Error del sistema al validar credenciales locales
            MessageBox.Show($"Error al validar credenciales: {ex.Message}", "Error de Sistema", MessageBoxButton.OK, MessageBoxImage.Error);
            return false;
        }
    }
}

