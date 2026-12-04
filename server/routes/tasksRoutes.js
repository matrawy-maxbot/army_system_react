/**
 * Tasks Express Routes
 * REST API endpoints for tasks management
 */

import express from 'express';

export default function createTasksRoutes(tasksController) {
  const router = express.Router();

  // Create task
  router.post('/', async (req, res) => {
    const result = await tasksController.createTask(req.body);
    res.json(result);
  });

  // Bulk update sort orders (reorder) - MUST come before /:id routes
  router.post('/reorder', async (req, res) => {
    const result = await tasksController.bulkUpdateSortOrder(req.body.items || req.body);
    res.json(result);
  });

  // Get all tasks
  router.get('/', async (req, res) => {
    const options = {};
    
    if (req.query.is_completed !== undefined) {
      options.is_completed = req.query.is_completed === 'true';
    }
    
    if (req.query.orderBy) {
      options.orderBy = req.query.orderBy;
    }
    
    if (req.query.orderDir) {
      options.orderDir = req.query.orderDir;
    }
    
    const result = await tasksController.getAllTasks(options);
    res.json(result);
  });

  // Get completed tasks - MUST come before /:id
  router.get('/completed', async (req, res) => {
    const result = await tasksController.getCompletedTasks();
    res.json(result);
  });

  // Get pending tasks - MUST come before /:id
  router.get('/pending', async (req, res) => {
    const result = await tasksController.getPendingTasks();
    res.json(result);
  });

  // Get statistics - MUST come before /:id
  router.get('/statistics', async (req, res) => {
    const result = await tasksController.getTasksStatistics();
    res.json(result);
  });

  // Toggle task completion - MUST come before generic /:id routes
  router.patch('/:id/toggle', async (req, res) => {
    const result = await tasksController.toggleTaskCompletion(parseInt(req.params.id));
    res.json(result);
  });

  // Update sort order - MUST come before generic /:id routes
  router.patch('/:id/sort-order', async (req, res) => {
    const result = await tasksController.updateTaskSortOrder(
      parseInt(req.params.id),
      req.body.sort_order
    );
    res.json(result);
  });

  // Get task by ID
  router.get('/:id', async (req, res) => {
    const result = await tasksController.getTaskById(parseInt(req.params.id));
    res.json(result);
  });

  // Update task
  router.patch('/:id', async (req, res) => {
    const result = await tasksController.updateTask(parseInt(req.params.id), req.body);
    res.json(result);
  });

  // Delete task
  router.delete('/:id', async (req, res) => {
    const result = await tasksController.deleteTask(parseInt(req.params.id));
    res.json(result);
  });

  return router;
}
