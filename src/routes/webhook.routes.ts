import { Router } from 'express';
import * as webhookController from '../controllers/webhook.controller';

const router = Router();

// Email delivery webhooks (SendGrid, Mailgun, etc.)
router.post('/email/delivery', webhookController.emailDelivery);
router.post('/email/bounce', webhookController.emailBounce);
router.post('/email/open', webhookController.emailOpen);
router.post('/email/click', webhookController.emailClick);

// Video player webhooks
router.post('/video/play', webhookController.videoPlay);
router.post('/video/progress', webhookController.videoProgress);
router.post('/video/complete', webhookController.videoComplete);

// Integration webhooks
router.post('/integration/:type', webhookController.integrationWebhook);

export default router;
