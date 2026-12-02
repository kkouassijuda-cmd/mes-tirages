/**
 * État de l'application et sauvegarde dans le navigateur (localStorage).
 *
 * state.names          : liste des participants
 * state.exclusions     : paires [a, b] qui ne doivent pas se tirer
 * state.results        : { donneur: receveur } ou null si pas de tirage
 * state.seen           : participants ayant déjà ouvert leur cadeau
 * state.drawnAt        : date (ms) du tirage, affichée sur les liens personnels
 * state.pin            : { salt, hash } du code organisateur (jamais le code en clair), ou null
 * state.pinFailures    : nombre de codes faux d'affilée
 * state.pinLockedUntil : date (ms) jusqu'à laquelle la saisie du code est bloquée
 */

import { sameName, normalizeName } from './utils.js';

const STORAGE_KEY = 'tirage-secret';

/** Limites qui empêchent de bloquer le navigateur avec des données énormes. */
export const MAX_PARTICIPANTS = 500;
export const MAX_NAME_LENGTH = 60;
export const MAX_EXCLUSIONS = 2000;

const emptyState = () => ({
  names: [],
  exclusions: [],
  results: null,
  seen: [],
  drawnAt: 0,
  pin: null,
  pinFailures: 0,
  pinLockedUntil: 0,
});

/** Un nom sauvegardé n'est accepté que s'il est déjà propre (pas de caractère invisible). */
const isValidName = (value) =>
  typeof value === 'string' && value !== '' && value.length <= MAX_NAME_LENGTH && value === normalizeName(value);

const isHex = (value, length) => typeof value === 'string' && new RegExp(`^[0-9a-f]{${length}}$`).test(value);

const isValidPin = (pin) => Boolean(pin) && isHex(pin.salt, 32) && isHex(pin.hash, 64);

const isNonNegativeInteger = (value) => Number.isInteger(value) && value >= 0;

/** Vrai si `results` est un tirage cohérent : chacun donne à une personne de la liste, une seule fois. */
function isValidDraw(results, names) {
  if (!results || typeof results !== 'object' || Array.isArray(results)) return false;
  const receivers = new Set();
  for (const giver of names) {
    if (!Object.hasOwn(results, giver)) return false;
    const receiver = results[giver];
    if (receiver === giver || !names.includes(receiver) || receivers.has(receiver)) return false;
    receivers.add(receiver);
  }
  return Object.keys(results).length === names.length;
}

/**
 * Reconstruit un état propre à partir de données sauvegardées.
 * Le localStorage peut être modifié par n'importe qui (outils du navigateur, extension…) :
 * on ne garde que ce qui est valide, sans jamais faire confiance au contenu.
 */
export function sanitizeState(saved) {
  const state = emptyState();
  if (!saved || typeof saved !== 'object' || !Array.isArray(saved.names)) return state;

  for (const name of saved.names) {
    if (state.names.length >= MAX_PARTICIPANTS) break;
    if (isValidName(name) && !state.names.some((existing) => sameName(existing, name))) {
      state.names.push(name);
    }
  }
  const inList = (name) => state.names.includes(name);

  // "ex" et "res" : anciens noms des champs, gardés pour relire les anciennes sauvegardes.
  const exclusions = saved.exclusions ?? saved.ex;
  if (Array.isArray(exclusions)) {
    state.exclusions = exclusions
      .filter((pair) =>
        Array.isArray(pair) && pair.length === 2 && pair[0] !== pair[1] && inList(pair[0]) && inList(pair[1]))
      .slice(0, MAX_EXCLUSIONS);
  }

  // Un tirage n'est gardé qu'avec un code organisateur valide : sinon n'importe qui
  // pourrait retirer le code de la sauvegarde pour débloquer les actions de l'organisateur.
  const results = saved.results ?? saved.res;
  if (isValidPin(saved.pin) && isValidDraw(results, state.names)) {
    state.results = Object.create(null);
    for (const giver of state.names) state.results[giver] = results[giver];
    state.seen = Array.isArray(saved.seen) ? saved.seen.filter(inList) : [];
    state.pin = { salt: saved.pin.salt, hash: saved.pin.hash };
    if (isNonNegativeInteger(saved.drawnAt)) state.drawnAt = saved.drawnAt;
    if (isNonNegativeInteger(saved.pinFailures)) state.pinFailures = saved.pinFailures;
    if (isNonNegativeInteger(saved.pinLockedUntil)) state.pinLockedUntil = saved.pinLockedUntil;
  }
  return state;
}

function loadState() {
  try {
    return sanitizeState(JSON.parse(localStorage.getItem(STORAGE_KEY)));
  } catch {
    // Sauvegarde absente, illisible ou stockage indisponible : on repart d'un état vide.
    return emptyState();
  }
}

export const state = loadState();

export function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Stockage indisponible (navigation privée…) : l'application fonctionne quand même.
  }
}

/** Vide toute la liste. */
export function resetState() {
  Object.assign(state, emptyState());
}

/** Vrai quand un tirage est en cours : la liste est alors verrouillée. */
export const isLocked = () => Boolean(state.results);

/** Supprime le tirage en cours et le code organisateur qui le protège. */
export function clearDraw() {
  state.results = null;
  state.seen = [];
  state.drawnAt = 0;
  state.pin = null;
  state.pinFailures = 0;
  state.pinLockedUntil = 0;
}

export const hasName = (name) => state.names.some((existing) => sameName(existing, name));

/**
 * Ajoute des noms à partir d'un texte (séparateurs : virgule, point-virgule, retour à la ligne).
 * @returns {{ added: string[], skipped: string[], tooLong: string[], overLimit: number }}
 *   skipped : déjà dans la liste ; tooLong : plus de MAX_NAME_LENGTH caractères ;
 *   overLimit : nombre de noms refusés car la liste est pleine.
 */
export function addNames(rawText) {
  const result = { added: [], skipped: [], tooLong: [], overLimit: 0 };
  if (isLocked()) return result;

  const parts = rawText.split(/[,;\n]+/).map(normalizeName).filter(Boolean);
  for (const name of parts) {
    if (name.length > MAX_NAME_LENGTH) {
      result.tooLong.push(name);
    } else if (hasName(name)) {
      result.skipped.push(name);
    } else if (state.names.length >= MAX_PARTICIPANTS) {
      result.overLimit++;
    } else {
      state.names.push(name);
      result.added.push(name);
    }
  }
  return result;
}

/** Retire un participant ainsi que ses exclusions. */
export function removeName(index) {
  if (isLocked()) return;
  const [removed] = state.names.splice(index, 1);
  state.exclusions = state.exclusions.filter((pair) => !pair.includes(removed));
}

export function markSeen(name) {
  if (name && !state.seen.includes(name)) state.seen.push(name);
}
