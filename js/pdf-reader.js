/**
 * Lecture d'un PDF et sélection des lignes qui ressemblent à des noms.
 * La bibliothèque pdf.js n'est téléchargée qu'au premier import.
 */

import { extractEntries } from './pdf-layout.js';

const PDFJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';

/** Lignes décochées par défaut : titres et en-têtes de colonnes. */
const HEADER_PATTERN =
  /^(liste|noms?|prénoms?|prenoms?|participants?|page|total|date|n°|numéro|numero)(?=$|[\s:.,'’-])/i;

const MAX_NAME_LENGTH = 40;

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

/** Convertit un morceau de texte pdf.js en { text, x, y, width, height }. */
const toItem = (item) => ({
  text: item.str,
  x: item.transform[4],
  y: item.transform[5],
  width: item.width,
  height: item.height || Math.abs(item.transform[3]),
});

/** Extrait les textes d'un fichier PDF dans l'ordre de lecture (colonnes et numéros compris). */
export async function readPdfLines(file) {
  const pdfjs = await loadPdfJs();
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages = [];

  for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
    const page = await doc.getPage(pageNumber);
    const { items } = await page.getTextContent();
    pages.push(items.filter((item) => 'str' in item).map(toItem));
  }
  return extractEntries(pages);
}

/**
 * Transforme les textes en candidats à cocher (sans doublons).
 * @param {string[]} lines
 * @param {(name: string) => boolean} isAlreadyInList
 * @returns {Array<{ text: string, checked: boolean }>}
 */
export function linesToCandidates(lines, isAlreadyInList) {
  const seen = new Set();
  const candidates = [];

  for (const line of lines) {
    const text = line.replace(/\s+/g, ' ').trim();
    const key = text.toLowerCase();
    if (!text || !/\p{L}/u.test(text) || seen.has(key)) continue;
    seen.add(key);

    const looksLikeName = text.length <= MAX_NAME_LENGTH && !HEADER_PATTERN.test(text);
    candidates.push({ text, checked: looksLikeName && !isAlreadyInList(text) });
  }
  return candidates;
}
