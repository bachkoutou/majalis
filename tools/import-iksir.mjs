// Refreshes books/iksir/book.json from the standalone «مجالس الإكسير» page.
// Usage: node tools/import-iksir.mjs path/to/index.html [remap.json]
// remap.json: { session number: [new card for old card 0, 1, 2...] }, used instead of comparing the texts.
import fs from 'node:fs'; import { rearranged } from './moves.mjs';
const src = process.argv[2];
if (!src) { console.error('usage: node tools/import-iksir.mjs page.html [remap.json]'); process.exit(1); }
const html = fs.readFileSync(src, 'utf8');
const m = html.match(/^const D=(\[[\s\S]*?\]);\s*^const \w+=/m);
if (!m) { console.error('no "const D=[...]" data found in the page'); process.exit(1); }
const file = new URL('../books/iksir/book.json', import.meta.url);
const book = JSON.parse(fs.readFileSync(file, 'utf8'));
const before = book.sessions;
book.sessions = JSON.parse(m[1]).map((s, i) => ({ id: String(i + 1), ...s }));
rearranged(book, before, process.argv[3] && JSON.parse(fs.readFileSync(process.argv[3], 'utf8')));
fs.writeFileSync(file, JSON.stringify(book, null, 1) + '\n');
console.log(`${book.sessions.length} sessions, ${book.sessions.reduce((n, s) => n + s.c.length, 0)} cards, ${book.sessions.flatMap(s => s.c).filter(c => c.m).length} with an explanation`);
