# Faxes Components - Backend Integration Guide

## 📌 نظرة عامة

تم تحديث جميع مكونات الفاكسات في هذا المجلد لاستخدام Backend APIs بدلاً من `appState` المحلي.

## ✅ الملفات المُحدّثة

### المكونات الرئيسية:
- `FaxCard.jsx`
- `FaxDetailModal.jsx`
- `DeleteFaxModal.jsx`
- `OriginalFaxSection.jsx`
- `FilterFaxModal.jsx`
- `SelectFaxModal.jsx`
- `SelectTemplateModal.jsx`
- `ReplyDetailModal.jsx`

### المكونات غير المتأثرة (لا تستخدم appState أصلاً):
- `FaxGrid.jsx`
- `FaxRepliesSection.jsx`
- `ReplyCard.jsx`
- `UploadFaxModal.jsx`

## 🔧 كيفية الاستخدام

### مثال 1: استخدام FaxCard

```jsx
import FaxCard from './components/faxes/FaxCard';

function MyComponent() {
  const [lists, setLists] = useState([]);
  
  // دالة للتحقق من وجود الفاكس في القوائم
  const checkIfInList = (itemId, itemType) => {
    return lists.some(list => 
      list.items?.some(item => 
        item.type === itemType && item.itemId === itemId
      )
    );
  };
  
  return (
    <FaxCard
      fax={fax}
      isSelected={selectedIds.includes(fax.id)}
      onSelect={handleSelect}
      onFavorite={handleAddToLists}
      onClick={handleViewDetails}
      onPrint={handlePrint}
      onOpenFolder={handleOpenFolder}
      isInList={checkIfInList(fax.id, 'fax')}  // ← مطلوب
    />
  );
}
```

### مثال 2: استخدام FaxDetailModal

```jsx
import FaxDetailModal from './components/faxes/FaxDetailModal';

function MyComponent() {
  const [selectedFaxId, setSelectedFaxId] = useState(null);
  const [lists, setLists] = useState([]);
  
  const checkIfInList = (itemId, itemType) => {
    return lists.some(list => 
      list.items?.some(item => 
        item.type === itemType && item.itemId === itemId
      )
    );
  };
  
  return (
    <FaxDetailModal
      isOpen={!!selectedFaxId}
      onClose={() => setSelectedFaxId(null)}
      faxId={selectedFaxId}
      isInList={checkIfInList(selectedFaxId, 'fax')}  // ← مطلوب
      onAddToLists={handleAddToLists}
      onDelete={handleDelete}
    />
  );
}
```

### مثال 3: استخدام DeleteFaxModal

```jsx
import DeleteFaxModal from './components/faxes/DeleteFaxModal';

function MyComponent() {
  const [originalFaxId, setOriginalFaxId] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  
  return (
    <DeleteFaxModal
      isOpen={showDeleteModal}
      onClose={() => setShowDeleteModal(false)}
      originalFaxId={originalFaxId}  // ← مطلوب بدلاً من استخدام appState
    />
  );
}
```

## 📊 Data Flow الجديد

```
Component
   ↓
useMainPage() / useTemplates()
   ↓
Context APIs
   ↓
Backend Service (originalFaxesAPI, filteredFaxesAPI, etc.)
   ↓
Electron IPC (production) أو HTTP API (dev mode)
   ↓
Backend Server
   ↓
Database
```

## 🔌 دعم كلا الوضعين

جميع المكونات تعمل في:

### Dev Mode (HTTP):
```javascript
// في originalFaxesAPI.js مثلاً
const API_BASE_URL = 'http://localhost:3001/api';

async getById(id) {
  const response = await fetch(`${API_BASE_URL}/original-faxes/${id}`);
  return await response.json();
}
```

### Production (Electron):
```javascript
async getById(id) {
  return await window.electron.ipcRenderer.invoke('originalFaxes:getById', id);
}
```

## 📝 Props الجديدة المطلوبة

| المكون | Prop الجديد | النوع | الوصف |
|--------|-------------|-------|-------|
| FaxCard | `isInList` | boolean | هل الفاكس موجود في أي قائمة |
| FaxDetailModal | `isInList` | boolean | هل الفاكس موجود في أي قائمة |
| OriginalFaxSection | `isInList` | boolean | هل الفاكس الأصلي موجود في أي قائمة |
| DeleteFaxModal | `originalFaxId` | string/number | ID الفاكس الأصلي |

## 🎯 الفوائد

1. **موحد**: نفس الكود يعمل في dev و production
2. **آمن**: جميع العمليات تمر عبر backend
3. **نظيف**: لا توجد نسخ مكررة من البيانات
4. **قابل للصيانة**: سهل الفهم والتطوير
5. **سريع**: تحميل البيانات عند الحاجة فقط

## ⚠️ ملاحظات مهمة

1. **القوائم (Lists)**: يجب على المكون الأب إدارة حالة القوائم وتمرير `isInList` prop
2. **IDs**: استخدم IDs من database بدلاً من الاعتماد على appState
3. **التوافق**: المكونات تدعم كلا التنسيقين (snake_case و camelCase)
4. **الأخطاء**: جميع APIs ترجع `{ success: boolean, data: any, error?: string }`

## 🧪 الاختبار

للتأكد من أن كل شيء يعمل:

1. اختبر في dev mode (`npm start`)
2. اختبر في production mode (`npm run electron`)
3. تأكد من عمل جميع العمليات:
   - عرض الفاكسات
   - إضافة فاكس
   - تحديث فاكس
   - حذف فاكس
   - إنشاء رد
   - إدارة المرفقات

## 📚 المزيد

راجع الملفات التالية للمزيد من التفاصيل:
- `REFACTORING_SUMMARY.md` - ملخص التغييرات
- `MIGRATION_CHECKLIST.md` - قائمة التحقق الكاملة
- `src/services/README.md` - توثيق الـ APIs (إن وُجد)
