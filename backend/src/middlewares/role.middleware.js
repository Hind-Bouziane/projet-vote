/**
 * Middleware de contrôle d'accès par rôle (RBAC).
 * À utiliser après le middleware `protect`.
 * Exemple : authorizeRoles('admin') ou authorizeRoles('student', 'admin')
 */
export function authorizeRoles(...rolesAutorises) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentification requise.',
      });
    }

    if (!rolesAutorises.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Accès interdit. Rôle requis : ${rolesAutorises.join(' ou ')}.`,
      });
    }

    next();
  };
}
