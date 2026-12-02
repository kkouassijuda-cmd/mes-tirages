/**
 * Page d'un participant (voir.html#<billet>) : affiche uniquement SON résultat.
 * Rien n'est sauvegardé et rien n'est envoyé : le billet est lu dans l'adresse, puis déchiffré ici.
 */

import { readTicket } from './ticket.js';
import { $ } from './utils.js';

const formatDate = (ms) =>
  new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(ms));

async function show() {
  const ticket = await readTicket(location.hash.slice(1));

  $('viewer-card').hidden = !ticket;
  $('viewer-error').hidden = Boolean(ticket);
  $('viewer-target').textContent = '';
  $('viewer-card').classList.add('is-closed');
  if (!ticket) {
    $('viewer-date').textContent = '';
    return;
  }

  $('viewer-who').textContent = `Bonjour ${ticket.giver} !`;
  $('viewer-date').textContent = ticket.drawnAt ? `Tirage du ${formatDate(ticket.drawnAt)}` : '';

  $('viewer-open-btn').onclick = () => {
    $('viewer-target').textContent = ticket.receiver;
    $('viewer-card').classList.remove('is-closed');
    $('viewer-hide-btn').focus();
  };
  $('viewer-hide-btn').onclick = () => {
    $('viewer-card').classList.add('is-closed');
    $('viewer-target').textContent = '';
    $('viewer-open-btn').focus();
  };
}

window.addEventListener('hashchange', show);
show();
