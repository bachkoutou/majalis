// Checks the books and writes the finished app to dist/. No dependencies.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
const root = path.dirname(new URL(import.meta.url).pathname), out = path.join(root, 'dist');
const IPHONES = JSON.parse(fs.readFileSync(path.join(root, 'src/icons/startup.json')));
const errors = [], need = (ok, msg) => ok || errors.push(msg);
const FIELDS = { a: ['v', 'r'], r: ['x', 'p'], s: ['x', 'p'], h: ['x', 'p'], w: ['x', 'p'], m: ['x'], i: ['x'], l: ['i'], q: ['q', 'x'], d: ['x'], e: ['i', 'd'], v: ['h', 's'] };
const THEMES = ['teal', 'night'];

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'src'), out, { recursive: true });
fs.mkdirSync(path.join(out, 'books'));
const ids = JSON.parse(fs.readFileSync(path.join(root, 'books/index.json')));
for (const id of ids) {
  const dir = path.join(root, 'books', id), b = JSON.parse(fs.readFileSync(path.join(dir, 'book.json')));
  need(b.id === id && /^[a-z0-9]+$/.test(id), `${id}: id must match its folder, a-z and 0-9 only`);
  need(!['books', 'marks'].includes(id), `${id}: this name is used by the app`);
  need(THEMES.includes(b.theme), `${id}: theme must be one of ${THEMES}`);
  for (const f of ['title', 'subtitle', 'short', 'unit', 'labels', 'lead']) need(b[f], `${id}: missing ${f}`);
  need(b.sessions?.length, `${id}: no sessions`);
  need(new Set(b.sessions.map(s => s.id)).size === b.sessions.length, `${id}: session ids repeat`);
  for (let r = 1; r < (b.rev || 1); r++) need(b.moves?.[r], `${id}: no moves from revision ${r}`);
  b.art = {};
  for (const s of b.sessions) {
    const w = `${id} session ${s.id}`;
    need(/^[a-z0-9]+$/.test(s.id), `${w}: bad id`);
    for (const f of ['t', 'p', 'g', 'o']) need(s[f], `${w}: missing ${f}`);
    if (s.art) { const f = path.join(dir, 'art', s.art + '.svg'); if (need(fs.existsSync(f), `${w}: no picture ${s.art}`) === true) b.art[s.art] = fs.readFileSync(f, 'utf8').trim(); }
    need(s.c?.length, `${w}: no cards`);
    s.c.forEach((c, i) => { if (!FIELDS[c.k]) return errors.push(`${w} card ${i + 1}: unknown kind "${c.k}"`); for (const f of FIELDS[c.k]) need(c[f]?.length, `${w} card ${i + 1} (${c.k}): missing ${f}`); });
  }
  for (const v of b.views || []) {
    need(/^[a-z0-9]+$/.test(v.id) && !b.sessions.some(s => s.id === v.id), `${id}: bad or repeated view id ${v.id}`);
    if (v.data) Object.assign(v, JSON.parse(fs.readFileSync(path.join(dir, v.data))));
    for (const x of v.items || []) if (x.art) { const f = path.join(dir, 'art', x.art + '.svg'); if (need(fs.existsSync(f), `${id} ${v.id}: no picture ${x.art}`) === true) b.art[x.art] = fs.readFileSync(f, 'utf8').trim(); }
  }
  b.own = ['js', 'css'].filter(x => fs.existsSync(path.join(dir, 'visuals.' + x))).map(x => { fs.copyFileSync(path.join(dir, 'visuals.' + x), path.join(out, 'books', `${id}.${x}`)); return `books/${id}.${x}`; });
  if (!b.own.length) delete b.own;
  const intro = path.join(dir, 'intro.json');
  if (fs.existsSync(intro)) { b.intro = JSON.parse(fs.readFileSync(intro)); need(b.intro.o && b.intro.s?.length && b.intro.s.every(x => x.h && x.x), `${id}: intro.json needs o and s [{h, x}]`); } else console.warn(`${id}: no intro.json, so no «عن الكتاب» page`);
  need(!b.sessions.some(s => s.id === 'about') && !(b.views || []).some(v => v.id === 'about'), `${id}: the id "about" is used by the app`);
  b.cover = fs.readFileSync(path.join(dir, 'cover.svg'), 'utf8').trim();
  fs.writeFileSync(path.join(out, 'books', id + '.json'), JSON.stringify(b));
  console.log(`${id}: ${b.sessions.length} sessions, ${b.sessions.reduce((n, s) => n + s.c.length, 0)} cards`);
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
fs.writeFileSync(path.join(out, 'books.json'), JSON.stringify(ids.map(i => `books/${i}.json`)));
const page = path.join(out, 'index.html');
fs.writeFileSync(page, fs.readFileSync(page, 'utf8').replace('<!--STARTUP-->', IPHONES.map(([w, h, r]) => `<link rel="apple-touch-startup-image" media="(device-width:${w}px) and (device-height:${h}px) and (-webkit-device-pixel-ratio:${r}) and (orientation:portrait)" href="icons/startup-${w}x${h}@${r}.png">`).join('\n')));
fs.rmSync(path.join(out, 'icons/startup.json'));
const files = fs.readdirSync(out, { recursive: true }).map(f => f.split(path.sep).join('/')).filter(f => fs.statSync(path.join(out, f)).isFile() && !/^sw\.js$|LICENSE|startup-/.test(f)).sort();
const h = createHash('sha256'); for (const f of files) h.update(f).update(fs.readFileSync(path.join(out, f)));
h.update(fs.readFileSync(path.join(root, 'src/sw.js')));
const sw = path.join(out, 'sw.js');
fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace('/*VERSION*/', 'majalis-' + h.digest('hex').slice(0, 12)).replace('/*FILES*/', ['./', ...files.filter(f => f !== 'index.html')].map(f => JSON.stringify(f)).join(',')));
console.log(`dist/ ready, ${files.length} files`);
