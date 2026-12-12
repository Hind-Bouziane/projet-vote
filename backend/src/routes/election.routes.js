import { Router } from 'express';
import { protect } from '../middlewares/auth.middleware.js';
import { authorizeRoles } from '../middlewares/role.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { castVoteSchema } from '../validators/election.validation.js';
import {
  listStudentElections,
  getElectionDetails,
  castVote,
} from '../controllers/election.controller.js';

const router = Router();

router.use(protect);

router.get('/', listStudentElections);
router.get('/:id', getElectionDetails);
router.post('/:id/vote', authorizeRoles('student'), validateBody(castVoteSchema), castVote);

export default router;
