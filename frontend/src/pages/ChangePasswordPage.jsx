import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AlertCircle } from 'lucide-react';

export default function ChangePasswordPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { user, changePassword, logout } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError('Le nouveau mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Les deux nouveaux mots de passe ne correspondent pas.');
      return;
    }

    setSubmitting(true);
    try {
      const updatedUser = await changePassword(currentPassword, newPassword);
      navigate(updatedUser.role === 'admin' ? '/admin' : '/student', { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message || 'Erreur lors de la modification du mot de passe.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center p-6">
      <div
        className="absolute inset-0 bg-cover bg-center scale-105 blur-[2px]"
        style={{ backgroundImage: "url('/library_bg.jpg')" }}
      />
      <div className="absolute inset-0 bg-slate-900/15" />

      <div className="relative z-10 w-full max-w-[430px] bg-white rounded-md shadow-2xl px-10 py-14">
        <div className="mb-6 flex flex-col items-center text-center">
          <img
            src="/emsi_logo.png"
            alt="EMSI"
            className="h-12 w-auto object-contain mb-4"
          />
          <p className="text-sm font-medium text-slate-700">
            Première connexion ({user?.matricule}) : veuillez modifier votre mot de passe.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Mot de passe actuel*"
            className="w-full px-3.5 py-3 rounded border border-slate-300 bg-white text-slate-800 placeholder:text-slate-500 focus:outline-none focus:border-emsi-green text-sm"
          />

          <input
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Nouveau mot de passe (min. 6 caractères)*"
            className="w-full px-3.5 py-3 rounded border border-slate-300 bg-white text-slate-800 placeholder:text-slate-500 focus:outline-none focus:border-emsi-green text-sm"
          />

          <input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirmer le mot de passe*"
            className="w-full px-3.5 py-3 rounded border border-slate-300 bg-white text-slate-800 placeholder:text-slate-500 focus:outline-none focus:border-emsi-green text-sm"
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 bg-[#118348] hover:bg-[#0d6b3a] disabled:opacity-60 text-white font-medium rounded transition-colors text-sm shadow-sm"
          >
            {submitting ? 'Enregistrement...' : 'Valider le mot de passe'}
          </button>
        </form>

        <button
          type="button"
          onClick={logout}
          className="mt-4 w-full text-center text-xs text-slate-500 hover:text-slate-800"
        >
          Se déconnecter
        </button>
      </div>
    </div>
  );
}
