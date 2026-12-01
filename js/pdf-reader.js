/**
 * Lecture d'un PDF et extraction des lignes qui ressemblent à des noms.
 * La bibliothèque pdf.js n'est téléchargée qu'au premier import.
 */

const PDFJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';

/** Lignes ignorées par défaut : titres et en-têtes de colonnes. */
const HEADER_PATTERN = /^(liste|nom|noms|prénom|prenom|participants?|page|total|date|n°|numéro|numero)\b/i;

/** Numéros (« 1. », « 2) ») et puces (« - », « • ») en début de ligne. */
const PREFIX_PATTERN = /^\s*(\d+\s*[.)\-:]?|[-•*·▪●])\s*/;

const MAX_NAME_LENGTH = 40;

/** Écart vertical maximal pour considérer deux morceaux de texte sur la même ligne. */
const SAME_LINE_TOLERANCE = 3;

let pdfjsPromise = null;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

function loadPdfJs() {
  // Le worker est chargé en premier : il sert de secours si le navigateur refuse le Web Worker.
  pdfjsPromise ??= loadScript(`${PDFJS_CDN}pdf.worker.min.js`)
    .then(() => loadScript(`${PDFJS_CDN}pdf.min.js`))
    .then(() => {
      const lib = window.pdfjsLib;
      lib.GlobalWorkerOptions.workerSrc = `${PDFJS_CDN}pdf.worker.min.js`;
      return lib;
    });
  return pdfjsPromise;
}

export const isPdfFile = (file) => /pdf$/i.test(file.type) || /\.pdf$/i.test(file.name);

/** Reconstitue les lignes d'une page à partir des positions des morceaux de texte. */
function pageToLines(textContent) {
  const rows = [];

  for (const item of textContent.items) {
    if (!item.str?.trim()) continue;
    const x = item.transform[4];
    const y = item.transform[5];

    let row = rows.find((r) => Math.abs(r.y - y) < SAME_LINE_TOLERANCE);
    if (!row) {
      row = { y, parts: [] };
      rows.push(row);
    }
    row.parts.push({ x, text: item.str });
  }

  return rows
    .sort((a, b) => b.y - a.y) // de haut en bas
    .map((row) => row.parts.sort((a, b) => a.x - b.x).map((p) => p.text).join(' '));
}

/** Extrait toutes les lignes de texte d'un fichier PDF. */
export async function readPdfLines(file) {
  const pdfjs = await loadPdfJs();
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const lines = [];

  for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
    const page = await doc.getPage(pageNumber);
    lines.push(...pageToLines(await page.getTextContent()));
  }
  return lines;
}

const cleanLine = (line) => line.replace(PREFIX_PATTERN, '').replace(/\s+/g, ' ').trim();

/**
 * Transforme les lignes brutes en candidats à cocher.
 * @param {string[]} lines
 * @param {(name: string) => boolean} isAlreadyInList
 * @returns {Array<{ text: string, checked: boolean }>}
 */
export function linesToCandidates(lines, isAlreadyInList) {
  const seen = new Set();
  const candidates = [];

  for (const line of lines) {
    const text = cleanLine(line);
    const key = text.toLowerCase();
    if (!text || !/\p{L}/u.test(text) || seen.has(key)) continue;
    seen.add(key);

    const looksLikeName = text.length <= MAX_NAME_LENGTH && !HEADER_PATTERN.test(text);
    candidates.push({ text, checked: looksLikeName && !isAlreadyInList(text) });
  }
  return candidates;
}
