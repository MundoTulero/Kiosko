---
name: "wpf-kiosk-restricciones"
description: "Implementa ventana WPF full-screen/top-most y bloqueos básicos. Invoca al construir UI tipo kiosko."
---

# WPF Kiosko y Restricciones

## Objetivo
Crear una UI WPF de pantalla completa, top-most, que limite cierres y combinaciones de teclado comunes.

## Cuándo usar
- Al implementar la ventana principal del kiosko
- Al agregar bloqueo de Alt+Tab, Win, Ctrl+Esc
- Al evaluar límites sin GPO/Assigned Access

## Pasos
1. WindowState=Maximized, WindowStyle=None, Topmost=true
2. Deshabilitar cierre y requerir PIN admin para salir
3. Hook global de teclado (WH_KEYBOARD_LL) con bloqueo de Win/Alt+Tab/Alt+F4/Ctrl+Esc
4. Documentar limitaciones en Windows 10/11

## Salidas
- Ventana WPF lista con launcher y hook de teclado
