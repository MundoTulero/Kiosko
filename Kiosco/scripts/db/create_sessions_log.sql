
-- Tabla de historial de sesiones eliminadas o finalizadas
CREATE TABLE IF NOT EXISTS sessions_log (
  log_id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id               BIGINT UNSIGNED NOT NULL,
  user_id          BIGINT UNSIGNED NOT NULL,
  device_id        BIGINT UNSIGNED NOT NULL,
  session_start    DATETIME NOT NULL,
  session_end      DATETIME NULL,
  duration_seconds INT UNSIGNED NULL,
  end_reason       VARCHAR(64) NOT NULL DEFAULT 'UNKNOWN',
  original_created_at DATETIME NOT NULL,
  original_updated_at DATETIME NOT NULL,
  archived_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (log_id),
  KEY idx_sessions_log_original_id (id)
) ENGINE=InnoDB;

-- Trigger para guardar sesión antes de eliminarla
DROP TRIGGER IF EXISTS trg_sessions_before_delete;
CREATE TRIGGER trg_sessions_before_delete
BEFORE DELETE ON sessions
FOR EACH ROW
BEGIN
  INSERT INTO sessions_log (
    id, user_id, device_id, session_start, session_end, 
    duration_seconds, end_reason, original_created_at, original_updated_at
  ) VALUES (
    OLD.id, OLD.user_id, OLD.device_id, OLD.session_start, NOW(), 
    TIMESTAMPDIFF(SECOND, OLD.session_start, NOW()), 'FORCE_KILLED', OLD.created_at, OLD.updated_at
  );
END;
