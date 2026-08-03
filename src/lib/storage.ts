import { AppData } from '../types';
import {
  DEFAULT_FIDELES,
  DEFAULT_OFFRANDES,
  DEFAULT_GROUPES,
  DEFAULT_SAINTE_CENE,
  DEFAULT_PARAMETRES,
  DEFAULT_COMPTEURS,
} from './initialData';
import { SCHEMA_VERSION, validateAppData } from './schemas';

/**
 * Couche de persistance localStorage — point d'entrée unique.
 *
 * Garanties :
 * - Les données chargées sont TOUJOURS validées/migrées (jamais de JSON aveugle).
 * - Une donnée corrompue n'est jamais perdue : elle est déplacée dans une clé
 *   de secours avant réinitialisation.
 * - La sauvegarde est atomique (un seul document JSON versionné).
 */

export const STORAGE_KEY = 'appData';
export const CORRUPT_BACKUP_KEY = 'appData_corrompue_backup';
export const SESSION_KEY = 'fidelite_isLoggedIn';

export interface LoadResult {
  data: AppData;
  /** Vrai si les données stockées ont été migrées depuis un ancien schéma. */
  migrated: boolean;
  /** Vrai si les données stockées étaient irrécupérables (remplacées par les défauts). */
  hadCorruption: boolean;
  warnings: string[];
}

export function getDefaultData(): AppData {
  return {
    fideles: DEFAULT_FIDELES,
    offrandes: DEFAULT_OFFRANDES,
    groupes: DEFAULT_GROUPES,
    sainteCene: DEFAULT_SAINTE_CENE,
    parametres: DEFAULT_PARAMETRES,
    counters: DEFAULT_COMPTEURS,
  };
}

/** Charge, migre et valide les données persistées. */
export function loadAppData(): LoadResult {
  const result: LoadResult = { data: getDefaultData(), migrated: false, hadCorruption: false, warnings: [] };
  if (typeof window === 'undefined') return result;

  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch (e) {
    console.error('[storage] Accès localStorage impossible:', e);
    return result;
  }
  if (!raw) return result;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    console.error('[storage] JSON corrompu — sauvegarde déplacée vers la clé de secours.');
    safeSet(CORRUPT_BACKUP_KEY, raw);
    result.hadCorruption = true;
    return result;
  }

  // Déballage du format { version, data } persisté actuel
  const unwrapped = (parsed && typeof parsed === 'object' && !Array.isArray(parsed)
    && 'fideles' in (parsed as Record<string, unknown>))
    ? parsed
    : (parsed as Record<string, unknown>)?.data ?? parsed;

  const validation = validateAppData(unwrapped);
  if (!validation.ok) {
    console.error('[storage] Données persistées invalides:', validation.errors.join('\n'));
    safeSet(CORRUPT_BACKUP_KEY, raw);
    result.hadCorruption = true;
    return result;
  }

  result.data = validation.data;
  result.warnings = validation.warnings;

  // Si le format stocké diffère du format courant (pas d'en-tête de version) → migration
  const stored = parsed as Record<string, unknown>;
  if (stored?.version !== SCHEMA_VERSION) {
    result.migrated = true;
    saveAppData(validation.data);
  }

  return result;
}

/** Persiste l'intégralité des données (écriture atomique versionnée). */
export function saveAppData(data: AppData): boolean {
  if (typeof window === 'undefined') return false;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: SCHEMA_VERSION, data }));
    return true;
  } catch (e) {
    // Quota dépassé ou stockage désactivé
    console.error('[storage] Échec de sauvegarde:', e);
    return false;
  }
}

function safeSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* stockage indisponible : on ne peut rien faire de plus */
  }
}
