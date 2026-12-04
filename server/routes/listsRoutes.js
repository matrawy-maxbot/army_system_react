/**
 * Lists Express Routes
 * 
 * REST API endpoints for lists management in dev mode.
 */

import express from 'express';

/**
 * Create lists routes
 * @param {Object} listsController - Controller instance
 * @returns {express.Router} Express router
 */
export default function createListsRoutes(listsController) {
  const router = express.Router();

  /**
   * POST /api/lists
   * Create a new list
   * Body: { name, is_default?, is_system?, sort_order? }
   */
  router.post('/', async (req, res) => {
    try {
      const { name, is_default, is_system, sort_order } = req.body;

      if (!name) {
        return res.status(400).json({
          success: false,
          error: 'name is required'
        });
      }

      const result = await listsController.createList(name, is_default, is_system, sort_order);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.status(201).json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /api/lists
   * Get all lists
   */
  router.get('/', async (req, res) => {
    try {
      const result = await listsController.getAllLists();
      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * PUT /api/lists/sort-order
   * Update sort order for multiple lists
   * Body: [{ id, order }, ...]
   * MUST BE BEFORE /:id routes
   */
  router.put('/sort-order', async (req, res) => {
    try {
      if (!Array.isArray(req.body)) {
        return res.status(400).json({
          success: false,
          error: 'Body must be an array of { id, order } objects'
        });
      }

      const result = await listsController.updateSortOrder(req.body);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /api/lists/item-lists
   * Get all lists containing a specific item
   * Query params: item_type, file_id
   * MUST BE BEFORE /:id routes
   */
  router.get('/item-lists', async (req, res) => {
    try {
      const { item_type, file_id } = req.query;

      if (!item_type || !file_id) {
        return res.status(400).json({
          success: false,
          error: 'item_type and file_id query parameters are required'
        });
      }

      const result = await listsController.getItemLists(item_type, parseInt(file_id));

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /api/lists/:id
   * Get list by ID
   */
  router.get('/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      const result = await listsController.getListById(id);

      if (!result.success) {
        return res.status(404).json(result);
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /api/lists/:id/with-items
   * Get list with all its items
   */
  router.get('/:id/with-items', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      const result = await listsController.getListWithItems(id);

      if (!result.success) {
        return res.status(404).json(result);
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * PUT /api/lists/:id
   * Update list
   * Body: { name?, is_default?, sort_order? }
   */
  router.put('/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      const result = await listsController.updateList(id, req.body);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * DELETE /api/lists/:id
   * Delete list
   */
  router.delete('/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      const result = await listsController.deleteList(id);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /api/lists/:id/items
   * Get all items in a list
   */
  router.get('/:id/items', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      const result = await listsController.getListItems(id);

      if (!result.success) {
        return res.status(404).json(result);
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * POST /api/lists/:id/items
   * Add an item to a list
   * Body: { item_type, file_id }
   */
  router.post('/:id/items', async (req, res) => {
    try {
      const listId = parseInt(req.params.id);
      
      if (isNaN(listId)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid list ID'
        });
      }

      const { item_type, file_id } = req.body;

      if (!item_type || !file_id) {
        return res.status(400).json({
          success: false,
          error: 'item_type and file_id are required'
        });
      }

      const result = await listsController.addItemToList(listId, item_type, file_id);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.status(201).json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * DELETE /api/lists/:id/items
   * Remove an item from a list
   * Body: { item_type, file_id }
   */
  router.delete('/:id/items', async (req, res) => {
    try {
      const listId = parseInt(req.params.id);
      
      if (isNaN(listId)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid list ID'
        });
      }

      const { item_type, file_id } = req.body;

      if (!item_type || !file_id) {
        return res.status(400).json({
          success: false,
          error: 'item_type and file_id are required'
        });
      }

      const result = await listsController.removeItemFromList(listId, item_type, file_id);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /api/lists/:id/check-item
   * Check if an item exists in a list
   * Query params: item_type, file_id
   */
  router.get('/:id/check-item', async (req, res) => {
    try {
      const listId = parseInt(req.params.id);
      
      if (isNaN(listId)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid list ID'
        });
      }

      const { item_type, file_id } = req.query;

      if (!item_type || !file_id) {
        return res.status(400).json({
          success: false,
          error: 'item_type and file_id query parameters are required'
        });
      }

      const result = await listsController.isItemInList(listId, item_type, parseInt(file_id));

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * DELETE /api/lists/:id/clear
   * Clear all items from a list
   */
  router.delete('/:id/clear', async (req, res) => {
    try {
      const listId = parseInt(req.params.id);
      
      if (isNaN(listId)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid list ID'
        });
      }

      const result = await listsController.clearList(listId);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  return router;
}
