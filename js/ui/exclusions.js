/**
 * Section 2 : paires de personnes qui ne doivent pas se tirer l'une l'autre.
 */

import { state, isLocked, MAX_EXCLUSIONS } from '../state.js';
import { isForbidden } from '../draw.js';
import { $, showMessage } from '../utils.js';
import { LOCKED_MESSAGE } from './participants.js';
import { render } from './render.js';

function onSubmit(event) {
  event.preventDefault();
  if (isLocked()) {
    showMessage(LOCKED_MESSAGE);
    return;
  }

  const a = state.names[$('exclusion-a').value];
  const b = state.names[$('exclusion-b').value];

  if (!a || !b || a === b) {
    showMessage('Choisis deux personnes différentes.');
    return;
  }
  if (isForbidden(a, b, state.exclusions)) {
    showMessage('Cette exclusion existe déjà.');
    return;
  }
  if (state.exclusions.length >= MAX_EXCLUSIONS) {
    showMessage(`Trop d'exclusions (${MAX_EXCLUSIONS} maximum).`);
    return;
  }

  state.exclusions.push([a, b]);
  showMessage('');
  render();
}

function onRemove(event) {
  const button = event.target.closest('button');
  if (!button || isLocked()) return;
  state.exclusions.splice(Number(button.dataset.index), 1);
  render();
}

export function initExclusions() {
  $('exclusion-form').addEventListener('submit', onSubmit);
  $('exclusions-list').addEventListener('click', onRemove);
}
