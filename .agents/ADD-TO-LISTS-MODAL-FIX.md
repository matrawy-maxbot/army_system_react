# ✅ إصلاح AddToListsModal

## 🐛 المشكلة

المودال لم يكن يعمل بشكل صحيح مع الفاكسات والردود لأن:

1. ❌ كان يستخدم `item.type` و `item.id` مباشرة
2. ❌ الفاكسات لها `file_id` مختلف عن `id`
3. ❌ أنواع العناصر مختلفة (`filtered_fax`, `original_fax`, `reply`, `file`)
4. ❌ لم يكن يتعرف على أنواع العناصر بشكل صحيح

---

## ✅ الحل

### **1. إضافة دالة `getItemDetails()`**

```javascript
const getItemDetails = () => {
  if (!item) return null;
  
  let itemType = item.type || item.item_type;
  let fileId = item.id || item.file_id;
  
  // تحديد نوع العنصر بدقة
  if (item.filtered_fax_id || itemType === 'filtered_fax' || itemType === 'fax') {
    itemType = 'filtered_fax';
    fileId = item.file_id || item.id;
  }
  else if (item.original_fax_id || itemType === 'original_fax' || itemType === 'originalFax') {
    itemType = 'original_fax';
    fileId = item.file_id || item.id;
  }
  else if (item.reply_id || itemType === 'reply') {
    itemType = 'reply';
    fileId = item.file_id || item.id;
  }
  else {
    itemType = 'file';
    fileId = item.id || item.file_id;
  }
  
  return { itemType, fileId };
};
```

### **2. استخدام الدالة في `loadLists()`**

```javascript
const loadLists = async () => {
  const itemDetails = getItemDetails();
  if (!itemDetails) {
    setError('بيانات العنصر غير صحيحة');
    return;
  }
  
  const { itemType, fileId } = itemDetails;
  
  // استخدام القيم الصحيحة
  const itemListsResult = await listsAPI.getItemLists({
    item_type: itemType,
    file_id: fileId
  });
};
```

### **3. استخدام الدالة في `handleSave()`**

```javascript
const handleSave = async () => {
  const itemDetails = getItemDetails();
  const { itemType, fileId } = itemDetails;
  
  // إضافة/إزالة بالقيم الصحيحة
  await listsAPI.addItem(listId, {
    item_type: itemType,
    file_id: fileId
  });
};
```

### **4. إصلاح عرض اسم العنصر**

```javascript
const getItemName = () => {
  if (item.name) return item.name;
  if (item.fileName) return item.fileName;
  if (item.faxNumber) return `فاكس رقم ${item.faxNumber}`;
  
  const itemDetails = getItemDetails();
  if (itemDetails) {
    return `${itemDetails.itemType} #${itemDetails.fileId}`;
  }
  
  return 'عنصر';
};
```

### **5. إصلاح تحديد الأيقونة**

```javascript
{(() => {
  const details = getItemDetails();
  const type = details?.itemType || item.type;
  
  if (type === 'filtered_fax' || type === 'fax') {
    // أيقونة فاكس مفلتر
  } else if (type === 'original_fax' || type === 'originalFax') {
    // أيقونة فاكس أصلي
  } else if (type === 'reply') {
    // أيقونة رد
  } else {
    // أيقونة ملف عادي
  }
})()}
```

### **6. إصلاح `list.isDefault` → `list.is_default`**

```javascript
className={`list-button ${list.is_default ? 'default' : ''}`}
```

---

## 🔧 إصلاح listsAPI.js

### **تحديث IPC calls:**

```javascript
// addItem
if (mode === 'http') {
  // HTTP
} else {
  const result = await window.api.lists.addItem({ 
    list_id: listId, 
    item_type: item.item_type,
    file_id: item.file_id
  });
}

// removeItem
if (mode === 'http') {
  // HTTP
} else {
  const result = await window.api.lists.removeItem({ 
    list_id: listId, 
    item_type: data.item_type,
    file_id: data.file_id
  });
}

// getItemLists
if (mode === 'http') {
  // HTTP
} else {
  const result = await window.api.lists.getItemLists(data);
}
```

---

## 📊 أنواع العناصر المدعومة

| النوع في DB | الأسماء البديلة | مثال |
|------------|-----------------|------|
| `filtered_fax` | `fax`, `filtered_fax` | فاكس مفلتر |
| `original_fax` | `originalFax`, `original_fax` | فاكس أصلي |
| `reply` | `reply` | رد على فاكس |
| `file` | `file` | ملف عادي |

---

## 🧪 الاختبار

### **1. اختبر مع فاكس مفلتر:**
```javascript
const item = {
  id: 123,
  file_id: 456,
  type: 'filtered_fax',
  name: 'فاكس مهم'
};
```

### **2. اختبر مع فاكس أصلي:**
```javascript
const item = {
  id: 789,
  file_id: 101,
  type: 'original_fax',
  faxNumber: '1234'
};
```

### **3. اختبر مع رد:**
```javascript
const item = {
  id: 112,
  file_id: 113,
  type: 'reply',
  name: 'رد على الفاكس'
};
```

---

## ✅ النتيجة

الآن المودال يعمل بشكل صحيح مع:
- ✅ الفاكسات المفلترة
- ✅ الفاكسات الأصلية
- ✅ الردود
- ✅ الملفات العادية

وجميع العمليات تعمل:
- ✅ تحميل القوائم
- ✅ تحديد القوائم الحالية التي يوجد فيها العنصر
- ✅ إضافة العنصر لقوائم جديدة
- ✅ إزالة العنصر من قوائم
- ✅ عرض الاسم والأيقونة الصحيحة

---

## 🐛 Console Logs للتشخيص

أضفنا console logs للتشخيص:

```javascript
console.log('Item details:', { itemType, fileId, originalItem: item });
console.log('Save operation:', { 
  itemType, 
  fileId, 
  listsToAdd, 
  listsToRemove 
});
```

إذا واجهت مشاكل، تحقق من Console (F12) لرؤية هذه الـ logs!

---

تم! 🎉
