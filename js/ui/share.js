/**
 * Participants à distance : chacun reçoit son QR code + son lien personnel.
 * La liste est protégée par le code organisateur ; elle n'affiche que les prénoms,
 * jamais qui offre à qui.
 */

import { state } from '../state.js';
import { createTicket, ticketUrl } from '../ticket.js';
import { qrSvg, qrCardPng } from '../qr.js';
import { $ } from '../utils.js';
import { askPinCheck } from './pin-dialog.js';
import { view } from './view-state.js';
import { render } from './render.js';

/** Liens déjà fabriqués pour le tirage en cours (gardés en mémoire seulement). */
let cache = new Map();
let cacheFor = null;

/** Participant affiché dans la fenêtre, avec son lien et son image. */
let current = null;

async function linkFor(giver) {
  if (cacheFor !== state.results) {
    cache = new Map();
    cacheFor = state.results;
  }
  if (!cache.has(giver)) {
    const token = await createTicket({ giver, receiver: state.results[giver], drawnAt: state.drawnAt });
    cache.set(giver, ticketUrl(token, location.href));
  }
  return cache.get(giver);
}

const messageFor = (giver, url) =>
  `Salut ${giver} ! 🎁 Voici ton tirage au sort secret. ` +
  `Scanne le QR code ou clique sur ce lien (ne le montre à personne) :\n${url}`;

const fileNameFor = (giver) =>
  `tirage-${giver.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-').toLowerCase()}.png`;

async function onShowLinks() {
  const ok = await askPinCheck({
    title: 'Envoyer les liens',
    text: 'Chaque participant recevra un QR code et un lien qui ne montrent que son propre résultat.',
    confirmLabel: 'Voir les liens',
  });
  if (!ok) return;

  view.linksVisible = true;
  render();
  $('hide-links-btn').focus();
}

function onHideLinks() {
  view.linksVisible = false;
  render();
  $('show-links-btn').focus();
}

async function openShare(giver) {
  const url = await linkFor(giver);
  current = { giver, url, png: qrCardPng({ title: `Pour ${giver}`, url }) };
  current.png.catch(() => {}); // l'erreur éventuelle est gérée au moment du clic

  $('share-title').textContent = `Pour ${giver}`;
  $('share-qr').replaceChildren(qrSvg(url, `QR code du tirage de ${giver}`));
  $('share-link').href = url;
  $('share-link').textContent = url;
  $('share-whatsapp').href = `https://wa.me/?text=${encodeURIComponent(messageFor(giver, url))}`;
  $('share-status').textContent = '';
  $('share-native-btn').hidden = typeof navigator.share !== 'function';

  $('share-dialog').showModal();
  $('share-close-btn').focus();
}

function onListClick(event) {
  const button = event.target.closest('button[data-index]');
  if (button && state.results) openShare(state.names[button.dataset.index]);
}

const setStatus = (text) => {
  $('share-status').textContent = text;
};

async function onCopy() {
  if (!current) return;
  try {
    await navigator.clipboard.writeText(messageFor(current.giver, current.url));
    setStatus('Message et lien copiés : colle-les dans un SMS, un e-mail…');
  } catch {
    setStatus('Copie impossible ici : sélectionne le lien à la main.');
  }
}

async function onDownload() {
  if (!current) return;
  try {
    const blob = await current.png;
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = fileNameFor(current.giver);
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 10_000);
    setStatus('Image enregistrée (QR code + lien) : tu peux l\'envoyer ou l\'imprimer.');
  } catch {
    setStatus("Impossible de créer l'image sur ce navigateur.");
  }
}

/** Partage natif (téléphone, Windows) : l'image du QR code ET le message avec le lien cliquable. */
async function onNativeShare() {
  if (!current) return;
  const text = messageFor(current.giver, current.url);
  try {
    const blob = await current.png;
    const file = new File([blob], fileNameFor(current.giver), { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text });
    } else {
      await navigator.share({ text });
    }
  } catch (error) {
    if (error?.name !== 'AbortError') setStatus('Partage impossible ici : utilise WhatsApp ou « Copier ».');
  }
}

function onClose() {
  $('share-dialog').close();
}

/** À la fermeture, on retire le lien et le QR code de la page. */
function onDialogClosed() {
  current = null;
  $('share-qr').replaceChildren();
  $('share-link').removeAttribute('href');
  $('share-link').textContent = '';
  $('share-whatsapp').removeAttribute('href');
}

export function initShare() {
  $('show-links-btn').addEventListener('click', onShowLinks);
  $('hide-links-btn').addEventListener('click', onHideLinks);
  $('links-list').addEventListener('click', onListClick);
  $('share-copy-btn').addEventListener('click', onCopy);
  $('share-download-btn').addEventListener('click', onDownload);
  $('share-native-btn').addEventListener('click', onNativeShare);
  $('share-close-btn').addEventListener('click', onClose);
  $('share-dialog').addEventListener('close', onDialogClosed);
}
