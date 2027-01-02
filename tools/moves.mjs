// Compares a book's sessions before and after a change. If cards moved, raises book.rev and records in
// book.moves[old rev] where each old place went: c[old position] and, for the former summaries, s[old section].
const text = c => JSON.stringify([c.x, c.q, c.v, c.i, c.d, c.s && c.k === 'v' ? c.s : 0].map(v => v ?? 0)).replace(/[\u064b-\u0652\s]/g, '');
const same = (a, b) => a.k === b.k && text(a) === text(b), titled = (a, b) => a.h && a.h === b.h;
export function rearranged(book, before, given) {
  const moves = {}, lost = [];
  for (const s of book.sessions) {
    const o = before.find(x => x.id === s.id); if (!o) continue;
    const g = given?.[s.id];
    if (g) { if (g.length !== o.c.length + 1 || g.some(n => !(n >= 0 && n <= s.c.length))) throw new Error(`remap does not fit session ${s.id}`); if (o.s || g.some((n, i) => n !== i)) moves[s.id] = { c: g }; continue; }
    const find = c => { for (const t of [(a, b) => same(a, b), (a, b) => a.k === b.k && titled(a, b), titled]) { const i = s.c.findIndex(n => t(c, n)); if (i >= 0) return i + 1; } return -1; };
    const follow = (list, what) => { let last = 0; return list.map((c, i) => { const n = find(c); if (n < 0) lost.push(`session ${s.id}, ${what} ${i + 1} (${c.h || c.k}): sent to card ${last + 1}`); else last = n; return last; }); };
    const c = [0, ...follow(o.c, 'card')], m = { c };
    if (o.s) m.s = follow(o.s.map(x => ({ k: 'm', ...x })), 'summary section');
    if (o.s || c.some((n, i) => n !== i)) moves[s.id] = m;
  }
  if (!Object.keys(moves).length) return;
  const r = book.rev || 1, sessions = book.sessions; delete book.sessions;
  (book.moves ||= {})[r] = moves; book.rev = r + 1; book.sessions = sessions;
  console.log(`cards moved in ${Object.keys(moves).length} sessions, now revision ${book.rev}`);
  if (lost.length) console.warn('no match, please check:\n' + lost.join('\n'));
}
