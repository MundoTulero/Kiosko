---
name: "arquitectura-kiosco-net"
description: "Diseña arquitectura en capas .NET para kiosko. Invoca al iniciar diseño o definir estructura de solución."
---

# Arquitectura Kiosko .NET

## Objetivo
Definir arquitectura en capas (UI, Aplicación, Dominio, Infraestructura) para la app kiosko Windows (WPF .NET 8/6), con pautas de seguridad, acceso a datos y logging.

## Cuándo usar
- Al comenzar el proyecto o refactor de arquitectura
- Para crear/validar estructura de solución y dependencias
- Antes de añadir nuevas funcionalidades transversales

## Lineamientos
- Capas:
  - Dominio: modelos e interfaces
  - Aplicación: orquestación de casos de uso
  - Infraestructura: Dapper, repos, conexión MariaDB, IO/OS
  - UI: WPF, ventanas, binding y vistas
- Dependencias: UI → Aplicación → Dominio; Infraestructura → Dominio
- Seguridad: deny-by-default; credenciales via Credential Manager/DPAPI
- Logging: Serilog (archivos diarios), evitar datos sensibles

## Estructura recomendada
- src/Kiosco.Domain
- src/Kiosco.Application
- src/Kiosco.Infrastructure
- src/Kiosco.UI

## Salidas
- Proyectos .csproj creados con referencias correctas
- Diagrama lógico (texto) de flujos: identidad, autorización, sesiones, auditoría
