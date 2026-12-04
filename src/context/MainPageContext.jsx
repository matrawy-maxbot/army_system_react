/**
 * MainPageContext
 * 
 * Context للصفحة الرئيسية - يدير:
 * - Original Faxes (الفاكسات الأصلية)
 * - Filtered Faxes (الفاكسات المفلترة)
 * - Replies (الردود)
 * - Files (الملفات المرتبطة)
 * 
 * الربط الكامل مع Backend APIs
 */

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import originalFaxesAPI from '../services/originalFaxesAPI';
import filteredFaxesAPI from '../services/filteredFaxesAPI';
import repliesAPI from '../services/repliesAPI';
import listsAPI from '../services/listsAPI';
import filesAPI from '../services/filesAPI';

const MainPageContext = createContext();

export const useMainPage = () => {
  const context = useContext(MainPageContext);
  if (!context) {
    throw new Error('useMainPage must be used within MainPageProvider');
  }
  return context;
};

export const MainPageProvider = ({ children }) => {
  // ========== STATE ==========
  const [originalFaxes, setOriginalFaxes] = useState([]);
  const [filteredFaxes, setFilteredFaxes] = useState([]);
  const [replies, setReplies] = useState([]);
  const [lists, setLists] = useState([]);
  const [clonedFiles, setClonedFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // ========== ORIGINAL FAXES ==========

  /**
   * رفع فاكس أصلي جديد
   * يتطلب ملف PDF فقط
   * Note: originalFaxes.upload API يقوم برفع الملف وإنشاء السجل معاً
   */
  const uploadOriginalFax = useCallback(async (filePath, options = {}) => {
    setLoading(true);
    setError(null);

    try {
      // استخدام originalFaxes.upload API الذي يتعامل مع الملف والسجل معاً
      const result = await originalFaxesAPI.upload(filePath, options);

      if (!result.success) {
        throw new Error(result.error || 'فشل رفع الفاكس الأصلي');
      }

      // تحديث القائمة
      await fetchOriginalFaxes();

      setLoading(false);
      return { success: true, data: result.data };
    } catch (err) {
      setError(err.message);
      setLoading(false);
      return { success: false, error: err.message };
    }
  }, []);

  /**
   * رفع فاكس أصلي مع نافذة اختيار الملف
   */
  const uploadOriginalFaxWithDialog = useCallback(async (options = {}) => {
    setLoading(true);
    setError(null);

    try {
      // استخدام originalFaxes.uploadWithDialog API
      const result = await originalFaxesAPI.uploadWithDialog(options);

      if (!result.success) {
        if (result.canceled) {
          setLoading(false);
          return { success: false, canceled: true };
        }
        throw new Error(result.error || 'فشل رفع الفاكس الأصلي');
      }

      // تحديث القائمة
      await fetchOriginalFaxes();

      setLoading(false);
      return { success: true, data: result.data };
    } catch (err) {
      setError(err.message);
      setLoading(false);
      return { success: false, error: err.message };
    }
  }, []);

  /**
   * جلب كل الفاكسات الأصلية
   */
  const fetchOriginalFaxes = useCallback(async (filters = {}) => {
    setLoading(true);
    setError(null);

    try {
      const result = await originalFaxesAPI.getAll(filters);

      if (!result.success) {
        throw new Error(result.error || 'فشل جلب الفاكسات الأصلية');
      }

      setOriginalFaxes(result.data || []);
      setLoading(false);
      return { success: true, data: result.data };
    } catch (err) {
      setError(err.message);
      setLoading(false);
      return { success: false, error: err.message };
    }
  }, []);

  /**
   * جلب فاكس أصلي بـ ID
   */
  const getOriginalFax = useCallback(async (id) => {
    try {
      console.log('[MainPageContext] Getting original fax:', id);
      const result = await originalFaxesAPI.getById(id);
      console.log('[MainPageContext] Original fax result:', result);

      if (!result.success) {
        throw new Error(result.error || 'فشل جلب الفاكس الأصلي');
      }

      return { success: true, data: result.data };
    } catch (err) {
      console.error('[MainPageContext] Error getting original fax:', err);
      return { success: false, error: err.message };
    }
  }, []);

  /**
   * حذف فاكس أصلي
   * يحذف الملف المرتبط أيضاً
   */
  const deleteOriginalFax = useCallback(async (id) => {
    setLoading(true);
    setError(null);

    try {
      const result = await originalFaxesAPI.delete(id);

      if (!result.success) {
        throw new Error(result.error || 'فشل حذف الفاكس الأصلي');
      }

      // تحديث القائمة
      await fetchOriginalFaxes();

      setLoading(false);
      return { success: true };
    } catch (err) {
      setError(err.message);
      setLoading(false);
      return { success: false, error: err.message };
    }
  }, [fetchOriginalFaxes]);

  /**
   * جلب عدد صفحات الفاكس الأصلي
   */
  const getOriginalFaxPageCount = useCallback(async (originalFaxId) => {
    try {
      console.log('[MainPageContext] Getting page count for original fax:', originalFaxId);
      const result = await originalFaxesAPI.getById(originalFaxId);
      console.log('[MainPageContext] Page count API result:', result);

      if (!result.success) {
        throw new Error(result.error || 'فشل جلب الفاكس الأصلي');
      }

      const pageCountData = { success: true, data: { pageCount: result.data?.page_count || 0 } };
      console.log('[MainPageContext] Returning page count:', pageCountData);
      
      return pageCountData;
    } catch (err) {
      console.error('[MainPageContext] Error getting page count:', err);
      return { success: false, error: err.message };
    }
  }, []);

  /**
   * جلب صور صفحات الفاكس الأصلي
   */
  const getOriginalFaxPageImages = useCallback(async (originalFaxId, pageNumbers = []) => {
    try {
      console.log('[MainPageContext] Getting page images for original fax:', originalFaxId, pageNumbers);
      const result = await originalFaxesAPI.getPageImages(originalFaxId, pageNumbers);
      console.log('[MainPageContext] Page images result:', result);
      
      return result;
    } catch (err) {
      console.error('[MainPageContext] Error getting page images:', err);
      return { success: false, error: err.message };
    }
  }, []);

  /**
   * جلب الفاكسات المفلترة المرتبطة بفاكس أصلي
   */
  const getOriginalFaxFilteredFaxes = useCallback(async (originalFaxId) => {
    try {
      const result = await filteredFaxesAPI.getByOriginalFax(originalFaxId);

      if (!result.success) {
        throw new Error(result.error || 'فشل جلب الفاكسات المفلترة');
      }

      return { success: true, data: result.data };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  // ========== FILTERED FAXES ==========

  /**
   * إنشاء فاكس مفلتر من صفحة أو عدة صفحات
   */
  const createFilteredFax = useCallback(async (data) => {
    setLoading(true);
    setError(null);

    try {
      console.log('[MainPageContext] Creating filtered fax:', data);
      
      const result = await filteredFaxesAPI.create({
        original_fax_id: data.original_fax_id,
        name: data.name,
        page_numbers: data.page_numbers,
        note: data.note || ''
      });

      console.log('[MainPageContext] Filtered fax creation result:', result);

      if (!result.success) {
        throw new Error(result.error || 'فشل إنشاء الفاكس المفلتر');
      }

      // تحديث القائمة
      await fetchFilteredFaxes();

      setLoading(false);
      return { success: true, data: result.data };
    } catch (err) {
      console.error('[MainPageContext] Error creating filtered fax:', err);
      setError(err.message);
      setLoading(false);
      return { success: false, error: err.message };
    }
  }, []);

  /**
   * جلب كل الفاكسات المفلترة
   */
  const fetchFilteredFaxes = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await filteredFaxesAPI.getAll();

      if (!result.success) {
        throw new Error(result.error || 'فشل جلب الفاكسات المفلترة');
      }

      setFilteredFaxes(result.data || []);
      setLoading(false);
      return { success: true, data: result.data };
    } catch (err) {
      setError(err.message);
      setLoading(false);
      return { success: false, error: err.message };
    }
  }, []);

  /**
   * جلب فاكس مفلتر بـ ID
   */
  const getFilteredFax = useCallback(async (id) => {
    try {
      const result = await filteredFaxesAPI.getById(id);

      if (!result.success) {
        throw new Error(result.error || 'فشل جلب الفاكس المفلتر');
      }

      return { success: true, data: result.data };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  /**
   * تحديث فاكس مفلتر
   */
  const updateFilteredFax = useCallback(async (id, updates) => {
    setLoading(true);
    setError(null);

    try {
      const result = await filteredFaxesAPI.update(id, updates);

      if (!result.success) {
        throw new Error(result.error || 'فشل تحديث الفاكس المفلتر');
      }

      // تحديث القائمة
      await fetchFilteredFaxes();

      setLoading(false);
      return { success: true, data: result.data };
    } catch (err) {
      setError(err.message);
      setLoading(false);
      return { success: false, error: err.message };
    }
  }, [fetchFilteredFaxes]);

  /**
   * حذف فاكس مفلتر
   */
  const deleteFilteredFax = useCallback(async (id) => {
    setLoading(true);
    setError(null);

    try {
      const result = await filteredFaxesAPI.delete(id);

      if (!result.success) {
        throw new Error(result.error || 'فشل حذف الفاكس المفلتر');
      }

      // تحديث القائمة
      await fetchFilteredFaxes();

      setLoading(false);
      return { success: true };
    } catch (err) {
      setError(err.message);
      setLoading(false);
      return { success: false, error: err.message };
    }
  }, [fetchFilteredFaxes]);

  /**
   * تعيين صفحة كصفحة أساسية
   */
  const setPrimaryPage = useCallback(async (filteredFaxId, pageNumber) => {
    setLoading(true);
    setError(null);

    try {
      const result = await filteredFaxesAPI.setPrimary(filteredFaxId);

      if (!result.success) {
        throw new Error(result.error || 'فشل تعيين الصفحة الأساسية');
      }

      // تحديث القائمة
      await fetchFilteredFaxes();

      setLoading(false);
      return { success: true, data: result.data };
    } catch (err) {
      setError(err.message);
      setLoading(false);
      return { success: false, error: err.message };
    }
  }, [fetchFilteredFaxes]);

  // ========== REPLIES ==========

  /**
   * إنشاء رد جديد
   */
  const createReply = useCallback(async (data) => {
    setLoading(true);
    setError(null);

    try {
      const result = await repliesAPI.create({
        filtered_fax_id: data.filtered_fax_id,
        file_id: data.file_id || null,
        name: data.name || null,
        template_id: data.template_id || null,
        status: data.status || 'draft',
        notes: data.notes || data.note || null
      });

      if (!result.success) {
        throw new Error(result.error || 'فشل إنشاء الرد');
      }

      // تحديث القائمة
      await fetchReplies();

      setLoading(false);
      return { success: true, data: result.data };
    } catch (err) {
      setError(err.message);
      setLoading(false);
      return { success: false, error: err.message };
    }
  }, []);

  /**
   * جلب كل الردود
   */
  const fetchReplies = useCallback(async () => {
    console.log('🔄 Fetching replies...');
    setLoading(true);
    setError(null);

    try {
      const result = await repliesAPI.getAll();

      if (!result.success) {
        throw new Error(result.error || 'فشل جلب الردود');
      }

      console.log('✅ Replies fetched:', result.data?.length, 'replies');
      console.log('📊 Fetched reply statuses:', result.data?.map(r => ({ id: r.id, name: r.name, status: r.status })));
      
      setReplies(result.data || []);
      setLoading(false);
      return { success: true, data: result.data };
    } catch (err) {
      console.error('❌ Error fetching replies:', err);
      setError(err.message);
      setLoading(false);
      return { success: false, error: err.message };
    }
  }, []);

  /**
   * جلب رد بـ ID
   */
  const getReply = useCallback(async (id) => {
    try {
      const result = await repliesAPI.getById(id);

      if (!result.success) {
        throw new Error(result.error || 'فشل جلب الرد');
      }

      return { success: true, data: result.data };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  /**
   * تحديث رد
   */
  const updateReply = useCallback(async (id, updates) => {
    console.log('🔄 Updating reply:', { id, updates });
    setLoading(true);
    setError(null);

    try {
      const result = await repliesAPI.update(id, updates);

      if (!result.success) {
        throw new Error(result.error || 'فشل تحديث الرد');
      }

      console.log('✅ Reply updated successfully:', result.data);
      
      // تحديث القائمة
      console.log('🔄 Calling fetchReplies after update...');
      await fetchReplies();

      setLoading(false);
      return { success: true, data: result.data };
    } catch (err) {
      console.error('❌ Error updating reply:', err);
      setError(err.message);
      setLoading(false);
      return { success: false, error: err.message };
    }
  }, [fetchReplies]);

  /**
   * حذف رد
   */
  const deleteReply = useCallback(async (id) => {
    setLoading(true);
    setError(null);

    try {
      const result = await repliesAPI.delete(id);

      if (!result.success) {
        throw new Error(result.error || 'فشل حذف الرد');
      }

      // تحديث القائمة
      await fetchReplies();

      setLoading(false);
      return { success: true };
    } catch (err) {
      setError(err.message);
      setLoading(false);
      return { success: false, error: err.message };
    }
  }, [fetchReplies]);

  /**
   * تغيير حالة الرد (استخدام update مع status)
   */
  const updateReplyStatus = useCallback(async (id, status) => {
    return await updateReply(id, { status });
  }, [updateReply]);

  /**
   * إضافة مرفق لرد
   */
  const addReplyAttachment = useCallback(async (replyId, fileId) => {
    setLoading(true);
    setError(null);

    try {
      const result = await repliesAPI.addAttachment(replyId, fileId);

      if (!result.success) {
        throw new Error(result.error || 'فشل إضافة المرفق');
      }

      setLoading(false);
      return { success: true, data: result.data };
    } catch (err) {
      setError(err.message);
      setLoading(false);
      return { success: false, error: err.message };
    }
  }, []);

  /**
   * حذف مرفق من رد
   */
  const removeReplyAttachment = useCallback(async (replyId, attachmentId) => {
    setLoading(true);
    setError(null);

    try {
      const result = await repliesAPI.removeAttachment(replyId, attachmentId);

      if (!result.success) {
        throw new Error(result.error || 'فشل حذف المرفق');
      }

      setLoading(false);
      return { success: true };
    } catch (err) {
      setError(err.message);
      setLoading(false);
      return { success: false, error: err.message };
    }
  }, []);

  /**
   * جلب مرفقات رد
   */
  const getReplyAttachments = useCallback(async (replyId) => {
    try {
      const result = await repliesAPI.getAttachments(replyId);

      if (!result.success) {
        throw new Error(result.error || 'فشل جلب المرفقات');
      }

      return { success: true, data: result.data };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  // ========== LISTS ==========

  /**
   * جلب كل القوائم
   */
  const fetchLists = useCallback(async () => {
    try {
      const result = await listsAPI.getAll();
      if (result.success) {
        setLists(result.data || []);
        return { success: true, data: result.data };
      }
      
      // في حالة الفشل، أبقِ على array فارغ
      console.warn('Failed to fetch lists:', result.error);
      setLists([]);
      return result;
    } catch (err) {
      console.error('Error fetching lists:', err);
      setLists([]); // تأكد من أن lists يبقى array
      return { success: false, error: err.message };
    }
  }, []);

  /**
   * التحقق من وجود عنصر في أي قائمة
   */
  const checkIfInList = useCallback((itemId, itemType) => {
    if (!Array.isArray(lists) || lists.length === 0) {
      return false;
    }
    
    return lists.some(list => 
      list.items?.some(item => 
        item.type === itemType && String(item.itemId) === String(itemId)
      )
    );
  }, [lists]);

  /**
   * إضافة عنصر إلى قائمة
   */
  const addToList = useCallback(async (listId, item) => {
    try {
      const result = await listsAPI.addItem(listId, item);
      if (result.success) {
        await fetchLists();
      }
      return result;
    } catch (err) {
      console.error('Error adding to list:', err);
      return { success: false, error: err.message };
    }
  }, [fetchLists]);

  /**
   * حذف عنصر من قائمة
   */
  const removeFromList = useCallback(async (listId, itemId) => {
    try {
      const result = await listsAPI.removeItem(listId, itemId);
      if (result.success) {
        await fetchLists();
      }
      return result;
    } catch (err) {
      console.error('Error removing from list:', err);
      return { success: false, error: err.message };
    }
  }, [fetchLists]);

  // ========== CLONED FILES ==========

  /**
   * جلب كل الملفات المستنسخة
   */
  const fetchClonedFiles = useCallback(async () => {
    console.log('🔄 Fetching cloned files...');
    setLoading(true);
    setError(null);

    try {
      const result = await filesAPI.getClonedFiles();

      if (!result.success) {
        throw new Error(result.error || 'فشل جلب الملفات المستنسخة');
      }

      console.log('✅ Cloned files fetched:', result.data?.length, 'files');
      console.log('📦 Cloned files data:', result.data);
      
      setClonedFiles(result.data || []);
      console.log('✅ State updated with cloned files');
      setLoading(false);
      return { success: true, data: result.data };
    } catch (err) {
      console.error('❌ Error fetching cloned files:', err);
      setError(err.message);
      setLoading(false);
      return { success: false, error: err.message };
    }
  }, []);

  // ========== HELPER FUNCTIONS ==========

  /**
   * جلب كل البيانات المطلوبة للصفحة الرئيسية
   */
  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // جلب البيانات بالتوازي
      const results = await Promise.allSettled([
        fetchOriginalFaxes(),
        fetchFilteredFaxes(),
        fetchReplies(),
        fetchLists(),
        fetchClonedFiles()
      ]);

      // تحقق من النتائج
      const hasErrors = results.some(r => r.status === 'rejected');
      if (hasErrors) {
        console.warn('Some data failed to load:', results);
      }

      setLoading(false);
      return { success: true };
    } catch (err) {
      setError(err.message);
      setLoading(false);
      return { success: false, error: err.message };
    }
  }, [fetchOriginalFaxes, fetchFilteredFaxes, fetchReplies, fetchLists]);

  /**
   * إيجاد فاكس مفلتر مع رده
   */
  const getFilteredFaxWithReply = useCallback((filteredFaxId) => {
    const fax = filteredFaxes.find(f => f.id === filteredFaxId);
    const reply = replies.find(r => r.filtered_fax_id === filteredFaxId);

    return { fax, reply };
  }, [filteredFaxes, replies]);

  /**
   * إيجاد الفاكسات المفلترة المرتبطة بفاكس أصلي
   */
  const getFilteredFaxesByOriginal = useCallback((originalFaxId) => {
    return filteredFaxes.filter(f => f.original_fax_id === originalFaxId);
  }, [filteredFaxes]);

  /**
   * إيجاد الردود المرتبطة بفاكس أصلي
   */
  const getRepliesByOriginal = useCallback((originalFaxId) => {
    const filteredFaxIds = filteredFaxes
      .filter(f => f.original_fax_id === originalFaxId)
      .map(f => f.id);

    return replies.filter(r => filteredFaxIds.includes(r.filtered_fax_id));
  }, [filteredFaxes, replies]);

  // ========== INITIAL LOAD ==========

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // ========== CONTEXT VALUE ==========

  const value = {
    // State
    originalFaxes,
    filteredFaxes,
    replies,
    lists,
    clonedFiles,
    loading,
    error,

    // Original Faxes
    uploadOriginalFax,
    uploadOriginalFaxWithDialog,
    fetchOriginalFaxes,
    getOriginalFax,
    deleteOriginalFax,
    getOriginalFaxPageCount,
    getOriginalFaxPageImages,
    getOriginalFaxFilteredFaxes,

    // Filtered Faxes
    createFilteredFax,
    fetchFilteredFaxes,
    getFilteredFax,
    updateFilteredFax,
    deleteFilteredFax,
    setPrimaryPage,

    // Replies
    createReply,
    fetchReplies,
    getReply,
    updateReply,
    deleteReply,
    updateReplyStatus,
    addReplyAttachment,
    removeReplyAttachment,
    getReplyAttachments,

    // Lists
    fetchLists,
    checkIfInList,
    addToList,
    removeFromList,

    // Cloned Files
    fetchClonedFiles,

    // Helpers
    fetchAllData,
    getFilteredFaxWithReply,
    getFilteredFaxesByOriginal,
    getRepliesByOriginal
  };

  return (
    <MainPageContext.Provider value={value}>
      {children}
    </MainPageContext.Provider>
  );
};

export default MainPageContext;
