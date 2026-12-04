/**
 * Filtered Faxes Express Routes
 * 
 * REST API endpoints for filtered faxes management in dev mode.
 */

import express from 'express';

/**
 * Create filtered faxes routes
 * @param {Object} filteredFaxesController - Controller instance
 * @returns {express.Router} Express router
 */
export default function createFilteredFaxesRoutes(filteredFaxesController) {
  const router = express.Router();

  /**
   * POST /api/filtered-faxes
   * Create a new filtered fax
   * Body: { original_fax_id, name, page_numbers[], note }
   */
  router.post('/', async (req, res) => {
    try {
      const { original_fax_id, name, page_numbers, note } = req.body;

      if (!original_fax_id || !name || !page_numbers) {
        return res.status(400).json({
          success: false,
          error: 'original_fax_id, name, and page_numbers are required'
        });
      }

      if (!Array.isArray(page_numbers) || page_numbers.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'page_numbers must be a non-empty array'
        });
      }

      const result = await filteredFaxesController.createFilteredFax(
        original_fax_id,
        name,
        page_numbers,
        note
      );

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
   * GET /api/filtered-faxes
   * Get all filtered faxes
   */
  router.get('/', async (req, res) => {
    try {
      const result = await filteredFaxesController.getAllFilteredFaxes();
      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /api/filtered-faxes/by-original/:originalFaxId
   * Get all filtered faxes for an original fax
   */
  router.get('/by-original/:originalFaxId', async (req, res) => {
    try {
      const originalFaxId = parseInt(req.params.originalFaxId);
      
      if (isNaN(originalFaxId)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid original_fax_id'
        });
      }

      const result = await filteredFaxesController.getByOriginalFaxId(originalFaxId);
      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /api/filtered-faxes/unused-pages/:originalFaxId
   * Get unused pages for an original fax
   */
  router.get('/unused-pages/:originalFaxId', async (req, res) => {
    try {
      const originalFaxId = parseInt(req.params.originalFaxId);
      
      if (isNaN(originalFaxId)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid original_fax_id'
        });
      }

      const result = await filteredFaxesController.getUnusedPages(originalFaxId);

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
   * GET /api/filtered-faxes/:id
   * Get filtered fax by ID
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

      const result = await filteredFaxesController.getFilteredFaxById(id);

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
   * PUT /api/filtered-faxes/:id
   * Update filtered fax
   * Body: { name?, note? }
   */
  router.put('/:id', async (req, res) => {
    try {
      console.log('[FilteredFaxesRoutes] PUT /:id called');
      const id = parseInt(req.params.id);
      console.log('[FilteredFaxesRoutes] ID:', id);
      console.log('[FilteredFaxesRoutes] Body:', JSON.stringify(req.body, null, 2));
      
      if (isNaN(id)) {
        console.error('[FilteredFaxesRoutes] Invalid ID!');
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      console.log('[FilteredFaxesRoutes] Calling controller...');
      const result = await filteredFaxesController.updateFilteredFax(id, req.body);
      console.log('[FilteredFaxesRoutes] Controller result:', result);

      if (!result.success) {
        console.log('[FilteredFaxesRoutes] Update failed, returning 400');
        return res.status(400).json(result);
      }

      console.log('[FilteredFaxesRoutes] Update succeeded, returning result');
      res.json(result);
    } catch (error) {
      console.error('[FilteredFaxesRoutes] Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * PATCH /api/filtered-faxes/:id
   * Update filtered fax (alias for PUT)
   * Body: { name?, note? }
   */
  router.patch('/:id', async (req, res) => {
    try {
      console.log('[FilteredFaxesRoutes] PATCH /:id called');
      const id = parseInt(req.params.id);
      console.log('[FilteredFaxesRoutes] ID:', id);
      console.log('[FilteredFaxesRoutes] Body:', JSON.stringify(req.body, null, 2));
      
      if (isNaN(id)) {
        console.error('[FilteredFaxesRoutes] Invalid ID!');
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      console.log('[FilteredFaxesRoutes] Calling controller...');
      const result = await filteredFaxesController.updateFilteredFax(id, req.body);
      console.log('[FilteredFaxesRoutes] Controller result:', result);

      if (!result.success) {
        console.log('[FilteredFaxesRoutes] Update failed, returning 400');
        return res.status(400).json(result);
      }

      console.log('[FilteredFaxesRoutes] Update succeeded, returning result');
      res.json(result);
    } catch (error) {
      console.error('[FilteredFaxesRoutes] Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * DELETE /api/filtered-faxes/:id
   * Delete filtered fax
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

      console.log('[FilteredFaxesRoutes] Deleting filtered fax:', id);
      const result = await filteredFaxesController.deleteFilteredFax(id);
      console.log('[FilteredFaxesRoutes] Delete result:', result);

      if (!result.success) {
        console.log('[FilteredFaxesRoutes] Delete failed, returning 400');
        return res.status(400).json(result);
      }

      console.log('[FilteredFaxesRoutes] Delete succeeded, returning 200');
      res.json(result);
    } catch (error) {
      console.error('[FilteredFaxesRoutes] Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /api/filtered-faxes/:id/pages
   * Get pages for a filtered fax
   */
  router.get('/:id/pages', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      const result = await filteredFaxesController.getPages(id);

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
   * GET /api/filtered-faxes/unused-pages/:originalFaxId
   * Get unused pages for an original fax
   */
  router.get('/unused-pages/:originalFaxId', async (req, res) => {
    try {
      const originalFaxId = parseInt(req.params.originalFaxId);
      
      if (isNaN(originalFaxId)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid original_fax_id'
        });
      }

      const result = await filteredFaxesController.getUnusedPages(originalFaxId);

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
   * PUT /api/filtered-faxes/:id/pages/:pageId/primary
   * Set primary page
   */
  router.put('/:id/pages/:pageId/primary', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const pageId = parseInt(req.params.pageId);
      
      if (isNaN(id) || isNaN(pageId)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID or page ID'
        });
      }

      const result = await filteredFaxesController.setPrimaryPage(id, pageId);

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
   * GET /api/filtered-faxes/:id/statistics
   * Get statistics for a filtered fax
   */
  router.get('/:id/statistics', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      const result = await filteredFaxesController.getStatistics(id);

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
   * GET /api/filtered-faxes/:id/dependencies
   * Check dependencies (reply)
   */
  router.get('/:id/dependencies', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      const result = await filteredFaxesController.checkDependencies(id);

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
   * GET /api/filtered-faxes/:id/file
   * Get file details
   */
  router.get('/:id/file', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      const result = await filteredFaxesController.getFile(id);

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
   * GET /api/filtered-faxes/:id/file-read
   * Read file buffer
   */
  router.get('/:id/file-read', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      const fileResult = await filteredFaxesController.getFile(id);

      if (!fileResult.success) {
        return res.status(404).json(fileResult);
      }

      const fs = await import('fs/promises');
      const buffer = await fs.readFile(fileResult.data.stored_path);
      
      res.setHeader('Content-Type', fileResult.data.mime_type || 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${fileResult.data.name}"`);
      res.send(buffer);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /api/filtered-faxes/:id/file-open
   * Open file in default application (only works in Electron)
   */
  router.get('/:id/file-open', async (req, res) => {
    res.status(501).json({
      success: false,
      error: 'File opening only available in Electron mode'
    });
  });

  return router;
}
