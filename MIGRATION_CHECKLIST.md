# قائمة التحقق - Migration من appState إلى Backend APIs

## ✅ الملفات المُنجزة

### 1. FaxCard.jsx
- ✅ إزالة `useAppState`
- ✅ إضافة `isInList` prop
- ✅ إزالة منطق فحص القوائم المحلي

### 2. DeleteFaxModal.jsx  
- ✅ إزالة `useAppState`
- ✅ استخدام `useMainPage()` hooks
- ✅ استخدام `deleteOriginalFax` API
- ✅ تحميل البيانات من API بدلاً من appState
- ✅ إصلاح `useEffect` import

### 3. FaxDetailModal.jsx
- ✅ إزالة `useAppState`
- ✅ استخدام APIs من MainPageContext
- ✅ تحميل الصفحات عبر `getFilteredFaxPages`
- ✅ إضافة `isInList` prop
- ✅ تخزين البيانات في local state

### 4. OriginalFaxSection.jsx
- ✅ إزالة `useAppState`
- ✅ إضافة `isInList` prop
- ✅ الاعتماد على `useMainPage()` فقط

### 5. SelectFaxModal.jsx
- ✅ إزالة `useAppState`
- ✅ استخدام `thumbnail_url` مباشرة من database
- ✅ دعم كلا التنسيقين (snake_case و camelCase)

### 6. SelectTemplateModal.jsx
- ✅ إزالة `useAppState`
- ✅ استخدام `useTemplates()` context
- ✅ دعم كلا التنسيقين للأرقام

### 7. ReplyDetailModal.jsx
- ✅ إزالة `useAppState`
- ✅ استخدام APIs من MainPageContext
- ✅ تحميل الفاكس المرتبط من API
- ✅ إزالة كل `updateState()` calls
- ✅ إدارة المرفقات عبر APIs

### 8. FilterFaxModal.jsx
- ✅ إزالة `useAppState`
- ✅ استخدام APIs فقط
- ✅ إزالة fallback إلى appState

### 9. services/index.js
- ✅ إضافة تصدير جميع الـ APIs

## 📋 Props الجديدة المطلوبة

### للمكونات التي تستخدم FaxCard:
```jsx
<FaxCard 
  fax={fax}
  isInList={checkIfInList(fax.id, 'fax')}
  // ... باقي الـ props
/>
```

### للمكونات التي تستخدم FaxDetailModal:
```jsx
<FaxDetailModal
  faxId={faxId}
  isInList={checkIfInList(faxId, 'fax')}
  // ... باقي الـ props
/>
```

### للمكونات التي تستخدم OriginalFaxSection:
```jsx
<OriginalFaxSection
  isInList={checkIfInList(originalFaxId, 'originalFax')}
  // ... باقي الـ props
/>
```

### للمكونات التي تستخدم DeleteFaxModal:
```jsx
<DeleteFaxModal
  originalFaxId={originalFaxId}  // مطلوب بدلاً من استخدام appState
  // ... باقي الـ props
/>
```

## 🔄 MainPageContext المطلوبة

تأكد من توفر هذه الدوال في `MainPageContext`:

```javascript
// Original Faxes
- getOriginalFax(id)
- deleteOriginalFax(id)
- getOriginalFaxPageCount(id)

// Filtered Faxes
- getFilteredFax(id)
- getFilteredFaxPages(id)
- updateFilteredFax(id, data)
- deleteFilteredFax(id)
- createFilteredFax(data)
- getFilteredFaxWithReply(id)

// Replies
- getReply(id)
- updateReply(id, data)
- deleteReply(id)
- createReply(data)
- updateReplyStatus(id, status)
- getReplyAttachments(id)
- addReplyAttachment(id, attachment)
- removeReplyAttachment(id, attachmentId)
```

## 🎯 الفوائد المكتسبة

1. ✅ **Single Source of Truth**: البيانات تأتي من database فقط
2. ✅ **دعم Dev & Production**: يعمل مع HTTP و Electron IPC
3. ✅ **كود أنظف**: منطق واضح ومنظم
4. ✅ **قابلية الصيانة**: سهولة إضافة features جديدة
5. ✅ **الأمان**: جميع العمليات تمر عبر backend

## ⚠️ ملاحظات مهمة

1. يجب على المكون الأب إدارة حالة القوائم (lists)
2. يجب تمرير `isInList` كـ prop لجميع المكونات التي تحتاجها
3. جميع المكونات الآن تحمّل بياناتها من APIs
4. لا يوجد اعتماد على `appState` للبيانات الأساسية

## 📝 الخطوات التالية

1. ✅ تحديث المكونات الأب لتمرير `isInList` prop
2. ⏳ اختبار جميع السيناريوهات في dev mode
3. ⏳ اختبار جميع السيناريوهات في production mode
4. ⏳ التأكد من أن جميع endpoints تعمل بشكل صحيح
5. ⏳ توثيق الـ APIs المستخدمة
