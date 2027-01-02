// Carries a reader's saved places from the revision they were saved in to the book's current one.
// book.moves[old revision][old session] = { c: [where old card 0, 1, 2... went], s: [same for the former summary sections] }
// where an entry is a card number in the same session, or [session, card] when the card went to another session.
globalThis.carry = (x, b) => {
  for (let r = x.rev || 1; r < (b.rev || 1); r++) {
    const M = b.moves[r] || {};
    const go = (id, p) => {
      const m = M[id], n = !m ? p : typeof p === 'string' ? m.s?.[+p.slice(1)] ?? 0 : m.c[Math.min(p, m.c.length - 1)];
      return Array.isArray(n) ? n : [id, n];
    };
    for (const l of [...x.log, ...(x.last ? [x.last] : [])]) [l[0], l[1]] = go(l[0], l[1]);
    const at = {};
    for (const id in x.at) { const [s, p] = go(id, x.at[id]); at[s] = Math.max(at[s] || 0, p); }
    x.at = at;
    // a new session counts as finished when every old session that gave it cards was finished
    const from = {}, done = {};
    for (const id of new Set([...Object.keys(M), ...Object.keys(x.done)])) {
      const to = M[id]?.c.some(Array.isArray) ? M[id].c.slice(1).map((_, i) => go(id, i + 1)[0]) : [id];
      for (const s of to) (from[s] ||= new Set()).add(id);
    }
    for (const s in from) { const t = [...from[s]].map(id => x.done[id]); if (t.every(Boolean)) done[s] = Math.max(...t); }
    x.done = done;
  }
  x.rev = b.rev || 1;
};
