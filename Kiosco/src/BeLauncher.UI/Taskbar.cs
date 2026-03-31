using System;
using System.Runtime.InteropServices;

namespace BeLauncher.UI
{
    public static class Taskbar
    {
        [DllImport("user32.dll", EntryPoint = "FindWindow", SetLastError = true)]
        private static extern int FindWindow(string lpClassName, string lpWindowName);

        [DllImport("user32.dll", EntryPoint = "ShowWindow", SetLastError = true)]
        private static extern int ShowWindow(int hwnd, int nCmdShow);

        [DllImport("user32.dll", EntryPoint = "FindWindowEx", SetLastError = true)]
        private static extern int FindWindowEx(int parentHandle, int childAfter, string className, string windowTitle);

        private const int SW_HIDE = 0;
        private const int SW_SHOW = 1;

        public static void Hide()
        {
            try 
            {
                // Ocultar barra de tareas (Shell_TrayWnd)
                int hwnd = FindWindow("Shell_TrayWnd", "");
                ShowWindow(hwnd, SW_HIDE);

                // Ocultar botón de inicio en versiones antiguas (Button)
                int hwndStart = FindWindowEx(0, 0, "Button", "Start");
                ShowWindow(hwndStart, SW_HIDE);
            }
            catch { }
        }

        public static void Show()
        {
            try
            {
                int hwnd = FindWindow("Shell_TrayWnd", "");
                ShowWindow(hwnd, SW_SHOW);

                int hwndStart = FindWindowEx(0, 0, "Button", "Start");
                ShowWindow(hwndStart, SW_SHOW);
            }
            catch { }
        }
    }
}
