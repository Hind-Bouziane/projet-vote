import mongoose from 'mongoose';

/**
 * Réponses anonymes d'évaluation pédagogique (échelles de 1 à 5).
 * Ne contient JAMAIS le userId de l'étudiant pour garantir l'anonymat.
 */
const evaluationResponseSchema = new mongoose.Schema(
  {
    evaluationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Evaluation',
      required: true,
      index: true,
    },
    notes: [
      {
        critere: { type: String, required: true },
        note: { type: Number, required: true, min: 1, max: 5 },
      },
    ],
    commentaire: {
      type: String,
      trim: true,
      default: '',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: false }
);

const EvaluationResponse = mongoose.model('EvaluationResponse', evaluationResponseSchema);
export default EvaluationResponse;
