/**
 * Database Connection Test
 * 
 * Tests better-sqlite3 and database initialization
 */

import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('========================================');
console.log('🧪 Testing Database Connection');
console.log('========================================\n');

// Test 1: Check better-sqlite3 module
console.log('✓ Test 1: better-sqlite3 module loaded successfully');

// Test 2: Create test database
const testDbDir = path.join(__dirname, 'test-data');
if (!fs.existsSync(testDbDir)) {
  fs.mkdirSync(testDbDir, { recursive: true });
}

const testDbPath = path.join(testDbDir, 'test.db');

// Remove old test database
if (fs.existsSync(testDbPath)) {
  fs.unlinkSync(testDbPath);
  console.log('✓ Test 2: Removed old test database');
}

let db;
try {
  // Test 3: Create database connection
  db = new Database(testDbPath, {
    timeout: 5000,
    fileMustExist: false,
  });
  console.log('✓ Test 3: Database connection created');

  // Test 4: Configure pragmas
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  db.pragma('temp_store = MEMORY');
  db.pragma('cache_size = -8000');

  const foreignKeys = db.pragma('foreign_keys', { simple: true });
  if (foreignKeys === 1) {
    console.log('✓ Test 4: Foreign keys enabled');
  } else {
    throw new Error('Failed to enable foreign keys');
  }

  // Test 5: Create a simple table
  db.exec(`
    CREATE TABLE IF NOT EXISTS test_table (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);
  console.log('✓ Test 5: Test table created');

  // Test 6: Insert test data
  const insert = db.prepare('INSERT INTO test_table (name) VALUES (?)');
  const result = insert.run('Test Record');
  console.log(`✓ Test 6: Test record inserted (ID: ${result.lastInsertRowid})`);

  // Test 7: Query test data
  const select = db.prepare('SELECT * FROM test_table WHERE id = ?');
  const row = select.get(result.lastInsertRowid);
  if (row && row.name === 'Test Record') {
    console.log('✓ Test 7: Test record retrieved successfully');
  } else {
    throw new Error('Failed to retrieve test record');
  }

  // Test 8: Test transactions
  const insertMultiple = db.transaction((records) => {
    const stmt = db.prepare('INSERT INTO test_table (name) VALUES (?)');
    for (const record of records) {
      stmt.run(record);
    }
  });

  insertMultiple(['Record 1', 'Record 2', 'Record 3']);
  const count = db.prepare('SELECT COUNT(*) as count FROM test_table').get();
  if (count.count === 4) {
    console.log('✓ Test 8: Transaction test passed (4 records total)');
  } else {
    throw new Error(`Transaction failed: expected 4 records, got ${count.count}`);
  }

  // Test 9: Test foreign keys constraint
  db.exec(`
    CREATE TABLE IF NOT EXISTS parent (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL
    );
    
    CREATE TABLE IF NOT EXISTS child (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      parent_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      FOREIGN KEY (parent_id) REFERENCES parent(id) ON DELETE CASCADE
    );
  `);

  db.prepare('INSERT INTO parent (name) VALUES (?)').run('Parent 1');
  db.prepare('INSERT INTO child (parent_id, name) VALUES (?, ?)').run(1, 'Child 1');

  try {
    // This should fail because parent_id 999 doesn't exist
    db.prepare('INSERT INTO child (parent_id, name) VALUES (?, ?)').run(999, 'Child 2');
    throw new Error('Foreign key constraint should have failed');
  } catch (error) {
    if (error.message.includes('FOREIGN KEY constraint failed')) {
      console.log('✓ Test 9: Foreign key constraint working correctly');
    } else {
      throw error;
    }
  }

  // Test 10: Test indexes
  db.exec('CREATE INDEX IF NOT EXISTS idx_test_name ON test_table(name)');
  const indexes = db.prepare("SELECT name FROM sqlite_master WHERE type='index' AND name='idx_test_name'").all();
  if (indexes.length > 0) {
    console.log('✓ Test 10: Index created successfully');
  } else {
    throw new Error('Index creation failed');
  }

  console.log('\n========================================');
  console.log('✅ All Tests Passed!');
  console.log('========================================');
  console.log(`📁 Test database: ${testDbPath}`);
  console.log('📊 Database is ready for production use');
  console.log('\n💡 Next steps:');
  console.log('   1. Run "npm run electron:dev" to test in Electron');
  console.log('   2. Check database at: %APPDATA%\\army-system-electron\\database\\application.db');

} catch (error) {
  console.error('\n❌ Test Failed:');
  console.error(error.message);
  console.error(error.stack);
  process.exit(1);
} finally {
  if (db) {
    db.close();
    console.log('\n✓ Database connection closed');
  }
}
