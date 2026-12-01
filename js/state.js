/**
 * État de l'application et sauvegarde dans le navigateur (localStorage).
 *
 * state.names       : liste des participants
 * state.exclusions  : paires [a, b] qui ne doivent pas se tirer
 * state.results     : { donneur: receveur } ou null si pas de tirage
 * state.seen        : participants ayant déjà regardé leur résultat
 */

import { sameName } from './utils.js';

const STORAGE_KEY = 'tirage-secret';

const emptyState = () => ({
  names: [],
  exclusions: [],
  results: null,
  seen: [],
});

function loadState() {
  const state = emptyState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.names)) {
      state.names = saved.names;
      // "ex" et "res" : anciens noms des champs, gardés pour relire les anciennes sauvegardes.
      state.exclusions = saved.exclusions ?? saved.ex ?? [];
      state.results = saved.results ?? saved.res ?? null;
      state.seen = saved.seen ?? [];
    }
  } catch {
    // Sauvegarde absente ou illisible : on repart d'un état vide.
  }
  return state;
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

/** Supprime le tirage en cours (à appeler dès que la liste change). */
export function clearDraw() {
  state.results = null;
  state.seen = [];
}

export const hasName = (name) => state.names.some((existing) => sameName(existing, name));

/**
 * Ajoute des noms à partir d'un texte (séparateurs : virgule, point-virgule, retour à la ligne).
 * @returns {{ added: string[], skipped: string[] }}
 */
export function addNames(rawText) {
  const parts = rawText.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
  const added = [];
  const skipped = [];

  for (const name of parts) {
    if (hasName(name)) {
      skipped.push(name);
    } else {
      state.names.push(name);
      added.push(name);
    }
  }

  if (added.length) clearDraw();
  return { added, skipped };
}

/** Retire un participant ainsi que ses exclusions. */
export function removeName(index) {
  const [removed] = state.names.splice(index, 1);
  state.exclusions = state.exclusions.filter((pair) => !pair.includes(removed));
  clearDraw();
}

export function markSeen(name) {
  if (name && !state.seen.includes(name)) state.seen.push(name);
}
