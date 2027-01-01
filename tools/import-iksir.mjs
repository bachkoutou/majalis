// Refreshes books/iksir/book.json from the standalone «مجالس الإكسير» page.
// Usage: node tools/import-iksir.mjs path/to/index.html
import fs from 'node:fs';
const src = process.argv[2];
if (!src) { console.error('usage: node tools/import-iksir.mjs page.html'); process.exit(1); }
const html = fs.readFileSync(src, 'utf8');
const m = html.match(/^const D=(\[[\s\S]*?\]);\s*^const \w+=/m);
if (!m) { console.error('no "const D=[...]" data found in the page'); process.exit(1); }
const file = new URL('../books/iksir/book.json', import.meta.url);
const book = JSON.parse(fs.readFileSync(file, 'utf8'));
const before = new Map(book.sessions.map(s => [s.id, s.c.length]));
book.sessions = JSON.parse(m[1]).map((s, i) => ({ id: String(i + 1), ...s }));
for (const s of book.sessions) if (before.has(s.id) && before.get(s.id) !== s.c.length)
  console.warn(`session ${s.id}: ${before.get(s.id)} cards became ${s.c.length}; saved bookmarks there may shift`);
fs.writeFileSync(file, JSON.stringify(book, null, 1) + '\n');
console.log(`${book.sessions.length} sessions, ${book.sessions.reduce((n, s) => n + s.c.length, 0)} cards, ${book.sessions.flatMap(s => s.c).filter(c => c.m).length} with an explanation`);
