import { Router } from 'express';
import multer from 'multer';
import { protect } from '../middlewares/auth.middleware.js';
import { authorizeRoles } from '../middlewares/role.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { createStudentSchema, updateUserSchema } from '../validators/user.validation.js';
import {
  importStudentsCsv,
  listUsers,
  createStudent,
  updateUser,
  resetUserPassword,
  deleteUser,
} from '../controllers/adminUser.controller.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const isCsv =
      file.mimetype === 'text/csv' ||
      file.mimetype === 'application/vnd.ms-excel' ||
      file.originalname.toLowerCase().endsWith('.csv');

    if (!isCsv) {
      const err = new Error('Format invalide. Seuls les fichiers .csv sont acceptés.');
      err.statusCode = 400;
      return cb(err, false);
    }
    cb(null, true);
  },
});

router.use(protect, authorizeRoles('admin'));

router.get('/', listUsers);
router.post('/', validateBody(createStudentSchema), createStudent);
router.patch('/:id', validateBody(updateUserSchema), updateUser);
router.post('/:id/reset-password', resetUserPassword);
router.delete('/:id', deleteUser);
router.post('/import', upload.single('file'), importStudentsCsv);

export default router;
