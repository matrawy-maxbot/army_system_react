import Database from 'better-sqlite3';
import path from 'path';
import os from 'os';

const dbPath = path.join(os.homedir(), 'AppData', 'Roaming', 'army-system-electron', 'database', 'application.db');
console.log('Database path:', dbPath);

const db = new Database(dbPath, { readonly: true });

// Check original faxes
console.log('\n=== Original Faxes ===');
const originalFaxes = db.prepare('SELECT id, file_id, created_at FROM original_faxes LIMIT 5').all();
console.log(originalFaxes);

// Check files
console.log('\n=== Files ===');
const files = db.prepare('SELECT id, name, stored_path, size_bytes FROM files WHERE id IN (SELECT file_id FROM original_faxes) LIMIT 5').all();
console.log(files);

// Check if files exist
console.log('\n=== File Existence ===');
import fs from 'fs';
files.forEach(file => {
  const exists = fs.existsSync(file.stored_path);
  console.log(`${file.name}: ${exists ? '✅ EXISTS' : '❌ MISSING'} - ${file.stored_path}`);
});

db.close();
