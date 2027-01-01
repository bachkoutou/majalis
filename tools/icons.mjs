// Redraws the PNG icons from src/icons/icon.svg. Needs playwright.
import fs from 'node:fs'; import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const d = new URL('../src/icons/', import.meta.url).pathname, svg = fs.readFileSync(d + 'icon.svg', 'utf8'), b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
for (const [n, s, z] of [['icon-180', 180, 1], ['icon-192', 192, 1], ['icon-512', 512, 1], ['icon-maskable-512', 512, .82]]) { const p = await b.newPage({ viewport: { width: s, height: s } }); await p.setContent(`<style>body{margin:0;background:linear-gradient(#0c4547 60%,#072c2e 60%)}svg{display:block;width:${s}px;transform:scale(${z})}</style>${svg}`); await p.screenshot({ path: `${d}${n}.png` }); }
await b.close();
