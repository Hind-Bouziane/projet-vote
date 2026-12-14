import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import apiClient from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Vote, CheckCircle2, Lock, ArrowRight } from 'lucide-react';
import { formatEligibilite } from '../../components/EligibilitySelector';

const CAMPUS_MAP = {
  R: 'Rabat',
  C: 'Casablanca',
  M: 'Marrakech',
  T: 'Tanger',
};

function extraireInfosMatricule(matricule = '') {
  const parts = matricule.split('-');
  if (parts.length === 3) {
    return {
      campus: CAMPUS_MAP[parts[0]] || parts[0],
      anneeEntree: parts[1],
    };
  }
  return { campus: '-', anneeEntree: '-' };
}

export default function StudentDashboard() {
  const { user, changePassword } = useAuth();
  const outletContext = useOutletContext();
  const activeTab = outletContext?.activeTab || 'active';

  const [elections, setElections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // État changement de mot de passe dans Mon Profil
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');
  const [pwdSubmitting, setPwdSubmitting] = useState(false);

  // État Évaluations pédagogiques (échelles 1 à 5)
  const [evaluations, setEvaluations] = useState([]);
  const [activeEval, setActiveEval] = useState(null);
  const [evalNotes, setEvalNotes] = useState({});
  const [evalComment, setEvalComment] = useState('');
  const [evalMsg, setEvalMsg] = useState('');
  const [evalErr, setEvalErr] = useState('');
  const [evalSubmitting, setEvalSubmitting] = useState(false);

  const chargerEvaluations = async () => {
    try {
      const { data } = await apiClient.get('/evaluations');
      setEvaluations(data.evaluations || []);
    } catch {
      setEvaluations([]);
    }
  };

  useEffect(() => {
    const chargerScrutins = async () => {
      try {
        const { data } = await apiClient.get('/elections');
        setElections(data.elections || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Impossible de charger les scrutins.');
      } finally {
        setLoading(false);
      }
    };
    chargerScrutins();
    chargerEvaluations();
  }, []);

  const ouvrirFormulaireEval = (ev) => {
    setActiveEval(ev);
    setEvalErr('');
    setEvalMsg('');
    const initNotes = {};
    (ev.criteres || []).forEach((c) => {
      initNotes[c] = 5;
    });
    setEvalNotes(initNotes);
    setEvalComment('');
  };

  const handleSubmitEval = async (e) => {
    e.preventDefault();
    if (!activeEval) return;
    setEvalErr('');
    setEvalSubmitting(true);

    try {
      const notesArray = Object.entries(evalNotes).map(([critere, note]) => ({
        critere,
        note: Number(note),
      }));
      const { data } = await apiClient.post(`/evaluations/${activeEval._id}/submit`, {
        notes: notesArray,
        commentaire: evalComment,
      });
      setEvalMsg(data.message);
      setActiveEval(null);
      await chargerEvaluations();
    } catch (err) {
      setEvalErr(err.response?.data?.message || 'Erreur lors de la soumission.');
    } finally {
      setEvalSubmitting(false);
    }
  };

  const handlePwdChange = async (e) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');

    if (newPassword.length < 6) {
      setPwdError('Le nouveau mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('Les deux nouveaux mots de passe ne correspondent pas.');
      return;
    }

    setPwdSubmitting(true);
    try {
      await changePassword(currentPassword, newPassword);
      setPwdSuccess('Mot de passe mis à jour avec succès.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwdError(
        err.response?.data?.message || 'Erreur lors de la modification du mot de passe.'
      );
    } finally {
      setPwdSubmitting(false);
    }
  };

  const scrutinsOuverts = elections.filter((e) => e.statut === 'ouvert');
  const scrutinsAVoter = scrutinsOuverts.filter((e) => !e.aDejaVote);
  const scrutinsVotes = elections.filter((e) => e.aDejaVote);

  const listeAffichee = scrutinsOuverts;
  const { campus, anneeEntree } = extraireInfosMatricule(user?.matricule);

  return (
    <div className="space-y-5">
      {/* ONGLET : ÉVALUATIONS PÉDAGOGIQUES (1 à 5) */}
      {activeTab === 'evaluations' ? (
        <div className="space-y-4">
          {evalMsg && (
            <div className="p-3 rounded border border-emerald-200 bg-emerald-50 text-xs font-medium text-emerald-900">
              {evalMsg}
            </div>
          )}
          {evalErr && (
            <div className="p-3 rounded border border-red-200 bg-red-50 text-xs text-red-700">
              {evalErr}
            </div>
          )}

          {activeEval ? (
            <div className="bg-white border border-slate-200 rounded overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{activeEval.titre}</h2>
                  <p className="text-xs text-slate-500">
                    {activeEval.professeur} - {activeEval.matiere}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveEval(null)}
                  className="text-xs text-slate-500 hover:text-slate-800"
                >
                  Fermer
                </button>
              </div>

              <form onSubmit={handleSubmitEval} className="p-5 space-y-5">
                <p className="text-xs text-slate-500">
                  Échelle de notation : <strong>1</strong> = Insuffisant, <strong>2</strong> =
                  Passable, <strong>3</strong> = Moyen, <strong>4</strong> = Bien,{' '}
                  <strong>5</strong> = Excellent
                </p>

                <div className="space-y-4">
                  {(activeEval.criteres || []).map((critere) => (
                    <div
                      key={critere}
                      className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-slate-100"
                    >
                      <span className="text-xs font-semibold text-slate-800">{critere}</span>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((score) => {
                          const selected = evalNotes[critere] === score;
                          return (
                            <button
                              key={score}
                              type="button"
                              onClick={() =>
                                setEvalNotes((prev) => ({ ...prev, [critere]: score }))
                              }
                              className={`w-8 h-8 rounded text-xs font-bold border transition-colors ${
                                selected
                                  ? 'bg-[#118348] text-white border-[#118348]'
                                  : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                              }`}
                            >
                              {score}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Commentaire ou suggestion (anonyme, optionnel)
                  </label>
                  <textarea
                    rows={3}
                    value={evalComment}
                    onChange={(e) => setEvalComment(e.target.value)}
                    placeholder="Points forts, axes d'amélioration..."
                    className="w-full px-3 py-2 rounded border border-slate-300 text-xs"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveEval(null)}
                    className="px-3.5 py-2 rounded border border-slate-200 text-xs font-medium text-slate-600"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={evalSubmitting}
                    className="px-4 py-2 bg-[#118348] hover:bg-[#0c6436] disabled:opacity-60 text-white text-xs font-semibold rounded"
                  >
                    {evalSubmitting ? 'Envoi...' : 'Soumettre mon évaluation'}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Évaluations pédagogiques disponibles ({evaluations.length})
                </h2>
              </div>
              {evaluations.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  Aucune évaluation pédagogique ouverte pour votre profil.
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500 bg-slate-50/50">
                    <tr>
                      <th className="py-2.5 px-4 font-semibold">Module / Titre</th>
                      <th className="py-2.5 px-4 font-semibold">Enseignant</th>
                      <th className="py-2.5 px-4 font-semibold">Statut</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {evaluations.map((ev) => (
                      <tr key={ev._id} className="hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-800">{ev.matiere}</p>
                          <p className="text-slate-500">{ev.titre}</p>
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-700">{ev.professeur}</td>
                        <td className="py-3 px-4">
                          {ev.aDejaEvalue ? (
                            <span className="inline-flex items-center gap-1 text-[#118348] font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Évalué
                            </span>
                          ) : (
                            <span className="text-amber-600 font-medium">À compléter</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {!ev.aDejaEvalue && (
                            <button
                              type="button"
                              onClick={() => ouvrirFormulaireEval(ev)}
                              className="px-3 py-1.5 rounded bg-[#118348] hover:bg-[#0c6436] text-white font-semibold"
                            >
                              Évaluer (1 à 5)
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      ) : activeTab === 'profile' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Fiche académique complète */}
          <div className="bg-white border border-slate-200 rounded overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Informations de l&apos;étudiant
              </h2>
            </div>
            <div className="p-4 space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Matricule</span>
                <span className="font-mono font-semibold text-slate-800">{user?.matricule}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Nom</span>
                <span className="font-semibold text-slate-800">{user?.nom}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Prénom</span>
                <span className="font-semibold text-slate-800">{user?.prenom}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Campus</span>
                <span className="font-semibold text-slate-800">{campus}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Année d&apos;entrée</span>
                <span className="font-semibold text-slate-800">{anneeEntree}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Filière</span>
                <span className="font-semibold text-slate-800">{user?.filiere || '-'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Classe</span>
                <span className="font-semibold text-slate-800">{user?.classe || '-'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Groupe</span>
                <span className="font-semibold text-slate-800">{user?.groupe || '-'}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Statut du compte</span>
                <span className="font-semibold text-[#118348]">Actif</span>
              </div>
            </div>
          </div>

          {/* Modification du mot de passe */}
          <div className="bg-white border border-slate-200 rounded overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Sécurité du compte
              </h2>
            </div>
            <form onSubmit={handlePwdChange} className="p-4 space-y-3 text-xs">
              {pwdError && (
                <div className="p-2.5 rounded bg-red-50 border border-red-200 text-red-700">
                  {pwdError}
                </div>
              )}
              {pwdSuccess && (
                <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-900 font-medium">
                  {pwdSuccess}
                </div>
              )}

              <div>
                <label className="block text-slate-600 font-medium mb-1">
                  Mot de passe actuel
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-slate-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">
                  Nouveau mot de passe (min. 6 caractères)
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-slate-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">
                  Confirmer le nouveau mot de passe
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-slate-300 text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={pwdSubmitting}
                className="w-full py-2 bg-[#118348] hover:bg-[#0c6436] disabled:opacity-60 text-white font-semibold rounded transition-colors"
              >
                {pwdSubmitting ? 'Enregistrement...' : 'Mettre à jour le mot de passe'}
              </button>
            </form>
          </div>
        </div>
      ) : (
        /* ONGLET : SCRUTINS EN COURS */
        <div className="space-y-4">
            {loading && (
              <div className="bg-white border border-slate-200 rounded p-8 text-center text-xs text-slate-500">
                Chargement des scrutins...
              </div>
            )}

            {error && (
              <div className="p-3 rounded border border-red-200 bg-red-50 text-xs text-red-700">
                {error}
              </div>
            )}

            {!loading && !error && listeAffichee.length === 0 && (
              <div className="bg-white border border-slate-200 rounded p-10 text-center text-xs text-slate-500">
                Aucun scrutin ouvert ne correspond à votre profil pour le moment.
              </div>
            )}

            {!loading && !error && listeAffichee.length > 0 && (
              <div className="grid gap-4 md:grid-cols-2">
                {listeAffichee.map((election) => (
                  <div
                    key={election._id}
                    className="bg-white border border-slate-200 rounded flex flex-col justify-between"
                  >
                    <div className="p-5">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 text-[#0c6436]">
                          Scrutin ouvert
                        </span>

                        {election.aDejaVote ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#118348]">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Vote enregistré
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            {formatEligibilite(election.eligibilite)}
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm font-bold text-slate-900">{election.titre}</h3>
                      <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                        {election.description || 'Aucune description complémentaire.'}
                      </p>
                    </div>

                    <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500">
                        {election.dateFin
                          ? `Clôture : ${new Date(election.dateFin).toLocaleString('fr-FR')}`
                          : 'Vote anonyme à tour unique'}
                      </span>

                      <Link
                        to={`/student/elections/${election._id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#118348] hover:bg-[#0c6436] text-white text-xs font-semibold transition-colors"
                      >
                        {!election.aDejaVote ? (
                          <>
                            <Vote className="w-3.5 h-3.5" /> Accéder au vote
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" /> Consulter
                          </>
                        )}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
      )}
    </div>
  );
}
