/**
 * Settings API Routes
 * 
 * Express routes for Settings operations in Dev mode
 */

import express from 'express';

const router = express.Router();

/**
 * Initialize routes with controller
 * @param {SettingsController} settingsController
 * @returns {express.Router}
 */
export function createSettingsRoutes(settingsController) {
  
  /**
   * GET /api/settings - Get all settings
   */
  router.get('/', async (req, res) => {
    const result = await settingsController.getSettings();
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  });

  /**
   * GET /api/settings/:key - Get single setting
   */
  router.get('/:key', async (req, res) => {
    const { key } = req.params;
    const result = await settingsController.getSetting(key);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  });

  /**
   * POST /api/settings - Update multiple settings
   */
  router.post('/', async (req, res) => {
    const settings = req.body;
    const result = await settingsController.updateSettings(settings);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  });

  /**
   * PUT /api/settings/:key - Update single setting
   */
  router.put('/:key', async (req, res) => {
    const { key } = req.params;
    const { value } = req.body;
    const result = await settingsController.updateSetting(key, value);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  });

  /**
   * POST /api/settings/formatted-path - Get formatted path
   */
  router.post('/formatted-path', async (req, res) => {
    const { filename, date: dateString } = req.body;
    const date = dateString ? new Date(dateString) : new Date();
    
    const result = await settingsController.getFormattedPath(filename, date);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  });

  /**
   * POST /api/settings/validate-path - Validate path
   */
  router.post('/validate-path', async (req, res) => {
    const { path: dirPath } = req.body;
    const result = await settingsController.validatePath(dirPath);
    
    res.json(result);
  });

  /**
   * POST /api/settings/ensure-directory - Ensure directory exists
   */
  router.post('/ensure-directory', async (req, res) => {
    const { directory } = req.body;
    const result = await settingsController.ensureDirectory(directory);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  });

  return router;
}

export default createSettingsRoutes;
