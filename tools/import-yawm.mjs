// Replaces the reading sessions of books/yawm/book.json.
// Usage: node tools/import-yawm.mjs sessions.json [remap.json]   (remap as in import-iksir.mjs, keys 1, 2, 3...)
import fs from 'node:fs'; import { numbered, rearranged } from './moves.mjs';
const file = new URL('../books/yawm/book.json', import.meta.url), read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const book = read(file), before = book.sessions, map = process.argv[3] && read(process.argv[3]);
const { sessions, map: moved } = numbered(book, read(process.argv[2]), map);
book.sessions = sessions;
rearranged(book, before, moved);
fs.writeFileSync(file, JSON.stringify(book, null, 1) + '\n');
console.log(`${book.sessions.length} sessions, ${book.sessions.reduce((n, s) => n + s.c.length, 0)} cards`);
