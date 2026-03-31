using System;
using System.IO;
using System.Windows;
using System.Windows.Controls;

namespace BeLauncher.UI;

public partial class NotepadWindow : Window
{
    private readonly string _notesPath;

    public NotepadWindow()
    {
        InitializeComponent();
        
        // Guardar en la carpeta temporal del usuario actual
        _notesPath = Path.Combine(Path.GetTempPath(), "BeLauncherNotes.txt");

        LoadNotes();
    }

    private void LoadNotes()
    {
        try
        {
            if (File.Exists(_notesPath))
            {
                TxtContent.Text = File.ReadAllText(_notesPath);
            }
        }
        catch { /* Ignorar errores de carga */ }
    }

    private void SaveNotes()
    {
        try
        {
            File.WriteAllText(_notesPath, TxtContent.Text);
        }
        catch { /* Ignorar errores de guardado (ej. disco lleno) */ }
    }

    private void TxtContent_TextChanged(object sender, TextChangedEventArgs e)
    {
        SaveNotes();
    }

    private void BtnClear_Click(object sender, RoutedEventArgs e)
    {
        if (System.Windows.MessageBox.Show("¿Borrar todas las notas?", "Confirmar", System.Windows.MessageBoxButton.YesNo, System.Windows.MessageBoxImage.Question) == System.Windows.MessageBoxResult.Yes)
        {
            TxtContent.Clear();
            SaveNotes();
        }
    }

    private void ComboFontSize_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if (ComboFontSize.SelectedItem is ComboBoxItem item && double.TryParse(item.Content.ToString(), out double size))
        {
            if (TxtContent != null)
            {
                TxtContent.FontSize = size;
            }
        }
    }
}

