import { Readable } from 'stream';
import csvParser from 'csv-parser';

/**
 * Normalise un nom de colonne CSV (supprime accents, espaces et met en minuscules).
 * Ex: "Prénom" -> "prenom", "Filière" -> "filiere".
 */
function normaliserEntete(header) {
  return header
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Détecte automatiquement le séparateur (, ou ;) sur la première ligne du CSV.
 */
function detecterSeparateur(buffer) {
  const premiereLigne = buffer.toString('utf8').split(/\r?\n/)[0] || '';
  const nbPointVirgule = (premiereLigne.match(/;/g) || []).length;
  const nbVirgule = (premiereLigne.match(/,/g) || []).length;
  return nbPointVirgule > nbVirgule ? ';' : ',';
}

/**
 * Parse un buffer CSV en tableau d'objets normalisés.
 */
export function parseStudentsCsv(buffer) {
  return new Promise((resolve, reject) => {
    const lignes = [];
    const separator = detecterSeparateur(buffer);

    Readable.from(buffer)
      .pipe(
        csvParser({
          separator,
          mapHeaders: ({ header }) => normaliserEntete(header),
          mapValues: ({ value }) => (typeof value === 'string' ? value.trim() : value),
        })
      )
      .on('data', (row) => lignes.push(row))
      .on('end', () => resolve(lignes))
      .on('error', (err) => reject(err));
  });
}
