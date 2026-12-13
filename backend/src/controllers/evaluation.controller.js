import mongoose from 'mongoose';
import Evaluation from '../models/Evaluation.js';
import EvaluationVoter from '../models/EvaluationVoter.js';
import EvaluationResponse from '../models/EvaluationResponse.js';
import AuditLog from '../models/AuditLog.js';
import { estEligible } from '../utils/eligibilite.js';

/* ==================== ROUTES ADMIN ==================== */

export async function listAllEvaluations(req, res, next) {
  try {
    const evaluations = await Evaluation.find().sort({ createdAt: -1 }).lean();
    const enriched = await Promise.all(
      evaluations.map(async (ev) => {
        const nbReponses = await EvaluationVoter.countDocuments({ evaluationId: ev._id });
        return { ...ev, nbReponses };
      })
    );
    res.status(200).json({ success: true, evaluations: enriched });
  } catch (error) {
    next(error);
  }
}

export async function createEvaluation(req, res, next) {
  try {
    const evaluation = await Evaluation.create(req.body);
    await AuditLog.create({
      action: 'CREATE_EVALUATION',
      auteur: req.user._id,
      details: { evaluationId: evaluation._id, professeur: evaluation.professeur },
    });
    res.status(201).json({
      success: true,
      message: 'Évaluation pédagogique créée.',
      evaluation,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateEvaluation(req, res, next) {
  try {
    const evaluation = await Evaluation.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!evaluation) {
      return res.status(404).json({ success: false, message: 'Évaluation introuvable.' });
    }
    res.status(200).json({ success: true, evaluation });
  } catch (error) {
    next(error);
  }
}

export async function deleteEvaluation(req, res, next) {
  try {
    const evaluation = await Evaluation.findById(req.params.id);
    if (!evaluation) {
      return res.status(404).json({ success: false, message: 'Évaluation introuvable.' });
    }
    await EvaluationResponse.deleteMany({ evaluationId: evaluation._id });
    await EvaluationVoter.deleteMany({ evaluationId: evaluation._id });
    await evaluation.deleteOne();
    res.status(200).json({ success: true, message: 'Évaluation supprimée.' });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/admin/evaluations/:id/results
 * Agrégation MongoDB ($unwind + $group + $avg) pour calculer la moyenne sur 5
 * de chaque critère pédagogique ainsi que la moyenne générale.
 */
export async function getEvaluationResults(req, res, next) {
  try {
    const evaluation = await Evaluation.findById(req.params.id).lean();
    if (!evaluation) {
      return res.status(404).json({ success: false, message: 'Évaluation introuvable.' });
    }

    const evalObjId = new mongoose.Types.ObjectId(evaluation._id);

    const [statsCriteres, reponses, nbReponses] = await Promise.all([
      EvaluationResponse.aggregate([
        { $match: { evaluationId: evalObjId } },
        { $unwind: '$notes' },
        {
          $group: {
            _id: '$notes.critere',
            moyenne: { $avg: '$notes.note' },
            totalNotes: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            critere: '$_id',
            moyenne: { $round: ['$moyenne', 2] },
            totalNotes: 1,
          },
        },
      ]),
      EvaluationResponse.find({ evaluationId: evalObjId, commentaire: { $ne: '' } })
        .select('commentaire createdAt')
        .sort({ createdAt: -1 })
        .limit(30)
        .lean(),
      EvaluationVoter.countDocuments({ evaluationId: evalObjId }),
    ]);

    const moyenneGenerale =
      statsCriteres.length > 0
        ? Math.round(
            (statsCriteres.reduce((sum, c) => sum + c.moyenne, 0) / statsCriteres.length) * 100
          ) / 100
        : 0;

    res.status(200).json({
      success: true,
      evaluation,
      nbReponses,
      moyenneGenerale,
      criteres: statsCriteres,
      commentaires: reponses,
    });
  } catch (error) {
    next(error);
  }
}

/* ==================== ROUTES ÉTUDIANT ==================== */

export async function listStudentEvaluations(req, res, next) {
  try {
    const evaluations = await Evaluation.find({ statut: 'ouvert' }).sort({ createdAt: -1 }).lean();
    const eligibles = evaluations.filter((ev) => estEligible(ev, req.user));

    const dejaEvalues = await EvaluationVoter.find({
      userId: req.user._id,
      evaluationId: { $in: eligibles.map((e) => e._id) },
    }).lean();

    const dejaSet = new Set(dejaEvalues.map((v) => v.evaluationId.toString()));

    res.status(200).json({
      success: true,
      evaluations: eligibles.map((ev) => ({
        ...ev,
        aDejaEvalue: dejaSet.has(ev._id.toString()),
      })),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/evaluations/:id/submit
 * Enregistre une évaluation anonyme (notes de 1 à 5) avec protection anti-doublon.
 */
export async function submitEvaluation(req, res, next) {
  try {
    const evaluation = await Evaluation.findById(req.params.id);
    if (!evaluation || evaluation.statut !== 'ouvert') {
      return res.status(404).json({
        success: false,
        message: 'Évaluation introuvable ou clôturée.',
      });
    }

    if (!estEligible(evaluation, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Vous n\'êtes pas éligible pour cette évaluation.',
      });
    }

    let voter;
    try {
      voter = await EvaluationVoter.create({
        evaluationId: evaluation._id,
        userId: req.user._id,
      });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({
          success: false,
          message: 'Vous avez déjà soumis votre évaluation pour ce module.',
        });
      }
      throw err;
    }

    try {
      await EvaluationResponse.create({
        evaluationId: evaluation._id,
        notes: req.body.notes,
        commentaire: req.body.commentaire || '',
      });
    } catch (respError) {
      await EvaluationVoter.deleteOne({ _id: voter._id });
      throw respError;
    }

    res.status(201).json({
      success: true,
      message: 'Merci ! Votre évaluation pédagogique anonyme a été enregistrée.',
    });
  } catch (error) {
    next(error);
  }
}
