/**
 * Tasks Controller
 * Business logic for tasks management
 * Independent module - no dependencies
 */

export default class TasksController {
  constructor(tasksRepo, app = null) {
    this.tasksRepo = tasksRepo;
    this.app = app;
  }

  /**
   * Create a new task
   */
  async createTask(data) {
    try {
      // Validate required fields
      if (!data.title || data.title.trim() === '') {
        return { success: false, error: 'Title is required' };
      }

      // Validate title length
      if (data.title.length > 500) {
        return { success: false, error: 'Title cannot exceed 500 characters' };
      }

      // Validate description length if provided
      if (data.description && data.description.length > 2000) {
        return { success: false, error: 'Description cannot exceed 2000 characters' };
      }

      // Validate sort_order if provided
      if (data.sort_order !== undefined && data.sort_order !== null) {
        if (typeof data.sort_order !== 'number' || data.sort_order < 0) {
          return { success: false, error: 'Sort order must be a positive number' };
        }
      }

      const task = this.tasksRepo.create({
        title: data.title.trim(),
        description: data.description?.trim() || null,
        is_completed: data.is_completed || false,
        sort_order: data.sort_order || null,
        completed_at: data.is_completed ? new Date().toISOString() : null
      });

      return { success: true, data: task };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get task by ID
   */
  async getTaskById(id) {
    try {
      if (!id || typeof id !== 'number') {
        return { success: false, error: 'Valid task ID is required' };
      }

      const task = this.tasksRepo.getById(id);
      if (!task) {
        return { success: false, error: 'Task not found' };
      }

      return { success: true, data: task };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all tasks
   */
  async getAllTasks(options = {}) {
    try {
      const tasks = this.tasksRepo.getAll(options);
      return { success: true, data: tasks };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get completed tasks
   */
  async getCompletedTasks() {
    try {
      const tasks = this.tasksRepo.getAll({ is_completed: true });
      return { success: true, data: tasks };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get pending tasks
   */
  async getPendingTasks() {
    try {
      const tasks = this.tasksRepo.getAll({ is_completed: false });
      return { success: true, data: tasks };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Update task
   */
  async updateTask(id, data) {
    try {
      if (!id || typeof id !== 'number') {
        return { success: false, error: 'Valid task ID is required' };
      }

      // Check if task exists
      const existing = this.tasksRepo.getById(id);
      if (!existing) {
        return { success: false, error: 'Task not found' };
      }

      // Validate title if provided
      if (data.title !== undefined) {
        if (!data.title || data.title.trim() === '') {
          return { success: false, error: 'Title cannot be empty' };
        }
        if (data.title.length > 500) {
          return { success: false, error: 'Title cannot exceed 500 characters' };
        }
        data.title = data.title.trim();
      }

      // Validate description if provided
      if (data.description !== undefined && data.description !== null) {
        if (data.description.length > 2000) {
          return { success: false, error: 'Description cannot exceed 2000 characters' };
        }
        data.description = data.description.trim();
      }

      // Validate sort_order if provided
      if (data.sort_order !== undefined && data.sort_order !== null) {
        if (typeof data.sort_order !== 'number' || data.sort_order < 0) {
          return { success: false, error: 'Sort order must be a positive number' };
        }
      }

      const updated = this.tasksRepo.update(id, data);
      return { success: true, data: updated };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Toggle task completion status
   */
  async toggleTaskCompletion(id) {
    try {
      if (!id || typeof id !== 'number') {
        return { success: false, error: 'Valid task ID is required' };
      }

      const task = this.tasksRepo.toggleCompletion(id);
      if (!task) {
        return { success: false, error: 'Task not found' };
      }

      return { success: true, data: task };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete task
   */
  async deleteTask(id) {
    try {
      if (!id || typeof id !== 'number') {
        return { success: false, error: 'Valid task ID is required' };
      }

      // Check if task exists
      const existing = this.tasksRepo.getById(id);
      if (!existing) {
        return { success: false, error: 'Task not found' };
      }

      const deleted = this.tasksRepo.delete(id);
      if (!deleted) {
        return { success: false, error: 'Failed to delete task' };
      }

      return { success: true, data: { id } };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Update task sort order
   */
  async updateTaskSortOrder(id, sortOrder) {
    try {
      if (!id || typeof id !== 'number') {
        return { success: false, error: 'Valid task ID is required' };
      }

      if (typeof sortOrder !== 'number' || sortOrder < 0) {
        return { success: false, error: 'Sort order must be a positive number' };
      }

      // Check if task exists
      const existing = this.tasksRepo.getById(id);
      if (!existing) {
        return { success: false, error: 'Task not found' };
      }

      const updated = this.tasksRepo.updateSortOrder(id, sortOrder);
      return { success: true, data: updated };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Bulk update sort orders
   */
  async bulkUpdateSortOrder(items) {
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

        // Check if task exists
        const existing = this.tasksRepo.getById(item.id);
        if (!existing) {
          return { success: false, error: `Task with ID ${item.id} not found` };
        }
      }

      this.tasksRepo.bulkUpdateSortOrder(items);
      return { success: true, data: { updated: items.length } };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get tasks statistics
   */
  async getTasksStatistics() {
    try {
      const stats = this.tasksRepo.getStatistics();
      return { success: true, data: stats };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}
