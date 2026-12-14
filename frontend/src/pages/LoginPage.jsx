import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AlertCircle } from 'lucide-react';

export default function LoginPage() {
  const [matricule, setMatricule] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const user = await login(matricule, password);
      if (user.mustChangePassword) {
        navigate('/change-password', { replace: true });
      } else {
        navigate(user.role === 'admin' ? '/admin' : '/student', { replace: true });
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Matricule ou mot de passe incorrect.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center p-6">
      {/* Image de fond bibliothèque légèrement floutée */}
      <div
        className="absolute inset-0 bg-cover bg-center scale-105 blur-[2px]"
        style={{ backgroundImage: "url('/library_bg.jpg')" }}
      />
      <div className="absolute inset-0 bg-slate-900/15" />

      {/* Carte d'authentification à droite, fidèle au portail EMSI */}
      <div className="relative z-10 w-full max-w-[430px] bg-white rounded-md shadow-2xl px-10 py-20 sm:py-24">
        <div className="mb-7 flex justify-center">
          <img
            src="/emsi_logo.png"
            alt="EMSI - École Marocaine des Sciences de l'Ingénieur"
            className="h-12 w-auto object-contain"
          />
        </div>

        {error && (
          <div className="mb-4 p-3 rounded bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <input
              id="matricule"
              type="text"
              required
              autoComplete="username"
              value={matricule}
              onChange={(e) => setMatricule(e.target.value)}
              placeholder="Matricule*"
              className="w-full px-3.5 py-3 rounded border border-slate-300 bg-white text-slate-800 placeholder:text-slate-500 focus:outline-none focus:border-emsi-green text-sm"
            />
          </div>

          <div>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mot de passe*"
              className="w-full px-3.5 py-3 rounded border border-slate-300 bg-white text-slate-800 placeholder:text-slate-500 focus:outline-none focus:border-emsi-green text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 bg-[#118348] hover:bg-[#0d6b3a] disabled:opacity-60 text-white font-medium rounded transition-colors text-sm shadow-sm"
          >
            {submitting ? 'Connexion...' : "S'authentifier"}
          </button>
        </form>
      </div>
    </div>
  );
}
