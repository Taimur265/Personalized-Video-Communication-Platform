import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { validate } from '../middleware/validation';
import { authenticate } from '../middleware/auth';
import * as recipientController from '../controllers/recipient.controller';

const router = Router();
router.use(authenticate);

router.get('/', validate([
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('search').optional().isString(),
]), recipientController.listRecipients);

router.get('/:id', validate([param('id').isUUID()]), recipientController.getRecipient);

router.post('/', validate([
  body('email').isEmail().normalizeEmail(),
  body('firstName').optional().trim(),
  body('lastName').optional().trim(),
  body('company').optional().trim(),
  body('jobTitle').optional().trim(),
  body('industry').optional().trim(),
]), recipientController.createRecipient);

router.post('/bulk', validate([
  body('recipients').isArray(),
  body('recipients.*.email').isEmail(),
]), recipientController.bulkCreateRecipients);

router.put('/:id', validate([param('id').isUUID()]), recipientController.updateRecipient);

router.delete('/:id', validate([param('id').isUUID()]), recipientController.deleteRecipient);

router.get('/:id/profile', validate([param('id').isUUID()]), recipientController.getRecipientProfile);

router.post('/:id/enrich', validate([param('id').isUUID()]), recipientController.enrichRecipient);

router.post('/segment', validate([
  body('criteria').isObject(),
]), recipientController.segmentRecipients);

router.post('/:id/unsubscribe', validate([param('id').isUUID()]), recipientController.unsubscribeRecipient);

export default router;
