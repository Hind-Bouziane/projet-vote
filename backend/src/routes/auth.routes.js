import { Router } from 'express';
import { login, logout, getMe, changePassword } from '../controllers/auth.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { loginRateLimiter } from '../middlewares/rateLimiter.middleware.js';
import { loginSchema, changePasswordSchema } from '../validators/auth.validation.js';

const router = Router();

// Connexion avec limitation des tentatives et validation Zod
router.post('/login', loginRateLimiter, validateBody(loginSchema), login);

// Déconnexion
router.post('/logout', logout);

// Profil de l'utilisateur connecté
router.get('/me', protect, getMe);

// Changement de mot de passe (obligatoire à la première connexion)
router.patch('/change-password', protect, validateBody(changePasswordSchema), changePassword);

export default router;
