import React, { useState } from 'react';
import ReminderCard from './ReminderCard';
import AddReminderModal from './AddReminderModal';
import EditReminderModal from './EditReminderModal';
import ReminderDetailModal from './ReminderDetailModal';
import { useReminders } from '../../context/RemindersContext';
import filesAPI from '../../services/filesAPI';

const RemindersList = () => {
    const { 
        reminders: allReminders, 
        loading,
        createReminder, 
        updateReminder, 
        toggleReminder, 
        deleteReminder,
        addAttachment 
    } = useReminders();
    
    const [filter, setFilter] = useState('all'); // all, active, expired
    const [showAddModal, setShowAddModal] = useState(false);
    const [editingReminder, setEditingReminder] = useState(null);
    const [viewingReminder, setViewingReminder] = useState(null);

    const handleAddReminder = async (reminderData) => {
        try {
            const data = {
                title: reminderData.title,
                description: reminderData.description || null,
                reminder_date: reminderData.reminderDate,
                original_fax_id: reminderData.linkedOriginalFaxId || null,
                filtered_fax_id: reminderData.linkedFilteredFaxId || null,
                is_active: true
            };

            const result = await createReminder(data);
            
            if (result.success) {
                // إضافة المرفقات إذا وجدت
                if (reminderData.attachments && reminderData.attachments.length > 0) {
                    for (const attachment of reminderData.attachments) {
                        // حفظ الملف أولاً
                        const fileResult = await filesAPI.create({
                            name: attachment.name,
                            file_type: attachment.type,
                            file_size: attachment.size
                        });
                        
                        if (fileResult.success) {
                            // ربط الملف بالتذكير
                            await addAttachment(
                                result.data.id,
                                fileResult.data.id
                            );
                        }
                    }
                }
                
                setShowAddModal(false);
            } else {
                alert('حدث خطأ: ' + result.error);
            }
        } catch (error) {
            console.error('Error adding reminder:', error);
            alert('حدث خطأ أثناء إضافة التذكير');
        }
    };

    const handleEditReminder = async (reminderData) => {
        try {
            const data = {
                title: reminderData.title,
                description: reminderData.description || null,
                reminder_date: reminderData.reminderDate,
                original_fax_id: reminderData.linkedOriginalFaxId || null,
                filtered_fax_id: reminderData.linkedFilteredFaxId || null
            };

            const result = await updateReminder(editingReminder.id, data);
            
            if (result.success) {
                setEditingReminder(null);
            } else {
                alert('حدث خطأ: ' + result.error);
            }
        } catch (error) {
            console.error('Error editing reminder:', error);
            alert('حدث خطأ أثناء تعديل التذكير');
        }
    };

    const handleToggleReminder = async (reminderId) => {
        try {
            const result = await toggleReminder(reminderId);
            
            if (!result.success) {
                alert('حدث خطأ: ' + result.error);
            }
        } catch (error) {
            console.error('Error toggling reminder:', error);
            alert('حدث خطأ أثناء تحديث حالة التذكير');
        }
    };

    const handleDeleteReminder = async (reminderId) => {
        try {
            const result = await deleteReminder(reminderId);
            
            if (result.success) {
                setEditingReminder(null);
                setViewingReminder(null);
            } else {
                alert('حدث خطأ: ' + result.error);
            }
        } catch (error) {
            console.error('Error deleting reminder:', error);
            alert('حدث خطأ أثناء حذف التذكير');
        }
    };

    const getFilteredAndSortedReminders = () => {
        let filtered = [...allReminders];

        // فلترة
        if (filter === 'active') {
            filtered = filtered.filter(r => !r.isExpired && (r.is_active));
        } else if (filter === 'expired') {
            filtered = filtered.filter(r => r.isExpired);
        }

        // ترتيب حسب تاريخ التذكير (الأقرب أولاً)
        filtered.sort((a, b) => {
            const dateA = new Date(a.reminder_date || a.reminderDate);
            const dateB = new Date(b.reminder_date || b.reminderDate);
            return dateA - dateB; // الأقرب أولاً
        });

        return filtered;
    };

    const filteredReminders = getFilteredAndSortedReminders();

    return (
        <div className="reminders-section">
            <div className="reminders-header">
                <h2>
                    <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6" />
                        <path d="M9 17v1a3 3 0 0 0 6 0v-1" />
                    </svg>
                    التذكيرات 
                    <span className="files-count">({allReminders.length})</span>
                </h2>
                <div className="reminders-header-actions">
                    <button className="btn-add-category" onClick={() => setShowAddModal(true)}>
                        <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 5a1 1 0 0 1 1 1v5h5a1 1 0 0 1 0 2h-5v5a1 1 0 0 1 -2 0v-5h-5a1 1 0 0 1 0 -2h5v-5a1 1 0 0 1 1 -1" />
                        </svg>
                        إضافة تذكير
                    </button>
                </div>
            </div>

            <div className="reminders-filters">
                <div className="filter-group">
                    <label>
                        <input
                            type="radio"
                            name="reminderFilter"
                            value="all"
                            checked={filter === 'all'}
                            onChange={(e) => setFilter(e.target.value)}
                        />
                        <span>الكل</span>
                    </label>
                    <label>
                        <input
                            type="radio"
                            name="reminderFilter"
                            value="active"
                            checked={filter === 'active'}
                            onChange={(e) => setFilter(e.target.value)}
                        />
                        <span>النشطة</span>
                    </label>
                    <label>
                        <input
                            type="radio"
                            name="reminderFilter"
                            value="expired"
                            checked={filter === 'expired'}
                            onChange={(e) => setFilter(e.target.value)}
                        />
                        <span>المنتهية</span>
                    </label>
                </div>
            </div>

            {filteredReminders.length === 0 ? (
                <div className="reminders-empty">
                    <div className="empty-icon">
                        <svg className="svg-icon-xl" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6" />
                            <path d="M9 17v1a3 3 0 0 0 6 0v-1" />
                        </svg>
                    </div>
                    <p>لا توجد تذكيرات</p>
                    <span className="empty-hint">أضف تذكيرًا جديدًا لتتبع المواعيد المهمة</span>
                </div>
            ) : (
                <div className="reminders-grid">
                    {filteredReminders.map((reminder) => (
                        <ReminderCard
                            key={reminder.id}
                            reminder={reminder}
                            onEdit={() => setEditingReminder(reminder)}
                            onToggle={() => handleToggleReminder(reminder.id)}
                            onViewDetails={() => setViewingReminder(reminder)}
                        />
                    ))}
                </div>
            )}

            {showAddModal && (
                <AddReminderModal
                    onClose={() => setShowAddModal(false)}
                    onSave={handleAddReminder}
                    showFaxLink={false}
                />
            )}

            {editingReminder && (
                <EditReminderModal
                    reminder={editingReminder}
                    onClose={() => setEditingReminder(null)}
                    onSave={handleEditReminder}
                    onDelete={handleDeleteReminder}
                    showFaxLink={false}
                />
            )}

            {viewingReminder && (
                <ReminderDetailModal
                    reminder={viewingReminder}
                    onClose={() => setViewingReminder(null)}
                    onEdit={() => {
                        setEditingReminder(viewingReminder);
                        setViewingReminder(null);
                    }}
                    onDelete={() => handleDeleteReminder(viewingReminder.id)}
                    onToggle={() => handleToggleReminder(viewingReminder.id)}
                />
            )}
        </div>
    );
};

export default RemindersList;
