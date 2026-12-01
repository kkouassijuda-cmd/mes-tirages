/**
 * Section 2 : paires de personnes qui ne doivent pas se tirer l'une l'autre.
 */

import { state, clearDraw } from '../state.js';
import { isForbidden } from '../draw.js';
import { $, showMessage } from '../utils.js';
import { render } from './render.js';

function onSubmit(event) {
  event.preventDefault();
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

  state.exclusions.push([a, b]);
  clearDraw();
  showMessage('');
  render();
}

function onRemove(event) {
  const button = event.target.closest('button');
  if (!button) return;
  state.exclusions.splice(Number(button.dataset.index), 1);
  clearDraw();
  render();
}

export function initExclusions() {
  $('exclusion-form').addEventListener('submit', onSubmit);
  $('exclusions-list').addEventListener('click', onRemove);
}
