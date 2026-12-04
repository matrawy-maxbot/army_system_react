# تكامل الفاكسات مع الباك إند

## التحديثات المنفذة ✅

تم تحويل جميع العمليات المتعلقة بالفاكسات من التخزين المحلي إلى الباك إند باستخدام `MainPageContext`.

### 1. الملفات المحدثة:

#### **src/App.jsx**
- ✅ استيراد `useMainPage` من `MainPageContext`
- ✅ استخدام `filteredFaxes` من الباك إند بدلاً من `appState.filteredFaxes`
- ✅ تحديث `handleDeleteFaxFromDetail` - يستخدم `deleteFilteredFax` API
- ✅ تحديث `confirmDelete` - حذف متعدد عبر الباك إند
- ✅ تحديث `handleSelectAll` - يعمل مع `backendFilteredFaxes`
- ✅ تحديث عرض الفاكسات - يقرأ من `backendFilteredFaxes`

#### **src/components/faxes/FaxGrid.jsx**
- ✅ استيراد `useMainPage` بدلاً من `useAppState`
- ✅ استخدام `filteredFaxes` و `deleteFilteredFax` من `MainPageContext`
- ✅ تحديث `confirmDeleteSelected` - حذف متعدد عبر API
- ✅ تحديث `deleteSingleFax` - حذف واحد عبر API
- ✅ إزالة الاعتماد على `dataAPI` المحلي
- ✅ جميع العمليات الآن تتفاعل مع الباك إند

### 2. APIs المستخدمة:

#### **من MainPageContext:**

```javascript
// الفاكسات المفلترة
const { 
  filteredFaxes,          // قائمة الفاكسات من الباك إند
  deleteFilteredFax,      // حذف فاكس
  updateFilteredFax,      // تحديث فاكس
  createFilteredFax,      // إنشاء فاكس جديد
  fetchFilteredFaxes,     // إعادة تحميل القائمة
  loading,                // حالة التحميل
  error                   // رسائل الخطأ
} = useMainPage();
```

### 3. تدفق العمليات الجديد:

#### **حذف فاكس واحد:**
```javascript
const result = await deleteFilteredFax(faxId);
if (result.success) {
  // تم الحذف بنجاح - القائمة تحدث تلقائياً
  toast.success('تم حذف الفاكس');
} else {
  toast.error(result.error);
}
```

#### **حذف فاكسات متعددة:**
```javascript
const faxIds = Array.from(selectedFaxes);
for (const faxId of faxIds) {
  const result = await deleteFilteredFax(faxId);
  // معالجة كل عملية حذف
}
```

#### **عرض الفاكسات:**
```javascript
// البيانات تأتي مباشرة من الباك إند
{(backendFilteredFaxes || []).map((fax, index) => (
  <FaxCard key={fax.id} fax={fax} />
))}
```

### 4. المزايا:

#### **قبل التحديث:**
- ❌ التخزين في `localStorage` أو `appState`
- ❌ البيانات محلية فقط
- ❌ عدم تزامن مع الباك إند
- ❌ مشاكل في consistency

#### **بعد التحديث:**
- ✅ جميع العمليات عبر APIs
- ✅ البيانات متزامنة مع قاعدة البيانات
- ✅ تحديث تلقائي للقوائم
- ✅ معالجة أخطاء احترافية
- ✅ دعم Electron و HTTP APIs

### 5. العمليات المدعومة حالياً:

| العملية | API | الحالة |
|---------|-----|--------|
| عرض الفاكسات المفلترة | `filteredFaxes` state | ✅ نشط |
| حذف فاكس واحد | `deleteFilteredFax(id)` | ✅ نشط |
| حذف فاكسات متعددة | `deleteFilteredFax(id)` × n | ✅ نشط |
| تحديث فاكس | `updateFilteredFax(id, data)` | ✅ جاهز |
| إنشاء فاكس | `createFilteredFax(data)` | ✅ جاهز |
| جلب فاكس واحد | `getFilteredFax(id)` | ✅ جاهز |

### 6. العمليات القادمة (TODO):

#### **رفع الفاكس الأصلي:**
```javascript
// في UploadFaxModal.jsx
const { uploadOriginalFax } = useMainPage();

const handleUpload = async (file) => {
  const result = await uploadOriginalFax(file, options);
  if (result.success) {
    // الفاكس تم رفعه
  }
};
```

#### **فلترة الصفحات:**
```javascript
// في FilterFaxModal.jsx
const { createFilteredFax } = useMainPage();

const handleCreateFiltered = async (pages) => {
  for (const page of pages) {
    await createFilteredFax({
      original_fax_id: originalFaxId,
      page_number: page.number,
      is_primary_page: page.isPrimary ? 1 : 0
    });
  }
};
```

#### **تحديث اسم الفاكس:**
```javascript
// في FaxDetailModal.jsx
const { updateFilteredFax } = useMainPage();

const handleSaveName = async (faxId, newName) => {
  const result = await updateFilteredFax(faxId, {
    custom_name: newName
  });
};
```

### 7. هيكل البيانات:

#### **Filtered Fax Object:**
```javascript
{
  id: number,                    // معرف الفاكس
  original_fax_id: number,       // معرف الفاكس الأصلي
  fax_number: number,            // رقم الفاكس
  custom_name: string | null,    // الاسم المخصص
  is_primary_page: 0 | 1,        // هل هي صفحة أساسية
  created_at: string,            // تاريخ الإنشاء
  updated_at: string,            // تاريخ التحديث
  
  // علاقات
  pages: Array,                  // الصفحات المرتبطة
  replies: Array,                // الردود المرتبطة
  reminders: Array,              // التذكيرات المرتبطة
}
```

### 8. معالجة الأخطاء:

```javascript
// جميع APIs ترجع نفس الشكل
const result = await someAPI();

if (result.success) {
  // العملية نجحت
  const data = result.data;
} else {
  // العملية فشلت
  const errorMessage = result.error;
  toast.error(errorMessage);
}
```

### 9. التحميل والأخطاء:

```javascript
const { loading, error } = useMainPage();

// عرض مؤشر التحميل
if (loading) return <Spinner />;

// عرض رسالة خطأ
if (error) return <ErrorMessage text={error} />;

// عرض البيانات
return <FaxesList faxes={filteredFaxes} />;
```

### 10. الملفات التي تحتاج تحديث لاحق:

- ✅ `src/App.jsx` - تم التحديث
- ✅ `src/components/faxes/FaxGrid.jsx` - تم التحديث
- ⏳ `src/components/faxes/UploadFaxModal.jsx` - يحتاج تحديث
- ⏳ `src/components/faxes/FilterFaxModal.jsx` - يحتاج تحديث
- ⏳ `src/components/faxes/FaxDetailModal.jsx` - جزئياً (يستخدم MainPage للحذف)
- ⏳ `src/components/faxes/FaxRepliesSection.jsx` - يحتاج تحديث
- ⏳ `src/components/main/MainRemindersSection.jsx` - يحتاج تحديث
- ⏳ `src/components/main/MainClonedFilesSection.jsx` - يحتاج تحديث

### 11. ملاحظات مهمة:

#### **التزامن التلقائي:**
- عند استدعاء أي API، يتم تحديث `filteredFaxes` state تلقائياً
- لا حاجة لتحديث يدوي للقوائم

#### **الأداء:**
- العمليات asynchronous
- معالجة الأخطاء مدمجة
- Loading states مدمجة

#### **التوافق:**
- يعمل مع Electron IPC
- يعمل مع HTTP APIs (browser dev mode)
- التبديل تلقائي حسب البيئة

### 12. الاختبار:

#### **سيناريوهات الاختبار:**
1. ✅ حذف فاكس واحد من المودال
2. ✅ حذف فاكسات متعددة من التحديد
3. ✅ عرض قائمة الفاكسات
4. ⏳ رفع فاكس جديد
5. ⏳ فلترة صفحات الفاكس
6. ⏳ تحديث اسم الفاكس
7. ⏳ إضافة ملاحظة للفاكس

### 13. الخطوات التالية:

1. **تحديث UploadFaxModal:**
   - استخدام `uploadOriginalFax` API
   - معالجة الملفات والصور
   - عرض progress bar

2. **تحديث FilterFaxModal:**
   - استخدام `createFilteredFax` API
   - فلترة الصفحات
   - إنشاء فاكسات مفلترة

3. **تحديث FaxDetailModal:**
   - استخدام `updateFilteredFax` للاسم
   - استخدام `updateFilteredFax` للملاحظات
   - عرض البيانات من الباك إند

4. **إزالة AppStateContext للفاكسات:**
   - إزالة `filteredFaxes` من `appState`
   - إزالة functions غير مستخدمة
   - تنظيف الكود

## الخلاصة:

✅ **تم بنجاح:**
- تحويل عمليات الحذف إلى الباك إند
- تحويل عرض البيانات إلى الباك إند
- إزالة الاعتماد على التخزين المحلي

⏳ **قيد العمل:**
- رفع الفاكسات الأصلية
- فلترة الصفحات
- تحديث البيانات

🎯 **الهدف:**
جميع العمليات المتعلقة بالفاكسات تتم عبر الباك إند بدون أي تخزين محلي.
