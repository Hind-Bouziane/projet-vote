import { Router } from 'express';
import { protect } from '../middlewares/auth.middleware.js';
import { authorizeRoles } from '../middlewares/role.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import {
  createEvaluationSchema,
  updateEvaluationSchema,
} from '../validators/evaluation.validation.js';
import {
  listAllEvaluations,
  createEvaluation,
  updateEvaluation,
  deleteEvaluation,
  getEvaluationResults,
} from '../controllers/evaluation.controller.js';

const router = Router();

router.use(protect, authorizeRoles('admin'));

router.get('/', listAllEvaluations);
router.post('/', validateBody(createEvaluationSchema), createEvaluation);
router.patch('/:id', validateBody(updateEvaluationSchema), updateEvaluation);
router.delete('/:id', deleteEvaluation);
router.get('/:id/results', getEvaluationResults);

export default router;
