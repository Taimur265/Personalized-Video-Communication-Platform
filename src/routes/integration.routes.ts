import { Router } from 'express';
import { body, param } from 'express-validator';
import { validate } from '../middleware/validation';
import { authenticate, authorize } from '../middleware/auth';
import * as integrationController from '../controllers/integration.controller';

const router = Router();
router.use(authenticate);

router.get('/', integrationController.listIntegrations);

router.get('/:type', validate([param('type').isString()]), integrationController.getIntegration);

router.post('/:type/connect', validate([
  param('type').isString(),
  body('credentials').isObject(),
]), authorize('ADMIN', 'MANAGER'), integrationController.connectIntegration);

router.delete('/:type', validate([param('type').isString()]), authorize('ADMIN'), integrationController.disconnectIntegration);

router.post('/:type/sync', validate([param('type').isString()]), integrationController.syncIntegration);

router.get('/:type/test', validate([param('type').isString()]), integrationController.testConnection);

export default router;
