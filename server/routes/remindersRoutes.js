/**
 * Reminders Routes
 * Express REST API routes for reminders
 */

import express from 'express';

export default function createRemindersRoutes(controller) {
  const router = express.Router();

  // Create reminder
  router.post('/', async (req, res) => {
    const result = await controller.create(req.body);
    res.json(result);
  });

  // Get all reminders
  router.get('/', async (req, res) => {
    const options = {};
    
    if (req.query.is_active !== undefined) {
      options.is_active = req.query.is_active === 'true' || req.query.is_active === '1';
    }
    
    if (req.query.orderBy) {
      options.orderBy = req.query.orderBy;
    }
    
    if (req.query.orderDir) {
      options.orderDir = req.query.orderDir;
    }

    const result = await controller.getAll(options);
    res.json(result);
  });

  // Get standalone reminders
  router.get('/standalone', async (req, res) => {
    const result = await controller.getStandalone();
    res.json(result);
  });

  // Get active reminders for today
  router.get('/active-today', async (req, res) => {
    const result = await controller.getActiveToday();
    res.json(result);
  });

  // Get by date range
  router.get('/date-range', async (req, res) => {
    const { start_date, end_date } = req.query;
    const result = await controller.getByDateRange(start_date, end_date);
    res.json(result);
  });

  // Get by original fax
  router.get('/original-fax/:originalFaxId', async (req, res) => {
    const result = await controller.getByOriginalFax(parseInt(req.params.originalFaxId));
    res.json(result);
  });

  // Get by filtered fax
  router.get('/filtered-fax/:filteredFaxId', async (req, res) => {
    const result = await controller.getByFilteredFax(parseInt(req.params.filteredFaxId));
    res.json(result);
  });

  // Get reminder by ID
  router.get('/:id', async (req, res) => {
    const result = await controller.getById(parseInt(req.params.id));
    res.json(result);
  });

  // Update reminder
  router.patch('/:id', async (req, res) => {
    const result = await controller.update(parseInt(req.params.id), req.body);
    res.json(result);
  });

  // Toggle active status
  router.patch('/:id/toggle-active', async (req, res) => {
    const result = await controller.toggleActive(parseInt(req.params.id));
    res.json(result);
  });

  // Delete reminder
  router.delete('/:id', async (req, res) => {
    const result = await controller.delete(parseInt(req.params.id));
    res.json(result);
  });

  // Get reminder attachments
  router.get('/:id/attachments', async (req, res) => {
    const result = await controller.getAttachments(parseInt(req.params.id));
    res.json(result);
  });

  // Add attachment to reminder
  router.post('/:id/attachments', async (req, res) => {
    const { file_id, sort_order } = req.body;
    const result = await controller.addAttachment(
      parseInt(req.params.id),
      file_id,
      sort_order
    );
    res.json(result);
  });

  // Remove attachment
  router.delete('/attachments/:attachmentId', async (req, res) => {
    const result = await controller.removeAttachment(parseInt(req.params.attachmentId));
    res.json(result);
  });

  // Reorder attachments
  router.post('/:id/attachments/reorder', async (req, res) => {
    const result = await controller.reorderAttachments(
      parseInt(req.params.id),
      req.body
    );
    res.json(result);
  });

  return router;
}
