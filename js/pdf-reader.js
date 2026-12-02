/**
 * Lecture d'un PDF et sélection des lignes qui ressemblent à des noms.
 * La bibliothèque pdf.js est hébergée avec le site (dossier vendor/) et n'est
 * chargée qu'au premier import.
 */

import { extractEntries } from './pdf-layout.js';

/** pdf.js est servi par notre propre site : aucun script ne vient d'un domaine tiers. */
const PDFJS_SCRIPT = new URL('../vendor/pdfjs/pdf.min.js', import.meta.url).href;
const PDFJS_WORKER = new URL('../vendor/pdfjs/pdf.worker.min.js', import.meta.url).href;

/** Limites contre les fichiers énormes qui bloqueraient le navigateur. */
export const MAX_PDF_SIZE_MB = 10;
export const MAX_PDF_PAGES = 50;

/** Erreur « fichier trop gros » : son message peut être montré tel quel à l'utilisateur. */
export class PdfLimitError extends Error {}

/** Lignes décochées par défaut : titres et en-têtes de colonnes. */
const HEADER_PATTERN =
  /^(liste|noms?|prénoms?|prenoms?|participants?|page|total|date|n°|numéro|numero)(?=$|[\s:.,'’-])/i;

const MAX_NAME_LENGTH = 40;

/** Nombre maximal de lignes proposées à l'utilisateur après lecture d'un PDF. */
const MAX_CANDIDATES = 1000;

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
  pdfjsPromise ??= loadScript(PDFJS_SCRIPT).then(() => {
    const lib = window.pdfjsLib;
    // Le PDF est analysé dans un Web Worker, à part de la page.
    lib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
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
  if (file.size > MAX_PDF_SIZE_MB * 1024 * 1024) {
    throw new PdfLimitError(`Ce PDF est trop lourd (maximum ${MAX_PDF_SIZE_MB} Mo).`);
  }

  const pdfjs = await loadPdfJs();
  const doc = await pdfjs.getDocument({
    data: await file.arrayBuffer(),
    // Sécurité (CVE-2024-4367) : interdit à pdf.js de générer du code à partir des polices du PDF.
    isEvalSupported: false,
  }).promise;

  if (doc.numPages > MAX_PDF_PAGES) {
    await doc.destroy();
    throw new PdfLimitError(`Ce PDF a trop de pages (maximum ${MAX_PDF_PAGES}).`);
  }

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
    if (candidates.length >= MAX_CANDIDATES) break;
    const text = line.replace(/\s+/g, ' ').trim();
    const key = text.toLowerCase();
    if (!text || !/\p{L}/u.test(text) || seen.has(key)) continue;
    seen.add(key);

    const looksLikeName = text.length <= MAX_NAME_LENGTH && !HEADER_PATTERN.test(text);
    candidates.push({ text, checked: looksLikeName && !isAlreadyInList(text) });
  }
  return candidates;
}
