# ملخص التعديلات - ميزة استنساخ القوالب

## 📋 الوصف
تم إضافة وظيفة استنساخ القالب عند الضغط على زر "استخدام القالب". يتم حفظ نسخة من الملف في:
```
storage/copies/[السنة]/[الشهر]/[اليوم]/
```

---

## 📁 الملفات المعدلة

### Backend

#### 1. `server/routes/templatesRoutes.js`
**التغيير:** إضافة endpoint جديد
```javascript
POST /api/templates/:id/clone
```
**الغرض:** استقبال طلب استنساخ القالب وإرجاع معلومات الملف المنسوخ

---

#### 2. `src/shared/controllers/templatesController.js`
**التغيير:** إضافة دالة `cloneTemplate(templateId)`
```javascript
async cloneTemplate(templateId) {
  // 1. التحقق من وجود القالب
  // 2. الحصول على ملف القالب
  // 3. استخدام filesController.cloneFile()
  // 4. إرجاع معلومات الملف المنسوخ
}
```
**الغرض:** معالجة منطق استنساخ القالب

---

### Frontend

#### 3. `src/services/templatesAPI.js`
**التغيير:** إضافة دالة `clone(templateId)` في:
- HTTP API (وضع التطوير)
- Electron IPC API (وضع الإنتاج)
- Auto-selecting wrapper

**الكود:**
```javascript
// HTTP
async clone(templateId) {
  const response = await fetch(`${API_BASE_URL}/templates/${templateId}/clone`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  return await parseResponse(response);
}

// Electron
async clone(templateId) {
  return await window.electron.ipcRenderer.invoke('templates:clone', templateId);
}
```

---

#### 4. `src/context/TemplatesContext.jsx`
**التغيير:** إضافة دالة `cloneTemplate` في السياق
```javascript
const cloneTemplate = async (templateId) => {
  const result = await templatesAPI.clone(templateId);
  return result;
};
```
**الغرض:** توفير الدالة لجميع المكونات

---

#### 5. `src/components/faxes/SelectTemplateModal.jsx`
**التغييرات:**
1. إضافة `cloneTemplate` من السياق
2. إضافة حالة `isCloning` للتحميل
3. تحديث `handleSelectFromDetail` لاستنساخ القالب
4. إضافة loading overlay
5. إضافة console.log للمسار

**الكود الرئيسي:**
```javascript
const { templates, cloneTemplate } = useTemplates();
const [isCloning, setIsCloning] = useState(false);

const handleSelectFromDetail = async (template) => {
  setIsDetailModalOpen(false);
  setIsCloning(true);
  
  try {
    const cloneResult = await cloneTemplate(template.id);
    
    if (cloneResult.success) {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      
      console.log(`تم استنساخ القالب "${template.name}" إلى: storage/copies/${year}/${month}/${day}/`);
      
      onSelect({
        ...template,
        clonedFile: cloneResult.data.clonedFile
      });
    } else {
      alert('فشل استنساخ القالب: ' + cloneResult.error);
    }
  } catch (error) {
    alert('حدث خطأ أثناء استنساخ القالب');
  }
};
```

---

#### 6. `src/components/templates/TemplateDetailModal.jsx`
**التغييرات:**
1. إضافة حالة `isUsing`
2. تحويل `handleUse` إلى async
3. تعطيل الزر أثناء النسخ
4. تغيير نص الزر

**الكود:**
```javascript
const [isUsing, setIsUsing] = useState(false);

const handleUse = async () => {
  if (onUseTemplate) {
    setIsUsing(true);
    try {
      await onUseTemplate(template);
    } finally {
      setIsUsing(false);
    }
  }
};

// في JSX
<button 
  className="btn-primary" 
  onClick={handleUse}
  disabled={isUsing}
>
  {isUsing ? 'جاري الاستنساخ...' : 'استخدام القالب ↗'}
</button>
```

---

#### 7. `src/main/ipc/templatesIpc.js`
**التغيير:** إضافة IPC handler
```javascript
ipcMain.handle('templates:clone', async (event, templateId) => {
  return await templatesController.cloneTemplate(templateId);
});
```
**الغرض:** دعم Electron في وضع الإنتاج

---

## 🔄 تدفق العمل (Flow)

```
1. المستخدم يضغط على "استخدام القالب"
   ↓
2. TemplateDetailModal: handleUse()
   ↓
3. SelectTemplateModal: handleSelectFromDetail()
   ↓
4. TemplatesContext: cloneTemplate(templateId)
   ↓
5. templatesAPI: clone(templateId)
   ↓
6. [HTTP] POST /api/templates/:id/clone
   أو
   [IPC] 'templates:clone'
   ↓
7. templatesController: cloneTemplate()
   ↓
8. filesController: cloneFile()
   ↓
9. FileSystemUtils: generateCopyPath()
   ↓
10. نسخ الملف إلى: storage/copies/[year]/[month]/[day]/
   ↓
11. إرجاع معلومات الملف المنسوخ
   ↓
12. عرض رسالة console.log مع المسار
   ↓
13. إرسال البيانات للمكون الأب (onSelect)
```

---

## ✅ الميزات المضافة

1. **استنساخ تلقائي** عند استخدام القالب
2. **حفظ منظم** حسب التاريخ (سنة/شهر/يوم)
3. **تجنب التضارب** بإضافة رقم تلقائياً
4. **واجهة مستخدم واضحة** مع رسائل التحميل
5. **دعم كامل** لوضعي التطوير والإنتاج
6. **تتبع المصدر** عبر source_file_id

---

## 🧪 الاختبار

### اختبار يدوي:
1. ✅ تشغيل التطبيق في وضع dev
2. ✅ فتح مودال اختيار القالب
3. ✅ الضغط على معاينة قالب
4. ✅ الضغط على "استخدام القالب"
5. ✅ التحقق من console.log
6. ✅ التحقق من وجود الملف في المسار

### التحقق من:
- [x] لا توجد أخطاء syntax
- [x] تم تحديث جميع الملفات المطلوبة
- [x] تم إضافة IPC handlers
- [x] تم تحديث API service
- [x] تم تحديث Context
- [x] تم تحديث UI components

---

## 📝 الملفات الإضافية

1. **TEMPLATE_CLONE_FEATURE.md** - توثيق تقني مفصل
2. **docs/template-clone-usage.md** - دليل المستخدم
3. **CHANGES_SUMMARY.md** - هذا الملف

---

## 🔧 التبعيات

### موجودة مسبقاً (لا حاجة لتثبيت):
- ✅ filesController.cloneFile()
- ✅ FileSystemUtils.generateCopyPath()
- ✅ FileSystemUtils.copyFile()
- ✅ better-sqlite3
- ✅ node:fs, node:path

### لا توجد تبعيات جديدة

---

## 🎯 الحالات الحدّية المعالجة

1. ✅ القالب غير موجود → رسالة خطأ
2. ✅ الملف غير موجود على القرص → رسالة خطأ
3. ✅ ملف بنفس الاسم موجود → إضافة رقم
4. ✅ مجلد copies غير موجود → إنشاء تلقائي
5. ✅ خطأ في الصلاحيات → رسالة خطأ واضحة
6. ✅ filesController غير متوفر → رسالة خطأ

---

## 🚀 الخطوات التالية (اختياري)

### تحسينات مستقبلية:
1. إضافة progress bar لملفات كبيرة
2. إضافة خيار لاختيار المجلد الهدف
3. إضافة إمكانية مشاهدة تاريخ الاستنساخات
4. إضافة إمكانية حذف النسخ القديمة تلقائياً
5. إضافة إحصائيات عن استخدام القوالب

---

## 📞 الدعم

في حالة وجود أي مشاكل:
1. تحقق من console.log للأخطاء
2. تحقق من صلاحيات المجلدات
3. تحقق من وجود القالب في قاعدة البيانات
4. راجع docs/template-clone-usage.md

---

## 📊 الإحصائيات

- **عدد الملفات المعدلة:** 7
- **عدد الملفات الجديدة:** 2 (توثيق)
- **عدد الأسطر المضافة:** ~200
- **عدد الوظائف الجديدة:** 4
- **عدد الـ endpoints الجديدة:** 1
- **عدد الـ IPC handlers الجديدة:** 1

---

## ✨ الخلاصة

تم بنجاح إضافة ميزة استنساخ القوالب بشكل كامل مع:
- ✅ Backend API كامل
- ✅ Frontend integration
- ✅ Electron support
- ✅ Error handling
- ✅ User feedback
- ✅ Documentation

الميزة جاهزة للاختبار والاستخدام! 🎉
