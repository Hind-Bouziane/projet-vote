import crypto from 'crypto';
import User, { MATRICULE_STUDENT_REGEX } from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import { parseStudentsCsv } from '../utils/csvParser.js';

/**
 * Génère un mot de passe initial lisible et aléatoire (ex: Emsi-A4F91B).
 */
function genererMotDePasseInitial() {
  const suffixe = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `Emsi-${suffixe}`;
}

/**
 * Génère le prochain matricule disponible pour un campus et une année donnés.
 * Exemple : si R-2026-0001 existe, retourne R-2026-0002.
 */
async function genererProchainMatricule(campus, annee) {
  const prefix = `${campus}-${annee}-`;
  const dernier = await User.findOne({ matricule: new RegExp(`^${prefix}\\d{4}$`) })
    .sort({ matricule: -1 })
    .select('matricule')
    .lean();

  let numero = 1;
  if (dernier?.matricule) {
    const parts = dernier.matricule.split('-');
    const dernierNum = parseInt(parts[2], 10);
    if (!Number.isNaN(dernierNum)) {
      numero = dernierNum + 1;
    }
  }

  return `${prefix}${String(numero).padStart(4, '0')}`;
}

/**
 * GET /api/admin/users
 * Liste les utilisateurs enregistrés (sans les passwordHash).
 */
export async function listUsers(req, res, next) {
  try {
    const users = await User.find().select('-passwordHash').sort({ createdAt: -1 });
    res.status(200).json({ success: true, users });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/admin/users
 * Crée un étudiant manuellement avec génération automatique du matricule
 * ([R|C|M|T]-AAAA-NNNN) et d'un mot de passe initial.
 */
export async function createStudent(req, res, next) {
  try {
    const { campus, annee, nom, prenom, filiere, classe, groupe } = req.body;

    const matricule = await genererProchainMatricule(campus, annee);
    const motDePasseInitial = genererMotDePasseInitial();
    const passwordHash = await User.hacherMotDePasse(motDePasseInitial);

    const student = await User.create({
      matricule,
      nom: nom.toUpperCase(),
      prenom,
      filiere: filiere.toUpperCase(),
      classe: classe.toUpperCase(),
      groupe: (groupe || '').toUpperCase(),
      passwordHash,
      role: 'student',
      mustChangePassword: true,
    });

    await AuditLog.create({
      action: 'CREATE_STUDENT',
      auteur: req.user._id,
      details: {
        matricule: student.matricule,
        filiere: student.filiere,
        classe: student.classe,
        groupe: student.groupe,
      },
    });

    res.status(201).json({
      success: true,
      message: `Étudiant ${student.matricule} créé avec succès.`,
      user: student.toJSON(),
      motDePasseInitial,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/admin/users/:id
 * Met à jour les informations académiques d'un étudiant.
 */
export async function updateUser(req, res, next) {
  try {
    const updates = {};
    if (req.body.nom !== undefined) updates.nom = req.body.nom.toUpperCase();
    if (req.body.prenom !== undefined) updates.prenom = req.body.prenom;
    if (req.body.filiere !== undefined) updates.filiere = req.body.filiere.toUpperCase();
    if (req.body.classe !== undefined) updates.classe = req.body.classe.toUpperCase();
    if (req.body.groupe !== undefined) updates.groupe = req.body.groupe.toUpperCase();

    const user = await User.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).select('-passwordHash');

    if (!user) {
      return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
    }

    res.status(200).json({
      success: true,
      message: 'Informations mises à jour.',
      user,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/admin/users/:id/reset-password
 * Réinitialise le mot de passe d'un étudiant (cas d'oubli) et force le changement
 * à sa prochaine connexion.
 */
export async function resetUserPassword(req, res, next) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
    }

    const motDePasseTemporaire = genererMotDePasseInitial();
    user.passwordHash = await User.hacherMotDePasse(motDePasseTemporaire);
    user.mustChangePassword = true;
    await user.save();

    await AuditLog.create({
      action: 'RESET_PASSWORD',
      auteur: req.user._id,
      details: { cibleMatricule: user.matricule },
    });

    res.status(200).json({
      success: true,
      message: `Mot de passe réinitialisé pour ${user.matricule}.`,
      matricule: user.matricule,
      motDePasseTemporaire,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/admin/users/:id
 * Supprime un compte étudiant.
 */
export async function deleteUser(req, res, next) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
    }
    if (user.role === 'admin') {
      return res.status(400).json({
        success: false,
        message: 'Impossible de supprimer un compte administrateur.',
      });
    }

    await user.deleteOne();

    await AuditLog.create({
      action: 'DELETE_STUDENT',
      auteur: req.user._id,
      details: { matricule: user.matricule },
    });

    res.status(200).json({ success: true, message: `Compte ${user.matricule} supprimé.` });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/admin/users/import
 * Importe une liste d'étudiants depuis un fichier CSV.
 * Colonnes : matricule, nom, prénom, filière, classe.
 * Ignore les doublons de matricule et renvoie un rapport détaillé.
 */
export async function importStudentsCsv(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Aucun fichier CSV fourni (champ attendu : "file").',
      });
    }

    const lignes = await parseStudentsCsv(req.file.buffer);
    if (lignes.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Le fichier CSV est vide ou ne contient aucune ligne valide.',
      });
    }

    const rapport = {
      totalLignes: lignes.length,
      crees: 0,
      ignores: 0,
      erreurs: 0,
      comptesCrees: [],
      matriculesIgnores: [],
      lignesEnErreur: [],
    };

    for (let index = 0; index < lignes.length; index++) {
      const ligneNumero = index + 2;
      const row = lignes[index];

      const matricule = (row.matricule || '').toUpperCase().trim();
      const nom = (row.nom || '').toUpperCase().trim();
      const prenom = (row.prenom || '').trim();
      const filiere = (row.filiere || '').toUpperCase().trim();
      const classe = (row.classe || '').toUpperCase().trim();
      const groupe = (row.groupe || '').toUpperCase().trim();

      if (!matricule || !nom || !prenom) {
        rapport.erreurs++;
        rapport.lignesEnErreur.push({
          ligne: ligneNumero,
          matricule: matricule || '(vide)',
          raison: 'Champs obligatoires manquants (matricule, nom et prénom requis).',
        });
        continue;
      }

      if (!MATRICULE_STUDENT_REGEX.test(matricule)) {
        rapport.erreurs++;
        rapport.lignesEnErreur.push({
          ligne: ligneNumero,
          matricule,
          raison: 'Format matricule invalide (attendu : R/C/M/T-AAAA-NNNN, ex: R-2026-0002).',
        });
        continue;
      }

      try {
        const motDePasseInitial = genererMotDePasseInitial();
        const passwordHash = await User.hacherMotDePasse(motDePasseInitial);

        await User.create({
          matricule,
          nom,
          prenom,
          filiere,
          classe,
          groupe,
          passwordHash,
          role: 'student',
          mustChangePassword: true,
        });

        rapport.crees++;
        rapport.comptesCrees.push({
          matricule,
          nom,
          prenom,
          filiere,
          classe,
          groupe,
          motDePasseInitial,
        });
      } catch (err) {
        if (err.code === 11000) {
          rapport.ignores++;
          rapport.matriculesIgnores.push({
            ligne: ligneNumero,
            matricule,
            raison: 'Matricule déjà existant',
          });
        } else {
          rapport.erreurs++;
          rapport.lignesEnErreur.push({
            ligne: ligneNumero,
            matricule,
            raison: err.message || 'Erreur lors de la création.',
          });
        }
      }
    }

    await AuditLog.create({
      action: 'IMPORT_CSV_USERS',
      auteur: req.user._id,
      details: {
        fichier: req.file.originalname,
        crees: rapport.crees,
        ignores: rapport.ignores,
        erreurs: rapport.erreurs,
      },
    });

    res.status(200).json({
      success: true,
      message: `Import terminé : ${rapport.crees} créé(s), ${rapport.ignores} ignoré(s), ${rapport.erreurs} erreur(s).`,
      rapport,
    });
  } catch (error) {
    next(error);
  }
}
