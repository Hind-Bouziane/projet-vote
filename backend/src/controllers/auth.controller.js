import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';

const getJwtSecret = () =>
  process.env.JWT_SECRET || 'super_secret_jwt_key_emsi_2026_change_in_production';

const getCookieOptions = () => ({
  httpOnly: true, // Inaccessible en JavaScript côté navigateur (protection XSS)
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
  maxAge: 24 * 60 * 60 * 1000, // 24 heures
});

/**
 * POST /api/auth/login
 * Authentifie un étudiant ou un administrateur par matricule + mot de passe.
 */
export async function login(req, res, next) {
  try {
    const { matricule, password } = req.body;
    const matriculeNormalise = matricule.trim().toUpperCase();

    const user = await User.findOne({ matricule: matriculeNormalise });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Matricule ou mot de passe incorrect.',
      });
    }

    const motDePasseValide = await user.verifierMotDePasse(password);
    if (!motDePasseValide) {
      return res.status(401).json({
        success: false,
        message: 'Matricule ou mot de passe incorrect.',
      });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role, matricule: user.matricule },
      getJwtSecret(),
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    await AuditLog.create({
      action: 'LOGIN',
      auteur: user._id,
      details: { matricule: user.matricule, role: user.role },
    });

    res.cookie('token', token, getCookieOptions());

    res.status(200).json({
      success: true,
      message: 'Connexion réussie.',
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/logout
 * Déconnecte l'utilisateur en supprimant le cookie httpOnly.
 */
export async function logout(req, res) {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
  });

  res.status(200).json({
    success: true,
    message: 'Déconnexion réussie.',
  });
}

/**
 * GET /api/auth/me
 * Retourne les informations de l'utilisateur actuellement connecté.
 */
export async function getMe(req, res) {
  res.status(200).json({
    success: true,
    user: req.user,
  });
}

/**
 * PATCH /api/auth/change-password
 * Permet de modifier son mot de passe et passe mustChangePassword à false.
 */
export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur introuvable.',
      });
    }

    const ancienValide = await user.verifierMotDePasse(currentPassword);
    if (!ancienValide) {
      return res.status(400).json({
        success: false,
        message: 'Le mot de passe actuel est incorrect.',
      });
    }

    user.passwordHash = await User.hacherMotDePasse(newPassword);
    user.mustChangePassword = false;
    await user.save();

    await AuditLog.create({
      action: 'CHANGE_PASSWORD',
      auteur: user._id,
      details: { matricule: user.matricule },
    });

    res.status(200).json({
      success: true,
      message: 'Mot de passe modifié avec succès.',
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
}
