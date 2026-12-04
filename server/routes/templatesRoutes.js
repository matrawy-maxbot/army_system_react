/**
 * Templates Express Routes
 * 
 * REST API endpoints for templates management in dev mode.
 */

import express from 'express';

/**
 * Create templates routes
 * @param {Object} templatesController - Controller instance
 * @returns {express.Router} Express router
 */
export default function createTemplatesRoutes(templatesController) {
  const router = express.Router();

  /**
   * POST /api/templates
   * Create a new template
   * Body: { file_id, name, sort_order? }
   */
  router.post('/', async (req, res) => {
    try {
      const { file_id, name, sort_order } = req.body;

      if (!file_id || !name) {
        return res.status(400).json({
          success: false,
          error: 'file_id and name are required'
        });
      }

      const result = await templatesController.createTemplate(file_id, name, sort_order);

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
   * GET /api/templates
   * Get all templates
   */
  router.get('/', async (req, res) => {
    try {
      const result = await templatesController.getAllTemplates();
      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /api/templates/:id
   * Get template by ID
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

      const result = await templatesController.getTemplateById(id);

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
   * PATCH /api/templates/:id
   * Update template
   * Body: { name?, sort_order? }
   */
  router.patch('/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      const result = await templatesController.updateTemplate(id, req.body);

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
   * DELETE /api/templates/:id
   * Delete template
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

      const result = await templatesController.deleteTemplate(id);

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
   * POST /api/templates/sort-order
   * Update sort order for multiple templates
   * Body: { template_orders: [{ id, order }, ...] }
   */
  router.post('/sort-order', async (req, res) => {
    try {
      const { template_orders } = req.body;
      
      if (!Array.isArray(template_orders)) {
        return res.status(400).json({
          success: false,
          error: 'template_orders must be an array of { id, order } objects'
        });
      }

      const result = await templatesController.updateSortOrder(template_orders);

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
   * GET /api/templates/:id/replies
   * Get replies using this template
   */
  router.get('/:id/replies', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      const result = await templatesController.getRepliesUsingTemplate(id);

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
   * POST /api/templates/:id/clone
   * Clone a template file to copies folder
   * Creates a copy in storage/copies/[year]/[month]/[day]/
   */
  router.post('/:id/clone', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      const result = await templatesController.cloneTemplate(id);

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

  return router;
}
