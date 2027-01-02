// Replaces the reading sessions of books/yawm/book.json and links the picture cards to them.
// Usage: node tools/import-yawm.mjs sessions.json map.json
// Session ids are d1, d2...: the plain numbers were used by an earlier set of sessions, and ids are never reused.
import fs from 'node:fs'; import { rearranged } from './moves.mjs';
const at = f => new URL('../books/yawm/' + f, import.meta.url), read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const put = (f, v) => fs.writeFileSync(at(f), JSON.stringify(v, null, 1) + '\n');
const book = read(at('book.json')), cards = read(at('cards.json')), to = read(process.argv[3]).cardToSession;
const before = book.sessions;
book.sessions = read(process.argv[2]).map((s, i) => ({ id: 'd' + (i + 1), ...s }));
rearranged(book, before);
for (const c of cards.items) c.to = 'd' + to[c.id];
put('book.json', book); put('cards.json', cards);
console.log(`${book.sessions.length} sessions, ${book.sessions.reduce((n, s) => n + s.c.length, 0)} cards`);
