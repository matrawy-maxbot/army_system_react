# ميزة استنساخ القوالب

## الوصف
تم إضافة وظيفة استنساخ القالب عند الضغط على زر "استخدام القالب" في مودال تفاصيل القالب.

## المسار المستخدم للنسخ
عند استنساخ القالب، يتم حفظ نسخة من الملف في:
```
storage/copies/[السنة]/[الشهر]/[اليوم]/
```

مثال:
```
storage/copies/2024/12/15/template-name.docx
```

## التعديلات المنفذة

### 1. Backend (Server)

#### أ) Routes (`server/routes/templatesRoutes.js`)
- إضافة endpoint جديد:
  ```
  POST /api/templates/:id/clone
  ```
- يستقبل معرف القالب ويقوم باستنساخه

#### ب) Controller (`src/shared/controllers/templatesController.js`)
- إضافة دالة `cloneTemplate(templateId)`
- تقوم بالتحقق من وجود القالب
- استدعاء `filesController.cloneFile()` لنسخ الملف
- إرجاع معلومات الملف المنسوخ

### 2. Frontend

#### أ) API Service (`src/services/templatesAPI.js`)
- إضافة دالة `clone(templateId)` في HTTP API
- إضافة دالة `clone(templateId)` في Electron IPC API
- إضافة wrapper عام يختار التنفيذ المناسب

#### ب) Context (`src/context/TemplatesContext.jsx`)
- إضافة دالة `cloneTemplate(templateId)` في السياق
- توفير الدالة لجميع المكونات التي تستخدم القوالب

#### ج) SelectTemplateModal (`src/components/faxes/SelectTemplateModal.jsx`)
- إضافة حالة `isCloning` لتتبع عملية النسخ
- تحديث `handleSelectFromDetail` لاستنساخ القالب قبل الاستخدام
- إضافة رسالة console.log توضح مسار الحفظ
- إضافة loading overlay أثناء عملية النسخ

#### د) TemplateDetailModal (`src/components/templates/TemplateDetailModal.jsx`)
- إضافة حالة `isUsing` لتتبع حالة الزر
- تحويل دالة `handleUse` إلى async function
- تعطيل زر "استخدام القالب" أثناء عملية النسخ
- تغيير نص الزر إلى "جاري الاستنساخ..." أثناء العملية

### 3. Electron IPC (`src/main/ipc/templatesIpc.js`)
- إضافة handler للـ IPC:
  ```javascript
  ipcMain.handle('templates:clone', async (event, templateId) => {
    return await templatesController.cloneTemplate(templateId);
  });
  ```

## آلية العمل

1. المستخدم يفتح مودال تفاصيل القالب
2. يضغط على زر "استخدام القالب"
3. يتم عرض رسالة "جاري الاستنساخ..."
4. يتم استدعاء `cloneTemplate(templateId)` من السياق
5. يتم إرسال طلب إلى الـ API (HTTP أو IPC حسب البيئة)
6. الـ Controller يستنسخ الملف باستخدام `filesController.cloneFile()`
7. الملف يتم حفظه في: `storage/copies/[year]/[month]/[day]/`
8. يتم إرجاع معلومات الملف المنسوخ
9. يتم إرسال معلومات الملف إلى المكون الأب
10. يتم إخفاء مودال التفاصيل والاختيار

## الوظائف المساعدة

تعتمد هذه الميزة على دالة موجودة مسبقاً في `src/main/utils/fileSystem.js`:

```javascript
export function generateCopyPath(basePath, originalPath, date = new Date()) {
  const extension = path.extname(originalPath);
  const originalName = path.basename(originalPath, extension);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  
  const directory = path.join(basePath, 'copies', String(year), month, day);
  const filename = generateUniqueFilenameSync(directory, originalName, extension);
  
  return {
    directory,
    filename,
    fullPath: path.join(directory, filename)
  };
}
```

## ملاحظات

1. الملف المنسوخ يحتفظ باسم القالب الأصلي
2. إذا كان الملف موجوداً، يتم إضافة رقم للاسم تلقائياً (مثل: template (1).docx)
3. يتم إنشاء المجلدات تلقائياً إذا لم تكن موجودة
4. الملف الأصلي (القالب) لا يتأثر بعملية النسخ
5. يتم حفظ سجل الملف المنسوخ في قاعدة البيانات مع إشارة إلى `source_file_id`

## الاختبار

للتأكد من عمل الميزة:

1. تشغيل التطبيق
2. الذهاب إلى صفحة الفاكسات
3. إنشاء رد جديد
4. اختيار قالب
5. في مودال التفاصيل، الضغط على "استخدام القالب"
6. التحقق من console.log لرؤية المسار
7. التحقق من المجلد `storage/copies/` للتأكد من وجود الملف

## التوافق

- ✅ يعمل في وضع التطوير (HTTP API)
- ✅ يعمل في وضع الإنتاج (Electron IPC)
- ✅ متوافق مع قاعدة البيانات الحالية
- ✅ لا يؤثر على الوظائف الموجودة
