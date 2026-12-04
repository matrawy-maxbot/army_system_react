/**
 * Reminders Context
 * إدارة حالة التذكيرات بشكل مركزي للتحديث التلقائي
 */

import React, { createContext, useState, useContext, useEffect } from 'react';
import remindersAPI from '../services/remindersAPI';

const RemindersContext = createContext();

export const useReminders = () => {
  const context = useContext(RemindersContext);
  if (!context) {
    throw new Error('useReminders must be used within RemindersProvider');
  }
  return context;
};

export const RemindersProvider = ({ children }) => {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(false);

  // تحميل التذكيرات من API
  const loadReminders = async () => {
    try {
      setLoading(true);
      const result = await remindersAPI.getAll({ orderBy: 'reminder_date', orderDir: 'ASC' });
      if (result.success && result.data) {
        const remindersData = result.data.map(r => ({
          ...r,
          isExpired: checkIfExpired(r.reminder_date),
          isActive: Boolean(r.is_active)
        }));
        setReminders(remindersData);
      }
    } catch (error) {
      console.error('Error loading reminders:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkIfExpired = (reminderDate) => {
    if (!reminderDate) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const reminder = new Date(reminderDate);
    reminder.setHours(0, 0, 0, 0);
    return reminder < today;
  };

  // تحميل التذكيرات عند التهيئة
  useEffect(() => {
    loadReminders();
  }, []);

  // إنشاء تذكير جديد
  const createReminder = async (reminderData) => {
    try {
      const result = await remindersAPI.create(reminderData);
      if (result.success) {
        await loadReminders(); // تحديث القائمة
        return result;
      }
      return result;
    } catch (error) {
      console.error('Error creating reminder:', error);
      return { success: false, error: error.message };
    }
  };

  // تحديث تذكير
  const updateReminder = async (id, reminderData) => {
    try {
      const result = await remindersAPI.update(id, reminderData);
      if (result.success) {
        await loadReminders(); // تحديث القائمة
        return result;
      }
      return result;
    } catch (error) {
      console.error('Error updating reminder:', error);
      return { success: false, error: error.message };
    }
  };

  // تبديل حالة التذكير (نشط/متوقف)
  const toggleReminder = async (id) => {
    try {
      const result = await remindersAPI.toggleActive(id);
      if (result.success) {
        await loadReminders(); // تحديث القائمة
        return result;
      }
      return result;
    } catch (error) {
      console.error('Error toggling reminder:', error);
      return { success: false, error: error.message };
    }
  };

  // حذف تذكير
  const deleteReminder = async (id) => {
    try {
      const result = await remindersAPI.delete(id);
      if (result.success) {
        await loadReminders(); // تحديث القائمة
        return result;
      }
      return result;
    } catch (error) {
      console.error('Error deleting reminder:', error);
      return { success: false, error: error.message };
    }
  };

  // إضافة مرفق
  const addAttachment = async (reminderId, fileId, sortOrder = 0) => {
    try {
      const result = await remindersAPI.addAttachment(reminderId, fileId, sortOrder);
      if (result.success) {
        await loadReminders(); // تحديث القائمة
        return result;
      }
      return result;
    } catch (error) {
      console.error('Error adding attachment:', error);
      return { success: false, error: error.message };
    }
  };

  // حذف مرفق
  const removeAttachment = async (attachmentId) => {
    try {
      const result = await remindersAPI.removeAttachment(attachmentId);
      if (result.success) {
        await loadReminders(); // تحديث القائمة
        return result;
      }
      return result;
    } catch (error) {
      console.error('Error removing attachment:', error);
      return { success: false, error: error.message };
    }
  };

  // الحصول على التذكيرات النشطة فقط
  const getActiveReminders = () => {
    return reminders.filter(r => !r.isExpired && r.isActive);
  };

  // الحصول على التذكيرات حسب الفاكس المفلتر
  const getByFilteredFax = (filteredFaxId) => {
    return reminders.filter(r => r.filtered_fax_id === filteredFaxId);
  };

  // الحصول على التذكيرات حسب الفاكس الأصلي
  const getByOriginalFax = (originalFaxId) => {
    return reminders.filter(r => r.original_fax_id === originalFaxId);
  };

  const value = {
    reminders,
    loading,
    loadReminders,
    createReminder,
    updateReminder,
    toggleReminder,
    deleteReminder,
    addAttachment,
    removeAttachment,
    getActiveReminders,
    getByFilteredFax,
    getByOriginalFax
  };

  return (
    <RemindersContext.Provider value={value}>
      {children}
    </RemindersContext.Provider>
  );
};

export default RemindersContext;
