/**
 * État d'affichage qui ne doit jamais être sauvegardé.
 * Le tableau de tous les résultats n'est visible qu'après le code organisateur,
 * et redevient caché à chaque rechargement de la page.
 */
export const view = {
  resultsVisible: false,
  linksVisible: false, // liste des liens / QR codes à envoyer
};
