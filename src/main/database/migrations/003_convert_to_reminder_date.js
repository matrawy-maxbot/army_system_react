/**
 * Migration 003: Convert start_date/end_date to reminder_date
 * تحويل التواريخ من start_date و end_date إلى reminder_date واحد
 */

export function up(db) {
  console.log('Running migration 003: Convert to reminder_date');
  
  // التحقق من وجود الأعمدة القديمة
  const tableInfo = db.prepare("PRAGMA table_info(reminders)").all();
  const hasStartDate = tableInfo.some(col => col.name === 'start_date');
  const hasEndDate = tableInfo.some(col => col.name === 'end_date');
  const hasReminderDate = tableInfo.some(col => col.name === 'reminder_date');
  
  if (!hasStartDate && !hasEndDate && hasReminderDate) {
    console.log('Migration 003 already applied');
    return;
  }
  
  if (hasReminderDate) {
    console.log('Migration 003: reminder_date column already exists');
    return;
  }
  
  // بدء المعاملة
  const transaction = db.transaction(() => {
    // 1. إضافة عمود reminder_date الجديد
    db.exec(`
      ALTER TABLE reminders 
      ADD COLUMN reminder_date TEXT
    `);
    
    // 2. نسخ البيانات: استخدام end_date كموعد التذكير (أو start_date إذا لم يكن end_date موجوداً)
    db.prepare(`
      UPDATE reminders 
      SET reminder_date = COALESCE(end_date, start_date)
    `).run();
    
    // 3. التحقق من عدم وجود قيم NULL
    const nullCount = db.prepare(`
      SELECT COUNT(*) as count 
      FROM reminders 
      WHERE reminder_date IS NULL
    `).get();
    
    if (nullCount.count > 0) {
      throw new Error(`Found ${nullCount.count} reminders with NULL reminder_date`);
    }
    
    // 4. إنشاء جدول جديد بدون الأعمدة القديمة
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
    
    // 5. نسخ البيانات إلى الجدول الجديد
    db.prepare(`
      INSERT INTO reminders_new (
        id, original_fax_id, filtered_fax_id, title, description, 
        reminder_date, is_active, created_at, updated_at
      )
      SELECT 
        id, original_fax_id, filtered_fax_id, title, description,
        reminder_date, is_active, created_at, updated_at
      FROM reminders
    `).run();
    
    // 6. حذف الجدول القديم
    db.exec('DROP TABLE reminders');
    
    // 7. إعادة تسمية الجدول الجديد
    db.exec('ALTER TABLE reminders_new RENAME TO reminders');
    
    // 8. إعادة إنشاء الفهارس
    db.exec(`
      CREATE INDEX idx_reminders_original_fax ON reminders(original_fax_id);
      CREATE INDEX idx_reminders_filtered_fax ON reminders(filtered_fax_id);
      CREATE INDEX idx_reminders_reminder_date ON reminders(reminder_date);
      CREATE INDEX idx_reminders_is_active ON reminders(is_active);
    `);
  });
  
  transaction();
  console.log('Migration 003 completed successfully');
}

export function down(db) {
  console.log('Rolling back migration 003');
  
  // هذا rollback معقد لأنه يتطلب تقسيم reminder_date إلى start_date و end_date
  // في الوقت الحالي، لن نطبق rollback لهذا التغيير
  console.warn('Rollback not implemented for migration 003');
}
