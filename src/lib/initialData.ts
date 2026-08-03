import { Fidele, Offrande, Groupe, SainteCene, Parametres, AppCounters } from '../types';

/**
 * Données de démonstration (schéma v3).
 * Les snapshots d'identité sont cohérents avec les fidèles par défaut.
 */

export const DEFAULT_FIDELES: Fidele[] = [
  { id: 1, nom: "Dupont", prenom: "Jean", dateNaissance: "1980-05-15", telephone: "+237612345678", quartier: "Bastos", matricule: "FID24010001", sexe: "M", qualite: "pasteur" },
  { id: 2, nom: "Martin", prenom: "Marie", dateNaissance: "1985-08-22", telephone: "+237698765432", quartier: "Oman", matricule: "FID24010002", sexe: "F", qualite: "conseiller" },
  { id: 3, nom: "Petit", prenom: "Pierre", dateNaissance: "2012-03-10", telephone: "+237655443322", quartier: "Biyem-Assi", matricule: "FID24010003", sexe: "M", qualite: "enfant" },
  { id: 4, nom: "Nganga", prenom: "Joseph", dateNaissance: "1972-11-04", telephone: "+237677112233", quartier: "Nlongkak", matricule: "FID24010004", sexe: "M", qualite: "ancien" },
  { id: 5, nom: "Etoa", prenom: "Chantal", dateNaissance: "1992-04-18", telephone: "+237699887766", quartier: "Mvan", matricule: "FID24010005", sexe: "F", qualite: "fidele" }
];

export const DEFAULT_OFFRANDES: Offrande[] = [
  { id: 1, type: "travaux", montant: 50000, fideleId: 1, donateurNom: "Dupont Jean", date: "2026-06-15", note: "Soutien rénovation toit" },
  { id: 2, type: "recoltes", montant: 25000, fideleId: 2, donateurNom: "Martin Marie", date: "2026-06-20", note: "Moisson annuelle" },
  { id: 3, type: "saintecene", montant: 15000, fideleId: 1, donateurNom: "Dupont Jean", date: "2026-07-02", note: "Culte Sainte Cène" },
  { id: 4, type: "dime", montant: 40000, fideleId: 4, donateurNom: "Nganga Joseph", date: "2026-07-10", note: "Dîme mensuelle" },
  { id: 5, type: "don", montant: 10000, fideleId: 5, donateurNom: "Etoa Chantal", date: "2026-07-18", note: "Don d'action de grâce" }
];

export const DEFAULT_GROUPES: Groupe[] = [
  { id: 1, nom: "Groupe de jeunesse", description: "Pour les jeunes de la paroisse", horaire: "Samedi 16h00", membres: [3, 5] },
  { id: 2, nom: "Cœur d'amour", description: "Groupe d'entraide et de solidarité", horaire: "Mardi 17h30", membres: [2, 5] },
  { id: 3, nom: "Chorale HOSANA", description: "Chants religieux pour le culte principal", horaire: "Jeudi & Samedi 18h", membres: [1, 2, 4] },
  { id: 4, nom: "Jérusalem", description: "Étude biblique et approfondissement de la foi", horaire: "Mercredi 18h", membres: [1, 4] },
  { id: 5, nom: "Femme No2", description: "Groupe des femmes chrétiennes actives", horaire: "Dimanche après culte", membres: [2, 5] },
  { id: 6, nom: "Mouvement UFC", description: "Union des fidèles pour la charité", horaire: "1er Samedi du mois", membres: [4] },
  { id: 7, nom: "Mouvement UCJG", description: "Union chrétienne des jeunes gens", horaire: "Vendredi 17h", membres: [3] },
  { id: 8, nom: "Culte d'enfant", description: "Enseignements et activités pour enfants", horaire: "Dimanche 08h30", membres: [3] }
];

export const DEFAULT_SAINTE_CENE: SainteCene[] = [
  {
    id: 1,
    date: "2026-07-05",
    celebrant: "Rév. Jean Dupont",
    participants: [
      { fideleId: 1, nom: "Dupont", prenom: "Jean", matricule: "FID24010001" },
      { fideleId: 2, nom: "Martin", prenom: "Marie", matricule: "FID24010002" },
      { fideleId: 4, nom: "Nganga", prenom: "Joseph", matricule: "FID24010004" },
      { fideleId: 5, nom: "Etoa", prenom: "Chantal", matricule: "FID24010005" }
    ]
  }
];

export const DEFAULT_PARAMETRES: Parametres = {
  paroisseNom: "Paroisse Fidélité"
};

/** Compteurs initiaux : ids utilisés par les données de démo + 1. */
export const DEFAULT_COMPTEURS: AppCounters = {
  fidele: 6,
  offrande: 6,
  groupe: 9,
  sainteCene: 2
};

/** Calcule le compteur de départ (max id + 1, min 1) d'une collection. */
export function seedCounter<T extends { id: number }>(items: T[]): number {
  return items.length > 0 ? Math.max(...items.map((i) => i.id)) + 1 : 1;
}

/** Calcule l'âge (en années révolues) depuis une date "YYYY-MM-DD". Invalide/vide → null. */
export function calculateAge(dateString: string): number | null {
  if (!dateString) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateString.trim());
  if (!match) return null;
  const birth = new Date(parseInt(match[1], 10), parseInt(match[2], 10) - 1, parseInt(match[3], 10));
  if (isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 0 ? age : null;
}

/**
 * Matricule dérivé de l'identifiant unique (jamais réutilisé, même après suppression).
 * → collisions de matricules impossibles par construction.
 * Format : FID + année(2) + mois(2) + id(4 chiffres, zéro-complété).
 */
export function generateMatricule(fideleId: number): string {
  const date = new Date();
  const year = date.getFullYear().toString().substring(2);
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  return `FID${year}${month}${fideleId.toString().padStart(4, "0")}`;
}

/** Normalise le nom d'un quartier pour éviter les doublons de casse ("bastos" vs "Bastos"). */
export function normalizeQuartier(quartier: string): string {
  const trimmed = quartier.trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}
