/**
 * Archive Routes
 * Express REST API routes for archive categories and folders
 */

import express from 'express';

/**
 * Create archive routes
 * @param {ArchiveController} controller 
 * @returns {express.Router}
 */
export default function createArchiveRoutes(controller) {
  const router = express.Router();

  // ============================================
  // CATEGORIES
  // ============================================

  // Get all categories
  router.get('/categories', async (req, res) => {
    const options = {
      orderBy: req.query.orderBy || 'sort_order',
      orderDir: req.query.orderDir || 'ASC'
    };
    const result = await controller.getAllCategories(options);
    res.json(result);
  });

  // Get all categories with stats
  router.get('/categories/stats', async (req, res) => {
    const options = {
      orderBy: req.query.orderBy || 'sort_order',
      orderDir: req.query.orderDir || 'ASC'
    };
    const result = await controller.getAllCategoriesWithStats(options);
    res.json(result);
  });

  // Get archive statistics
  router.get('/statistics', async (req, res) => {
    const result = await controller.getArchiveStatistics();
    res.json(result);
  });

  // Get category tree
  router.get('/tree', async (req, res) => {
    const options = {
      orderBy: req.query.orderBy || 'sort_order',
      orderDir: req.query.orderDir || 'ASC'
    };
    const result = await controller.getCategoryTree(options);
    res.json(result);
  });

  // Get category by ID
  router.get('/categories/:id', async (req, res) => {
    const result = await controller.getCategoryById(parseInt(req.params.id));
    res.json(result);
  });

  // Get category with stats
  router.get('/categories/:id/stats', async (req, res) => {
    const result = await controller.getCategoryWithStats(parseInt(req.params.id));
    res.json(result);
  });

  // Create category
  router.post('/categories', async (req, res) => {
    const result = await controller.createCategory(req.body);
    res.json(result);
  });

  // Update category
  router.put('/categories/:id', async (req, res) => {
    const result = await controller.updateCategory(parseInt(req.params.id), req.body);
    res.json(result);
  });

  // Delete category
  router.delete('/categories/:id', async (req, res) => {
    const result = await controller.deleteCategory(parseInt(req.params.id));
    res.json(result);
  });

  // Bulk update category sort order
  router.post('/categories/sort-order', async (req, res) => {
    const result = await controller.bulkUpdateCategorySortOrder(req.body.items);
    res.json(result);
  });

  // ============================================
  // FOLDERS
  // ============================================

  // Get all folders (optionally by category)
  router.get('/folders', async (req, res) => {
    const options = {
      category_id: req.query.category_id ? parseInt(req.query.category_id) : null,
      orderBy: req.query.orderBy || 'sort_order',
      orderDir: req.query.orderDir || 'ASC'
    };
    const result = await controller.getAllFolders(options);
    res.json(result);
  });

  // Get all folders with stats
  router.get('/folders/stats', async (req, res) => {
    const options = {
      category_id: req.query.category_id ? parseInt(req.query.category_id) : null,
      orderBy: req.query.orderBy || 'sort_order',
      orderDir: req.query.orderDir || 'ASC'
    };
    const result = await controller.getAllFoldersWithStats(options);
    res.json(result);
  });

  // Get folder by ID
  router.get('/folders/:id', async (req, res) => {
    const result = await controller.getFolderById(parseInt(req.params.id));
    res.json(result);
  });

  // Get folder with stats
  router.get('/folders/:id/stats', async (req, res) => {
    const result = await controller.getFolderWithStats(parseInt(req.params.id));
    res.json(result);
  });

  // Get folders by category
  router.get('/categories/:categoryId/folders', async (req, res) => {
    const options = {
      orderBy: req.query.orderBy || 'sort_order',
      orderDir: req.query.orderDir || 'ASC'
    };
    const result = await controller.getFoldersByCategory(
      parseInt(req.params.categoryId),
      options
    );
    res.json(result);
  });

  // Create folder
  router.post('/folders', async (req, res) => {
    const result = await controller.createFolder(req.body);
    res.json(result);
  });

  // Update folder
  router.put('/folders/:id', async (req, res) => {
    const result = await controller.updateFolder(parseInt(req.params.id), req.body);
    res.json(result);
  });

  // Delete folder
  router.delete('/folders/:id', async (req, res) => {
    const result = await controller.deleteFolder(parseInt(req.params.id));
    res.json(result);
  });

  // Bulk update folder sort order
  router.post('/folders/sort-order', async (req, res) => {
    const result = await controller.bulkUpdateFolderSortOrder(req.body.items);
    res.json(result);
  });

  return router;
}
