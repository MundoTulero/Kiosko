using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Security.AccessControl;
using System.Security.Principal;
using Serilog;

namespace BeLauncher.UI;

public static class ProcessSecurity
{
    [DllImport("advapi32.dll", SetLastError = true)]
    private static extern bool GetKernelObjectSecurity(IntPtr Handle, int securityInformation, [Out] byte[]? pSecurityDescriptor, uint nLength, out uint lpnLengthNeeded);

    [DllImport("advapi32.dll", SetLastError = true)]
    private static extern bool SetKernelObjectSecurity(IntPtr Handle, int securityInformation, [In] byte[] pSecurityDescriptor);

    [DllImport("kernel32.dll")]
    private static extern IntPtr GetCurrentProcess();

    private const int DACL_SECURITY_INFORMATION = 0x00000004;
    private const int PROCESS_TERMINATE = 0x0001;

    public static void ProtectProcess()
    {
        try
        {
            // Obtener handle del proceso actual
            IntPtr hProcess = GetCurrentProcess();
            
            // Obtener el Security Descriptor actual (DACL)
            RawSecurityDescriptor? sd = GetProcessSecurityDescriptor(hProcess);
            
            if (sd != null)
            {
                // Crear un SID para "Everyone" (WorldSid)
                SecurityIdentifier everyoneSid = new SecurityIdentifier(WellKnownSidType.WorldSid, null);
                
                // Asegurar que existe una DACL
                if (sd.DiscretionaryAcl == null)
                {
                    sd.DiscretionaryAcl = new RawAcl(GenericAcl.AclRevision, 1);
                }

                // Insertar una ACE de denegación al principio (índice 0)
                // AccessMask = 1 (PROCESS_TERMINATE)
                // Flags = None (sin herencia)
                // AceQualifier = AccessDenied
                CommonAce denyAce = new CommonAce(
                    AceFlags.None,
                    AceQualifier.AccessDenied,
                    PROCESS_TERMINATE,
                    everyoneSid,
                    false,
                    null);

                sd.DiscretionaryAcl.InsertAce(0, denyAce);

                // Aplicar el nuevo Security Descriptor al proceso
                SetProcessSecurityDescriptor(hProcess, sd);
                
                Log.Information("Protección de proceso activada: PROCESS_TERMINATE denegado a Everyone.");
            }
            else
            {
                Log.Warning("No se pudo obtener el Security Descriptor del proceso para protegerlo.");
            }
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error al activar protección de proceso (DACL). Es posible que falten permisos o la plataforma no lo soporte.");
        }
    }

    private static RawSecurityDescriptor? GetProcessSecurityDescriptor(IntPtr processHandle)
    {
        uint needed;
        // Primera llamada para obtener el tamaño necesario
        GetKernelObjectSecurity(processHandle, DACL_SECURITY_INFORMATION, null, 0, out needed);
        
        if (needed == 0) return null;
        
        byte[] buf = new byte[needed];
        // Segunda llamada para obtener los datos
        if (!GetKernelObjectSecurity(processHandle, DACL_SECURITY_INFORMATION, buf, needed, out needed))
        {
             // Si falla, retornamos null
             return null;
        }
        
        try 
        {
            return new RawSecurityDescriptor(buf, 0);
        }
        catch
        {
            return null;
        }
    }

    private static void SetProcessSecurityDescriptor(IntPtr processHandle, RawSecurityDescriptor sd)
    {
        byte[] buf = new byte[sd.BinaryLength];
        sd.GetBinaryForm(buf, 0);
        
        if (!SetKernelObjectSecurity(processHandle, DACL_SECURITY_INFORMATION, buf))
        {
            int error = Marshal.GetLastWin32Error();
            throw new System.ComponentModel.Win32Exception(error);
        }
    }
}

