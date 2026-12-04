/**
 * Archive Controller
 * Business logic for archive categories and folders management
 * Independent module used by files
 */

export default class ArchiveController {
  constructor(archiveRepo, app = null) {
    this.archiveRepo = archiveRepo;
    this.app = app;
  }

  // ============================================
  // CATEGORIES
  // ============================================

  /**
   * Create a new category
   */
  async createCategory(data) {
    try {
      // Validate required fields
      if (!data.name || data.name.trim() === '') {
        return { success: false, error: 'Category name is required' };
      }

      // Validate name length
      if (data.name.length > 200) {
        return { success: false, error: 'Category name cannot exceed 200 characters' };
      }

      // Validate description length if provided
      if (data.description && data.description.length > 1000) {
        return { success: false, error: 'Description cannot exceed 1000 characters' };
      }

      // Validate sort_order if provided
      if (data.sort_order !== undefined && data.sort_order !== null) {
        if (typeof data.sort_order !== 'number' || data.sort_order < 0) {
          return { success: false, error: 'Sort order must be a positive number' };
        }
      }

      const category = this.archiveRepo.createCategory({
        name: data.name.trim(),
        description: data.description?.trim() || null,
        sort_order: data.sort_order || null
      });

      return { success: true, data: category };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get category by ID
   */
  async getCategoryById(id) {
    try {
      if (!id || typeof id !== 'number') {
        return { success: false, error: 'Valid category ID is required' };
      }

      const category = this.archiveRepo.getCategoryById(id);
      if (!category) {
        return { success: false, error: 'Category not found' };
      }

      return { success: true, data: category };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all categories
   */
  async getAllCategories(options = {}) {
    try {
      const { orderBy = 'sort_order', orderDir = 'ASC' } = options;
      const categories = this.archiveRepo.getAllCategories(orderBy, orderDir);
      return { success: true, data: categories };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get category with statistics
   */
  async getCategoryWithStats(id) {
    try {
      if (!id || typeof id !== 'number') {
        return { success: false, error: 'Valid category ID is required' };
      }

      const category = this.archiveRepo.getCategoryWithStats(id);
      if (!category) {
        return { success: false, error: 'Category not found' };
      }

      return { success: true, data: category };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all categories with statistics
   */
  async getAllCategoriesWithStats(options = {}) {
    try {
      const { orderBy = 'sort_order', orderDir = 'ASC' } = options;
      const categories = this.archiveRepo.getAllCategoriesWithStats(orderBy, orderDir);
      return { success: true, data: categories };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Update category
   */
  async updateCategory(id, data) {
    try {
      if (!id || typeof id !== 'number') {
        return { success: false, error: 'Valid category ID is required' };
      }

      // Check if category exists
      const existing = this.archiveRepo.getCategoryById(id);
      if (!existing) {
        return { success: false, error: 'Category not found' };
      }

      // Validate name if provided
      if (data.name !== undefined) {
        if (!data.name || data.name.trim() === '') {
          return { success: false, error: 'Category name cannot be empty' };
        }
        if (data.name.length > 200) {
          return { success: false, error: 'Category name cannot exceed 200 characters' };
        }
        data.name = data.name.trim();
      }

      // Validate description if provided
      if (data.description !== undefined && data.description !== null) {
        if (data.description.length > 1000) {
          return { success: false, error: 'Description cannot exceed 1000 characters' };
        }
        data.description = data.description.trim();
      }

      // Validate sort_order if provided
      if (data.sort_order !== undefined && data.sort_order !== null) {
        if (typeof data.sort_order !== 'number' || data.sort_order < 0) {
          return { success: false, error: 'Sort order must be a positive number' };
        }
      }

      const updated = this.archiveRepo.updateCategory(id, data);
      return { success: true, data: updated };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete category
   */
  async deleteCategory(id) {
    try {
      if (!id || typeof id !== 'number') {
        return { success: false, error: 'Valid category ID is required' };
      }

      // Check if category exists
      const existing = this.archiveRepo.getCategoryById(id);
      if (!existing) {
        return { success: false, error: 'Category not found' };
      }

      // Check if category has folders
      const hasFolders = this.archiveRepo.categoryHasFolders(id);
      if (hasFolders) {
        return { 
          success: false, 
          error: 'Cannot delete category that has folders. Delete folders first.' 
        };
      }

      const deleted = this.archiveRepo.deleteCategory(id);
      if (!deleted) {
        return { success: false, error: 'Failed to delete category' };
      }

      return { success: true, data: { id } };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Bulk update category sort orders
   */
  async bulkUpdateCategorySortOrder(items) {
    try {
      if (!Array.isArray(items) || items.length === 0) {
        return { success: false, error: 'Items array is required' };
      }

      // Validate each item
      for (const item of items) {
        if (!item.id || typeof item.id !== 'number') {
          return { success: false, error: 'Each item must have a valid ID' };
        }
        if (typeof item.sort_order !== 'number' || item.sort_order < 0) {
          return { success: false, error: 'Each item must have a valid sort order' };
        }

        // Check if category exists
        const existing = this.archiveRepo.getCategoryById(item.id);
        if (!existing) {
          return { success: false, error: `Category with ID ${item.id} not found` };
        }
      }

      this.archiveRepo.bulkUpdateCategorySortOrder(items);
      return { success: true, data: { updated: items.length } };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // ============================================
  // FOLDERS
  // ============================================

  /**
   * Create a new folder
   */
  async createFolder(data) {
    try {
      // Validate required fields
      if (!data.category_id || typeof data.category_id !== 'number') {
        return { success: false, error: 'Valid category ID is required' };
      }

      if (!data.name || data.name.trim() === '') {
        return { success: false, error: 'Folder name is required' };
      }

      // Check if category exists
      const category = this.archiveRepo.getCategoryById(data.category_id);
      if (!category) {
        return { success: false, error: 'Category not found' };
      }

      // Validate name length
      if (data.name.length > 200) {
        return { success: false, error: 'Folder name cannot exceed 200 characters' };
      }

      // Validate description length if provided
      if (data.description && data.description.length > 1000) {
        return { success: false, error: 'Description cannot exceed 1000 characters' };
      }

      // Validate sort_order if provided
      if (data.sort_order !== undefined && data.sort_order !== null) {
        if (typeof data.sort_order !== 'number' || data.sort_order < 0) {
          return { success: false, error: 'Sort order must be a positive number' };
        }
      }

      const folder = this.archiveRepo.createFolder({
        category_id: data.category_id,
        name: data.name.trim(),
        description: data.description?.trim() || null,
        sort_order: data.sort_order || null
      });

      return { success: true, data: folder };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get folder by ID
   */
  async getFolderById(id) {
    try {
      if (!id || typeof id !== 'number') {
        return { success: false, error: 'Valid folder ID is required' };
      }

      const folder = this.archiveRepo.getFolderById(id);
      if (!folder) {
        return { success: false, error: 'Folder not found' };
      }

      return { success: true, data: folder };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all folders (optionally by category)
   */
  async getAllFolders(options = {}) {
    try {
      const { 
        category_id = null, 
        orderBy = 'sort_order', 
        orderDir = 'ASC' 
      } = options;

      const folders = this.archiveRepo.getAllFolders(category_id, orderBy, orderDir);
      return { success: true, data: folders };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get folders by category
   */
  async getFoldersByCategory(categoryId, options = {}) {
    try {
      if (!categoryId || typeof categoryId !== 'number') {
        return { success: false, error: 'Valid category ID is required' };
      }

      // Check if category exists
      const category = this.archiveRepo.getCategoryById(categoryId);
      if (!category) {
        return { success: false, error: 'Category not found' };
      }

      const { orderBy = 'sort_order', orderDir = 'ASC' } = options;
      const folders = this.archiveRepo.getFoldersByCategory(categoryId, orderBy, orderDir);
      return { success: true, data: folders };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get folder with statistics
   */
  async getFolderWithStats(id) {
    try {
      if (!id || typeof id !== 'number') {
        return { success: false, error: 'Valid folder ID is required' };
      }

      const folder = this.archiveRepo.getFolderWithStats(id);
      if (!folder) {
        return { success: false, error: 'Folder not found' };
      }

      return { success: true, data: folder };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all folders with statistics
   */
  async getAllFoldersWithStats(options = {}) {
    try {
      const { 
        category_id = null, 
        orderBy = 'sort_order', 
        orderDir = 'ASC' 
      } = options;

      const folders = this.archiveRepo.getAllFoldersWithStats(category_id, orderBy, orderDir);
      return { success: true, data: folders };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Update folder
   */
  async updateFolder(id, data) {
    try {
      if (!id || typeof id !== 'number') {
        return { success: false, error: 'Valid folder ID is required' };
      }

      // Check if folder exists
      const existing = this.archiveRepo.getFolderById(id);
      if (!existing) {
        return { success: false, error: 'Folder not found' };
      }

      // Validate category_id if provided
      if (data.category_id !== undefined) {
        if (!data.category_id || typeof data.category_id !== 'number') {
          return { success: false, error: 'Valid category ID is required' };
        }
        // Check if new category exists
        const category = this.archiveRepo.getCategoryById(data.category_id);
        if (!category) {
          return { success: false, error: 'Category not found' };
        }
      }

      // Validate name if provided
      if (data.name !== undefined) {
        if (!data.name || data.name.trim() === '') {
          return { success: false, error: 'Folder name cannot be empty' };
        }
        if (data.name.length > 200) {
          return { success: false, error: 'Folder name cannot exceed 200 characters' };
        }
        data.name = data.name.trim();
      }

      // Validate description if provided
      if (data.description !== undefined && data.description !== null) {
        if (data.description.length > 1000) {
          return { success: false, error: 'Description cannot exceed 1000 characters' };
        }
        data.description = data.description.trim();
      }

      // Validate sort_order if provided
      if (data.sort_order !== undefined && data.sort_order !== null) {
        if (typeof data.sort_order !== 'number' || data.sort_order < 0) {
          return { success: false, error: 'Sort order must be a positive number' };
        }
      }

      const updated = this.archiveRepo.updateFolder(id, data);
      return { success: true, data: updated };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete folder
   */
  async deleteFolder(id) {
    try {
      if (!id || typeof id !== 'number') {
        return { success: false, error: 'Valid folder ID is required' };
      }

      // Check if folder exists
      const existing = this.archiveRepo.getFolderById(id);
      if (!existing) {
        return { success: false, error: 'Folder not found' };
      }

      // Check if folder has files
      const hasFiles = this.archiveRepo.folderHasFiles(id);
      if (hasFiles) {
        return { 
          success: false, 
          error: 'Cannot delete folder that has files. Move or delete files first.' 
        };
      }

      const deleted = this.archiveRepo.deleteFolder(id);
      if (!deleted) {
        return { success: false, error: 'Failed to delete folder' };
      }

      return { success: true, data: { id } };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Bulk update folder sort orders
   */
  async bulkUpdateFolderSortOrder(items) {
    try {
      if (!Array.isArray(items) || items.length === 0) {
        return { success: false, error: 'Items array is required' };
      }

      // Validate each item
      for (const item of items) {
        if (!item.id || typeof item.id !== 'number') {
          return { success: false, error: 'Each item must have a valid ID' };
        }
        if (typeof item.sort_order !== 'number' || item.sort_order < 0) {
          return { success: false, error: 'Each item must have a valid sort order' };
        }

        // Check if folder exists
        const existing = this.archiveRepo.getFolderById(item.id);
        if (!existing) {
          return { success: false, error: `Folder with ID ${item.id} not found` };
        }
      }

      this.archiveRepo.bulkUpdateFolderSortOrder(items);
      return { success: true, data: { updated: items.length } };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // ============================================
  // GENERAL
  // ============================================

  /**
   * Get full category tree with folders
   */
  async getCategoryTree(options = {}) {
    try {
      const { orderBy = 'sort_order', orderDir = 'ASC' } = options;
      const tree = this.archiveRepo.getCategoryTree(orderBy, orderDir);
      return { success: true, data: tree };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get archive statistics
   */
  async getArchiveStatistics() {
    try {
      const stats = this.archiveRepo.getArchiveStatistics();
      return { success: true, data: stats };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}
