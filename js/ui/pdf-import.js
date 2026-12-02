/**
 * Import d'une liste de noms depuis un PDF : sélection du fichier,
 * glisser-déposer, puis vérification des lignes avant l'ajout.
 */

import { hasName, isLocked } from '../state.js';
import { isPdfFile, readPdfLines, linesToCandidates, PdfLimitError } from '../pdf-reader.js';
import { $, escapeHtml, showMessage, currentMessage } from '../utils.js';
import { addNamesAndRender, LOCKED_MESSAGE } from './participants.js';

function showPanel(candidates, fileName) {
  $('import-list').innerHTML = candidates
    .map(({ text, checked }, i) => `
      <li>
        <input type="checkbox"${checked ? ' checked' : ''} aria-label="Garder cette ligne">
        <input type="text" value="${escapeHtml(text)}" aria-label="Nom ${i + 1}">
      </li>`)
    .join('');

  $('import-info').textContent =
    `${candidates.length} lignes trouvées dans « ${fileName} ». ` +
    'Vérifie les cases, corrige un nom si besoin, puis ajoute.';
  $('import-panel').hidden = false;
  $('import-btn').focus();
}

function hidePanel() {
  $('import-panel').hidden = true;
  $('import-list').innerHTML = '';
}

async function importFile(file) {
  if (!file) return;
  if (isLocked()) {
    showMessage(LOCKED_MESSAGE);
    return;
  }
  if (!isPdfFile(file)) {
    showMessage("Ce fichier n'est pas un PDF.");
    return;
  }

  showMessage('Lecture du PDF…');
  try {
    const lines = await readPdfLines(file);
    const candidates = linesToCandidates(lines, hasName);

    if (!candidates.length) {
      showMessage("Aucun texte trouvé dans ce PDF. S'il s'agit d'un document scanné (une photo), tape les noms à la main.");
      return;
    }
    showMessage('');
    showPanel(candidates, file.name);
  } catch (error) {
    showMessage(error instanceof PdfLimitError
      ? error.message
      : 'Impossible de lire ce PDF. Il est peut-être protégé ou abîmé.');
  }
}

const checkboxes = () => [...$('import-list').querySelectorAll('input[type="checkbox"]')];

function onConfirmImport() {
  const names = [...$('import-list').children]
    .filter((li) => li.querySelector('input[type="checkbox"]').checked)
    .map((li) => li.querySelector('input[type="text"]').value.trim())
    .filter(Boolean);

  if (!names.length) {
    showMessage('Aucun nom coché.');
    return;
  }

  hidePanel();
  addNamesAndRender(names.join('\n'));
  if (!currentMessage()) showMessage(`${names.length} noms ajoutés depuis le PDF.`);
}

function initDropZone() {
  const zone = $('pdf-drop');

  for (const type of ['dragenter', 'dragover']) {
    zone.addEventListener(type, (event) => {
      event.preventDefault();
      zone.classList.add('is-over');
    });
  }
  for (const type of ['dragleave', 'drop']) {
    zone.addEventListener(type, () => zone.classList.remove('is-over'));
  }
  zone.addEventListener('drop', (event) => {
    event.preventDefault();
    importFile(event.dataTransfer.files[0]);
  });
}

export function initPdfImport() {
  $('pdf-input').addEventListener('change', (event) => {
    importFile(event.target.files[0]);
    event.target.value = ''; // permet de réimporter le même fichier
  });

  initDropZone();

  $('check-all-btn').addEventListener('click', () => checkboxes().forEach((box) => { box.checked = true; }));
  $('uncheck-all-btn').addEventListener('click', () => checkboxes().forEach((box) => { box.checked = false; }));
  $('import-cancel-btn').addEventListener('click', hidePanel);
  $('import-btn').addEventListener('click', onConfirmImport);
}
