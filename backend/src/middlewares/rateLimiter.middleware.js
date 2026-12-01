import rateLimit from 'express-rate-limit';

/**
 * Limitation des tentatives de connexion pour contrer les attaques par force brute.
 * Par défaut : 5 tentatives maximum par fenêtre de 15 minutes (par IP).
 */
export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Maximum 5 tentatives
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message:
      'Trop de tentatives de connexion échouées. Veuillez réessayer dans 15 minutes.',
  },
});
