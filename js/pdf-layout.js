/**
 * Reconstitution de la mise en page d'un PDF à partir des morceaux de texte positionnés.
 * Gère les listes simples, les listes numérotées et les tableaux à plusieurs colonnes.
 * Aucune dépendance au DOM ni à pdf.js : facile à tester.
 *
 * Un « morceau » (item) : { text, x, y, width, height }, coordonnées PDF (y vers le haut).
 */

/** Écart vertical maximal pour que deux morceaux soient sur la même ligne. */
const SAME_LINE_TOLERANCE = 3;

/** Un écart horizontal plus grand que (taille du texte × ce facteur) sépare deux cellules. */
const CELL_GAP_FACTOR = 2;

/** Cellule qui ne contient qu'un numéro : « 12 », « 12. », « 12) ». */
const NUMBER_CELL = /^(\d{1,4})\s*[.)\-:]?$/;

/** Numéro en début de texte : « 12. Awa », « 12) Awa », « 12 - Awa ». */
const NUMBER_PREFIX = /^(\d{1,4})\s*[.)\-:]?\s+(?=\S)/;

/** Puce en début de texte : « - Awa », « • Awa ». */
const BULLET_PREFIX = /^[-•*·▪●]\s*/;

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

/** Regroupe les morceaux par ligne, de haut en bas, chaque ligne triée de gauche à droite. */
function groupRows(items) {
  const rows = [];
  for (const item of items) {
    if (!item.text?.trim()) continue;
    let row = rows.find((r) => Math.abs(r.y - item.y) < SAME_LINE_TOLERANCE);
    if (!row) {
      row = { y: item.y, items: [] };
      rows.push(row);
    }
    row.items.push(item);
  }
  return rows
    .sort((a, b) => b.y - a.y)
    .map((row) => row.items.sort((a, b) => a.x - b.x));
}

/** Fusionne les morceaux proches d'une ligne en cellules ; un grand écart ouvre une nouvelle cellule. */
function splitCells(rowItems) {
  const cells = [];
  for (const item of rowItems) {
    const size = item.height || 10;
    // Si pdf.js ne donne pas de largeur, on l'estime à partir du nombre de caractères.
    const width = item.width || item.text.length * size * 0.5;
    const previous = cells.at(-1);
    const gap = previous ? item.x - previous.right : Infinity;
    // Un numéro seul après du texte commence toujours une nouvelle cellule (colonne « N° » suivante).
    const startsNumberCell = previous && NUMBER_CELL.test(item.text.trim()) && !NUMBER_CELL.test(previous.text.trim());

    if (gap < size * CELL_GAP_FACTOR && !startsNumberCell) {
      const needsSpace = gap > size * 0.1 && !previous.text.endsWith(' ') && !item.text.startsWith(' ');
      previous.text += (needsSpace ? ' ' : '') + item.text;
      previous.right = Math.max(previous.right, item.x + width);
    } else {
      cells.push({ x: item.x, right: item.x + width, text: item.text });
    }
  }
  return cells;
}

/** Nettoie un texte et extrait son éventuel numéro en tête. */
function normalize(entry) {
  let text = entry.text.replace(/\s+/g, ' ').trim();
  let number = entry.number;

  const prefix = NUMBER_PREFIX.exec(text);
  if (prefix) {
    number ??= Number(prefix[1]);
    text = text.slice(prefix[0].length);
  }
  text = text.replace(BULLET_PREFIX, '').trim();
  return { ...entry, text, number };
}

/**
 * Transforme les cellules d'une ligne en entrées { text, number, x }.
 * Une cellule « numéro » est rattachée au texte qui la suit (colonne « N° » d'un tableau).
 */
function rowToEntries(cells) {
  const entries = [];
  let current = null;

  for (const cell of cells) {
    const text = cell.text.trim();
    const numberMatch = NUMBER_CELL.exec(text);

    if (numberMatch) {
      current = { number: Number(numberMatch[1]), text: '', x: cell.x };
      entries.push(current);
    } else if (current && !current.text) {
      current.text = text;
    } else {
      current = { number: null, text, x: cell.x };
      entries.push(current);
    }
  }

  return entries.map(normalize).filter((entry) => entry.text);
}

/** Nombre de colonnes le plus fréquent parmi les lignes qui en ont plusieurs. */
function detectColumnCount(rows) {
  const counts = new Map();
  for (const row of rows) {
    if (row.length > 1) counts.set(row.length, (counts.get(row.length) ?? 0) + 1);
  }
  let best = 1;
  let bestCount = 0;
  for (const [columns, count] of counts) {
    if (count > bestCount) [best, bestCount] = [columns, count];
  }
  return bestCount >= 2 ? best : 1;
}

/**
 * Remet une page dans l'ordre de lecture : le texte au-dessus du tableau,
 * puis chaque colonne de haut en bas, puis le texte en dessous.
 */
function orderPage(rows) {
  const columnCount = detectColumnCount(rows);
  if (columnCount === 1) return rows.flat();

  const tableRowIndexes = rows
    .map((row, index) => (row.length === columnCount ? index : -1))
    .filter((index) => index >= 0);
  const first = tableRowIndexes[0];
  const last = tableRowIndexes.at(-1);

  const anchors = Array.from({ length: columnCount }, (_, column) =>
    median(tableRowIndexes.map((index) => rows[index][column].x)),
  );
  const nearestColumn = (x) =>
    anchors.reduce((best, anchor, i) => (Math.abs(anchor - x) < Math.abs(anchors[best] - x) ? i : best), 0);

  const before = [];
  const after = [];
  const columns = anchors.map(() => []);

  rows.forEach((row, index) => {
    if (index < first) before.push(...row);
    else if (index > last) after.push(...row);
    else row.forEach((entry) => columns[nearestColumn(entry.x)].push(entry));
  });

  return [...before, ...columns.flat(), ...after];
}

/**
 * Si la liste est numérotée, range les entrées numérotées dans l'ordre des numéros
 * (sans déplacer les titres et autres lignes non numérotées).
 */
function sortByNumber(entries) {
  const slots = entries
    .map((entry, index) => (entry.number != null ? index : -1))
    .filter((index) => index >= 0);
  const numbers = slots.map((index) => entries[index].number);
  if (slots.length < 2 || new Set(numbers).size !== numbers.length) return entries;

  const sorted = slots.map((index) => entries[index]).sort((a, b) => a.number - b.number);
  const result = [...entries];
  slots.forEach((slot, i) => { result[slot] = sorted[i]; });
  return result;
}

/**
 * Point d'entrée : à partir des morceaux de texte de chaque page,
 * renvoie la liste des textes dans l'ordre de lecture.
 * @param {Array<Array<{text: string, x: number, y: number, width?: number, height?: number}>>} pages
 * @returns {string[]}
 */
export function extractEntries(pages) {
  const entries = pages.flatMap((items) =>
    orderPage(groupRows(items).map((rowItems) => rowToEntries(splitCells(rowItems)))),
  );
  return sortByNumber(entries).map((entry) => entry.text);
}
