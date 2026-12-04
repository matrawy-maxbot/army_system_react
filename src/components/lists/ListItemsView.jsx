import React, { useState, useEffect } from 'react';
import listsAPI from '../../services/listsAPI';
import filteredFaxesAPI from '../../services/filteredFaxesAPI';
import repliesAPI from '../../services/repliesAPI';
import FileDetailModal from '../archive/FileDetailModal';
import FolderViewModal from '../archive/FolderViewModal';
import FaxDetailModal from '../faxes/FaxDetailModal';

const ListItemsView = ({ list, onClose }) => {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [showFileModal, setShowFileModal] = useState(false);
    const [showFolderModal, setShowFolderModal] = useState(false);
    const [showFaxModal, setShowFaxModal] = useState(false);

    useEffect(() => {
        loadItems();
    }, [list]);

    const loadItems = async () => {
        try {
            setLoading(true);
            const result = await listsAPI.getItems(list.id);
            
            if (result.success && result.data) {
                // البيانات تأتي مع معلومات الملف من الـ JOIN
                setItems(result.data);
            } else {
                console.error('Error loading items:', result.error);
                setItems([]);
            }
        } catch (error) {
            console.error('Error loading items:', error);
            setItems([]);
        } finally {
            setLoading(false);
        }
    };

    const handleRemoveItem = async (item) => {
        try {
            const result = await listsAPI.removeItem(list.id, {
                item_type: item.item_type,
                file_id: item.file_id
            });
            
            if (result.success) {
                await loadItems();
            } else {
                alert(result.error || 'حدث خطأ أثناء إزالة العنصر');
            }
        } catch (error) {
            console.error('Error removing item:', error);
            alert('حدث خطأ أثناء إزالة العنصر');
        }
    };

    const handleItemClick = (item) => {
        // For folders, open folder modal
        if (item.item_type === 'folder') {
            setSelectedItem(item);
            setShowFolderModal(true);
        }
        // For filtered_fax, open fax detail modal
        else if (item.item_type === 'filtered_fax') {
            setSelectedItem({
                id: item.file_id
            });
            setShowFaxModal(true);
        }
        // For files and replies, open file detail modal
        else if (item.item_type === 'file' || item.item_type === 'reply') {
            // Convert to format expected by FileDetailModal
            const fileData = {
                id: item.file_id,
                name: item.file_name,
                stored_path: item.stored_path,
                extension: item.extension,
                mime_type: item.mime_type,
                size_bytes: item.size_bytes,
                is_pinned: item.is_pinned,
                created_at: item.file_created_at
            };
            setSelectedItem(fileData);
            setShowFileModal(true);
        }
        // For original_fax, we don't have a detail modal, so do nothing
    };

    const getItemIcon = (itemType) => {
        switch (itemType) {
            case 'folder':
                return (
                    <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H10l2 2h7.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/>
                    </svg>
                );
            case 'filtered_fax':
            case 'original_fax':
                return (
                    <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M14 3v4a1 1 0 0 0 1 1h4" />
                        <path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2" />
                        <path d="M11 14a2 2 0 1 0 2 2" />
                        <path d="M11 10h1" />
                    </svg>
                );
            case 'reply':
                return (
                    <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M14 3v4a1 1 0 0 0 1 1h4" />
                        <path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2" />
                        <path d="M9 11h6" />
                        <path d="M9 15h4" />
                    </svg>
                );
            case 'file':
            default:
                return (
                    <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M14 3v4a1 1 0 0 0 1 1h4" />
                        <path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2" />
                    </svg>
                );
        }
    };

    const getItemTypeName = (itemType) => {
        switch (itemType) {
            case 'folder':
                return 'مجلد';
            case 'filtered_fax':
                return 'فاكس مفلتر';
            case 'original_fax':
                return 'فاكس أصلي';
            case 'reply':
                return 'رد';
            case 'file':
                return 'ملف';
            default:
                return itemType;
        }
    };

    return (
        <div className="modal active" onClick={(e) => {
            // Don't close if a nested modal is open
            if (showFileModal || showFolderModal || showFaxModal) {
                return;
            }
            onClose();
        }}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{list.name}</h2>
                    <button className="btn-close" onClick={onClose}>
                        <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M6.707 5.293l5.293 5.292l5.293 -5.292a1 1 0 0 1 1.414 1.414l-5.292 5.293l5.292 5.293a1 1 0 0 1 -1.414 1.414l-5.293 -5.292l-5.293 5.292a1 1 0 1 1 -1.414 -1.414l5.292 -5.293l-5.292 -5.293a1 1 0 0 1 1.414 -1.414" />
                        </svg>
                    </button>
                </div>

                <div className="modal-body">
                    {loading ? (
                        <div className="loading-container">
                            <p>جاري التحميل...</p>
                        </div>
                    ) : items.length === 0 ? (
                        <div className="list-content-empty">
                            <div className="empty-icon">
                                <svg className="svg-icon-xl" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M9 5h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2h-2" />
                                    <path d="M9 3m0 2a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v0a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2z" />
                                </svg>
                            </div>
                            <p>لا توجد عناصر في هذه القائمة</p>
                            <span className="empty-hint">أضف فاكسات أو ردود إلى هذه القائمة</span>
                        </div>
                    ) : (
                        <div className="list-items-cards-grid">
                            {items.map((item) => (
                                <div 
                                    key={`${item.item_type}-${item.file_id}`} 
                                    className={`list-item-card ${item.item_type}`}
                                    onClick={() => handleItemClick(item)}
                                >
                                    <button
                                        className="list-item-remove-btn"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleRemoveItem(item);
                                        }}
                                        title="إزالة من القائمة"
                                    >
                                        <svg className="svg-icon-sm" viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M6.707 5.293l5.293 5.292l5.293 -5.292a1 1 0 0 1 1.414 1.414l-5.292 5.293l5.292 5.293a1 1 0 0 1 -1.414 1.414l-5.293 -5.292l-5.293 5.292a1 1 0 1 1 -1.414 -1.414l5.292 -5.293l-5.292 -5.293a1 1 0 0 1 1.414 -1.414" />
                                        </svg>
                                    </button>

                                    <div className="list-item-card-icon-container">
                                        <div className={`list-item-card-icon ${item.item_type}`}>
                                            {getItemIcon(item.item_type)}
                                        </div>
                                    </div>

                                    <div className="list-item-card-content">
                                        <div className="list-item-card-type-badge">
                                            {getItemTypeName(item.item_type)}
                                        </div>
                                        <h3 className="list-item-card-name">{item.file_name}</h3>
                                        {item.created_at && (
                                            <div className="list-item-card-date">
                                                {new Date(item.created_at).toLocaleDateString('ar-EG', { 
                                                    day: 'numeric', 
                                                    month: 'long',
                                                    year: 'numeric'
                                                })}
                                            </div>
                                        )}
                                    </div>

                                    <div className="list-item-card-hover-indicator">
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <path d="M9 5l7 7l-7 7"/>
                                        </svg>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="modal-footer">
                    <button className="btn-secondary" onClick={onClose}>
                        إغلاق
                    </button>
                </div>
            </div>

            {/* File Detail Modal */}
            {showFileModal && selectedItem && (
                <FileDetailModal
                    file={selectedItem}
                    onClose={() => {
                        setShowFileModal(false);
                        setSelectedItem(null);
                    }}
                    onUpdate={async () => {
                        await loadItems();
                    }}
                />
            )}

            {/* Fax Detail Modal */}
            {showFaxModal && selectedItem && (
                <FaxDetailModal
                    isOpen={showFaxModal}
                    faxId={selectedItem.id}
                    onClose={() => {
                        setShowFaxModal(false);
                        setSelectedItem(null);
                    }}
                />
            )}

            {/* Folder View Modal */}
            {showFolderModal && selectedItem && (
                <FolderViewModal
                    isOpen={showFolderModal}
                    onClose={() => {
                        setShowFolderModal(false);
                        setSelectedItem(null);
                    }}
                    folderId={selectedItem.file_id}
                />
            )}
        </div>
    );
};

export default ListItemsView;
