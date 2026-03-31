-- --------------------------------------------------------
-- Host:                         127.0.0.1
-- Versión del servidor:         12.2.1-MariaDB - MariaDB Server
-- SO del servidor:              Win64
-- HeidiSQL Versión:             12.11.0.7065
-- --------------------------------------------------------

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET NAMES utf8 */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;


-- Volcando estructura de base de datos para kiosk_control
CREATE DATABASE IF NOT EXISTS `kiosk_control` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */;
USE `kiosk_control`;

-- Volcando estructura para tabla kiosk_control.apps
CREATE TABLE IF NOT EXISTS `apps` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(128) NOT NULL,
  `exe_path` varchar(512) NOT NULL,
  `args_default` varchar(512) DEFAULT NULL,
  `working_dir` varchar(512) DEFAULT NULL,
  `icon_path` varchar(512) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_apps_exe` (`exe_path`),
  KEY `idx_apps_active` (`is_active`)
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.apps: ~13 rows (aproximadamente)
INSERT INTO `apps` (`id`, `name`, `exe_path`, `args_default`, `working_dir`, `icon_path`, `is_active`, `created_at`, `updated_at`) VALUES
	(1, 'Google Chrome', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', NULL, NULL, 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0e/Google_Chrome_icon_%28March_2011%29.svg/250px-Google_Chrome_icon_%28March_2011%29.svg.png', 1, '2026-02-13 18:49:31', '2026-02-21 15:26:11'),
	(3, 'Movistar', 'C:\\OCM\\Quimera\\OCMAgent.exe', NULL, NULL, 'https://www.ocmsoft.com/img/imagenes/ocm-contac-center-logo.svg', 1, '2026-02-16 17:39:58', '2026-02-21 15:24:12'),
	(4, 'Edge', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', NULL, NULL, 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/98/Microsoft_Edge_logo_%282019%29.svg/250px-Microsoft_Edge_logo_%282019%29.svg.png', 1, '2026-02-18 23:19:05', '2026-02-21 15:24:58'),
	(5, 'Notas', 'C:\\Windows\\system32\\notepad.exe', NULL, NULL, 'https://upload.wikimedia.org/wikipedia/commons/c/c9/Windows_Notepad_icon.png', 1, '2026-02-20 17:06:09', '2026-02-26 12:24:06'),
	(6, 'Genesis', 'C:\\Program Files (x86)\\GCTI\\Workspace Desktop Edition\\InteractionWorkspace.exe', NULL, NULL, 'C:\\Program Files (x86)\\GCTI\\Workspace Desktop Edition\\icon', 1, '2026-02-20 17:10:56', '2026-02-20 17:10:56'),
	(7, 'OCM Tigo', 'C:\\OCM\\Cerbero\\OCMAgent.exe', NULL, NULL, 'https://www.ocmsoft.com/img/imagenes/ocm-contac-center-logo.svg', 1, '2026-02-21 15:24:03', '2026-02-21 15:24:03'),
	(8, 'Beacces', 'C:\\Be Access\\Be Access.appref-ms', NULL, NULL, 'C:\\Be Access', 1, '2026-02-24 11:24:57', '2026-02-24 11:29:39'),
	(9, 'coloso', '\\\\coloso\\BECALL\\Tecnologia\\Tecnologia\\Tecnicos', NULL, NULL, 'https://winaero.com/blog/wp-content/uploads/2018/12/file-explorer-folder-libraries-icon-18298.png', 1, '2026-02-24 11:41:10', '2026-02-25 12:54:04'),
	(10, 'Calculadora', 'C:\\Windows\\System32\\calc.exe', NULL, NULL, 'https://upload.wikimedia.org/wikipedia/commons/5/55/Windows_Calculator_icon.png', 1, '2026-02-25 09:25:06', '2026-02-25 09:25:06'),
	(11, 'OCM ENTEL', 'C:\\OCM\\Basilisco\\OCMAgent.exe', NULL, NULL, 'https://www.ocmsoft.com/img/imagenes/ocm-contac-center-logo.svg', 1, '2026-02-25 13:07:31', '2026-02-25 13:07:46'),
	(12, 'VPN', 'C:\\Program Files\\Fortinet\\FortiClient\\FortiClient.exe', NULL, NULL, 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/4a/a0/a7/4aa0a73f-bf0a-c031-0882-04aa5e325295/AppIcon-0-0-1x_U007emarketing-0-7-0-85-220.png/1200x630wa.jpg', 1, '2026-02-26 08:52:50', '2026-02-26 08:52:50'),
	(13, 'Mesa de ayuda', 'https://behelp.becallcolombia.com:12443/requests', NULL, NULL, 'https://behelp.becallcolombia.com:12443/requests', 1, '2026-02-26 10:54:45', '2026-02-26 10:54:45'),
	(14, 'BeControl', 'https://apps.becallcolombia.com:8082/becontrol/', NULL, NULL, 'https://apps.becallcolombia.com:8082/becontrol/', 1, '2026-02-26 11:18:21', '2026-02-26 11:18:21'),
	(15, 'ZScaler', 'C:\\Program Files\\Zscaler\\ZSATray\\ZSATray.exe', NULL, NULL, 'https://avatars.githubusercontent.com/u/1709408?s=280&v=4', 1, '2026-02-26 13:05:33', '2026-02-26 13:05:33');

-- Volcando estructura para tabla kiosk_control.app_launch_audit
CREATE TABLE IF NOT EXISTS `app_launch_audit` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `session_id` bigint(20) unsigned DEFAULT NULL,
  `user_id` bigint(20) unsigned NOT NULL,
  `device_id` bigint(20) unsigned NOT NULL,
  `app_id` bigint(20) unsigned NOT NULL,
  `requested_at` datetime NOT NULL DEFAULT current_timestamp(),
  `allowed` tinyint(1) NOT NULL,
  `decision_src` enum('USER_EXCEPTION','ROLE','DEFAULT_DENY') NOT NULL DEFAULT 'DEFAULT_DENY',
  `message` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_audit_user_time` (`user_id`,`requested_at`),
  KEY `idx_audit_device_time` (`device_id`,`requested_at`),
  KEY `fk_audit_session` (`session_id`),
  KEY `fk_audit_app` (`app_id`),
  CONSTRAINT `fk_audit_app` FOREIGN KEY (`app_id`) REFERENCES `apps` (`id`),
  CONSTRAINT `fk_audit_device` FOREIGN KEY (`device_id`) REFERENCES `devices` (`id`),
  CONSTRAINT `fk_audit_session` FOREIGN KEY (`session_id`) REFERENCES `sessions` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_audit_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.app_launch_audit: ~0 rows (aproximadamente)

-- Volcando estructura para tabla kiosk_control.campaigns
CREATE TABLE IF NOT EXISTS `campaigns` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(128) NOT NULL,
  `server_id` bigint(20) unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_campaigns_name_server` (`name`,`server_id`),
  KEY `fk_campaigns_server` (`server_id`),
  CONSTRAINT `fk_campaigns_server` FOREIGN KEY (`server_id`) REFERENCES `servers` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.campaigns: ~9 rows (aproximadamente)
INSERT INTO `campaigns` (`id`, `name`, `server_id`, `created_at`) VALUES
	(1, 'Entel', 1, '2026-02-16 17:35:00'),
	(2, 'ETB', 1, '2026-02-16 17:35:00'),
	(3, 'Tigo Movi', 2, '2026-02-16 17:35:00'),
	(4, 'Tigo Home', 3, '2026-02-16 17:35:00'),
	(5, 'Movistar', 4, '2026-02-16 17:35:00'),
	(6, 'Claro', 5, '2026-02-16 17:35:01'),
	(7, 'Emais', 6, '2026-02-16 17:35:01'),
	(8, 'Jazztel', 6, '2026-02-16 17:35:01'),
	(9, 'Repsol', 7, '2026-02-16 17:35:01');

-- Volcando estructura para tabla kiosk_control.devices
CREATE TABLE IF NOT EXISTS `devices` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `hostname` varchar(128) NOT NULL,
  `serial_number` varchar(128) DEFAULT NULL,
  `domain_name` varchar(128) DEFAULT NULL,
  `ip_address` varchar(64) DEFAULT NULL,
  `mac_address` varchar(64) DEFAULT NULL,
  `os_version` varchar(128) DEFAULT NULL,
  `agent_version` varchar(32) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `last_seen_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_devices_hostname` (`hostname`),
  UNIQUE KEY `uq_devices_serial` (`serial_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.devices: ~0 rows (aproximadamente)

-- Volcando estructura para tabla kiosk_control.portal_app_projects
CREATE TABLE IF NOT EXISTS `portal_app_projects` (
  `app_id` bigint(20) unsigned NOT NULL,
  `project_id` bigint(20) unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`app_id`,`project_id`),
  KEY `idx_app_projects_project` (`project_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.portal_app_projects: ~31 rows (aproximadamente)
INSERT INTO `portal_app_projects` (`app_id`, `project_id`, `created_at`) VALUES
	(1, 1, '2026-02-20 18:03:36'),
	(1, 2, '2026-02-20 18:03:36'),
	(1, 3, '2026-02-20 18:03:36'),
	(1, 4, '2026-02-20 18:03:36'),
	(1, 5, '2026-02-20 18:03:36'),
	(3, 2, '2026-02-20 18:03:42'),
	(3, 5, '2026-02-20 18:03:42'),
	(4, 1, '2026-02-25 13:05:42'),
	(4, 2, '2026-02-25 13:05:42'),
	(4, 3, '2026-02-25 13:05:42'),
	(4, 4, '2026-02-25 13:05:42'),
	(4, 5, '2026-02-25 13:05:42'),
	(5, 1, '2026-02-26 10:29:56'),
	(5, 2, '2026-02-26 10:29:56'),
	(5, 5, '2026-02-26 10:29:56'),
	(6, 2, '2026-02-20 18:03:31'),
	(6, 5, '2026-02-20 18:03:31'),
	(7, 3, '2026-02-23 15:02:39'),
	(8, 1, '2026-02-25 13:05:12'),
	(8, 2, '2026-02-25 13:05:12'),
	(8, 3, '2026-02-25 13:05:12'),
	(8, 4, '2026-02-25 13:05:12'),
	(9, 5, '2026-02-25 13:05:36'),
	(10, 1, '2026-02-25 13:05:17'),
	(10, 2, '2026-02-25 13:05:17'),
	(10, 3, '2026-02-25 13:05:17'),
	(10, 4, '2026-02-25 13:05:17'),
	(11, 1, '2026-02-26 12:17:58'),
	(12, 1, '2026-02-26 08:53:06'),
	(12, 2, '2026-02-26 08:53:06'),
	(12, 3, '2026-02-26 08:53:06'),
	(12, 4, '2026-02-26 08:53:06'),
	(13, 1, '2026-02-26 10:55:16'),
	(14, 1, '2026-02-26 11:18:27'),
	(15, 1, '2026-02-26 13:05:37');

-- Volcando estructura para tabla kiosk_control.portal_areas
CREATE TABLE IF NOT EXISTS `portal_areas` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(128) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `manager` varchar(128) DEFAULT NULL,
  `employee_count` int(11) NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_portal_areas_name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.portal_areas: ~2 rows (aproximadamente)
INSERT INTO `portal_areas` (`id`, `name`, `description`, `manager`, `employee_count`, `is_active`, `created_at`, `updated_at`) VALUES
	(1, 'Helpdesk', NULL, 'Diego Carvajal', 0, 1, '2026-02-18 19:37:45', '2026-02-18 19:37:45'),
	(2, 'Operaciones', NULL, 'Dalia Giraldo', 0, 1, '2026-02-18 19:38:44', '2026-02-18 19:38:44');

-- Volcando estructura para tabla kiosk_control.portal_password_history
CREATE TABLE IF NOT EXISTS `portal_password_history` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_password_history_user` (`user_id`),
  CONSTRAINT `fk_password_history_user` FOREIGN KEY (`user_id`) REFERENCES `portal_users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.portal_password_history: ~0 rows (aproximadamente)

-- Volcando estructura para tabla kiosk_control.portal_projects
CREATE TABLE IF NOT EXISTS `portal_projects` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(128) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `area_id` bigint(20) unsigned NOT NULL,
  `status` enum('Active','Planned','Archived') NOT NULL DEFAULT 'Active',
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_portal_projects_area` (`area_id`),
  CONSTRAINT `fk_portal_projects_area` FOREIGN KEY (`area_id`) REFERENCES `portal_areas` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.portal_projects: ~4 rows (aproximadamente)
INSERT INTO `portal_projects` (`id`, `name`, `description`, `area_id`, `status`, `is_active`, `created_at`, `updated_at`) VALUES
	(1, 'Entel Pereira', NULL, 2, 'Active', 1, '2026-02-18 19:39:28', '2026-02-18 19:39:28'),
	(2, 'Movistar Pereira', NULL, 2, 'Active', 1, '2026-02-18 19:39:37', '2026-02-18 19:39:37'),
	(3, 'Tigo Movil Pereira', NULL, 2, 'Active', 1, '2026-02-18 19:39:50', '2026-02-18 19:39:50'),
	(4, 'Tigo Home', NULL, 2, 'Active', 1, '2026-02-18 19:40:09', '2026-02-18 19:40:09'),
	(5, 'Tecnico en sistemas', NULL, 1, 'Active', 1, '2026-02-18 20:22:58', '2026-02-18 20:22:58');

-- Volcando estructura para tabla kiosk_control.portal_roles
CREATE TABLE IF NOT EXISTS `portal_roles` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(64) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_portal_roles_name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.portal_roles: ~4 rows (aproximadamente)
INSERT INTO `portal_roles` (`id`, `name`, `description`, `created_at`) VALUES
	(1, 'ADMIN', 'Acceso completo', '2026-02-18 12:34:09'),
	(2, 'MANAGER', 'Gestión', '2026-02-18 12:34:09'),
	(3, 'AGENT', 'Operativo', '2026-02-18 12:34:09'),
	(4, 'USUARIOS', 'Crear usuarios', '2026-02-25 13:31:59');

-- Volcando estructura para tabla kiosk_control.portal_role_pages
CREATE TABLE IF NOT EXISTS `portal_role_pages` (
  `role_id` bigint(20) unsigned NOT NULL,
  `page_key` varchar(64) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`role_id`,`page_key`),
  CONSTRAINT `fk_role_pages_role` FOREIGN KEY (`role_id`) REFERENCES `portal_roles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.portal_role_pages: ~24 rows (aproximadamente)
INSERT INTO `portal_role_pages` (`role_id`, `page_key`, `created_at`) VALUES
	(1, 'access', '2026-02-18 14:25:10'),
	(1, 'analytics', '2026-02-18 14:25:10'),
	(1, 'apps', '2026-02-18 14:25:10'),
	(1, 'dashboard', '2026-02-18 14:25:10'),
	(1, 'logs', '2026-02-18 14:25:10'),
	(1, 'monitoring', '2026-02-18 14:25:10'),
	(1, 'profile', '2026-02-18 14:25:10'),
	(1, 'roles', '2026-02-18 16:20:49'),
	(1, 'structure', '2026-02-18 14:25:10'),
	(1, 'users', '2026-02-18 14:25:10'),
	(2, 'access', '2026-02-25 13:44:34'),
	(2, 'analytics', '2026-02-25 13:44:34'),
	(2, 'apps', '2026-02-25 13:44:34'),
	(2, 'dashboard', '2026-02-25 13:44:34'),
	(2, 'logs', '2026-02-25 13:44:34'),
	(2, 'monitoring', '2026-02-25 13:44:34'),
	(2, 'profile', '2026-02-25 13:44:34'),
	(2, 'roles', '2026-02-25 13:44:34'),
	(2, 'structure', '2026-02-25 13:44:34'),
	(2, 'users', '2026-02-25 13:44:34'),
	(3, 'dashboard', '2026-02-25 13:29:11'),
	(3, 'monitoring', '2026-02-25 13:29:11'),
	(3, 'profile', '2026-02-25 13:29:11'),
	(4, 'users', '2026-02-25 13:32:09');

-- Volcando estructura para tabla kiosk_control.portal_sessions
CREATE TABLE IF NOT EXISTS `portal_sessions` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL,
  `token_hash` char(64) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `expires_at` datetime NOT NULL,
  `revoked_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_portal_sessions_token` (`token_hash`),
  KEY `idx_portal_sessions_user` (`user_id`,`created_at`),
  CONSTRAINT `fk_portal_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `portal_users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.portal_sessions: ~0 rows (aproximadamente)

-- Volcando estructura para tabla kiosk_control.portal_users
CREATE TABLE IF NOT EXISTS `portal_users` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `email` varchar(191) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `full_name` varchar(191) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `area_id` bigint(20) unsigned DEFAULT NULL,
  `project_id` bigint(20) unsigned DEFAULT NULL,
  `document_id` varchar(64) DEFAULT NULL,
  `password_changed_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_portal_users_email` (`email`),
  KEY `fk_portal_users_area` (`area_id`),
  KEY `fk_portal_users_project` (`project_id`),
  CONSTRAINT `fk_portal_users_area` FOREIGN KEY (`area_id`) REFERENCES `portal_areas` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_portal_users_project` FOREIGN KEY (`project_id`) REFERENCES `portal_projects` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.portal_users: ~6 rows (aproximadamente)
INSERT INTO `portal_users` (`id`, `email`, `password_hash`, `full_name`, `is_active`, `created_at`, `updated_at`, `area_id`, `project_id`, `document_id`, `password_changed_at`) VALUES
	(1, 'admin@becall.local', '$argon2id$v=19$m=65536,t=3,p=4$jv+RMI3u3UfKKd3Re/jOOQ$sV6oDDMCqymHo6a+UB15EJnkHVmO1zgDBntkjC4J/WA', 'Administrador del Portal', 1, '2026-02-18 13:10:21', '2026-02-23 13:27:57', 1, NULL, '23131', '2026-02-23 13:27:57'),
	(2, 'diego.carvajal@becallgroup.com', '$argon2id$v=19$m=65536,t=3,p=4$29jA69OZ90DVcc/5+6pq1g$BioAoizAdMxjvqPkzOA+4uF/m38psVFuGMRuwF7HkXM', 'Diego Carvajal', 1, '2026-02-18 13:29:09', '2026-02-21 18:22:32', 1, 5, '4682122', '2026-02-23 12:39:21'),
	(3, 'maria.eucaris@becallgroup.com', '$argon2id$v=19$m=65536,t=3,p=4$8wN9/OKS0gCS5K+8ZCwr9g$TtnlyCQ6Fdyr11w5BnYoSSv4XzXJgzi0Q7JCgZV3Y/A', 'Maria Eucaris', 1, '2026-02-18 20:25:57', '2026-02-25 13:28:09', 2, 2, '11322', '2026-02-25 13:28:09'),
	(4, 'juan.ceballos@becallgroup.es', '$argon2id$v=19$m=65536,t=3,p=4$15YUj8QZQpUp+ObpK5mruw$bZ3HHwluLQQI138FFgGSFTxDl9gs36+rO2qtC7GIo2k', 'Juan camilo ceballos', 1, '2026-02-18 23:14:32', '2026-02-23 14:59:25', 2, 2, '1094975206', '2026-01-23 14:59:25'),
	(5, 'Tecnologia', '$argon2id$v=19$m=65536,t=3,p=4$Q1+pRDcsCRRLzeRjzhkKRA$Dcwj9FHniJrIQDwPhmS3+0a4ti4bj4BTYqnrJBUUQ+w', 'Tecnologia', 1, '2026-02-20 18:03:07', '2026-02-20 18:03:07', 1, 5, 'Tecnologia', '2026-02-23 12:39:21'),
	(6, 'brayan.amezquita@becallgroup.com', '$argon2id$v=19$m=65536,t=3,p=4$WOfZqIzPToFRKfdtaNYR5g$6J92OFez3Z6+irYlPAP7OHezUGqCeQ7CsIgbxWR/+P8', 'Brayan Amezquita', 1, '2026-02-26 10:29:29', '2026-02-26 10:29:29', 2, 1, '1006538126', '2026-02-26 10:29:29');

-- Volcando estructura para tabla kiosk_control.portal_user_roles
CREATE TABLE IF NOT EXISTS `portal_user_roles` (
  `user_id` bigint(20) unsigned NOT NULL,
  `role_id` bigint(20) unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`user_id`,`role_id`),
  KEY `fk_portal_user_roles_role` (`role_id`),
  CONSTRAINT `fk_portal_user_roles_role` FOREIGN KEY (`role_id`) REFERENCES `portal_roles` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_portal_user_roles_user` FOREIGN KEY (`user_id`) REFERENCES `portal_users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.portal_user_roles: ~5 rows (aproximadamente)
INSERT INTO `portal_user_roles` (`user_id`, `role_id`, `created_at`) VALUES
	(1, 1, '2026-02-18 21:29:35'),
	(2, 2, '2026-02-21 18:22:32'),
	(3, 3, '2026-02-26 08:03:41'),
	(4, 3, '2026-02-23 15:02:17'),
	(5, 1, '2026-02-20 18:03:07'),
	(6, 3, '2026-02-26 10:29:29');

-- Volcando estructura para tabla kiosk_control.portal_user_status_changes
CREATE TABLE IF NOT EXISTS `portal_user_status_changes` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `portal_user_id` bigint(20) unsigned NOT NULL,
  `status_code` enum('online','offline','break','meeting','ready','lunch','bath','training') NOT NULL DEFAULT 'online',
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_status_changes_user_time` (`portal_user_id`,`created_at`),
  CONSTRAINT `fk_status_changes_portal_user` FOREIGN KEY (`portal_user_id`) REFERENCES `portal_users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.portal_user_status_changes: ~0 rows (aproximadamente)

-- Volcando estructura para tabla kiosk_control.roles
CREATE TABLE IF NOT EXISTS `roles` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(64) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_roles_name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.roles: ~9 rows (aproximadamente)
INSERT INTO `roles` (`id`, `name`, `description`, `is_active`, `created_at`, `updated_at`) VALUES
	(1, 'DEFAULT_DENY', 'Rol base sin permisos (deny by default)', 1, '2026-01-26 19:11:05', '2026-01-26 19:11:05'),
	(2, 'OPERADOR', 'Acceso a apps operativas', 1, '2026-01-26 19:11:05', '2026-01-26 19:11:05'),
	(3, 'ADMIN_APP', 'Administra el kiosko (no el PC)', 1, '2026-01-26 19:11:05', '2026-01-26 19:11:05'),
	(4, 'ADMINISTRADOR', 'Control total', 1, '2026-02-13 18:49:31', '2026-02-13 18:49:31'),
	(5, 'AGENTE', 'Perfil base (acceso limitado)', 1, '2026-02-13 18:49:31', '2026-02-13 18:49:31'),
	(6, 'SUPERVISOR', 'Supervisión', 1, '2026-02-13 18:49:31', '2026-02-13 18:49:31'),
	(7, 'COORDINADOR', 'Coordinación', 1, '2026-02-13 18:49:31', '2026-02-13 18:49:31'),
	(8, 'GTR', 'Perfil GTR', 1, '2026-02-13 18:49:31', '2026-02-13 18:49:31'),
	(9, 'CALIDAD', 'Calidad', 1, '2026-02-13 18:49:31', '2026-02-13 18:49:31');

-- Volcando estructura para tabla kiosk_control.role_apps
CREATE TABLE IF NOT EXISTS `role_apps` (
  `role_id` bigint(20) unsigned NOT NULL,
  `app_id` bigint(20) unsigned NOT NULL,
  `can_launch` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`role_id`,`app_id`),
  KEY `fk_role_apps_app` (`app_id`),
  CONSTRAINT `fk_role_apps_app` FOREIGN KEY (`app_id`) REFERENCES `apps` (`id`),
  CONSTRAINT `fk_role_apps_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.role_apps: ~0 rows (aproximadamente)
INSERT INTO `role_apps` (`role_id`, `app_id`, `can_launch`, `created_at`) VALUES
	(5, 1, 1, '2026-02-13 18:49:31');

-- Volcando estructura para tabla kiosk_control.servers
CREATE TABLE IF NOT EXISTS `servers` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(64) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_servers_name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.servers: ~8 rows (aproximadamente)
INSERT INTO `servers` (`id`, `name`, `created_at`) VALUES
	(1, 'Basilisco', '2026-02-16 17:35:00'),
	(2, 'Cerbero', '2026-02-16 17:35:00'),
	(3, 'Hidra', '2026-02-16 17:35:00'),
	(4, 'Quimera', '2026-02-16 17:35:00'),
	(5, 'Fenix', '2026-02-16 17:35:00'),
	(6, 'España', '2026-02-16 17:35:00'),
	(7, 'EspañaCol', '2026-02-16 17:35:00'),
	(8, 'Centauro', '2026-02-16 17:35:00');

-- Volcando estructura para tabla kiosk_control.sessions
CREATE TABLE IF NOT EXISTS `sessions` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL,
  `device_id` bigint(20) unsigned NOT NULL,
  `session_start` datetime NOT NULL,
  `session_end` datetime DEFAULT NULL,
  `duration_seconds` int(10) unsigned DEFAULT NULL,
  `end_reason` varchar(64) NOT NULL DEFAULT 'UNKNOWN',
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_sessions_user_date` (`user_id`,`session_start`),
  KEY `idx_sessions_device_date` (`device_id`,`session_start`),
  CONSTRAINT `fk_sessions_device` FOREIGN KEY (`device_id`) REFERENCES `devices` (`id`),
  CONSTRAINT `fk_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.sessions: ~0 rows (aproximadamente)

-- Volcando estructura para tabla kiosk_control.sessions_log
CREATE TABLE IF NOT EXISTS `sessions_log` (
  `log_id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `id` bigint(20) unsigned NOT NULL,
  `user_id` bigint(20) unsigned NOT NULL,
  `device_id` bigint(20) unsigned NOT NULL,
  `session_start` datetime NOT NULL,
  `session_end` datetime DEFAULT NULL,
  `duration_seconds` int(10) unsigned DEFAULT NULL,
  `end_reason` varchar(32) NOT NULL DEFAULT 'UNKNOWN',
  `original_created_at` datetime NOT NULL,
  `original_updated_at` datetime NOT NULL,
  `archived_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`log_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.sessions_log: ~0 rows (aproximadamente)

-- Volcando estructura para tabla kiosk_control.session_heartbeats
CREATE TABLE IF NOT EXISTS `session_heartbeats` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `session_id` bigint(20) unsigned NOT NULL,
  `beat_at` datetime NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_heartbeats_session_time` (`session_id`,`beat_at`),
  CONSTRAINT `fk_heartbeats_session` FOREIGN KEY (`session_id`) REFERENCES `sessions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.session_heartbeats: ~0 rows (aproximadamente)

-- Volcando estructura para tabla kiosk_control.users
CREATE TABLE IF NOT EXISTS `users` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `username` varchar(128) NOT NULL,
  `domain_name` varchar(128) DEFAULT NULL,
  `display_name` varchar(256) DEFAULT NULL,
  `windows_sid` varchar(128) DEFAULT NULL,
  `user_type` enum('DOMAIN','LOCAL') NOT NULL,
  `status` enum('PENDING','ACTIVE','BLOCKED') NOT NULL DEFAULT 'PENDING',
  `last_login_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `campaign_id` bigint(20) unsigned DEFAULT NULL,
  `portal_project_id` bigint(20) unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_domain_username` (`domain_name`,`username`),
  KEY `idx_users_status` (`status`),
  KEY `fk_users_campaign` (`campaign_id`),
  CONSTRAINT `fk_users_campaign` FOREIGN KEY (`campaign_id`) REFERENCES `campaigns` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.users: ~0 rows (aproximadamente)

-- Volcando estructura para tabla kiosk_control.user_apps
CREATE TABLE IF NOT EXISTS `user_apps` (
  `user_id` bigint(20) unsigned NOT NULL,
  `app_id` bigint(20) unsigned NOT NULL,
  `policy` enum('ALLOW','DENY') NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`user_id`,`app_id`),
  KEY `fk_user_apps_app` (`app_id`),
  CONSTRAINT `fk_user_apps_app` FOREIGN KEY (`app_id`) REFERENCES `apps` (`id`),
  CONSTRAINT `fk_user_apps_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.user_apps: ~0 rows (aproximadamente)
INSERT INTO `user_apps` (`user_id`, `app_id`, `policy`, `created_at`) VALUES
	(6, 1, 'ALLOW', '2026-02-18 18:17:21');

-- Volcando estructura para tabla kiosk_control.user_roles
CREATE TABLE IF NOT EXISTS `user_roles` (
  `user_id` bigint(20) unsigned NOT NULL,
  `role_id` bigint(20) unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`user_id`,`role_id`),
  KEY `fk_user_roles_role` (`role_id`),
  CONSTRAINT `fk_user_roles_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`),
  CONSTRAINT `fk_user_roles_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.user_roles: ~7 rows (aproximadamente)
INSERT INTO `user_roles` (`user_id`, `role_id`, `created_at`) VALUES
	(1, 5, '2026-02-23 14:13:16'),
	(2, 5, '2026-02-25 09:19:33'),
	(3, 5, '2026-02-13 20:46:10'),
	(4, 5, '2026-02-13 21:02:32'),
	(5, 5, '2026-02-16 16:43:31'),
	(6, 5, '2026-02-17 20:11:19'),
	(7, 5, '2026-02-19 14:05:53'),
	(8, 5, '2026-02-20 18:08:19'),
	(9, 5, '2026-02-20 19:41:29');

-- Volcando estructura para tabla kiosk_control.user_time_logs
CREATE TABLE IF NOT EXISTS `user_time_logs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL,
  `status_code` varchar(64) NOT NULL DEFAULT 'READY',
  `start_time` datetime NOT NULL DEFAULT current_timestamp(),
  `end_time` datetime DEFAULT NULL,
  `duration_seconds` int(10) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_timelogs_user_date` (`user_id`,`start_time`),
  CONSTRAINT `fk_timelogs_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla kiosk_control.user_time_logs: ~0 rows (aproximadamente)

-- Volcando estructura para vista kiosk_control.v_daily_user_time
-- Creando tabla temporal para superar errores de dependencia de VIEW
CREATE TABLE `v_daily_user_time` (
	`user_id` BIGINT(20) UNSIGNED NOT NULL,
	`full_user` VARCHAR(1) NULL COLLATE 'utf8mb4_unicode_ci',
	`day` DATE NULL,
	`total_seconds` DECIMAL(32,0) NULL,
	`total_minutes` DECIMAL(35,2) NULL,
	`total_hours` DECIMAL(35,2) NULL
);

-- Volcando estructura para disparador kiosk_control.trg_sessions_before_delete
SET @OLDTMP_SQL_MODE=@@SQL_MODE, SQL_MODE='IGNORE_SPACE,STRICT_TRANS_TABLES,ERROR_FOR_DIVISION_BY_ZERO,NO_AUTO_CREATE_USER,NO_ENGINE_SUBSTITUTION';
DELIMITER //
CREATE TRIGGER trg_sessions_before_delete
      BEFORE DELETE ON sessions
      FOR EACH ROW
      BEGIN
        INSERT INTO sessions_log (
          id, user_id, device_id, session_start, session_end, 
          duration_seconds, end_reason, original_created_at, original_updated_at
        ) VALUES (
          OLD.id, OLD.user_id, OLD.device_id, OLD.session_start, NOW(), 
          GREATEST(0, TIMESTAMPDIFF(SECOND, OLD.session_start, NOW())), 
          'FORCE_KILLED', OLD.created_at, OLD.updated_at
        );
      END//
DELIMITER ;
SET SQL_MODE=@OLDTMP_SQL_MODE;

-- Eliminando tabla temporal y crear estructura final de VIEW
DROP TABLE IF EXISTS `v_daily_user_time`;
CREATE ALGORITHM=UNDEFINED SQL SECURITY DEFINER VIEW `v_daily_user_time` AS SELECT
  u.id AS user_id,
  CONCAT(COALESCE(u.domain_name,''), CASE WHEN u.domain_name IS NULL OR u.domain_name='' THEN '' ELSE '\\' END, u.username) AS full_user,
  DATE(s.session_start) AS day,
  SUM(COALESCE(s.duration_seconds, 0)) AS total_seconds,
  ROUND(SUM(COALESCE(s.duration_seconds, 0)) / 60, 2) AS total_minutes,
  ROUND(SUM(COALESCE(s.duration_seconds, 0)) / 3600, 2) AS total_hours
FROM sessions s
JOIN users u ON u.id = s.user_id
GROUP BY u.id, DATE(s.session_start) 
;

/*!40103 SET TIME_ZONE=IFNULL(@OLD_TIME_ZONE, 'system') */;
/*!40101 SET SQL_MODE=IFNULL(@OLD_SQL_MODE, '') */;
/*!40014 SET FOREIGN_KEY_CHECKS=IFNULL(@OLD_FOREIGN_KEY_CHECKS, 1) */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40111 SET SQL_NOTES=IFNULL(@OLD_SQL_NOTES, 1) */;
