/**
 * Migration: Remove sort_order from reminders table
 * 
 * This script removes the sort_order column from reminders table
 * Run with: node migration_remove_sort_order.js
 */

import Database from 'better-sqlite3';
import path from 'node:path';
import os from 'node:os';

const userDataPath = path.join(os.homedir(), 'AppData', 'Roaming', 'army-system-electron');
const dbPath = path.join(userDataPath, 'database', 'application.db');

console.log('📁 Database path:', dbPath);

const db = new Database(dbPath);

try {
  console.log('🔄 Starting migration...');

  // Begin transaction
  db.exec('BEGIN TRANSACTION');

  // Create new table without sort_order
  db.exec(`
    CREATE TABLE reminders_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      original_fax_id INTEGER,
      filtered_fax_id INTEGER,
      title TEXT NOT NULL,
      description TEXT,
      start_date TEXT,
      end_date TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      
      FOREIGN KEY (original_fax_id) REFERENCES original_faxes(id) ON DELETE SET NULL,
      FOREIGN KEY (filtered_fax_id) REFERENCES filtered_faxes(id) ON DELETE SET NULL
    )
  `);

  // Copy data from old table (excluding sort_order)
  db.exec(`
    INSERT INTO reminders_new (
      id, original_fax_id, filtered_fax_id, title, description,
      start_date, end_date, is_active, created_at, updated_at
    )
    SELECT 
      id, original_fax_id, filtered_fax_id, title, description,
      start_date, end_date, is_active, created_at, updated_at
    FROM reminders
  `);

  // Drop old table
  db.exec('DROP TABLE reminders');

  // Rename new table
  db.exec('ALTER TABLE reminders_new RENAME TO reminders');

  // Commit transaction
  db.exec('COMMIT');

  console.log('✅ Migration completed successfully!');
  console.log('✅ sort_order column removed from reminders table');

} catch (error) {
  console.error('❌ Migration failed:', error);
  db.exec('ROLLBACK');
  process.exit(1);
} finally {
  db.close();
}
