/**
 * Protection locale de l'écran de connexion.
 *
 * LIMITES ASSUMÉES (application sans serveur) : cette protection se défend
 * contre un utilisateur occasionnel du poste partagé, pas contre quelqu'un
 * sachant manipuler les DevTools. Le mot de passe n'est toutefois JAMAIS
 * stocké en clair : seul un hachage SHA-256 salé est persisté.
 */

const AUTH_KEY = 'fidelite_auth';
const LOCK_KEY = 'fidelite_auth_lock';
const DEFAULT_PASSWORD = 'admin';
const MAX_ATTEMPTS = 5;
const LOCK_DURATION_MS = 5 * 60 * 1000; // 5 minutes

interface AuthRecord {
  hash: string;
  salt: string;
}

interface LockRecord {
  attempts: number;
  lockedUntil: number; // timestamp ms, 0 = pas de verrouillage
}

/** Génère un sel hexadécimal aléatoire. */
function generateSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Hachage SHA-256(salt + ':' + password).
 * Repli dégradé (hash FNV-1a) si WebCrypto est indisponible (contexte non sécurisé).
 */
export async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
    return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h1 = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h1 ^= input.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
  }
  return `fnv_${(h1 >>> 0).toString(16)}`;
}

function readAuth(): AuthRecord | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (typeof obj?.hash === 'string' && typeof obj?.salt === 'string') return obj as AuthRecord;
    return null;
  } catch {
    return null;
  }
}

function writeAuth(record: AuthRecord) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(record));
}

/** Initialise le compte admin par défaut au premier démarrage. Retourne vrai si créé. */
export async function ensureAuthInitialized(): Promise<boolean> {
  if (readAuth()) return false;
  const salt = generateSalt();
  writeAuth({ hash: await hashPassword(DEFAULT_PASSWORD, salt), salt });
  return true;
}

/** Retourne vrai si le mot de passe est encore le mot de passe initial par défaut. */
export async function isDefaultPassword(): Promise<boolean> {
  const record = readAuth();
  if (!record) return false;
  return (await hashPassword(DEFAULT_PASSWORD, record.salt)) === record.hash;
}

function readLock(): LockRecord {
  try {
    const raw = localStorage.getItem(LOCK_KEY);
    if (!raw) return { attempts: 0, lockedUntil: 0 };
    const obj = JSON.parse(raw);
    return { attempts: Number(obj?.attempts) || 0, lockedUntil: Number(obj?.lockedUntil) || 0 };
  } catch {
    return { attempts: 0, lockedUntil: 0 };
  }
}

function writeLock(lock: LockRecord) {
  localStorage.setItem(LOCK_KEY, JSON.stringify(lock));
}

/** Secondes restantes de verrouillage (0 si déverrouillé). */
export function getLockRemainingSeconds(): number {
  const lock = readLock();
  if (lock.lockedUntil <= Date.now()) return 0;
  return Math.ceil((lock.lockedUntil - Date.now()) / 1000);
}

export interface LoginAttemptResult {
  success: boolean;
  lockedSeconds: number;
  remainingAttempts: number;
}

/** Vérifie un mot de passe avec politique de verrouillage anti-force brute. */
export async function verifyPassword(password: string): Promise<LoginAttemptResult> {
  await ensureAuthInitialized();

  const lockedSecs = getLockRemainingSeconds();
  if (lockedSecs > 0) {
    return { success: false, lockedSeconds: lockedSecs, remainingAttempts: 0 };
  }

  const record = readAuth();
  const valid = record !== null && (await hashPassword(password, record.salt)) === record.hash;

  if (valid) {
    writeLock({ attempts: 0, lockedUntil: 0 });
    return { success: true, lockedSeconds: 0, remainingAttempts: MAX_ATTEMPTS };
  }

  const lock = readLock();
  const attempts = lock.attempts + 1;
  if (attempts >= MAX_ATTEMPTS) {
    writeLock({ attempts: 0, lockedUntil: Date.now() + LOCK_DURATION_MS });
    return { success: false, lockedSeconds: LOCK_DURATION_MS / 1000, remainingAttempts: 0 };
  }

  writeLock({ attempts, lockedUntil: 0 });
  return { success: false, lockedSeconds: 0, remainingAttempts: MAX_ATTEMPTS - attempts };
}

/** Change le mot de passe (vérifie l'ancien au préalable). */
export async function changePassword(currentPassword: string, newPassword: string): Promise<{ ok: boolean; message: string }> {
  if (newPassword.trim().length < 4) {
    return { ok: false, message: 'Le nouveau mot de passe doit contenir au moins 4 caractères.' };
  }
  await ensureAuthInitialized();
  const record = readAuth();
  if (!record) return { ok: false, message: "Aucun compte local n'est initialisé." };
  const currentHash = await hashPassword(currentPassword, record.salt);
  if (currentHash !== record.hash) {
    return { ok: false, message: 'Le mot de passe actuel est incorrect.' };
  }
  const salt = generateSalt();
  writeAuth({ hash: await hashPassword(newPassword.trim(), salt), salt });
  writeLock({ attempts: 0, lockedUntil: 0 });
  return { ok: true, message: 'Mot de passe mis à jour avec succès.' };
}
