'use strict';
// Visuals any book can use. Each is VISUALS[type](element, { book, view, item, state, save, ar, fmt, pg })
// and may return a function that redraws it when the screen size changes.
window.VISUALS = {
  // Mind map. view.core: [title, small]; view.branches: [{ t, leaves: [{ t, m, to }] }], `to` is a page such as "cards-3" or a session id.
  map(el, { book, view, ar }) {
    const half = Math.ceil(view.branches.length / 2);
    const br = (b, k) => `<div class="br g${k % 6 + 1}" data-k="${k}"><div class="lv">${b.leaves.map(l => `<a href="#${book.id}-${l.to}"><b>${ar(l.t)}</b>${l.m ? ' · ' + ar(l.m) : ''}</a>`).join('')}</div><div class="hd">${ar(b.t)}</div></div>`;
    el.innerHTML = `<section class="band"><div class="in"><div class="map"><svg aria-hidden="true"></svg><div class="side r">${view.branches.slice(0, half).map(br).join('')}</div><div class="core">${ar(view.core[0])}<small>${ar(view.core[1])}</small></div><div class="side l">${view.branches.slice(half).map((b, i) => br(b, i + half)).join('')}</div></div></div></section>`;
    const m = el.querySelector('.map'), v = m.querySelector('svg');
    const draw = () => {
      if (getComputedStyle(v).display === 'none') return;
      const o = m.getBoundingClientRect(), R = e => { const r = e.getBoundingClientRect(); return { l: r.left - o.left, r: r.right - o.left, y: r.top - o.top + r.height / 2 }; }, c = R(m.querySelector('.core'));
      const cv = (x, y, X, Y, w) => `<path style="stroke:var(--c);stroke-width:${w}" d="M${x} ${y}C${(x + X) / 2} ${y} ${(x + X) / 2} ${Y} ${X} ${Y}"/>`;
      v.innerHTML = [...m.querySelectorAll('.br')].map(b => {
        const q = +b.dataset.k < half, d = R(b.querySelector('.hd'));
        return `<g class="${b.className.match(/g\d/)[0]}">${cv(q ? c.r - 8 : c.l + 8, c.y, q ? d.l : d.r, d.y, 5)}${[...b.querySelectorAll('.lv a')].map(a => { const e = R(a); return cv(q ? d.r : d.l, d.y, q ? e.l : e.r, e.y, 2); }).join('')}</g>`;
      }).join('');
    };
    draw(); document.fonts?.ready.then(draw);
    return draw;
  },

  // Cards to browse or to test yourself with. view.items: [{ id, g, t, p, q, idea, w, ws, i, do, art }].
  // Without items, it gathers the question cards of all the book's sessions.
  deck(el, { book, view, item, state, save, ar, fmt, pg }) {
    const known = state.known ||= {};
    const items = view.items || book.sessions.flatMap(s => s.c.filter(c => c.k === 'q').map((c, i) => ({ id: `${s.id}q${i}`, g: s.g, t: s.t, p: s.p, q: c.q, idea: c.x, to: s.id })));
    const G = [...new Set(items.map(x => x.g))]; let test = !view.items, g = -1;
    el.innerHTML = `<section class="band"><div class="in"><div class="tools"><button data-g="-1">الكل</button>${G.map((t, i) => `<button data-g="${i}">${ar(t)}</button>`).join('')}</div><div class="tools"><button class="test">اختبر نفسك</button><span role="status"></span></div><div class="deck">${items.map(x => { const k = G.indexOf(x.g) % 6 + 1; return `<article id="v-${x.id}" class="g${k}" data-g="${G.indexOf(x.g)}">${x.art ? `<div class="art" aria-hidden="true">${book.art[x.art]}</div>` : ''}<div class="bd"><div class="tag"><span>${ar(x.g)}</span><span>${pg(x.p)}</span></div><h3>${ar(x.t)}</h3><p class="ask">${fmt(x.q)}</p><button class="see">أظهر الجواب</button><div class="re"><p>${fmt(x.idea)}</p>${x.w ? `<blockquote>«${fmt(x.w)}»<small>${ar(x.ws)}</small></blockquote>` : ''}${x.i ? `<ul>${x.i.map(t => `<li>${fmt(t)}</li>`).join('')}</ul>` : ''}${x.do ? `<p class="act"><b>خطوة عملية:</b> ${fmt(x.do)}</p>` : ''}${x.to ? `<a href="#${book.id}-${x.to}">افتح ${book.unit.the}</a>` : ''}<button class="know" data-id="${x.id}"></button></div></div></article>`; }).join('')}</div></div></section>`;
    const D = el.querySelector('.deck'), A = [...D.children], paint = () => {
      D.classList.toggle('test', test); el.querySelector('.test').setAttribute('aria-pressed', test);
      el.querySelectorAll('.tools [data-g]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.g === g));
      A.forEach(a => a.hidden = g >= 0 && +a.dataset.g !== g);
      D.querySelectorAll('.know').forEach(b => { const on = !!known[b.dataset.id]; b.setAttribute('aria-pressed', on); b.textContent = on ? 'أتقنتها' : 'علّمها متقنة'; });
      const n = items.filter(x => known[x.id]).length; el.querySelector('[role=status]').textContent = n ? `أتقنت ${ar(n)} من ${ar(items.length)}` : '';
    };
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.g) g = +b.dataset.g;
      else if (b.className === 'test') { test = !test; A.forEach(a => a.classList.remove('open')); }
      else if (b.className === 'see') b.closest('article').classList.add('open');
      else if (b.dataset.id) { if (known[b.dataset.id]) delete known[b.dataset.id]; else known[b.dataset.id] = 1; save(); }
      paint();
    };
    paint();
    const a = item && el.querySelector('#v-' + item); if (a) { a.classList.add('open', 'hit'); a.scrollIntoView({ block: 'start' }); }
  },
};
