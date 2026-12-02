import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawAssignments } from '../js/draw.js';
import { sanitizeState, MAX_PARTICIPANTS, MAX_NAME_LENGTH } from '../js/state.js';
import { escapeHtml, normalizeName } from '../js/utils.js';

test('escapeHtml neutralise les balises et les guillemets', () => {
  assert.equal(
    escapeHtml('<img src=x onerror="alert(1)">\'&'),
    '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;&#39;&amp;',
  );
});

test('des participants nommés __proto__ ou constructor ne cassent pas le tirage', () => {
  const names = ['__proto__', 'constructor', 'toString', 'Awa'];
  for (let run = 0; run < 50; run++) {
    const result = drawAssignments(names);
    assert.deepEqual(Object.keys(result).sort(), [...names].sort());
    for (const giver of names) assert.ok(names.includes(result[giver]) && result[giver] !== giver);
  }
});

test('sanitizeState rejette les données sauvegardées invalides', () => {
  assert.deepEqual(sanitizeState(null).names, []);
  assert.deepEqual(sanitizeState({ names: 'pas un tableau' }).names, []);

  const state = sanitizeState({
    names: ['Awa', 42, '', 'awa', 'x'.repeat(MAX_NAME_LENGTH + 1), { a: 1 }, 'Marc'],
    exclusions: [['Awa', 'Marc'], ['Awa', 'Inconnu'], 'n\'importe quoi', ['Awa', 'Awa']],
    results: { Awa: 'Awa', Marc: 'Awa' }, // tirage incohérent : Awa se tire elle-même
    seen: ['Awa'],
  });
  assert.deepEqual(state.names, ['Awa', 'Marc']);
  assert.deepEqual(state.exclusions, [['Awa', 'Marc']]);
  assert.equal(state.results, null);
  assert.deepEqual(state.seen, []);
});

const VALID_PIN = { salt: 'a'.repeat(32), hash: 'b'.repeat(64) };
const VALID_DRAW = {
  names: ['Awa', 'Marc', 'Fatou'],
  results: { Awa: 'Marc', Marc: 'Fatou', Fatou: 'Awa' },
  seen: ['Marc', 'Intrus'],
};

test('sanitizeState garde un tirage valide protégé par un code', () => {
  const state = sanitizeState({ ...VALID_DRAW, pin: VALID_PIN });
  assert.equal(state.results.Awa, 'Marc');
  assert.deepEqual(state.seen, ['Marc']);
  assert.deepEqual(state.pin, VALID_PIN);
});

test('sanitizeState supprime un tirage dont on a retiré le code organisateur', () => {
  assert.equal(sanitizeState({ ...VALID_DRAW }).results, null);
  assert.equal(sanitizeState({ ...VALID_DRAW, pin: { salt: 'x', hash: 'y' } }).results, null);
});

test('normalizeName retire les caractères invisibles', () => {
  assert.equal(normalizeName('Fa​tou‮ '), 'Fatou');
  assert.equal(normalizeName('  Jean   Marc '), 'Jean Marc');
  // « é » composé (e + accent) et « é » précomposé deviennent identiques
  assert.equal(normalizeName('Rémy'), normalizeName('Rémy'));
});

test('sanitizeState refuse les noms contenant des caractères invisibles', () => {
  assert.deepEqual(sanitizeState({ names: ['Fatou', 'Fatou​', 'Awa'] }).names, ['Fatou', 'Awa']);
});

test('code organisateur : bon code accepté, blocage après 5 erreurs', async () => {
  const { state } = await import('../js/state.js');
  const { createPin, verifyPin, MAX_ATTEMPTS } = await import('../js/pin.js');

  state.pin = await createPin('2468');
  assert.notEqual(state.pin.hash, '2468'); // jamais stocké en clair
  assert.equal(await verifyPin('2468'), 'ok');

  for (let i = 1; i < MAX_ATTEMPTS; i++) assert.equal(await verifyPin('0000'), 'wrong');
  assert.equal(await verifyPin('0000'), 'locked');
  assert.equal(await verifyPin('2468'), 'locked'); // même le bon code est refusé pendant le blocage
});

test('sanitizeState limite le nombre de participants', () => {
  const names = Array.from({ length: MAX_PARTICIPANTS + 50 }, (_, i) => `Personne ${i}`);
  assert.equal(sanitizeState({ names }).names.length, MAX_PARTICIPANTS);
});
