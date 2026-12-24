import mongoose from 'mongoose';
import crypto from 'crypto';

/**
 * Réponses anonymes d'évaluation pédagogique (échelles de 1 à 5).
 * Ne contient JAMAIS le userId ni createdAt, et utilise un _id aléatoire sans horodatage
 * pour empêcher tout rapprochement temporel avec evaluationvoters.
 */
const evaluationResponseSchema = new mongoose.Schema(
  {
    _id: {
      type: mongoose.Schema.Types.ObjectId,
      default: () => new mongoose.Types.ObjectId(crypto.randomBytes(12)),
    },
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
  },
  { timestamps: false }
);

const EvaluationResponse = mongoose.model('EvaluationResponse', evaluationResponseSchema);
export default EvaluationResponse;
