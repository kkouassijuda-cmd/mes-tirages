import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawAssignments, isForbidden } from '../js/draw.js';

const NAMES = ['Awa', 'Marc', 'Fatou', 'Koffi', 'Jean'];

test('chaque participant offre à une seule personne, et chacun reçoit une fois', () => {
  for (let run = 0; run < 200; run++) {
    const result = drawAssignments(NAMES);
    assert.deepEqual(Object.keys(result).sort(), [...NAMES].sort());
    assert.deepEqual(Object.values(result).sort(), [...NAMES].sort());
  }
});

test('personne ne se tire soi-même', () => {
  for (let run = 0; run < 200; run++) {
    const result = drawAssignments(NAMES);
    for (const giver of NAMES) assert.notEqual(result[giver], giver);
  }
});

test('les exclusions sont respectées dans les deux sens', () => {
  const exclusions = [['Awa', 'Marc'], ['Fatou', 'Koffi']];
  for (let run = 0; run < 200; run++) {
    const result = drawAssignments(NAMES, exclusions);
    for (const giver of NAMES) assert.ok(!isForbidden(giver, result[giver], exclusions));
  }
});

test('renvoie null quand aucun tirage n\'est possible', () => {
  assert.equal(drawAssignments(['Awa', 'Marc'], [['Awa', 'Marc']]), null);
  assert.equal(drawAssignments(['Awa']), null);
});
