/**
 * Algorithme du tirage au sort (aucune dépendance au DOM, facile à tester).
 *
 * Le tirage est un « couplage parfait » dans un graphe biparti (donneurs → receveurs) :
 * on utilise l'algorithme de Kuhn (chemins augmentants) avec un ordre aléatoire.
 * - rapide : quelques millisecondes même avec 500 participants et beaucoup d'exclusions ;
 * - exact : il ne répond « impossible » que si aucun tirage valide n'existe vraiment.
 */

/* Réserve de nombres aléatoires cryptographiques, remplie par paquets (bien plus rapide). */
const pool = new Uint32Array(4096);
let poolIndex = pool.length;

function randomUint32() {
  if (poolIndex === pool.length) {
    crypto.getRandomValues(pool);
    poolIndex = 0;
  }
  return pool[poolIndex++];
}

/** Entier aléatoire dans [0, max[, tiré avec le générateur cryptographique du navigateur. */
export function randomInt(max) {
  // Rejet des valeurs du haut de l'intervalle pour que chaque résultat ait la même chance.
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  let value;
  do {
    value = randomUint32();
  } while (value >= limit);
  return value % max;
}

/** Mélange un tableau sur place (algorithme de Fisher-Yates) et le renvoie. */
export function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

/** Vrai si `giver` n'a pas le droit d'offrir à `receiver`. */
export function isForbidden(giver, receiver, exclusions) {
  if (giver === receiver) return true;
  return exclusions.some(
    ([a, b]) => (a === giver && b === receiver) || (a === receiver && b === giver),
  );
}

const range = (n) => Array.from({ length: n }, (_, i) => i);

/**
 * Attribue à chaque participant une personne à qui offrir un cadeau.
 * Chacun reçoit exactement un nom, jamais le sien, et en respectant les exclusions.
 *
 * @param {string[]} names
 * @param {Array<[string, string]>} exclusions
 * @returns {Record<string, string> | null} null si aucun tirage n'est possible
 */
export function drawAssignments(names, exclusions = []) {
  const n = names.length;
  if (n < 2) return null;

  // Exclusions rangées dans un Set : vérification instantanée, quel que soit leur nombre.
  const indexOf = new Map(names.map((name, i) => [name, i]));
  const banned = new Set();
  for (const [a, b] of exclusions) {
    const i = indexOf.get(a);
    const j = indexOf.get(b);
    if (i === undefined || j === undefined) continue;
    banned.add(i * n + j);
    banned.add(j * n + i);
  }

  // Pour chaque donneur, les receveurs autorisés, dans un ordre aléatoire.
  const allowed = range(n).map((giver) =>
    shuffle(range(n).filter((receiver) => receiver !== giver && !banned.has(giver * n + receiver))),
  );
  if (allowed.some((list) => list.length === 0)) return null; // quelqu'un ne peut offrir à personne

  const giverOf = new Int32Array(n).fill(-1);

  // Cherche un receveur pour `giver`, quitte à réattribuer un receveur déjà pris.
  const assign = (giver, visited) => {
    for (const receiver of allowed[giver]) {
      if (visited[receiver]) continue;
      visited[receiver] = 1;
      if (giverOf[receiver] === -1 || assign(giverOf[receiver], visited)) {
        giverOf[receiver] = giver;
        return true;
      }
    }
    return false;
  };

  for (const giver of shuffle(range(n))) {
    if (!assign(giver, new Uint8Array(n))) return null;
  }

  // Objet sans prototype : un participant nommé « __proto__ » ou « constructor » ne casse rien.
  const result = Object.create(null);
  giverOf.forEach((giver, receiver) => {
    result[names[giver]] = names[receiver];
  });
  return result;
}
