import React, { useState, useEffect } from 'react';
import listsAPI from '../../services/listsAPI';
import ListCard from './ListCard';
import AddListModal from './AddListModal';
import ListItemsView from './ListItemsView';
import ConfirmDeleteModal from '../common/ConfirmDeleteModal';
import ReorderListsModal from './ReorderListsModal';

const ListsView = () => {
    const [lists, setLists] = useState([]);
    const [showAddModal, setShowAddModal] = useState(false);
    const [selectedList, setSelectedList] = useState(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [listToDelete, setListToDelete] = useState(null);
    const [showReorderModal, setShowReorderModal] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        loadLists();
    }, []);

    const loadLists = async () => {
        try {
            setLoading(true);
            const result = await listsAPI.getAll();
            
            console.log('Lists API result:', result); // للتشخيص
            
            if (result.success && result.data) {
                // التأكد من أن result.data هو array
                const listsData = Array.isArray(result.data) ? result.data : [];
                setLists(listsData);
            } else {
                console.error('Error loading lists:', result.error);
                setLists([]);
            }
        } catch (error) {
            console.error('Error loading lists:', error);
            setLists([]);
        } finally {
            setLoading(false);
        }
    };

    const handleAddList = async (listName) => {
        try {
            const result = await listsAPI.create({
                name: listName,
                is_default: false,
                is_system: false
            });

            if (result.success) {
                await loadLists();
                setShowAddModal(false);
            } else {
                // عرض رسالة الخطأ من الباك اند
                if (result.error === 'List name must be unique') {
                    alert('يوجد قائمة بنفس الاسم بالفعل');
                } else {
                    alert(result.error || 'حدث خطأ أثناء إضافة القائمة');
                }
            }
        } catch (error) {
            console.error('Error adding list:', error);
            alert('حدث خطأ أثناء إضافة القائمة');
        }
    };

    const handleDeleteList = async (listId) => {
        const list = lists.find(l => l.id === listId);
        
        if (!list) return;
        
        // التحقق من أنها ليست قائمة نظامية
        if (list.is_system === 1 || list.is_default === 1) {
            alert('لا يمكن حذف القوائم النظامية');
            return;
        }

        setListToDelete(list);
        setShowDeleteModal(true);
    };

    const confirmDeleteList = async () => {
        if (!listToDelete) return;

        try {
            const result = await listsAPI.delete(listToDelete.id);
            
            if (result.success) {
                await loadLists();
            } else {
                alert(result.error || 'حدث خطأ أثناء حذف القائمة');
            }
        } catch (error) {
            console.error('Error deleting list:', error);
            alert('حدث خطأ أثناء حذف القائمة');
        } finally {
            setShowDeleteModal(false);
            setListToDelete(null);
        }
    };

    const handleOpenList = (list) => {
        setSelectedList(list);
    };

    const handleCloseListItems = () => {
        setSelectedList(null);
        loadLists(); // إعادة تحميل لتحديث عدد العناصر
    };

    const handleSaveOrder = async (orderedLists) => {
        try {
            // تحويل البيانات للصيغة المطلوبة من API
            const listOrders = orderedLists.map((list, index) => ({
                id: list.id,
                order: index
            }));

            const result = await listsAPI.updateSortOrder(listOrders);
            
            if (result.success) {
                await loadLists();
            } else {
                alert(result.error || 'حدث خطأ أثناء حفظ الترتيب');
            }
        } catch (error) {
            console.error('Error saving lists order:', error);
            alert('حدث خطأ أثناء حفظ الترتيب');
        }
    };

    return (
        <div className="lists-section">
            <div className="lists-header">
                <h2>
                    <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M9 5h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2h-2" />
                        <path d="M9 3m0 2a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v0a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2z" />
                    </svg>
                    القوائم
                    <span className="files-count">({lists.length})</span>
                </h2>
                <div className="lists-header-actions">
                    {lists.length > 1 && (
                        <button className="btn-reorder" onClick={() => setShowReorderModal(true)}>
                            <svg className="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M3 8h18" />
                                <path d="M3 16h18" />
                                <path d="M11 3v18" />
                            </svg>
                            إعادة الترتيب
                        </button>
                    )}
                    <button className="btn-add-category" onClick={() => setShowAddModal(true)}>
                        <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 5a1 1 0 0 1 1 1v5h5a1 1 0 0 1 0 2h-5v5a1 1 0 0 1 -2 0v-5h-5a1 1 0 0 1 0 -2h5v-5a1 1 0 0 1 1 -1" />
                        </svg>
                        إنشاء قائمة جديدة
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="loading-container">
                    <p>جاري التحميل...</p>
                </div>
            ) : (
                <div className="lists-grid">
                    {lists.map((list) => (
                        <ListCard
                            key={list.id}
                            list={list}
                            onOpen={() => handleOpenList(list)}
                            onDelete={() => handleDeleteList(list.id)}
                        />
                    ))}
                </div>
            )}

            {showAddModal && (
                <AddListModal
                    onClose={() => setShowAddModal(false)}
                    onSave={handleAddList}
                />
            )}

            {selectedList && (
                <ListItemsView
                    list={selectedList}
                    onClose={handleCloseListItems}
                />
            )}

            <ConfirmDeleteModal
                isOpen={showDeleteModal}
                onClose={() => {
                    setShowDeleteModal(false);
                    setListToDelete(null);
                }}
                onConfirm={confirmDeleteList}
                title="تأكيد حذف القائمة"
                message="هل أنت متأكد من حذف هذه القائمة؟"
                itemName={listToDelete?.name}
                itemCount={listToDelete?.items_count > 0 ? `تحتوي على ${listToDelete.items_count} عنصر` : null}
                warningNote="لا يمكن التراجع عن هذا الإجراء"
            />

            {showReorderModal && (
                <ReorderListsModal
                    lists={lists}
                    onClose={() => setShowReorderModal(false)}
                    onSave={handleSaveOrder}
                />
            )}
        </div>
    );
};

export default ListsView;
