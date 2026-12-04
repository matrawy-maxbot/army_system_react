# إصلاح مشكلة حفظ الفاكسات المفلترة

## المشكلة
عند اختيار الفاكسات من الفاكس الأصلي والضغط على حفظ، كان يظهر الخطأ التالي:
```
POST http://localhost:3001/api/filtered-faxes 400 (Bad Request)
Failed to create filtered fax: original_fax_id, name, and page_numbers are required
```

## السبب
كان الكود يرسل بيانات بصيغة خاطئة لا تتطابق مع ما يتوقعه الـ API:

### البيانات المُرسلة (خاطئة):
```javascript
{
  original_fax_id: 1,
  file_id: undefined,
  page_number: 5,           // رقم واحد فقط
  is_primary_page: 1,
  custom_name: "فاكس 1"
}
```

### البيانات المتوقعة (صحيحة):
```javascript
{
  original_fax_id: 1,
  name: "فاكس 1",
  page_numbers: [5, 7, 9],  // array من الأرقام
  note: ""
}
```

## الحل

تم تحديث الملفات التالية:

### 1. `src/components/faxes/FilterFaxModal.jsx`
- تم تحديث دالة `handleConfirm` لجمع كل أرقام الصفحات (الأساسية + التابعة)
- تم إرسال البيانات بالصيغة الصحيحة:
  ```javascript
  const result = await createFilteredFax({
      original_fax_id: originalFaxId,
      name: fax.name,
      page_numbers: allPageNumbers,  // array كامل
      note: fax.note || ''
  });
  ```

### 2. `src/context/MainPageContext.jsx`
- تم تحديث دالة `createFilteredFax` لاستقبال وإرسال البيانات بالصيغة الصحيحة

### 3. `src/services/filteredFaxesAPI.js`
- تم تحديث `httpFilteredFaxesAPI.create` لإرسال البيانات المطلوبة فقط
- تم تحديث `electronFilteredFaxesAPI.create` بنفس الصيغة
- تم إصلاح أسماء IPC handlers لتتطابق مع الـ backend:
  - `filteredFaxes:getById` → `filtered-faxes:get-by-id`
  - `filteredFaxes:getAll` → `filtered-faxes:get-all`
  - وباقي الـ handlers...

## النتيجة
الآن عند اختيار الصفحات وإنشاء فاكسات مفلترة والضغط على "حفظ":
- ✅ يتم إرسال البيانات بالصيغة الصحيحة
- ✅ الـ API يقبل الطلب
- ✅ يتم إنشاء الفاكسات المفلترة بنجاح
- ✅ يظهر إشعار النجاح

## الملفات المُعدّلة
1. `src/components/faxes/FilterFaxModal.jsx`
2. `src/context/MainPageContext.jsx`
3. `src/services/filteredFaxesAPI.js`
