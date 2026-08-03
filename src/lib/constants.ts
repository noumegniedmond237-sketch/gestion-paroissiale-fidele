/**
 * Constantes métier centralisées — source unique de vérité pour les
 * libellés/couleurs (auparavant dupliqués dans 3 vues).
 */

export interface TypeOffrandeInfo {
  /** Libellé long pour rapports officiels */
  label: string;
  /** Libellé court pour badges/tableaux */
  short: string;
  /** Couleur hexadécimale pour graphiques */
  color: string;
}

export const TYPES_OFFRANDE: Record<string, TypeOffrandeInfo> = {
  travaux:    { label: "Travaux de construction / Rénovation", short: "Travaux Église",  color: "#3b6e36" },
  recoltes:   { label: "Fête des Récoltes & Moisson",          short: "Fête Récoltes",   color: "#d97706" },
  saintecene: { label: "Offrandes de la Sainte Cène",          short: "Sainte Cène",     color: "#be123c" },
  dime:       { label: "Dîmes Mensuelles des Paroissiens",     short: "Dîme",            color: "#0284c7" },
  don:        { label: "Dons & Actions de grâce",              short: "Don",             color: "#8b5cf6" },
  autres:     { label: "Autres / Non classé",                  short: "Autres",          color: "#64748b" },
};

export const TYPES_OFFRANDE_KEYS = ['travaux', 'recoltes', 'saintecene', 'dime', 'don'] as const;

/** Retourne les infos d'affichage d'un type d'offrande (inconnu → "autres"). */
export function getTypeOffrandeInfo(type: string): TypeOffrandeInfo {
  return TYPES_OFFRANDE[type] ?? TYPES_OFFRANDE.autres;
}

export const QUALITES_FIDELE: Record<string, string> = {
  pasteur: 'Pasteur',
  conseiller: 'Conseiller',
  ancien: "Ancien d'Église",
  fidele: 'Fidèle simple',
  enfant: 'Enfant',
};

export const QUALITES_KEYS = ['pasteur', 'conseiller', 'ancien', 'fidele', 'enfant'] as const;

export const DEFAULT_PAROISSE_NOM = 'Paroisse Fidélité';

/** Seuils (en mois) proposés pour la détection des absents prolongés à la communion. */
export const SEUILS_ABSENCE_COMMUNION = [2, 3, 6, 12] as const;
