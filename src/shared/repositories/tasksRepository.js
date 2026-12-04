/**
 * Tasks Repository
 * Data access layer for tasks management
 * Independent module - no dependencies
 */

export default class TasksRepository {
  constructor(db) {
    this.db = db;
  }

  /**
   * Create a new task
   */
  create(data) {
    const stmt = this.db.prepare(`
      INSERT INTO tasks 
      (title, description, is_completed, sort_order, completed_at)
      VALUES (?, ?, ?, COALESCE(?, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM tasks)), ?)
    `);

    const info = stmt.run(
      data.title,
      data.description || null,
      data.is_completed ? 1 : 0,
      data.sort_order || null,
      data.completed_at || null
    );

    return this.getById(info.lastInsertRowid);
  }

  /**
   * Get task by ID
   */
  getById(id) {
    const stmt = this.db.prepare('SELECT * FROM tasks WHERE id = ?');
    const task = stmt.get(id);
    if (task) {
      task.is_completed = Boolean(task.is_completed);
    }
    return task;
  }

  /**
   * Get all tasks
   */
  getAll(options = {}) {
    const { is_completed, orderBy = 'sort_order', orderDir = 'ASC' } = options;
    
    let query = 'SELECT * FROM tasks WHERE 1=1';
    const params = [];

    if (is_completed !== undefined) {
      query += ' AND is_completed = ?';
      params.push(is_completed ? 1 : 0);
    }

    query += ` ORDER BY ${orderBy} ${orderDir}`;
    
    const stmt = this.db.prepare(query);
    const tasks = stmt.all(...params);
    
    return tasks.map(task => ({
      ...task,
      is_completed: Boolean(task.is_completed)
    }));
  }

  /**
   * Update task
   */
  update(id, data) {
    const fields = [];
    const values = [];

    if (data.title !== undefined) {
      fields.push('title = ?');
      values.push(data.title);
    }
    if (data.description !== undefined) {
      fields.push('description = ?');
      values.push(data.description);
    }
    if (data.is_completed !== undefined) {
      fields.push('is_completed = ?');
      values.push(data.is_completed ? 1 : 0);
    }
    if (data.sort_order !== undefined) {
      fields.push('sort_order = ?');
      values.push(data.sort_order);
    }
    if (data.completed_at !== undefined) {
      fields.push('completed_at = ?');
      values.push(data.completed_at);
    }

    if (fields.length === 0) {
      return this.getById(id);
    }

    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    const stmt = this.db.prepare(`
      UPDATE tasks 
      SET ${fields.join(', ')}
      WHERE id = ?
    `);

    stmt.run(...values);
    return this.getById(id);
  }

  /**
   * Toggle task completion status
   */
  toggleCompletion(id) {
    const task = this.getById(id);
    if (!task) {
      return null;
    }

    const newStatus = !task.is_completed;
    const completedAt = newStatus ? new Date().toISOString() : null;

    const stmt = this.db.prepare(`
      UPDATE tasks 
      SET is_completed = ?,
          completed_at = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);

    stmt.run(newStatus ? 1 : 0, completedAt, id);
    return this.getById(id);
  }

  /**
   * Delete task
   */
  delete(id) {
    const stmt = this.db.prepare('DELETE FROM tasks WHERE id = ?');
    const info = stmt.run(id);
    return info.changes > 0;
  }

  /**
   * Update sort order
   */
  updateSortOrder(id, newSortOrder) {
    const stmt = this.db.prepare(`
      UPDATE tasks 
      SET sort_order = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);

    stmt.run(newSortOrder, id);
    return this.getById(id);
  }

  /**
   * Bulk update sort orders
   */
  bulkUpdateSortOrder(items) {
    const updateStmt = this.db.prepare(`
      UPDATE tasks 
      SET sort_order = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);

    const transaction = this.db.transaction((items) => {
      for (const item of items) {
        updateStmt.run(item.sort_order, item.id);
      }
    });

    transaction(items);
    return true;
  }

  /**
   * Get completed tasks count
   */
  getCompletedCount() {
    const stmt = this.db.prepare('SELECT COUNT(*) as count FROM tasks WHERE is_completed = 1');
    return stmt.get().count;
  }

  /**
   * Get pending tasks count
   */
  getPendingCount() {
    const stmt = this.db.prepare('SELECT COUNT(*) as count FROM tasks WHERE is_completed = 0');
    return stmt.get().count;
  }

  /**
   * Get tasks statistics
   */
  getStatistics() {
    const stmt = this.db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN is_completed = 1 THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN is_completed = 0 THEN 1 ELSE 0 END) as pending
      FROM tasks
    `);
    return stmt.get();
  }
}
