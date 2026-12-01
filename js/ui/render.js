/**
 * Affichage : met à jour toute la page à partir de l'état, puis sauvegarde.
 */

import { state, saveState } from '../state.js';
import { $, escapeHtml } from '../utils.js';

function renderParticipants(names) {
  $('names-list').innerHTML = names
    .map((name, i) => `
      <li>
        ${escapeHtml(name)}
        <button type="button" data-index="${i}" aria-label="Retirer ${escapeHtml(name)}">×</button>
      </li>`)
    .join('');

  $('names-empty').hidden = names.length > 0;
}

function renderExclusions(names, exclusions) {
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
        <button type="button" data-index="${i}" aria-label="Retirer l'exclusion">×</button>
      </li>`)
    .join('');
}

function renderDraw({ names, results, seen }) {
  const hasDraw = Boolean(results);

  $('results-zone').hidden = !hasDraw;
  $('reset-btn').hidden = !hasDraw;
  $('draw-btn').textContent = hasDraw ? 'Refaire un tirage' : 'Lancer le tirage';
  $('draw-btn').disabled = names.length < 2;

  if (!hasDraw) {
    $('all-results').open = false;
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

  $('results-table').innerHTML = names
    .map((name) => `<tr><td>${escapeHtml(name)}</td><td>${escapeHtml(results[name])}</td></tr>`)
    .join('');
}

export function render() {
  renderParticipants(state.names);
  renderExclusions(state.names, state.exclusions);
  renderDraw(state);
  saveState();
}
