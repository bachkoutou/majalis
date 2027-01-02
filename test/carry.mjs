// Saved places follow the cards when a book is rearranged. Usage: node build.mjs && node test/carry.mjs
import assert from 'node:assert'; import fs from 'node:fs'; import '../src/carry.js'; import { numbered, rearranged } from '../tools/moves.mjs';
const c = (...x) => x.map(x => ({ k: 'm', x })), dist = new URL('../dist/', import.meta.url);
const book = { sessions: [{ id: '1', c: c('a', 'b') }, { id: '2', c: c('c', 'd', 'e') }, { id: '3', c: c('f') }] }, before = book.sessions;
// old 1 and the start of old 2 become session 2, the rest of old 2 session 1, old 3 session 3
const n = numbered(book, [{ c: c('d', 'e') }, { c: c('a', 'b', 'c') }, { c: c('f', 'g') }], { 1: [[2, 0], [2, 1], [2, 2]], 2: [[2, 3], [2, 3], [1, 1], [1, 2]], 3: [[3, 0], [3, 1]] });
book.sessions = n.sessions; rearranged(book, before, n.map);
assert.deepEqual([book.rev, book.sessions.map(s => s.id)], [2, ['a1', 'a2', 'a3']]);
const x = { done: { 1: 10, 3: 30 }, at: { 1: 2, 2: 3, 3: 1 }, last: ['2', 1, 50], log: [['1', 2, 9], ['2', 3, 40]] };
globalThis.carry(x, book); const once = structuredClone(x);
assert.deepEqual(x, { done: { a3: 30 }, at: { a2: 2, a1: 2, a3: 1 }, last: ['a2', 3, 50], log: [['a2', 2, 9], ['a1', 2, 40]], rev: 2 });
globalThis.carry(x, book); assert.deepEqual(x, once); // opening the app again changes nothing
const y = { done: { 1: 10, 2: 20 }, at: {}, last: null, log: [] }; globalThis.carry(y, book); assert.deepEqual(y.done, { a2: 20, a1: 20 });
assert.throws(() => rearranged({ ...book, sessions: n.sessions }, before, { ...n.map, 1: [0] }));
// every place saved in any published revision lands on a card that exists
let places = 0;
for (const f of JSON.parse(fs.readFileSync(new URL('books.json', dist)))) { const b = JSON.parse(fs.readFileSync(new URL(f, dist)));
  for (const r in b.moves || {}) for (const [id, m] of Object.entries(b.moves[r])) for (const p of [...m.c.keys(), ...(m.s || []).map((_, i) => 's' + i)]) {
    const z = { rev: +r, done: {}, at: {}, last: null, log: [[id, p, 1]] }; globalThis.carry(z, b); const s = b.sessions.find(s => s.id === z.log[0][0]);
    assert(s && z.log[0][1] >= 0 && z.log[0][1] <= s.c.length, `${b.id} rev ${r}, session ${id}, card ${p}`); places++; } }
console.log(`bookmarks follow: ${places} published places checked`);
