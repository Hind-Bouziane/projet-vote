import { z } from 'zod';

/**
 * Schéma Zod pour la création manuelle d'un étudiant par l'admin.
 * Le matricule est généré automatiquement sous la forme : [R|C|M|T]-AAAA-NNNN
 */
export const createStudentSchema = z.object({
  campus: z.enum(['R', 'C', 'M', 'T'], {
    errorMap: () => ({ message: 'Campus invalide (R, C, M ou T attendu).' }),
  }),
  annee: z.coerce
    .number()
    .int()
    .min(2020, 'Année invalide.')
    .max(2035, 'Année invalide.')
    .default(new Date().getFullYear()),
  nom: z
    .string({ required_error: 'Le nom est obligatoire.' })
    .trim()
    .min(2, 'Le nom doit contenir au moins 2 caractères.'),
  prenom: z
    .string({ required_error: 'Le prénom est obligatoire.' })
    .trim()
    .min(2, 'Le prénom doit contenir au moins 2 caractères.'),
  filiere: z.string().trim().optional().default(''),
  classe: z.string().trim().optional().default(''),
  groupe: z.string().trim().optional().default(''),
});

/**
 * Schéma Zod pour la modification des infos d'un étudiant
 */
export const updateUserSchema = z.object({
  nom: z.string().trim().min(2).optional(),
  prenom: z.string().trim().min(2).optional(),
  filiere: z.string().trim().optional(),
  classe: z.string().trim().optional(),
  groupe: z.string().trim().optional(),
});
