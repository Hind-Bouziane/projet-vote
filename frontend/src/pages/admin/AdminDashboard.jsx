import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import apiClient from '../../api/client';
import {
  EMSI_FILIERES,
  EMSI_FILIERE_CODES,
  EMSI_GROUPES,
} from '../../constants/emsiReferentiel';
import EligibilitySelector, { formatEligibilite } from '../../components/EligibilitySelector';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import {
  Upload,
  Plus,
  Play,
  Square,
  Eye,
  Trash2,
  Users,
  BarChart3,
  History,
  Download,
  KeyRound,
  Search,
  UserPlus,
  X,
} from 'lucide-react';

export default function AdminDashboard() {
  const { activeTab, setActiveTab } = useOutletContext();

  const [elections, setElections] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [titre, setTitre] = useState('');
  const [description, setDescription] = useState('');
  const [eligibilite, setEligibilite] = useState({
    campus: '',
    filiere: '',
    classe: '',
    groupe: '',
  });
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');
  const [electionError, setElectionError] = useState('');

  const [selectedElectionId, setSelectedElectionId] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [candNom, setCandNom] = useState('');
  const [candProg, setCandProg] = useState('');
  const [resultsData, setResultsData] = useState(null);

  const [usersList, setUsersList] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterEcole, setFilterEcole] = useState('');
  const [filterAnnee, setFilterAnnee] = useState('');
  const [filterFiliere, setFilterFiliere] = useState('');
  const [filterClasse, setFilterClasse] = useState('');
  const [filterGroupe, setFilterGroupe] = useState('');
  const [filterRole, setFilterRole] = useState('');
  const [file, setFile] = useState(null);
  const [rapport, setRapport] = useState(null);
  const [csvError, setCsvError] = useState('');
  const [uploading, setUploading] = useState(false);

  const [campus, setCampus] = useState('R');
  const [annee, setAnnee] = useState('2026');
  const [stuNom, setStuNom] = useState('');
  const [stuPrenom, setStuPrenom] = useState('');
  const [stuFiliere, setStuFiliere] = useState('IIR');
  const [stuClasse, setStuClasse] = useState('4IIR-DDSI');
  const [stuGroupe, setStuGroupe] = useState('G1');
  const [studentMsg, setStudentMsg] = useState(null);
  const [studentError, setStudentError] = useState('');

  const [auditLogs, setAuditLogs] = useState([]);
  const [overviewStats, setOverviewStats] = useState(null);
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    title: '',
    description: '',
    onConfirm: null,
  });

  const openConfirmDelete = (title, description, action) => {
    setDeleteModal({
      isOpen: true,
      title,
      description,
      onConfirm: async () => {
        setDeleteModal((prev) => ({ ...prev, isOpen: false }));
        await action();
      },
    });
  };

  // État Évaluations pédagogiques
  const DEFAULT_CRITERES = [
    'Clarté des explications',
    'Qualité pédagogique',
    'Disponibilité et écoute',
    'Pertinence des supports et TP',
  ];
  const [evaluations, setEvaluations] = useState([]);
  const [showEvalModal, setShowEvalModal] = useState(false);
  const [evalSearch, setEvalSearch] = useState('');
  const [evalStatutFilter, setEvalStatutFilter] = useState('tous');
  const [evalTitre, setEvalTitre] = useState('Évaluation pédagogique S1 - 2026');
  const [evalProf, setEvalProf] = useState('');
  const [evalMatiere, setEvalMatiere] = useState('');
  const [evalEligibilite, setEvalEligibilite] = useState({
    campus: '',
    filiere: '',
    classe: '',
    groupe: '',
  });
  const [evalStatutInit, setEvalStatutInit] = useState('ouvert');
  const [evalCriteres, setEvalCriteres] = useState(DEFAULT_CRITERES);
  const [nouveauCritere, setNouveauCritere] = useState('');
  const [evalResults, setEvalResults] = useState(null);

  const chargerEvaluations = async () => {
    try {
      const { data } = await apiClient.get('/admin/evaluations');
      setEvaluations(data.evaluations || []);
    } catch {
      setEvaluations([]);
    }
  };

  const handleAddCritere = () => {
    const c = nouveauCritere.trim();
    if (c.length >= 2 && !evalCriteres.includes(c)) {
      setEvalCriteres((prev) => [...prev, c]);
      setNouveauCritere('');
    }
  };

  const handleRemoveCritere = (critere) => {
    if (evalCriteres.length <= 1) return;
    setEvalCriteres((prev) => prev.filter((c) => c !== critere));
  };

  const handleCreateEvaluation = async (e) => {
    e.preventDefault();
    await apiClient.post('/admin/evaluations', {
      titre: evalTitre,
      professeur: evalProf,
      matiere: evalMatiere,
      statut: evalStatutInit,
      eligibilite: evalEligibilite,
      criteres: evalCriteres,
    });
    setEvalTitre('Évaluation pédagogique S1 - 2026');
    setEvalProf('');
    setEvalMatiere('');
    setEvalEligibilite({ campus: '', filiere: '', classe: '', groupe: '' });
    setEvalStatutInit('ouvert');
    setEvalCriteres(DEFAULT_CRITERES);
    setShowEvalModal(false);
    await chargerEvaluations();
  };

  const filteredEvaluations = evaluations.filter((ev) => {
    if (evalStatutFilter !== 'tous' && ev.statut !== evalStatutFilter) return false;
    const q = evalSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      ev.professeur?.toLowerCase().includes(q) ||
      ev.matiere?.toLowerCase().includes(q) ||
      ev.titre?.toLowerCase().includes(q)
    );
  });

  const handleToggleEvalStatut = async (id, statut) => {
    await apiClient.patch(`/admin/evaluations/${id}`, { statut });
    await chargerEvaluations();
  };

  const handleDeleteEvaluation = (id) => {
    openConfirmDelete(
      'Supprimer l\'évaluation pédagogique',
      'Toutes les réponses anonymes associées à cette évaluation seront définitivement supprimées.',
      async () => {
        await apiClient.delete(`/admin/evaluations/${id}`);
        if (evalResults?.evaluation?._id === id) setEvalResults(null);
        await chargerEvaluations();
      }
    );
  };

  const chargerEvalResults = async (id) => {
    const { data } = await apiClient.get(`/admin/evaluations/${id}/results`);
    setEvalResults(data);
  };

  const chargerElections = async () => {
    try {
      const { data } = await apiClient.get('/admin/elections');
      setElections(data.elections || []);
    } catch (err) {
      setElectionError(err.response?.data?.message || 'Erreur chargement scrutins');
    }
  };

  const chargerUtilisateurs = async () => {
    try {
      const { data } = await apiClient.get('/admin/users');
      setUsersList(data.users || []);
    } catch {
      setUsersList([]);
    }
  };

  const chargerAuditLogs = async () => {
    try {
      const { data } = await apiClient.get('/admin/elections/audit-logs/recent');
      setAuditLogs(data.logs || []);
    } catch {
      setAuditLogs([]);
    }
  };

  const chargerOverviewStats = async () => {
    try {
      const { data } = await apiClient.get('/admin/elections/stats/overview');
      setOverviewStats(data.stats || null);
    } catch {
      setOverviewStats(null);
    }
  };

  useEffect(() => {
    chargerElections();
    chargerUtilisateurs();
    chargerOverviewStats();
  }, []);

  useEffect(() => {
    if (activeTab === 'overview') chargerOverviewStats();
    if (activeTab === 'users') chargerUtilisateurs();
    if (activeTab === 'audit') chargerAuditLogs();
    if (activeTab === 'evaluations') chargerEvaluations();
  }, [activeTab]);

  const chargerCandidats = async (electionId) => {
    setSelectedElectionId(electionId);
    setResultsData(null);
    try {
      const { data } = await apiClient.get(`/admin/elections/${electionId}/candidates`);
      setCandidates(data.candidates || []);
    } catch {
      setCandidates([]);
    }
  };

  const chargerResultats = async (electionId) => {
    setSelectedElectionId(null);
    try {
      const { data } = await apiClient.get(`/admin/elections/${electionId}/results`);
      setResultsData(data);
    } catch (err) {
      setElectionError(err.response?.data?.message || 'Erreur chargement résultats.');
    }
  };

  const handleImport = async (e) => {
    e.preventDefault();
    if (!file) return;
    setCsvError('');
    setRapport(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await apiClient.post('/admin/users/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setRapport(data.rapport);
      await chargerUtilisateurs();
    } catch (err) {
      setCsvError(err.response?.data?.message || 'Erreur lors de l\'import CSV.');
    } finally {
      setUploading(false);
    }
  };

  const getNowLocalDateTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  };

  const handleCreateElection = async (e) => {
    e.preventDefault();
    setElectionError('');
    const nowMarge = Date.now() - 60 * 1000;
    if (dateDebut && new Date(dateDebut).getTime() < nowMarge) {
      setElectionError("La date d'ouverture ne peut pas être antérieure à la date en cours.");
      return;
    }
    if (dateFin && new Date(dateFin).getTime() <= nowMarge) {
      setElectionError('La date de clôture doit être postérieure à la date en cours.');
      return;
    }
    if (dateDebut && dateFin && new Date(dateFin) <= new Date(dateDebut)) {
      setElectionError("La date de clôture doit être postérieure à la date d'ouverture.");
      return;
    }
    try {
      await apiClient.post('/admin/elections', {
        titre,
        description,
        dateDebut: dateDebut || undefined,
        dateFin: dateFin || undefined,
        eligibilite,
      });
      setTitre('');
      setDescription('');
      setEligibilite({ campus: '', filiere: '', classe: '', groupe: '' });
      setDateDebut('');
      setDateFin('');
      setShowCreateModal(false);
      await chargerElections();
    } catch (err) {
      setElectionError(err.response?.data?.message || 'Erreur création scrutin.');
    }
  };

  const handleUpdateStatut = async (id, statut) => {
    await apiClient.patch(`/admin/elections/${id}`, { statut });
    await chargerElections();
  };

  const handlePublishResults = async (id) => {
    await apiClient.patch(`/admin/elections/${id}`, { resultsPublished: true });
    await chargerElections();
  };

  const handleDeleteElection = (id) => {
    openConfirmDelete(
      'Supprimer le scrutin',
      'Ce scrutin et tous ses candidats seront définitivement supprimés.',
      async () => {
        try {
          await apiClient.delete(`/admin/elections/${id}`);
          if (selectedElectionId === id) setSelectedElectionId(null);
          if (resultsData?.election?._id === id) setResultsData(null);
          await chargerElections();
        } catch (err) {
          setElectionError(err.response?.data?.message || 'Suppression impossible.');
        }
      }
    );
  };

  const handleAddCandidate = async (e) => {
    e.preventDefault();
    if (!selectedElectionId) return;
    await apiClient.post(`/admin/elections/${selectedElectionId}/candidates`, {
      nom: candNom,
      programme: candProg,
    });
    setCandNom('');
    setCandProg('');
    await chargerCandidats(selectedElectionId);
    await chargerElections();
  };

  const handleDeleteCandidate = (candidateId) => {
    openConfirmDelete(
      'Retirer le candidat',
      'Ce candidat sera retiré de ce scrutin.',
      async () => {
        await apiClient.delete(`/admin/elections/${selectedElectionId}/candidates/${candidateId}`);
        await chargerCandidats(selectedElectionId);
        await chargerElections();
      }
    );
  };

  const triggerCsvDownload = (filename, csvContent) => {
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const exportElectionResultsCsv = () => {
    if (!resultsData) return;
    const rows = [
      'Scrutin,Candidat,Voix,Pourcentage',
      ...resultsData.resultats.map(
        (r) =>
          `"${resultsData.election.titre.replace(/"/g, '""')}","${r.nom.replace(/"/g, '""')}",${r.voix},${r.pourcentage}%`
      ),
      '',
      `Participation,${resultsData.participation.nbVotants}/${resultsData.participation.totalEligibles},${resultsData.participation.tauxParticipation}%`,
    ];
    triggerCsvDownload(`pv_resultats_${resultsData.election._id}.csv`, rows.join('\n'));
  };

  const exportEvaluationResultsCsv = () => {
    if (!evalResults) return;
    const rows = [
      'Professeur,Matiere,Critere,MoyenneSur5,NombreNotes',
      ...evalResults.criteres.map(
        (c) =>
          `"${evalResults.evaluation.professeur.replace(/"/g, '""')}","${evalResults.evaluation.matiere.replace(/"/g, '""')}","${c.critere.replace(/"/g, '""')}",${c.moyenne},${c.totalNotes}`
      ),
      '',
      `Moyenne generale,${evalResults.moyenneGenerale}/5,${evalResults.nbReponses} reponses`,
    ];
    triggerCsvDownload(`bilan_evaluation_${evalResults.evaluation._id}.csv`, rows.join('\n'));
  };

  const downloadCsvTemplate = () => {
    const content = [
      'matricule,nom,prénom,filière,classe,groupe',
      'R-2026-0002,CHRAIBI,Amina,IIR,4IIR-IASD,G2',
      'C-2026-0002,FASSI,Mehdi,IFAA,4IFAA,G1',
      'M-2026-0002,BERRADA,Sara,GC,5GC,G1',
      'T-2026-0002,OUAZZANI,Karim,GF,4GF-AF,G1',
    ].join('\n');
    triggerCsvDownload('modele_etudiants_emsi.csv', content);
  };

  const downloadGeneratedCredentials = () => {
    if (!rapport?.comptesCrees?.length) return;
    const header = 'matricule,nom,prenom,filiere,classe,groupe,motDePasseInitial';
    const rows = rapport.comptesCrees.map(
      (c) =>
        `${c.matricule},${c.nom},${c.prenom},${c.filiere},${c.classe},${c.groupe || ''},${c.motDePasseInitial}`
    );
    triggerCsvDownload('identifiants_etudiants_generes.csv', [header, ...rows].join('\n'));
  };

  const handleCreateStudent = async (e) => {
    e.preventDefault();
    setStudentError('');
    setStudentMsg(null);
    try {
      const { data } = await apiClient.post('/admin/users', {
        campus,
        annee: Number(annee),
        nom: stuNom,
        prenom: stuPrenom,
        filiere: stuFiliere,
        classe: stuClasse,
        groupe: stuGroupe,
      });
      setStudentMsg(
        `Compte créé : ${data.user.matricule} (${data.user.prenom} ${data.user.nom}) — Mot de passe initial : ${data.motDePasseInitial}`
      );
      setStuNom('');
      setStuPrenom('');
      await chargerUtilisateurs();
    } catch (err) {
      setStudentError(err.response?.data?.message || 'Erreur lors de la création.');
    }
  };

  const handleResetPassword = async (userId) => {
    setStudentError('');
    try {
      const { data } = await apiClient.post(`/admin/users/${userId}/reset-password`);
      setStudentMsg(
        `Mot de passe réinitialisé pour ${data.matricule} — Mot de passe temporaire : ${data.motDePasseTemporaire}`
      );
      await chargerUtilisateurs();
    } catch (err) {
      setStudentError(err.response?.data?.message || 'Erreur réinitialisation.');
    }
  };

  const handleDeleteUser = (userId) => {
    openConfirmDelete(
      'Supprimer le compte étudiant',
      'Le compte de cet étudiant sera définitivement supprimé de la base de données.',
      async () => {
        setStudentError('');
        try {
          await apiClient.delete(`/admin/users/${userId}`);
          await chargerUtilisateurs();
        } catch (err) {
          setStudentError(err.response?.data?.message || 'Suppression impossible.');
        }
      }
    );
  };

  const parseUserMeta = (u) => {
    const matParts = (u.matricule || '').split('-');
    const ecole = matParts.length === 3 ? matParts[0] : '';
    const anneeMat = matParts.length === 3 ? matParts[1] : '';
    return {
      ecole,
      anneeMat,
      classeSeule: u.classe || '',
      groupe: u.groupe || '',
    };
  };

  const anneesDispo = [...new Set(usersList.map((u) => parseUserMeta(u).anneeMat).filter(Boolean))].sort();
  const filieresDispo = [...new Set(usersList.map((u) => u.filiere).filter(Boolean))].sort();
  const classesDispo = [...new Set(usersList.map((u) => parseUserMeta(u).classeSeule).filter(Boolean))].sort();
  const groupesDispo = [...new Set(usersList.map((u) => parseUserMeta(u).groupe).filter(Boolean))].sort();

  const resetUserFilters = () => {
    setSearchQuery('');
    setFilterEcole('');
    setFilterAnnee('');
    setFilterFiliere('');
    setFilterClasse('');
    setFilterGroupe('');
    setFilterRole('');
  };

  const filteredUsers = usersList.filter((u) => {
    const meta = parseUserMeta(u);
    if (filterEcole && meta.ecole !== filterEcole) return false;
    if (filterAnnee && meta.anneeMat !== filterAnnee) return false;
    if (filterFiliere && u.filiere !== filterFiliere) return false;
    if (filterClasse && meta.classeSeule !== filterClasse) return false;
    if (filterGroupe && meta.groupe !== filterGroupe) return false;
    if (filterRole && u.role !== filterRole) return false;

    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      u.matricule?.toLowerCase().includes(q) ||
      u.nom?.toLowerCase().includes(q) ||
      u.prenom?.toLowerCase().includes(q) ||
      u.filiere?.toLowerCase().includes(q) ||
      u.classe?.toLowerCase().includes(q)
    );
  });

  const nbEtudiants = usersList.filter((u) => u.role === 'student').length;
  const nbScrutinsOuverts = elections.filter((e) => e.statut === 'ouvert').length;
  const totalVotants = elections.reduce((acc, e) => acc + (e.nbVotants || 0), 0);

  return (
    <div className="space-y-5">
      {/* TABLEAU DE BORD */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          {/* Barre d'indicateurs clés */}
          <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            <div className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Scrutins
              </p>
              <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {nbScrutinsOuverts}{' '}
                <span className="text-xs font-normal text-slate-400">
                  ouverts / {elections.length}
                </span>
              </p>
            </div>
            <div className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Évaluations pédagogiques
              </p>
              <p className="text-2xl font-bold text-[#118348] mt-1 tabular-nums">
                {overviewStats?.evalsOuvertes ?? 0}{' '}
                <span className="text-xs font-normal text-slate-400">
                  ouvertes / {overviewStats?.totalEvals ?? 0}
                </span>
              </p>
            </div>
            <div className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Étudiants inscrits
              </p>
              <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {overviewStats?.totalEtudiants ?? nbEtudiants}{' '}
                <span className="text-xs font-normal text-slate-400">
                  ({overviewStats?.etudiantsActives ?? 0} activés)
                </span>
              </p>
            </div>
            <div className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Participations totales
              </p>
              <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {totalVotants + (overviewStats?.totalEvalReponses ?? 0)}{' '}
                <span className="text-xs font-normal text-slate-400">
                  ({totalVotants} votes, {overviewStats?.totalEvalReponses ?? 0} éval.)
                </span>
              </p>
            </div>
          </div>

          {/* Répartition MongoDB par Campus et par Filière */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Étudiants par Campus
                </h2>
                <button
                  onClick={() => setActiveTab('users')}
                  className="text-xs font-semibold text-[#118348] hover:underline"
                >
                  Voir la liste →
                </button>
              </div>
              <div className="p-4 space-y-3">
                {(overviewStats?.parCampus || []).length === 0 ? (
                  <p className="text-xs text-slate-400">Aucune donnée disponible.</p>
                ) : (
                  (overviewStats?.parCampus || []).map((item) => {
                    const labels = {
                      R: 'R - Rabat',
                      C: 'C - Casablanca',
                      M: 'M - Marrakech',
                      T: 'T - Tanger',
                    };
                    const total = overviewStats?.totalEtudiants || 1;
                    const pct = Math.round((item.total / total) * 100);
                    return (
                      <div key={item._id} className="space-y-1">
                        <div className="flex justify-between text-xs font-medium text-slate-700">
                          <span>{labels[item._id] || item._id}</span>
                          <span className="tabular-nums">
                            {item.total} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-sm overflow-hidden">
                          <div className="h-full bg-[#118348]" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Étudiants par Filière
                </h2>
              </div>
              <div className="p-4 space-y-2.5">
                {(overviewStats?.parFiliere || []).length === 0 ? (
                  <p className="text-xs text-slate-400">Aucune donnée disponible.</p>
                ) : (
                  (overviewStats?.parFiliere || []).map((item) => {
                    const total = overviewStats?.totalEtudiants || 1;
                    const pct = Math.round((item.total / total) * 100);
                    return (
                      <div key={item._id} className="space-y-1">
                        <div className="flex justify-between text-xs font-medium text-slate-700">
                          <span>{item._id}</span>
                          <span className="tabular-nums">
                            {item.total} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-sm overflow-hidden">
                          <div className="h-full bg-slate-700" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Scrutins récents & Activité récente */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Scrutins récents
                </h2>
                <button
                  onClick={() => setActiveTab('elections')}
                  className="text-xs font-semibold text-[#118348] hover:underline"
                >
                  Gérer les scrutins →
                </button>
              </div>
              {elections.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Aucun scrutin créé pour le moment.
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500 bg-slate-50/50">
                    <tr>
                      <th className="py-2 px-4 font-semibold">Titre</th>
                      <th className="py-2 px-4 font-semibold">Éligibilité</th>
                      <th className="py-2 px-4 font-semibold">Statut</th>
                      <th className="py-2 px-4 font-semibold text-right">Candidats / Votes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {elections.slice(0, 5).map((el) => (
                      <tr key={el._id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-medium text-slate-800">{el.titre}</td>
                        <td className="py-2.5 px-4 text-slate-500">
                          {formatEligibilite(el.eligibilite)}
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              el.statut === 'ouvert'
                                ? 'bg-emerald-100 text-[#0c6436]'
                                : el.statut === 'clos'
                                ? 'bg-slate-200 text-slate-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {el.statut}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-slate-600">
                          {el.nbCandidats} / {el.nbVotants}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Activité récente
                </h2>
                <button
                  onClick={() => setActiveTab('audit')}
                  className="text-xs font-semibold text-[#118348] hover:underline"
                >
                  Journal →
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {(overviewStats?.recentLogs || []).length === 0 ? (
                  <p className="p-4 text-xs text-slate-400">Aucune activité récente.</p>
                ) : (
                  (overviewStats?.recentLogs || []).map((log) => (
                    <div key={log._id} className="px-4 py-2.5 text-xs flex justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-mono font-semibold text-slate-800 truncate">
                          {log.action}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {log.auteur ? log.auteur.matricule : 'Système'}
                        </p>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                        {new Date(log.createdAt).toLocaleTimeString('fr-FR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SCRUTINS & CANDIDATS */}
      {activeTab === 'elections' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Liste des scrutins ({elections.length})
              </h2>
              <button
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#118348] hover:bg-[#0c6436] text-white text-xs font-semibold rounded"
              >
                <Plus className="w-3.5 h-3.5" /> Nouveau scrutin
              </button>
            </div>

            {electionError && (
              <div className="m-4 p-2.5 rounded bg-red-50 border border-red-200 text-xs text-red-700">
                {electionError}
              </div>
            )}

            {elections.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Aucun scrutin enregistré. Cliquez sur <strong>Nouveau scrutin</strong>.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500 bg-slate-50/50">
                    <tr>
                      <th className="py-2.5 px-4 font-semibold">Titre</th>
                      <th className="py-2.5 px-4 font-semibold">Éligibilité</th>
                      <th className="py-2.5 px-4 font-semibold">Statut</th>
                      <th className="py-2.5 px-4 font-semibold">Candidats / Votes</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {elections.map((el) => (
                      <tr key={el._id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-semibold text-slate-800">{el.titre}</td>
                        <td className="py-2.5 px-4 text-slate-600">
                          {formatEligibilite(el.eligibilite)}
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              el.statut === 'ouvert'
                                ? 'bg-emerald-100 text-[#0c6436]'
                                : el.statut === 'clos'
                                ? 'bg-slate-200 text-slate-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {el.statut}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 tabular-nums text-slate-600">
                          {el.nbCandidats} • {el.nbVotants}
                        </td>
                        <td className="py-2.5 px-4 text-right space-x-1 whitespace-nowrap">
                          <button
                            onClick={() => chargerCandidats(el._id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-medium"
                          >
                            <Users className="w-3 h-3" /> Candidats
                          </button>
                          <button
                            onClick={() => chargerResultats(el._id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-medium"
                          >
                            <BarChart3 className="w-3 h-3" /> Résultats
                          </button>
                          {el.statut !== 'ouvert' && (
                            <button
                              onClick={() => handleUpdateStatut(el._id, 'ouvert')}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#118348] hover:bg-[#0c6436] text-white font-medium"
                            >
                              <Play className="w-3 h-3" /> Ouvrir
                            </button>
                          )}
                          {el.statut === 'ouvert' && (
                            <button
                              onClick={() => handleUpdateStatut(el._id, 'clos')}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white font-medium"
                            >
                              <Square className="w-3 h-3" /> Clore
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteElection(el._id)}
                            className="inline-flex items-center p-1 rounded border border-red-200 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {resultsData && (
            <div className="bg-white border border-slate-200 rounded p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <h3 className="text-xs font-bold uppercase text-slate-700">
                  Dépouillement : {resultsData.election.titre}
                </h3>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-slate-700">
                    Participation : {resultsData.participation.nbVotants} /{' '}
                    {resultsData.participation.totalEligibles} (
                    {resultsData.participation.tauxParticipation}%)
                  </span>
                  <button
                    type="button"
                    onClick={exportElectionResultsCsv}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700"
                  >
                    <Download className="w-3 h-3" /> Exporter PV (CSV)
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                {resultsData.resultats.map((r) => (
                  <div key={r.candidateId} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium text-slate-700">
                      <span>{r.nom}</span>
                      <span className="tabular-nums">
                        {r.voix} voix ({r.pourcentage}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-sm overflow-hidden">
                      <div className="h-full bg-[#118348]" style={{ width: `${r.pourcentage}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedElectionId && (
            <div className="bg-white border border-slate-200 rounded p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase text-slate-700">
                Candidats du scrutin sélectionné
              </h3>
              <form onSubmit={handleAddCandidate} className="flex flex-wrap gap-2">
                <input
                  type="text"
                  required
                  placeholder="Nom du candidat / liste"
                  value={candNom}
                  onChange={(e) => setCandNom(e.target.value)}
                  className="px-3 py-1.5 rounded border border-slate-300 text-xs"
                />
                <input
                  type="text"
                  placeholder="Programme court"
                  value={candProg}
                  onChange={(e) => setCandProg(e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded border border-slate-300 text-xs"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-[#118348] text-white text-xs font-semibold rounded"
                >
                  Ajouter
                </button>
              </form>

              <table className="w-full text-left text-xs border border-slate-200">
                <tbody className="divide-y divide-slate-100">
                  {candidates.map((c) => (
                    <tr key={c._id}>
                      <td className="py-2 px-3 font-semibold text-slate-800">{c.nom}</td>
                      <td className="py-2 px-3 text-slate-500">{c.programme || '-'}</td>
                      <td className="py-2 px-3 text-right">
                        <button
                          onClick={() => handleDeleteCandidate(c._id)}
                          className="text-red-600 hover:underline font-medium"
                        >
                          Retirer
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {showCreateModal && (
            <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
              <div className="bg-white rounded border border-slate-200 shadow-lg max-w-md w-full p-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                  <h3 className="text-sm font-bold text-slate-800">Nouveau scrutin</h3>
                  <button
                    onClick={() => setShowCreateModal(false)}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <form onSubmit={handleCreateElection} className="space-y-3">
                  <input
                    type="text"
                    required
                    placeholder="Titre du scrutin"
                    value={titre}
                    onChange={(e) => setTitre(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-slate-300 text-xs"
                  />
                  <textarea
                    placeholder="Description (optionnelle)"
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-slate-300 text-xs"
                  />
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Population ciblée (combinable)
                    </label>
                    <EligibilitySelector value={eligibilite} onChange={setEligibilite} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Date d&apos;ouverture (optionnel)
                      </label>
                      <input
                        type="datetime-local"
                        min={getNowLocalDateTime()}
                        value={dateDebut}
                        onChange={(e) => setDateDebut(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Date de clôture (optionnel)
                      </label>
                      <input
                        type="datetime-local"
                        min={dateDebut || getNowLocalDateTime()}
                        value={dateFin}
                        onChange={(e) => setDateFin(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(false)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 bg-[#118348] text-white text-xs font-semibold rounded"
                    >
                      Créer
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ÉTUDIANTS & IMPORT CSV */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
                <UserPlus className="w-3.5 h-3.5 text-[#118348]" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Ajouter un étudiant (matricule auto)
                </h2>
              </div>
              <form onSubmit={handleCreateStudent} className="p-4 grid grid-cols-2 gap-2.5">
                <select
                  value={campus}
                  onChange={(e) => setCampus(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                >
                  <option value="R">R - Rabat</option>
                  <option value="C">C - Casa</option>
                  <option value="M">M - Marrakech</option>
                  <option value="T">T - Tanger</option>
                </select>
                <input
                  type="number"
                  min="2020"
                  max="2035"
                  required
                  value={annee}
                  onChange={(e) => setAnnee(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                />
                <input
                  type="text"
                  required
                  value={stuNom}
                  onChange={(e) => setStuNom(e.target.value)}
                  placeholder="Nom"
                  className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                />
                <input
                  type="text"
                  required
                  value={stuPrenom}
                  onChange={(e) => setStuPrenom(e.target.value)}
                  placeholder="Prénom"
                  className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                />
                <select
                  value={stuFiliere}
                  onChange={(e) => {
                    const nouvelleFiliere = e.target.value;
                    setStuFiliere(nouvelleFiliere);
                    setStuClasse(EMSI_FILIERES[nouvelleFiliere]?.[0] || '');
                  }}
                  className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                >
                  {EMSI_FILIERE_CODES.map((f) => (
                    <option key={f} value={f}>
                      Filière : {f}
                    </option>
                  ))}
                </select>
                <div className="flex gap-1.5">
                  <select
                    value={stuClasse}
                    onChange={(e) => setStuClasse(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                  >
                    {(EMSI_FILIERES[stuFiliere] || []).map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                  <select
                    value={stuGroupe}
                    onChange={(e) => setStuGroupe(e.target.value)}
                    className="w-20 px-2 py-1.5 rounded border border-slate-300 text-xs bg-white"
                  >
                    {EMSI_GROUPES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="col-span-2 py-2 bg-[#118348] hover:bg-[#0c6436] text-white text-xs font-semibold rounded"
                >
                  Créer le compte étudiant
                </button>
              </form>
            </div>

            <div className="bg-white border border-slate-200 rounded overflow-hidden flex flex-col">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Upload className="w-3.5 h-3.5 text-[#118348]" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Import CSV en masse
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={downloadCsvTemplate}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#118348] hover:underline"
                >
                  <Download className="w-3 h-3" /> Modèle CSV
                </button>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <p className="text-xs text-slate-500">
                  Colonnes : <code>matricule, nom, prénom, filière, classe, groupe</code>
                </p>
                <form onSubmit={handleImport} className="space-y-2.5">
                  <input
                    type="file"
                    accept=".csv"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-slate-600 file:mr-2 file:py-1 file:px-2.5 file:rounded file:border file:border-slate-300 file:text-xs file:bg-slate-50"
                  />
                  <button
                    type="submit"
                    disabled={!file || uploading}
                    className="w-full py-2 bg-slate-800 hover:bg-slate-900 disabled:opacity-40 text-white text-xs font-semibold rounded"
                  >
                    {uploading ? 'Importation...' : 'Importer le fichier CSV'}
                  </button>
                </form>

                {csvError && (
                  <div className="p-2 rounded bg-red-50 border border-red-200 text-xs text-red-700">
                    {csvError}
                  </div>
                )}

                {rapport && (
                  <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between">
                    <span>
                      Créés : <strong>{rapport.crees}</strong> • Ignorés :{' '}
                      <strong>{rapport.ignores}</strong> • Erreurs :{' '}
                      <strong>{rapport.erreurs}</strong>
                    </span>
                    {rapport.comptesCrees?.length > 0 && (
                      <button
                        type="button"
                        onClick={downloadGeneratedCredentials}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#118348] text-white font-semibold"
                      >
                        <Download className="w-3 h-3" /> Export MDP
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {studentError && (
            <div className="p-2.5 rounded bg-red-50 border border-red-200 text-xs text-red-700">
              {studentError}
            </div>
          )}
          {studentMsg && (
            <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900">
              {studentMsg}
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Liste des utilisateurs ({filteredUsers.length})
              </h2>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={filterEcole}
                  onChange={(e) => setFilterEcole(e.target.value)}
                  className="px-2 py-1 rounded border border-slate-300 text-xs bg-white"
                >
                  <option value="">École : Toutes</option>
                  <option value="R">R - Rabat</option>
                  <option value="C">C - Casa</option>
                  <option value="M">M - Marrakech</option>
                  <option value="T">T - Tanger</option>
                </select>

                <select
                  value={filterAnnee}
                  onChange={(e) => setFilterAnnee(e.target.value)}
                  className="px-2 py-1 rounded border border-slate-300 text-xs bg-white"
                >
                  <option value="">Année : Toutes</option>
                  {anneesDispo.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>

                <select
                  value={filterFiliere}
                  onChange={(e) => setFilterFiliere(e.target.value)}
                  className="px-2 py-1 rounded border border-slate-300 text-xs bg-white"
                >
                  <option value="">Filière : Toutes</option>
                  {filieresDispo.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>

                <select
                  value={filterClasse}
                  onChange={(e) => setFilterClasse(e.target.value)}
                  className="px-2 py-1 rounded border border-slate-300 text-xs bg-white"
                >
                  <option value="">Classe : Toutes</option>
                  {classesDispo.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <select
                  value={filterGroupe}
                  onChange={(e) => setFilterGroupe(e.target.value)}
                  className="px-2 py-1 rounded border border-slate-300 text-xs bg-white"
                >
                  <option value="">Groupe : Tous</option>
                  {groupesDispo.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>

                <select
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                  className="px-2 py-1 rounded border border-slate-300 text-xs bg-white"
                >
                  <option value="">Rôle : Tous</option>
                  <option value="student">student</option>
                  <option value="admin">admin</option>
                </select>

                <div className="relative w-48">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Rechercher..."
                    className="w-full pl-8 pr-2.5 py-1 rounded border border-slate-300 text-xs bg-white"
                  />
                </div>

                {(filterEcole ||
                  filterAnnee ||
                  filterFiliere ||
                  filterClasse ||
                  filterGroupe ||
                  filterRole ||
                  searchQuery) && (
                  <button
                    type="button"
                    onClick={resetUserFilters}
                    className="px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-medium text-slate-600"
                  >
                    Réinitialiser
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500 bg-slate-50/50">
                  <tr>
                    <th className="py-2 px-4 font-semibold">Matricule</th>
                    <th className="py-2 px-4 font-semibold">Nom &amp; Prénom</th>
                    <th className="py-2 px-4 font-semibold">Filière</th>
                    <th className="py-2 px-4 font-semibold">Classe</th>
                    <th className="py-2 px-4 font-semibold">Groupe</th>
                    <th className="py-2 px-4 font-semibold">Rôle</th>
                    <th className="py-2 px-4 font-semibold">Statut MDP</th>
                    <th className="py-2 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((u) => {
                    const meta = parseUserMeta(u);
                    return (
                    <tr key={u._id} className="hover:bg-slate-50">
                      <td className="py-2 px-4 font-mono font-semibold text-slate-800">
                        {u.matricule}
                      </td>
                      <td className="py-2 px-4 text-slate-700">
                        {u.nom} {u.prenom}
                      </td>
                      <td className="py-2 px-4 text-slate-600">{u.filiere || '-'}</td>
                      <td className="py-2 px-4 text-slate-600">{meta.classeSeule || '-'}</td>
                      <td className="py-2 px-4 text-slate-600">{meta.groupe || '-'}</td>
                      <td className="py-2 px-4">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                          {u.role}
                        </span>
                      </td>
                      <td className="py-2 px-4">
                        {u.mustChangePassword ? (
                          <span className="text-amber-600 font-semibold">À changer</span>
                        ) : (
                          <span className="text-[#118348] font-semibold">Validé</span>
                        )}
                      </td>
                      <td className="py-2 px-4 text-right space-x-1">
                        {u.role === 'student' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleResetPassword(u._id)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 font-medium"
                            >
                              <KeyRound className="w-3 h-3" /> Reset MDP
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u._id)}
                              className="inline-flex items-center p-1 rounded border border-red-200 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ÉVALUATIONS PÉDAGOGIQUES */}
      {activeTab === 'evaluations' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Évaluations pédagogiques ({filteredEvaluations.length})
              </h2>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={evalSearch}
                    onChange={(e) => setEvalSearch(e.target.value)}
                    placeholder="Professeur, matière..."
                    className="pl-8 pr-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                  />
                </div>
                <select
                  value={evalStatutFilter}
                  onChange={(e) => setEvalStatutFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                >
                  <option value="tous">Tous les statuts</option>
                  <option value="ouvert">Ouvert</option>
                  <option value="clos">Clos</option>
                  <option value="brouillon">Brouillon</option>
                </select>
                <button
                  onClick={() => setShowEvalModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#118348] hover:bg-[#0c6436] text-white text-xs font-semibold rounded"
                >
                  <Plus className="w-3.5 h-3.5" /> Nouvelle évaluation
                </button>
              </div>
            </div>

            {filteredEvaluations.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Aucune évaluation pédagogique trouvée.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500 bg-slate-50/50">
                    <tr>
                      <th className="py-2.5 px-4 font-semibold">Module &amp; Titre</th>
                      <th className="py-2.5 px-4 font-semibold">Enseignant</th>
                      <th className="py-2.5 px-4 font-semibold">Population ciblée</th>
                      <th className="py-2.5 px-4 font-semibold">Statut</th>
                      <th className="py-2.5 px-4 font-semibold">Réponses</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredEvaluations.map((ev) => (
                      <tr key={ev._id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4">
                          <p className="font-semibold text-slate-800">{ev.matiere}</p>
                          <p className="text-slate-500">{ev.titre}</p>
                        </td>
                        <td className="py-2.5 px-4 font-medium text-slate-700">{ev.professeur}</td>
                        <td className="py-2.5 px-4 text-slate-600">
                          {formatEligibilite(ev.eligibilite)}
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              ev.statut === 'ouvert'
                                ? 'bg-emerald-100 text-[#0c6436]'
                                : ev.statut === 'clos'
                                ? 'bg-slate-200 text-slate-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {ev.statut}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 tabular-nums text-slate-600">{ev.nbReponses}</td>
                        <td className="py-2.5 px-4 text-right space-x-1 whitespace-nowrap">
                          <button
                            onClick={() => chargerEvalResults(ev._id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-medium"
                          >
                            <BarChart3 className="w-3 h-3" /> Moyennes / 5
                          </button>
                          {ev.statut === 'ouvert' ? (
                            <button
                              onClick={() => handleToggleEvalStatut(ev._id, 'clos')}
                              className="px-2 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white font-medium"
                            >
                              Clore
                            </button>
                          ) : (
                            <button
                              onClick={() => handleToggleEvalStatut(ev._id, 'ouvert')}
                              className="px-2 py-1 rounded bg-[#118348] hover:bg-[#0c6436] text-white font-medium"
                            >
                              Ouvrir
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteEvaluation(ev._id)}
                            className="p-1 rounded border border-red-200 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-3 h-3 inline" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Modale Création Évaluation Pédagogique */}
          {showEvalModal && (
            <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
              <div className="bg-white rounded border border-slate-200 shadow-lg max-w-lg w-full p-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                  <h3 className="text-sm font-bold text-slate-800">
                    Nouvelle évaluation pédagogique (échelle 1 à 5)
                  </h3>
                  <button
                    onClick={() => setShowEvalModal(false)}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleCreateEvaluation} className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Professeur *
                      </label>
                      <input
                        type="text"
                        required
                        value={evalProf}
                        onChange={(e) => setEvalProf(e.target.value)}
                        placeholder="Ex: Pr. El Amrani"
                        className="w-full px-3 py-2 rounded border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Matière / Module *
                      </label>
                      <input
                        type="text"
                        required
                        value={evalMatiere}
                        onChange={(e) => setEvalMatiere(e.target.value)}
                        placeholder="Ex: Bases de Données NoSQL"
                        className="w-full px-3 py-2 rounded border border-slate-300"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Intitulé / Semestre *
                    </label>
                    <input
                      type="text"
                      required
                      value={evalTitre}
                      onChange={(e) => setEvalTitre(e.target.value)}
                      className="w-full px-3 py-2 rounded border border-slate-300"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Population ciblée (combinable)
                    </label>
                    <EligibilitySelector
                      value={evalEligibilite}
                      onChange={setEvalEligibilite}
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Statut initial
                    </label>
                    <select
                      value={evalStatutInit}
                      onChange={(e) => setEvalStatutInit(e.target.value)}
                      className="w-full px-3 py-2 rounded border border-slate-300 bg-white"
                    >
                      <option value="ouvert">Ouvert immédiatement</option>
                      <option value="brouillon">Brouillon</option>
                    </select>
                  </div>

                  {/* Critères personnalisables */}
                  <div className="pt-1">
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Critères notés de 1 à 5 ({evalCriteres.length})
                    </label>
                    <div className="space-y-1.5 max-h-32 overflow-y-auto mb-2">
                      {evalCriteres.map((crit) => (
                        <div
                          key={crit}
                          className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5"
                        >
                          <span className="text-slate-700">{crit}</span>
                          {evalCriteres.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveCritere(crit)}
                              className="text-red-500 hover:text-red-700 font-medium"
                            >
                              Retirer
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={nouveauCritere}
                        onChange={(e) => setNouveauCritere(e.target.value)}
                        placeholder="Ajouter un critère (ex: Ponctualité)"
                        className="flex-1 px-2.5 py-1.5 rounded border border-slate-300"
                      />
                      <button
                        type="button"
                        onClick={handleAddCritere}
                        className="px-3 py-1.5 rounded border border-slate-300 bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700"
                      >
                        + Critère
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setShowEvalModal(false)}
                      className="px-3 py-1.5 font-medium text-slate-600 border border-slate-200 rounded"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 bg-[#118348] hover:bg-[#0c6436] text-white font-semibold rounded"
                    >
                      Enregistrer
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {evalResults && (
            <div className="bg-white border border-slate-200 rounded p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <div>
                  <h3 className="text-xs font-bold uppercase text-slate-700">
                    Résultats : {evalResults.evaluation.professeur} - {evalResults.evaluation.matiere}
                  </h3>
                  <p className="text-xs text-slate-500">{evalResults.nbReponses} réponse(s) anonyme(s)</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded bg-emerald-50 border border-emerald-200 text-xs font-bold text-[#118348]">
                    Moyenne générale : {evalResults.moyenneGenerale} / 5
                  </span>
                  <button
                    type="button"
                    onClick={exportEvaluationResultsCsv}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700"
                  >
                    <Download className="w-3 h-3" /> Exporter bilan (CSV)
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                {evalResults.criteres.map((c) => (
                  <div key={c.critere} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium text-slate-700">
                      <span>{c.critere}</span>
                      <span className="tabular-nums font-bold">{c.moyenne} / 5</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-sm overflow-hidden">
                      <div
                        className="h-full bg-[#118348]"
                        style={{ width: `${(c.moyenne / 5) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {evalResults.commentaires?.length > 0 && (
                <div className="pt-2 border-t border-slate-100 space-y-1.5">
                  <p className="text-xs font-bold text-slate-700">Commentaires anonymes :</p>
                  {evalResults.commentaires.map((com) => (
                    <p
                      key={com._id}
                      className="text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded border border-slate-200"
                    >
                      {com.commentaire}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* JOURNAL D'AUDIT */}
      {activeTab === 'audit' && (
        <div className="bg-white border border-slate-200 rounded overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
            <History className="w-3.5 h-3.5 text-[#118348]" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Journal d&apos;audit système (50 dernières actions)
            </h2>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500 bg-slate-50/50">
              <tr>
                <th className="py-2 px-4 font-semibold">Action</th>
                <th className="py-2 px-4 font-semibold">Auteur</th>
                <th className="py-2 px-4 font-semibold text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log._id} className="hover:bg-slate-50">
                  <td className="py-2 px-4 font-mono font-semibold text-slate-800">
                    {log.action}
                  </td>
                  <td className="py-2 px-4 text-slate-600">
                    {log.auteur
                      ? `${log.auteur.matricule} (${log.auteur.prenom} ${log.auteur.nom})`
                      : 'Système'}
                  </td>
                  <td className="py-2 px-4 text-right text-slate-400 tabular-nums">
                    {new Date(log.createdAt).toLocaleString('fr-FR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDeleteModal
        isOpen={deleteModal.isOpen}
        title={deleteModal.title}
        description={deleteModal.description}
        onConfirm={deleteModal.onConfirm}
        onCancel={() => setDeleteModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
