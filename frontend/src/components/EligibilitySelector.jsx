import {
  EMSI_FILIERES,
  EMSI_FILIERE_CODES,
  EMSI_GROUPES,
} from '../constants/emsiReferentiel';

const CAMPUS_LABELS = {
  R: 'Rabat',
  C: 'Casa',
  M: 'Marrakech',
  T: 'Tanger',
};

/**
 * Formate l'objet éligibilité (combiné ou ancien format) en texte lisible.
 */
export function formatEligibilite(elig) {
  if (!elig) return 'Tous les étudiants';

  if (elig.type) {
    if (elig.type === 'tous') return 'Tous les étudiants';
    return `${elig.type} : ${elig.valeur}`;
  }

  const parts = [];
  if (elig.campus) parts.push(CAMPUS_LABELS[elig.campus] || elig.campus);
  if (elig.filiere) parts.push(elig.filiere);
  if (elig.classe) parts.push(elig.classe);
  if (elig.groupe) parts.push(elig.groupe);

  return parts.length > 0 ? parts.join(' • ') : 'Tous les étudiants';
}

/**
 * Sélecteur multi-critères combinables :
 * Campus + Filière + Classe + Groupe (chaque critère laissé vide = Tous).
 */
export default function EligibilitySelector({ value, onChange }) {
  const elig = value || { campus: '', filiere: '', classe: '', groupe: '' };

  const classesDisponibles = elig.filiere
    ? EMSI_FILIERES[elig.filiere] || []
    : Object.values(EMSI_FILIERES).flat();

  const updateField = (field, newVal) => {
    const next = { ...elig, [field]: newVal };
    if (field === 'filiere' && newVal && next.classe) {
      const validClasses = EMSI_FILIERES[newVal] || [];
      if (!validClasses.includes(next.classe)) {
        next.classe = '';
      }
    }
    onChange(next);
  };

  return (
    <div className="grid grid-cols-2 gap-2">
      <select
        value={elig.campus || ''}
        onChange={(e) => updateField('campus', e.target.value)}
        className="px-2.5 py-2 rounded border border-slate-300 text-xs bg-white"
      >
        <option value="">Campus : Tous</option>
        <option value="R">R - Rabat</option>
        <option value="C">C - Casablanca</option>
        <option value="M">M - Marrakech</option>
        <option value="T">T - Tanger</option>
      </select>

      <select
        value={elig.filiere || ''}
        onChange={(e) => updateField('filiere', e.target.value)}
        className="px-2.5 py-2 rounded border border-slate-300 text-xs bg-white"
      >
        <option value="">Filière : Toutes</option>
        {EMSI_FILIERE_CODES.map((f) => (
          <option key={f} value={f}>
            {f}
          </option>
        ))}
      </select>

      <select
        value={elig.classe || ''}
        onChange={(e) => updateField('classe', e.target.value)}
        className="px-2.5 py-2 rounded border border-slate-300 text-xs bg-white"
      >
        <option value="">Classe : Toutes</option>
        {classesDisponibles.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>

      <select
        value={elig.groupe || ''}
        onChange={(e) => updateField('groupe', e.target.value)}
        className="px-2.5 py-2 rounded border border-slate-300 text-xs bg-white"
      >
        <option value="">Groupe : Tous</option>
        {EMSI_GROUPES.map((g) => (
          <option key={g} value={g}>
            {g}
          </option>
        ))}
      </select>
    </div>
  );
}
