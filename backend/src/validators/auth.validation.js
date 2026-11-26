import { z } from 'zod';

/**
 * Schéma Zod pour la connexion (matricule + mot de passe)
 */
export const loginSchema = z.object({
  matricule: z
    .string({ required_error: 'Le matricule est obligatoire.' })
    .trim()
    .min(2, 'Le matricule doit contenir au moins 2 caractères.'),
  password: z
    .string({ required_error: 'Le mot de passe est obligatoire.' })
    .min(1, 'Le mot de passe est obligatoire.'),
});

/**
 * Schéma Zod pour le changement de mot de passe
 */
export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string({ required_error: 'Le mot de passe actuel est obligatoire.' })
      .min(1, 'Le mot de passe actuel est obligatoire.'),
    newPassword: z
      .string({ required_error: 'Le nouveau mot de passe est obligatoire.' })
      .min(6, 'Le nouveau mot de passe doit contenir au moins 6 caractères.')
      .max(100, 'Le nouveau mot de passe est trop long.'),
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'Le nouveau mot de passe doit être différent de l\'ancien.',
    path: ['newPassword'],
  });
