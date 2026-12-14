import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import apiClient from '../../api/client';
import { ArrowLeft, CheckCircle2, AlertCircle, Vote, ShieldCheck } from 'lucide-react';

export default function ElectionVotePage() {
  const { id } = useParams();
  const [election, setElection] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [selectedCandidate, setSelectedCandidate] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const chargerDetails = async () => {
    try {
      setLoading(true);
      const { data } = await apiClient.get(`/elections/${id}`);
      setElection(data.election);
      setCandidates(data.candidates || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Impossible de charger ce scrutin.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    chargerDetails();
  }, [id]);

  const handleVote = async () => {
    if (!selectedCandidate) return;
    setError('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      const { data } = await apiClient.post(`/elections/${id}/vote`, {
        candidateId: selectedCandidate,
      });
      setConfirmOpen(false);
      setSuccessMsg(data.message);
      await chargerDetails();
    } catch (err) {
      setConfirmOpen(false);
      setError(err.response?.data?.message || 'Erreur lors de l\'enregistrement du vote.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded p-8 text-center text-xs text-slate-500">
        Chargement du scrutin...
      </div>
    );
  }

  if (!election) {
    return (
      <div className="space-y-3">
        <Link
          to="/student"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#118348]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Retour aux scrutins
        </Link>
        <div className="p-4 rounded bg-red-50 border border-red-200 text-xs text-red-700">
          {error || 'Scrutin introuvable.'}
        </div>
      </div>
    );
  }

  const maintenant = new Date();
  const pasEncoreOuvert =
    election.dateDebut && maintenant < new Date(election.dateDebut);
  const delaiDepasse =
    election.dateFin && maintenant > new Date(election.dateFin);
  const peutVoter =
    election.statut === 'ouvert' &&
    !election.aDejaVote &&
    !pasEncoreOuvert &&
    !delaiDepasse;
  const candidatSelectionne = candidates.find((c) => c._id === selectedCandidate);

  return (
    <div className="space-y-4">
      <Link
        to="/student"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#118348]"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Retour aux scrutins
      </Link>

      {/* En-tête du scrutin */}
      <div className="bg-white border border-slate-200 rounded p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h1 className="text-base font-bold text-slate-900">{election.titre}</h1>
          <span
            className={`px-2.5 py-0.5 rounded text-[11px] font-semibold ${
              election.statut === 'ouvert'
                ? 'bg-emerald-100 text-[#0c6436]'
                : 'bg-slate-200 text-slate-700'
            }`}
          >
            {election.statut === 'ouvert' ? 'Scrutin ouvert' : 'Scrutin clos'}
          </span>
        </div>
        {election.description && <p className="text-xs text-slate-600">{election.description}</p>}
        {(election.dateDebut || election.dateFin) && (
          <p className="text-[11px] text-slate-500 mt-2">
            {election.dateDebut &&
              `Ouverture : ${new Date(election.dateDebut).toLocaleString('fr-FR')} `}
            {election.dateFin &&
              `• Clôture : ${new Date(election.dateFin).toLocaleString('fr-FR')}`}
          </p>
        )}
      </div>

      {pasEncoreOuvert && (
        <div className="p-3.5 rounded bg-amber-50 border border-amber-200 text-xs text-amber-800">
          Ce scrutin n&apos;est pas encore ouvert au vote (ouverture prévue le{' '}
          {new Date(election.dateDebut).toLocaleString('fr-FR')}).
        </div>
      )}

      {delaiDepasse && !election.aDejaVote && (
        <div className="p-3.5 rounded bg-slate-100 border border-slate-300 text-xs text-slate-700">
          La période de vote est terminée depuis le{' '}
          {new Date(election.dateFin).toLocaleString('fr-FR')}.
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs font-medium text-emerald-900">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-[#118348]" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded bg-red-50 border border-red-200 flex items-center gap-2 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {election.aDejaVote && !successMsg && (
        <div className="p-3.5 rounded bg-blue-50 border border-blue-200 flex items-center gap-2 text-xs text-blue-800">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            Vous avez déjà voté pour ce scrutin. Votre bulletin anonyme a bien été comptabilisé.
          </span>
        </div>
      )}

      {/* Candidats & Bulletin */}
      <div className="bg-white border border-slate-200 rounded overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Candidats ({candidates.length})
          </h2>
          {peutVoter && (
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-[#118348]" /> Vote anonyme
            </span>
          )}
        </div>

        <div className="p-5 space-y-3">
          {candidates.length === 0 ? (
            <p className="text-xs text-slate-500">Aucun candidat enregistré pour ce scrutin.</p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {candidates.map((cand) => {
                const isSelected = selectedCandidate === cand._id;
                return (
                  <label
                    key={cand._id}
                    className={`p-4 rounded border transition-colors flex items-start gap-3 ${
                      peutVoter ? 'cursor-pointer' : 'cursor-default'
                    } ${
                      isSelected
                        ? 'border-[#118348] bg-emerald-50/40'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {peutVoter && (
                      <input
                        type="radio"
                        name="candidate"
                        value={cand._id}
                        checked={isSelected}
                        onChange={() => setSelectedCandidate(cand._id)}
                        className="mt-0.5 accent-[#118348]"
                      />
                    )}
                    <div>
                      <p className="font-bold text-slate-800 text-xs">{cand.nom}</p>
                      {cand.programme && (
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                          {cand.programme}
                        </p>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          )}

          {peutVoter && candidates.length > 0 && (
            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                disabled={!selectedCandidate}
                onClick={() => setConfirmOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#118348] hover:bg-[#0c6436] disabled:opacity-50 text-white font-semibold rounded text-xs transition-colors"
              >
                <Vote className="w-3.5 h-3.5" />
                Valider mon choix
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modale de confirmation de vote */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded border border-slate-200 shadow-lg max-w-sm w-full p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Confirmer votre vote</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Vous êtes sur le point de voter pour{' '}
              <strong className="text-slate-900">{candidatSelectionne?.nom}</strong>. Ce vote est
              anonyme et définitif.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleVote}
                className="px-4 py-1.5 bg-[#118348] hover:bg-[#0c6436] disabled:opacity-60 text-white text-xs font-semibold rounded"
              >
                {submitting ? 'Enregistrement...' : 'Confirmer le vote'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
