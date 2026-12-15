import mongoose from 'mongoose';
import Election from '../models/Election.js';
import Candidate from '../models/Candidate.js';
import Voter from '../models/Voter.js';
import Vote from '../models/Vote.js';
import { estEligible } from '../utils/eligibilite.js';

/**
 * GET /api/elections
 * Liste les scrutins ouverts ou clos accessibles à l'étudiant connecté,
 * avec l'indicateur `aDejaVote`.
 */
export async function listStudentElections(req, res, next) {
  try {
    const maintenant = new Date();
    const elections = await Election.find({
      statut: 'ouvert',
      $or: [
        { dateFin: { $exists: false } },
        { dateFin: null },
        { dateFin: { $gt: maintenant } },
      ],
    })
      .sort({ createdAt: -1 })
      .lean();

    const eligibles = elections.filter((el) => estEligible(el, req.user));

    const votesUtilisateur = await Voter.find({
      userId: req.user._id,
      electionId: { $in: eligibles.map((e) => e._id) },
    }).lean();

    const dejaVoteSet = new Set(votesUtilisateur.map((v) => v.electionId.toString()));

    const resultat = eligibles.map((el) => ({
      ...el,
      aDejaVote: dejaVoteSet.has(el._id.toString()),
    }));

    res.status(200).json({ success: true, elections: resultat });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/elections/:id
 * Retourne les détails d'un scrutin, ses candidats, et les résultats s'ils sont publiés.
 */
export async function getElectionDetails(req, res, next) {
  try {
    const election = await Election.findById(req.params.id).lean();
    const termine =
      election?.dateFin && new Date() > new Date(election.dateFin);

    if (
      !election ||
      (req.user.role !== 'admin' && (election.statut !== 'ouvert' || termine))
    ) {
      return res.status(404).json({
        success: false,
        message: 'Scrutin introuvable ou clôturé.',
      });
    }

    if (!estEligible(election, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Vous n\'êtes pas éligible à ce scrutin.',
      });
    }

    const [candidates, voterRecord] = await Promise.all([
      Candidate.find({ electionId: election._id }).sort({ createdAt: 1 }).lean(),
      Voter.findOne({ electionId: election._id, userId: req.user._id }).lean(),
    ]);

    res.status(200).json({
      success: true,
      election: {
        ...election,
        aDejaVote: Boolean(voterRecord),
      },
      candidates,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/elections/:id/vote
 * Enregistre un vote secret et unique :
 * 1. Vérifie que le scrutin est ouvert et que l'étudiant est éligible.
 * 2. Insère d'abord dans `voters` (l'index unique { electionId, userId } bloque tout doublon).
 * 3. Insère ensuite le bulletin anonyme dans `votes` (sans userId).
 * 4. En cas d'échec de l'étape 3, supprime l'entrée `voters` par compensation.
 */
export async function castVote(req, res, next) {
  try {
    const { candidateId } = req.body;
    const election = await Election.findById(req.params.id);

    if (!election || election.statut === 'brouillon') {
      return res.status(404).json({
        success: false,
        message: 'Scrutin introuvable.',
      });
    }

    if (election.statut !== 'ouvert') {
      return res.status(400).json({
        success: false,
        message: 'Ce scrutin est clos. Les votes ne sont plus acceptés.',
      });
    }

    const maintenant = new Date();
    if (election.dateDebut && maintenant < new Date(election.dateDebut)) {
      return res.status(400).json({
        success: false,
        message: `Ce scrutin n'est pas encore ouvert (ouverture le ${new Date(
          election.dateDebut
        ).toLocaleString('fr-FR')}).`,
      });
    }
    if (election.dateFin && maintenant > new Date(election.dateFin)) {
      return res.status(400).json({
        success: false,
        message: `La période de vote est terminée depuis le ${new Date(
          election.dateFin
        ).toLocaleString('fr-FR')}.`,
      });
    }

    if (!estEligible(election, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Vous n\'êtes pas éligible pour voter à ce scrutin.',
      });
    }

    const candidate = await Candidate.findOne({
      _id: candidateId,
      electionId: election._id,
    });

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: 'Candidat introuvable pour ce scrutin.',
      });
    }

    // Étape 1 : Enregistrer l'émargement (l'index unique empêche le double vote)
    let voter;
    try {
      voter = await Voter.create({
        electionId: election._id,
        userId: req.user._id,
      });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({
          success: false,
          message: 'Vous avez déjà voté pour ce scrutin.',
        });
      }
      throw err;
    }

    // Étape 2 : Enregistrer le bulletin anonyme (SANS userId) avec compensation en cas d'erreur
    try {
      await Vote.create({
        electionId: election._id,
        candidateId: candidate._id,
      });
    } catch (voteError) {
      await Voter.deleteOne({ _id: voter._id });
      throw voteError;
    }

    res.status(201).json({
      success: true,
      message: 'Votre vote a été enregistré avec succès de manière anonyme.',
    });
  } catch (error) {
    next(error);
  }
}
