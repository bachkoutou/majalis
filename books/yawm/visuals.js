'use strict';
// «إيقاع اليوم»: the sky of the day and three figures, only for this book.
window.VISUALS.day = (el, { book, ar }) => {
  const times = [['الفجر', 1, 7, 58], ['الضحى', 3, 18.5, 34], ['الظهر', 10, 31, 18], ['العصر', 11, 43.5, 32], ['المغرب', 12, 56, 56], ['العشاء', 13, 69, 34, 1], ['القيام', 15, 81.5, 18, 1], ['السحر', 17, 92.5, 42, 1]];
  const land = '<svg viewBox="0 0 1200 140" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 140V92q120-46 260-20t250-14 260 10 220-26 210 34v64z" fill="#1b184855"/><path d="M0 140v-34h90V84h84v22h70V92h110v20h96V78h120v30h80V88h96v22h110V82h104v24h90V94h80v12h70v34z" fill="#1b1848"/><path d="M505 92h12v16h-12zM118 96h10v14h-10zM905 96h12v14h-12z" fill="#ffd9a0"/></svg>';
  el.innerHTML = `<nav class="dsky" aria-label="أوقات اليوم">${land}${times.map(s => `<a href="#${book.id}-cards-${s[1]}" class="${s[4] ? 'mn' : ''}" style="right:${s[2]}%;top:${s[3]}%"><i></i><span>${s[0]}</span></a>`).join('')}</nav>
<section class="band dark"><div class="in"><h2>راحة ثم ذروة</h2><div class="dfig">
<div><h3>ثلاث راحات تسبق ثلاث ذرى</h3><p>كل وقت نشاط يأتي بعد نوم (ص ١٩٦–١٩٧).</p><div class="dv pk">${[['قيام الليل', 'نوم أول الليل'], ['الفجر ومجلس الصباح', 'إغفاءة السحر'], ['الظهر والخطب والحوائج', 'القيلولة']].map(p => `<div><s>${p[0]}</s><u>${p[1]}</u></div>`).join('')}</div></div>
<div><h3>كيف يقسم الليل</h3><p>كصلاة داود عليه السلام: نوم فقيام فنوم (ص ١٧١).</p><div class="dv nt"><div style="flex:3"><b>نصفه</b>نوم</div><div class="on" style="flex:2"><b>ثلثه</b>قيام</div><div style="flex:1"><b>سدسه</b>نوم</div></div></div>
<div><h3>أربعون ركعة كل يوم وليلة</h3><p>ورده الراتب كما ذكره ابن القيم (ص ١٩٢). الرواتب ١٠ أو ١٢، والقيام ١١ أو ١٣.</p><div class="sq">${Array.from({ length: 40 }, (_, i) => `<i class="${i < 17 ? '' : i < 29 ? 'b' : 'd'}"></i>`).join('')}</div><div class="key"><span><i></i>١٧ فرضًا</span><span><i class="b"></i>١٢ راتبة</span><span><i class="d"></i>١١ قيام الليل</span></div></div>
</div></div></section>`;
};
