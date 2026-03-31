---
name: "conexion-mariadb-dapper"
description: "Configura MySqlConnector+Dapper y repos. Invoca al crear acceso a MariaDB o ajustar conexión segura."
---

# Conexión MariaDB con Dapper

## Objetivo
Establecer conexión segura a MariaDB usando MySqlConnector y Dapper, creando repositorios para users, apps, sessions y auditoría.

## Cuándo usar
- Al configurar la conexión de base de datos
- Al crear nuevos repositorios o consultas
- Al migrar credenciales a almacenamiento seguro

## Pasos
1. Añadir paquetes: Dapper, MySqlConnector, Serilog
2. Implementar IDbConnectionFactory con appsettings y variables KIOSK_DB_*
3. Evitar credenciales en código: usar Credential Manager/DPAPI
4. Crear repos: UsersRepository, AppsRepository, SessionsRepository, AuditRepository
5. Probar consultas con claves y únicos del esquema

## Ejemplo de cadena
- Server, Database, UserID, Password, SslMode=Preferred

## Salidas
- Clase MySqlConnectionFactory y repos Dapper funcionales
