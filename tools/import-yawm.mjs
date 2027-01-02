// Replaces the reading sessions of books/yawm/book.json.
// Usage: node tools/import-yawm.mjs sessions.json [remap.json]   (remap as in import-iksir.mjs, keys 1, 2, 3...)
// Session ids are d1, d2...: the plain numbers were used by an earlier set of sessions, and ids are never reused.
import fs from 'node:fs'; import { rearranged } from './moves.mjs';
const file = new URL('../books/yawm/book.json', import.meta.url), read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const book = read(file), before = book.sessions, map = process.argv[3] && read(process.argv[3]);
book.sessions = read(process.argv[2]).map((s, i) => ({ id: 'd' + (i + 1), ...s }));
rearranged(book, before, map && Object.fromEntries(Object.entries(map).map(([k, v]) => ['d' + k, v])));
fs.writeFileSync(file, JSON.stringify(book, null, 1) + '\n');
console.log(`${book.sessions.length} sessions, ${book.sessions.reduce((n, s) => n + s.c.length, 0)} cards`);
