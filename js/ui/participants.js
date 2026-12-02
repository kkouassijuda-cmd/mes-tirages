/**
 * Section 1 : ajout, suppression et effacement des participants.
 */

import {
  addNames, removeName, resetState, isLocked, MAX_NAME_LENGTH, MAX_PARTICIPANTS,
} from '../state.js';
import { $, showMessage } from '../utils.js';
import { askPinCheck } from './pin-dialog.js';
import { view } from './view-state.js';
import { render } from './render.js';

export const LOCKED_MESSAGE =
  'Un tirage est en cours : la liste est verrouillée. Annule le tirage (code organisateur) pour la modifier.';

/** Ajoute des noms, prévient des doublons et rafraîchit la page. */
export function addNamesAndRender(rawText) {
  if (isLocked()) {
    showMessage(LOCKED_MESSAGE);
    return null;
  }
  const result = addNames(rawText);
  const problems = [];
  if (result.skipped.length) problems.push(`Déjà dans la liste : ${result.skipped.join(', ')}.`);
  if (result.tooLong.length) problems.push(`${result.tooLong.length} nom(s) trop long(s), ${MAX_NAME_LENGTH} caractères maximum.`);
  if (result.overLimit) problems.push(`Liste pleine : ${MAX_PARTICIPANTS} participants maximum.`);
  showMessage(problems.join(' '));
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
  if (!button || isLocked()) return;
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

function clearAll() {
  resetState();
  view.resultsVisible = false;
  view.linksVisible = false;
  showMessage('Liste vidée.');
  render();
}

function onConfirmClear() {
  closeConfirm();
  clearAll();
}

/** Pendant un tirage, « Tout effacer » demande le code organisateur ; sinon une simple confirmation. */
async function onClearClick() {
  if (!isLocked()) {
    if (isConfirmOpen()) closeConfirm();
    else openConfirm();
    return;
  }
  const ok = await askPinCheck({
    title: 'Tout effacer ?',
    text: 'Un tirage est en cours. Les participants, les exclusions et le tirage seront supprimés.',
    confirmLabel: 'Tout effacer',
  });
  if (ok) clearAll();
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
  $('clear-btn').addEventListener('click', onClearClick);
  $('clear-yes-btn').addEventListener('click', onConfirmClear);
  $('clear-no-btn').addEventListener('click', () => closeConfirm());
  document.addEventListener('click', onOutsideClick);
  document.addEventListener('keydown', onKeydown);
}
