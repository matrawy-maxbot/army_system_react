# إصلاح عرض القالب في modal تفاصيل الرد

## المشكلة

عند إنشاء رد باستخدام قالب، كان القالب **لا يظهر** في modal تفاصيل الرد بجانب "الفاكس المرتبط".

### المتوقع:
```
┌─────────────────────────────┐
│ المرفقات                   │
├─────────────────────────────┤
│ 📄 FAX                      │
│    فاكس 20                 │
│    الفاكس المرتبط          │
├─────────────────────────────┤
│ 📄 TEMPLATE                 │  ← يجب أن يظهر هنا
│    قالب رسمي               │
│    القالب المستخدم         │
└─────────────────────────────┘
```

### الواقع:
```
┌─────────────────────────────┐
│ المرفقات                   │
├─────────────────────────────┤
│ 📄 FAX                      │
│    فاكس 20                 │
│    الفاكس المرتبط          │
└─────────────────────────────┘
  ← القالب لا يظهر!
```

---

## السبب

### 1. البيانات المفقودة في Repository

في `repliesRepository.js`، دالة `getStatistics()` كانت تعيد:
- ✅ `template_id` - معرف القالب فقط
- ❌ `templateName` - اسم القالب **مفقود**
- ❌ `template` - معلومات القالب الكاملة **مفقودة**

```javascript
// ❌ قبل الإصلاح
getStatistics(replyId) {
  const reply = this.getById(replyId);
  // ...
  return {
    id: reply.id,
    name: reply.name,
    template_id: reply.template_id, // ← فقط المعرف
    // ❌ لا يوجد templateName أو template
    // ...
  };
}
```

### 2. الكود في UI يتحقق من `templateName`

في `ReplyDetailModal.jsx`:
```javascript
{reply.templateName && ( // ← يتحقق من templateName
    <button type="button" className="document-attachment-card">
        <strong>{reply.templateName}</strong>
        <small>القالب المستخدم</small>
    </button>
)}
```

**النتيجة:** الشرط دائماً `false` لأن `templateName` غير موجود، فلا يظهر القالب!

---

## الحل

### ✅ إضافة معلومات القالب إلى `getStatistics()`

عدّلنا `repliesRepository.js` لجلب معلومات القالب من قاعدة البيانات:

```javascript
// ✅ بعد الإصلاح
getStatistics(replyId) {
  const reply = this.getById(replyId);
  if (!reply) return null;

  const attachments = this.getAttachments(replyId);
  
  // ✅ جلب معلومات القالب إذا كان موجوداً
  let templateInfo = null;
  if (reply.template_id) {
    const template = this.db.prepare(`
      SELECT t.id, t.name, f.extension, f.mime_type
      FROM templates t
      JOIN files f ON t.file_id = f.id
      WHERE t.id = ?
    `).get(reply.template_id);
    
    if (template) {
      templateInfo = {
        id: template.id,
        name: template.name,
        extension: template.extension,
        mime_type: template.mime_type
      };
    }
  }

  return {
    id: reply.id,
    name: reply.name,
    status: reply.status,
    note: reply.note,
    template_id: reply.template_id,
    template: templateInfo,           // ✅ معلومات القالب الكاملة
    templateName: templateInfo?.name || null, // ✅ اسم القالب
    // ... باقي الحقول
  };
}
```

---

## التغييرات المطبقة

### ✅ `repliesRepository.js`

**الإضافات:**
1. ✅ **جلب معلومات القالب** من جدول `templates` و `files`
2. ✅ **إضافة حقل `template`** - كائن يحتوي على:
   - `id` - معرف القالب
   - `name` - اسم القالب
   - `extension` - امتداد الملف
   - `mime_type` - نوع MIME
3. ✅ **إضافة حقل `templateName`** - اسم القالب مباشرة (للتوافق مع الكود الموجود)

**الكود:**
```javascript
// Get template info if template_id exists
let templateInfo = null;
if (reply.template_id) {
  const template = this.db.prepare(`
    SELECT t.id, t.name, f.extension, f.mime_type
    FROM templates t
    JOIN files f ON t.file_id = f.id
    WHERE t.id = ?
  `).get(reply.template_id);
  
  if (template) {
    templateInfo = {
      id: template.id,
      name: template.name,
      extension: template.extension,
      mime_type: template.mime_type
    };
  }
}
```

---

## سير العمل الجديد

### قبل الإصلاح ❌
```
1. المستخدم يفتح modal تفاصيل الرد
   ↓
2. getStatistics(replyId) يُستدعى
   ↓
3. يعيد البيانات بدون templateName
   ↓
4. reply.templateName === undefined
   ↓
5. الشرط {reply.templateName && ...} = false
   ↓
6. القالب لا يظهر ❌
```

### بعد الإصلاح ✅
```
1. المستخدم يفتح modal تفاصيل الرد
   ↓
2. getStatistics(replyId) يُستدعى
   ↓
3. يجلب معلومات القالب من قاعدة البيانات
   ↓
4. يعيد البيانات مع templateName = "قالب رسمي"
   ↓
5. الشرط {reply.templateName && ...} = true
   ↓
6. القالب يظهر بشكل صحيح ✅
```

---

## البيانات المُعادة

### ❌ قبل الإصلاح
```json
{
  "id": 4,
  "name": "رد - قالب رسمي",
  "template_id": 2,
  "filtered_fax_id": 5,
  "file": {...},
  "attachments": [...]
}
```

### ✅ بعد الإصلاح
```json
{
  "id": 4,
  "name": "رد - قالب رسمي",
  "template_id": 2,
  "template": {
    "id": 2,
    "name": "قالب رسمي",
    "extension": "docx",
    "mime_type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  },
  "templateName": "قالب رسمي",
  "filtered_fax_id": 5,
  "file": {...},
  "attachments": [...]
}
```

---

## الملفات المعدلة

1. ✅ `src/shared/repositories/repliesRepository.js`
   - تعديل دالة `getStatistics()`
   - إضافة استعلام SQL لجلب معلومات القالب
   - إضافة حقول `template` و `templateName`

---

## الاختبار

### ✅ السيناريو 1: رد بقالب
1. إنشاء رد باستخدام قالب
2. فتح modal تفاصيل الرد
3. **النتيجة المتوقعة:**
   - الفاكس المرتبط يظهر ✅
   - القالب المستخدم يظهر ✅
   - عند النقر على القالب، يفتح modal تفاصيل القالب ✅

### ✅ السيناريو 2: رد بدون قالب (مستند فارغ)
1. إنشاء رد بدون قالب (مستند فارغ)
2. فتح modal تفاصيل الرد
3. **النتيجة المتوقعة:**
   - الفاكس المرتبط يظهر ✅
   - القالب **لا يظهر** (لأنه لا يوجد قالب) ✅

### ✅ السيناريو 3: رد بقالب محذوف
1. إنشاء رد بقالب
2. حذف القالب من قسم القوالب
3. فتح modal تفاصيل الرد
4. **النتيجة المتوقعة:**
   - الفاكس المرتبط يظهر ✅
   - القالب **لا يظهر** (لأنه محذوف من قاعدة البيانات) ✅
   - لا تحدث أخطاء في الكونسول ✅

---

## ملاحظات إضافية

### العلاقة في قاعدة البيانات
```sql
CREATE TABLE replies (
  id INTEGER PRIMARY KEY,
  template_id INTEGER,
  FOREIGN KEY (template_id) REFERENCES templates(id) ON DELETE SET NULL
  -- عند حذف القالب، template_id يصبح NULL
)
```

**لذلك:**
- إذا تم حذف القالب، `template_id` يصبح `NULL`
- الاستعلام الجديد يعيد `templateInfo = null`
- القالب لا يظهر في UI
- لا توجد أخطاء ✅

---

## الفوائد

1. ✅ **القالب يظهر بشكل صحيح** في modal تفاصيل الرد
2. ✅ **معلومات كاملة عن القالب** متاحة (ليس فقط المعرف)
3. ✅ **معالجة صحيحة** لحالة عدم وجود قالب
4. ✅ **معالجة صحيحة** لحالة القالب المحذوف
5. ✅ **توافق** مع الكود الموجود في UI

---

## الخلاصة

تم حل المشكلة بنجاح عن طريق:
- **إضافة استعلام SQL** لجلب معلومات القالب من قاعدة البيانات
- **إضافة حقول جديدة** (`template`, `templateName`) إلى البيانات المُعادة
- **معالجة حالات الغياب** (لا قالب، قالب محذوف) بشكل صحيح

**النتيجة:** القالب يظهر بشكل صحيح في modal تفاصيل الرد ✅

---

**التاريخ:** 2025
**الحالة:** ✅ مكتمل
