/**
 * AddToListsModal Component
 * نافذة اختيار القوائم لإضافة عنصر إليها
 */

import { useState, useEffect } from 'react';
import listsAPI from '../../services/listsAPI';
import Modal from './Modal';
import Button from './Button';
import './AddToListsModal.css';

const AddToListsModal = ({ isOpen, onClose, item }) => {
  const [lists, setLists] = useState([]);
  const [selectedLists, setSelectedLists] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // استخراج item_type و file_id بشكل صحيح من العنصر
  const getItemDetails = () => {
    if (!item) return null;
    
    // تحديد نوع العنصر
    let itemType = item.type || item.item_type;
    let fileId = item.id || item.file_id;
    
    // إذا كان فاكس مفلتر
    if (item.filtered_fax_id || itemType === 'filtered_fax' || itemType === 'fax') {
      itemType = 'filtered_fax';
      fileId = item.file_id || item.id;
    }
    // إذا كان فاكس أصلي
    else if (item.original_fax_id || itemType === 'original_fax' || itemType === 'originalFax') {
      itemType = 'original_fax';
      fileId = item.file_id || item.id;
    }
    // إذا كان رد
    else if (item.reply_id || itemType === 'reply') {
      itemType = 'reply';
      fileId = item.file_id || item.id;
    }
    // إذا كان مجلد
    else if (itemType === 'folder') {
      itemType = 'folder';
      fileId = item.id || item.file_id;
    }
    // إذا كان ملف عادي
    else {
      itemType = 'file';
      fileId = item.id || item.file_id;
    }
    
    console.log('Item details:', { itemType, fileId, originalItem: item }); // للتشخيص
    
    return { itemType, fileId };
  };

  // تحميل القوائم والقوائم المحددة عند فتح المودال
  useEffect(() => {
    if (isOpen && item) {
      loadLists();
    }
  }, [isOpen, item]);

  const loadLists = async () => {
    try {
      setLoading(true);
      setError('');
      
      const itemDetails = getItemDetails();
      if (!itemDetails) {
        setError('بيانات العنصر غير صحيحة');
        return;
      }
      
      const { itemType, fileId } = itemDetails;
      
      // جلب كل القوائم
      const listsResult = await listsAPI.getAll();
      
      if (!listsResult.success) {
        setError('فشل في تحميل القوائم');
        return;
      }
      
      setLists(listsResult.data || []);
      
      // جلب القوائم التي يوجد فيها العنصر حالياً
      const itemListsResult = await listsAPI.getItemLists({
        item_type: itemType,
        file_id: fileId
      });
      
      if (itemListsResult.success && itemListsResult.data) {
        // استخراج IDs القوائم
        const currentListIds = itemListsResult.data.lists?.map(list => list.id) || [];
        setSelectedLists(currentListIds);
      }
    } catch (err) {
      console.error('Error loading lists:', err);
      setError('حدث خطأ أثناء تحميل القوائم');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleList = (listId) => {
    if (selectedLists.includes(listId)) {
      setSelectedLists(selectedLists.filter(id => id !== listId));
    } else {
      setSelectedLists([...selectedLists, listId]);
    }
  };

  const handleSave = async () => {
    if (!item) return;

    const itemDetails = getItemDetails();
    if (!itemDetails) {
      setError('بيانات العنصر غير صحيحة');
      return;
    }
    
    const { itemType, fileId } = itemDetails;

    setLoading(true);
    setError('');
    setSuccessMessage('');

    try {
      // جلب القوائم الحالية التي يوجد فيها العنصر
      const itemListsResult = await listsAPI.getItemLists({
        item_type: itemType,
        file_id: fileId
      });
      
      const currentListIds = itemListsResult.success && itemListsResult.data?.lists 
        ? itemListsResult.data.lists.map(list => list.id) 
        : [];

      // تحديد القوائم التي يجب إضافة العنصر إليها
      const listsToAdd = selectedLists.filter(id => !currentListIds.includes(id));
      
      // تحديد القوائم التي يجب إزالة العنصر منها
      const listsToRemove = currentListIds.filter(id => !selectedLists.includes(id));

      console.log('Save operation:', { 
        itemType, 
        fileId, 
        listsToAdd, 
        listsToRemove,
        selectedLists,
        currentListIds
      }); // للتشخيص

      // إضافة العنصر للقوائم الجديدة
      for (const listId of listsToAdd) {
        const result = await listsAPI.addItem(listId, {
          item_type: itemType,
          file_id: fileId
        });
        
        if (!result.success) {
          console.error(`Failed to add item to list ${listId}:`, result.error);
        }
      }

      // إزالة العنصر من القوائم المحذوفة
      for (const listId of listsToRemove) {
        const result = await listsAPI.removeItem(listId, {
          item_type: itemType,
          file_id: fileId
        });
        
        if (!result.success) {
          console.error(`Failed to remove item from list ${listId}:`, result.error);
        }
      }

      setSuccessMessage('✓ تم الحفظ بنجاح');
      
      // إخفاء رسالة النجاح بعد 2 ثانية
      setTimeout(() => {
        setSuccessMessage('');
      }, 2000);
      
    } catch (err) {
      console.error('Error updating lists:', err);
      setError('حدث خطأ أثناء تحديث القوائم');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedLists([]);
    setError('');
    setSuccessMessage('');
    onClose();
  };

  if (!item) return null;

  // استخراج اسم العنصر بشكل صحيح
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
  
  const itemName = getItemName();

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={handleClose} 
      title="إضافة إلى القوائم"
      modalId={`add-to-lists-${item?.type}-${item?.id}`}
      closeOnOverlayClick={true}
    >
      <div className="add-to-lists-content">
        <div className="add-to-lists-item-info">
          <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor">
            {(() => {
              const details = getItemDetails();
              const type = details?.itemType || item.type;
              
              if (type === 'folder') {
                return (
                  <>
                    <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H10l2 2h7.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/>
                  </>
                );
              } else if (type === 'filtered_fax' || type === 'fax') {
                return (
                  <>
                    <path d="M14 3v4a1 1 0 0 0 1 1h4" />
                    <path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2" />
                    <path d="M11 14a2 2 0 1 0 2 2" />
                    <path d="M11 10h1" />
                  </>
                );
              } else if (type === 'original_fax' || type === 'originalFax') {
                return (
                  <>
                    <path d="M14 3v4a1 1 0 0 0 1 1h4"/>
                    <path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2"/>
                  </>
                );
              } else if (type === 'reply') {
                return (
                  <>
                    <path d="M14 3v4a1 1 0 0 0 1 1h4" />
                    <path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2" />
                    <path d="M9 11h6" />
                    <path d="M9 15h4" />
                  </>
                );
              } else {
                return (
                  <>
                    <path d="M14 3v4a1 1 0 0 0 1 1h4" />
                    <path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2" />
                  </>
                );
              }
            })()}
          </svg>
          <span>{itemName}</span>
        </div>

        {lists.length === 0 ? (
          <div className="add-to-lists-empty">
            <svg className="svg-icon-lg" viewBox="0 0 24 24" fill="currentColor">
              <path d="M9 5h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2h-2" />
              <path d="M9 3m0 2a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v0a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2z" />
            </svg>
            <p>لا توجد قوائم متاحة</p>
            <p className="empty-hint">قم بإنشاء قائمة أولاً من قسم القوائم</p>
          </div>
        ) : (
          <div className="add-to-lists-grid">
            <p className="add-to-lists-label">اختر القوائم:</p>
            <div className="lists-buttons-grid">
              {lists.map(list => (
                <button
                  key={list.id}
                  type="button"
                  className={`list-button ${selectedLists.includes(list.id) ? 'selected' : ''} ${list.is_default ? 'default' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleList(list.id);
                  }}
                  disabled={loading}
                >
                  {list.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {error && (
          <div className="error-message" style={{ marginTop: '10px', color: '#ef4444' }}>
            {error}
          </div>
        )}

        {successMessage && (
          <div className="success-message" style={{ 
            marginTop: '10px', 
            color: '#10b981', 
            background: '#d1fae5',
            padding: '10px 14px',
            borderRadius: '6px',
            fontSize: '13px',
            fontWeight: '500',
            textAlign: 'center'
          }}>
            {successMessage}
          </div>
        )}
      </div>

      <div className="modal-actions" style={{ marginTop: '20px' }}>
        <Button 
          type="button" 
          variant="primary" 
          onClick={(e) => {
            e.stopPropagation();
            handleSave();
          }} 
          disabled={loading || lists.length === 0}
        >
          {loading ? 'جاري الحفظ...' : 'حفظ'}
        </Button>
        <Button 
          type="button" 
          variant="secondary" 
          onClick={(e) => {
            e.stopPropagation();
            handleClose();
          }} 
          disabled={loading}
        >
          إلغاء
        </Button>
      </div>
    </Modal>
  );
};

export default AddToListsModal;
