'use strict';
{
const $ = id => document.getElementById(id);
const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ar = t => esc(t).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const fmt = t => ar(t).replace(/﴿[^﴾]*﴾/g, m => `<span class="q">${m}</span>`);
const paras = t => String(t).split(/\n\s*\n/).map(p => `<p>${fmt(p)}</p>`).join('');
const pg = p => p ? 'ص ' + ar(p).replace(/-/g, '–') : '';
const day = t => new Intl.DateTimeFormat('ar', { weekday: 'long', day: 'numeric', month: 'long', numberingSystem: 'arab' }).format(t);

// ---------- saved reading state ----------
// A position in a session is a card number; 0 is the opening card.
// b[bookId] = { done:{sessionId:time}, at:{sessionId:card}, last:[sessionId,card,time], log:[[sessionId,card,time],...] }
// The newest log entry is the bookmark. `last` only records browsing, so preparing ahead never moves the bookmark.
const KEY = 'majalis-v1';
let S = { k: 1, more: true, b: {} };
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
let saveOk = true;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { saveOk = false; } };
const st = b => S.b[b.id] = Object.assign({ done: {}, at: {}, last: null, log: [] }, S.b[b.id]);
const ses = (b, id) => b.sessions.find(s => s.id === id);
const num = (b, s) => b.sessions.indexOf(s) + 1;
const count = s => s.c.length + 1; // the opening card comes first
const mark = b => { const m = st(b).log.at(-1); return m && ses(b, m[0]) ? m : null; };

// Where to resume: the bookmark, unless its session was finished afterwards; then the first session after it not yet finished.
const target = b => {
  const x = st(b), m = mark(b);
  if (m && !(x.done[m[0]] >= m[2])) return { s: ses(b, m[0]), card: m[1], marked: m };
  const from = m ? b.sessions.indexOf(ses(b, m[0])) : 0;
  const s = b.sessions.slice(from).find(s => !x.done[s.id]) || b.sessions.find(s => !x.done[s.id]);
  return { s: s || b.sessions[0], card: 0, all: !s };
};
const clampTo = (p, s) => Math.min(p, count(s) - 1);
const place = (b, s, card) => `${b.unit.the} ${ar(num(b, s))}، البطاقة ${ar(Math.min(card, count(s) - 1) + 1)} من ${ar(count(s))}`;

// ---------- cards ----------
const tag = (a, b) => `<div class="tag"><b>${a}</b><span>${b || ''}</span></div>`;
const ol = (items, cls = '', n) => `<ol class="${cls}">${items.map((t, i) => `<li><b>${ar(n ? n[i] : i + 1)}</b><span>${fmt(t)}</span></li>`).join('')}</ol>`;
const extra = c => c.m && c.k !== 'm' ? `<details class="ex"${S.more ? ' open' : ''}><summary>شرح مبسّط، ليس من نص الكتاب</summary><div>${paras(c.m)}${c.ms ? `<small>${ar([].concat(c.ms).join('، '))}</small>` : ''}</div></details>` : '';
const head = c => c.h ? `<h2>${ar(c.h)}</h2>` : '';
const box = (cls, inner, c) => `<div class="c ${cls}">${inner}${extra(c)}</div>`;
const CARD = {
  a: c => box('a', `${tag('قال الله تعالى', ar(c.r))}<p class="aya">${c.v.map(v => `${esc(v[0])} <i>﴿${ar(v[1])}﴾</i>`).join(' ')}</p>${c.n ? `<p class="n">${fmt(c.n)}</p>` : ''}`, c),
  r: c => box('', `${tag('من نص الكتاب', pg(c.p))}${head(c)}<p class="x">${fmt(c.x)}</p>`, c),
  s: c => box('', `${tag('قصة ومثل من نص الكتاب', pg(c.p))}${head(c)}<p class="x">${fmt(c.x)}</p>`, c),
  h: c => box('h', `${tag('حديث', pg(c.p))}${head(c)}<p class="x">${fmt(c.x)}</p>${c.s ? `<p class="n">${ar(c.s)}</p>` : ''}`, c),
  w: c => box('a', `${tag('شاهد من الكتاب', pg(c.p))}<p class="x">«${fmt(c.x)}»</p>${c.s ? `<p class="n">${ar(c.s)}</p>` : ''}`, c),
  m: c => box('', `${tag('شرح وتلخيص', pg(c.p))}${head(c)}<div class="pr">${paras(c.x)}</div>${c.ms ? `<p class="n">${ar([].concat(c.ms).join('، '))}</p>` : ''}`, c),
  i: c => box('', `${tag('تلخيص', pg(c.p))}${head(c)}<p class="big">${fmt(c.x)}</p>`, c),
  l: c => box('', `${tag('تلخيص', pg(c.p))}${head(c)}${ol(c.i, c.i.length > 7 ? 'two' : '', c.n)}`, c),
  q: (c, b) => box('', `${tag(b.labels.q)}<p class="big">${fmt(c.q)}</p><button class="sh" aria-expanded="false">أظهر الجواب</button><div class="ans" hidden><p>${fmt(c.x)}</p>${c.w ? `<p>«${fmt(c.w)}»</p>` : ''}${c.i ? ol(c.i) : ''}</div>`, c),
  v: c => box('', `${tag('خطوات', pg(c.p))}${head(c)}${steps(c.s)}`, c),
  d: (c, b) => box('e', `${tag(b.labels.do)}<p class="big">${fmt(c.x)}</p>`, c),
  e: (c, b) => box('e', `${tag(b.unit.close)}<h2>ثلاث تبقى معنا</h2>${ol(c.i)}<p class="do"><b>${b.labels.do}: </b>${fmt(c.d)}</p>`, c),
};
const words = (b, s) => [s.o, ...s.c.flatMap(c => [c.x, c.q, c.d, b.aloud ? '' : c.m, ...(c.i || []), ...(c.v || []).map(v => v[0])])].filter(Boolean).join(' ').split(/\s+/).length;
// 85 words a minute aloud, without our explanations; 130 for silent reading, with them
const mins = (b, s) => { const m = Math.max(2, Math.round(words(b, s) / (b.aloud ? 85 : 130))); return m === 2 ? 'نحو دقيقتين' : `نحو ${ar(m)} ${m > 10 ? 'دقيقة' : 'دقائق'}`; };
const first = (b, s) => `<div class="c">${tag(`${b.unit.the} ${ar(num(b, s))} · ${ar(s.g)}`, pg(s.p))}${s.art ? `<div class="pic in1">${b.art[s.art]}</div>` : ''}<h2>${ar(s.t)}</h2><p class="big">${fmt(s.o)}</p>${s.ask ? `<p class="im"><b>اقرأ لتجيب:</b> ${fmt(s.ask)}</p>` : ''}${s.n ? `<p class="im"><b>${b.labels.n}:</b> ${fmt(s.n)}</p>` : ''}<p class="n">${mins(b, s)} ${b.aloud ? 'لقراءة البطاقات بصوت مسموع، دون الشرح المبسّط' : 'للقراءة'}.</p></div>`;


// ---------- pages ----------
let BOOKS = [], book = null, prompt = null, canInstall = false;
const standalone = matchMedia('(display-mode:standalone)').matches || navigator.standalone;
const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const LOGO = document.querySelector('#splash svg').outerHTML;
const theme = b => { document.documentElement.dataset.book = b ? b.theme : ''; document.title = b ? b.title : 'مكتبة المجالس'; document.querySelector('meta[name=theme-color]').content = b?.theme === 'night' ? '#1b1848' : '#072c2e'; };
const goText = (b, t) => t.all ? 'اقرأ من جديد' : t.marked ? 'تابع من العلامة' : Object.keys(st(b).done).length ? `تابع: ${b.unit.the} ${ar(num(b, t.s))}` : 'ابدأ القراءة';

const library = () => {
  theme(null); book = null;
  const order = [...BOOKS].sort((a, b) => recent(b) - recent(a));
  $('home').innerHTML = `<main class="lib band"><div class="in"><div class="brand">${LOGO}<h1>مكتبة المجالس</h1></div><p class="lead">اختر كتابًا وتابع من حيث وقفت.</p><div class="shelf">${order.map(b => {
    const t = target(b), n = b.sessions.filter(s => st(b).done[s.id]).length;
    return `<article class="book ${b.theme}"><div class="pic" aria-hidden="true">${b.cover}</div><div class="tx"><h2><a href="#${b.id}">${ar(b.title)}</a></h2><p>${ar(b.short)}</p><p class="at">${t.marked ? `وقفت عند ${place(b, t.s, t.card)}` : n ? `أتممت ${ar(n)} من ${ar(b.sessions.length)}` : `${ar(b.sessions.length)} ${b.sessions.length > 10 && b.unit.many || b.unit.one}`}</p><div class="meter"><i style="width:${n / b.sessions.length * 100}%"></i></div><a class="btn go" data-go="${b.id}" href="#${b.id}-${t.s.id}">${goText(b, t)}</a></div></article>`;
  }).join('')}</div>${standalone || !canInstall || !(prompt || ios) ? '' : '<p class="inst"><button id="inst">ثبّت التطبيق على هذا الجهاز</button></p>'}${saveOk ? '' : '<p class="inst">هذا المتصفح لا يسمح بحفظ موضع القراءة.</p>'}</div></main>`;
};

// ---------- install hint ----------
// iPhones give a page no install prompt, so there the hint shows the steps. Dismissing it hides it for two weeks.
const SHARE = '<svg viewBox="0 0 24 24" aria-label="زر المشاركة" role="img"><path d="M12 15V3.500M8 7l4-3.800L16 7M8 10.500H5.500V21h13V10.500H16"/></svg>';
const ADD = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.500" y="3.500" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
const hint = asked => {
  const e = $('hint');
  if (standalone || !canInstall || !(prompt || ios) || (!asked && (book || cur || location.hash === '#marks' || Date.now() - (S.hint || 0) < 14 * 864e5))) return;
  e.innerHTML = `<div class="top1">${LOGO}<div><h2 id="hh">ثبّت التطبيق على هاتفك</h2><p>يفتح من الشاشة الرئيسية، ويعمل دون إنترنت.</p></div></div>${prompt ? '' : `<ol><li>${SHARE}<span>اضغط زر المشاركة في المتصفح. إن لم تجده فهو داخل زر «…».</span></li><li>${ADD}<span>اختر «إضافة إلى الشاشة الرئيسية»<small dir="ltr">Add to Home Screen</small></span></li></ol><p class="note">ثبّته قبل أن تبدأ القراءة، فالعلامات لا تنتقل من المتصفح إلى التطبيق.</p>`}<div class="acts">${prompt ? '<button class="go" data-hint="install">ثبّت الآن</button>' : ''}<button data-hint="later">${prompt ? 'ليس الآن' : 'حسنًا'}</button></div>`;
  e.hidden = false;
};
$('hint').addEventListener('click', async e => {
  const b = e.target.closest('[data-hint]'); if (!b) return;
  $('hint').hidden = true; S.hint = Date.now(); save();
  if (b.dataset.hint === 'install' && prompt) { const p = prompt; prompt = null; await p.prompt(); if (!book && !cur && location.hash !== '#marks') library(); }
});
addEventListener('appinstalled', () => { $('hint').hidden = true; prompt = null; });

// ---------- bookmarks: where each reading stopped, in every book ----------
const spot = (b, l, cls) => { const s = ses(b, l[0]); return `<li class="${cls}"><a href="#${b.id}-${s.id}" data-book="${b.id}" data-pos="${esc(l[1])}"><strong>${ar(s.t)}</strong><small>${place(b, s, l[1])}</small><small>${day(l[2])}</small></a>${cls === 'seen' ? '' : `<button data-del="${l[2]}" data-book="${b.id}" aria-label="احذف علامة: ${ar(s.t)}">حذف</button>`}</li>`; };
const marksPage = () => {
  theme(null); book = null;
  const used = BOOKS.filter(b => st(b).log.length || st(b).last).sort((a, b) => recent(b) - recent(a));
  $('home').innerHTML = `<main class="lib band"><div class="in"><h1>العلامات</h1><p class="lead">أين وقفت في كل كتاب. اضغط أي موضع لتعود إليه.</p>${used.map(b => {
    const x = st(b), log = [...x.log].reverse(), l = x.last;
    return `<section class="marks ${b.theme}"><h2>${ar(b.title)}</h2>${log.length ? `<ul>${spot(b, log[0], 'now')}</ul>` : ''}${l && !(log[0] && log[0][0] === l[0] && log[0][1] === l[1]) ? `<h3>آخر ما فتحت</h3><ul>${spot(b, l, 'seen')}</ul>` : ''}${log.length > 1 ? `<h3>مواضع سابقة</h3><ul>${log.slice(1, 21).map(l => spot(b, l, 'old')).join('')}</ul>` : ''}</section>`;
  }).join('') || `<div class="none"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.500h12V21l-6-4.500L6 21z"/></svg><p>لا علامات بعد. اضغط «وقفت هنا» أثناء القراءة، فتجد الموضع هنا.</p><a class="btn go" href="#books">اختر كتابًا</a></div>`}</div></main>`;
};
const recent = b => Math.max(st(b).last?.[2] || 0, mark(b)?.[2] || 0);
const tabs = on => {
  $('tabs').hidden = false;
  document.querySelectorAll('[data-tab]').forEach(a => a.dataset.tab === on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const b = [...BOOKS].sort((a, b) => recent(b) - recent(a))[0], c = $('cont'); c.dataset.go = b.id; c.href = `#${b.id}-${target(b).s.id}`;
};

const road = b => {
  const el = $('road'); if (!el) return;
  const w = el.clientWidth; if (!w) return;
  const x0 = st(b), m = mark(b), T = b.sessions.length, n = w < 620 ? 5 : 10, R = Math.ceil(T / n), g = w < 620 ? 84 : 118, t = w < 620 ? 40 : 60, H = t + (R - 1) * g + 60, pad = w < 620 ? 30 : 60, pt = [];
  for (let i = 0; i < T; i++) { const r = Math.floor(i / n), c = i % n, f = c / (n - 1), x = pad + (w - 2 * pad) * (r % 2 ? f : 1 - f); pt.push([x, t + (R - 1 - r) * g + Math.sin(c * 1.25 + r) * (w < 620 ? 9 : 17)]); }
  let d = `M${pt[0]}`;
  for (let i = 1; i < T; i++) { const [a, y0] = pt[i - 1], [x, y] = pt[i]; if (i % n) d += `C${(a + x) / 2} ${y0} ${(a + x) / 2} ${y} ${x} ${y}`; else { const s = (a < w / 2 ? -1 : 1) * (pad + 12); d += `C${a + s} ${y0} ${x + s} ${y} ${x} ${y}`; } }
  const dune = (y, a, c) => `<path d="M-900 ${y + 30}Q-400 ${y + a} 0 ${y}Q${w * .25} ${y - a} ${w * .5} ${y}T${w} ${y - a * .4}T${w + 900} ${y}V${H + 90}H-900z" fill="var(${c})"/>`;
  el.innerHTML = `<svg height="${H}" viewBox="0 0 ${w} ${H}" aria-hidden="true"><defs><linearGradient id="rg" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#c8622c"/><stop offset="1" stop-color="#f5c542"/></linearGradient></defs>${dune(H * .3, 40, '--d1')}${dune(H * .55, -46, '--d2')}${dune(H * .8, 38, '--d3')}<path d="${d}" fill="none" stroke="var(--deep)" stroke-opacity=".35" stroke-width="20" stroke-linecap="round" transform="translate(0 7)"/><path d="${d}" fill="none" stroke="url(#rg)" stroke-width="13" stroke-linecap="round"/></svg>` + pt.map((p, i) => { const s = b.sessions[i]; return `<a class="${x0.done[s.id] ? 'ok' : ''} ${m?.[0] === s.id ? 'mk' : ''}" href="#${b.id}-${s.id}" title="${ar(s.t)}" aria-label="${b.unit.the} ${ar(i + 1)}: ${ar(s.t)}" style="left:${p[0]}px;top:${p[1]}px">${ar(i + 1)}</a>`; }).join('');
};

const bookPage = b => {
  theme(b); book = b;
  const x = st(b), t = target(b), m = mark(b), L = x.last && ses(b, x.last[0]) ? x.last : null;
  const other = L && L[1] !== 0 && !x.done[L[0]] && !(L[0] === t.s.id && L[1] === t.card);
  const info = t.marked ? `<small>وقفت هنا يوم ${day(m[2])}</small><strong>${ar(t.s.t)}</strong><small>${place(b, t.s, t.card)}</small>`
    : t.all ? '<strong>أتممت الكتاب كله، بارك الله فيك</strong>'
    : `<small>${Object.keys(x.done).length ? 'التالي' : 'البداية'}</small><strong>${ar(t.s.t)}</strong><small>${b.unit.the} ${ar(num(b, t.s))} · ${mins(b, t.s)}</small>`;
  const G = [...new Set(b.sessions.map(s => s.g))];
  $('home').innerHTML = `<header class="hero"><div class="in"><a class="back" href="#books">المكتبة</a><h1>${ar(b.title)}</h1><p>${ar(b.subtitle)}</p>${b.intro ? `<a class="btn alt ab" href="#${b.id}-about">عن الكتاب ومن كتبه</a>` : ''}
<div class="stop"><div>${info}</div><div><a class="btn go" data-go="${b.id}" href="#${b.id}-${t.s.id}">${goText(b, t)}</a>${other ? `<a class="btn alt" href="#${b.id}-${L[0]}">آخر ما تصفحت: ${b.unit.the} ${ar(num(b, ses(b, L[0])))}</a>` : ''}</div></div>
${b.road ? `<nav id="road" aria-label="${ar(b.unit.list)}"></nav>` : ''}</div></header><main>
${b.views?.length ? `<section class="band views"><div class="in"><h2>طرق أخرى للكتاب</h2><div class="cols">${b.views.map(v => `<a href="#${b.id}-${v.id}"><h3>${ar(v.t)}</h3><p>${ar(v.d)}</p></a>`).join('')}</div></div></section>` : ''}
<section class="band"><div class="in"><h2>${ar(b.unit.list)}</h2><p class="lead">${ar(b.lead)} الدائرة بجانب العنوان لتعليم ما أتممت.</p>${G.map(g => `<div class="grp"><h3>${ar(g)}</h3><div class="ses">${b.sessions.filter(s => s.g === g).map(s => { const ok = !!x.done[s.id]; return `<div class="row ${ok ? 'ok' : ''} ${s.art ? 'art' : ''}"><a href="#${b.id}-${s.id}">${s.art ? `<span class="th" aria-hidden="true">${b.art[s.art]}</span>` : `<b class="n">${ar(num(b, s))}</b>`}<span><strong>${ar(s.t)}</strong><small>${pg(s.p)} · ${mins(b, s)}</small>${m?.[0] === s.id && t.marked ? `<small class="mk">العلامة هنا: البطاقة ${ar(clampTo(m[1], s) + 1)}</small>` : ''}</span></a><button data-done="${s.id}" aria-pressed="${ok}" aria-label="أتممت: ${ar(s.t)}"><i>${ok ? '✓' : ''}</i></button></div>`; }).join('')}</div></div>`).join('')}</div></section>
${b.about ? `<section class="band"><div class="in"><h2>ما في البطاقات</h2><div class="cols">${b.about.map(a => `<div><h3>${ar(a.h)}</h3><p>${ar(a.p)}</p></div>`).join('')}<div><h3>العلامة</h3><p>اضغط «وقفت هنا» حين تتوقف. تبقى العلامة مكانها ولو تصفحت ما بعدها، وتجدها في صفحة «العلامات». تُحفظ على هذا الجهاز.</p></div></div></div></section>` : ''}
${b.plan ? `<section class="band dark"><div class="in"><h2>${ar(b.plan.title)}</h2><p class="lead">${ar(b.plan.lead)}</p><div class="cols">${b.plan.parts.map(p => `<div><h3>${ar(p[0])}</h3><small>${pg(p[1])}</small><p>${ar(p[2])}</p></div>`).join('')}</div></div></section>` : ''}
</main><footer class="band"><div class="in">${(b.notes || []).map(n => `<p>${ar(n)}</p>`).join('')}</div></footer>`;
  if (b.road) road(b);
};

// ---------- «عن الكتاب»: what the book is, who wrote it, and whose words each card holds ----------
const fresh = b => { const x = st(b); return !!b.intro && !x.intro && !x.log.length && !x.last && !Object.keys(x.done).length; };
const steps = list => `<div class="steps"><ol>${list.map((x, i) => `<li><b>${ar(i + 1)}</b><span><strong>${fmt(x[0])}</strong>${x[1] ? ` ${fmt(x[1])}` : ''}</span></li>`).join('')}</ol></div>`;
const introPage = b => {
  theme(b); book = b;
  const I = b.intro, t = target(b), go = fresh(b) ? 'ابدأ المجلس الأول' : goText(b, t);
  $('home').innerHTML = `<header class="hero slim"><div class="in"><a class="back" href="#${b.id}">${ar(b.title)}</a><h1>عن الكتاب</h1><p class="big">${fmt(I.o)}</p></div></header><main class="band"><div class="in about c">${I.chain?.length ? `<section><h2>من أين جاء هذا الكلام؟</h2>${steps(I.chain)}</section>` : ''}${I.s.map(x => `<section>${x.p ? tag('', pg(x.p)) : ''}<h2>${ar(x.h)}</h2><div class="pr">${paras(x.x)}</div></section>`).join('')}${I.src?.length ? `<div class="n"><b>المصادر</b>${I.src.map(x => { const [s, u] = x.split(/:?\s*(https:\/\/\S+)$/); return `<p>${ar(s)}${u ? `: <a href="${esc(u)}" dir="ltr" rel="noreferrer">${esc(new URL(u).hostname)}</a>` : ''}</p>`; }).join('')}</div>` : ''}<a class="btn go" data-go="${b.id}" data-read="1" href="#${b.id}-${t.s.id}">${go}</a></div></main>`;
};

// ---------- reader ----------
let cur = null, N = 0, at = 0, lock = null;
const clamp = p => Math.min(p, cur.c.length);
const sc = $('sc');
const awake = async () => { try { if (cur && document.visibilityState === 'visible') lock = await navigator.wakeLock.request('screen'); } catch {} };
const isMark = () => { const m = mark(book); return !!m && m[0] === cur.id && clamp(m[1]) === at; };
const show = () => {
  $('ct').textContent = `${ar(at + 1)} من ${ar(N)}`; $('pb').style.width = (at + 1) / N * 100 + '%';
  $('pv').disabled = !at; $('nx').textContent = at < N - 1 ? 'التالي' : book.unit.finish;
  const on = isMark(); $('mk').setAttribute('aria-pressed', on); $('mk').lastElementChild.textContent = on ? 'العلامة هنا' : 'وقفت هنا';
  const m = mark(book); [...sc.children].forEach((p, i) => p.classList.toggle('mk', !!m && m[0] === cur.id && clamp(m[1]) === i));
};
const to = (i, b = 'smooth') => {
  i = Math.max(0, Math.min(N - 1, i)); const p = sc.children[i]; if (!p) return;
  const behavior = b === 'auto' || matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : b;
  sc.scrollTo({ left: p.offsetLeft - sc.children[0].offsetLeft, behavior });
  if (b === 'auto') { at = i; show(); }
};
const seen = () => { const x = st(book); x.at[cur.id] = at; x.last = [cur.id, at, Date.now()]; save(); };
const openReader = s => {
  cur = s; $('tt').textContent = s.t;
  const a = [first(book, s), ...s.c.map(c => CARD[c.k](c, book))]; N = a.length;
  sc.innerHTML = a.map(h => `<section class="pg" tabindex="-1">${h}</section>`).join('');
  $('rd').hidden = false; document.body.style.overflow = 'hidden'; $('home').inert = true;
  to(st(book).at[s.id] || 0, 'auto'); seen(); $('rd').focus({ preventScroll: true }); awake();
};
const closeReader = () => { cur = null; $('toast').hidden = true; $('rd').hidden = true; document.body.style.overflow = ''; $('home').inert = false; lock?.release().catch(() => {}); lock = null; };
let tid; const toast = (t, undo) => { const e = $('toast'), b = e.lastElementChild; e.firstElementChild.textContent = t; b.hidden = !undo; b.onclick = () => { undo(); e.hidden = true; }; e.hidden = false; clearTimeout(tid); tid = setTimeout(() => e.hidden = true, undo ? 6000 : 2600); };

sc.addEventListener('scroll', () => { if (!cur) return; const i = Math.round(Math.abs(sc.scrollLeft) / sc.clientWidth); if (i !== at && i < N) { at = i; seen(); show(); } }, { passive: true });
$('nx').onclick = () => {
  if (at < N - 1) return to(at + 1);
  const x = st(book); x.done[cur.id] = Date.now(); x.at[cur.id] = 0; x.last = null; save(); location.hash = book.id;
};
$('pv').onclick = () => to(at - 1);
$('cl').onclick = () => { location.hash = book.id; };
$('mk').onclick = () => {
  const x = st(book);
  if (isMark()) { x.log.pop(); toast('أزيلت العلامة'); }
  else { x.log.push([cur.id, at, Date.now()]); x.log = x.log.slice(-200); toast(`حُفظ الموضع: ${place(book, cur, at)}`); }
  save(); show();
};
sc.addEventListener('click', e => { const b = e.target.closest('.sh'); if (!b) return; const a = b.nextElementSibling; a.hidden = !a.hidden; b.setAttribute('aria-expanded', !a.hidden); b.textContent = a.hidden ? 'أظهر الجواب' : 'أخفِ الجواب'; });
sc.addEventListener('click', e => { const s = e.target.closest('summary'); if (!s) return; e.preventDefault(); S.more = !s.parentElement.open; save(); sc.querySelectorAll('.ex').forEach(d => d.open = S.more); });
const size = d => { S.k = Math.max(.8, Math.min(1.9, Math.round((S.k + d) * 100) / 100)); document.documentElement.style.setProperty('--k', S.k); if (d) save(); };
$('sm').onclick = () => size(-.12); $('lg').onclick = () => size(.12); size(0);
addEventListener('keydown', e => { if (!cur) return; if (e.key === 'ArrowLeft') { e.preventDefault(); to(at + 1); } else if (e.key === 'ArrowRight') { e.preventDefault(); to(at - 1); } else if (e.key === 'Escape') location.hash = book.id; });
document.addEventListener('visibilitychange', awake);

document.addEventListener('click', e => {
  const go = e.target.closest('[data-go]'), pos = e.target.closest('[data-pos]');
  if (go) { const b = BOOKS.find(b => b.id === go.dataset.go), t = target(b); 
    if (go.dataset.read) st(b).intro = 1;
    st(b).at[t.s.id] = t.card; save();
  }
  if (pos) { const b = BOOKS.find(b => b.id === pos.dataset.book), p = +pos.dataset.pos; st(b).at[pos.hash.split('-')[1]] = p; save(); }
});
$('home').addEventListener('click', async e => {
  const del = e.target.closest('[data-del]');
  if (del) {
    const x = st(BOOKS.find(b => b.id === del.dataset.book)), i = x.log.findIndex(l => l[2] === +del.dataset.del), l = x.log[i], y = scrollY;
    const redo = () => { save(); marksPage(); tabs('marks'); scrollTo(0, y); };
    x.log.splice(i, 1); redo(); toast('حُذفت العلامة', () => { x.log.splice(i, 0, l); if (location.hash === '#marks') redo(); else save(); }); return;
  }
  const d = e.target.closest('[data-done]');
  if (d) { const x = st(book), id = d.dataset.done; if (x.done[id]) delete x.done[id]; else x.done[id] = Date.now(); save(); const y = scrollY; bookPage(book); scrollTo(0, y); $('home').querySelector(`[data-done="${id}"]`).focus({ preventScroll: true }); return; }
  if (e.target.closest('#inst')) hint(true);
});

// ---------- a book's own visuals: shared ones live in visuals.js, a book can bring more in its folder ----------
let redraw = null;
const loaded = new Set();
const bring = async b => {
  if (!b.own || loaded.has(b.id)) return; loaded.add(b.id);
  await Promise.all(b.own.map(f => new Promise((ok, no) => { const css = f.endsWith('.css'), e = document.createElement(css ? 'link' : 'script'); if (css) { e.rel = 'stylesheet'; e.href = f; } else e.src = f; e.onload = ok; e.onerror = () => { loaded.delete(b.id); no(new Error(f)); }; document.head.append(e); })));
};
const viewPage = async (b, v, item) => {
  theme(b); book = b;
  $('home').innerHTML = `<header class="hero slim"><div class="in"><a class="back" href="#${b.id}">${ar(b.title)}</a><h1>${ar(v.t)}</h1><p>${ar(v.d)}</p></div></header><main id="view"></main>`;
  const here = location.hash;
  try { await bring(b); } catch (e) { console.error(e); $('view').innerHTML = '<p class="wait">تعذّر تحميل هذا العرض.</p>'; return; }
  if (location.hash !== here) return;
  redraw = window.VISUALS[v.type]($('view'), { book: b, view: v, item, state: st(b), save, ar, fmt, pg }) || null;
};

// ---------- routing: #iksir is a book, #iksir-3 its session 3, #yawm-map one of its visuals, #yawm-cards-5 an item in it ----------
const route = () => {
  const m = location.hash.match(/^#([a-z0-9]+)(?:-([a-z0-9]+))?(?:-([a-z0-9]+))?$/), b = m && BOOKS.find(b => b.id === m[1]), s = b && m[2] && ses(b, m[2]);
  const v = b && !s && m[2] && b.views?.find(v => v.id === m[2]);
  const was = !!cur; closeReader(); redraw = null; $('hint').hidden = true;
  tabs(m?.[1] === 'marks' ? 'marks' : 'books');
  if (m?.[1] === 'marks') { marksPage(); scrollTo(0, 0); return; }
  if (v) { scrollTo(0, 0); viewPage(b, v, m[3]); return; }
  if (s && s === b.sessions[0] && fresh(b)) { location.replace('#' + b.id + '-about'); return; } // a new book opens on its introduction
  if (b && b.intro && m[2] === 'about') { introPage(b); scrollTo(0, 0); return; }
  if (!b) { library(); scrollTo(0, 0); return; }
  const same = was && book === b; const y = scrollY; bookPage(b); scrollTo(0, same ? y : 0);
  if (s) openReader(s);
};
addEventListener('hashchange', () => BOOKS.length && route());
const ro = new ResizeObserver(() => { if (cur) to(at, 'auto'); else if (redraw) redraw(); else if (book?.road) road(book); });

addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; canInstall = true; if (BOOKS.length && !book && location.hash !== '#marks') library(); if (!$('splash')) hint(); });
(async () => {
  try {
    const list = await (await fetch('books.json')).json();
    BOOKS = await Promise.all(list.map(async f => (await fetch(f)).json()));
    for (const b of BOOKS) { // when a book's cards were rearranged, carry each saved place to the matching card
      const x = st(b);
      for (let r = x.rev || 1; r < (b.rev || 1); r++) {
        const M = b.moves[r] || {}, go = (id, p) => { const m = M[id]; return !m ? p : typeof p === 'string' ? m.s?.[+p.slice(1)] ?? 0 : m.c[Math.min(p, m.c.length - 1)]; };
        for (const l of [...x.log, ...(x.last ? [x.last] : [])]) l[1] = go(l[0], l[1]);
        for (const id in x.at) x.at[id] = go(id, x.at[id]);
      }
      x.rev = b.rev || 1;
    }
    save();
    for (const b of BOOKS) { // forget places in sessions that no longer exist
      const x = st(b), has = id => !!ses(b, id);
      x.log = x.log.filter(l => has(l[0])); if (x.last && !has(x.last[0])) x.last = null;
      for (const o of [x.done, x.at]) for (const id in o) if (!has(id)) delete o[id];
    }
    route(); setTimeout(() => { $('splash').classList.add('off'); setTimeout(() => $('splash').remove(), 400); }, Math.max(0, 1100 - performance.now())); ro.observe(document.body); ro.observe(sc);
  } catch (e) { console.error(e); $('splash').remove(); $('home').innerHTML = '<p class="wait">تعذّر فتح المكتبة. تحقق من الاتصال ثم أعد فتح الصفحة.</p>'; return; }
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) try {
    await navigator.serviceWorker.register('sw.js');
    canInstall = true; if (!book && location.hash !== '#marks') library(); setTimeout(hint, Math.max(0, 2200 - performance.now())); navigator.storage?.persist?.().catch(() => {});
  } catch {}
})();
}
