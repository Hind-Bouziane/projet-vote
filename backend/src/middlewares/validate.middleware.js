/**
 * Middleware générique de validation des données entrantes via Zod.
 * Valide req.body et renvoie une erreur 400 détaillée en français en cas d'échec.
 */
export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const erreurs = result.error.issues.map((issue) => ({
        champ: issue.path.join('.'),
        message: issue.message,
      }));

      return res.status(400).json({
        success: false,
        message: erreurs[0]?.message || 'Données invalides.',
        erreurs,
      });
    }

    req.body = result.data;
    next();
  };
}
