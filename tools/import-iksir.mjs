// Refreshes books/iksir/book.json from the standalone «مجالس الإكسير» page.
// Usage: node tools/import-iksir.mjs path/to/index.html [remap.json]
// Accepts the page or a plain sessions .json. `mp` is the page in مدارج السالكين ("34", or "2:34" for volume 2): shown when the text is not in «الإكسير» (`p` is "+").
// remap.json: { old session number: [new place of old card 0, 1, 2...] }, used instead of comparing the texts.
// A place is a card number, or [new session number, card] everywhere when the sessions themselves were divided anew.
import fs from 'node:fs'; import { numbered, rearranged } from './moves.mjs';
const src = process.argv[2];
if (!src) { console.error('usage: node tools/import-iksir.mjs page.html [remap.json]'); process.exit(1); }
const raw = fs.readFileSync(src, 'utf8'), m = raw.trimStart()[0] === '[' ? [0, raw] : raw.match(/^const D=(\[[\s\S]*?\]);\s*^const \w+=/m);
if (!m) { console.error('no "const D=[...]" data found in the page'); process.exit(1); }
const clean = ({ mp, p, ...c }) => {
  const own = (p || '').replace('+', ''), [vol, page] = mp?.includes(':') ? mp.split(':') : ['1', mp];
  if (c.k === 'n') { c.k = 'm'; c.x = c.b; delete c.b; } // narration without a quote
  return { ...c, ...(own ? { p: own } : mp ? { at: `المدارج ${vol}/${page}` } : {}) };
};
const file = new URL('../books/iksir/book.json', import.meta.url);
const book = JSON.parse(fs.readFileSync(file, 'utf8'));
const before = book.sessions;
const { sessions, map } = numbered(book, JSON.parse(m[1]).map(({ tr, ...s }) => ({ ...s, c: s.c.map(clean) })), process.argv[3] && JSON.parse(fs.readFileSync(process.argv[3], 'utf8')));
book.sessions = sessions;
rearranged(book, before, map);
fs.writeFileSync(file, JSON.stringify(book, null, 1) + '\n');
console.log(`${book.sessions.length} sessions, ${book.sessions.reduce((n, s) => n + s.c.length, 0)} cards, ${book.sessions.flatMap(s => s.c).filter(c => c.m).length} with an explanation`);
