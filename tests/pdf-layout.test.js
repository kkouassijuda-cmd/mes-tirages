import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractEntries } from '../js/pdf-layout.js';

const SIZE = 10;
const item = (text, x, y) => ({ text, x, y, width: text.length * SIZE * 0.5, height: SIZE });

test('tableau à deux colonnes numérotées : un nom par entrée, dans l\'ordre des numéros', () => {
  const page = [
    item('Liste de 6 personnes', 200, 800),
    item('N°', 50, 760), item('Nom et prénom', 90, 760),
    item('N°', 330, 760), item('Nom et prénom', 370, 760),
    item('1', 50, 740), item('Amadou Koné', 90, 740), item('4', 330, 740), item('Rokia Konaté', 370, 740),
    item('2', 50, 720), item('Aïcha Traoré', 90, 720), item('5', 330, 720), item('Armand Kacou', 370, 720),
    item('3', 50, 700), item('Kouassi Yao', 90, 700), item('6', 330, 700), item('Prisca Bohoussou', 370, 700),
  ];

  assert.deepEqual(extractEntries([page]), [
    'Liste de 6 personnes',
    'N°', 'Nom et prénom', 'N°', 'Nom et prénom',
    'Amadou Koné', 'Aïcha Traoré', 'Kouassi Yao', 'Rokia Konaté', 'Armand Kacou', 'Prisca Bohoussou',
  ]);
});

test('liste numérotée simple : les numéros sont retirés', () => {
  const page = [
    item('Participants', 50, 800),
    item('1. Awa', 50, 780),
    item('2) Marc', 50, 760),
    item('- Fatou', 50, 740),
  ];
  assert.deepEqual(extractEntries([page]), ['Participants', 'Awa', 'Marc', 'Fatou']);
});

test('un nom découpé en plusieurs morceaux proches reste en une seule entrée', () => {
  const page = [item('Jean-Baptiste', 50, 800), item("N'Guessan", 50 + 13 * 5 + 3, 800)];
  assert.deepEqual(extractEntries([page]), ["Jean-Baptiste N'Guessan"]);
});

test('colonnes sans numéros : lues colonne par colonne', () => {
  const page = [
    item('Awa', 50, 800), item('Marc', 300, 800),
    item('Fatou', 50, 780), item('Jean', 300, 780),
  ];
  assert.deepEqual(extractEntries([page]), ['Awa', 'Fatou', 'Marc', 'Jean']);
});
