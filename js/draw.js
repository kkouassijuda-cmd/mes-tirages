/**
 * Algorithme du tirage au sort (aucune dépendance au DOM, facile à tester).
 */

const MAX_STEPS = 200_000;

/** Vrai si `giver` n'a pas le droit d'offrir à `receiver`. */
export function isForbidden(giver, receiver, exclusions) {
  if (giver === receiver) return true;
  return exclusions.some(
    ([a, b]) => (a === giver && b === receiver) || (a === receiver && b === giver),
  );
}

/** Mélange un tableau sur place (algorithme de Fisher-Yates) et le renvoie. */
export function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

/**
 * Attribue à chaque participant une personne à qui offrir un cadeau.
 * Chacun reçoit exactement un nom, jamais le sien, et en respectant les exclusions.
 *
 * @param {string[]} names
 * @param {Array<[string, string]>} exclusions
 * @returns {Record<string, string> | null} null si aucun tirage n'est possible
 */
export function drawAssignments(names, exclusions = []) {
  const givers = shuffle([...names]);
  const taken = new Set();
  const result = {};
  let steps = 0;

  // Retour sur trace : on essaie un receveur, et on revient en arrière en cas d'impasse.
  const assign = (index) => {
    if (++steps > MAX_STEPS) return false;
    if (index === givers.length) return true;

    const giver = givers[index];
    const candidates = shuffle(
      names.filter((name) => !taken.has(name) && !isForbidden(giver, name, exclusions)),
    );

    for (const receiver of candidates) {
      result[giver] = receiver;
      taken.add(receiver);
      if (assign(index + 1)) return true;
      taken.delete(receiver);
    }
    return false;
  };

  return assign(0) ? result : null;
}
