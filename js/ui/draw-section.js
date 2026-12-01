/**
 * Section 3 : lancer, annuler et copier le tirage.
 */

import { state, clearDraw } from '../state.js';
import { drawAssignments } from '../draw.js';
import { $, showMessage } from '../utils.js';
import { render } from './render.js';

function onDraw() {
  if (state.names.length < 2) {
    showMessage('Il faut au moins 2 participants.');
    return;
  }

  const results = drawAssignments(state.names, state.exclusions);
  if (!results) {
    showMessage('Impossible de faire un tirage avec ces exclusions. Retire-en une ou ajoute des participants.');
    return;
  }

  state.results = results;
  state.seen = [];
  $('all-results').open = false;
  showMessage(`Tirage fait pour ${state.names.length} personnes. Chacun peut maintenant découvrir son nom.`);
  render();
}

function onReset() {
  clearDraw();
  showMessage('Tirage annulé.');
  render();
}

async function onCopy() {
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
  $('copy-btn').addEventListener('click', onCopy);
}
