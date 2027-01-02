// Opens dist/ on a phone-sized screen and walks the main paths. Usage: node test/smoke.mjs [folder for screenshots]
import { createServer } from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const dist = new URL('../dist/', import.meta.url).pathname, shots = process.argv[2];
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const srv = createServer((q, r) => { const u = new URL(q.url, 'http://x').pathname.replace(/^\/majalis/, ''), f = path.join(dist, u === '/' ? 'index.html' : u); if (!f.startsWith(dist) || !fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }).end(fs.readFileSync(f)); }).listen(0);
await new Promise(r => srv.once('listening', r));
const url = `http://localhost:${srv.address().port}/majalis/`, br = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const cx = await br.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1, hasTouch: true }), p = await cx.newPage(), errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
const shot = async n => { if (shots) { await p.waitForTimeout(250); await p.screenshot({ path: `${shots}/${n}.png` }); } };
const fits = async n => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${n} is wider than the screen`);
try {
  await p.goto(url, { waitUntil: 'commit' }); await p.waitForSelector('#splash svg'); await p.waitForSelector('#splash', { state: 'detached' }); await p.waitForSelector('.book'); await fits('library'); await shot('library');
  await p.click('#tabs [data-tab=marks]'); await p.waitForSelector('.none');  await p.click('#tabs [data-tab=books]');
  await p.click('.book a[href="#iksir"]'); await p.waitForSelector('#road a'); await fits('book'); await shot('book');
  // bookmark card 4 of session 2, browse ahead, and check that the bookmark did not move
  await p.click('.row a[href="#iksir-2"]'); await p.waitForSelector('#rd:not([hidden])');
  for (let i = 0; i < 3; i++) { await p.click('#nx'); await p.waitForFunction(n => document.getElementById('ct').textContent.startsWith(n), '٢٣٤'[i]); }
  await p.click('#mk'); assert.equal(await p.getAttribute('#mk', 'aria-pressed'), 'true'); await shot('marked');
  await p.click('#nx'); await p.waitForFunction(() => document.getElementById('ct').textContent.startsWith('٥')); assert.equal(await p.getAttribute('#mk', 'aria-pressed'), 'false');
  await p.click('#cl'); await p.waitForSelector('#rd', { state: 'hidden' }); assert.match(await p.textContent('.stop'), /البطاقة ٤ من/); await shot('resume');
  await p.goto('about:blank'); await p.goto(url); await p.waitForSelector('.book'); await shot('library2');
  await p.click('.book [data-go=iksir]'); await p.waitForSelector('#rd:not([hidden])'); assert.match(await p.textContent('#ct'), /^٤ /);
  // the bookmarks tab lists the place, opens it, and a deleted one can be brought back
  await p.click('#cl'); await p.click('#tabs [data-tab=marks]'); await p.waitForSelector('.marks .now'); await fits('marks'); await shot('marks');
  await p.click('.marks .now button'); await p.waitForSelector('.marks .now', { state: 'detached' }); await p.click('#toast button'); await p.waitForSelector('.marks .now');
  await p.click('.marks .now a'); await p.waitForSelector('#rd:not([hidden])'); assert.match(await p.textContent('#ct'), /^٤ /);
  await p.click('#cl'); await p.click('#cont'); await p.waitForSelector('#rd:not([hidden])'); assert.match(await p.textContent('#ct'), /^٤ /);
  // finishing the session moves on to the next one
  const n = await p.locator('.pg').count(); await p.evaluate(() => { const s = document.getElementById('sc'); s.style.scrollSnapType = 'none'; s.scrollTo({ left: -s.scrollWidth, behavior: 'instant' }); });
  await p.waitForFunction(() => /أتممت/.test(document.getElementById('nx').textContent)); await p.click('#nx'); await p.waitForSelector('#rd', { state: 'hidden' });
  assert.match(await p.textContent('.stop .go'), /المجلس ٣/); assert.ok(n > 4);
  // every session of every book, and every visual
  for (const f of JSON.parse(fs.readFileSync(dist + 'books.json'))) { const b = JSON.parse(fs.readFileSync(dist + f));
    if (b.intro) { // a new book opens on its introduction, which leads to session 1
      const nc = await br.newContext({ viewport: { width: 390, height: 780 } }), np = await nc.newPage(); await np.goto(url); await np.click(`.book [data-go=${b.id}]`); await np.waitForSelector('.about');
      assert.ok(await np.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); if (shots) { await np.waitForTimeout(1600); await np.screenshot({ path: `${shots}/${b.id}-about.png`, fullPage: true }); }
      await np.click('.about .go'); await np.waitForSelector('#rd:not([hidden])'); assert.equal(await np.textContent('#tt'), b.sessions[0].t); await np.click('#cl'); await np.click('.ab'); await np.waitForSelector('.about'); await nc.close();
      await p.evaluate(h => { location.hash = h; }, `${b.id}-${b.sessions[1].id}`); await p.waitForSelector('#rd:not([hidden])');
    }
    for (const s of b.sessions) { await p.evaluate(h => { location.hash = h; }, `${b.id}-${s.id}`); await p.waitForFunction(t => document.getElementById('tt').textContent === t && !document.getElementById('rd').hidden, s.t);
      assert.equal(await p.locator('.pg').count(), s.c.length + 1); assert.ok(await p.evaluate(() => [...document.querySelectorAll('.c')].every(c => c.scrollWidth <= c.clientWidth + 1)), `${b.id} ${s.id} has a card that is too wide`);
    }
    for (const v of b.views || []) { await p.evaluate(h => { location.hash = h; }, `${b.id}-${v.id}`); await p.waitForSelector('#view > *'); await fits(v.id); await shot(`${b.id}-${v.id}`); } }
  await p.evaluate(() => { location.hash = 'yawm'; }); await p.waitForSelector('.row.art'); await fits('yawm'); await shot('yawm');
  await p.evaluate(() => { location.hash = 'yawm-d1'; }); await p.waitForSelector('.pic.in1'); await shot('yawm-1');
  // places saved before the cards of a book were rearranged move to the matching card
  for (const f of JSON.parse(fs.readFileSync(dist + 'books.json'))) { const b = JSON.parse(fs.readFileSync(dist + f)); if (b.rev !== 2) continue;
    const [id, m] = Object.entries(b.moves[1])[2], mc = await br.newContext({ viewport: { width: 390, height: 780 } }), mp = await mc.newPage();
    await mp.addInitScript(([b, id]) => localStorage.getItem('majalis-v1') || localStorage.setItem('majalis-v1', JSON.stringify({ k: 1, more: true, b: { [b]: { done: {}, at: { [id]: 4 }, last: [id, 's1', 6], log: [[id, 's2', 4], [id, 3, 5]] } } })), [b.id, id]);
    for (let i = 0; i < 2; i++) { await mp.goto(url + '?' + i); await mp.waitForSelector('.book'); const x = await mp.evaluate(b => JSON.parse(localStorage.getItem('majalis-v1')).b[b], b.id);
      assert.deepEqual([x.rev, x.at[id], x.last[1], x.log[0][1], x.log[1][1]], [2, m.c[4], m.s?.[1] ?? 0, m.s?.[2] ?? 0, m.c[3]]); }
    await mc.close(); }
  // the install hint on an iPhone: shown once, stays away after it is closed
  const ic = await br.newContext({ viewport: { width: 390, height: 780 }, serviceWorkers: 'allow', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' }), ip = await ic.newPage();
  await ip.goto(url); await ip.waitForSelector('#hint li'); if (shots) { await ip.waitForTimeout(500); await ip.screenshot({ path: shots + '/hint.png' }); }
  await ip.click('#hint [data-hint=later]'); await ip.reload(); await ip.waitForSelector('#inst'); await ip.waitForTimeout(2600); assert.ok(await ip.locator('#hint').isHidden());
  await ip.click('#inst'); await ip.waitForSelector('#hint li'); await ic.close();
  // offline
  await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller); await cx.setOffline(true); srv.close(); srv.closeAllConnections();
  const q = await cx.newPage(); await q.goto(url + '#iksir-5'); await q.waitForSelector('#rd:not([hidden])'); assert.ok(await q.evaluate(async () => { await document.fonts.ready; return document.fonts.check('20px Amiri', 'ق'); }));
  assert.deepEqual(errs, []); console.log('smoke test passed');
} finally { await br.close(); srv.close(); }
