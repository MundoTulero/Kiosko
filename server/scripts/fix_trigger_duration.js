
import pool from '../src/db.js';

async function run() {
  try {
    console.log('--- Fixing Session Trigger ---');

    // 1. Drop old trigger
    await pool.query('DROP TRIGGER IF EXISTS trg_sessions_before_delete');
    console.log('Old trigger dropped.');

    // 2. Create new trigger with GREATEST(0, ...) check
    // This prevents "Out of range value" error if clocks are out of sync (resulting in negative duration)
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
          GREATEST(0, TIMESTAMPDIFF(SECOND, OLD.session_start, NOW())), 
          'FORCE_KILLED', OLD.created_at, OLD.updated_at
        );
      END
    `);
    console.log('New trigger created successfully with negative duration protection.');

    process.exit(0);
  } catch (err) {
    console.error('Fix failed:', err);
    process.exit(1);
  }
}

run();
