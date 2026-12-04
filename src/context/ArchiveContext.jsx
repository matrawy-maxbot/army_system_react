import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import archiveAPI from '../services/archiveAPI';
import filesAPI from '../services/filesAPI';

const ArchiveContext = createContext();

export const useArchive = () => {
  const context = useContext(ArchiveContext);
  if (!context) {
    throw new Error('useArchive must be used within ArchiveProvider');
  }
  return context;
};

export const ArchiveProvider = ({ children }) => {
  const [categories, setCategories] = useState([]);
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ============================================
  // LOAD DATA
  // ============================================

  const loadCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Use getCategoryTree to get categories with folders
      const result = await archiveAPI.getCategoryTree({ 
        orderBy: 'sort_order',
        orderDir: 'ASC'
      });

      if (result.success) {
        // Get folders with file counts
        const foldersWithStats = await archiveAPI.getAllFoldersWithStats({
          orderBy: 'sort_order',
          orderDir: 'ASC'
        });

        console.log('📊 Folders with stats:', foldersWithStats);

        // Merge file counts into categories
        const categoriesWithFileCounts = (result.data || []).map(category => ({
          ...category,
          folders: (category.folders || []).map(folder => {
            const folderStats = foldersWithStats.success 
              ? foldersWithStats.data?.find(f => f.id === folder.id)
              : null;
            
            console.log(`📁 Folder ${folder.name}:`, {
              id: folder.id,
              folderStats,
              file_count: folderStats?.files_count || folderStats?.file_count || 0
            });
            
            return {
              ...folder,
              file_count: folderStats?.files_count || folderStats?.file_count || 0,
              categoryName: category.name,
              categoryId: category.id
            };
          })
        }));

        setCategories(categoriesWithFileCounts);
        
        // Extract all folders for quick access
        const allFolders = [];
        categoriesWithFileCounts.forEach(category => {
          if (category.folders && category.folders.length > 0) {
            category.folders.forEach(folder => {
              allFolders.push(folder);
            });
          }
        });
        setFolders(allFolders);
      } else {
        setError(result.error || 'فشل تحميل البيانات');
      }
    } catch (err) {
      console.error('Error loading categories:', err);
      setError('حدث خطأ أثناء تحميل البيانات');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // ============================================
  // CATEGORIES
  // ============================================

  const createCategory = useCallback(async (data) => {
    try {
      const result = await archiveAPI.createCategory(data);
      
      if (result.success) {
        await loadCategories();
      }
      
      return result;
    } catch (error) {
      console.error('Error creating category:', error);
      return { success: false, error: error.message };
    }
  }, [loadCategories]);

  const updateCategory = useCallback(async (id, data) => {
    try {
      const result = await archiveAPI.updateCategory(id, data);
      
      if (result.success) {
        await loadCategories();
      }
      
      return result;
    } catch (error) {
      console.error('Error updating category:', error);
      return { success: false, error: error.message };
    }
  }, [loadCategories]);

  const deleteCategory = useCallback(async (id) => {
    try {
      const result = await archiveAPI.deleteCategory(id);
      
      if (result.success) {
        await loadCategories();
      }
      
      return result;
    } catch (error) {
      console.error('Error deleting category:', error);
      return { success: false, error: error.message };
    }
  }, [loadCategories]);

  const updateCategorySortOrder = useCallback(async (items) => {
    try {
      const result = await archiveAPI.bulkUpdateCategorySortOrder(items);
      
      if (result.success) {
        await loadCategories();
      }
      
      return result;
    } catch (error) {
      console.error('Error updating category sort order:', error);
      return { success: false, error: error.message };
    }
  }, [loadCategories]);

  // ============================================
  // FOLDERS
  // ============================================

  const createFolder = useCallback(async (data) => {
    try {
      const result = await archiveAPI.createFolder(data);
      
      if (result.success) {
        await loadCategories();
      }
      
      return result;
    } catch (error) {
      console.error('Error creating folder:', error);
      return { success: false, error: error.message };
    }
  }, [loadCategories]);

  const updateFolder = useCallback(async (id, data) => {
    try {
      const result = await archiveAPI.updateFolder(id, data);
      
      if (result.success) {
        await loadCategories();
      }
      
      return result;
    } catch (error) {
      console.error('Error updating folder:', error);
      return { success: false, error: error.message };
    }
  }, [loadCategories]);

  const deleteFolder = useCallback(async (id) => {
    try {
      const result = await archiveAPI.deleteFolder(id);
      
      if (result.success) {
        await loadCategories();
      }
      
      return result;
    } catch (error) {
      console.error('Error deleting folder:', error);
      return { success: false, error: error.message };
    }
  }, [loadCategories]);

  const updateFolderSortOrder = useCallback(async (items) => {
    try {
      const result = await archiveAPI.bulkUpdateFolderSortOrder(items);
      
      if (result.success) {
        await loadCategories();
      }
      
      return result;
    } catch (error) {
      console.error('Error updating folder sort order:', error);
      return { success: false, error: error.message };
    }
  }, [loadCategories]);

  const getFolderWithStats = useCallback(async (id) => {
    try {
      return await archiveAPI.getFolderWithStats(id);
    } catch (error) {
      console.error('Error getting folder with stats:', error);
      return { success: false, error: error.message };
    }
  }, []);

  const getPinnedFolders = useCallback(() => {
    return folders.filter(f => f.is_pinned).sort((a, b) => a.sort_order - b.sort_order);
  }, [folders]);

  // ============================================
  // FILES IN FOLDERS
  // ============================================

  const getFilesInFolder = useCallback(async (folderId) => {
    try {
      const result = await filesAPI.getAll({ folder_id: folderId });
      return result;
    } catch (error) {
      console.error('Error getting files in folder:', error);
      return { success: false, error: error.message };
    }
  }, []);

  const uploadFileToFolder = useCallback(async (folderId, fileOrFormData, options = {}) => {
    try {
      let result;
      
      if (fileOrFormData instanceof FormData) {
        // HTTP mode with FormData - folder_id already in FormData
        result = await filesAPI.upload(fileOrFormData, options);
      } else {
        // IPC mode with file path
        result = await filesAPI.upload(fileOrFormData, {
          ...options,
          folder_id: folderId
        });
      }
      
      return result;
    } catch (error) {
      console.error('Error uploading file:', error);
      return { success: false, error: error.message };
    }
  }, []);

  const uploadFileWithDialog = useCallback(async (folderId, options = {}) => {
    try {
      const result = await filesAPI.uploadWithDialog({
        ...options,
        folder_id: folderId
      });
      
      return result;
    } catch (error) {
      console.error('Error uploading file with dialog:', error);
      return { success: false, error: error.message };
    }
  }, []);

  const moveFileToFolder = useCallback(async (fileId, folderId) => {
    try {
      const result = await filesAPI.moveToFolder(fileId, folderId);
      return result;
    } catch (error) {
      console.error('Error moving file:', error);
      return { success: false, error: error.message };
    }
  }, []);

  const deleteFile = useCallback(async (fileId) => {
    try {
      const result = await filesAPI.delete(fileId);
      return result;
    } catch (error) {
      console.error('Error deleting file:', error);
      return { success: false, error: error.message };
    }
  }, []);

  const toggleFilePin = useCallback(async (fileId) => {
    try {
      const result = await filesAPI.togglePin(fileId);
      return result;
    } catch (error) {
      console.error('Error toggling file pin:', error);
      return { success: false, error: error.message };
    }
  }, []);

  const openFile = useCallback(async (fileId) => {
    try {
      const result = await filesAPI.open(fileId);
      return result;
    } catch (error) {
      console.error('Error opening file:', error);
      return { success: false, error: error.message };
    }
  }, []);

  const exportFile = useCallback(async (fileId, destinationPath) => {
    try {
      const result = await filesAPI.export(fileId, destinationPath);
      return result;
    } catch (error) {
      console.error('Error exporting file:', error);
      return { success: false, error: error.message };
    }
  }, []);

  const showFileInFolder = useCallback(async (fileId) => {
    try {
      const result = await filesAPI.showInFolder(fileId);
      return result;
    } catch (error) {
      console.error('Error showing file in folder:', error);
      return { success: false, error: error.message };
    }
  }, []);

  // ============================================
  // HELPERS
  // ============================================

  const getCategoryById = useCallback((id) => {
    return categories.find(c => c.id === id);
  }, [categories]);

  const getFolderById = useCallback((id) => {
    return folders.find(f => f.id === id);
  }, [folders]);

  const getFoldersByCategory = useCallback((categoryId) => {
    return folders.filter(f => f.category_id === categoryId);
  }, [folders]);

  const value = {
    // State
    categories,
    folders,
    loading,
    error,

    // Actions - Categories
    createCategory,
    updateCategory,
    deleteCategory,
    updateCategorySortOrder,
    getCategoryById,

    // Actions - Folders
    createFolder,
    updateFolder,
    deleteFolder,
    updateFolderSortOrder,
    getFolderWithStats,
    getPinnedFolders,
    getFolderById,
    getFoldersByCategory,

    // Actions - Files
    getFilesInFolder,
    uploadFileToFolder,
    uploadFileWithDialog,
    moveFileToFolder,
    deleteFile,
    toggleFilePin,
    openFile,
    exportFile,
    showFileInFolder,

    // Reload
    reload: loadCategories
  };

  return (
    <ArchiveContext.Provider value={value}>
      {children}
    </ArchiveContext.Provider>
  );
};
