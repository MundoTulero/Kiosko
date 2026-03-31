
import pool from '../src/db.js';

async function run() {
  try {
    // 1. Create table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS sessions_log (
        id               BIGINT UNSIGNED NOT NULL,
        user_id          BIGINT UNSIGNED NOT NULL,
        device_id        BIGINT UNSIGNED NOT NULL,
        session_start    DATETIME NOT NULL,
        session_end      DATETIME NULL,
        duration_seconds INT UNSIGNED NULL,
        end_reason       VARCHAR(32) NOT NULL DEFAULT 'UNKNOWN',
        original_created_at DATETIME NOT NULL,
        original_updated_at DATETIME NOT NULL,
        archived_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id)
      ) ENGINE=InnoDB;
    `);
    console.log('Table sessions_log created/verified.');

    // 2. Drop trigger if exists
    await pool.query('DROP TRIGGER IF EXISTS trg_sessions_before_delete');
    console.log('Old trigger dropped.');

    // 3. Create trigger
    await pool.query(`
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
      END
    `);
    console.log('Trigger trg_sessions_before_delete created.');

    console.log('Migration completed successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

run();
