/**
 * Fenêtre où chaque participant découvre en secret à qui il offre un cadeau.
 */

import { state, markSeen } from '../state.js';
import { $ } from '../utils.js';
import { render } from './render.js';

/** Participant dont la fenêtre est ouverte. */
let currentGiver = null;

const isOpen = () => $('reveal').classList.contains('is-open');

function open(giver) {
  currentGiver = giver;
  $('reveal-who').textContent = `Bonjour ${giver} !`;
  $('reveal-target').textContent = state.results[giver];
  $('reveal-card').classList.add('is-closed');
  $('reveal').classList.add('is-open');
  $('reveal-open-btn').focus();
}

function close() {
  $('reveal').classList.remove('is-open');
  $('reveal-target').textContent = ''; // on efface le nom pour qu'il ne reste pas dans la page
  currentGiver = null;
}

function onTagClick(event) {
  const tag = event.target.closest('.tag');
  if (tag && state.results) open(state.names[tag.dataset.index]);
}

/**
 * Ouvrir le cadeau marque tout de suite l'étiquette « Déjà regardé » :
 * impossible de regarder le nom de quelqu'un d'autre puis de fermer (Échap…) sans laisser de trace.
 */
function onUnwrap() {
  markSeen(currentGiver);
  render();
  $('reveal-card').classList.remove('is-closed');
  $('reveal-hide-btn').focus();
}

function onHide() {
  close();
}

function onKeydown(event) {
  if (event.key === 'Escape' && isOpen()) close();
}

export function initReveal() {
  $('tags').addEventListener('click', onTagClick);
  $('reveal-open-btn').addEventListener('click', onUnwrap);
  $('reveal-cancel-btn').addEventListener('click', close);
  $('reveal-hide-btn').addEventListener('click', onHide);
  document.addEventListener('keydown', onKeydown);
}
