/**
 * Code organisateur à 4 chiffres.
 *
 * Le code n'est jamais enregistré en clair : on garde seulement une empreinte SHA-256
 * (avec un « sel » aléatoire). Après trop d'essais ratés, la saisie est bloquée un moment,
 * ce qui rend impossible d'essayer les 10 000 codes à la main.
 */

import { state, saveState } from './state.js';

export const PIN_PATTERN = /^\d{4}$/;
export const MAX_ATTEMPTS = 5;
export const LOCK_DURATION_MS = 60_000;

const toHex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function digest(pin, salt) {
  const data = new TextEncoder().encode(`${salt}:${pin}`);
  return toHex(await crypto.subtle.digest('SHA-256', data));
}

/** Crée l'empreinte d'un nouveau code. */
export async function createPin(pin) {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  return { salt, hash: await digest(pin, salt) };
}

/** Secondes restantes avant de pouvoir réessayer (0 si pas bloqué). */
export const lockRemainingSeconds = () => Math.max(0, Math.ceil((state.pinLockedUntil - Date.now()) / 1000));

/**
 * Vérifie un code et met à jour le compteur d'essais.
 * @returns {Promise<'ok' | 'wrong' | 'locked'>}
 */
export async function verifyPin(pin) {
  if (!state.pin || lockRemainingSeconds() > 0) return 'locked';

  const ok = PIN_PATTERN.test(pin) && (await digest(pin, state.pin.salt)) === state.pin.hash;
  if (ok) {
    state.pinFailures = 0;
  } else {
    state.pinFailures++;
    if (state.pinFailures >= MAX_ATTEMPTS) {
      state.pinFailures = 0;
      state.pinLockedUntil = Date.now() + LOCK_DURATION_MS;
    }
  }
  saveState();
  if (ok) return 'ok';
  return lockRemainingSeconds() > 0 ? 'locked' : 'wrong';
}

/** Essais restants avant le blocage. */
export const attemptsLeft = () => MAX_ATTEMPTS - state.pinFailures;
