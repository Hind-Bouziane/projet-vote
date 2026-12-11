import mongoose from 'mongoose';

const electionSchema = new mongoose.Schema(
  {
    titre: {
      type: String,
      required: [true, 'Le titre du scrutin est obligatoire'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    dateDebut: {
      type: Date,
      default: Date.now,
    },
    dateFin: {
      type: Date,
    },
    statut: {
      type: String,
      enum: ['brouillon', 'ouvert', 'clos'],
      default: 'brouillon',
      index: true, // Index simple pour filtrer rapidement dans Compass
    },
    eligibilite: {
      campus: { type: String, default: '' },
      filiere: { type: String, default: '' },
      classe: { type: String, default: '' },
      groupe: { type: String, default: '' },
      type: { type: String },
      valeur: { type: String },
    },
    resultsPublished: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const Election = mongoose.model('Election', electionSchema);
export default Election;
