/**
 * « Billet » personnel : le résultat d'un seul participant, chiffré dans un lien.
 *
 * Le lien ressemble à  https://…/voir.html#<billet>
 * Tout ce qui suit le # reste dans le navigateur : il n'est jamais envoyé au serveur.
 * Le billet contient une clé AES aléatoire + le résultat chiffré avec cette clé :
 * on ne peut pas lire le nom en regardant le lien, il faut l'ouvrir.
 * (Sans serveur, celui qui possède le lien possède le secret, comme une enveloppe.)
 */

import { normalizeName } from './utils.js';

const VERSION = 1;
const KEY_BYTES = 16;
const IV_BYTES = 12;
const TAG_BYTES = 16;
const MAX_TOKEN_LENGTH = 1000;
const MAX_NAME_LENGTH = 60;

const toBase64Url = (bytes) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const fromBase64Url = (text) =>
  Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0));

const importKey = (raw, usage) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, [usage]);

const isCleanName = (value) =>
  typeof value === 'string' && value !== '' && value.length <= MAX_NAME_LENGTH && value === normalizeName(value);

/**
 * Fabrique le billet d'un participant.
 * @param {{ giver: string, receiver: string, drawnAt: number }} ticket
 * @returns {Promise<string>}
 */
export async function createTicket({ giver, receiver, drawnAt }) {
  const key = crypto.getRandomValues(new Uint8Array(KEY_BYTES));
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const data = new TextEncoder().encode(JSON.stringify([VERSION, giver, receiver, drawnAt]));
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await importKey(key, 'encrypt'), data),
  );

  const bytes = new Uint8Array(KEY_BYTES + IV_BYTES + cipher.length);
  bytes.set(key, 0);
  bytes.set(iv, KEY_BYTES);
  bytes.set(cipher, KEY_BYTES + IV_BYTES);
  return toBase64Url(bytes);
}

/**
 * Lit un billet. Renvoie null s'il est abîmé, modifié ou invalide.
 * @returns {Promise<{ giver: string, receiver: string, drawnAt: number } | null>}
 */
export async function readTicket(token) {
  if (typeof token !== 'string' || token.length > MAX_TOKEN_LENGTH || !/^[\w-]+$/.test(token)) return null;
  try {
    const bytes = fromBase64Url(token);
    if (bytes.length <= KEY_BYTES + IV_BYTES + TAG_BYTES) return null;

    const key = await importKey(bytes.slice(0, KEY_BYTES), 'decrypt');
    const iv = bytes.slice(KEY_BYTES, KEY_BYTES + IV_BYTES);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, bytes.slice(KEY_BYTES + IV_BYTES));

    const data = JSON.parse(new TextDecoder().decode(plain));
    if (!Array.isArray(data) || data.length !== 4) return null;
    const [version, giver, receiver, drawnAt] = data;
    if (version !== VERSION || !isCleanName(giver) || !isCleanName(receiver) || giver === receiver) return null;
    if (!Number.isInteger(drawnAt) || drawnAt < 0) return null;
    return { giver, receiver, drawnAt };
  } catch {
    // Lien tronqué ou modifié : le chiffrement AES-GCM le détecte.
    return null;
  }
}

/** Adresse complète de la page participant pour ce billet. */
export function ticketUrl(token, pageUrl) {
  const url = new URL('voir.html', pageUrl);
  url.search = '';
  url.hash = token;
  return url.href;
}
