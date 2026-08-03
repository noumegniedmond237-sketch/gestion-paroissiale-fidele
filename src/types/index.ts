/**
 * Modèles de données de l'application (schéma v3).
 *
 * Principes d'intégrité référentielle :
 * - Les registres historiques (offrandes, Sainte Cène) stockent des SNAPSHOTS
 *   d'identité (nom/prénom/matricule) et non de simples références volatiles :
 *   la suppression ultérieure d'un fidèle ne corrompt plus les archives.
 * - Les identifiants numériques sont uniques et jamais réutilisés (max+1),
 *   ce qui garantit l'unicité des matricules dérivés.
 */

export type QualiteFidele = 'pasteur' | 'conseiller' | 'ancien' | 'fidele' | 'enfant';

export type TypeOffrande = 'travaux' | 'recoltes' | 'saintecene' | 'dime' | 'don';

export interface Fidele {
  id: number;
  matricule: string;
  nom: string;
  prenom: string;
  dateNaissance: string; // "YYYY-MM-DD" ou '' si inconnu
  telephone: string;
  quartier: string;
  sexe: 'M' | 'F';
  qualite: QualiteFidele;
}

export interface Offrande {
  id: number;
  type: TypeOffrande;
  montant: number;
  /** null = donateur anonyme / culte général */
  fideleId: number | null;
  /** Snapshot du nom du donateur au moment de l'enregistrement (survit à la suppression du fidèle). */
  donateurNom: string | null;
  date: string; // "YYYY-MM-DD"
  note?: string;
}

export interface Groupe {
  id: number;
  nom: string;
  description: string;
  horaire?: string;
  membres: number[]; // IDs de fidèles actifs (purgés à la suppression d'un fidèle)
}

/** Snapshot d'identité d'un communiant au moment de la célébration. */
export interface ParticipantSnapshot {
  /** null si le fidèle a été supprimé depuis */
  fideleId: number | null;
  nom: string;
  prenom: string;
  matricule: string;
}

export interface SainteCene {
  id: number;
  date: string; // "YYYY-MM-DD"
  celebrant?: string;
  participants: ParticipantSnapshot[];
}

export interface Parametres {
  paroisseNom: string;
}

/**
 * Compteurs d'allocation d'identifiants — STRICTEMENT monotones.
 * Un identifiant alloué n'est JAMAIS réutilisé, même après suppression :
 * les matricules dérivés (aamm + id) ne peuvent donc jamais entrer en collision.
 */
export interface AppCounters {
  fidele: number;
  offrande: number;
  groupe: number;
  sainteCene: number;
}

/** Structure racine persistée dans localStorage. */
export interface AppData {
  fideles: Fidele[];
  offrandes: Offrande[];
  groupes: Groupe[];
  sainteCene: SainteCene[];
  parametres: Parametres;
  counters: AppCounters;
}

export interface AppNotification {
  message: string;
  type: 'success' | 'danger' | 'warning' | 'info';
}
