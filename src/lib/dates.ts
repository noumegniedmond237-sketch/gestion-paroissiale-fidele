/**
 * Utilitaires de dates — toutes les dates métier sont des chaînes ISO "YYYY-MM-DD"
 * interprétées en heure LOCALE (jamais en UTC) pour éviter les décalages d'un jour.
 */

/** Transforme "YYYY-MM-DD" en Date à minuit heure locale. Retourne null si invalide. */
export function parseLocalDate(iso: string): Date | null {
  if (!iso || typeof iso !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!match) return null;
  const y = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  const d = parseInt(match[3], 10);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const date = new Date(y, m - 1, d);
  if (isNaN(date.getTime())) return null;
  return date;
}

/** Date d'aujourd'hui au format ISO local "YYYY-MM-DD" (safe fuseau horaire). */
export function todayLocalISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Formate une date ISO en français. Date absente/invalide → '—'. */
export function formatDateFr(iso: string | null | undefined, options?: Intl.DateTimeFormatOptions): string {
  if (!iso) return '—';
  const date = parseLocalDate(iso);
  if (!date) return '—';
  return date.toLocaleDateString('fr-FR', options);
}

/** Clé de mois française courte pour les regroupements (ex: "juil. 26"). */
export function monthKeyFr(date: Date): string {
  return date.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
}

/** Nombre de mois entiers écoulés entre une date ISO et aujourd'hui. -1 si invalide. */
export function monthsSince(iso: string | null | undefined): number {
  const date = iso ? parseLocalDate(iso) : null;
  if (!date) return -1;
  const now = new Date();
  let months = (now.getFullYear() - date.getFullYear()) * 12 + (now.getMonth() - date.getMonth());
  if (now.getDate() < date.getDate()) months -= 1;
  return Math.max(0, months);
}

/** Vrai si la date ISO (locale) est strictement dans le futur. */
export function isFutureDate(iso: string): boolean {
  const date = parseLocalDate(iso);
  if (!date) return false;
  const today = parseLocalDate(todayLocalISO());
  return today !== null && date.getTime() > today.getTime();
}

/** Tri décroissant par date (les plus récentes d'abord). Copie non mutante. */
export function sortByDateDesc<T extends { date: string; id?: number }>(list: T[]): T[] {
  return [...list].sort((a, b) => {
    const cmp = b.date.localeCompare(a.date);
    if (cmp !== 0) return cmp;
    return (b.id ?? 0) - (a.id ?? 0);
  });
}

/** Vrai si iso est inclus dans la plage [from, to] (bornes ISO incluses, null = sans borne). */
export function isWithinPeriod(iso: string, from: string | null, to: string | null): boolean {
  if (!iso) return false;
  if (from && iso < from) return false;
  if (to && iso > to) return false;
  return true;
}
