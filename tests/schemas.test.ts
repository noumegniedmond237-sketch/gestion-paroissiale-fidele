import { describe, it, expect } from 'vitest';
import { validateAppData, buildBackupPayload } from '../src/lib/schemas';
import { getDefaultData } from '../src/lib/storage';
import { generateMatricule } from '../src/lib/initialData';

describe('validateAppData — validation stricte des sauvegardes', () => {
  it('accepte les données par défaut', () => {
    const result = validateAppData(buildBackupPayload(getDefaultData()));
    expect(result.ok).toBe(true);
  });

  it('rejette un montant en string (anciennement → NaN partout)', () => {
    const data = getDefaultData();
    const corrupt = { ...data, offrandes: [{ ...data.offrandes[0], montant: '25000' }] };
    const result = validateAppData(corrupt);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.join(' ')).toContain('montant');
    }
  });

  it('rejette une structure sans les listes requises', () => {
    expect(validateAppData({ hello: 'world' }).ok).toBe(false);
    expect(validateAppData(null).ok).toBe(false);
  });

  it('rejette un type d\'offrande inconnu au lieu de le classer silencieusement', () => {
    const data = getDefaultData();
    const corrupt = { ...data, offrandes: [{ ...data.offrandes[0], type: 'bitcoin' }] };
    expect(validateAppData(corrupt).ok).toBe(false);
  });
});

describe('validateAppData — migration v2 → v3', () => {
  const v2Payload = {
    fideles: [
      { id: 1, nom: 'Dupont', prenom: 'Jean', dateNaissance: '1980-05-15', telephone: '', quartier: 'Bastos', matricule: 'FID24010001', sexe: 'M', qualite: 'pasteur' },
    ],
    offrandes: [
      // fideleId: 0 = ancien marquage « anonyme »
      { id: 1, type: 'don', montant: 1000, fideleId: 0, date: '2026-01-10' },
      { id: 2, type: 'dime', montant: 2000, fideleId: 1, date: '2026-01-11' },
    ],
    groupes: [],
    sainteCene: [
      // anciens participants = IDs en chaînes de caractères
      { id: 1, date: '2026-01-05', celebrant: 'Rév. Test', participants: ['1', '99'] },
    ],
  };

  it('convertit fideleId 0 en null (anonyme)', () => {
    const result = validateAppData(v2Payload);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.offrandes[0].fideleId).toBeNull();
    }
  });

  it('dérive le snapshot du donateur depuis le registre des fidèles', () => {
    const result = validateAppData(v2Payload);
    if (result.ok) {
      expect(result.data.offrandes[1].donateurNom).toBe('Dupont Jean');
    } else {
      throw new Error('migration devrait réussir');
    }
  });

  it('convertit les participants string[] en snapshots (fidèle vivant + archivé)', () => {
    const result = validateAppData(v2Payload);
    if (!result.ok) throw new Error('migration devrait réussir');
    const parts = result.data.sainteCene[0].participants;
    expect(parts[0]).toEqual({ fideleId: 1, nom: 'Dupont', prenom: 'Jean', matricule: 'FID24010001' });
    expect(parts[1].fideleId).toBeNull();
    expect(parts[1].nom).toContain('99');
  });

  it('régénère les matricules dupliqués et le signale', () => {
    const data = getDefaultData();
    const dup = {
      ...data,
      fideles: [data.fideles[0], { ...data.fideles[1], id: 2, matricule: data.fideles[0].matricule }],
    };
    const result = validateAppData(dup);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.fideles[0].matricule).not.toBe(result.data.fideles[1].matricule);
      expect(result.warnings.length).toBeGreaterThan(0);
    }
  });

  it('injecte les paramètres par défaut si absents', () => {
    const result = validateAppData(v2Payload);
    if (result.ok) {
      expect(result.data.parametres.paroisseNom.length).toBeGreaterThan(0);
    }
  });
});

describe('validateAppData — compteurs d\'allocation d\'ids (v4)', () => {
  it('sème les compteurs depuis le max id courant quand absents', () => {
    const data = getDefaultData();
    // Simule un fichier de sauvegarde v3 sans compteurs
    const { counters: _ignored, ...withoutCounters } = data;
    const result = validateAppData(withoutCounters);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.counters.fidele).toBe(6); // max id 5 + 1
      expect(result.data.counters.offrande).toBe(6);
      expect(result.data.counters.groupe).toBe(9);
      expect(result.data.counters.sainteCene).toBe(2);
    }
  });

  it('conserve les compteurs persistés (monotonie après suppressions)', () => {
    const data = getDefaultData();
    data.fideles = data.fideles.slice(0, 2); // suppressions simulées : max id courant = 2
    data.counters = { fidele: 12, offrande: 6, groupe: 9, sainteCene: 2 };
    const result = validateAppData(data);
    expect(result.ok).toBe(true);
    if (result.ok) {
      // Le compteur ne doit PAS redescendre à 3 — sinon réutilisation d'ids
      expect(result.data.counters.fidele).toBe(12);
    }
  });

  it('un compteur corrompu inférieur au max id est réamorcé', () => {
    const data = getDefaultData();
    data.counters = { fidele: 1, offrande: 6, groupe: 9, sainteCene: 2 };
    const result = validateAppData(data);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.counters.fidele).toBe(6);
    }
  });
});

describe('generateMatricule — unicité par construction', () => {
  it('deux ids différents donnent deux matricules différents (même après suppression)', () => {
    expect(generateMatricule(6)).not.toBe(generateMatricule(7));
  });
  it('le matricule contient l\'id zéro-complété', () => {
    expect(generateMatricule(42)).toMatch(/^FID\d{4}0042$/);
  });
});
