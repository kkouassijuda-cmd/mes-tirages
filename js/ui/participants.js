/**
 * Section 1 : ajout, suppression et effacement des participants.
 */

import { addNames, removeName, resetState } from '../state.js';
import { $, showMessage } from '../utils.js';
import { render } from './render.js';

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

/* « Tout effacer » ouvre une info-bulle de confirmation au-dessus du bouton. */

const isConfirmOpen = () => !$('clear-confirm').hidden;

function openConfirm() {
  $('clear-confirm').hidden = false;
  $('clear-btn').setAttribute('aria-expanded', 'true');
  $('clear-no-btn').focus(); // le choix sans risque a le focus par défaut
}

function closeConfirm({ restoreFocus = true } = {}) {
  if (!isConfirmOpen()) return;
  $('clear-confirm').hidden = true;
  $('clear-btn').setAttribute('aria-expanded', 'false');
  if (restoreFocus) $('clear-btn').focus();
}

function onConfirmClear() {
  resetState();
  closeConfirm();
  showMessage('Liste vidée.');
  render();
}

/** Ferme l'info-bulle si on clique ailleurs ou si on appuie sur Échap. */
function onOutsideClick(event) {
  if (isConfirmOpen() && !event.target.closest('.confirm')) closeConfirm({ restoreFocus: false });
}

function onKeydown(event) {
  if (event.key === 'Escape') closeConfirm();
}

export function initParticipants() {
  $('add-form').addEventListener('submit', onSubmit);
  $('name-input').addEventListener('paste', onPaste);
  $('names-list').addEventListener('click', onRemove);
  $('clear-btn').addEventListener('click', () => (isConfirmOpen() ? closeConfirm() : openConfirm()));
  $('clear-yes-btn').addEventListener('click', onConfirmClear);
  $('clear-no-btn').addEventListener('click', () => closeConfirm());
  document.addEventListener('click', onOutsideClick);
  document.addEventListener('keydown', onKeydown);
}
