import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import User from '../src/models/User.js';
import Election from '../src/models/Election.js';
import Candidate from '../src/models/Candidate.js';
import Vote from '../src/models/Vote.js';
import Evaluation from '../src/models/Evaluation.js';
import AuditLog from '../src/models/AuditLog.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

/**
 * Script de seed initial (npm run seed)
 * Crée 1 administrateur et 4 étudiants (1 par campus EMSI : R, C, M, T)
 * avec mustChangePassword = true.
 */
async function seed() {
  try {
    await connectDB();

    // Nettoyage des anciens comptes de test de format obsolète s'ils existent
    await User.deleteMany({ matricule: /^EMSI2026-/ });

    const adminHash = await User.hacherMotDePasse('Admin@2026');
    const studentHash = await User.hacherMotDePasse('Emsi@2026');

    const utilisateursTest = [
      {
        matricule: 'ADMIN001',
        nom: 'BOUZIANE',
        prenom: 'Hind',
        filiere: 'ADMINISTRATION',
        classe: 'STAFF',
        groupe: '',
        passwordHash: adminHash,
        role: 'admin',
        mustChangePassword: true,
      },
      {
        matricule: 'R-2026-0001',
        nom: 'ALAMI',
        prenom: 'Youssef',
        filiere: 'IIR',
        classe: '4IIR-DDSI',
        groupe: 'G1',
        passwordHash: studentHash,
        role: 'student',
        mustChangePassword: true,
      },
      {
        matricule: 'C-2026-0001',
        nom: 'BENNANI',
        prenom: 'Salma',
        filiere: 'IIR',
        classe: '4IIR-CSR',
        groupe: 'G1',
        passwordHash: studentHash,
        role: 'student',
        mustChangePassword: true,
      },
      {
        matricule: 'M-2026-0001',
        nom: 'EL IDRISSI',
        prenom: 'Omar',
        filiere: 'IFAA',
        classe: '4IFAA',
        groupe: 'G2',
        passwordHash: studentHash,
        role: 'student',
        mustChangePassword: true,
      },
      {
        matricule: 'T-2026-0001',
        nom: 'TAZI',
        prenom: 'Kenza',
        filiere: 'GC',
        classe: '5GC',
        groupe: 'G1',
        passwordHash: studentHash,
        role: 'student',
        mustChangePassword: true,
      },
    ];

    let crees = 0;
    let existants = 0;

    for (const u of utilisateursTest) {
      const existe = await User.findOne({ matricule: u.matricule });
      if (!existe) {
        await User.create(u);
        crees++;
      } else {
        // Met à jour filiere/classe/groupe si l'utilisateur existait déjà avec l'ancien format
        existe.filiere = u.filiere;
        existe.classe = u.classe;
        existe.groupe = u.groupe;
        await existe.save();
        existants++;
      }
    }

    // Création de scrutins de démonstration si aucun scrutin réaliste n'existe encore
    const bdeExiste = await Election.findOne({
      titre: 'Élection du Bureau des Étudiants (BDE) 2026',
    });
    if (!bdeExiste) {
      const bde = await Election.create({
        titre: 'Élection du Bureau des Étudiants (BDE) 2026',
        description:
          'Scrutin général pour élire le nouveau bureau des étudiants de l\'EMSI pour l\'année universitaire 2026.',
        statut: 'ouvert',
        eligibilite: { type: 'tous', valeur: '' },
        resultsPublished: false,
      });

      await Candidate.create([
        {
          electionId: bde._id,
          nom: 'Liste EMSI Innovation',
          programme:
            'Hackathons mensuels, clubs IA & Robotique, amélioration des espaces de coworking.',
        },
        {
          electionId: bde._id,
          nom: 'Liste Campus Uni',
          programme:
            'Tournois sportifs inter-campus, journées d\'intégration et forum des stages.',
        },
        {
          electionId: bde._id,
          nom: 'Liste Ingénieurs Solidaires',
          programme:
            'Tutorat entre promotions, ateliers CV/entretiens et actions associatives.',
        },
      ]);
    }

    const iirExiste = await Election.findOne({
      titre: 'Élection du Délégué de Filière IIR',
    });
    if (!iirExiste) {
      const delegueIIR = await Election.create({
        titre: 'Élection du Délégué de Filière IIR',
        description:
          'Désignation du représentant des étudiants de la filière Ingénierie Informatique et Réseaux.',
        statut: 'clos',
        eligibilite: { type: 'filiere', valeur: 'IIR' },
        resultsPublished: true,
      });

      const [c1, c2] = await Candidate.create([
        {
          electionId: delegueIIR._id,
          nom: 'Salma BENNANI',
          programme: 'Coordination directe avec les enseignants et suivi des PFE.',
        },
        {
          electionId: delegueIIR._id,
          nom: 'Youssef ALAMI',
          programme: 'Séances de révision collaboratives et ateliers Git/Docker.',
        },
      ]);

      // Quelques bulletins anonymes de démonstration pour afficher les résultats
      await Vote.create([
        { electionId: delegueIIR._id, candidateId: c1._id },
        { electionId: delegueIIR._id, candidateId: c1._id },
        { electionId: delegueIIR._id, candidateId: c1._id },
        { electionId: delegueIIR._id, candidateId: c2._id },
        { electionId: delegueIIR._id, candidateId: c2._id },
      ]);
    }

    // Évaluations pédagogiques de démonstration
    const evalNosqlExiste = await Evaluation.findOne({
      titre: 'Évaluation pédagogique - Bases de Données NoSQL',
    });
    if (!evalNosqlExiste) {
      await Evaluation.create([
        {
          titre: 'Évaluation pédagogique - Bases de Données NoSQL',
          professeur: 'Pr. El Amrani',
          matiere: 'Bases de Données NoSQL (MongoDB)',
          statut: 'ouvert',
          eligibilite: { type: 'filiere', valeur: 'IIR' },
        },
        {
          titre: 'Évaluation pédagogique - Architecture Logicielle',
          professeur: 'Pr. Mansouri',
          matiere: 'Génie Logiciel & API REST',
          statut: 'ouvert',
          eligibilite: { type: 'tous', valeur: '' },
        },
      ]);
    }

    await AuditLog.create({
      action: 'SEED_DATABASE',
      details: { crees, existants, date: new Date() },
    });

    console.log('====================================================');
    console.log(`[SEED] Terminé : ${crees} utilisateur(s) créé(s), ${existants} déjà présent(s).`);
    console.log('[SEED] Comptes de test (mustChangePassword = true) :');
    console.log('  - Admin          : ADMIN001    | mdp = Admin@2026');
    console.log('  - Rabat (R)      : R-2026-0001 | mdp = Emsi@2026');
    console.log('  - Casa (C)       : C-2026-0001 | mdp = Emsi@2026');
    console.log('  - Marrakech (M)  : M-2026-0001 | mdp = Emsi@2026');
    console.log('  - Tanger (T)     : T-2026-0001 | mdp = Emsi@2026');
    console.log('====================================================');
  } catch (error) {
    console.error('[SEED] Erreur lors du peuplement :', error.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

seed();
