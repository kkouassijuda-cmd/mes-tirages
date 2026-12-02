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

test('500 participants avec exclusions piégées : réponse rapide et exacte', () => {
  const names = Array.from({ length: 500 }, (_, i) => `P${i}`);
  const time = (fn) => { const start = performance.now(); const r = fn(); return [r, performance.now() - start]; };

  // P0 ne peut offrir qu'à P499 : un tirage existe, il doit être trouvé.
  const [possible, t1] = time(() => drawAssignments(names, names.slice(1, 499).map((x) => ['P0', x])));
  assert.equal(possible.P0, 'P499');
  assert.ok(t1 < 1000, `trop lent : ${t1} ms`);

  // P0 exclu avec tout le monde : impossible, et la réponse doit être immédiate.
  const [impossible, t2] = time(() => drawAssignments(names, names.slice(1).map((x) => ['P0', x])));
  assert.equal(impossible, null);
  assert.ok(t2 < 1000, `trop lent : ${t2} ms`);
});

test('renvoie null quand aucun tirage n\'est possible', () => {
  assert.equal(drawAssignments(['Awa', 'Marc'], [['Awa', 'Marc']]), null);
  assert.equal(drawAssignments(['Awa']), null);
});
