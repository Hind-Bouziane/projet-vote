import mongoose from 'mongoose';
import Election from '../models/Election.js';
import Candidate from '../models/Candidate.js';
import Voter from '../models/Voter.js';
import Vote from '../models/Vote.js';
import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import Evaluation from '../models/Evaluation.js';
import EvaluationVoter from '../models/EvaluationVoter.js';
import { buildEligibleUsersFilter } from '../utils/eligibilite.js';

/**
 * GET /api/admin/elections
 * Liste tous les scrutins avec le nombre de candidats et de votants.
 */
export async function listAllElections(req, res, next) {
  try {
    const elections = await Election.find().sort({ createdAt: -1 }).lean();

    const enriched = await Promise.all(
      elections.map(async (election) => {
        const [nbCandidats, nbVotants] = await Promise.all([
          Candidate.countDocuments({ electionId: election._id }),
          Voter.countDocuments({ electionId: election._id }),
        ]);
        return { ...election, nbCandidats, nbVotants };
      })
    );

    res.status(200).json({ success: true, elections: enriched });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/admin/elections
 * Crée un nouveau scrutin.
 */
export async function createElection(req, res, next) {
  try {
    const election = await Election.create(req.body);

    await AuditLog.create({
      action: 'CREATE_ELECTION',
      auteur: req.user._id,
      details: { electionId: election._id, titre: election.titre },
    });

    res.status(201).json({
      success: true,
      message: 'Scrutin créé avec succès.',
      election,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/admin/elections/:id
 * Met à jour un scrutin (statut, dates, titre, publication des résultats).
 */
export async function updateElection(req, res, next) {
  try {
    const election = await Election.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!election) {
      return res.status(404).json({
        success: false,
        message: 'Scrutin introuvable.',
      });
    }

    await AuditLog.create({
      action: 'UPDATE_ELECTION',
      auteur: req.user._id,
      details: { electionId: election._id, modifications: req.body },
    });

    res.status(200).json({
      success: true,
      message: 'Scrutin mis à jour.',
      election,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/admin/elections/:id
 * Supprime un scrutin (uniquement s'il est encore en brouillon ou sans votes).
 */
export async function deleteElection(req, res, next) {
  try {
    const election = await Election.findById(req.params.id);
    if (!election) {
      return res.status(404).json({
        success: false,
        message: 'Scrutin introuvable.',
      });
    }

    const nbVotes = await Vote.countDocuments({ electionId: election._id });
    if (nbVotes > 0) {
      return res.status(400).json({
        success: false,
        message: 'Impossible de supprimer un scrutin ayant déjà enregistré des votes.',
      });
    }

    await Candidate.deleteMany({ electionId: election._id });
    await election.deleteOne();

    await AuditLog.create({
      action: 'DELETE_ELECTION',
      auteur: req.user._id,
      details: { electionId: election._id, titre: election.titre },
    });

    res.status(200).json({
      success: true,
      message: 'Scrutin supprimé avec succès.',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/admin/elections/:id/candidates
 * Liste les candidats d'un scrutin.
 */
export async function listCandidates(req, res, next) {
  try {
    const candidates = await Candidate.find({ electionId: req.params.id }).sort({ createdAt: 1 });
    res.status(200).json({ success: true, candidates });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/admin/elections/:id/candidates
 * Ajoute un candidat à un scrutin.
 */
export async function addCandidate(req, res, next) {
  try {
    const election = await Election.findById(req.params.id);
    if (!election) {
      return res.status(404).json({
        success: false,
        message: 'Scrutin introuvable.',
      });
    }

    const candidate = await Candidate.create({
      electionId: election._id,
      ...req.body,
    });

    await AuditLog.create({
      action: 'ADD_CANDIDATE',
      auteur: req.user._id,
      details: { electionId: election._id, candidateId: candidate._id, nom: candidate.nom },
    });

    res.status(201).json({
      success: true,
      message: 'Candidat ajouté avec succès.',
      candidate,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/admin/elections/:id/candidates/:candidateId
 * Supprime un candidat d'un scrutin.
 */
export async function deleteCandidate(req, res, next) {
  try {
    const candidate = await Candidate.findOneAndDelete({
      _id: req.params.candidateId,
      electionId: req.params.id,
    });

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: 'Candidat introuvable pour ce scrutin.',
      });
    }

    await AuditLog.create({
      action: 'DELETE_CANDIDATE',
      auteur: req.user._id,
      details: { electionId: req.params.id, candidateId: candidate._id, nom: candidate.nom },
    });

    res.status(200).json({
      success: true,
      message: 'Candidat supprimé.',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/admin/elections/:id/results
 * Calcule en temps réel le dépouillement par pipeline d'agrégation MongoDB
 * et le taux de participation selon l'éligibilité du scrutin.
 */
export async function getElectionResults(req, res, next) {
  try {
    const election = await Election.findById(req.params.id).lean();
    if (!election) {
      return res.status(404).json({
        success: false,
        message: 'Scrutin introuvable.',
      });
    }

    // Calcul du nombre d'étudiants éligibles selon campus, filière, classe ou groupe
    const userFilter = buildEligibleUsersFilter(election.eligibilite);

    const [candidates, nbVotants, totalEligibles, counts] = await Promise.all([
      Candidate.find({ electionId: election._id }).lean(),
      Voter.countDocuments({ electionId: election._id }),
      User.countDocuments(userFilter),
      Vote.aggregate([
        { $match: { electionId: new mongoose.Types.ObjectId(election._id) } },
        { $group: { _id: '$candidateId', totalVotes: { $sum: 1 } } },
      ]),
    ]);

    const countMap = new Map(counts.map((c) => [c._id.toString(), c.totalVotes]));
    const totalVotes = counts.reduce((sum, c) => sum + c.totalVotes, 0);

    const resultats = candidates
      .map((cand) => {
        const voix = countMap.get(cand._id.toString()) || 0;
        return {
          candidateId: cand._id,
          nom: cand.nom,
          voix,
          pourcentage: totalVotes > 0 ? Math.round((voix / totalVotes) * 1000) / 10 : 0,
        };
      })
      .sort((a, b) => b.voix - a.voix);

    const tauxParticipation =
      totalEligibles > 0 ? Math.round((nbVotants / totalEligibles) * 1000) / 10 : 0;

    res.status(200).json({
      success: true,
      election,
      participation: {
        nbVotants,
        totalEligibles,
        tauxParticipation,
      },
      totalVotes,
      resultats,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/admin/elections/audit-logs/recent
 * Retourne les 50 dernières entrées du journal d'audit.
 */
export async function listAuditLogs(req, res, next) {
  try {
    const logs = await AuditLog.find()
      .populate('auteur', 'matricule nom prenom role')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.status(200).json({ success: true, logs });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/admin/elections/stats/overview
 * Agrégations MongoDB pour le Tableau de bord Admin :
 * - Répartition des étudiants par campus (préfixe matricule) et par filière
 * - Taux d'activation des comptes (mustChangePassword: false)
 * - Statistiques scrutins & évaluations pédagogiques
 */
export async function getOverviewStats(req, res, next) {
  try {
    const [
      totalEtudiants,
      etudiantsActives,
      parCampus,
      parFiliere,
      totalEvals,
      evalsOuvertes,
      totalEvalReponses,
      recentLogs,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'student', mustChangePassword: false }),
      User.aggregate([
        { $match: { role: 'student' } },
        {
          $project: {
            campus: { $arrayElemAt: [{ $split: ['$matricule', '-'] }, 0] },
          },
        },
        { $group: { _id: '$campus', total: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
      User.aggregate([
        { $match: { role: 'student', filiere: { $ne: '' } } },
        { $group: { _id: '$filiere', total: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
      Evaluation.countDocuments(),
      Evaluation.countDocuments({ statut: 'ouvert' }),
      EvaluationVoter.countDocuments(),
      AuditLog.find()
        .populate('auteur', 'matricule nom prenom')
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
    ]);

    res.status(200).json({
      success: true,
      stats: {
        totalEtudiants,
        etudiantsActives,
        parCampus,
        parFiliere,
        totalEvals,
        evalsOuvertes,
        totalEvalReponses,
        recentLogs,
      },
    });
  } catch (error) {
    next(error);
  }
}
