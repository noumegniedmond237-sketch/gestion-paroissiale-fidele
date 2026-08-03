import { describe, it, expect } from 'vitest';
import { parseLocalDate, formatDateFr, sortByDateDesc, isFutureDate, monthsSince, todayLocalISO } from '../src/lib/dates';

describe('parseLocalDate', () => {
  it('interprète une date ISO à minuit HEURE LOCALE (pas de décalage UTC)', () => {
    const d = parseLocalDate('2026-07-01');
    expect(d).not.toBeNull();
    expect(d!.getFullYear()).toBe(2026);
    expect(d!.getMonth()).toBe(6); // juillet = index 6
    expect(d!.getDate()).toBe(1);
  });

  it('rejette les dates invalides sans lever d\'exception', () => {
    expect(parseLocalDate('')).toBeNull();
    expect(parseLocalDate('not-a-date')).toBeNull();
    expect(parseLocalDate('2026-13-45')).toBeNull();
  });
});

describe('formatDateFr', () => {
  it('formate une date française lisible', () => {
    expect(formatDateFr('2026-07-31')).toBe('31/07/2026');
  });
  it('renvoie un tiret pour date absente ou invalide (jamais "Invalid Date")', () => {
    expect(formatDateFr('')).toBe('—');
    expect(formatDateFr(null)).toBe('—');
    expect(formatDateFr('garbage')).toBe('—');
  });
});

describe('sortByDateDesc', () => {
  it('trie par date réelle décroissante (robuste à la saisie différée)', () => {
    const list = [
      { id: 1, date: '2026-07-20' },
      { id: 2, date: '2026-01-05' }, // saisi tard mais daté ancien
      { id: 3, date: '2026-07-31' },
    ];
    const sorted = sortByDateDesc(list);
    expect(sorted.map((x) => x.id)).toEqual([3, 1, 2]);
  });
  it('départage les égalités par id décroissant', () => {
    const list = [
      { id: 1, date: '2026-07-20' },
      { id: 2, date: '2026-07-20' },
    ];
    expect(sortByDateDesc(list).map((x) => x.id)).toEqual([2, 1]);
  });
});

describe('isFutureDate / todayLocalISO', () => {
  it('une date très lointaine est future', () => {
    expect(isFutureDate('2999-01-01')).toBe(true);
  });
  it('today est ISO YYYY-MM-DD local', () => {
    expect(todayLocalISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('monthsSince', () => {
  it('compte les mois écoulés depuis une date ancienne', () => {
    expect(monthsSince('2000-01-01')).toBeGreaterThan(300);
  });
  it('renvoie -1 pour une date invalide', () => {
    expect(monthsSince(null)).toBe(-1);
  });
});
