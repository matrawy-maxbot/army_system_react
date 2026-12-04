/**
 * Tasks Context
 * إدارة حالة المهام بشكل مركزي للتحديث التلقائي
 */

import React, { createContext, useState, useContext, useEffect } from 'react';
import tasksAPI from '../services/tasksAPI';

const TasksContext = createContext();

export const useTasks = () => {
  const context = useContext(TasksContext);
  if (!context) {
    throw new Error('useTasks must be used within TasksProvider');
  }
  return context;
};

export const TasksProvider = ({ children }) => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statistics, setStatistics] = useState({
    total: 0,
    completed: 0,
    pending: 0
  });

  // تحميل المهام من API
  const loadTasks = async () => {
    try {
      setLoading(true);
      const result = await tasksAPI.getAll({ orderBy: 'sort_order', orderDir: 'ASC' });
      if (result.success && result.data) {
        const tasksData = result.data.map(t => ({
          ...t,
          isCompleted: Boolean(t.is_completed)
        }));
        setTasks(tasksData);
        
        // تحديث الإحصائيات
        const total = tasksData.length;
        const completed = tasksData.filter(t => t.isCompleted).length;
        setStatistics({
          total,
          completed,
          pending: total - completed
        });
      }
    } catch (error) {
      console.error('Error loading tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  // تحميل المهام عند التهيئة
  useEffect(() => {
    loadTasks();
  }, []);

  // إنشاء مهمة جديدة
  const createTask = async (taskData) => {
    try {
      const result = await tasksAPI.create(taskData);
      if (result.success) {
        await loadTasks(); // تحديث القائمة
        return result;
      }
      return result;
    } catch (error) {
      console.error('Error creating task:', error);
      return { success: false, error: error.message };
    }
  };

  // تحديث مهمة
  const updateTask = async (id, taskData) => {
    try {
      const result = await tasksAPI.update(id, taskData);
      if (result.success) {
        await loadTasks(); // تحديث القائمة
        return result;
      }
      return result;
    } catch (error) {
      console.error('Error updating task:', error);
      return { success: false, error: error.message };
    }
  };

  // تبديل حالة الإنجاز
  const toggleTask = async (id) => {
    try {
      const result = await tasksAPI.toggleCompletion(id);
      if (result.success) {
        await loadTasks(); // تحديث القائمة
        return result;
      }
      return result;
    } catch (error) {
      console.error('Error toggling task:', error);
      return { success: false, error: error.message };
    }
  };

  // حذف مهمة
  const deleteTask = async (id) => {
    try {
      const result = await tasksAPI.delete(id);
      if (result.success) {
        await loadTasks(); // تحديث القائمة
        return result;
      }
      return result;
    } catch (error) {
      console.error('Error deleting task:', error);
      return { success: false, error: error.message };
    }
  };

  // إعادة ترتيب المهام
  const reorderTasks = async (updates) => {
    try {
      const result = await tasksAPI.reorder(updates);
      if (result.success) {
        await loadTasks(); // تحديث القائمة
        return result;
      }
      return result;
    } catch (error) {
      console.error('Error reordering tasks:', error);
      return { success: false, error: error.message };
    }
  };

  // الحصول على المهام المكتملة فقط
  const getCompletedTasks = () => {
    return tasks.filter(t => t.isCompleted);
  };

  // الحصول على المهام المعلقة فقط
  const getPendingTasks = () => {
    return tasks.filter(t => !t.isCompleted);
  };

  const value = {
    tasks,
    loading,
    statistics,
    createTask,
    updateTask,
    toggleTask,
    deleteTask,
    reorderTasks,
    getCompletedTasks,
    getPendingTasks,
    loadTasks
  };

  return (
    <TasksContext.Provider value={value}>
      {children}
    </TasksContext.Provider>
  );
};
