/**
 * Fenêtre de saisie du code organisateur (élément <dialog> natif).
 *
 * askNewPin()   : choisir un nouveau code (saisi deux fois)  → Promise<string | null>
 * askPinCheck() : vérifier le code avant une action protégée → Promise<boolean>
 */

import { PIN_PATTERN, verifyPin, attemptsLeft, lockRemainingSeconds } from '../pin.js';
import { $ } from '../utils.js';

let resolveCurrent = null;
let creating = false;

const dialog = () => $('pin-dialog');

function showError(text) {
  $('pin-error').textContent = text;
}

function lockedMessage() {
  return `Trop d'essais ratés. Réessaie dans ${lockRemainingSeconds()} secondes.`;
}

function open({ title, text, confirmLabel, create }) {
  if (resolveCurrent) finish(create ? null : false); // une seule fenêtre à la fois

  creating = create;
  $('pin-title').textContent = title;
  $('pin-text').textContent = text;
  $('pin-ok-btn').textContent = confirmLabel;
  $('pin-confirm-field').hidden = !create;
  $('pin-input').value = '';
  $('pin-confirm').value = '';
  showError(!create && lockRemainingSeconds() > 0 ? lockedMessage() : '');

  dialog().showModal();
  $('pin-input').focus();
  return new Promise((resolve) => { resolveCurrent = resolve; });
}

function finish(value) {
  if (dialog().open) dialog().close();
  $('pin-input').value = '';
  $('pin-confirm').value = '';
  const resolve = resolveCurrent;
  resolveCurrent = null;
  resolve?.(value);
}

const cancelValue = () => (creating ? null : false);

async function onSubmit(event) {
  event.preventDefault();
  const pin = $('pin-input').value;

  if (!PIN_PATTERN.test(pin)) {
    showError('Le code doit contenir exactement 4 chiffres.');
    $('pin-input').focus();
    return;
  }

  if (creating) {
    if ($('pin-confirm').value !== pin) {
      showError('Les deux codes ne sont pas identiques.');
      $('pin-confirm').value = '';
      $('pin-confirm').focus();
      return;
    }
    finish(pin);
    return;
  }

  $('pin-ok-btn').disabled = true;
  const status = await verifyPin(pin);
  $('pin-ok-btn').disabled = false;

  if (status === 'ok') {
    finish(true);
    return;
  }
  showError(status === 'locked' ? lockedMessage() : `Code incorrect. Encore ${attemptsLeft()} essai(s).`);
  $('pin-input').value = '';
  $('pin-input').focus();
}

/** Garde uniquement les chiffres, 4 au maximum. */
function digitsOnly(event) {
  const input = event.target;
  const cleaned = input.value.replace(/\D/g, '').slice(0, 4);
  if (cleaned !== input.value) input.value = cleaned;
}

export const askNewPin = ({ title, text, confirmLabel }) =>
  open({ title, text, confirmLabel, create: true });

export const askPinCheck = ({ title, text, confirmLabel }) =>
  open({ title, text, confirmLabel, create: false });

export function initPinDialog() {
  $('pin-form').addEventListener('submit', onSubmit);
  $('pin-cancel-btn').addEventListener('click', () => finish(cancelValue()));
  // Échap : le navigateur ferme la fenêtre, on répond « annulé ».
  dialog().addEventListener('cancel', (event) => {
    event.preventDefault();
    finish(cancelValue());
  });
  $('pin-input').addEventListener('input', digitsOnly);
  $('pin-confirm').addEventListener('input', digitsOnly);
}
