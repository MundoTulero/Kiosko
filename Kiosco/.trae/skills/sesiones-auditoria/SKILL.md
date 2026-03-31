---
name: "sesiones-auditoria"
description: "Gestiona sesiones, heartbeats y auditoría de lanzamientos. Invoca al implementar registro de tiempo y auditoría."
---

# Sesiones y Auditoría

## Objetivo
Registrar inicio/fin/duración de sesiones por usuario y equipo, guardar heartbeats y auditar intentos de apertura de apps.

## Cuándo usar
- Al instrumentar tiempo de conexión
- Al cerrar sesiones huérfanas
- Al registrar intentos permitidos/denegados

## Pasos
1. ISessionService: StartSession, Heartbeat, EndSession
2. IAuditService: RecordAppLaunch(allowed/denied, decision_src)
3. Timer (DispatcherTimer) para heartbeats cada N minutos
4. Manejar eventos de ventana y del sistema (shutdown/restart)

## Salidas
- Servicios implementados y repos con tablas sessions, session_heartbeats y app_launch_audit
