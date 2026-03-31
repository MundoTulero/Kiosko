---
name: "autostart-windows"
description: "Configura inicio automático con Registro o Task Scheduler. Invoca al requerir que la app arranque al logon."
---

# Auto-start Windows (Registro / Task Scheduler)

## Objetivo
Iniciar la app kiosko automáticamente al inicio de sesión del usuario (local o de dominio) sin usar GPO.

## Cuándo usar
- Cuando se quiere que el agente arranque con Windows
- Al desplegar en equipos administrados localmente

## Opciones
1. Registro (HKCU\Software\Microsoft\Windows\CurrentVersion\Run)
   - Clave string: "KioscoAgent" → ruta del .exe
2. Task Scheduler
   - Trigger: At logon (any user)
   - Acción: iniciar app
   - Ejecutar con privilegios suficientes

## Salidas
- Pasos e instrucciones para crear la entrada de Run o tarea programada
