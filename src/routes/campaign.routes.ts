import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { validate } from '../middleware/validation';
import { authenticate } from '../middleware/auth';
import * as campaignController from '../controllers/campaign.controller';

const router = Router();

// Apply authentication to all routes
router.use(authenticate);

// List campaigns
router.get(
  '/',
  validate([
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('status').optional().isString(),
    query('type').optional().isString(),
  ]),
  campaignController.listCampaigns
);

// Get campaign by ID
router.get(
  '/:id',
  validate([param('id').isUUID()]),
  campaignController.getCampaign
);

// Create campaign
router.post(
  '/',
  validate([
    body('name').notEmpty().trim(),
    body('type').notEmpty(),
    body('description').optional().trim(),
    body('templateId').optional().isUUID(),
  ]),
  campaignController.createCampaign
);

// Update campaign
router.put(
  '/:id',
  validate([
    param('id').isUUID(),
    body('name').optional().trim(),
    body('description').optional().trim(),
    body('personalizationConfig').optional().isObject(),
    body('deliveryConfig').optional().isObject(),
  ]),
  campaignController.updateCampaign
);

// Delete campaign
router.delete(
  '/:id',
  validate([param('id').isUUID()]),
  campaignController.deleteCampaign
);

// Add recipients to campaign
router.post(
  '/:id/recipients',
  validate([
    param('id').isUUID(),
    body('recipientIds').isArray(),
    body('recipientIds.*').isUUID(),
  ]),
  campaignController.addRecipients
);

// Remove recipient from campaign
router.delete(
  '/:id/recipients/:recipientId',
  validate([
    param('id').isUUID(),
    param('recipientId').isUUID(),
  ]),
  campaignController.removeRecipient
);

// Generate videos for campaign
router.post(
  '/:id/generate',
  validate([param('id').isUUID()]),
  campaignController.generateVideos
);

// Send campaign
router.post(
  '/:id/send',
  validate([
    param('id').isUUID(),
    body('scheduledTime').optional().isISO8601(),
  ]),
  campaignController.sendCampaign
);

// Pause campaign
router.post(
  '/:id/pause',
  validate([param('id').isUUID()]),
  campaignController.pauseCampaign
);

// Resume campaign
router.post(
  '/:id/resume',
  validate([param('id').isUUID()]),
  campaignController.resumeCampaign
);

// Get campaign analytics
router.get(
  '/:id/analytics',
  validate([param('id').isUUID()]),
  campaignController.getCampaignAnalytics
);

// Preview personalization for recipient
router.post(
  '/:id/preview',
  validate([
    param('id').isUUID(),
    body('recipientId').isUUID(),
  ]),
  campaignController.previewPersonalization
);

export default router;
