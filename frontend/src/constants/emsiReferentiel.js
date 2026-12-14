/**
 * Référentiel officiel des filières et classes/options EMSI.
 */
export const EMSI_FILIERES = {
  AP: ['1AP', '2AP'],
  GC: ['1GC', '2GC', '3GC', '4GC', '5GC'],
  IFAA: ['1IFAA', '2IFAA', '3IFAA', '4IFAA', '5IFAA'],
  IIR: [
    '3IIR',
    '4IIR-DDSI',
    '4IIR-CSR',
    '4IIR-IASD',
    '5IIR-DDSI',
    '5IIR-CSR',
    '5IIR-IASD',
  ],
  IAII: ['3IAII', '4IAII', '5IAII'],
  GESI: ['3GESI', '4GESI', '5GESI'],
  GI: ['3GI', '4GI', '5GI'],
  GF: ['3GF', '4GF-AF', '4GF-ICF', '5GF-AF', '5GF-ICF'],
};

export const EMSI_FILIERE_CODES = Object.keys(EMSI_FILIERES);

export const EMSI_GROUPES = ['G1', 'G2', 'G3', 'G4', 'G5', 'G6'];
