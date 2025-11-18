import { Router } from 'express';
import { query } from 'express-validator';
import { validate } from '../middleware/validation';
import { authenticate } from '../middleware/auth';
import * as analyticsController from '../controllers/analytics.controller';

const router = Router();
router.use(authenticate);

router.get('/dashboard', analyticsController.getDashboard);

router.get('/campaigns', validate([
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
]), analyticsController.getCampaignAnalytics);

router.get('/engagement', validate([
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
]), analyticsController.getEngagementAnalytics);

router.get('/top-performing', analyticsController.getTopPerforming);

router.get('/export', validate([
  query('format').isIn(['csv', 'json']),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
]), analyticsController.exportAnalytics);

export default router;
