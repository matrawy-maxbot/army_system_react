/**
 * Migration Runner
 * تشغيل migration معين على قاعدة البيانات
 */

import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// حدد مسار قاعدة البيانات من المعامل أو استخدم test database
const DB_PATH = process.argv[2] || path.join(__dirname, 'test-data', 'test.db');

console.log('🔄 Migration Runner');
console.log('📂 Database path:', DB_PATH);

// التحقق من وجود الملف
if (!fs.existsSync(DB_PATH)) {
  console.error('\n❌ Database file not found at:', DB_PATH);
  console.log('\n💡 Usage:');
  console.log('   node run_migration.js "<path-to-database>"');
  console.log('\n📝 Example:');
  console.log('   node run_migration.js "C:\\Users\\username\\AppData\\Roaming\\army-system\\database\\application.db"');
  process.exit(1);
}

try {
  const db = new Database(DB_PATH);
  
  // استيراد المسار migration
  const { up } = await import('./src/main/database/migrations/003_convert_to_reminder_date.js');
  
  console.log('\n🚀 Starting migration...\n');
  
  // تشغيل migration
  up(db);
  
  console.log('\n✅ Migration completed successfully!');
  
  // عرض ملخص
  const remindersCount = db.prepare('SELECT COUNT(*) as count FROM reminders').get();
  const tableInfo = db.prepare("PRAGMA table_info(reminders)").all();
  
  console.log('\n📊 Database Summary:');
  console.log(`   Total reminders: ${remindersCount.count}`);
  console.log('   Columns:', tableInfo.map(col => col.name).join(', '));
  
  db.close();
  console.log('\n🎉 Done!\n');
  
} catch (error) {
  console.error('\n❌ Migration failed:', error.message);
  console.error(error);
  process.exit(1);
}
