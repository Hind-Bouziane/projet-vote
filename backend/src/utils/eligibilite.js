/**
 * Utilitaire partagé pour vérifier l'éligibilité multi-critères d'un utilisateur
 * à un scrutin ou une évaluation pédagogique.
 *
 * Supporte les combinaisons libres : campus + filiere + classe + groupe
 * (chaque champ vide signifie "Tous"), ainsi que l'ancien format { type, valeur }.
 */

export function estEligible(doc, user) {
  if (user.role === 'admin') return true;

  const elig = doc.eligibilite || {};

  // Nouveau format combinable : { campus, filiere, classe, groupe }
  const hasMultiFields =
    elig.campus !== undefined ||
    elig.filiere !== undefined ||
    elig.classe !== undefined ||
    elig.groupe !== undefined;

  if (hasMultiFields && !elig.type) {
    const campus = (elig.campus || '').trim().toUpperCase();
    const filiere = (elig.filiere || '').trim().toUpperCase();
    const classe = (elig.classe || '').trim().toUpperCase();
    const groupe = (elig.groupe || '').trim().toUpperCase();

    if (campus && !(user.matricule || '').toUpperCase().startsWith(`${campus}-`)) {
      return false;
    }
    if (filiere && (user.filiere || '').trim().toUpperCase() !== filiere) {
      return false;
    }
    if (classe && (user.classe || '').trim().toUpperCase() !== classe) {
      return false;
    }
    if (groupe && (user.groupe || '').trim().toUpperCase() !== groupe) {
      return false;
    }
    return true;
  }

  // Rétrocompatibilité avec l'ancien format { type, valeur }
  const type = elig.type || 'tous';
  const valeur = (elig.valeur || '').trim().toUpperCase();

  if (type === 'tous') return true;
  if (!valeur) return false;

  if (type === 'campus') return (user.matricule || '').toUpperCase().startsWith(`${valeur}-`);
  if (type === 'filiere') return (user.filiere || '').trim().toUpperCase() === valeur;
  if (type === 'classe') return (user.classe || '').trim().toUpperCase() === valeur;
  if (type === 'groupe') {
    if (valeur.includes('|')) {
      const [cls, grp] = valeur.split('|');
      return (
        (user.classe || '').trim().toUpperCase() === cls.trim() &&
        (user.groupe || '').trim().toUpperCase() === grp.trim()
      );
    }
    return (user.groupe || '').trim().toUpperCase() === valeur;
  }

  return false;
}

/**
 * Construit le filtre Mongoose sur la collection `users` pour compter
 * la population d'étudiants éligibles.
 */
export function buildEligibleUsersFilter(eligibilite) {
  const filter = { role: 'student' };
  const elig = eligibilite || {};

  const hasMultiFields =
    elig.campus !== undefined ||
    elig.filiere !== undefined ||
    elig.classe !== undefined ||
    elig.groupe !== undefined;

  if (hasMultiFields && !elig.type) {
    if (elig.campus) filter.matricule = new RegExp(`^${elig.campus.trim()}-`, 'i');
    if (elig.filiere) filter.filiere = new RegExp(`^${elig.filiere.trim()}$`, 'i');
    if (elig.classe) filter.classe = new RegExp(`^${elig.classe.trim()}$`, 'i');
    if (elig.groupe) filter.groupe = new RegExp(`^${elig.groupe.trim()}$`, 'i');
    return filter;
  }

  const type = elig.type || 'tous';
  const valeur = (elig.valeur || '').trim().toUpperCase();

  if (type === 'tous' || !valeur) return filter;

  if (type === 'campus') filter.matricule = new RegExp(`^${valeur}-`, 'i');
  else if (type === 'filiere') filter.filiere = new RegExp(`^${valeur}$`, 'i');
  else if (type === 'classe') filter.classe = new RegExp(`^${valeur}$`, 'i');
  else if (type === 'groupe') {
    if (valeur.includes('|')) {
      const [cls, grp] = valeur.split('|');
      filter.classe = new RegExp(`^${cls.trim()}$`, 'i');
      filter.groupe = new RegExp(`^${grp.trim()}$`, 'i');
    } else {
      filter.groupe = new RegExp(`^${valeur}$`, 'i');
    }
  }

  return filter;
}
