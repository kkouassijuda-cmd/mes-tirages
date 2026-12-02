/**
 * Section 3 : lancer le tirage, et les actions protégées par le code organisateur
 * (refaire, annuler, voir et copier tous les résultats).
 */

import { state, clearDraw, isLocked } from '../state.js';
import { drawAssignments } from '../draw.js';
import { createPin } from '../pin.js';
import { $, showMessage } from '../utils.js';
import { askNewPin, askPinCheck } from './pin-dialog.js';
import { view } from './view-state.js';
import { render } from './render.js';

const LINKS_NOTE = 'Les liens et QR codes déjà envoyés ne seront plus bons.';

const IMPOSSIBLE_MESSAGE =
  'Impossible de faire un tirage avec ces exclusions. Retire-en une ou ajoute des participants.';

function applyDraw(results) {
  state.results = results;
  state.seen = [];
  state.drawnAt = Date.now();
  view.resultsVisible = false;
  view.linksVisible = false;
  showMessage(`Tirage fait pour ${state.names.length} personnes. Chacun peut maintenant découvrir son nom.`);
  render();
}

/** Premier tirage : l'organisateur choisit son code. */
async function firstDraw() {
  if (state.names.length < 2) {
    showMessage('Il faut au moins 2 participants.');
    return;
  }
  const results = drawAssignments(state.names, state.exclusions);
  if (!results) {
    showMessage(IMPOSSIBLE_MESSAGE);
    return;
  }

  const pin = await askNewPin({
    title: 'Choisis ton code organisateur',
    text: '4 chiffres, à garder pour toi. Il servira à voir tous les résultats, refaire ou annuler le tirage.',
    confirmLabel: 'Lancer le tirage',
  });
  if (!pin) return;

  state.pin = await createPin(pin);
  applyDraw(results);
}

/** Nouveau tirage : protégé par le code, avec un avertissement si des gens ont déjà regardé. */
async function redraw() {
  const seen = state.seen.length;
  const ok = await askPinCheck({
    title: 'Refaire le tirage ?',
    text: seen
      ? `${seen} personne(s) ont déjà découvert leur nom. Le nouveau tirage remplace tout : chacun devra regarder à nouveau. ${LINKS_NOTE}`
      : `Le nouveau tirage remplace le précédent. ${LINKS_NOTE}`,
    confirmLabel: 'Refaire le tirage',
  });
  if (!ok) return;

  const results = drawAssignments(state.names, state.exclusions);
  if (!results) {
    showMessage(IMPOSSIBLE_MESSAGE);
    return;
  }
  applyDraw(results);
}

async function onDraw() {
  if (isLocked()) await redraw();
  else await firstDraw();
}

async function onReset() {
  const ok = await askPinCheck({
    title: 'Annuler le tirage ?',
    text: 'Le tirage sera supprimé et la liste pourra de nouveau être modifiée.',
    confirmLabel: 'Annuler le tirage',
  });
  if (!ok) return;

  clearDraw();
  view.resultsVisible = false;
  view.linksVisible = false;
  showMessage('Tirage annulé.');
  render();
}

async function onShowResults() {
  const ok = await askPinCheck({
    title: 'Voir tous les résultats',
    text: "Réservé à l'organisateur.",
    confirmLabel: 'Voir les résultats',
  });
  if (!ok) return;

  view.resultsVisible = true;
  render();
  $('hide-results-btn').focus();
}

function onHideResults() {
  view.resultsVisible = false;
  render();
  $('show-results-btn').focus();
}

async function onCopy() {
  if (!view.resultsVisible || !state.results) return;
  const text = state.names.map((name) => `${name} offre à ${state.results[name]}`).join('\n');
  try {
    await navigator.clipboard.writeText(text);
    showMessage('Résultats copiés.');
  } catch {
    showMessage('Copie impossible ici, recopie le tableau à la main.');
  }
}

export function initDrawSection() {
  $('draw-btn').addEventListener('click', onDraw);
  $('reset-btn').addEventListener('click', onReset);
  $('show-results-btn').addEventListener('click', onShowResults);
  $('hide-results-btn').addEventListener('click', onHideResults);
  $('copy-btn').addEventListener('click', onCopy);
}
