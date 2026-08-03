import { z } from 'zod';
import { AppData, Fidele, Offrande, ParticipantSnapshot } from '../types';
import { DEFAULT_PARAMETRES, DEFAULT_COMPTEURS, seedCounter } from './initialData';

/**
 * Schémas de validation Zod (schéma v3) + migration depuis les données héritées (v2).
 * Toute donnée entrant dans l'application (import JSON, chargement localStorage)
 * passe par `validateAppData` — jamais de confiance aveugle.
 */

export const SCHEMA_VERSION = 4;

const qualiteSchema = z.enum(['pasteur', 'conseiller', 'ancien', 'fidele', 'enfant']);
const typeOffrandeSchema = z.enum(['travaux', 'recoltes', 'saintecene', 'dime', 'don']);
const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date attendue au format AAAA-MM-JJ');

export const fideleSchema = z.object({
  id: z.number().int().positive(),
  matricule: z.string().min(1),
  nom: z.string().min(1, 'nom requis'),
  prenom: z.string().min(1, 'prénom requis'),
  dateNaissance: z.union([isoDateSchema, z.literal('')]),
  telephone: z.string(),
  quartier: z.string(),
  sexe: z.enum(['M', 'F']),
  qualite: qualiteSchema,
});

export const offrandeSchema = z.object({
  id: z.number().int().positive(),
  type: typeOffrandeSchema,
  montant: z.number().positive().max(1e12),
  fideleId: z.number().int().positive().nullable(),
  donateurNom: z.string().nullable(),
  date: isoDateSchema,
  note: z.string().optional(),
});

export const groupeSchema = z.object({
  id: z.number().int().positive(),
  nom: z.string().min(1, 'nom du groupe requis'),
  description: z.string(),
  horaire: z.string().optional(),
  membres: z.array(z.number().int().positive()),
});

export const participantSnapshotSchema = z.object({
  fideleId: z.number().int().positive().nullable(),
  nom: z.string().min(1),
  prenom: z.string(),
  matricule: z.string(),
});

export const sainteCeneSchema = z.object({
  id: z.number().int().positive(),
  date: isoDateSchema,
  celebrant: z.string().optional(),
  participants: z.array(participantSnapshotSchema),
});

export const parametresSchema = z.object({
  paroisseNom: z.string().min(1),
});

export const countersSchema = z.object({
  fidele: z.number().int().min(1),
  offrande: z.number().int().min(1),
  groupe: z.number().int().min(1),
  sainteCene: z.number().int().min(1),
});

export const appDataSchema = z.object({
  fideles: z.array(fideleSchema),
  offrandes: z.array(offrandeSchema),
  groupes: z.array(groupeSchema),
  sainteCene: z.array(sainteCeneSchema),
  parametres: parametresSchema,
  counters: countersSchema,
});

export type ValidationResult =
  | { ok: true; data: AppData; warnings: string[] }
  | { ok: false; errors: string[] };

/** Déballe le format { version, exportDate, data } ou accepte un objet de données brut. */
function unwrapBackup(raw: unknown): unknown {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>;
    if (obj.data && typeof obj.data === 'object') return obj.data;
  }
  return raw;
}

/** Convertit les anciennes formes (v2) vers le schéma v3, puis valide. */
export function validateAppData(rawUnknown: unknown): ValidationResult {
  const raw = unwrapBackup(rawUnknown);
  if (!raw || typeof raw !== 'object') {
    return { ok: false, errors: ["Le fichier ne contient pas d'objet de données valide."] };
  }
  const input = raw as Record<string, unknown>;
  const warnings: string[] = [];

  if (!Array.isArray(input.fideles) || !Array.isArray(input.offrandes)) {
    return { ok: false, errors: ['Structure invalide : les listes "fideles" et "offrandes" sont requises.'] };
  }

  const fidelesBruts = input.fideles as Array<Record<string, unknown>>;

  // Index des fidèles pour résoudre les snapshots lors de la migration
  const fideleIndex = new Map<number, Fidele>();
  fidelesBruts.forEach((f) => {
    const id = Number(f?.id);
    if (Number.isInteger(id) && id > 0) {
      fideleIndex.set(id, {
        id,
        matricule: String(f.matricule ?? ''),
        nom: String(f.nom ?? ''),
        prenom: String(f.prenom ?? ''),
        dateNaissance: String(f.dateNaissance ?? ''),
        telephone: String(f.telephone ?? ''),
        quartier: String(f.quartier ?? ''),
        sexe: f.sexe === 'F' ? 'F' : 'M',
        qualite: (f.qualite as Fidele['qualite']) ?? 'fidele',
      });
    }
  });

  // Migration vérification unicité des matricules (régénération si collision)
  const matriculesVus = new Set<string>();
  const fideles = fidelesBruts.map((f) => {
    const id = Number(f.id);
    let matricule = String(f.matricule ?? '').trim();
    if (!matricule || matriculesVus.has(matricule)) {
      matricule = `FIDR${id.toString().padStart(4, '0')}`;
      warnings.push(`Matricule manquant ou dupliqué régénéré pour le fidèle #${id} → ${matricule}`);
    }
    matriculesVus.add(matricule);
    return { ...f, matricule };
  });

  // Offrandes : fideleId 0 → null (anonyme), snapshot du nom du donateur
  const offrandesBrutes = (Array.isArray(input.offrandes) ? input.offrandes : []) as Array<Record<string, unknown>>;
  const offrandes = offrandesBrutes.map((o) => {
    const rawId = Number(o.fideleId);
    const fideleId = Number.isInteger(rawId) && rawId > 0 ? rawId : null;
    let donateurNom = typeof o.donateurNom === 'string' && o.donateurNom ? o.donateurNom : null;
    if (!donateurNom && fideleId !== null) {
      const f = fideleIndex.get(fideleId);
      if (f) donateurNom = `${f.nom} ${f.prenom}`;
    }
    return { ...o, fideleId, donateurNom };
  });

  // Sainte Cène : participants string[] (v2) → snapshots (v3)
  const scBrutes = (Array.isArray(input.sainteCene) ? input.sainteCene : []) as Array<Record<string, unknown>>;
  const sainteCene = scBrutes.map((sc) => {
    const rawParticipants = Array.isArray(sc.participants) ? sc.participants : [];
    const participants: ParticipantSnapshot[] = rawParticipants.map((p) => {
      if (p && typeof p === 'object' && 'nom' in (p as Record<string, unknown>)) {
        const snap = p as Record<string, unknown>;
        return {
          fideleId: Number.isInteger(Number(snap.fideleId)) && Number(snap.fideleId) > 0 ? Number(snap.fideleId) : null,
          nom: String(snap.nom ?? ''),
          prenom: String(snap.prenom ?? ''),
          matricule: String(snap.matricule ?? ''),
        };
      }
      // Ancien format : ID sous forme de chaîne
      const id = parseInt(String(p), 10);
      const f = fideleIndex.get(id);
      if (f) return { fideleId: f.id, nom: f.nom, prenom: f.prenom, matricule: f.matricule };
      return { fideleId: null, nom: `Ancien fidèle #${String(p)}`, prenom: '', matricule: '' };
    });
    return { ...sc, participants };
  });

  const groupes = (Array.isArray(input.groupes) ? input.groupes : []) as Array<Record<string, unknown>>;

  const rawParametres = (input.parametres && typeof input.parametres === 'object')
    ? input.parametres as Record<string, unknown>
    : null;
  const parametres = {
    paroisseNom: typeof rawParametres?.paroisseNom === 'string' && rawParametres.paroisseNom.trim()
      ? rawParametres.paroisseNom.trim()
      : DEFAULT_PARAMETRES.paroisseNom,
  };

  // Compteurs d'allocation d'ids : absents (données v3 et antérieures) → semés depuis le max id courant.
  // Amorçage fiable car les compteurs virent strictement monotones dès la migration.
  const rawCounters = (input.counters && typeof input.counters === 'object')
    ? input.counters as Record<string, unknown>
    : null;
  const counters = {
    fidele: Number.isInteger(rawCounters?.fidele) && (rawCounters!.fidele as number) >= seedCounter(fideles as unknown as Array<{ id: number }>)
      ? (rawCounters!.fidele as number)
      : seedCounter(fideles as unknown as Array<{ id: number }>),
    offrande: Number.isInteger(rawCounters?.offrande) && (rawCounters!.offrande as number) >= seedCounter(offrandes as unknown as Array<{ id: number }>)
      ? (rawCounters!.offrande as number)
      : seedCounter(offrandes as unknown as Array<{ id: number }>),
    groupe: Number.isInteger(rawCounters?.groupe) && (rawCounters!.groupe as number) >= seedCounter(groupes as unknown as Array<{ id: number }>)
      ? (rawCounters!.groupe as number)
      : seedCounter(groupes as unknown as Array<{ id: number }>),
    sainteCene: Number.isInteger(rawCounters?.sainteCene) && (rawCounters!.sainteCene as number) >= seedCounter(sainteCene as unknown as Array<{ id: number }>)
      ? (rawCounters!.sainteCene as number)
      : seedCounter(sainteCene as unknown as Array<{ id: number }>),
  };

  const candidate = { fideles, offrandes, groupes, sainteCene, parametres, counters };
  const parsed = appDataSchema.safeParse(candidate);

  if (!parsed.success) {
    const errors = parsed.error.issues.slice(0, 8).map((issue) => {
      const path = issue.path.join('.');
      return `• ${path} : ${issue.message}`;
    });
    if (parsed.error.issues.length > 8) {
      errors.push(`… et ${parsed.error.issues.length - 8} autres problèmes.`);
    }
    return { ok: false, errors };
  }

  return { ok: true, data: parsed.data as AppData, warnings };
}

/** Exporte les données au format de sauvegarde horodaté. */
export function buildBackupPayload(data: AppData) {
  return {
    version: SCHEMA_VERSION,
    exportDate: new Date().toISOString(),
    data,
  };
}

/** Utilitaire : construit le snapshot d'un fidèle (pour les nouveaux registres). */
export function snapshotFidele(f: Fidele): ParticipantSnapshot {
  return { fideleId: f.id, nom: f.nom, prenom: f.prenom, matricule: f.matricule };
}

/** Nom d'affichage d'un donateur d'offrande (fiche vivante → snapshot → anonyme). */
export function displayDonateur(o: Offrande, fideles: Fidele[]): string {
  if (o.fideleId !== null) {
    const f = fideles.find((x) => x.id === o.fideleId);
    if (f) return `${f.nom} ${f.prenom}`;
  }
  return o.donateurNom ?? 'Anonyme';
}

/** Registre Sainte Cène sous forme exploitable. */
export function displayParticipant(p: ParticipantSnapshot): string {
  return `${p.nom}${p.prenom ? ' ' + p.prenom : ''}`;
}
