---
name: "generar-instalador-kiosco"
description: "Compila, publica y genera el instalador del agente. Invoca cuando el usuario pida generar el instalador o tras cambios importantes."
---

# Generar Instalador Kiosco

Esta skill automatiza el proceso de compilación, publicación y empaquetado del instalador del Kiosco Agent.

## Prerrequisitos
- .NET 8 SDK instalado.
- Inno Setup 6 instalado en rutas estándar.
- Scripts PowerShell existentes: `compile.ps1` y `build_installer.ps1`.

## Pasos de Ejecución

1. **Limpiar y Compilar**:
   - Ejecuta `compile.ps1` para publicar la aplicación en modo `self-contained` para `win-x64`.
   - Ruta de salida esperada: `c:\Proyects\Kiosco\artifacts\publish\win-x64`

2. **Generar Instalador**:
   - Ejecuta `build_installer.ps1` que invoca `ISCC.exe` con el script `installer\kiosco_agent.iss`.
   - El instalador resultante se ubicará en `c:\Proyects\Kiosco\installer\Output\KioscoAgentSetup.exe`.

## Comandos PowerShell

```powershell
# 1. Compilar y Publicar
powershell -NoProfile -ExecutionPolicy Bypass -File "c:\Proyects\Kiosco\compile.ps1"

# 2. Construir Instalador
powershell -NoProfile -ExecutionPolicy Bypass -File "c:\Proyects\Kiosco\build_installer.ps1"
```

## Verificación
- Confirmar que el archivo `KioscoAgentSetup.exe` existe en `installer\Output` y tiene fecha reciente.
