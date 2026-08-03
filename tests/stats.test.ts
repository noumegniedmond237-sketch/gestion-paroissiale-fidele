import { describe, it, expect } from 'vitest';
import {
  computeDemographie,
  computeAdjustedPercents,
  computeSumsByType,
  countUniqueCommuniants,
  computePresenceStats,
  findAbsentsProlonges,
} from '../src/lib/stats';
import { Fidele, SainteCene, Offrande } from '../src/types';

const makeFidele = (over: Partial<Fidele>): Fidele => ({
  id: 1, matricule: 'FID1', nom: 'A', prenom: 'B', dateNaissance: '1980-01-01',
  telephone: '', quartier: '', sexe: 'M', qualite: 'fidele', ...over,
});

describe('computeDemographie — buckets exclusifs (H + F + Enfants = total)', () => {
  it('ne double-compte jamais un enfant', () => {
    const fideles: Fidele[] = [
      makeFidele({ id: 1, sexe: 'M', dateNaissance: '1980-01-01' }), // homme adulte
      makeFidele({ id: 2, sexe: 'F', dateNaissance: '1985-01-01' }), // femme adulte
      makeFidele({ id: 3, sexe: 'M', dateNaissance: '2019-01-01' }), // garçon 7 ans
      makeFidele({ id: 4, sexe: 'F', qualite: 'enfant', dateNaissance: '' }), // enfant sans date
    ];
    const d = computeDemographie(fideles);
    expect(d.total).toBe(4);
    expect(d.hommes).toBe(1);
    expect(d.femmes).toBe(1);
    expect(d.enfants).toBe(2);
    expect(d.hommes + d.femmes + d.enfants).toBe(d.total);
  });
});

describe('computeAdjustedPercents — somme exactement 100,0', () => {
  it('les parts sont sommables dans un document officiel', () => {
    const sums = { travaux: 333, recoltes: 333, don: 334 };
    const pct = computeAdjustedPercents(sums);
    const total = Object.values(pct).reduce((a, b) => a + parseFloat(b), 0);
    expect(Math.round(total * 10) / 10).toBe(100);
  });
  it('total nul → 0.0 partout', () => {
    const pct = computeAdjustedPercents({ travaux: 0, don: 0 });
    expect(pct.travaux).toBe('0.0');
  });
});

describe('computeSumsByType — types inconnus vers "autres", jamais vers "travaux"', () => {
  it('classe proprement', () => {
    const offrandes: Offrande[] = [
      { id: 1, type: 'travaux', montant: 100, fideleId: null, donateurNom: null, date: '2026-01-01' },
      { id: 2, type: 'travaux', montant: 50, fideleId: null, donateurNom: null, date: '2026-01-02' },
      { id: 3, type: 'inconnu', montant: 7, fideleId: null, donateurNom: null, date: '2026-01-03' } as unknown as Offrande,
    ];
    const sums = computeSumsByType(offrandes);
    expect(sums.travaux).toBe(150);
    expect(sums.autres).toBe(7);
  });
});

describe('countUniqueCommuniants — déduplication par identité', () => {
  it('un même fidèle à 2 célébrations ne compte qu\'une fois', () => {
    const sc: SainteCene[] = [
      { id: 1, date: '2026-06-01', participants: [{ fideleId: 1, nom: 'Dupont', prenom: 'Jean', matricule: 'FID1' }] },
      { id: 2, date: '2026-07-01', participants: [
        { fideleId: 1, nom: 'Dupont', prenom: 'Jean', matricule: 'FID1' },
        { fideleId: 2, nom: 'Martin', prenom: 'Marie', matricule: 'FID2' },
      ]},
    ];
    expect(countUniqueCommuniants(sc)).toBe(2);
  });
  it('distinque deux anonymes archivés par leur nom', () => {
    const sc: SainteCene[] = [
      { id: 1, date: '2026-06-01', participants: [
        { fideleId: null, nom: 'Ancien A', prenom: '', matricule: '' },
        { fideleId: null, nom: 'Ancien B', prenom: '', matricule: '' },
      ]},
    ];
    expect(countUniqueCommuniants(sc)).toBe(2);
  });
});

describe('computePresenceStats & findAbsentsProlonges', () => {
  const fideles = [makeFidele({ id: 1 }), makeFidele({ id: 2 })];
  const sc: SainteCene[] = [
    { id: 1, date: '2020-01-05', participants: [{ fideleId: 1, nom: 'A', prenom: 'B', matricule: 'FID1' }] },
  ];

  it('communions comptées + dernière date détectée', () => {
    const stats = computePresenceStats(fideles, sc);
    const s1 = stats.find((s) => s.fidele.id === 1)!;
    const s2 = stats.find((s) => s.fidele.id === 2)!;
    expect(s1.communions).toBe(1);
    expect(s1.derniereCommunion).toBe('2020-01-05');
    expect(s2.communions).toBe(0);
    expect(s2.derniereCommunion).toBeNull();
  });

  it('période restrictive : une célébration hors plage ne compte pas', () => {
    const stats = computePresenceStats(fideles, sc, '2026-01-01', '2026-12-31');
    expect(stats.find((s) => s.fidele.id === 1)!.communions).toBe(0);
    // mais la dernière communion globale reste connue
    expect(stats.find((s) => s.fidele.id === 1)!.derniereCommunion).toBe('2020-01-05');
  });

  it('absents prolongés : "jamais" et vieux absents remontent', () => {
    const absents = findAbsentsProlonges(computePresenceStats(fideles, sc), 3);
    expect(absents.map((a) => a.fidele.id)).toEqual([2, 1]); // jamais (9999) avant 6 ans
  });
});
