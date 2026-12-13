import mongoose from 'mongoose';

const evaluationSchema = new mongoose.Schema(
  {
    titre: {
      type: String,
      required: [true, 'Le titre de l\'évaluation est obligatoire'],
      trim: true,
    },
    professeur: {
      type: String,
      required: [true, 'Le nom du professeur est obligatoire'],
      trim: true,
    },
    matiere: {
      type: String,
      required: [true, 'La matière / module est obligatoire'],
      trim: true,
    },
    statut: {
      type: String,
      enum: ['brouillon', 'ouvert', 'clos'],
      default: 'brouillon',
      index: true,
    },
    eligibilite: {
      campus: { type: String, default: '' },
      filiere: { type: String, default: '' },
      classe: { type: String, default: '' },
      groupe: { type: String, default: '' },
      type: { type: String },
      valeur: { type: String },
    },
    criteres: {
      type: [String],
      default: [
        'Clarté des explications',
        'Qualité pédagogique',
        'Disponibilité et écoute',
        'Pertinence des supports et TP',
      ],
    },
  },
  {
    timestamps: true,
  }
);

const Evaluation = mongoose.model('Evaluation', evaluationSchema);
export default Evaluation;
