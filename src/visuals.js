'use strict';
// Visual cards, for any book: a card { k: 'g', type, h, p, x, d } draws VISUALS[type](d, { ar, fmt, book }).
window.VISUALS = {
  // { core, b: [[branch, [leaf, ...]], ...] }
  map: (d, { fmt }) => `<div class="vmap"><p class="core">${fmt(d.core)}</p><div class="brs">${d.b.map((b, i) => `<div class="g${i % 6 + 1}"><b>${fmt(b[0])}</b><ul>${b[1].map(l => `<li>${fmt(l)}</li>`).join('')}</ul></div>`).join('')}</div></div>`,
  // { on: [time, ...], n: [[time, text], ...] }
  day: (d, { fmt }) => {
    const T = [['الفجر', 7, 64], ['الضحى', 19, 42], ['الظهر', 31, 20], ['العصر', 44, 38], ['المغرب', 56, 62], ['العشاء', 69, 40, 1], ['القيام', 81, 18, 1], ['السحر', 93, 46, 1]], on = d.on || [];
    return `<div class="vday"><svg viewBox="0 0 600 90" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 90V52q90-26 200-8t200-6 200 4v48z" fill="#1b184866"/><path d="M0 90V70h60V54h56v16h60V48h20v22h80V58h60v12h70V50h60v20h74V56h60v14h60v20z" fill="#1b1848"/></svg>${T.map(t => `<span class="${t[3] ? 'mn' : ''} ${on.includes(t[0]) ? 'on' : ''}" style="right:${t[1]}%;top:${t[2]}%"><i></i>${t[0]}</span>`).join('')}</div>${d.n?.length ? `<dl class="vn">${d.n.map(n => `<div><dt>${fmt(n[0])}</dt><dd>${fmt(n[1])}</dd></div>`).join('')}</dl>` : ''}`;
  },
  // { b: [[label, size, detail, lit], ...] }
  bars: (d, { fmt }) => `<div class="vbars">${d.b.map(b => `<div class="${b[3] ? 'on' : ''}" style="flex:${+b[1]}"><b>${fmt(b[0])}</b>${b[2] ? `<span>${fmt(b[2])}</span>` : ''}</div>`).join('')}</div>`,
  // { b: [[from, to], ...] }
  pairs: (d, { fmt }) => `<div class="vpairs">${d.b.map(b => `<div><span>${fmt(b[0])}</span><svg viewBox="0 0 24 24" aria-label="ثم" role="img"><path d="M20 12H5M11 6l-6 6 6 6"/></svg><b>${fmt(b[1])}</b></div>`).join('')}</div>`,
  // { b: [[label, number], ...] }
  count: (d, { ar, fmt }) => `<div class="vcount" aria-hidden="true">${d.b.map((b, i) => `<i class="n${i % 4}"></i>`.repeat(+b[1])).join('')}</div><ul class="vkey">${d.b.map((b, i) => `<li><i class="n${i % 4}"></i><b>${ar(b[1])}</b> ${fmt(b[0])}</li>`).join('')}</ul>`,
  // { b: [[title, [point, ...]], [title, [point, ...]]] }
  compare: (d, { fmt }) => `<div class="vcmp">${d.b.map((b, i) => `<div class="n${i}"><h3>${fmt(b[0])}</h3><ul>${b[1].map(x => `<li>${fmt(x)}</li>`).join('')}</ul></div>`).join('')}</div>`,
  // { svg }: a drawing of our own, in currentColor
  svg: (d) => `<div class="vsvg">${d.svg}</div>`,
  // { art }
  pic: (d, { book }) => `<div class="pic in1">${book.art[d.art]}</div>`,
};
