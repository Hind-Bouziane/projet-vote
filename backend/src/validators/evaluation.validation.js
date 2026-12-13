import { z } from 'zod';

export const createEvaluationSchema = z.object({
  titre: z.string().trim().min(3, 'Le titre doit contenir au moins 3 caractères.'),
  professeur: z.string().trim().min(2, 'Le nom du professeur est obligatoire.'),
  matiere: z.string().trim().min(2, 'La matière est obligatoire.'),
  statut: z.enum(['brouillon', 'ouvert', 'clos']).optional().default('brouillon'),
  eligibilite: z
    .object({
      campus: z.string().trim().optional().default(''),
      filiere: z.string().trim().optional().default(''),
      classe: z.string().trim().optional().default(''),
      groupe: z.string().trim().optional().default(''),
    })
    .optional()
    .default({ campus: '', filiere: '', classe: '', groupe: '' }),
  criteres: z.array(z.string().trim().min(2)).min(1).optional(),
});

export const updateEvaluationSchema = createEvaluationSchema.partial();

export const submitEvaluationSchema = z.object({
  notes: z
    .array(
      z.object({
        critere: z.string().min(1),
        note: z.number().int().min(1, 'Note minimale : 1').max(5, 'Note maximale : 5'),
      })
    )
    .min(1, 'Veuillez noter au moins un critère.'),
  commentaire: z.string().trim().max(500).optional().default(''),
});
