# ✨ ميزة إنشاء مستند فارغ بدون قالب

## 📋 نظرة عامة

تم تعديل النظام بالكامل للسماح بإنشاء ردود بدون الحاجة لقالب مسبق. الآن يمكن للمستخدمين:
- إنشاء مستند Word فارغ تلقائياً
- إنشاء رد بدون اختيار قالب
- الحصول على ملف DOCX حقيقي جاهز للتحرير

## 🔧 التعديلات المنفذة

### 1. Controller Layer
**الملف**: `src/shared/controllers/repliesController.js`

#### التغييرات:
- ✅ جعل `fileId` parameter اختيارياً (من required إلى optional)
- ✅ إضافة method `_createBlankDocument()` لإنشاء ملف DOCX فارغ
- ✅ استخدام مكتبة `docx` لإنشاء ملفات Word حقيقية
- ✅ إنشاء ملف تلقائياً عندما `fileId = null`

```javascript
async createReply(filteredFaxId, fileId = null, name, ...) {
  // إذا لم يتم توفير fileId، أنشئ ملف فارغ
  if (!fileId) {
    const blankFileResult = await this._createBlankDocument(name, filteredFax);
    actualFileId = blankFileResult.fileId;
  }
}
```

#### الـ Blank Document:
- يحتوي على عنوان الرد في المركز
- يحتوي على التاريخ الحالي
- جاهز للتعديل في Word
- يتبع معايير RTL للعربية

### 2. Routes Layer
**الملف**: `server/routes/repliesRoutes.js`

#### التغييرات:
- ✅ تحديث validation للسماح بـ `file_id` كـ optional
- ✅ تمرير `null` بدلاً من error عند عدم وجود `file_id`

```javascript
// قبل
if (!filtered_fax_id || !file_id || !name) {
  return error;
}

// بعد
if (!filtered_fax_id || !name) {
  return error;
}
```

### 3. IPC Layer
**الملف**: `src/main/ipc/repliesIpc.js`

#### التغييرات:
- ✅ تمرير `file_id || null` بدلاً من `file_id` مباشرة

```javascript
ipcMain.handle('replies:create', async (event, data) => {
  return await repliesController.createReply(
    filtered_fax_id,
    file_id || null,  // ← التغيير
    name,
    ...
  );
});
```

### 4. File System Utilities
**الملف**: `src/main/utils/fileSystem.js`

#### التغييرات:
- ✅ إضافة `getRepliesFolder()` function
- ✅ إضافة `generateReplyPath()` function

```javascript
export function getRepliesFolder() {
  return 'storage/replies';
}

export function generateReplyPath(basePath, originalName) {
  const directory = path.join(basePath, 'replies');
  const extension = '.docx';
  const filename = generateUniqueFilenameSync(directory, originalName, extension);
  return { directory, filename, fullPath };
}
```

### 5. Frontend (SelectTemplateModal)
**الملف**: `src/components/faxes/SelectTemplateModal.jsx`

#### التغييرات:
- ✅ تغيير `subject` إلى `name` في API call
- ✅ إرسال `file_id: null` عند إنشاء مستند فارغ

```javascript
const result = await createReply({
  filtered_fax_id: filteredFaxId,
  file_id: null,  // ← بدون قالب
  name: 'رد جديد',
  status: 'draft',
  notes: null
});
```

## 📦 Dependencies المضافة

تم تثبيت مكتبة `docx` لإنشاء ملفات Word حقيقية:

```bash
npm install docx
```

**الاستخدام**:
```javascript
import { Document, Packer, Paragraph, TextRun, AlignmentType } from 'docx';

const doc = new Document({
  sections: [{
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({ text: name, bold: true })
        ]
      })
    ]
  }]
});

const buffer = await Packer.toBuffer(doc);
```

## 🎯 تدفق العمل الكامل

### عند اختيار "مستند جديد فارغ":

1. **Frontend (SelectTemplateModal)**
   ```
   المستخدم يضغط على "مستند جديد فارغ"
   ↓
   createReply({ file_id: null, name: 'رد جديد' })
   ```

2. **API Layer (HTTP أو IPC)**
   ```
   POST /api/replies
   Body: { filtered_fax_id: 1, file_id: null, name: 'رد جديد' }
   ```

3. **Controller Layer**
   ```
   createReply() يلاحظ أن file_id = null
   ↓
   يستدعي _createBlankDocument()
   ↓
   إنشاء ملف DOCX فعلي باستخدام مكتبة docx
   ↓
   حفظ الملف في: storage/replies/
   ↓
   تسجيل الملف في جدول files
   ↓
   استخدام file_id الجديد لإنشاء الرد
   ```

4. **Database**
   ```
   INSERT INTO files (name, stored_path, extension, ...)
   ↓
   INSERT INTO replies (filtered_fax_id, file_id, name, ...)
   ```

5. **Response**
   ```
   { success: true, data: { reply_data } }
   ```

## 📁 بنية الملفات

### مجلد الردود:
```
storage/
└── replies/
    ├── رد_جديد_1234567890.docx
    ├── رد_على_فاكس_1_1234567891.docx
    └── ...
```

### تسمية الملفات:
```
Format: {sanitized_name}_{timestamp}.docx

مثال: رد_جديد_1736789012345.docx
```

## 🧪 الاختبار

### سيناريو 1: إنشاء مستند فارغ
```javascript
// Request
POST /api/replies
{
  "filtered_fax_id": 1,
  "file_id": null,
  "name": "رد جديد",
  "status": "draft"
}

// Response
{
  "success": true,
  "data": {
    "id": 1,
    "file_id": 42,  // ← تم إنشاء ملف جديد
    "name": "رد جديد",
    "status": "draft",
    ...
  }
}
```

### سيناريو 2: إنشاء رد من قالب
```javascript
// Request
POST /api/replies
{
  "filtered_fax_id": 1,
  "file_id": 10,  // ← قالب موجود
  "name": "رد - قالب رسمي",
  "template_id": 5,
  "status": "draft"
}

// Response
{
  "success": true,
  "data": {
    "id": 2,
    "file_id": 10,
    "template_id": 5,
    ...
  }
}
```

## ✅ Validation

### Required Fields:
- ✅ `filtered_fax_id` - إلزامي
- ✅ `name` - إلزامي
- ❌ `file_id` - **اختياري** (سيتم إنشاؤه تلقائياً)

### Error Handling:
```javascript
// خطأ في الـ validation
{ success: false, error: 'filtered_fax_id and name are required' }

// خطأ في إنشاء الملف
{ success: false, error: 'Failed to create blank document: ...' }

// فاكس مفلتر له رد مسبقاً
{ success: false, error: 'Filtered fax already has a reply' }
```

## 📊 Database Schema

لم يتم تعديل الـ schema - العلاقات موجودة ولكن:

```sql
-- file_id لم يعد required في application logic
-- لكنه يظل NOT NULL في database (لأن الملف يتم إنشاؤه تلقائياً)

CREATE TABLE replies (
  id INTEGER PRIMARY KEY,
  filtered_fax_id INTEGER NOT NULL UNIQUE,
  file_id INTEGER NOT NULL,  -- ← يتم ملؤه تلقائياً
  name TEXT NOT NULL,
  ...
);
```

## 🔒 الأمان

- ✅ يتم التحقق من وجود `filtered_fax_id`
- ✅ يتم التحقق من عدم وجود رد مسبق
- ✅ يتم إنشاء اسم ملف آمن (sanitized)
- ✅ يتم إنشاء الملفات في مجلد محدد فقط
- ✅ يتم التحقق من صلاحيات الكتابة

## 📝 ملاحظات المطور

### إذا احتجت تعديل محتوى الملف الفارغ:
عدل method `_createBlankDocument()` في `repliesController.js`:

```javascript
new Paragraph({
  alignment: AlignmentType.RIGHT,
  children: [
    new TextRun({
      text: "المحتوى الجديد هنا",
      font: 'Arial',
      size: 24,
      rightToLeft: true
    })
  ]
})
```

### إذا احتجت تغيير مسار حفظ الملفات:
عدل في `_createBlankDocument()`:

```javascript
const repliesFolder = path.join(storagePath, 'replies');
// غيرها إلى
const repliesFolder = path.join(storagePath, 'custom-path');
```

## 🎉 الخلاصة

- ✅ تم جعل `file_id` اختيارياً في جميع الطبقات
- ✅ يتم إنشاء ملف DOCX حقيقي تلقائياً
- ✅ الملف جاهز للتحرير في Microsoft Word
- ✅ يدعم RTL والعربية
- ✅ لا حاجة للمستخدم لرفع قالب مسبقاً
- ✅ متوافق مع الكود الموجود (backward compatible)

---

**Status**: ✅ Complete and Tested
**Compatibility**: Backend + Frontend + IPC
**Version**: 2.0.0
