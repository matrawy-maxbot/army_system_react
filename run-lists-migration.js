/**
 * Run Lists Migration
 * 
 * Adds support for folders in list_items table
 */

import Database from 'better-sqlite3';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';
import { migrateSupportFolders } from './src/main/database/migrations/add-folder-support-to-lists.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Database path
const userDataPath = path.join(os.homedir(), 'AppData', 'Roaming', 'army-system-electron');
const dbPath = path.join(userDataPath, 'database', 'application.db');

console.log('📁 Database path:', dbPath);

// Initialize database
const db = new Database(dbPath, {
  timeout: 5000,
  fileMustExist: true,
});

// Configure database
db.pragma('foreign_keys = OFF'); // Temporarily disable for migration
db.pragma('busy_timeout = 5000');

console.log('✅ Database connected');

// Run migration
const result = migrateSupportFolders(db);

if (result.success) {
  console.log('✅ Migration completed successfully');
  console.log('');
  console.log('Changes made:');
  console.log('  • Added "folder" as a valid item_type');
  console.log('  • Removed FOREIGN KEY constraint on file_id');
  console.log('  • Preserved all existing data');
  console.log('');
} else {
  console.error('❌ Migration failed:', result.error);
  process.exit(1);
}

// Re-enable foreign keys
db.pragma('foreign_keys = ON');

// Close database
db.close();
console.log('✅ Database closed');
