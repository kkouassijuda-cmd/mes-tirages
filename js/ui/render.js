/**
 * Affichage : met à jour toute la page à partir de l'état, puis sauvegarde.
 */

import { state, saveState, isLocked } from '../state.js';
import { $, escapeHtml } from '../utils.js';
import { view } from './view-state.js';

function renderParticipants(names, locked) {
  $('names-list').innerHTML = names
    .map((name, i) => `
      <li>
        ${escapeHtml(name)}
        <button type="button" data-index="${i}" aria-label="Retirer ${escapeHtml(name)}"${locked ? ' disabled' : ''}>×</button>
      </li>`)
    .join('');

  $('names-empty').hidden = names.length > 0;
}

function renderExclusions(names, exclusions, locked) {
  const options = names
    .map((name, i) => `<option value="${i}">${escapeHtml(name)}</option>`)
    .join('');

  $('exclusion-a').innerHTML = options;
  $('exclusion-b').innerHTML = options;
  if (names.length > 1) $('exclusion-b').value = '1';

  $('exclusions-list').innerHTML = exclusions
    .map(([a, b], i) => `
      <li>
        ${escapeHtml(a)} ✕ ${escapeHtml(b)}
        <button type="button" data-index="${i}" aria-label="Retirer l'exclusion"${locked ? ' disabled' : ''}>×</button>
      </li>`)
    .join('');
}

/** Pendant un tirage, la liste est verrouillée : sinon la modifier effacerait le tirage. */
function renderLock(locked) {
  const controls = [
    $('name-input'), $('pdf-input'), $('exclusion-a'), $('exclusion-b'),
    ...document.querySelectorAll('#add-form button[type="submit"], #exclusion-form button'),
  ];
  for (const control of controls) control.disabled = locked;
  $('pdf-drop').classList.toggle('is-disabled', locked);
  $('lock-note').hidden = !locked;
  if (locked) $('import-panel').hidden = true;
}

function renderDraw({ names, results, seen }) {
  const hasDraw = Boolean(results);

  $('results-zone').hidden = !hasDraw;
  $('reset-btn').hidden = !hasDraw;
  $('draw-hint').hidden = hasDraw;
  $('draw-btn').textContent = hasDraw ? 'Refaire un tirage' : 'Lancer le tirage';
  $('draw-btn').disabled = names.length < 2;

  const showResults = hasDraw && view.resultsVisible;
  $('results-panel').hidden = !showResults;
  $('show-results-btn').hidden = showResults;
  // Le tableau n'existe dans la page que lorsque l'organisateur l'a déverrouillé.
  $('results-table').innerHTML = showResults
    ? names.map((name) => `<tr><td>${escapeHtml(name)}</td><td>${escapeHtml(results[name])}</td></tr>`).join('')
    : '';

  const showLinks = hasDraw && view.linksVisible;
  $('links-panel').hidden = !showLinks;
  $('show-links-btn').hidden = showLinks;
  // Seulement les prénoms : la liste ne révèle pas qui offre à qui.
  $('links-list').innerHTML = showLinks
    ? names.map((name, i) => `
        <li>
          <span>${escapeHtml(name)}</span>
          <button type="button" class="btn-ghost" data-index="${i}">QR code et lien</button>
        </li>`).join('')
    : '';

  if (!hasDraw) {
    $('tags').innerHTML = '';
    return;
  }

  $('tags').innerHTML = names
    .map((name, i) => {
      const isSeen = seen.includes(name);
      return `
        <button type="button" class="tag${isSeen ? ' is-seen' : ''}" data-index="${i}">
          <span class="tag__name">${escapeHtml(name)}</span>
          <span class="tag__status">${isSeen ? 'Déjà regardé' : 'Clique pour voir'}</span>
        </button>`;
    })
    .join('');
}

export function render() {
  const locked = isLocked();
  renderParticipants(state.names, locked);
  renderExclusions(state.names, state.exclusions, locked);
  renderLock(locked);
  renderDraw(state);
  saveState();
}
