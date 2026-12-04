/**
 * MainRemindersSection Component
 * قسم التذكيرات في الصفحة الرئيسية
 * 
 * Features:
 * - عرض التذكيرات المرتبطة بالفاكسات المفلترة فقط
 * - إمكانية إضافة تذكير مع ربط فاكس
 * - زر الجرس في الكارت لإيقاف/تفعيل التنبيهات
 * - عرض التذكيرات النشطة والمتوقفة
 */

import React, { useState, useEffect } from 'react';
import { useAppState } from '../../context/AppStateContext';
import { useReminders } from '../../context/RemindersContext';
import AddReminderModal from '../reminders/AddReminderModal';
import ReminderDetailModal from '../reminders/ReminderDetailModal';
import EditReminderModal from '../reminders/EditReminderModal';
import filesAPI from '../../services/filesAPI';

const MainRemindersSection = () => {
    const { 
        reminders: allReminders,
        createReminder,
        updateReminder,
        toggleReminder,
        deleteReminder,
        addAttachment,
        getByFilteredFax
    } = useReminders();
    
    const [displayReminders, setDisplayReminders] = useState([]);
    const [showAddModal, setShowAddModal] = useState(false);
    const [viewingReminder, setViewingReminder] = useState(null);
    const [editingReminder, setEditingReminder] = useState(null);
    const { appState } = useAppState();

    useEffect(() => {
        filterReminders();
    }, [allReminders]); // إعادة التحميل عند تغيير التذكيرات

    const filterReminders = () => {
        // الحصول على تاريخ اليوم
        const today = new Date();
        const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

        // فلترة التذكيرات التي تم إنشاؤها اليوم
        const todayReminders = allReminders.filter(reminder => {
            if (!reminder.created_at) return false;
            
            // استخراج تاريخ الإنشاء
            const createdDate = new Date(reminder.created_at);
            const createdStr = `${createdDate.getFullYear()}-${String(createdDate.getMonth() + 1).padStart(2, '0')}-${String(createdDate.getDate()).padStart(2, '0')}`;
            
            return createdStr === todayStr;
        });

        // ترتيب حسب الأحدث أولاً وأخذ أول 10
        const sortedReminders = todayReminders.sort((a, b) => {
            return new Date(b.created_at) - new Date(a.created_at);
        });
        
        const topReminders = sortedReminders.slice(0, 10);
        setDisplayReminders(topReminders);
    };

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
            
            if (result.success) {
                // إذا كان المودال مفتوحاً، حدّث البيانات فيه
                if (viewingReminder && viewingReminder.id === reminderId) {
                    const updatedReminder = allReminders.find(r => r.id === reminderId);
                    if (updatedReminder) {
                        setViewingReminder(updatedReminder);
                    }
                }
            } else {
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

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('ar-EG', {
            day: 'numeric',
            month: 'long'
        });
    };

    const getDaysRemaining = (reminderDate) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const reminder = new Date(reminderDate);
        reminder.setHours(0, 0, 0, 0);
        
        const diffTime = reminder - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays < 0) return 'منتهي';
        if (diffDays === 0) return 'اليوم';
        if (diffDays === 1) return 'غداً';
        return `${diffDays} يوم`;
    };

    const getDaysRemainingColor = (reminderDate) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const reminder = new Date(reminderDate);
        reminder.setHours(0, 0, 0, 0);
        
        const diffTime = reminder - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays < 0) return '#dc2626';
        if (diffDays <= 3) return '#ea580c';
        if (diffDays <= 7) return '#f59e0b';
        return '#10b981';
    };

    return (
        <>
            <div className="reminder-head">
                <div className="section-title">
                    <h2>التذكيرات</h2>
                    <span>تم إنشاؤها اليوم</span>
                </div>
                <button 
                    className="link"
                    onClick={() => setShowAddModal(true)}
                >
                    + إضافة تذكير
                </button>
            </div>

            {displayReminders.length === 0 ? (
                <div className="reminder-list">
                    <div className="reminder" style={{ justifyContent: 'center', color: 'var(--muted)' }}>
                        لا توجد تذكيرات تم إنشاؤها اليوم
                    </div>
                </div>
            ) : (
                <div className="reminder-list">
                    {displayReminders.map((reminder, index) => {
                        const isActive = reminder.isActive !== undefined ? reminder.isActive : true;
                        const date = new Date(reminder.reminder_date || reminder.reminderDate);
                        const day = date.getDate().toString().padStart(2, '0');
                        const month = date.toLocaleDateString('ar-EG', { month: 'long' });
                        
                        // Find linked fax name
                        let linkedFaxName = '';
                        if (reminder.filtered_fax_id && appState.filteredFaxes) {
                            const faxIndex = (appState.filteredFaxes || []).findIndex(f => f.id === reminder.filtered_fax_id);
                            if (faxIndex !== -1) {
                                linkedFaxName = `فاكس ${faxIndex + 1}`;
                            }
                        }

                        return (
                            <div 
                                key={reminder.id}
                                className="reminder"
                                onClick={() => setViewingReminder(reminder)}
                                style={{ cursor: 'pointer' }}
                            >
                                <div className="date">
                                    <strong>{day}</strong>
                                    <span>{month}</span>
                                </div>
                                <div className="reminder-copy">
                                    <strong>{reminder.title}</strong>
                                    <span>{reminder.description || 'متابعة الرد على الفاكس'} · {isActive ? 'نشط' : 'متوقف'}</span>
                                </div>
                                {linkedFaxName && (
                                    <span className="fax-pill">{linkedFaxName}</span>
                                )}
                                <span className="chevron">‹</span>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Add Reminder Modal */}
            {showAddModal && (
                <AddReminderModal
                    onClose={() => setShowAddModal(false)}
                    onSave={handleAddReminder}
                    showFaxLink={true}
                />
            )}

            {/* View Reminder Details Modal */}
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

            {/* Edit Reminder Modal */}
            {editingReminder && (
                <EditReminderModal
                    reminder={editingReminder}
                    onClose={() => setEditingReminder(null)}
                    onSave={handleEditReminder}
                    onDelete={handleDeleteReminder}
                    showFaxLink={true}
                />
            )}
        </>
    );
};

export default MainRemindersSection;
