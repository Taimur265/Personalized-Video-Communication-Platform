import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { validate } from '../middleware/validation';
import { authenticate } from '../middleware/auth';
import * as templateController from '../controllers/template.controller';

const router = Router();
router.use(authenticate);

router.get('/', validate([
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('type').optional().isString(),
]), templateController.listTemplates);

router.get('/:id', validate([param('id').isUUID()]), templateController.getTemplate);

router.post('/', validate([
  body('name').notEmpty().trim(),
  body('type').notEmpty(),
  body('scriptTemplate').notEmpty(),
]), templateController.createTemplate);

router.put('/:id', validate([param('id').isUUID()]), templateController.updateTemplate);

router.delete('/:id', validate([param('id').isUUID()]), templateController.deleteTemplate);

router.post('/:id/duplicate', validate([param('id').isUUID()]), templateController.duplicateTemplate);

export default router;
