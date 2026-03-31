# Changelog

Todos los cambios notables en este proyecto serán documentados en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/),
y este proyecto adhiere a [Semantic Versioning](https://semver.org/lang/es/).

## [1.0.6] - 2026-01-26

### Agregado
- Sistema de auditoría completo para lanzamiento de aplicaciones
- Registro de sesiones con heartbeats
- Integración con servidor de monitoreo vía Socket.IO
- Instalador con Inno Setup que configura base de datos
- Soporte para WebView2 en la interfaz

### Cambiado
- Migración a .NET 8
- Mejoras en el sistema de logging con Serilog
- Optimización de consultas a base de datos con Dapper

### Corregido
- Problemas de sincronización en heartbeats
- Fugas de memoria en el hook de teclado
- Errores de conexión a base de datos en reintentos

## [1.0.0] - [Fecha inicial]

### Agregado
- Versión inicial del sistema
- Control de acceso basado en roles
- Interfaz WPF en modo kiosco
- Restricciones de teclado (Alt+Tab, Win, etc.)
- Gestión de usuarios de dominio y locales
- Catálogo de aplicaciones permitidas
- Sistema de excepciones por usuario
- Base de datos MariaDB con esquema completo
- Scripts de compilación y publicación
- Arquitectura en capas (Domain, Application, Infrastructure, UI)

## Tipos de Cambios

- `Agregado` para funcionalidades nuevas
- `Cambiado` para cambios en funcionalidades existentes
- `Obsoleto` para funcionalidades que serán removidas
- `Removido` para funcionalidades removidas
- `Corregido` para corrección de bugs
- `Seguridad` para vulnerabilidades corregidas
