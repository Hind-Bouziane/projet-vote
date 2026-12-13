import mongoose from 'mongoose';

/**
 * Feuille d'émargement pour les évaluations pédagogiques.
 * L'index unique composé { evaluationId: 1, userId: 1 } empêche un étudiant
 * d'évaluer deux fois le même enseignant/module.
 */
const evaluationVoterSchema = new mongoose.Schema(
  {
    evaluationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Evaluation',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: false }
);

evaluationVoterSchema.index({ evaluationId: 1, userId: 1 }, { unique: true });

const EvaluationVoter = mongoose.model('EvaluationVoter', evaluationVoterSchema);
export default EvaluationVoter;
