/**
 * Migration: Convert start_date/end_date to reminder_date
 * تحويل التواريخ من start_date و end_date إلى reminder_date واحد
 */

import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// حدد مسار قاعدة البيانات
// يمكن تمرير المسار كمعامل أو استخدام المسار الافتراضي
const DB_PATH = process.argv[2] || path.join(__dirname, 'database.db');

console.log('🔄 Starting migration: Convert to reminder_date');
console.log('📂 Database path:', DB_PATH);

// التحقق من وجود الملف
if (!await import('fs').then(fs => fs.promises.access(DB_PATH).then(() => true).catch(() => false))) {
  console.error('\n❌ Database file not found at:', DB_PATH);
  console.log('\n💡 Tip: Pass the database path as argument:');
  console.log('   node migration_convert_to_reminder_date.js "C:\\path\\to\\database.db"');
  console.log('\n📝 Note: For Electron app, the database is usually at:');
  console.log('   %APPDATA%\\<app-name>\\database\\application.db');
  process.exit(1);
}

try {
  const db = new Database(DB_PATH);
  
  // التحقق من وجود الأعمدة القديمة
  const tableInfo = db.prepare("PRAGMA table_info(reminders)").all();
  const hasStartDate = tableInfo.some(col => col.name === 'start_date');
  const hasEndDate = tableInfo.some(col => col.name === 'end_date');
  const hasReminderDate = tableInfo.some(col => col.name === 'reminder_date');
  
  console.log('\n📊 Current table structure:');
  console.log('  - start_date column:', hasStartDate ? '✅' : '❌');
  console.log('  - end_date column:', hasEndDate ? '✅' : '❌');
  console.log('  - reminder_date column:', hasReminderDate ? '✅' : '❌');
  
  if (!hasStartDate && !hasEndDate && hasReminderDate) {
    console.log('\n✅ Migration already completed. Table structure is up to date.');
    db.close();
    process.exit(0);
  }
  
  if (hasReminderDate) {
    console.log('\n⚠️  reminder_date column already exists. Skipping migration.');
    db.close();
    process.exit(0);
  }
  
  // بدء المعاملة
  db.exec('BEGIN TRANSACTION');
  
  try {
    // 1. إضافة عمود reminder_date الجديد
    console.log('\n1️⃣ Adding reminder_date column...');
    db.exec(`
      ALTER TABLE reminders 
      ADD COLUMN reminder_date TEXT
    `);
    console.log('   ✅ reminder_date column added');
    
    // 2. نسخ البيانات: استخدام end_date كموعد التذكير (أو start_date إذا لم يكن end_date موجوداً)
    console.log('\n2️⃣ Migrating data: end_date → reminder_date...');
    const updateResult = db.prepare(`
      UPDATE reminders 
      SET reminder_date = COALESCE(end_date, start_date)
    `).run();
    console.log(`   ✅ Migrated ${updateResult.changes} reminders`);
    
    // 3. التحقق من عدم وجود قيم NULL
    const nullCount = db.prepare(`
      SELECT COUNT(*) as count 
      FROM reminders 
      WHERE reminder_date IS NULL
    `).get();
    
    if (nullCount.count > 0) {
      throw new Error(`Found ${nullCount.count} reminders with NULL reminder_date`);
    }
    
    console.log('   ✅ All reminders have valid reminder_date');
    
    // 4. إنشاء جدول جديد بدون الأعمدة القديمة
    console.log('\n3️⃣ Creating new table structure...');
    db.exec(`
      CREATE TABLE reminders_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        original_fax_id INTEGER,
        filtered_fax_id INTEGER,
        title TEXT NOT NULL,
        description TEXT,
        reminder_date TEXT NOT NULL,
        is_active INTEGER DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (original_fax_id) REFERENCES original_faxes(id) ON DELETE CASCADE,
        FOREIGN KEY (filtered_fax_id) REFERENCES filtered_faxes(id) ON DELETE CASCADE
      )
    `);
    console.log('   ✅ New table created');
    
    // 5. نسخ البيانات إلى الجدول الجديد
    console.log('\n4️⃣ Copying data to new table...');
    const copyResult = db.prepare(`
      INSERT INTO reminders_new (
        id, original_fax_id, filtered_fax_id, title, description, 
        reminder_date, is_active, created_at, updated_at
      )
      SELECT 
        id, original_fax_id, filtered_fax_id, title, description,
        reminder_date, is_active, created_at, updated_at
      FROM reminders
    `).run();
    console.log(`   ✅ Copied ${copyResult.changes} reminders`);
    
    // 6. حذف الجدول القديم
    console.log('\n5️⃣ Dropping old table...');
    db.exec('DROP TABLE reminders');
    console.log('   ✅ Old table dropped');
    
    // 7. إعادة تسمية الجدول الجديد
    console.log('\n6️⃣ Renaming new table...');
    db.exec('ALTER TABLE reminders_new RENAME TO reminders');
    console.log('   ✅ Table renamed');
    
    // 8. إعادة إنشاء الفهارس
    console.log('\n7️⃣ Creating indexes...');
    db.exec(`
      CREATE INDEX idx_reminders_original_fax ON reminders(original_fax_id);
      CREATE INDEX idx_reminders_filtered_fax ON reminders(filtered_fax_id);
      CREATE INDEX idx_reminders_reminder_date ON reminders(reminder_date);
      CREATE INDEX idx_reminders_is_active ON reminders(is_active);
    `);
    console.log('   ✅ Indexes created');
    
    // إتمام المعاملة
    db.exec('COMMIT');
    console.log('\n✅ Migration completed successfully!');
    
    // عرض ملخص
    const finalCount = db.prepare('SELECT COUNT(*) as count FROM reminders').get();
    console.log('\n📊 Final Summary:');
    console.log(`   Total reminders: ${finalCount.count}`);
    console.log('   Structure: start_date/end_date → reminder_date');
    console.log('   Old columns removed: start_date, end_date');
    console.log('   New column added: reminder_date');
    
  } catch (error) {
    // إلغاء المعاملة في حالة الخطأ
    db.exec('ROLLBACK');
    throw error;
  }
  
  db.close();
  console.log('\n🎉 Migration completed successfully!\n');
  
} catch (error) {
  console.error('\n❌ Migration failed:', error.message);
  console.error(error);
  process.exit(1);
}
