import { z } from 'zod';

/**
 * Validation croisée des dates d'ouverture et de clôture d'un scrutin
 */
function validateElectionDates(data, ctx) {
  const maintenantAvecMarge = new Date(Date.now() - 60 * 1000);

  if (data.dateDebut && data.dateDebut < maintenantAvecMarge) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['dateDebut'],
      message: "La date d'ouverture ne peut pas être antérieure à la date en cours.",
    });
  }

  if (data.dateFin && data.dateFin <= maintenantAvecMarge) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['dateFin'],
      message: 'La date de clôture doit être postérieure à la date en cours.',
    });
  }

  if (data.dateDebut && data.dateFin && data.dateFin <= data.dateDebut) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['dateFin'],
      message: "La date de clôture doit être postérieure à la date d'ouverture.",
    });
  }
}

const baseElectionSchema = z.object({
  titre: z
    .string({ required_error: 'Le titre du scrutin est obligatoire.' })
    .trim()
    .min(3, 'Le titre doit contenir au moins 3 caractères.'),
  description: z.string().trim().optional().default(''),
  dateDebut: z.preprocess(
    (v) => (v === '' || v === null ? undefined : v),
    z.coerce.date().optional()
  ),
  dateFin: z.preprocess(
    (v) => (v === '' || v === null ? undefined : v),
    z.coerce.date().optional()
  ),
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
});

/**
 * Schéma Zod pour créer un scrutin électoral
 */
export const createElectionSchema = baseElectionSchema.superRefine(validateElectionDates);

/**
 * Schéma Zod pour mettre à jour un scrutin
 */
export const updateElectionSchema = baseElectionSchema
  .partial()
  .extend({
    resultsPublished: z.boolean().optional(),
  })
  .superRefine(validateElectionDates);

/**
 * Schéma Zod pour ajouter un candidat à un scrutin
 */
export const createCandidateSchema = z.object({
  nom: z
    .string({ required_error: 'Le nom du candidat est obligatoire.' })
    .trim()
    .min(2, 'Le nom du candidat doit contenir au moins 2 caractères.'),
  photo: z.string().trim().optional().default(''),
  programme: z.string().trim().optional().default(''),
});

/**
 * Schéma Zod pour voter pour un candidat
 */
export const castVoteSchema = z.object({
  candidateId: z
    .string({ required_error: 'L\'identifiant du candidat est obligatoire.' })
    .min(1, 'Veuillez sélectionner un candidat.'),
});
