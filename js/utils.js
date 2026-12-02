/**
 * Petites fonctions utilitaires partagées par toute l'application.
 */

/** Raccourci pour document.getElementById. */
export const $ = (id) => document.getElementById(id);

const HTML_ENTITIES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** Échappe une chaîne avant de l'insérer dans du HTML (protège contre l'injection). */
export const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => HTML_ENTITIES[char]);

/**
 * Nettoie un nom : forme Unicode standard (NFC), suppression des caractères invisibles
 * (zéro-largeur, inversion de sens d'écriture, caractères de contrôle) et des espaces en trop.
 * Empêche deux noms identiques à l'écran d'être vus comme différents.
 */
export const normalizeName = (value) =>
  String(value)
    .normalize('NFC')
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();

/** Compare deux noms sans tenir compte des majuscules. */
export const sameName = (a, b) => a.toLowerCase() === b.toLowerCase();

/** Affiche un message d'information à l'utilisateur. */
export const showMessage = (text) => {
  $('message').textContent = text;
};

/** Renvoie le message actuellement affiché. */
export const currentMessage = () => $('message').textContent;
