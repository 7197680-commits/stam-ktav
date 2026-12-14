

// תמונה עם סימונים להערה אחת: הצילום (לחיצה על אות מסומנת מגדילה אותה), ומתחתיו כל אות מסומנת לבד עם המספר או הסיבה שלה

window.StamMarks = (h, r, k) => {

  const img = r && r.images && r.images[k]; if (!img) return '';

  const cs = (r.crops && r.crops[k]) || [];

  const id = 'mk' + Math.random().toString(36).slice(2, 8);

  return `<div class="mk-wrap"><img src="${img}" data-zoom alt="הצילום, עם סימון רק של האותיות שההערה הזו מדברת עליהן" style="width:100%;border-radius:12px;border:1px solid var(--line);margin:0 0 6px;cursor:zoom-in;display:block">

      ${cs.map((c, i) => `<button type="button" data-mk="${id}-${i}" aria-label="הגדלת האות המסומנת ${i + 1}" style="left:${(c.spot[0] * 100).toFixed(2)}%;top:${(c.spot[1] * 100).toFixed(2)}%;width:max(22px,${(c.spot[2] * 100).toFixed(2)}%);height:max(22px,${(c.spot[3] * 100).toFixed(2)}%)"></button>`).join('')}</div>

    ${cs.length ? `<p class="muted" style="font-size:14px;margin:4px 0 6px">${h.icon('search')} האותיות המסומנות, אחת אחת. לחיצה על אות מגדילה אותה.</p>

    <div class="marks-strip">${cs.map((c, i) => `<figure style="--mc:${c.col}"><img id="${id}-${i}" src="${c.src}" data-zoom alt="אות מסומנת: ${h.esc(c.label)}"><figcaption>${h.esc(c.label)}</figcaption></figure>`).join('')}</div>`

    : `<p class="muted" style="font-size:14px;margin:0 0 10px">${h.icon('search')} סימנתי רק את האותיות של ההערה הזו. לחיצה מגדילה.</p>`}`;

};

document.addEventListener('click', e => {

  const b = e.target.closest('[data-mk]'); if (!b) return;

  e.preventDefault(); e.stopPropagation();

  const t = document.getElementById(b.dataset.mk); if (t) t.click();

}, true);





// שלושת המדדים החלשים מול יענקי שוורץ, במספרים. המספרים של יענקי נמדדו בשמונה צילומים שלו (החציון)

window.STAM_YANKI = {

  s_spacing: [{ k: 'cvGap', y: 0.425, l: 'שונות הרווחים בין האותיות', f: v => Math.round(v * 100) + '%' }],

  s_height: [{ k: 'lowFrac', y: 0.009, l: 'אותיות שהגג שלהן נמוך מהקו', f: v => Math.round(v * 100) + '%' }],

  s_lines: [{ k: 'roof', y: 0.022, l: 'סטייה מקו הגגות (מגובה השורה)', f: v => Math.round(v * 1000) / 10 + '%' }],

  s_linegap: [{ k: 'ratio', y: 2.995, l: 'כמה פעמים החלל נכנס ברווח שבין השורות', f: v => (Math.round(v * 10) / 10).toFixed(1) }, { k: 'lgMed', y: 1.002, l: 'הרווח בין השורות מול גובה השורה', f: v => (Math.round(v * 100) / 100).toFixed(2) }],

  s_weight: [{ k: 'cvThick', y: 0.154, l: 'שונות עובי הגגות', f: v => Math.round(v * 100) + '%' }],

  s_seats: [{ k: 'seat', y: 0.047, l: 'סטייה מקו המושבים (מגובה השורה)', f: v => Math.round(v * 1000) / 10 + '%' }],

  s_inner: [{ k: 'det.inner', y: 0.33, l: 'החלל בתוך האות (ע״ק)', f: v => (Math.round(v * 30) / 10).toFixed(1) }],
  s_roofw: [{ k: 'det.roofW', y: 0.335, l: 'עובי הגג (מגובה האות)', f: v => Math.round(v * 100) + '%' }],
  s_contrast: [{ k: 'det.contrast', y: 3.3, l: 'כמה הגג עבה מהדופן', f: v => 'פי ' + (Math.round(v * 10) / 10).toFixed(1) }],
  s_roofeven: [{ k: 'det.roofEven', y: 0.44, l: 'שינוי בעובי לאורך הגג', f: v => Math.round(v * 100) + '%' }],
  s_ratio13: [{ k: 'ratio', y: 2.995, l: 'כמה פעמים החלל נכנס ברווח שבין השורות', f: v => (Math.round(v * 10) / 10).toFixed(1) }],
  s_grid: [{ k: 'gridW', y: 3.063, l: 'רוחב האותיות הרחבות (ע״ק)', f: v => (Math.round(v * 10) / 10).toFixed(1) }, { k: 'gridGap', y: 1.111, l: 'החלל בתוך האות (ע״ק)', f: v => (Math.round(v * 10) / 10).toFixed(1) }, { k: 'gridRoof', y: 1.033, l: 'עובי הגג (ע״ק)', f: v => (Math.round(v * 10) / 10).toFixed(1) }]

};

window.StamVsYanki = (h, r, labels) => {

  const Y = window.STAM_YANKI, f0 = r.facts || {}, f = { ...f0 }; if (f0.det) for (const [k, v] of Object.entries(f0.det)) f['det.' + k] = v;

  const weak = Object.entries(r.scores || {}).filter(([k, v]) => v != null && v < 100 && Y[k]).sort((a, b) => a[1] - b[1]).slice(0, 3);

  if (!weak.length) return '';

  const rows = weak.map(([k, v]) => {

    const ms = Y[k].filter(m => typeof f[m.k] === 'number');

    const m = ms.sort((a, b) => Math.abs(f[b.k] / b.y - 1) - Math.abs(f[a.k] / a.y - 1))[0];

    return `<div class="vs__row"><div><b>${h.esc(labels[k] || k)}</b>${m ? `<small>${h.esc(m.l)}</small>` : ''}</div>

      <div class="vs__num" style="color:${v >= 80 ? 'var(--c-green)' : v >= 60 ? 'var(--c-yellow)' : 'var(--c-red)'}">${m ? m.f(f[m.k]) : v}<span>אצלך</span></div>

      <div class="vs__num" style="color:var(--accent)">${m ? m.f(m.y) : 100}<span>יענקי</span></div></div>`;

  }).join('');

  return `<section class="card set"><h2 style="margin:0 0 4px">מול יענקי שוורץ</h2>

    <p class="muted" style="margin:0 0 12px;font-size:15px">שלושת המדדים החלשים שלך בצילום הזה, ומה נמדד אצל יענקי באותו מדד. יענקי מקבל 100 בכולם, והציון הכללי שלו 100.</p>

    <div class="vs">${rows}</div></section>`;

};





// האות שלך מול אותה אות של יענקי שוורץ, אחת ליד השנייה, על אותן 9 משבצות.

// האותיות של יענקי נלקחות מצילום האלף־בית שלו (yanki-alefbet.jpg), פעם אחת לכל אות

(function () {

  const cache = {}, busy = {};

  const SKIP = 'ןף'; // בצילום האלף־בית שלו הן לא מזוהות טוב

  async function load(ch) {

    if (cache[ch] !== undefined || busy[ch]) return;

    busy[ch] = true;

    try {

      const b = await (await fetch('yanki-alefbet.jpg')).blob();

      const r = await window.StamCompare.autoCompare(new File([b], 'yanki.jpg', { type: 'image/jpeg' }), [ch]);

      cache[ch] = r.results[0] ? r.results[0].userImg : null;

    } catch (e) { cache[ch] = null; }

    busy[ch] = false; LazyApp.helpers.render();

  }

  window.StamYankiSide = (h, r) => {

    const ch = r && r.letter; if (!ch || SKIP.includes(ch) || !window.StamCompare) return '';

    if (cache[ch] === undefined) { setTimeout(() => load(ch), 50); }

    const y = cache[ch];

    if (y === null) return '';

    const fig = (src, cap) => `<figure style="margin:0;flex:1;display:grid;gap:4px;justify-items:center">${src ? `<img src="${src}" data-zoom alt="${h.esc(cap)}" style="width:100%;max-width:200px;border-radius:12px;border:1px solid var(--line);cursor:zoom-in;background:#fff">` : `<div style="width:100%;max-width:200px;aspect-ratio:3/4;border-radius:12px;background:var(--surface-2);display:grid;place-items:center;color:var(--muted);font-size:14px">מכין...</div>`}<figcaption style="font-weight:700">${h.esc(cap)}</figcaption></figure>`;

    return `<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)"><b>שלך מול יענקי שוורץ</b>

      <p class="muted" style="margin:2px 0 10px;font-size:14px">אותה אות, על אותן 9 משבצות. כך רואים מה שונה בצורה.</p>

      <div style="display:flex;gap:12px">${fig(r.userImg, `ה${ch}׳ שלך`)}${fig(y, `ה${ch}׳ של יענקי`)}</div></div>`;

  };

})();



// הערות אחת אחרי השנייה: כרטיס אחד, עם "ההערה הבאה" ו"הקודמת"
(function () {
  const pos = {};
  window.StamStep = (h, key, items, card) => {
    if (!items.length) return '';
    const i = Math.min(pos[key] || 0, items.length - 1);
    const nav = items.length > 1 ? `<div style="display:flex;gap:8px;align-items:center;margin-top:12px">
        <button class="btn btn--ghost btn--sm" data-step="${key}" data-d="-1" ${i === 0 ? 'disabled' : ''} style="flex:1">הקודמת</button>
        <span class="muted" style="font-size:15px;min-width:70px;text-align:center">${i + 1} מתוך ${items.length}</span>
        <button class="btn btn--sm" data-step="${key}" data-d="1" ${i === items.length - 1 ? 'disabled' : ''} style="flex:1">ההערה הבאה</button></div>` : '';
    return `<div data-step-box="${key}">${card(items[i], i)}${nav}</div>`;
  };
  window.StamStepReset = key => { delete pos[key]; };
  window.StamStepPos = key => pos[key] || 0;
  window.StamStepSet = (key, i) => { pos[key] = i; };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-step]'); if (!b || b.disabled) return;
    const k = b.dataset.step; pos[k] = Math.max(0, (pos[k] || 0) + Number(b.dataset.d));
    LazyApp.helpers.render();
    const box = document.querySelector(`[data-step-box="${k}"]`); if (box) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
})();

// מסך "היום": מה לתרגל היום.
// בוחר 2 אותיות שהכי צריכות עבודה (קודם "צריך עבודה", אחר כך "בשיפור"; מתוכן אלה שהכי מזמן לא תורגלו),
// מציג את הכללים שלהן מהחומרים, ומוסיף כלל טכניקה אחד וכלל כללי אחד שמתחלפים כל יום.
(function () {
  const dayKey = () => { const d = new Date(); return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); };
  const open = r => r.status !== 'הופנם';
  const pick = (list, salt) => list.length ? list[(dayKey() + salt) % list.length] : null;

  LazyApp.view('today', (params, h) => {
    const letters = h.rows.letters || [];
    const rules = h.rows.rules || [];
    const practices = h.rows.practices || [];
    const T = { letters: h.table('letters'), rules: h.table('rules'), practices: h.table('practices') };

    const lastPracticed = id => practices.filter(p => p.letter === id).reduce((m, p) => Math.max(m, new Date(p.when || p.created_at).getTime() || 0), 0);
    const rank = { 'צריך עבודה': 0, 'בשיפור': 1, 'עוד לא בדקתי': 2 };
    const weak = letters
      .filter(l => l.status in rank && rules.some(r => r.letter === l.id && open(r)))
      .sort((a, b) => rank[a.status] - rank[b.status] || lastPracticed(a.id) - lastPracticed(b.id))
      .slice(0, 2);

    const technique = rules.filter(r => !r.letter && r.category === 'טכניקה ומשיכת קווים' && open(r));
    const working = technique.filter(r => r.status === 'בעבודה');
    const tech = pick(working.length ? working : technique, 0);
    const general = pick(rules.filter(r => !r.letter && r.category !== 'טכניקה ומשיכת קווים' && open(r)), 3);

    const ruleRow = r => `<a class="item" href="#/t/rules/${h.esc(r.id)}">
        <span class="item__main"><b>${h.esc(r.title)}</b>${r.text ? `<small>${h.esc(r.text)}</small>` : ''}</span>
      </a>`;
    const logBtn = (q, label) => `<a class="btn" href="#/t/practices/new?${q}" style="margin-top:12px;width:100%">${h.icon('plus')}${label}</a>`;

    const today = new Date();
    const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    const letterBlock = l => {
      const lr = rules.filter(r => r.letter === l.id && open(r))
        .sort((a, b) => (a.status === 'בעבודה' ? -1 : 0) - (b.status === 'בעבודה' ? -1 : 0)).slice(0, 3);
      const last = lastPracticed(l.id);
      return `<section class="card set">
        <div class="section__head"><h2 style="display:flex;align-items:center;gap:12px"><span style="font-size:44px;line-height:1;font-family:'Frank Ruhl Libre','David',serif">${h.esc(l.letter)}</span>${h.esc(l.name || '')}</h2>
          <span style="display:flex;gap:14px"><a href="#/x/compare?letter=${encodeURIComponent(l.id)}">השוואה ללוח</a><a href="#/t/letters/${h.esc(l.id)}">לאות</a></span></div>
        <p class="muted" style="margin:0 0 10px">${h.esc(l.status)} · ${last ? 'תורגלה לאחרונה ' + h.esc(h.relDay(new Date(last).toISOString())) : 'עוד לא תורגלה'}</p>
        ${l.chart || l.shape ? `<div style="display:flex;gap:14px;align-items:flex-start;margin:0 0 12px">
          ${l.chart ? `<img src="${h.esc(l.chart)}" data-zoom alt="${h.esc(l.letter)} בלוח צורת האותיות" style="width:110px;flex:none;border-radius:12px;border:1px solid var(--line);cursor:zoom-in">` : ''}
          ${l.shape ? `<p style="margin:0;font-size:16px"><b>על 9 המשבצות: </b>${h.esc(l.shape)}</p>` : ''}
        </div>` : ''}
        ${window.StamFixNotes ? window.StamFixNotes(h, l.id) : ''}
        <div class="list">${lr.map(ruleRow).join('')}</div>
        ${window.StamDrillBtn ? window.StamDrillBtn(h, lr[0] ? { rule: lr[0] } : { rule: { id: '', letter: l.id } }) : ''}
        ${logBtn(`letter=${encodeURIComponent(l.id)}&when=${iso}&focus=${encodeURIComponent('צורת אות')}${lr[0] ? '&rule=' + encodeURIComponent(lr[0].id) : ''}`, 'רשמתי תרגול של האות הזו')}
      </section>`;
    };

    const ruleBlock = (r, heading, focus) => r ? `<section class="card set">
        <div class="section__head"><h2>${heading}</h2><a href="#/t/rules/${h.esc(r.id)}">לכלל</a></div>
        <div class="list">${ruleRow(r)}</div>
        ${window.StamDrillBtn ? window.StamDrillBtn(h, { rule: r }) : ''}
        ${logBtn(`rule=${encodeURIComponent(r.id)}&when=${iso}&focus=${encodeURIComponent(focus)}`, 'רשמתי תרגול')}
      </section>` : '';

    const empty = !weak.length && !tech && !general;
    return `${h.top('מה לתרגל היום', 'לפי האותיות הכי חלשות שלך והכללים מהחומרים')}
      ${empty ? `<div class="empty"><b>אין כרגע מה לתרגל</b>סמנת את כל הכללים כ"הופנם". כל הכבוד. אפשר לסמן אות כ"צריך עבודה" כדי שתחזור לכאן.</div>` : ''}
      ${window.StamTodayArea ? window.StamTodayArea(h) : ''}
      ${weak.length ? `<h2 style="margin:8px 0 12px">שתי אותיות להיום</h2>${weak.map(letterBlock).join('')}` : ''}
      <a class="card set" href="#/x/shapes" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit"><span style="font-size:30px">${h.icon('file')}</span><span><b>לוח צורת האותיות</b><br><span class="muted">כל האותיות על 9 המשבצות, עם הדקויות של כל אחת</span></span></a>
      <a class="card set" href="#/x/compare" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit"><span style="font-size:30px">${h.icon('camera')}</span><span><b>השוואת אות ללוח</b><br><span class="muted">מצלמים אות אחת, ומקבלים את הפערים מהלוח</span></span></a>
      ${ruleBlock(tech, 'טכניקה להיום', 'משיכת קווים')}
      ${ruleBlock(general, 'כלל כללי להיום', general ? (general.category === 'איזון לובן ומרווחים' ? 'מרווחים ואיזון לובן' : general.category === 'חדות' ? 'חדות וקוצים' : 'משקלים ונטיות') : '')}
      <div style="height:90px"></div>`;
  });
})();

// מסך "צורת האותיות": מבנה 9 המשבצות, וכל אות עם התמונה שלה מהלוח והדקויות שלה
(function () {
  LazyApp.view('shapes', (params, h) => {
    const letters = h.rows.letters || [];
    const grid = (h.rows.rules || []).filter(r => r.category === 'מבנה 9 המשבצות');
    const cell = (label, sub, tall) => `<div style="border:1px solid var(--line);display:flex;align-items:center;justify-content:center;flex-direction:column;padding:4px;${tall ? 'min-height:64px;background:var(--surface-2,rgba(33,173,173,.08))' : 'min-height:48px'}"><b style="font-size:15px">${label}</b>${sub ? `<small class="muted">${sub}</small>` : ''}</div>`;
    return `${h.top('צורת האותיות', 'כל אות בנויה על 9 משבצות')}
      <a class="card set" href="#/x/compare" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit"><span style="font-size:30px">${h.icon('camera')}</span><span><b>השוואת אות שלך ללוח</b><br><span class="muted">מצלמים אות, ורואים אותה על 9 המשבצות מול הלוח, עם מה הכי חשוב לתקן</span></span></a>
      <section class="card set">
        <h2 style="margin:0 0 12px">שלוש שורות, שלוש עמודות</h2>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);max-width:320px;margin:0 auto 14px">
          ${cell('גג', 'עובי קולמוס')}${cell('גג')}${cell('גג')}
          ${cell('חלל', 'קצת יותר מקולמוס', 1)}${cell('חלל', '', 1)}${cell('חלל', '', 1)}
          ${cell('מושב', 'עובי קולמוס')}${cell('מושב')}${cell('מושב')}
        </div>
        <div class="list">${grid.map(r => `<a class="item" href="#/t/rules/${h.esc(r.id)}"><span class="item__main"><b>${h.esc(r.title)}</b><small>${h.esc(r.text || '')}</small></span></a>`).join('')}</div>
      </section>
      <h2 style="margin:8px 0 12px">כל אות והדקויות שלה</h2>
      ${letters.map(l => `<a class="card set" href="#/t/letters/${h.esc(l.id)}" style="display:flex;gap:14px;align-items:flex-start;text-decoration:none;color:inherit">
          ${l.chart ? `<img src="${h.esc(l.chart)}" alt="${h.esc(l.letter)}" loading="lazy" style="width:96px;flex:none;border-radius:12px;border:1px solid var(--line)">` : `<span style="font-size:44px;width:96px;text-align:center">${h.esc(l.letter)}</span>`}
          <span><b style="font-size:18px">${h.esc(l.name || l.letter)}</b><br><span style="font-size:16px">${h.esc(l.shape || '')}</span>${window.StamFixNotes ? window.StamFixNotes(h, l.id) : ''}</span>
        </a>`).join('')}
      <p class="muted" style="font-size:14px">התמונות מתוך "לוח צורת האותיות" של מכון אמנות הכתיבה התמה.</p>
      <div style="height:90px"></div>`;
  });
})();

// מסך "בדיקה": מצלמים את המזוזה, המערכת מודדת ומראה מה הכי חשוב לשפר, ושומרת כדי לראות התקדמות.
(function () {
  let state = { busy: false, result: null, error: '' };
  const A = window.StamAnalyze;
  const KEYS = ['s_spacing', 's_height', 's_lines', 's_seats', 's_linegap', 's_weight', 's_grid', 's_inner', 's_roofw', 's_contrast', 's_roofeven', 's_ratio13'];
  const has = v => v !== '' && v != null;
  const iso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const color = s => s >= 80 ? 'var(--c-green)' : s >= 60 ? 'var(--c-yellow)' : 'var(--c-red)';
  const bar = (label, s, extra = '') => `<div style="margin:10px 0">
      <div style="display:flex;justify-content:space-between;font-size:15px"><span>${label}</span><b>${s}${extra}</b></div>
      <div style="height:10px;border-radius:99px;background:var(--line);overflow:hidden;margin-top:6px"><div style="height:100%;width:${s}%;background:${color(s)};border-radius:99px"></div></div>
    </div>`;

  // מצב תרגיל: כשנכנסים מתרגיל או מתחום, המדד של התרגיל מוצג ראשון, ומספיקה שורה אחת בצילום
  let drill = { area: '', rule: '' };
  const focusKeys = () => drill.area && window.STAM_AREAS && window.STAM_AREAS[drill.area] ? (window.STAM_AREAS[drill.area].keys || []) : [];
  function improveList(h, scores, facts, n = 3, first = []) {
    const rules = h.rows.rules || [];
    const rank = x => (first.includes(x.k) ? -1000 : 0) + x.s;
    return KEYS.map(k => ({ k, s: scores[k] })).filter(x => has(x.s)).sort((a, b) => rank(a) - rank(b)).slice(0, n).filter(x => x.s < 90 || first.includes(x.k)).map(x => {
      const m = A.METRICS[x.k];
      const rs = m.rules.map(id => rules.find(r => r.id === id)).filter(Boolean);
      return { k: x.k, s: x.s, label: m.label, tip: m.tip(facts), rules: rs };
    });
  }

  function progressHtml(h) {
    const checks = [...(h.rows.checks || [])].filter(c => !c.drill && c.total !== '' && c.total != null).sort((a, b) => String(a.when).localeCompare(String(b.when)) || String(a.created_at).localeCompare(String(b.created_at)));
    if (!checks.length) return `<section class="section"><div class="empty"><b>עוד אין בדיקות שמורות</b>אחרי הבדיקה הראשונה תראה כאן את ההתקדמות שלך לאורך זמן.</div></section>`;
    const first = checks[0], last = checks[checks.length - 1], prev = checks[checks.length - 2];
    const W = 320, H = 110, P = 14;
    const pts = checks.map((c, i) => [P + (checks.length === 1 ? (W - 2 * P) / 2 : i * (W - 2 * P) / (checks.length - 1)), H - P - (c.total / 100) * (H - 2 * P)]);
    const svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;direction:ltr" aria-label="ציון כללי לאורך זמן">
        <line x1="${P}" x2="${W - P}" y1="${H - P - 0.8 * (H - 2 * P)}" y2="${H - P - 0.8 * (H - 2 * P)}" stroke="var(--line)" stroke-dasharray="4 4"/>
        <polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
        ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="var(--accent)"/><text x="${p[0]}" y="${p[1] - 10}" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">${checks[i].total}</text>`).join('')}
      </svg>`;
    const diff = (a, b) => { const d = (a || 0) - (b || 0); return d > 0 ? `<span style="color:var(--c-green)">+${d}</span>` : d < 0 ? `<span style="color:var(--c-red)">${d}</span>` : '<span class="muted">0</span>'; };
    const rows = KEYS.filter(k => has(last[k])).map(k => `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line);font-size:15px">
        <span>${A.METRICS[k].label}</span><span><b>${last[k] ?? ''}</b>${prev ? ` · מהקודמת ${diff(last[k], prev[k])}` : ''}${checks.length > 2 ? ` · מההתחלה ${diff(last[k], first[k])}` : ''}</span></div>`).join('');
    let verdict = '';
    if (prev) {
      const gains = KEYS.filter(k => has(last[k]) && has(first[k])).map(k => ({ k, d: last[k] - first[k] })).sort((a, b) => b.d - a.d);
      const best = gains[0] || { d: 0 }, worst = gains[gains.length - 1] || { d: 0 };
      verdict = `<p style="margin:0 0 8px">${last.total >= first.total ? `מאז הבדיקה הראשונה הציון הכללי עלה מ־${first.total} ל־${last.total}.` : `הציון הכללי ירד מ־${first.total} ל־${last.total}. כדאי לבדוק שהצילום נעשה באותם תנאים.`}
        ${best.d > 0 ? ` הכי השתפרת ב<b>${A.METRICS[best.k].label}</b> (+${best.d}).` : ''}${worst.d < 0 ? ` שים לב ל<b>${A.METRICS[worst.k].label}</b> (${worst.d}).` : ''}</p>`;
    }
    return `<section class="section"><div class="section__head"><h2>ההתקדמות שלך</h2><a href="#/t/checks">כל הבדיקות</a></div>
      <div class="card set">${verdict}${svg}${rows}<p class="muted" style="margin:10px 0 0;font-size:14px">${checks.length} בדיקות. הקו המקווקו הוא ציון 80.</p></div></section>`;
  }

  LazyApp.view('check', (params, h) => {
    const qa = params.get('area') || '', qr = params.get('rule') || '';
    if (qa !== drill.area || qr !== drill.rule) { drill = { area: qa, rule: qr }; state = { busy: false, result: null, error: '' }; window.StamStepReset('check'); }
    const DA = drill.area ? (h.rows.areas || []).find(a => a.id === drill.area) : null;
    const DR = drill.rule ? (h.rows.rules || []).find(x => x.id === drill.rule) : null;
    const r = state.result;
    let body = '';
    if (state.busy) body = `<section class="card set" style="text-align:center"><b>מודד את הכתב...</b><p class="muted">זה לוקח כמה שניות.</p></section>`;
    else if (r) {
      const imp = improveList(h, r.scores, r.facts, KEYS.length, focusKeys());
      body = `<section class="card set">
          <div style="display:flex;align-items:baseline;gap:10px"><b style="font-size:48px;line-height:1;color:${color(r.total)}">${r.total}</b><span>ציון כללי מתוך 100</span></div>
          <p class="muted" style="margin:6px 0 10px;font-size:15px">רמת מומחה: הסופר יענקי שוורץ מקבל 100. הציון הכללי מחמיר, כי כל הפרטים צריכים להתקיים יחד. כל פרט שחסר מוריד את הכל.</p>
          <p class="muted" style="margin:6px 0 0">זיהיתי ${r.facts.lines} שורות ובערך ${r.facts.letters} אותיות.${r.facts.pen && r.facts.pen.line != null ? ` עובי קולמוס בשורה: <b>${(Math.round(r.facts.pen.line * 10) / 10).toLocaleString('he-IL')}</b>.` : ''}</p>
          ${r.facts.pen && r.facts.pen.line != null && window.StamPenTarget && window.StamPenTarget.get(h) != null ? `<p style="margin:4px 0 0;font-size:15px">${window.StamPenTarget.html(h, r.facts.pen.line)}</p>` : ''}
          ${KEYS.filter(k => has(r.scores[k])).map(k => bar(A.METRICS[k].label, r.scores[k])).join('')}
        </section>
        ${window.StamAI ? window.StamAI.block(h, r, 'check') : ''}
        ${r.facts.touching ? `<section class="card set" style="border:2px solid var(--c-red)"><b>${r.facts.touching} מקומות שנראים כמו אותיות נוגעות</b><p style="margin:6px 0 0">מסומנים באדום על התמונה. זו מדידה של צילום ולא בדיקת כשרות. כדאי להראות למגיה.</p><div style="margin-top:10px">${window.StamMarks(h, r, 'touching')}</div></section>` : ''}
        <section class="section"><div class="section__head"><h2>${DA ? 'מה לתקן בתרגיל' : 'הכי חשוב לשפר'}</h2></div>
          ${imp.length ? window.StamStep(h, 'check', imp, (x, i) => `<div class="card set" style="margin:0">
            <b style="font-size:18px">${i + 1}. ${x.label} <span style="color:${color(x.s)}">(${x.s})</span></b>
            <a href="#/t/areas/a-${({ s_spacing: 'spacing', s_height: 'height', s_lines: 'lines', s_linegap: 'linegap', s_weight: 'weight', s_grid: 'shape', s_seats: 'seats', s_inner: 'shape', s_roofw: 'roofs', s_contrast: 'strokes', s_roofeven: 'weight', s_ratio13: 'linegap' })[x.k]}" style="font-size:15px;display:inline-block;margin-top:4px">ההתקדמות שלך בתחום הזה</a>
            <p style="margin:6px 0 10px">${h.esc(x.tip)}</p>
            ${window.StamMarks(h, r, x.k)}
            <div class="list">${x.rules.map(rr => `<a class="item" href="#/t/rules/${h.esc(rr.id)}"><span class="item__main"><b>${h.esc(rr.title)}</b><small>${h.esc(rr.text || '')}</small></span></a>`).join('')}</div>
          </div>`) : `<div class="empty"><b>הכל נראה אחיד</b>בכל המדדים יצא ציון 90 ומעלה.</div>`}
        </section>
        ${r.weakCmp === 'busy' ? `<section class="card set"><b>משווה את האותיות הכי חלשות ללוח...</b><p class="muted" style="margin:4px 0 0">מזהה כל אות ומניח אותה על 9 המשבצות של הלוח.</p></section>`
          : Array.isArray(r.weakCmp) && r.weakCmp.length ? `<section class="section"><div class="section__head"><h2>האותיות הכי רחוקות מהלוח</h2></div>
            <p class="muted" style="margin:0 0 10px">מצאתי בדף את האותיות הרחבות שהכי רחוקות מ־9 המשבצות, וזיהיתי לבד איזו אות כל אחת. לחיצה על תמונה מגדילה אותה.</p>
            ${r.weakCmp.map(c => `<div class="card set">
              <b style="font-size:18px">${h.esc(c.letter)}׳ <span style="color:${color(c.match)}">(התאמה ${c.match}%)</span></b>
              <img src="${c.summaryImg}" data-zoom alt="${h.esc(c.letter)} מהדף מול הלוח" style="width:100%;border-radius:12px;border:1px solid var(--line);margin-top:8px;cursor:zoom-in">
              ${c.gaps && c.gaps[0] ? `<p style="margin:8px 0 0"><b>הכי חשוב לתקן: </b>${h.esc(c.gaps[0].text)}</p>` : ''}
              <a href="#/x/compare?letter=${encodeURIComponent(c.letter)}" style="display:inline-block;margin-top:6px;font-size:15px">לתרגל את ה${h.esc(c.letter)}׳ מול הלוח</a>
            </div>`).join('')}</section>` : ''}
        ${alHtml(h, r)}
        ${window.StamVsYanki(h, r, Object.fromEntries(Object.entries(A.METRICS).map(([k, m]) => [k, m.label])))}

        <section class="card set"><h3 style="margin-top:0">הצילום עם הסימונים</h3>
          <img src="${r.image}" data-zoom alt="הצילום עם סימונים" style="width:100%;border-radius:12px;cursor:zoom-in">
          <p class="muted" style="font-size:14px;margin:6px 0 0">לחיצה על התמונה פותחת אותה בגדול, ואפשר להגדיל באצבעות.</p>
          <p class="muted" style="font-size:14px;margin:8px 0 0">כתום: אות נמוכה או קצרה מהשורה · צהוב: מרווח צפוף או רחוק מדי · סגול: אות רחוקה מ־9 המשבצות · אדום: נראה נוגע · טורקיז: קו הגגות · כחול: קו המושבים, וקו מתחת למושב שבורח ממנו</p>
        </section>
        <button class="btn" data-check-save style="width:100%">${h.icon('check')}שמירת הבדיקה להתקדמות</button>
        <button class="btn btn--ghost" data-check-reset style="width:100%;margin-top:10px">ביטול</button>`;
    } else {
      body = `<a class="card set" href="#/x/q" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit"><span style="font-size:30px">${h.icon('search')}</span><span><b>יש לך שאלה מסוימת על הכתב?</b><br><span class="muted">מה עם הגגות, המושבים, כמה עובי קולמוס בשורה</span></span></a>
        <a class="card set" href="#/x/compare" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit"><span style="font-size:30px">${h.icon('file')}</span><span><b>רוצה לבדוק אות אחת מול הלוח?</b><br><span class="muted">השוואה על 9 המשבצות, עם הפערים ומה לתקן</span></span></a>
        <section class="card set">
          <h3 style="margin-top:0">איך מצלמים</h3>
          <p style="margin:0">מלמעלה וישר, באור טוב ובלי צל. כל הכתב בתוך התמונה, והוא ממלא אותה. בפעם הבאה צלם באותו מקום ובאותו אור, כדי שההשוואה תהיה הוגנת.</p>
        </section>
        ${state.error ? `<section class="card set" style="border:2px solid var(--c-red)"><b>${h.esc(state.error)}</b></section>` : ''}
        ${h.pickPhoto('data-check-file', 'צילום במצלמה')}
        <p class="muted" style="font-size:14px;margin:12px 0 0">המדידה נעשית בתוך הטלפון, בלי אינטרנט. היא בודקת אחידות, מרווחים, גובה, ישרות ועובי, ואחר כך כל אות במזוזה, אחת אחת, על 9 המשבצות שלה מול הכתב של יענקי שוורץ. היא לא בודקת כשרות.</p>`;
    }
    const drillCard = DA || DR ? `<section class="card set" style="border:2px solid var(--accent)">
        <small class="muted">בודקים את התרגיל</small>
        <h2 style="margin:2px 0 6px">${h.esc(DR ? DR.title : DA.name)}</h2>
        ${DR && DR.text ? `<p style="margin:0 0 6px">${h.esc(DR.text)}</p>` : DA && DA.how ? `<p style="margin:0 0 6px">${h.esc(DA.how)}</p>` : ''}
        ${r ? '' : `<p class="muted" style="margin:0;font-size:15px">צלם את השורה או השורות שכתבת בתרגיל. מספיקה שורה אחת, מקרוב, ישר ובאור טוב.</p>`}
      </section>` : '';
    return `${h.top(DA || DR ? 'בדיקת הכתב בתרגיל' : 'בדיקת מזוזה', DA || DR ? 'מצלמים את מה שכתבת, ומקבלים מה לתקן' : 'מצלמים, ומקבלים מה הכי חשוב לשפר')}
      ${drillCard}
      ${body}
      ${state.busy || r || DA || DR ? '' : progressHtml(h)}
      <div style="height:90px"></div>`;
  });

  document.addEventListener('change', async e => {
    const inp = e.target.closest('[data-check-file]');
    if (!inp || !inp.files[0]) return;
    const h = LazyApp.helpers;
    state = { busy: true, result: null, error: '' }; h.render();
    await new Promise(res => setTimeout(res, 30));
    window.StamStepReset('check');
    const file = inp.files[0];
    try { state = { busy: false, result: await A.analyze(file, drill.area || drill.rule ? { single: true } : undefined), error: '' }; }
    catch (err) { state = { busy: false, result: null, error: err.message || 'המדידה נכשלה' }; }
    alOpen = ''; alInst = -1;
    h.render();
    if (state.result) { const r = state.result; await weakCompare(r); allLetters(r, file); }
  });

  // חוות דעת של קלוד על כל המזוזה
  if (window.StamAI) window.StamAI.register('check', h => {
    const r = state.result; if (!r) return null;
    const sc = KEYS.filter(k => has(r.scores[k])).map(k => `${A.METRICS[k].label}: ${r.scores[k]}`).join(', ');
    const imp = improveList(h, r.scores, r.facts, 4, focusKeys());
    return { target: r, images: [r.image],
      prompt: `${(() => { const DA = drill.area ? (h.rows.areas || []).find(a => a.id === drill.area) : null; const DR = drill.rule ? (h.rows.rules || []).find(x => x.id === drill.rule) : null; return DA || DR ? `זה צילום של תרגיל, לא של מזוזה שלמה. התרגיל: ${DR ? DR.title + '. ' + (DR.text || '') : DA.name + '. ' + (DA.goal || '')} תתמקד קודם כל בתרגיל הזה.\n` : ''; })()}מצורף צילום של כתב שכתב הסופר. המערכת כבר מדדה אותו וסימנה על התמונה: כתום = אות נמוכה או קצרה מהשורה, צהוב = מרווח צפוף או רחוק מדי, סגול (9 משבצות) = אות רחבה שרחוקה מהריבוע של הלוח, אדום = נראה נוגע, טורקיז מקווקו = קו הגגות.
הציונים (מתוך 100): ${sc}. ציון כללי ${r.total}. זוהו ${r.facts.lines} שורות ובערך ${r.facts.letters} אותיות.${r.facts.touching ? ` יש ${r.facts.touching} מקומות שנראים נוגעים.` : ''}
מה שהמערכת מצאה: ${imp.map(x => x.label + ': ' + x.tip).join(' | ') || 'הכל אחיד'}.
תסתכל בעצמך על הצילום, ותן: 1. משפט אחד על הרושם הכללי. 2. שלושה דברים שהכי כדאי לתקן, כל אחד עם מה בדיוק לעשות בתרגול הבא. 3. דבר אחד שנעשה טוב. אם ראית משהו שהמדידה פספסה, תגיד. עד 220 מילים.` };
  });

  // האותיות הכי רחוקות מ־9 המשבצות: כל אחת מזוהה לבד ומושווית לאות שלה בלוח
  const WIDE = 'אבדהחטכמםסעפצרשת';
  async function weakCompare(r) {
    if (!r.weak || !r.weak.length || !window.StamCompare) return;
    r.weakCmp = 'busy'; LazyApp.helpers.render();
    const out = [];
    for (const url of r.weak) {
      try {
        const blob = window.StamBlob ? await window.StamBlob(url) : await (await fetch(url)).blob();
        const { results } = await window.StamCompare.autoCompare(blob, WIDE);
        const best = results[0];
        // אותה אות יכולה להופיע בשני חיתוכים סמוכים, אז מדלגים על כפילות
        if (best && best.match >= 73 && !out.some(o => o.letter === best.letter && o.match === best.match)) out.push(best);
        if (out.length >= 3) break;
      } catch { /* האות לא זוהתה, מדלגים */ }
      await new Promise(res => setTimeout(res, 0));
    }
    if (state.result !== r) return;
    r.weakCmp = out.sort((a, b) => a.match - b.match); LazyApp.helpers.render();
  }

  // כל האותיות, אחת אחת: כל אות מזוהה לפי המקום שלה בנוסח, ומונחת על 9 המשבצות שלה מול הכתב של יענקי
  let alOpen = '', alInst = -1;
  const ORDER = 'אבגדהוזחטיכךלמםנןסעפףצץקרשת';
  const LEGS = 'דהחתרזךןףץק';
  async function allLetters(r, file) {
    if (!window.StamLetters || !file) return;
    r.al = { busy: true, msg: 'מתחיל לבדוק את האותיות', p: 1 }; if (state.result === r) LazyApp.helpers.render();
    try {
      const res = await window.StamLetters.run(file, (t, p) => {
        r.al.msg = t; r.al.p = p;
        const m = document.querySelector('[data-al-msg]'), b = document.querySelector('[data-al-bar]');
        if (m) m.textContent = t; if (b) b.style.width = p + '%';
      });
      r.al = res.found ? res : { error: 'לא מצאתי בצילום אותיות שאפשר לזהות בוודאות.' };
    } catch (err) { r.al = { error: err.message || 'הבדיקה נכשלה' }; }
    if (state.result === r) LazyApp.helpers.render();
  }
  const ecol = s => s >= 80 ? 'var(--c-green)' : s >= 50 ? 'var(--c-yellow)' : 'var(--c-red)';
  const glyph = "font-family:'Frank Ruhl Libre','David',serif";
  function alHtml(h, r) {
    const a = r.al; if (!a) return '';
    const head = `<div class="section__head"><h2>כל האותיות, אחת אחת</h2></div>`;
    if (a.busy) return `<section class="section">${head}<div class="card set"><b data-al-msg>${h.esc(a.msg || '')}</b>
      <div style="height:10px;border-radius:99px;background:var(--line);overflow:hidden;margin-top:10px"><div data-al-bar style="height:100%;width:${a.p || 0}%;background:var(--accent);border-radius:99px;transition:width .3s"></div></div>
      <p class="muted" style="margin:8px 0 0;font-size:14px">כל אות נמצאת לבד, מזוהה לפי המקום שלה בנוסח המזוזה, ומונחת על 9 המשבצות שלה. זה לוקח עד דקה.</p></div></section>`;
    if (a.error) return `<section class="section">${head}<div class="card set"><b>לא הצלחתי לבדוק את האותיות אחת אחת</b><p class="muted" style="margin:4px 0 0">${h.esc(a.error)}</p></div></section>`;
    const L = a.letters, S = window.StamLetters;
    const tiles = L.slice().sort((p, q) => ORDER.indexOf(p.ch) - ORDER.indexOf(q.ch)).map(l => `<button data-al-letter="${h.esc(l.ch)}" style="display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px;border-radius:12px;cursor:pointer;font:inherit;color:inherit;background:${l.ch === alOpen ? 'color-mix(in srgb, var(--accent) 14%, transparent)' : 'transparent'};border:${l.ch === alOpen ? '2px solid var(--accent)' : '1px solid var(--line)'}">
        <span style="font-size:28px;line-height:1.1;${glyph}">${h.esc(l.ch)}</span><b style="color:${ecol(l.score)};font-size:16px">${l.score}</b><small class="muted" style="font-size:12px">${l.n} בדף</small></button>`).join('');
    const open = L.find(l => l.ch === alOpen);
    let panel = '';
    if (open) {
      const bad = open.parts.filter(p => p.s < 100).sort((p, q) => p.s - q.s);
      const it = alInst >= 0 ? open.list[alInst] : null;
      const im = it ? S.render(a, it) : null;
      panel = `<div class="card set" style="border:2px solid var(--accent)">
        <div style="display:flex;align-items:center;gap:14px"><span style="font-size:52px;line-height:1;${glyph}">${h.esc(open.ch)}</span>
          <div><b style="font-size:36px;line-height:1;color:${ecol(open.score)}">${open.score}</b> <span>מול יענקי</span><br><span class="muted" style="font-size:15px">${open.n} אותיות ${h.esc(open.ch)}׳ בדף</span></div></div>
        ${bad.length ? `<div style="margin-top:10px">${bad.map(p => `<p style="margin:6px 0"><b>${h.esc(p.label)} (${p.s}):</b> ${h.esc(S.describe(p))}</p>`).join('')}</div>` : `<p style="margin:10px 0 0">כל הפרטים של ה${h.esc(open.ch)}׳ בטווח של יענקי.</p>`}
        <p class="muted" style="margin:12px 0 6px;font-size:15px">הכי רחוקות מיענקי קודם. לחיצה מראה את האות על 9 המשבצות:</p>
        <div style="display:flex;flex-wrap:wrap;gap:8px">${open.list.slice(0, 24).map((x, i) => `<button data-al-inst="${i}" style="display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px;border-radius:10px;cursor:pointer;font:inherit;color:inherit;background:transparent;border:${i === alInst ? '2px solid var(--accent)' : '1px solid var(--line)'}">
            <img src="${S.thumb(a, x)}" alt="${h.esc(x.ch)} במילה ${h.esc(x.word || '')}" style="height:56px;border-radius:6px"><b style="color:${ecol(x.score)};font-size:14px">${x.score}</b></button>`).join('')}</div>
        ${open.n > 24 ? `<p class="muted" style="font-size:14px;margin:6px 0 0">ועוד ${open.n - 24} אותיות ${h.esc(open.ch)}׳ שנבדקו, קרובות יותר ליענקי.</p>` : ''}
        ${it ? `<div style="margin-top:12px"><b>${it.word ? `במילה "${h.esc(it.word)}", ` : ''}שורה ${it.line} · ${it.score} מול יענקי</b>
          <img src="${im.summaryImg}" data-zoom alt="האות מהדף מול הלוח" style="width:100%;border-radius:12px;border:1px solid var(--line);margin-top:8px;cursor:zoom-in">
          ${it.parts.filter(p => p.s < 100).sort((p, q) => p.s - q.s).slice(0, 3).map(p => `<p style="margin:6px 0 0">${h.esc(S.describe(p))}</p>`).join('')}
          ${it.gaps[0] ? `<p class="muted" style="margin:6px 0 0">מול הלוח: ${h.esc(it.gaps[0].text)}</p>` : ''}</div>` : ''}
        <div style="display:flex;gap:16px;flex-wrap:wrap;margin-top:12px;font-size:15px"><a href="#/x/compare?letter=${encodeURIComponent('l-' + open.ch)}">לתרגל את ה${h.esc(open.ch)}׳ מול הלוח</a><a href="#/t/letters/${encodeURIComponent('l-' + open.ch)}">המעקב של ה${h.esc(open.ch)}׳</a></div>
      </div>`;
    }
    return `<section class="section">${head}<div class="card set">
        <div style="display:flex;align-items:baseline;gap:10px"><b style="font-size:48px;line-height:1;color:${ecol(a.score)}">${a.score}</b><span>כל האותיות מול יענקי שוורץ</span></div>
        <p style="margin:8px 0 0">בדקתי <b>${a.found}</b> אותיות${a.mezuzah ? ' מתוך 713 שבמזוזה' : ''}. ${a.mezuzah ? 'כל אות זוהתה לפי המקום שלה בנוסח' : 'כל אות זוהתה לפי הצורה שלה'}, והונחה על 9 המשבצות שלה בדיוק של פיקסל אחד בלוח (חלק 14 מעובי הקולמוס). כל אות נמדדת מול הכתב של יענקי באותה אות: צורה, עובי הגג, עובי המושב, גובה החלל, רוחב ועובי הדפנות.</p>
        ${a.mezuzah && a.found < 713 ? `<p class="muted" style="margin:6px 0 0;font-size:15px">${713 - a.found} אותיות לא נבדקו: נוגעות זו בזו, שבורות בצילום, או מחוץ לתמונה.</p>` : ''}
        ${a.small ? `<p style="margin:8px 0 0;padding:10px 12px;border-radius:12px;background:color-mix(in srgb, var(--c-yellow) 14%, transparent)">האותיות קטנות בצילום. לדיוק מלא, צלם מקרוב יותר, למשל חצי מזוזה בכל צילום.</p>` : ''}
        <img src="${a.overview}" data-zoom alt="כל האותיות בדף, כל אחת במסגרת בצבע של הציון שלה" style="width:100%;border-radius:12px;border:1px solid var(--line);margin-top:12px;cursor:zoom-in">
        <p class="muted" style="font-size:14px;margin:6px 0 12px">מסגרת ירוקה: כמו יענקי · צהובה: קרוב · אדומה: רחוק. לחיצה על אות מראה את כל המופעים שלה.</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(58px,1fr));gap:6px">${tiles}</div>
        <p class="muted" style="font-size:14px;margin:12px 0 0">בשמירת הבדיקה, כל אות נכנסת למעקב של האות שלה, כאילו בדקת אותה לבד.</p>
      </div>${panel}</section>`;
  }

  // שמירה: כל אות שנבדקה נכנסת כתרגול של האות שלה
  async function saveLetters(h, r, title) {
    const a = r.al; if (!a || !a.letters) return 0;
    const S = window.StamLetters; let n = 0;
    for (const l of a.letters) {
      const id = 'l-' + l.ch; const ps = k => { const p = l.parts.find(x => x.k === k); return p ? p.s : ''; };
      const bad = l.parts.filter(p => p.s < 100).sort((p, q) => p.s - q.s);
      try {
        const worst = S.render(a, l.list[0]), best = S.render(a, l.list[l.list.length - 1]);
        await h.save('practices', { when: iso(), letter: id, focus: 'צורת אות', match: l.score, count: l.n, src: title, area: LEGS.includes(l.ch) ? 'a-legs' : 'a-shape',
          s_roof: ps('roof'), s_base: ps('base'), s_gap: ps('gap'), s_width: ps('width'), s_stroke: ps('stroke'),
          feel: l.score >= 80 ? 'הצליח' : l.score >= 50 ? 'בסדר' : 'קשה', photo: worst.userImg,
          notes: `מתוך ${title}: נבדקו ${l.n} אותיות ${l.ch}׳ מול הכתב של יענקי. ` + (bad.length ? 'מה לתקן: ' + bad.map((p, i) => `${i + 1}. ${S.describe(p)}`).join(' ') : 'כל הפרטים בטווח של יענקי.') });
        if (window.StamBestOf) await window.StamBestOf(h, 'letters', id, { match: l.score, userImg: best.userImg }, p => p.letter === id);
        n++;
      } catch (e) { /* ממשיכים לאות הבאה */ }
      await new Promise(res => setTimeout(res, 0));
    }
    return n;
  }

  document.addEventListener('click', async e => {
    const h = LazyApp.helpers;
    const al = e.target.closest('[data-al-letter]');
    if (al) { alOpen = alOpen === al.dataset.alLetter ? '' : al.dataset.alLetter; alInst = -1; h.render(); return; }
    const ai = e.target.closest('[data-al-inst]');
    if (ai) { const v = Number(ai.dataset.alInst); alInst = alInst === v ? -1 : v; h.render(); return; }
    if (e.target.closest('[data-check-reset]')) { state = { busy: false, result: null, error: '' }; h.render(); return; }
    if (!e.target.closest('[data-check-save]') || !state.result) return;
    const r = state.result;
    if (r.al && r.al.busy) { h.toast('רגע, עוד בודק את האותיות אחת אחת'); return; }
    const imp = improveList(h, r.scores, r.facts, 3, focusKeys());
    const n = (h.rows.checks || []).filter(c => !c.drill).length + 1;
    const DA = drill.area ? (h.rows.areas || []).find(a => a.id === drill.area) : null;
    const DR = drill.rule ? (h.rows.rules || []).find(x => x.id === drill.rule) : null;
    const row = {
      when: iso(), title: DA || DR ? `תרגיל: ${(DR || DA).title || DA.name}` : `בדיקה ${n}`, total: r.total, ...r.scores, touching: r.facts.touching,
      ...(DA || DR ? { drill: drill.area || 'rule', rule: drill.rule || '' } : {}),
      top1: imp[0] ? imp[0].label : 'הכל אחיד',
      summary: imp.map((x, i) => `${i + 1}. ${x.label} (${x.s}): ${x.tip}`).join('\n'),
      ai: r.ai && r.ai.text ? r.ai.text : '',
      photo: r.image,
      ...(r.al && r.al.letters ? { s_letters: r.al.score, n_letters: r.al.found } : {})
    };
    try {
      await h.save('checks', row);
      if (r.al && r.al.letters) { h.toast(`שומר ${r.al.letters.length} אותיות למעקב...`); await saveLetters(h, r, row.title); }
      if (window.StamSyncAreas) window.StamSyncAreas(h);
      state = { busy: false, result: null, error: '' };
      h.render(); h.toast('הבדיקה נשמרה');
    } catch (err) { h.toast(err.message || 'השמירה נכשלה'); }
  });
})();

// מסך "השוואה ללוח": מצלמים אות אחת, נוגעים בה, והמערכת מניחה אותה על 9 המשבצות של אותה אות בלוח.
// מראה את הפערים, מה הכי חשוב לתקן, והכללים מהחומרים. כל פער אפשר לסמן "המערכת טועה כאן", עם הסבר בהקלטה.
(function () {
  const C = window.StamCompare;
  const ORDER = 'אבגדהוזחטיכךלמםנןסעפףצץקרשת'.split('');
  const GAP_AREA = { roof: 'a-roofs', base: 'a-roofs', gap: 'a-width', width: 'a-width', stroke: 'a-strokes', desc: 'a-legs', sharp: 'a-sharp', tagin: 'a-tagin', taghead: 'a-tagin' };
  const GAP_RULES = { roof: ['r67', 'r73'], base: ['r67', 'r73'], gap: ['r67'], width: ['r66'], stroke: ['r73'], desc: ['r70'], sharp: ['r13', 'r14'], tagin: ['r6', 'r15'], taghead: ['r15', 'r6'] };
  // צילום לתחום: אילו אותיות מתאימות להדגמה, ואילו מדידות שייכות לתחום
  const AREA_CMP = {
    'a-legs': { set: 'דהחתרזךןףץק', keys: ['desc', 'sharp'] },
    'a-sharp': { set: 'דהחרזוךןףץק', keys: ['sharp'] },
    'a-tagin': { set: 'שעטנזגצץן', keys: ['tagin', 'taghead'] },
    'a-roofs': { set: 'בכמסטפ', keys: ['roof', 'base'] },
    'a-width': { set: 'בכמסט', keys: ['width', 'gap'] },
    'a-strokes': { set: 'שבכמסט', keys: ['stroke'] },
    'a-shape': { set: ORDER.join(''), keys: ['roof', 'base', 'gap', 'width', 'stroke'] }
  };
  window.STAM_AREA_CMP = AREA_CMP;
  const fresh = (ch, area) => ({ ch, area: area || '', file: null, url: '', busy: false, result: null, results: null, tap: false, error: '' });
  let st = fresh('ב');
  const iso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const color = s => s >= 80 ? 'var(--c-green)' : s >= 60 ? 'var(--c-yellow)' : 'var(--c-red)';
  const fixesOf = (h, id) => (h.rows.fixes || []).filter(f => f.letter === id);
  const ignored = (h, id) => new Set(fixesOf(h, id).filter(f => f.kind === 'לא לסמן יותר').map(f => f.about));
  const newFix = (id, about, kind) => `#/t/fixes/new?letter=${encodeURIComponent(id)}&about=${encodeURIComponent(about)}&kind=${encodeURIComponent(kind)}`;
  const audio = f => f.audio ? `<audio controls preload="none" src="${f.audio}" style="width:100%;margin-top:6px"></audio>` : '';
  const f1 = v => (Math.round(v * 10) / 10).toLocaleString('he-IL');

  // התיקונים של האות שמשנים את התיאור שלה. משמש גם במסכים אחרים.
  window.StamFixNotes = (h, id) => {
    const fx = fixesOf(h, id).filter(f => f.kind === 'התיאור לא נכון' || f.about === 'התיאור של האות');
    return fx.length ? fx.map(f => `<div style="margin-top:10px;padding:10px 12px;border-radius:12px;background:color-mix(in srgb, var(--c-orange) 12%, transparent)">
        <b>התיקון שלך${f.about && f.about !== 'התיאור של האות' ? ' (' + h.esc(f.about) + ')' : ''}: </b>${h.esc(f.text || 'יש הסבר בהקלטה')}${audio(f)}</div>`).join('') : '';
  };

  let cmpRule = '';
  LazyApp.view('compare', (params, h) => {
    const qa = params.get('area'), q = params.get('letter');
    cmpRule = params.get('rule') || '';
    const DR = cmpRule ? (h.rows.rules || []).find(x => x.id === cmpRule) : null;
    if (qa && AREA_CMP[qa]) { if (st.area !== qa) st = fresh(AREA_CMP[qa].set[0], qa); }
    else { const ch = q ? q.replace(/^l-/, '') : st.ch; if (st.area || (ch !== st.ch && ORDER.includes(ch))) st = fresh(ORDER.includes(ch) ? ch : 'ב'); }
    const AR = st.area ? (h.rows.areas || []).find(a => a.id === st.area) : null;
    const id = 'l-' + st.ch;
    const L = (h.rows.letters || []).find(l => l.id === id) || { letter: st.ch };
    const rules = h.rows.rules || [];
    const picker = `<section class="card set"><h3 style="margin-top:0">איזו אות?</h3>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(44px,1fr));gap:6px">${ORDER.map(c => `<a href="#/x/compare?letter=${encodeURIComponent('l-' + c)}" style="display:flex;align-items:center;justify-content:center;height:46px;border-radius:10px;text-decoration:none;font-size:26px;font-family:'Frank Ruhl Libre','David',serif;${c === st.ch ? 'background:var(--accent);color:#fff' : 'border:1px solid var(--line);color:inherit'}">${c}</a>`).join('')}</div></section>`;
    const desc = AR ? `<section class="card set"><b style="font-size:18px">${h.esc(AR.name)}: היעד</b><p style="margin:4px 0 0">${h.esc(AR.goal || '')}</p>
        <p class="muted" style="margin:8px 0 0;font-size:15px">צלם שורה או כמה מילים. אני אמצא לבד את האות שהכי מתאימה להדגמה (${AREA_CMP[st.area].set.length > 20 ? 'מכל האותיות' : 'מתוך ' + AREA_CMP[st.area].set.split('').join(' ')}), ואמדוד עליה את התחום.</p></section>`
      : `<section class="card set"><div style="display:flex;gap:14px;align-items:flex-start">
        ${L.chart ? `<img src="${h.esc(L.chart)}" data-zoom alt="${h.esc(st.ch)} בלוח" style="width:96px;flex:none;border-radius:12px;border:1px solid var(--line)">` : ''}
        <div><b style="font-size:18px">${h.esc(L.name || st.ch)} בלוח</b><p style="margin:4px 0 0;font-size:16px">${h.esc(L.shape || '')}</p></div></div>
        ${window.StamFixNotes(h, id)}
        <a href="${newFix(id, 'התיאור של האות', 'התיאור לא נכון')}" class="muted" style="display:inline-block;margin-top:10px;font-size:15px">התיאור לא מדויק? תקן אותי</a></section>`;

    let body = '';
    if (st.busy) body = `<section class="card set" style="text-align:center"><b>${st.tap ? 'מניח את האות שלך על הלוח...' : 'מחפש בצילום את האות הכי מתאימה...'}</b><p class="muted" style="margin:6px 0 0">זה יכול לקחת כמה שניות.</p></section>`;
    else if (st.result) {
      // ההערה שמוצגת קובעת איזו אות מוצגת: מעבר להערה של אות אחרת מחליף גם את התמונה
      const notes = notesOf(h, AR);
      const pi = window.StamStepPos('cmp'), cur = notes[Math.min(pi, notes.length - 1)];
      // אות שנבחרה בלי הערות נשארת מוצגת, עד שלוחצים על "ההערה הבאה"
      if (cur && cur.res !== st.result && (pi !== st.lastPos || notes.some(x => x.res === st.result))) st.result = cur.res;
      st.lastPos = pi;
      body = resultHtml(h, 'l-' + st.result.letter, rules, AR, notes);
    }
    else if (st.url) body = `<section class="card set"><h3 style="margin-top:0">${AR ? 'גע באות שבה למדוד' : `גע באות ${h.esc(st.ch)} בתמונה`}</h3>
        ${st.error ? `<p style="color:var(--c-red);font-weight:700;margin:0 0 8px">${h.esc(st.error)}</p>` : ''}
        <img src="${st.url}" data-cmp-tap alt="הצילום שלך" style="width:100%;border-radius:12px;cursor:crosshair;touch-action:manipulation">
        <button class="btn btn--ghost" data-cmp-reset style="width:100%;margin-top:10px">צילום אחר</button></section>`;
    else body = `<section class="card set"><h3 style="margin-top:0">איך מצלמים</h3>
        <p style="margin:0">מקרוב, מלמעלה וישר, באור טוב. אפשר אות אחת, או שורה שלמה: ${AR ? 'אני אמצא לבד את האות הכי מתאימה' : `אני אמצא לבד את ה${h.esc(st.ch)} הכי ברורה`}.</p></section>
        ${st.error ? `<section class="card set" style="border:2px solid var(--c-red)"><b>${h.esc(st.error)}</b></section>` : ''}
        ${h.pickPhoto('data-cmp-file', AR ? 'צילום במצלמה' : 'צילום של ' + h.esc(st.ch))}`;

    return `${h.top(AR ? 'צילום לתחום: ' + AR.name : 'השוואה ללוח', AR ? 'האות הכי מתאימה מהצילום, על 9 המשבצות' : 'האות שלך על 9 המשבצות של הלוח')}
      ${DR ? `<section class="card set" style="border:2px solid var(--accent)"><small class="muted">בודקים את התרגיל</small>
        <h2 style="margin:2px 0 6px">${h.esc(DR.title)}</h2>${DR.text ? `<p style="margin:0">${h.esc(DR.text)}</p>` : ''}</section>` : ''}
      ${st.result || st.url || AR ? '' : picker}
      ${st.result ? '' : desc}
      ${body}
      ${st.busy || st.result || st.url || AR ? '' : historyHtml(h, id)}
      <p class="muted" style="font-size:14px">ההשוואה נעשית בתוך הטלפון, בלי אינטרנט. היא מודדת צורה ועובי מול הלוח, ולא בודקת כשרות.</p>
      <div style="height:90px"></div>`;
  });

  function historyHtml(h, id) {
    const ps = (h.rows.practices || []).filter(p => p.letter === id && p.match !== '' && p.match != null).sort((a, b) => String(a.when).localeCompare(String(b.when)));
    if (!ps.length) return '';
    return `<section class="card set"><h3 style="margin-top:0">ההתאמה שלך לאורך זמן</h3>
      <p style="margin:0;font-size:18px">${ps.map(p => `<b style="color:${color(p.match)}">${p.match}%</b>`).join(' ← ')}</p>
      <p class="muted" style="margin:6px 0 0;font-size:14px">${ps.length} השוואות שמורות של האות הזו.</p></section>`;
  }

  // כל ההערות מכל האותיות שנמצאו בצילום, לסירוגין: הכי חשובה של כל אות, אחר כך השנייה של כל אות, וכן הלאה
  function notesOf(h, AR) {
    const keys = AR ? AREA_CMP[AR.id].keys : [];
    const per = (st.results && st.results.length ? st.results : [st.result]).map(res => {
      const ign = ignored(h, 'l-' + res.letter);
      return res.gaps.filter(g => !ign.has(g.label)).sort((a, b) => (keys.includes(b.key) ? 1 : 0) - (keys.includes(a.key) ? 1 : 0)).map(g => ({ g, res }));
    });
    const out = [];
    for (let k = 0; per.some(l => l[k]); k++) for (const l of per) if (l[k]) out.push(l[k]);
    return out;
  }

  function resultHtml(h, id, rules, AR, notes) {
    const r = st.result, ch = r.letter;
    const ign = ignored(h, id);
    const keys = AR ? AREA_CMP[AR.id].keys : [];
    const shown = r.gaps.filter(g => !ign.has(g.label)).sort((a, b) => (keys.includes(b.key) ? 1 : 0) - (keys.includes(a.key) ? 1 : 0));
    const hidden = r.gaps.length - shown.length;
    const top = shown.slice(0, 3), rest = shown.slice(3);
    const ruleLink = rr => `<a class="item" href="#/t/rules/${h.esc(rr.id)}"><span class="item__main"><b>${h.esc(rr.title)}</b><small>${h.esc(rr.text || '')}</small></span></a>`;
    const rulesFor = g => (GAP_RULES[g.key] || ['r66']).map(x => rules.find(rr => rr.id === x)).filter(Boolean);
    const letterRules = rules.filter(rr => rr.letter === id || (rr.category === 'מבנה 9 המשבצות' && (rr.title + rr.text).includes(ch + '׳'))).slice(0, 4);
    const fx = fixesOf(h, id);
    const unit = k => k === 'sharp' ? '' : k === 'taghead' ? '' : ' ע״ק';
    const val = (k, v) => k === 'sharp' ? Math.round(v * 100) + '%' : f1(v) + unit(k);
    const NAMES = { ...C.LABELS, sharp: 'רוחב קצה הירך (פחות = חד יותר)', taghead: 'כמות הדיו בעיגול התגין' };
    const areaRows = keys.filter(k => r.features[k]).map(k => { const F = r.features[k]; return `<div style="display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid var(--line);font-size:15px"><span>${h.esc(NAMES[k] || k)}</span><span>אצלך <b>${val(k, F.user)}</b> · בלוח <b>${val(k, F.ref)}</b></span></div>`; }).join('');
    const others = (st.results || []).filter(x => x !== r);
    return `<section class="card set">
        ${st.tap ? '' : `<p style="margin:0 0 8px;font-size:15px">${AR ? 'האות שבחרתי להדגמה' : 'מצאתי את האות בצילום'}: <b style="font-size:22px;font-family:'Frank Ruhl Libre','David',serif">${h.esc(ch)}</b></p>`}
        <div style="display:flex;align-items:baseline;gap:10px"><b style="font-size:48px;line-height:1;color:${color(r.match)}">${r.match}%</b><span>התאמה ל${h.esc(ch)} שבלוח</span></div>
        <img src="${r.summaryImg}" data-zoom alt="התוצאה: הצילום, הלוח, האות שלך וההבדל" style="width:100%;border-radius:12px;border:1px solid var(--line);margin-top:12px;cursor:zoom-in">
        <p class="muted" style="font-size:14px;margin:6px 0 0">${h.icon('search')} לחיצה על התמונה פותחת אותה בגדול. אפשר להגדיל באצבעות, ולשמור אותה בטלפון.</p>
        ${!st.tap && st.crowd > 45 ? `<div style="margin-top:12px;padding:12px 14px;border-radius:14px;background:color-mix(in srgb, var(--c-yellow) 14%, transparent)"><b>לתוצאה מדויקת יותר: צילום מקרוב</b>
          <p style="margin:4px 0 8px;font-size:15px">בצילום יש מזוזה או דף שלם (${st.crowd} אותיות), אז כל אות קטנה בתמונה. צלם את ה${h.esc(ch)}׳ מקרוב, שתמלא חלק גדול מהמסך, באור טוב.</p>
          <label class="btn btn--sm" style="cursor:pointer">${h.icon('camera')}צילום ה${h.esc(ch)}׳ מקרוב<input type="file" accept="image/*" capture="environment" data-cmp-file hidden></label></div>` : ''}
        ${window.StamYankiSide ? window.StamYankiSide(h, r) : ''}
        ${others.length ? `<p style="margin:12px 0 6px;font-size:15px"><b>${AR ? 'עוד אותיות שמצאתי בצילום' : `עוד ${h.esc(ch)} שמצאתי בצילום`}:</b> <span class="muted">לחיצה מחליפה</span></p><div style="display:flex;flex-wrap:wrap;gap:8px">${others.map(o => `<button class="chip-btn" data-cmp-pick="${st.results.indexOf(o)}"><span style="font-size:20px;font-family:'Frank Ruhl Libre','David',serif">${h.esc(o.letter)}</span><em>${o.match}%</em></button>`).join('')}</div>` : ''}
        <button class="btn btn--ghost btn--sm" data-cmp-tapmode style="margin-top:12px">לא האות שרציתי? גע בה בתמונה</button>
      </section>
      ${window.StamAI ? window.StamAI.block(h, r, 'cmp') : ''}
      ${AR ? `<section class="card set"><h3 style="margin-top:0">${h.esc(AR.name)}: המדידה על ה${h.esc(ch)}</h3>${areaRows || `<p class="muted" style="margin:0">באות הזו אין מדידה ישירה של התחום. כדאי לצלם אות מתוך ${AREA_CMP[AR.id].set.split('').join(' ')}.</p>`}
        <a href="#/t/areas/${h.esc(AR.id)}" style="display:inline-block;margin-top:10px;font-size:15px">ההתקדמות שלך בתחום</a></section>` : ''}
      <section class="section"><div class="section__head"><h2>הכי חשוב לתקן</h2></div>
        ${notes && notes.length ? window.StamStep(h, 'cmp', notes, ({ g, res }, i) => `<div class="card set" style="margin:0">
          <div style="display:flex;gap:10px;align-items:center;margin-bottom:8px">
            <span style="font-size:36px;line-height:1;font-family:'Frank Ruhl Libre','David',serif;min-width:34px;text-align:center">${h.esc(res.letter)}</span>
            <img src="${res.userImg}" data-zoom alt="ה${h.esc(res.letter)} שלך על 9 המשבצות" style="height:70px;border-radius:8px;border:1px solid var(--line);cursor:zoom-in">
            <img src="${res.overlayImg}" data-zoom alt="ההבדל מהלוח" style="height:70px;border-radius:8px;border:1px solid var(--line);cursor:zoom-in">
          </div>
          <b style="font-size:18px">${h.esc(g.label)}</b>
          <p style="margin:6px 0 4px">${h.esc(g.text)}</p>
          ${g.tip ? `<p class="muted" style="margin:0 0 8px">${h.esc(g.tip)}</p>` : ''}
          <div class="list">${rulesFor(g).map(ruleLink).join('')}</div>
          ${GAP_AREA[g.key] && (!AR || GAP_AREA[g.key] !== AR.id) ? `<a href="#/t/areas/${GAP_AREA[g.key]}" style="display:inline-block;margin-top:8px;font-size:15px">ההתקדמות שלך בתחום הזה</a><br>` : ''}
          <a class="btn btn--ghost btn--sm" href="${newFix('l-' + res.letter, g.label, 'לא לסמן יותר')}" style="margin-top:10px">${h.icon('mic')}המערכת טועה כאן? תסביר לי</a>
        </div>`) : `<div class="empty"><b>לא מצאתי פערים משמעותיים</b>האות שלך יושבת על המשבצות כמו בלוח.</div>`}
        ${hidden ? `<p class="muted" style="font-size:14px">${hidden === 1 ? 'הבדל אחד לא מוצג' : hidden + ' הבדלים לא מוצגים'}, כי סימנת שהמערכת טועה בהם.</p>` : ''}
      </section>
      ${letterRules.length ? `<section class="section"><div class="section__head"><h2>הכללים של ${h.esc(ch)} מהחומרים</h2></div><div class="list">${letterRules.map(ruleLink).join('')}</div></section>` : ''}
      ${fx.length ? `<section class="section"><div class="section__head"><h2>התיקונים שלך לאות הזו</h2><a href="${newFix(id, 'אחר', 'הערה')}">+ תיקון</a></div>
        ${fx.map(f => `<a class="card set" href="#/t/fixes/${h.esc(f.id)}" style="display:block;text-decoration:none;color:inherit"><b>${h.esc(f.about)}</b> · <span class="muted">${h.esc(f.kind || '')}</span>${f.text ? `<p style="margin:4px 0 0">${h.esc(f.text)}</p>` : ''}${f.audio ? '<p class="muted" style="margin:4px 0 0">יש הקלטה</p>' : ''}</a>`).join('')}</section>` : ''}
      <button class="btn" data-cmp-save style="width:100%">${h.icon('check')}שמירה כתרגול, כדי לראות התקדמות</button>
      <button class="btn btn--ghost" data-cmp-reset style="width:100%;margin-top:10px">צילום אחר</button>
      <a class="btn btn--ghost" href="${newFix(id, 'אחר', 'הערה')}" style="width:100%;margin-top:10px">${h.icon('mic')}להקליט הערה על האות</a>`;
  }

  // חוות דעת של קלוד על האות מול הלוח
  if (window.StamAI) window.StamAI.register('cmp', h => {
    const r = st.result; if (!r) return null;
    const ch = r.letter, id = 'l-' + ch, L = (h.rows.letters || []).find(l => l.id === id) || {};
    const ign = ignored(h, id);
    const gaps = r.gaps.filter(g => !ign.has(g.label)).slice(0, 5);
    const fx = fixesOf(h, id).filter(f => f.text).map(f => f.about + ': ' + f.text);
    const AR = st.area ? (h.rows.areas || []).find(a => a.id === st.area) : null;
    const arRules = AR && window.STAM_AREAS && window.STAM_AREAS[AR.id] ? window.STAM_AREAS[AR.id].rules || [] : [];
    return { target: r, images: [r.summaryImg],
      rules: window.StamAI.rulesText(h, x => x.letter === id || x.category === 'מבנה 9 המשבצות' || arRules.includes(x.id)),
      prompt: `${cmpRule && (h.rows.rules || []).find(x => x.id === cmpRule) ? `הסופר מתרגל עכשיו את הכלל: ${(h.rows.rules || []).find(x => x.id === cmpRule).title}. ${(h.rows.rules || []).find(x => x.id === cmpRule).text || ''} תתמקד קודם כל בכלל הזה.
` : ''}מצורפת תמונה של האות ${ch}׳ שכתב הסופר, מול האות מלוח צורת האותיות. מימין לשמאל: האות בצילום שלו, האות בלוח, האות שלו מונחת על 9 המשבצות של הלוח (קווים אדומים), וההבדל (שחור = כמו בלוח, אדום = חסר אצלו, כתום = מיותר אצלו).
התאמה ללוח: ${r.match}%.${L.shape ? ` תיאור האות בלוח: ${L.shape}` : ''}${AR ? ` הסופר עובד עכשיו על התחום: ${AR.name}.` : ''}
הפערים שהמערכת מדדה: ${gaps.map(g => g.text).join(' | ') || 'אין פערים משמעותיים'}.${fx.length ? ` הערות שהסופר עצמו רשם על האות (הן קודמות למדידה): ${fx.join(' | ')}.` : ''}
תסתכל על התמונה ותן: 1. מה הדבר הכי חשוב לתקן באות הזו, ואיך לתקן אותו ביד ובקולמוס. 2. עוד דבר אחד או שניים. 3. מה כבר טוב. אם המדידה טועה לדעתך (למשל צל או כתם), תגיד. עד 180 מילים.` };
  });

  const setOf = () => st.area ? AREA_CMP[st.area].set.split('') : [st.ch];
  // האות (או התחום) מקבלים מצב לפי ההשוואה האחרונה, ואת הצילום אם הוא הכי טוב עד עכשיו
  async function bestOf(h, table, rid, r, mine, photoOnly) {
    const row = (h.rows[table] || []).find(x => x.id === rid); if (!row) return;
    const prev = (h.rows.practices || []).filter(p => mine(p) && p.match !== '' && p.match != null).map(p => Number(p.match));
    const best = Math.max(0, ...prev);
    const patch = {};
    if (!photoOnly) { const stt = r.match >= 80 ? 'טוב' : r.match >= 60 ? 'בשיפור' : 'צריך עבודה'; if (row.status !== stt) patch.status = stt; }
    if (!row.photo || r.match >= best) patch.photo = r.userImg;
    if (Object.keys(patch).length) { try { await h.save(table, { ...row, ...patch }); } catch (e) { /* לא קריטי */ } }
  }
  window.StamBestOf = bestOf;
  async function run(opt) {
    const h = LazyApp.helpers;
    st.busy = true; st.error = ''; window.StamStepReset('cmp'); h.render();
    await new Promise(res => setTimeout(res, 30));
    try {
      if (opt && opt.point) {
        // נגיעה: האות שמתחת לאצבע, מול כל האותיות האפשריות
        let best = null;
        for (const ch of setOf()) { try { const r = await C.compare(st.file, ch, opt); if (!best || r.match > best.match) best = r; } catch (e) { } }
        if (!best) throw new Error('לא מצאתי אות במקום שנגעת בו');
        st.result = best; st.results = null; st.tap = true;
      } else {
        const a = await C.autoCompare(st.file, setOf());
        st.results = a.results; st.result = a.results[0]; st.tap = false; st.crowd = a.crowd;
      }
    } catch (err) { st.error = err.message || 'ההשוואה נכשלה'; st.result = null; }
    st.busy = false; h.render();
  }

  document.addEventListener('change', e => {
    const inp = e.target.closest('[data-cmp-file]');
    if (!inp || !inp.files[0]) return;
    if (st.url) URL.revokeObjectURL(st.url);
    st.file = inp.files[0]; st.url = URL.createObjectURL(st.file); st.result = null; st.results = null; st.error = '';
    run();
  });

  document.addEventListener('click', async e => {
    const h = LazyApp.helpers;
    const tap = e.target.closest('[data-cmp-tap]');
    if (tap) {
      const b = tap.getBoundingClientRect();
      run({ point: { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height } });
      return;
    }
    const pick = e.target.closest('[data-cmp-pick]');
    if (pick && st.results) { st.result = st.results[Number(pick.dataset.cmpPick)]; const ns = notesOf(h, st.area ? { id: st.area } : null); const fi = ns.findIndex(n => n.res === st.result); if (fi >= 0) window.StamStepSet('cmp', fi); st.lastPos = window.StamStepPos('cmp'); h.render(); window.scrollTo(0, 0); return; }
    if (e.target.closest('[data-cmp-tapmode]')) { st.result = null; st.error = ''; h.render(); window.scrollTo(0, 0); return; }
    if (e.target.closest('[data-cmp-reset]')) { if (st.url) URL.revokeObjectURL(st.url); st = fresh(st.ch, st.area); h.render(); return; }
    if (e.target.closest('[data-cmp-save]') && st.result) {
      const r = st.result; const id = 'l-' + r.letter; const ign = ignored(h, id);
      const gaps = r.gaps.filter(g => !ign.has(g.label)).slice(0, 3);
      try {
        const F = r.features || {}; const sc = k => F[k] && F[k].ref ? Math.max(0, Math.round(100 - Math.abs(F[k].user - F[k].ref) / F[k].ref * 100)) : '';
        await h.save('practices', { when: iso(), letter: id, rule: cmpRule, focus: 'צורת אות', match: r.match, area: st.area || ('דהחתרזךןףץק'.includes(r.letter) ? 'a-legs' : 'a-shape'),
          s_roof: sc('roof'), s_base: sc('base'), s_gap: sc('gap'), s_width: sc('width'), s_stroke: sc('stroke'),
          s_sharp: F.sharp ? Math.max(0, Math.round(100 - Math.max(0, F.sharp.user - F.sharp.ref - 0.1) / F.sharp.ref * 100)) : '', s_tagin: F.tagin ? (F.tagin.user ? Math.round(((sc('tagin') || 0) + (F.taghead ? sc('taghead') || 0 : sc('tagin') || 0)) / 2) : 0) : '',
          feel: r.match >= 80 ? 'הצליח' : r.match >= 60 ? 'בסדר' : 'קשה', photo: r.userImg, ai: r.ai && r.ai.text ? r.ai.text : '', notes: gaps.length ? 'מה לתקן: ' + gaps.map((g, i) => `${i + 1}. ${g.text}`).join(' ') : 'בלי פערים משמעותיים מול הלוח.' });
        await bestOf(h, 'letters', id, r, p => p.letter === id);
        if (st.area) await bestOf(h, 'areas', st.area, r, p => p.area === st.area, true);
        if (window.StamSyncAreas) window.StamSyncAreas(h);
        if (st.url) URL.revokeObjectURL(st.url);
        st = fresh(st.ch, st.area);
        h.render(); h.toast('נשמר כתרגול');
      } catch (err) { h.toast(err.message || 'השמירה נכשלה'); }
    }
  });

  // בכרטיס של כל אות: כפתור השוואה ללוח, והתיקונים לתיאור
  LazyApp.detail((t, r, h) => t.id !== 'letters' ? '' : `<section class="card set">
      <a class="btn" href="#/x/compare?letter=${encodeURIComponent(r.id)}" style="width:100%">${h.icon('camera')}השוואת ה${h.esc(r.letter)} שלי ללוח</a>
      ${window.StamFixNotes(h, r.id)}</section>`);
})();

// מסך "מעקב": כל חלק בכתיבה (ירכות, מרווחים, גגות ועוד) עם ציון, התקדמות לאורך זמן, והשוואה להתחלה וליעד.
// חלק מהתחומים נמדדים מבדיקת המזוזה, חלק מההשוואות ללוח, וחלק לפי הציון שאתה נותן לעצמך בתרגול.
(function () {
  const LEGS = 'דהחתרזךןףץק';
  const AREAS = {
    'a-spacing': { src: 'check', keys: ['s_spacing'], rules: ['r4', 'r3', 'r2'] },
    'a-linegap': { src: 'check', keys: ['s_linegap'], rules: ['r1', 'r2', 'r67'] },
    'a-height': { src: 'check', keys: ['s_height'], rules: ['r60', 'r6', 'r9'] },
    'a-lines': { src: 'check', keys: ['s_lines'], rules: ['r28', 'r9'] },
    'a-seats': { src: 'check', keys: ['s_seats'], rules: ['r30', 'r31', 'r10', 'r73'] },
    'a-weight': { src: 'check', keys: ['s_weight'], rules: ['r7', 'r8', 'r22', 'r16'] },
    'a-legs': { src: 'cmp', keys: ['match'], letters: LEGS, rules: ['r68', 'r47', 'r74', 'r33', 'r34', 'r48', 'r12'] },
    'a-roofs': { src: 'cmp', keys: ['s_roof', 's_base'], rules: ['r67', 'r73', 'r30', 'r31'] },
    'a-width': { src: 'cmp', keys: ['s_width', 's_gap'], rules: ['r2', 'r3', 'r67', 'r44'] },
    'a-strokes': { src: 'cmp', keys: ['s_stroke'], rules: ['r73', 'r8', 'r63', 'r65'] },
    'a-shape': { src: 'cmp', keys: ['match'], alsoCheck: ['s_grid'], rules: ['r66', 'r67', 'r77'] },
    'a-sharp': { src: 'cmp', keys: ['s_sharp'], withSelf: true, letters: 'דהחרזוךןףץק', rules: ['r13', 'r14', 'r5', 'r27'] },
    'a-tagin': { src: 'cmp', keys: ['s_tagin'], withSelf: true, letters: 'שעטנזגצץן', rules: ['r6', 'r15'] },
    'a-slant': { src: 'self', rules: ['r11', 'r10', 'r16', 'r8'] },
    'a-tech': { src: 'self', rules: ['r18', 'r17', 'r19', 'r20', 'r22', 'r23', 'r24'] },
    'a-roll': { src: 'self', rules: ['r25', 'r26', 'r27', 'r29'] }
  };
  window.STAM_AREAS = AREAS;
  const FOCUS = { 'a-spacing': 'מרווחים ואיזון לובן', 'a-linegap': 'מרווחים ואיזון לובן', 'a-height': 'משיכת קווים', 'a-lines': 'משיכת קווים', 'a-seats': 'משיכת קווים', 'a-weight': 'משקלים ונטיות',
    'a-legs': 'ירכות', 'a-roofs': 'מבנה 9 המשבצות', 'a-width': 'מבנה 9 המשבצות', 'a-strokes': 'משקלים ונטיות', 'a-shape': 'מבנה 9 המשבצות',
    'a-sharp': 'חדות וקוצים', 'a-tagin': 'חדות וקוצים', 'a-slant': 'משקלים ונטיות', 'a-tech': 'משיכת קווים', 'a-roll': 'גלגול הקולמוס' };
  const SRC_LABEL = { check: 'נמדד מבדיקת מזוזה', cmp: 'נמדד מההשוואות ללוח', self: 'לפי הציון שאתה נותן לעצמך' };
  const color = s => s >= 80 ? 'var(--c-green)' : s >= 60 ? 'var(--c-yellow)' : 'var(--c-red)';
  const iso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const byTime = (a, b) => String(a.when).localeCompare(String(b.when)) || String(a.created_at || '').localeCompare(String(b.created_at || ''));
  const num = v => v !== '' && v != null && !isNaN(Number(v));
  const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null;

  // רשימת המדידות של תחום לאורך זמן
  function series(h, id) {
    const A = AREAS[id]; if (!A) return [];
    if (A.src === 'check') return [...(h.rows.checks || [])].filter(c => A.keys.every(k => num(c[k]))).sort(byTime).map(c => ({ when: c.when, v: avg(A.keys.map(k => Number(c[k]))), label: c.title || 'בדיקה' }));
    if (A.src === 'cmp') {
      const letter = id => String(id || '').replace(/^l-/, '');
      let pts = [...(h.rows.practices || [])].filter(p => num(p.match) && (!A.letters || A.letters.includes(letter(p.letter))))
        .map(p => ({ when: p.when, created_at: p.created_at, v: avg(A.keys.filter(k => num(p[k])).map(k => Number(p[k]))), label: 'השוואה של ' + letter(p.letter) })).filter(x => x.v != null);
      if (A.alsoCheck) pts = pts.concat((h.rows.checks || []).filter(c => A.alsoCheck.every(k => num(c[k]))).map(c => ({ when: c.when, created_at: c.created_at, v: avg(A.alsoCheck.map(k => Number(c[k]))), label: 'בדיקת מזוזה' })));
      if (A.withSelf) pts = pts.concat(selfScores(h, id));
      return pts.sort(byTime);
    }
    return selfScores(h, id);
  }
  const selfScores = (h, id) => [...(h.rows.practices || [])].filter(p => p.area === id && num(p.score)).sort(byTime).map(p => ({ when: p.when, created_at: p.created_at, v: Math.round(Number(p.score) * 10), label: 'ציון עצמי' }));

  function spark(pts, w = 96, hgt = 30) {
    if (pts.length < 2) return '';
    const P = 3, xs = i => P + i * (w - 2 * P) / (pts.length - 1), ys = v => hgt - P - (v / 100) * (hgt - 2 * P);
    return `<svg viewBox="0 0 ${w} ${hgt}" width="${w}" height="${hgt}" style="direction:ltr;flex:none" aria-hidden="true"><polyline points="${pts.map((p, i) => xs(i) + ',' + ys(p.v)).join(' ')}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  }
  function chart(h, pts) {
    const W = 320, H = 120, P = 16;
    const xs = i => P + (pts.length === 1 ? (W - 2 * P) / 2 : i * (W - 2 * P) / (pts.length - 1)), ys = v => H - P - (v / 100) * (H - 2 * P);
    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;direction:ltr" aria-label="הציון לאורך זמן">
      <line x1="${P}" x2="${W - P}" y1="${ys(80)}" y2="${ys(80)}" stroke="var(--line)" stroke-dasharray="4 4"/>
      <polyline points="${pts.map((p, i) => xs(i) + ',' + ys(p.v)).join(' ')}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
      ${pts.map((p, i) => `<circle cx="${xs(i)}" cy="${ys(p.v)}" r="4.5" fill="var(--accent)"/>${pts.length <= 12 ? `<text x="${xs(i)}" y="${ys(p.v) - 9}" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">${p.v}</text>` : ''}`).join('')}
    </svg>`;
  }
  const delta = d => d > 0 ? `<b style="color:var(--c-green)">+${d}</b>` : d < 0 ? `<b style="color:var(--c-red)">${d}</b>` : '<span class="muted">0</span>';

  const stOf = v => v >= 80 ? 'טוב' : v >= 60 ? 'בשיפור' : 'צריך עבודה';
  // "איפה אני עומד" בכל תחום מתעדכן לבד לפי המדידה האחרונה
  function syncAreas(h) {
    for (const a of h.rows.areas || []) {
      const pts = series(h, a.id); if (!pts.length) continue;
      const want = stOf(pts[pts.length - 1].v);
      if (a.status !== want) h.save('areas', { ...a, status: want }).catch(() => {});
    }
  }
  window.StamSyncAreas = syncAreas;
  // "בדיקת הכתב שלי בתרגיל הזה": לכל כלל ולכל תחום, הבדיקה שמתאימה לו
  const CAT_AREA = { 'מבנה 9 המשבצות': 'a-shape', 'צורת אות': 'a-shape', 'טכניקה ומשיכת קווים': 'a-tech', 'משקלים ונטיות': 'a-weight', 'איזון לובן ומרווחים': 'a-spacing', 'אחידות': 'a-height', 'חדות': 'a-sharp' };
  const ruleArea = rule => (Object.keys(AREAS).find(id => (AREAS[id].rules || []).includes(rule.id))) || CAT_AREA[rule.category] || 'a-shape';
  function drillHref(o) {
    const rule = o.rule || null;
    const rq = rule && rule.id ? `&rule=${encodeURIComponent(rule.id)}` : '';
    if (rule && rule.letter) return `#/x/compare?letter=${encodeURIComponent(rule.letter)}${rq}`;
    const area = o.area || ruleArea(rule);
    const src = (AREAS[area] || { src: 'self' }).src;
    if (src === 'check') return `#/x/check?area=${encodeURIComponent(area)}${rq}`;
    if (src === 'cmp') return `#/x/compare?area=${encodeURIComponent(area)}${rq}`;
    return `#/x/drill?area=${encodeURIComponent(area)}${rq}`;
  }
  window.StamDrillBtn = (h, o, ghost) => `<a class="btn ${ghost ? 'btn--ghost' : ''}" href="${drillHref(o)}" style="width:100%;margin-top:10px">${h.icon('camera')}בדיקת הכתב שלי בתרגיל הזה</a>`;

  // בדיקה של תרגיל בלי מדידה אוטומטית (טכניקה, נטיות, גלגול): צילום, חוות דעת של קלוד, וציון עצמי
  let dr = { key: '', photo: '', busy: false };
  LazyApp.view('drill', (params, h) => {
    const area = (h.rows.areas || []).find(a => a.id === params.get('area'));
    const rule = (h.rows.rules || []).find(x => x.id === params.get('rule'));
    const key = (area ? area.id : '') + '|' + (rule ? rule.id : '');
    if (dr.key !== key) dr = { key, photo: '', busy: false, area, rule };
    dr.area = area; dr.rule = rule;
    if (!area && !rule) return `${h.top('בדיקת התרגיל', '', true)}<div class="empty"><b>לא מצאתי את התרגיל</b></div>`;
    return `${h.top('בדיקת הכתב בתרגיל', 'מצלמים את מה שכתבת, ומקבלים חוות דעת', true)}
      <section class="card set" style="border:2px solid var(--accent)">
        <small class="muted">בודקים את התרגיל</small>
        <h2 style="margin:2px 0 6px">${h.esc(rule ? rule.title : area.name)}</h2>
        <p style="margin:0">${h.esc(rule ? rule.text || '' : area.how || '')}</p>
      </section>
      ${dr.photo ? `<section class="card set"><img src="${dr.photo}" data-zoom alt="הצילום של התרגיל" style="width:100%;border-radius:12px;cursor:zoom-in"></section>
        ${window.StamAI ? window.StamAI.block(h, dr, 'drill') : ''}
        <section class="card set"><h3 style="margin-top:0">כמה אתה נותן לעצמך?</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px">${[1,2,3,4,5,6,7,8,9,10].map(n => `<button class="chip-btn" data-drill-score="${n}" style="min-width:42px${dr.score === n ? ';background:var(--accent);color:#fff' : ''}">${n}</button>`).join('')}</div>
          <button class="btn" data-drill-save style="width:100%;margin-top:12px" ${dr.score ? '' : 'disabled'}>${h.icon('check')}שמירה כתרגול</button>
          <button class="btn btn--ghost" data-drill-reset style="width:100%;margin-top:10px">צילום אחר</button></section>`
      : `<section class="card set"><p style="margin:0 0 12px">צלם את מה שכתבת בתרגיל, מקרוב וישר, באור טוב.</p>${h.pickPhoto('data-drill-file', 'צילום במצלמה')}</section>`}
      <div style="height:90px"></div>`;
  });
  if (window.StamAI) window.StamAI.register('drill', h => dr.photo ? { target: dr, images: [dr.photo],
    rules: window.StamAI.rulesText(h, x => (dr.rule && x.id === dr.rule.id) || (dr.area && (AREAS[dr.area.id] || {}).rules && AREAS[dr.area.id].rules.includes(x.id))),
    prompt: `מצורף צילום של תרגיל שהסופר כתב עכשיו. התרגיל: ${dr.rule ? dr.rule.title + (dr.rule.text ? ': ' + dr.rule.text : '') : dr.area.name + '. ' + (dr.area.goal || '') + ' ' + (dr.area.how || '')}
תסתכל על הצילום ותבדוק רק לפי התרגיל הזה. תן: 1. כמה זה קרוב למטרה של התרגיל, במשפט אחד. 2. ההערה הכי חשובה, עם מה לעשות ביד ובקולמוס. 3. עוד הערה אחת או שתיים. 4. מה כבר טוב. בסוף, ציון מ־1 עד 10. עד 180 מילים.` } : null);
  document.addEventListener('change', async e => {
    const f = e.target.closest('[data-drill-file]'); if (!f || !f.files[0]) return;
    try { dr.photo = await shrinkImg(f.files[0], 1400); dr.ai = null; dr.score = 0; } catch { LazyApp.helpers.toast('לא הצלחתי לפתוח את הצילום'); }
    LazyApp.helpers.render();
  });
  document.addEventListener('click', async e => {
    const h = LazyApp.helpers;
    const sc = e.target.closest('[data-drill-score]'); if (sc) { dr.score = Number(sc.dataset.drillScore); h.render(); return; }
    if (e.target.closest('[data-drill-reset]')) { dr.photo = ''; dr.ai = null; dr.score = 0; h.render(); return; }
    if (!e.target.closest('[data-drill-save]') || !dr.photo || !dr.score) return;
    const areaId = dr.area ? dr.area.id : (dr.rule ? ruleArea(dr.rule) : '');
    try {
      await h.save('practices', { when: iso(), area: areaId, rule: dr.rule ? dr.rule.id : '', focus: FOCUS[areaId] || 'צורת אות', score: dr.score,
        feel: dr.score >= 8 ? 'הצליח' : dr.score >= 5 ? 'בסדר' : 'קשה', photo: await shrinkImg(dr.photo, 900), ai: dr.ai && dr.ai.text ? dr.ai.text : '' });
      syncAreas(h);
      dr.photo = ''; dr.ai = null; dr.score = 0; h.render(); h.toast('נשמר כתרגול');
    } catch (err) { h.toast(err.message || 'השמירה נכשלה'); }
  });
  function shrinkImg(src, max) {
    return new Promise((res, rej) => {
      const u = typeof src === 'string' ? src : URL.createObjectURL(src); const i = new Image();
      i.onload = () => { const k = Math.min(1, max / Math.max(i.width, i.height)); const c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); if (typeof src !== 'string') URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', 0.85)); };
      i.onerror = rej; i.src = u;
    });
  }

  // בכרטיס של כל כלל: בדיקת הכתב בתרגיל
  LazyApp.detail((t, r, h) => t.id !== 'rules' ? '' : `<section class="card set">
      <p style="margin:0" class="muted">כתבת לפי הכלל הזה? צלם, וקבל בדיקה של הכתב לפי מה שהכלל דורש.</p>
      ${window.StamDrillBtn(h, { rule: r })}</section>`);

  const measureHref = id => { const A = AREAS[id] || { src: 'self' }; return A.src === 'check' ? '#/x/check' : A.src === 'cmp' ? `#/x/compare?area=${encodeURIComponent(id)}` : `#/t/practices/new?area=${encodeURIComponent(id)}&when=${iso()}&focus=${encodeURIComponent(FOCUS[id] || 'צורת אות')}`; };
  const actLabel = id => ({ check: 'בדיקת מזוזה', cmp: 'צילום ובדיקה' })[(AREAS[id] || {}).src] || 'רישום תרגול';
  const weakestArea = h => (h.rows.areas || []).map(a => ({ a, pts: series(h, a.id) })).filter(x => x.pts.length).sort((x, y) => x.pts[x.pts.length - 1].v - y.pts[y.pts.length - 1].v)[0];

  // דף הבית בעיצוב לוח בקרה: כרזת פתיחה עם הצעד הבא, כרטיסי התחומים עם פס התקדמות,
  // ההתקדמות לאורך זמן, לוח חודשי של ימי תרגול, והמשימות הבאות
  let calOff = 0, actRange = 'month';
  document.addEventListener('click', e => {
    const c = e.target.closest('[data-cal]'); if (c) { calOff += Number(c.dataset.cal); LazyApp.helpers.render(); return; }
    const a = e.target.closest('[data-act]'); if (a) { actRange = a.dataset.act; LazyApp.helpers.render(); }
  });
  const dkey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const TILES = [['#E6E8FF', '#4B57EE'], ['#FCE3F1', '#C2418C'], ['#DDF4EE', '#138A6E'], ['#FFF0D6', '#B7791F']];
  const AREA_GLYPH = { 'a-spacing': 'א ב', 'a-linegap': '1:3', 'a-height': 'ה', 'a-lines': 'ש', 'a-seats': 'ב', 'a-weight': 'ת', 'a-legs': 'ק', 'a-roofs': 'ד', 'a-width': 'מ', 'a-strokes': 'ו', 'a-shape': 'א', 'a-sharp': 'ר', 'a-tagin': 'ט', 'a-slant': 'ל', 'a-tech': 'י', 'a-roll': 'ס' };
  const ART = `<svg class="banner__art" viewBox="0 0 200 200" aria-hidden="true">
      <rect x="28" y="40" width="120" height="140" rx="10" fill="#fff" opacity=".92" transform="rotate(-8 88 110)"/>
      <g transform="rotate(-8 88 110)" stroke="#AEB5FA" stroke-width="5" stroke-linecap="round"><path d="M48 70h80M48 92h80M48 114h80M48 136h56"/></g>
      <path d="M150 22c18 10 26 30 18 52l-44 78-12 6 2-14 44-78c4-14 0-30-8-44z" fill="#FFD36E"/>
      <path d="M112 152l12-6-10-6z" fill="#1B1D3A"/>
      <circle cx="44" cy="30" r="8" fill="#FF8FC7"/><circle cx="176" cy="120" r="6" fill="#7EE0C3"/><circle cx="20" cy="150" r="5" fill="#FFD36E"/>
    </svg>`;
  function activitySvg(pts) {
    const W = 420, H = 150, P = 14, T = 34;
    if (!pts.length) return `<p class="muted" style="margin:14px 0 8px">עוד אין ציונים בתקופה הזו. אחרי בדיקה או השוואה, הקו יופיע כאן.</p>`;
    const xs = i => pts.length === 1 ? W / 2 : P + i * (W - 2 * P) / (pts.length - 1);
    const lo = Math.max(0, Math.min(...pts.map(p => p.v)) - 15), hi = 100;
    const ys = v => T + (H - T - P) * (1 - (v - lo) / (hi - lo || 1));
    const P2 = pts.map((p, i) => [xs(i), ys(p.v)]);
    let d = `M${P2[0][0]},${P2[0][1]}`;
    for (let i = 0; i < P2.length - 1; i++) {
      const p0 = P2[i - 1] || P2[i], p1 = P2[i], p2 = P2[i + 1], p3 = P2[i + 2] || p2;
      d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
    }
    let bi = 0; pts.forEach((p, i) => { if (p.v >= pts[bi].v) bi = i; });
    const [bx, by] = P2[bi], lbl = `הכי גבוה: ${pts[bi].v}`, bw = lbl.length * 8.4 + 20, bxx = Math.min(W - bw / 2, Math.max(bw / 2, bx));
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="הציון הממוצע לאורך זמן">
      <defs><linearGradient id="actfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4B57EE" stop-opacity=".16"/><stop offset="1" stop-color="#4B57EE" stop-opacity="0"/></linearGradient></defs>
      <rect x="${bx - 18}" y="${T - 4}" width="36" height="${H - T - P + 4}" rx="8" fill="#E6E8FF"/>
      ${P2.length > 1 ? `<path d="${d} L${P2[P2.length - 1][0]},${H} L${P2[0][0]},${H} Z" fill="url(#actfill)"/>` : ''}
      <path d="${d}" fill="none" stroke="#5A66F0" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="${bx}" cy="${by}" r="7" fill="#4B57EE" stroke="#fff" stroke-width="3"/>
      <rect x="${bxx - bw / 2}" y="0" width="${bw}" height="26" rx="8" fill="#4B57EE"/>
      <text x="${bxx}" y="17.5" text-anchor="middle" font-size="13.5" font-weight="700" fill="#fff" font-family="Heebo, sans-serif" direction="rtl">${lbl}</text>
    </svg>`;
  }
  LazyApp.home(h => {
    syncAreas(h);
    const mine = t => (h.rows[t] || []).filter(r => !r._sample && r.when);
    const prs = mine('practices'), chs = mine('checks');
    const perDay = {};
    for (const r of prs.concat(chs)) { const k = String(r.when).slice(0, 10); perDay[k] = (perDay[k] || 0) + 1; }
    const d = new Date(); let streak = 0; if (!perDay[dkey(d)]) d.setDate(d.getDate() - 1);
    while (perDay[dkey(d)]) { streak++; d.setDate(d.getDate() - 1); }
    let week = 0; for (let i = 0; i < 7; i++) { const x = new Date(); x.setDate(x.getDate() - i); if (perDay[dkey(x)]) week++; }
    const hr = new Date().getHours(), hello = hr < 5 ? 'לילה טוב' : hr < 12 ? 'בוקר טוב' : hr < 18 ? 'צהריים טובים' : 'ערב טוב';
    const w = weakestArea(h);
    const lastCheck = chs.sort(byTime)[chs.length - 1];
    const sinceCheck = lastCheck ? Math.round((new Date(iso()) - new Date(String(lastCheck.when).slice(0, 10))) / 864e5) : null;
    const banner = `<section class="banner">${ART}
        <h1>${hello}, ברוך שובך</h1>
        <p>${week ? `השבוע תרגלת <b>${week}</b> ${week === 1 ? 'יום' : 'ימים'} מתוך 7.${streak > 1 ? ` רצף של <b>${streak}</b> ימים ברציפות.` : ''}` : 'השבוע עוד לא נרשם תרגול.'}
          ${w ? ` הכי חשוב עכשיו: <b>${h.esc(w.a.name)}</b> (${w.pts[w.pts.length - 1].v}).` : ' מתחילים בבדיקת מזוזה, ומקבלים ציון לכל תחום.'}</p>
        <a class="btn" href="${w ? measureHref(w.a.id) : '#/x/check'}">${h.icon('camera')}${w ? `${actLabel(w.a.id)}: ${h.esc(w.a.name)}` : 'בדיקת מזוזה ראשונה'}</a>
      </section>`;
    // כרטיסי התחומים: שלושת החלשים שיש להם מדידה, וכרטיס להוספת בדיקה
    const scored = (h.rows.areas || []).map(a => ({ a, pts: series(h, a.id) })).filter(x => x.pts.length).sort((x, y) => x.pts[x.pts.length - 1].v - y.pts[y.pts.length - 1].v).slice(0, 3);
    const cards = scored.map((x, i) => { const v = x.pts[x.pts.length - 1].v, [t, tc] = TILES[i % 4];
      return `<a class="acard" href="#/t/areas/${h.esc(x.a.id)}"><div class="acard__art" style="--t:${t};--tc:${tc}"><b>${h.esc(AREA_GLYPH[x.a.id] || 'א')}</b></div>
        <h3>${h.esc(x.a.name)}</h3><div class="bar"><i style="width:${v}%;background:${tc}"></i></div>
        <small><span>ציון <b>${v}</b></span><span>${x.pts.length} מדידות</span></small></a>`; }).join('');
    const areas = `<section class="dash-sec"><div class="dash-sec__head"><h2>התחומים שלך</h2><a href="#/x/areas">כל התחומים</a></div>
        <div class="acards">${cards}<a class="acard acard--add" href="#/x/check">${h.icon('plus')}<span>בדיקה חדשה</span></a></div></section>`;
    // ההתקדמות: ציון ממוצע לכל יום
    const since = actRange === 'week' ? 7 : actRange === 'month' ? 31 : 99999;
    const dayV = {};
    const add = (when, v) => { if (!num(v)) return; const k = String(when).slice(0, 10); if ((new Date(iso()) - new Date(k)) / 864e5 > since) return; (dayV[k] = dayV[k] || []).push(Number(v)); };
    chs.forEach(c => add(c.when, c.total)); prs.forEach(p => { if (num(p.match)) add(p.when, p.match); else if (num(p.score)) add(p.when, Number(p.score) * 10); });
    const pts = Object.keys(dayV).sort().map(k => ({ k, v: avg(dayV[k]) }));
    const fmt = k => new Date(k).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' });
    const act = `<section class="card act"><div class="act__head"><div><h2>ההתקדמות שלך</h2><small>${pts.length ? `${fmt(pts[0].k)} עד ${fmt(pts[pts.length - 1].k)} · ציון ממוצע בכל יום` : 'ציון ממוצע בכל יום'}</small></div>
        <div class="seg-view">${[['week', 'שבוע'], ['month', 'חודש'], ['all', 'הכל']].map(([k, l]) => `<button class="${actRange === k ? 'on' : ''}" data-act="${k}">${l}</button>`).join('')}</div></div>
        ${activitySvg(pts)}</section>`;
    // לוח חודשי
    const m0 = new Date(); m0.setDate(1); m0.setMonth(m0.getMonth() + calOff);
    const first = new Date(m0), start = new Date(m0); start.setDate(1 - first.getDay());
    const cells = []; for (let i = 0; i < 42; i++) { const x = new Date(start); x.setDate(start.getDate() + i); if (i >= 35 && x.getMonth() !== m0.getMonth()) break; cells.push(x); }
    const lv = n => !n ? '' : n === 1 ? 'l1' : n === 2 ? 'l2' : 'l3';
    const cal = `<section class="card cal"><div class="cal__head"><h2>ימי התרגול שלי</h2>
        <div class="cal__nav"><button data-cal="-1" aria-label="החודש הקודם">›</button><span>${m0.toLocaleDateString('he-IL', { month: 'long' })}</span><button data-cal="1" aria-label="החודש הבא" ${calOff >= 0 ? 'disabled style="opacity:.3"' : ''}>‹</button></div></div>
        <div class="cal__grid">${['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'].map(x => `<span>${x}</span>`).join('')}
        ${cells.map(x => `<i class="${x.getMonth() !== m0.getMonth() ? 'out' : lv(perDay[dkey(x)])} ${dkey(x) === iso() ? 'today' : ''}" title="${perDay[dkey(x)] || 0} תרגולים">${x.getDate()}</i>`).join('')}</div>
        <div class="cal__legend">מעט <i style="background:#D9DCFF"></i><i style="background:#9AA3F7"></i><i style="background:#4B57EE"></i> הרבה</div></section>`;
    // המשימות הבאות
    const tasks = [];
    if (w) tasks.push(['camera', TILES[0], `תרגול: ${w.a.name}`, 'התחום הכי חלש שלך עכשיו', measureHref(w.a.id)]);
    tasks.push(['list', TILES[1], 'מה לתרגל היום', 'שתי אותיות וכלל אחד', '#/x/today']);
    tasks.push(['check', TILES[2], sinceCheck == null ? 'בדיקת מזוזה ראשונה' : 'בדיקת מזוזה', sinceCheck == null ? 'ציון לכל תחום' : sinceCheck >= 14 ? `עברו ${sinceCheck} ימים מהבדיקה האחרונה` : `הבדיקה האחרונה: ${h.relDay(lastCheck.when)}`, '#/x/check']);
    tasks.push(['chat', TILES[3], 'שאלה על צילום', 'גגות, מושבים, עובי קולמוס', '#/x/q']);
    const side = `<section class="dash-sec"><div class="dash-sec__head"><h2>המשימות הבאות</h2><a href="#/x/today">להיום</a></div>
        <div class="tasks">${tasks.map(([ic, [t, tc], b, s, href]) => `<a class="task" href="${href}"><span class="task__ic" style="--t:${t};--tc:${tc}">${h.icon(ic)}</span><div><b>${h.esc(b)}</b><small>${h.esc(s)}</small></div>${h.icon('back', 'chev')}</a>`).join('')}</div></section>`;
    return `<div class="dash"><div class="dash__main">${banner}${areas}${act}</div><div class="dash__side">${cal}${side}</div></div>`;
  });

  // תזכורת לגיבוי: הנתונים שמורים רק בטלפון, אז פעם בשבוע מזכירים לשמור עותק
  LazyApp.home(h => {
    const mine = ['practices', 'checks', 'fixes'].reduce((a, t) => a + (h.rows[t] || []).filter(r => !r._sample).length, 0);
    const lb = h.settings.lastBackup;
    const days = lb ? Math.floor((Date.now() - new Date(lb).getTime()) / 864e5) : null;
    if (mine < 3 || (days != null && days < 7)) return '';
    return `<section class="card set" style="border:2px solid var(--c-orange)">
        <h2 style="margin:0 0 6px">זמן לשמור גיבוי</h2>
        <p style="margin:0 0 12px">${days == null ? 'עוד לא שמרת גיבוי.' : `הגיבוי האחרון נשמר לפני ${days} ימים.`} כל הצילומים והתרגולים שמורים רק בטלפון הזה. גיבוי שומר אותם לקובץ, ואפשר להעלות אותו לגוגל דרייב.</p>
        <button class="btn" data-backup style="width:100%">${h.icon('download')}שמירת גיבוי עכשיו</button>
      </section>`;
  });

  // תמונת התקדמות למורה: הצילום הראשון מול האחרון בתחום, עם התאריכים והציונים
  function areaPhotos(h, id) {
    const A = AREAS[id] || { src: 'self' };
    const letter = v => String(v || '').replace(/^l-/, '');
    let list = (h.rows.practices || []).filter(p => p.photo && (p.area === id || (A.src === 'cmp' && num(p.match) && (!A.letters || A.letters.includes(letter(p.letter))) && !p.area)));
    if (A.src === 'check' || A.alsoCheck) list = list.concat((h.rows.checks || []).filter(c => c.photo && (A.alsoCheck || A.keys).every(k => num(c[k]))));
    return list.filter(p => !p._sample).sort(byTime);
  }
  const scoreOf = (id, p) => {
    const A = AREAS[id] || {};
    const ks = (A.keys || []).concat(A.alsoCheck || []).filter(k => num(p[k]));
    if (ks.length) return avg(ks.map(k => Number(p[k])));
    return num(p.score) ? Math.round(Number(p.score) * 10) : null;
  };
  const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  async function progressImage(h, area) {
    const ps = areaPhotos(h, area.id); if (ps.length < 2) return null;
    const a = ps[0], b = ps[ps.length - 1];
    const [ia, ib] = await Promise.all([loadImg(a.photo), loadImg(b.photo)]);
    const PH = 640, gap = 30, head = 130, foot = 110;
    const wa = Math.round(ia.width * PH / ia.height), wb = Math.round(ib.width * PH / ib.height);
    const W = Math.max(900, wa + wb + gap * 3);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = head + PH + foot;
    const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, cv.height);
    x.direction = 'rtl'; x.textAlign = 'right'; x.fillStyle = '#16302f';
    x.font = 'bold 46px Assistant, Arial, sans-serif'; x.fillText(`ההתקדמות שלי: ${area.name}`, W - gap, 62);
    const sa = scoreOf(area.id, a), sb = scoreOf(area.id, b);
    x.font = '30px Assistant, Arial, sans-serif'; x.fillStyle = '#4a5c5c';
    x.fillText(`${ps.length} צילומים${sa != null && sb != null ? ` · הציון עלה מ־${sa} ל־${sb}`.replace('עלה', sb >= sa ? 'עלה' : 'ירד') : ''}`, W - gap, 108);
    const startX = (W - (wa + wb + gap)) / 2;
    const draw = (img, w, px, p, cap, s) => {
      x.drawImage(img, px, head, w, PH); x.strokeStyle = '#d9e2e2'; x.lineWidth = 2; x.strokeRect(px, head, w, PH);
      x.textAlign = 'center'; x.fillStyle = '#16302f'; x.font = 'bold 32px Assistant, Arial, sans-serif';
      x.fillText(`${cap} · ${new Date(String(p.when || p.created_at).slice(0, 10)).toLocaleDateString('he-IL')}`, px + w / 2, head + PH + 46);
      if (s != null) { x.font = 'bold 34px Assistant, Arial, sans-serif'; x.fillStyle = s >= 80 ? '#2b8a3e' : s >= 60 ? '#b08800' : '#c92a2a'; x.fillText(`ציון ${s}`, px + w / 2, head + PH + 90); }
    };
    // מימין לשמאל: ההתחלה מימין, עכשיו משמאל
    draw(ia, wa, startX + wb + gap, a, 'בהתחלה', sa);
    draw(ib, wb, startX, b, 'עכשיו', sb);
    return cv;
  }
  async function shareCanvas(cv, name) {
    const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.9));
    const file = new File([blob], name, { type: 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    if (window.StamClaudeDownload && await window.StamClaudeDownload(blob, name)) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove();
  }
  const progCache = {};
  document.addEventListener('click', async e => {
    const btn = e.target.closest('[data-prog-img]'); const sh = e.target.closest('[data-prog-share]');
    if (!btn && !sh) return;
    const h = LazyApp.helpers, id = (btn || sh).dataset.progImg || sh.dataset.progShare;
    const area = (h.rows.areas || []).find(a => a.id === id); if (!area) return;
    try {
      if (btn) { btn.disabled = true; const cv = await progressImage(h, area); progCache[id] = cv; h.render(); }
      else if (progCache[id]) await shareCanvas(progCache[id], `ההתקדמות שלי - ${area.name}.jpg`);
    } catch { h.toast('לא הצלחתי ליצור את התמונה'); if (btn) btn.disabled = false; }
  });
  window.StamProgBlock = (h, r) => {
    const n = areaPhotos(h, r.id).length;
    if (n < 2) return `<p class="muted" style="margin:10px 0 0;font-size:14px">אחרי שני צילומים בתחום הזה אפשר ליצור תמונת התקדמות לשליחה למורה.</p>`;
    const cv = progCache[r.id];
    return cv ? `<img src="${cv.toDataURL('image/jpeg', 0.85)}" data-zoom alt="תמונת ההתקדמות: הצילום הראשון מול האחרון" style="width:100%;border-radius:12px;border:1px solid var(--line);margin-top:12px;cursor:zoom-in">
        <button class="btn" data-prog-share="${h.esc(r.id)}" style="width:100%;margin-top:10px">${h.icon('download')}שליחה למורה או שמירה</button>`
      : `<button class="btn btn--ghost" data-prog-img="${h.esc(r.id)}" style="width:100%;margin-top:12px">${h.icon('file')}תמונת התקדמות למורה: הראשון מול האחרון</button>`;
  };

  // מסך "היום": התחום הכי חלש, עם התרגיל שלו
  window.StamTodayArea = h => {
    const w = weakestArea(h); if (!w) return '';
    const v = w.pts[w.pts.length - 1].v;
    return `<section class="card set"><div class="section__head"><h2>התחום להיום: ${h.esc(w.a.name)}</h2><a href="#/t/areas/${h.esc(w.a.id)}">לתחום</a></div>
      <p style="margin:0 0 6px">הציון האחרון: <b style="color:${color(v)}">${v}</b>. ${h.esc(w.a.how || '')}</p>
      <a class="btn" href="${drillHref({ area: w.a.id })}" style="width:100%;margin-top:8px">${h.icon('camera')}בדיקת הכתב שלי בתרגיל הזה</a></section>`;
  };

  LazyApp.view('areas', (params, h) => {
    syncAreas(h);
    const areas = h.rows.areas || [];
    const data = areas.map(a => ({ a, pts: series(h, a.id), cfg: AREAS[a.id] || { src: 'self' } }));
    const measured = data.filter(x => x.pts.length);
    const weakest = [...measured].sort((x, y) => x.pts[x.pts.length - 1].v - y.pts[y.pts.length - 1].v).slice(0, 3);
    const card = ({ a, pts }) => {
      const last = pts[pts.length - 1], first = pts[0];
      return `<a class="card set" href="#/t/areas/${h.esc(a.id)}" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit;margin-bottom:10px">
        <span style="flex:1;min-width:0"><b style="font-size:17px">${h.esc(a.name)}</b><br>
          <span class="muted" style="font-size:14px">${pts.length ? `${pts.length} מדידות${pts.length > 1 ? ' · מההתחלה ' : ''}` : 'עוד לא נמדד'}</span>${pts.length > 1 ? delta(last.v - first.v) : ''}</span>
        ${spark(pts)}
        <b style="font-size:26px;min-width:44px;text-align:center;color:${last ? color(last.v) : 'var(--muted)'}">${last ? last.v : '–'}</b>
      </a>`;
    };
    const group = src => { const g = data.filter(x => x.cfg.src === src); return g.length ? `<h2 style="margin:18px 0 10px">${SRC_LABEL[src]}</h2>${g.map(card).join('')}` : ''; };
    return `${h.top('מעקב לפי תחומים', 'כל חלק בכתיבה: הציון, ההתקדמות וההשוואה ליעד')}
      ${weakest.length ? `<section class="card set"><h3 style="margin-top:0">הכי חשוב לעבוד עליו עכשיו</h3>
        ${weakest.map(({ a, pts }, i) => `<a class="item" href="#/t/areas/${h.esc(a.id)}"><span class="item__main"><b>${i + 1}. ${h.esc(a.name)} <span style="color:${color(pts[pts.length - 1].v)}">(${pts[pts.length - 1].v})</span></b><small>${h.esc(a.how || '')}</small></span></a>`).join('')}</section>`
        : `<div class="empty"><b>עוד אין מדידות</b>עשה בדיקת מזוזה או השוואה של אות ללוח, והתחומים יתמלאו לבד.</div>`}
      <p class="muted" style="font-size:14px;margin:4px 0 0">הציון הוא מ־0 עד 100. 100 פירושו בדיוק כמו בלוח, או בדיוק לפי הכלל שבחומרים. הקו המקווקו בגרפים הוא 80.</p>
      ${group('check')}${group('cmp')}${group('self')}
      <h2 style="margin:18px 0 10px">האותיות</h2>
      <a class="card set" href="#/x/shapes" style="display:block;text-decoration:none;color:inherit;margin-bottom:10px"><b>צורת האותיות</b><br><span class="muted">כל 27 האותיות על 9 המשבצות</span></a>
      <a class="card set" href="#/t/letters" style="display:block;text-decoration:none;color:inherit"><b>הציון שלי לכל אות</b><br><span class="muted">רשימת האותיות, הכללים והתרגולים של כל אחת</span></a>
      <div style="height:90px"></div>`;
  });

  // בכרטיס של תחום: הגרף, ההשוואה להתחלה ולפעם הקודמת, איך מודדים, והכללים עם חוות הדעת
  LazyApp.detail((t, r, h) => {
    if (t.id !== 'areas') return '';
    const A = AREAS[r.id] || { src: 'self', rules: [] };
    const pts = series(h, r.id);
    const last = pts[pts.length - 1], prev = pts[pts.length - 2], first = pts[0];
    const rules = (h.rows.rules || []);
    const rr = (A.rules || []).map(id => rules.find(x => x.id === id)).filter(Boolean);
    const measure = `<a class="btn" href="${drillHref({ area: r.id })}" style="width:100%">${h.icon('camera')}בדיקת הכתב שלי בתרגיל הזה</a>`
      + (A.src === 'check' ? `<a class="btn btn--ghost" href="#/x/check" style="width:100%;margin-top:10px">${h.icon('camera')}בדיקת מזוזה שלמה</a>` : A.alsoCheck ? `<a class="btn btn--ghost" href="#/x/check" style="width:100%;margin-top:10px">${h.icon('camera')}מדידה חדשה: בדיקת מזוזה</a>` : '');
    const selfBtn = `<a class="btn btn--ghost" href="#/t/practices/new?area=${encodeURIComponent(r.id)}&when=${iso()}&focus=${encodeURIComponent(FOCUS[r.id] || 'צורת אות')}" style="width:100%;margin-top:10px">${h.icon('plus')}רישום תרגול וציון עצמי בתחום הזה</a>`;
    const self = A.src === 'self' || A.withSelf ? [] : selfScores(h, r.id);
    const photos = (h.rows.practices || []).filter(p => p.area === r.id && p.photo).sort(byTime).reverse().slice(0, 12);
    const gallery = `<section class="card set"><h3 style="margin-top:0">הצילומים שלך בתחום הזה</h3>
        ${photos.length ? `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${photos.map(p => `<figure style="margin:0"><img src="${h.esc(p.photo)}" data-zoom alt="צילום מ${h.esc(h.relDay(p.when))}" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;border:1px solid var(--line);cursor:zoom-in"><figcaption class="muted" style="font-size:13px;text-align:center">${h.esc(h.relDay(p.when))}</figcaption></figure>`).join('')}</div>`
          : `<p class="muted" style="margin:0 0 10px">עוד אין צילומים. ${A.src === 'cmp' ? 'צלם ובדוק, ושמור כתרגול.' : 'רשום תרגול והוסף אליו צילום.'}</p>`}
        <a class="btn btn--ghost btn--sm" href="#/t/practices/new?area=${encodeURIComponent(r.id)}&when=${iso()}&focus=${encodeURIComponent(FOCUS[r.id] || 'צורת אות')}" style="margin-top:10px">${h.icon('camera')}הוספת צילום של תרגול</a>${window.StamProgBlock(h, r)}</section>`;
    return `<section class="card set">
        <h3 style="margin-top:0">המדידות שלך</h3>
        <p class="muted" style="margin:0 0 8px;font-size:14px">${SRC_LABEL[A.src]}${A.letters ? ` (האותיות ${A.letters.split('').join(' ')})` : ''}${A.alsoCheck ? ', וגם מבדיקת המזוזה' : ''}${A.withSelf ? ', וגם לפי הציון שאתה נותן לעצמך' : ''}.</p>
        ${pts.length ? `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;text-align:center;margin-bottom:10px">
            <div><small class="muted">עכשיו</small><br><b style="font-size:28px;color:${color(last.v)}">${last.v}</b></div>
            <div><small class="muted">בפעם הקודמת</small><br><b style="font-size:20px">${prev ? prev.v : '–'}</b>${prev ? '<br>' + delta(last.v - prev.v) : ''}</div>
            <div><small class="muted">בהתחלה</small><br><b style="font-size:20px">${first.v}</b>${pts.length > 1 ? '<br>' + delta(last.v - first.v) : ''}</div>
          </div>
          ${chart(h, pts)}
          <p class="muted" style="margin:6px 0 0;font-size:14px">${last.v >= 80 ? 'אתה קרוב ליעד. כדאי לשמור על זה בתרגול קבוע.' : last.v >= 60 ? 'יש התקדמות, אבל עוד לא ביעד (80 ומעלה).' : 'רחוק מהיעד. כדאי לשים את התחום הזה בראש סדר העדיפויות.'} אחרונה: ${h.esc(last.label)}, ${h.esc(h.relDay(last.when))}.</p>`
        : `<div class="empty" style="margin:0 0 10px"><b>עוד אין מדידות בתחום הזה</b>${A.src === 'self' ? 'רשום תרגול ותן לעצמך ציון מ־1 עד 10.' : 'הן יתמלאו לבד אחרי המדידה הבאה.'}</div>`}
        ${measure}${selfBtn}
        ${self.length ? `<p style="margin:12px 0 0;font-size:15px"><b>הציונים שנתת לעצמך: </b>${self.map(s => s.v / 10).join(' ← ')}</p>` : ''}
      </section>
      ${gallery}
      ${rr.length ? `<section class="section"><div class="section__head"><h2>הכללים מהחומרים, עם חוות הדעת שלי</h2></div>
        <div class="list">${rr.map(x => `<a class="item" href="#/t/rules/${h.esc(x.id)}"><span class="item__main"><b>${h.esc(x.title)}</b><small>${h.esc(x.text || '')}</small>${x.opinion ? `<small style="display:block;margin-top:6px;color:inherit"><b>חוות דעת: </b>${h.esc(x.opinion)}</small>` : ''}</span></a>`).join('')}</div></section>` : ''}`;
  });
})();

// הגדלת תמונה: לחיצה על תמונה של תוצאה או צילום פותחת אותה על כל המסך. מגדילים באצבעות, בגלגלת או בלחיצה כפולה,
// בלי להגדיל את כל העמוד. אפשר גם לשמור את התמונה בטלפון.
(function () {
  let ov = null;
  function open(src, alt) {
    close();
    ov = document.createElement('div');
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'תמונה בגדול');
    ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(10,20,20,.94);touch-action:none;overflow:hidden;direction:rtl';
    ov.innerHTML = `<img alt="${(alt || '').replace(/"/g, '&quot;')}" style="position:absolute;left:50%;top:50%;max-width:100vw;max-height:100vh;transform-origin:0 0;user-select:none;-webkit-user-drag:none" draggable="false">
      <div style="position:absolute;top:max(12px,env(safe-area-inset-top));inset-inline:12px;display:flex;gap:8px;justify-content:space-between">
        <button data-z="close" aria-label="סגירה" style="${btn}">✕</button>
        <span style="display:flex;gap:8px"><button data-z="in" aria-label="הגדלה" style="${btn}">+</button><button data-z="out" aria-label="הקטנה" style="${btn}">−</button>
        <a data-z="save" download="תוצאה.jpg" href="#" style="${btn};width:auto;padding:0 14px;font-size:15px;text-decoration:none">שמירה</a></span></div>
      <p style="position:absolute;bottom:max(14px,env(safe-area-inset-bottom));inset-inline:0;text-align:center;color:#cfe;font-size:14px;margin:0">שתי אצבעות מגדילות · אצבע אחת מזיזה · לחיצה כפולה מגדילה</p>`;
    const img = ov.querySelector('img');
    ov.querySelector('[data-z="save"]').href = src;
    document.body.appendChild(ov);
    try { history.pushState({ zoom: 1 }, ''); } catch (e) { /* ריק */ }
    let s = 1, tx = 0, ty = 0, base = { w: 0, h: 0 };
    const apply = () => { img.style.transform = `translate(${tx}px,${ty}px) scale(${s})`; };
    img.onload = () => {
      const k = Math.min(innerWidth / img.naturalWidth, innerHeight * 0.86 / img.naturalHeight);
      base = { w: img.naturalWidth * k, h: img.naturalHeight * k };
      img.style.width = base.w + 'px'; img.style.height = base.h + 'px'; img.style.maxWidth = 'none'; img.style.maxHeight = 'none';
      img.style.left = '0'; img.style.top = '0';
      s = 1; tx = (innerWidth - base.w) / 2; ty = (innerHeight - base.h) / 2; apply();
    };
    img.src = src;
    const zoomAt = (f, cx, cy) => { const ns = Math.min(8, Math.max(1, s * f)); tx = cx - (cx - tx) * ns / s; ty = cy - (cy - ty) * ns / s; s = ns; if (s === 1) { tx = (innerWidth - base.w) / 2; ty = (innerHeight - base.h) / 2; } apply(); };
    const pts = new Map(); let last = null, lastTap = 0;
    ov.addEventListener('pointerdown', e => { if (e.target.closest('[data-z]')) return; ov.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); last = null;
      if (pts.size === 1) { const now = Date.now(); if (now - lastTap < 300) zoomAt(s > 1.5 ? 1 / s : 2.5, e.clientX, e.clientY); lastTap = now; } });
    ov.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return; const prev = pts.get(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) {
        const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        if (last) { zoomAt(d / last.d, mx, my); tx += mx - last.mx; ty += my - last.my; apply(); }
        last = { d, mx, my };
      } else if (pts.size === 1 && s > 1) { tx += e.clientX - prev.x; ty += e.clientY - prev.y; apply(); }
    });
    const up = e => { pts.delete(e.pointerId); last = null; };
    ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up);
    ov.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY); }, { passive: false });
    ov.addEventListener('click', e => {
      const z = e.target.closest('[data-z]'); if (!z) return;
      if (z.dataset.z === 'close') close();
      if (z.dataset.z === 'in') zoomAt(1.5, innerWidth / 2, innerHeight / 2);
      if (z.dataset.z === 'out') zoomAt(1 / 1.5, innerWidth / 2, innerHeight / 2);
    });
  }
  const btn = 'width:44px;height:44px;border-radius:999px;border:0;background:rgba(255,255,255,.16);color:#fff;font-size:22px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;cursor:pointer';
  function close(fromBack) { if (!ov) return; ov.remove(); ov = null; if (!fromBack && history.state && history.state.zoom) history.back(); }
  window.addEventListener('popstate', () => close(true));
  document.addEventListener('click', e => {
    const img = e.target.closest('img[data-zoom], .fields dd img');
    if (!img || ov) return;
    e.preventDefault(); e.stopPropagation(); open(img.src, img.alt);
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  window.addEventListener('hashchange', () => close(true));
})();
