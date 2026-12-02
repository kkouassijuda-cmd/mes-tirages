import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTicket, readTicket, ticketUrl } from '../js/ticket.js';

const TICKET = { giver: 'Awa', receiver: 'Marc Élie', drawnAt: 1_764_000_000_000 };

test('un billet se relit à l\'identique', async () => {
  const token = await createTicket(TICKET);
  assert.deepEqual(await readTicket(token), TICKET);
});

test('le nom reçu ne se lit pas dans le lien', async () => {
  const token = await createTicket(TICKET);
  assert.ok(!token.includes('Marc') && !atob(token.replace(/-/g, '+').replace(/_/g, '/')).includes('Marc'));
  assert.notEqual(token, await createTicket(TICKET)); // clé différente à chaque fois
});

test('un billet modifié, tronqué ou bidon est refusé', async () => {
  const token = await createTicket(TICKET);
  const flipped = token.slice(0, -3) + (token.at(-3) === 'A' ? 'B' : 'A') + token.slice(-2);
  assert.equal(await readTicket(flipped), null);
  assert.equal(await readTicket(token.slice(0, -5)), null);
  assert.equal(await readTicket(''), null);
  assert.equal(await readTicket('<script>'), null);
  assert.equal(await readTicket('A'.repeat(5000)), null);
});

test('un billet contenant des noms invalides est refusé', async () => {
  assert.equal(await readTicket(await createTicket({ ...TICKET, receiver: 'Awa' })), null);
  assert.equal(await readTicket(await createTicket({ ...TICKET, giver: 'Fa\u200btou' })), null);
});

test('le lien pointe vers voir.html, le billet après le #', () => {
  assert.equal(ticketUrl('abc', 'https://exemple.fr/index.html?x=1#y'), 'https://exemple.fr/voir.html#abc');
  assert.equal(ticketUrl('abc', 'https://exemple.fr/'), 'https://exemple.fr/voir.html#abc');
});
