import { Fidele, Offrande, SainteCene } from '../types';
import { calculateAge } from './initialData';
import { monthsSince, parseLocalDate } from './dates';

/**
 * Fonctions de statistiques pures (testables) — démographie, finances, présence.
 */

export interface Demographie {
  total: number;
  hommes: number;
  femmes: number;
  enfants: number;
}

/**
 * Buckets EXCLUSIFS : un enfant (< 18 ans ou qualité 'enfant') n'est compté
 * ni dans les hommes ni dans les femmes → hommes + femmes + enfants = total.
 */
export function computeDemographie(fideles: Fidele[]): Demographie {
  let hommes = 0;
  let femmes = 0;
  let enfants = 0;

  fideles.forEach((f) => {
    const age = calculateAge(f.dateNaissance);
    const isEnfant = f.qualite === 'enfant' || (age !== null && age < 18);
    if (isEnfant) enfants++;
    else if (f.sexe === 'M') hommes++;
    else femmes++;
  });

  return { total: fideles.length, hommes, femmes, enfants };
}

/**
 * Répartition des pourcentages avec ajustement "largest remainder" :
 * la somme affichée est TOUJOURS exactement 100,0 (document officiel).
 * Retourne une map clé → pourcentage formaté à 1 décimale.
 */
export function computeAdjustedPercents(sums: Record<string, number>): Record<string, string> {
  const total = Object.values(sums).reduce((a, b) => a + b, 0);
  const keys = Object.keys(sums);
  if (total <= 0) {
    return Object.fromEntries(keys.map((k) => [k, '0.0']));
  }

  const raw = keys.map((k) => ({ key: k, exact: (sums[k] / total) * 100 }));
  const floors = raw.map((r) => ({ ...r, floor: Math.floor(r.exact * 10) / 10 }));
  let remainder = Math.round((100 - floors.reduce((a, f) => a + f.floor, 0)) * 10); // dixièmes manquants

  // Distribue les dixièmes manquants aux plus grands restes
  floors
    .slice()
    .sort((a, b) => (b.exact - b.floor) - (a.exact - a.floor))
    .forEach((f) => {
      if (remainder <= 0) return;
      const target = floors.find((x) => x.key === f.key)!;
      target.floor = Math.round((target.floor + 0.1) * 10) / 10;
      remainder--;
    });

  return Object.fromEntries(floors.map((f) => [f.key, f.floor.toFixed(1)]));
}

/** Sommes par type d'offrande. Les types inconnus vont dans "autres" (jamais forcés en "travaux"). */
export function computeSumsByType(offrandes: Offrande[]): Record<string, number> {
  const sums: Record<string, number> = {
    travaux: 0,
    recoltes: 0,
    saintecene: 0,
    dime: 0,
    don: 0,
    autres: 0,
  };
  offrandes.forEach((o) => {
    const key = o.type in sums ? o.type : 'autres';
    sums[key] += o.montant;
  });
  return sums;
}

/** Nombre de communiants UNIQUES (par identité snapshot, pas par cumul de présences). */
export function countUniqueCommuniants(sainteCene: SainteCene[]): number {
  const keys = new Set<string>();
  sainteCene.forEach((sc) => {
    sc.participants.forEach((p) => {
      keys.add(p.fideleId !== null ? `id:${p.fideleId}` : `nom:${p.nom}|${p.prenom}`);
    });
  });
  return keys.size;
}

export interface PresenceFidele {
  fidele: Fidele;
  communions: number;
  derniereCommunion: string | null; // ISO
  moisDepuisDerniere: number | null; // null = jamais communié
}

/**
 * Statistiques de présence individuelle à la Sainte Cène.
 * - `communions` est limité à la période (si bornes fournies) ;
 * - `derniereCommunion`/`moisDepuisDerniere` sont calculés sur TOUT l'historique.
 */
export function computePresenceStats(
  fideles: Fidele[],
  sainteCene: SainteCene[],
  from: string | null = null,
  to: string | null = null,
): PresenceFidele[] {
  return fideles.map((fidele) => {
    let communions = 0;
    let derniere: string | null = null;

    sainteCene.forEach((sc) => {
      const participe = sc.participants.some((p) => p.fideleId === fidele.id);
      if (!participe) return;
      if (parseLocalDate(sc.date) === null) return;
      if ((!from || sc.date >= from) && (!to || sc.date <= to)) communions++;
      if (derniere === null || sc.date > derniere) derniere = sc.date;
    });

    return {
      fidele,
      communions,
      derniereCommunion: derniere,
      moisDepuisDerniere: derniere ? monthsSince(derniere) : null,
    };
  });
}

/** Filtre les présences des fidèles absents depuis au moins `seuilMois` mois (ou jamais). */
export function findAbsentsProlonges(stats: PresenceFidele[], seuilMois: number): PresenceFidele[] {
  return stats
    .filter((s) => s.moisDepuisDerniere === null || s.moisDepuisDerniere >= seuilMois)
    .sort((a, b) => (b.moisDepuisDerniere ?? 9999) - (a.moisDepuisDerniere ?? 9999));
}
