import { Router } from 'express';
import { param, query } from 'express-validator';
import { validate } from '../middleware/validation';
import { authenticate } from '../middleware/auth';
import * as videoController from '../controllers/video.controller';

const router = Router();
router.use(authenticate);

router.get('/', validate([
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('campaignId').optional().isUUID(),
  query('status').optional().isString(),
]), videoController.listVideos);

router.get('/:id', validate([param('id').isUUID()]), videoController.getVideo);

router.get('/:id/analytics', validate([param('id').isUUID()]), videoController.getVideoAnalytics);

router.post('/:id/retry', validate([param('id').isUUID()]), videoController.retryGeneration);

router.delete('/:id', validate([param('id').isUUID()]), videoController.deleteVideo);

// Public video viewing endpoint (no auth)
router.get('/watch/:id', videoController.watchVideo);

router.post('/track/:id', videoController.trackEvent);

export default router;
