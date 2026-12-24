import mongoose from 'mongoose';
import crypto from 'crypto';

/**
 * Modèle Vote (Urne électronique)
 * Contient les bulletins anonymisés.
 * 
 * RÈGLE DE SÉCURITÉ & SECRET DU VOTE :
 * - Ne contient JAMAIS le champ userId.
 * - Ne contient PAS de champ createdAt pour empêcher toute corrélation temporelle
 *   avec la collection voters.
 * - Utilise un _id aléatoire (12 octets cryptographiques) sans horodatage.
 */
const voteSchema = new mongoose.Schema(
  {
    _id: {
      type: mongoose.Schema.Types.ObjectId,
      default: () => new mongoose.Types.ObjectId(crypto.randomBytes(12)),
    },
    electionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Election',
      required: [true, 'L\'identifiant de l\'élection est obligatoire'],
      index: true,
    },
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Candidate',
      required: [true, 'L\'identifiant du candidat est obligatoire'],
      index: true,
    },
  },
  {
    timestamps: false,
  }
);

// Index composé pour optimiser les requêtes d'agrégation (décompte des voix par candidat)
voteSchema.index({ electionId: 1, candidateId: 1 });

const Vote = mongoose.model('Vote', voteSchema);
export default Vote;
