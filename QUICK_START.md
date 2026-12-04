# Quick Start - Migration Guide

## ✅ تم الانتهاء

تم بنجاح إزالة `appState` من جميع مكونات الفاكسات واستبدالها بـ Backend APIs.

## 🚀 ما تحتاج معرفته

### 1. Props الجديدة

بعض المكونات تحتاج props جديدة:

```jsx
// FaxCard, FaxDetailModal, OriginalFaxSection
<Component isInList={boolean} />

// DeleteFaxModal
<DeleteFaxModal originalFaxId={id} />
```

### 2. دالة مساعدة للقوائم

أضف هذه الدالة في المكون الأب:

```jsx
const checkIfInList = (itemId, itemType) => {
  return lists.some(list => 
    list.items?.some(item => 
      item.type === itemType && item.itemId === itemId
    )
  );
};
```

### 3. مثال كامل

```jsx
import FaxCard from './components/faxes/FaxCard';

function MyComponent() {
  const [lists, setLists] = useState([]);
  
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
      isInList={checkIfInList(fax.id, 'fax')}
      onSelect={handleSelect}
      onFavorite={handleAddToLists}
      onClick={handleViewDetails}
    />
  );
}
```

## 🎯 الفوائد

- ✅ يعمل في dev و production
- ✅ البيانات من database مباشرة
- ✅ كود أنظف وأسهل
- ✅ أمان أفضل

## 📋 تفاصيل أكثر

راجع:
- `CHANGES_SUMMARY_AR.md` - الملخص الكامل بالعربية
- `REFACTORING_SUMMARY.md` - التفاصيل التقنية
- `src/components/faxes/README_MIGRATION.md` - دليل الاستخدام
