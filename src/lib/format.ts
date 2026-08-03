/**
 * Formatage des nombres et montants + utilitaires CSV.
 */

const numberFormatter = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

/** Montant formaté en français : "25 000 FCFA". Tolère NaN/null → "0 FCFA". */
export function formatMontant(amount: number | null | undefined): string {
  const safe = typeof amount === 'number' && isFinite(amount) ? amount : 0;
  return `${numberFormatter.format(safe)} FCFA`;
}

/** Nombre nu formaté en français : "25 000". */
export function formatNombre(n: number | null | undefined): string {
  const safe = typeof n === 'number' && isFinite(n) ? n : 0;
  return numberFormatter.format(safe);
}

/**
 * Échappe une cellule CSV (séparateur ";") :
 * - guillemets internes doublés, cellule entourée de guillemets
 * - préfixe "'" si la valeur commence par = + - @ (protection injection de formules Excel)
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  let s = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

/** Construit une ligne CSV à partir de valeurs brutes. */
export function csvRow(cells: Array<string | number | null | undefined>): string {
  return cells.map(escapeCsvCell).join(';') + '\n';
}

/**
 * Parse un montant saisi en français ("12,5" ou "12.5" ou "25 000").
 * Retourne null si non numérique. Rejette les formats ambigus (ex: "10abc").
 */
export function parseMontant(input: string): number | null {
  if (!input) return null;
  const cleaned = input.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const value = parseFloat(cleaned);
  return isFinite(value) ? value : null;
}

/** Télécharge un contenu texte en fichier (CSV, JSON...) et libère l'URL objet. */
export function downloadTextFile(content: string, filename: string, mimeType: string, withBom = false) {
  const blob = new Blob([withBom ? '﻿' + content : content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Compatibilité ascendante : ancien point d'entrée CSV (BOM inclus pour Excel). */
export function downloadCSV(content: string, filename: string) {
  downloadTextFile(content, filename, 'text/csv;charset=utf-8;', true);
}
