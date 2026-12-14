import { useState, useEffect } from 'react';
import { X, AlertTriangle } from 'lucide-react';

/**
 * Modale de sécurité pour toute suppression :
 * exige de taper exactement "SUPPRIMER" pour activer le bouton de confirmation.
 */
export default function ConfirmDeleteModal({ isOpen, title, description, onConfirm, onCancel }) {
  const [confirmText, setConfirmText] = useState('');

  useEffect(() => {
    if (isOpen) {
      setConfirmText('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isValid = confirmText.trim().toUpperCase() === 'SUPPRIMER';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isValid) return;
    onConfirm();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
      <div className="bg-white rounded border border-slate-200 shadow-lg max-w-md w-full p-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
          <div className="flex items-center gap-2 text-red-700">
            <AlertTriangle className="w-4 h-4" />
            <h3 className="text-sm font-bold">{title || 'Confirmer la suppression'}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-slate-400 hover:text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {description && <p className="text-slate-600 leading-relaxed">{description}</p>}

          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">
              Tapez <span className="font-mono text-red-600">SUPPRIMER</span> pour confirmer :
            </label>
            <input
              type="text"
              autoFocus
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="SUPPRIMER"
              className="w-full px-3 py-2 rounded border border-slate-300 font-mono text-xs focus:outline-none focus:border-red-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onCancel}
              className="px-3 py-1.5 font-medium text-slate-600 border border-slate-200 rounded hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={!isValid}
              className="px-4 py-1.5 bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold rounded transition-colors"
            >
              Confirmer la suppression
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
