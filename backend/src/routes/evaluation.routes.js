import { Router } from 'express';
import { protect } from '../middlewares/auth.middleware.js';
import { authorizeRoles } from '../middlewares/role.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { submitEvaluationSchema } from '../validators/evaluation.validation.js';
import {
  listStudentEvaluations,
  submitEvaluation,
} from '../controllers/evaluation.controller.js';

const router = Router();

router.use(protect);

router.get('/', listStudentEvaluations);
router.post(
  '/:id/submit',
  authorizeRoles('student'),
  validateBody(submitEvaluationSchema),
  submitEvaluation
);

export default router;
