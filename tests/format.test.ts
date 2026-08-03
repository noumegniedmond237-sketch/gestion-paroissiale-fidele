import { describe, it, expect } from 'vitest';
import { parseMontant, escapeCsvCell, csvRow, formatMontant } from '../src/lib/format';

describe('parseMontant (format français toléré, formats ambigus rejetés)', () => {
  it('accepte les entiers et décimales à virgule ou point', () => {
    expect(parseMontant('25000')).toBe(25000);
    expect(parseMontant('12,5')).toBe(12.5);
    expect(parseMontant('12.50')).toBe(12.5);
    expect(parseMontant('25 000')).toBe(25000);
  });
  it('rejette les saisies tronquées silencieusement par l\'ancien parseFloat', () => {
    expect(parseMontant('10abc')).toBeNull();
    expect(parseMontant('abc')).toBeNull();
    expect(parseMontant('')).toBeNull();
    expect(parseMontant('-50')).toBeNull();
  });
});

describe('escapeCsvCell (protection injection de formules + guillemets)', () => {
  it('double les guillemets internes', () => {
    expect(escapeCsvCell('Il a dit "bonjour"')).toBe('"Il a dit ""bonjour"""');
  });
  it('préfixe les formules Excel dangereuses', () => {
    expect(escapeCsvCell('=cmd|"/c calc"!A1')).toBe('"\'=cmd|""/c calc""!A1"');
    expect(escapeCsvCell('+1234')).toBe('"\'+1234"');
  });
  it('tolère les valeurs nulles', () => {
    expect(escapeCsvCell(null)).toBe('""');
    expect(csvRow(['a', 1, null])).toBe('"a";"1";""\n');
  });
});

describe('formatMontant', () => {
  it('formate en français avec séparateur de milliers et suffixe FCFA', () => {
    const formatted = formatMontant(25000).replace(/[  ]/g, ' ');
    expect(formatted).toBe('25 000 FCFA');
  });
  it('tolère NaN/null sans produire "NaN FCFA"', () => {
    expect(formatMontant(NaN)).toBe('0 FCFA');
    expect(formatMontant(null)).toBe('0 FCFA');
  });
});
