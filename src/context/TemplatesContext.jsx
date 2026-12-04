/**
 * Templates Context
 * إدارة حالة القوالب بشكل مركزي للتحديث التلقائي
 */

import React, { createContext, useState, useContext, useEffect } from 'react';
import templatesAPI from '../services/templatesAPI';

const TemplatesContext = createContext();

export const useTemplates = () => {
  const context = useContext(TemplatesContext);
  if (!context) {
    throw new Error('useTemplates must be used within TemplatesProvider');
  }
  return context;
};

export const TemplatesProvider = ({ children }) => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);

  // تحميل القوالب من API
  const loadTemplates = async () => {
    try {
      setLoading(true);
      const result = await templatesAPI.getAll();
      if (result.success && result.data) {
        setTemplates(result.data);
      }
    } catch (error) {
      console.error('Error loading templates:', error);
    } finally {
      setLoading(false);
    }
  };

  // تحميل القوالب عند التهيئة
  useEffect(() => {
    loadTemplates();
  }, []);

  // إنشاء قالب جديد
  const createTemplate = async (fileId, name, sortOrder = null) => {
    try {
      const result = await templatesAPI.create(fileId, name, sortOrder);
      if (result.success) {
        await loadTemplates(); // تحديث القائمة
        return result;
      }
      return result;
    } catch (error) {
      console.error('Error creating template:', error);
      return { success: false, error: error.message };
    }
  };

  // تحديث قالب
  const updateTemplate = async (id, data) => {
    try {
      const result = await templatesAPI.update(id, data);
      if (result.success) {
        await loadTemplates(); // تحديث القائمة
        return result;
      }
      return result;
    } catch (error) {
      console.error('Error updating template:', error);
      return { success: false, error: error.message };
    }
  };

  // حذف قالب
  const deleteTemplate = async (id) => {
    try {
      const result = await templatesAPI.delete(id);
      if (result.success) {
        await loadTemplates(); // تحديث القائمة
        return result;
      }
      return result;
    } catch (error) {
      console.error('Error deleting template:', error);
      return { success: false, error: error.message };
    }
  };

  // تحديث ترتيب القوالب
  const updateSortOrder = async (templateOrders) => {
    try {
      const result = await templatesAPI.updateSortOrder(templateOrders);
      if (result.success) {
        await loadTemplates(); // تحديث القائمة
        return result;
      }
      return result;
    } catch (error) {
      console.error('Error updating sort order:', error);
      return { success: false, error: error.message };
    }
  };

  // الحصول على الردود التي تستخدم قالب معين
  const getRepliesUsingTemplate = async (templateId) => {
    try {
      const result = await templatesAPI.getRepliesUsingTemplate(templateId);
      return result;
    } catch (error) {
      console.error('Error getting replies using template:', error);
      return { success: false, error: error.message };
    }
  };

  // الحصول على قالب حسب ID
  const getTemplateById = (id) => {
    return templates.find(t => t.id === id);
  };

  // استنساخ قالب
  const cloneTemplate = async (templateId) => {
    try {
      const result = await templatesAPI.clone(templateId);
      if (result.success) {
        // لا نحتاج لتحديث قائمة القوالب لأن الملف المنسوخ يذهب إلى مجلد copies وليس templates
        return result;
      }
      return result;
    } catch (error) {
      console.error('Error cloning template:', error);
      return { success: false, error: error.message };
    }
  };

  const value = {
    templates,
    loading,
    loadTemplates,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    updateSortOrder,
    getRepliesUsingTemplate,
    getTemplateById,
    cloneTemplate
  };

  return (
    <TemplatesContext.Provider value={value}>
      {children}
    </TemplatesContext.Provider>
  );
};

export default TemplatesContext;
