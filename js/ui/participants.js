/**
 * Section 1 : ajout, suppression et effacement des participants.
 */

import { addNames, removeName, resetState } from '../state.js';
import { $, showMessage } from '../utils.js';
import { render } from './render.js';

const CONFIRM_DELAY_MS = 3000;

/** Ajoute des noms, prévient des doublons et rafraîchit la page. */
export function addNamesAndRender(rawText) {
  const result = addNames(rawText);
  showMessage(result.skipped.length ? `Déjà dans la liste : ${result.skipped.join(', ')}` : '');
  render();
  return result;
}

function onSubmit(event) {
  event.preventDefault();
  const input = $('name-input');
  if (input.value.trim()) {
    addNamesAndRender(input.value);
    input.value = '';
  }
  input.focus();
}

/** Un collage contenant plusieurs noms est ajouté directement. */
function onPaste(event) {
  const text = event.clipboardData?.getData('text') ?? '';
  if (/[\n,;]/.test(text)) {
    event.preventDefault();
    addNamesAndRender(text);
  }
}

function onRemove(event) {
  const button = event.target.closest('button');
  if (!button) return;
  removeName(Number(button.dataset.index));
  showMessage('');
  render();
}

/** « Tout effacer » demande une confirmation par un second clic. */
function onClear() {
  const button = $('clear-btn');

  if (button.dataset.confirm) {
    resetState();
    delete button.dataset.confirm;
    button.textContent = 'Tout effacer';
    showMessage('Liste vidée.');
    render();
    return;
  }

  button.dataset.confirm = 'true';
  button.textContent = 'Confirmer ?';
  setTimeout(() => {
    delete button.dataset.confirm;
    button.textContent = 'Tout effacer';
  }, CONFIRM_DELAY_MS);
}

export function initParticipants() {
  $('add-form').addEventListener('submit', onSubmit);
  $('name-input').addEventListener('paste', onPaste);
  $('names-list').addEventListener('click', onRemove);
  $('clear-btn').addEventListener('click', onClear);
}
