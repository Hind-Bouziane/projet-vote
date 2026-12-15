import { Router } from 'express';
import { protect } from '../middlewares/auth.middleware.js';
import { authorizeRoles } from '../middlewares/role.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import {
  createElectionSchema,
  updateElectionSchema,
  createCandidateSchema,
} from '../validators/election.validation.js';
import {
  listAllElections,
  createElection,
  updateElection,
  deleteElection,
  listCandidates,
  addCandidate,
  deleteCandidate,
  getElectionResults,
  listAuditLogs,
  getOverviewStats,
} from '../controllers/adminElection.controller.js';

const router = Router();

router.use(protect, authorizeRoles('admin'));

router.get('/', listAllElections);
router.get('/stats/overview', getOverviewStats);
router.get('/audit-logs/recent', listAuditLogs);
router.post('/', validateBody(createElectionSchema), createElection);
router.patch('/:id', validateBody(updateElectionSchema), updateElection);
router.delete('/:id', deleteElection);

router.get('/:id/results', getElectionResults);
router.get('/:id/candidates', listCandidates);
router.post('/:id/candidates', validateBody(createCandidateSchema), addCandidate);
router.delete('/:id/candidates/:candidateId', deleteCandidate);

export default router;
