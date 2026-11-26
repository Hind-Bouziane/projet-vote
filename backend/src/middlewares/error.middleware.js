/**
 * Middleware centralisé de gestion des erreurs Express.
 * Traduit les erreurs Mongoose / MongoDB / JWT en réponses JSON propres.
 */
export function errorHandler(err, req, res, next) {
  // Erreur de clé dupliquée MongoDB (ex: matricule déjà existant ou double vote E11000)
  if (err.code === 11000) {
    const champs = Object.keys(err.keyPattern || {});
    return res.status(409).json({
      success: false,
      message: `Doublon détecté sur : ${champs.join(', ') || 'ressource existante'}.`,
    });
  }

  // Erreur de validation Mongoose
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: messages[0] || 'Erreur de validation des données.',
      erreurs: messages,
    });
  }

  // Erreur d'identifiant ObjectId invalide
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Identifiant invalide pour le champ '${err.path}'.`,
    });
  }

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Erreur interne du serveur.',
  });
}

/**
 * Middleware pour les routes introuvables (404)
 */
export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route introuvable : ${req.method} ${req.originalUrl}`,
  });
}
