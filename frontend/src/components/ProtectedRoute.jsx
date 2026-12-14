import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Garde de route :
 * - Redirige vers /login si l'utilisateur n'est pas connecté.
 * - Force le passage par /change-password si mustChangePassword === true.
 * - Vérifie que le rôle correspond à allowedRoles (sinon redirige vers son espace).
 */
export default function ProtectedRoute({ children, allowedRoles, allowPasswordChange = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-emsi-green border-t-transparent"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Changement de mot de passe obligatoire à la première connexion
  if (user.mustChangePassword && !allowPasswordChange) {
    return <Navigate to="/change-password" replace />;
  }

  // Vérification du rôle
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const destination = user.role === 'admin' ? '/admin' : '/student';
    return <Navigate to={destination} replace />;
  }

  return children;
}
