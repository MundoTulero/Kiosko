
import pool from '../src/db.js';

async function testTrigger() {
  try {
    console.log('--- Testing Session Delete Trigger ---');

    // 1. Create a dummy session
    const [res] = await pool.query(`
      INSERT INTO sessions (user_id, device_id, session_start, end_reason)
      VALUES (1, 1, NOW(), 'UNKNOWN')
    `);
    const sessionId = res.insertId;
    console.log(`Created dummy session ID: ${sessionId}`);

    // 2. Try to DELETE it
    console.log(`Deleting session ID: ${sessionId}...`);
    await pool.query('DELETE FROM sessions WHERE id = ?', [sessionId]);
    console.log('Delete command executed successfully.');

    // 3. Verify it is gone from sessions
    const [rows] = await pool.query('SELECT * FROM sessions WHERE id = ?', [sessionId]);
    if (rows.length === 0) {
      console.log('SUCCESS: Session removed from sessions table.');
    } else {
      console.error('FAILURE: Session STILL EXISTS in sessions table.');
    }

    // 4. Verify it is in sessions_log
    const [logRows] = await pool.query('SELECT * FROM sessions_log WHERE id = ?', [sessionId]);
    if (logRows.length > 0) {
      console.log('SUCCESS: Session found in sessions_log.');
      console.log('Log entry:', logRows[0]);
    } else {
      console.error('FAILURE: Session NOT FOUND in sessions_log.');
    }

  } catch (err) {
    console.error('EXCEPTION during test:', err);
  } finally {
    process.exit();
  }
}

testTrigger();
