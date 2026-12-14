// שאלה על צילום: מצלמים, שואלים שאלה מסוימת ("מה אתה אומר על הגגות כאן?", "כמה עובי קולמוס בשורה?"),
// והאפליקציה מודדת בצילום בדיוק את מה שנשאל ועונה עליו. בתוך קלוד אפשר לקבל גם תשובה של קלוד על אותה שאלה.
(function () {
  'use strict';
  const A = window.StamAnalyze;
  if (!A || !window.LazyApp) return;

  const TOPICS = [
    { id: 'pen', label: 'כמה עובי קולמוס בשורה', q: 'כמה עובי קולמוס יש בשורה כאן?', words: ['קולמוס', 'ע״ק', 'ע"ק'] },
    { id: 'roof', label: 'הגגות', q: 'מה אתה אומר על הגגות כאן?', words: ['גג'], keys: ['s_lines', 's_height', 's_weight', 's_roofw', 's_roofeven', 's_contrast'] },
    { id: 'seat', label: 'המושבים', q: 'מה אתה אומר על המושבים כאן?', words: ['מושב', 'תחתית'], keys: ['s_seats'] },
    { id: 'spacing', label: 'המרווחים בין האותיות', q: 'מה אתה אומר על המרווחים בין האותיות?', words: ['מרווח', 'רווח בין האותיות', 'רווחים בין', 'צפוף', 'דחוס'], keys: ['s_spacing'] },
    { id: 'lines', label: 'ישרות השורות', q: 'השורות כאן ישרות?', words: ['ישר', 'עקום', 'עולה', 'יורד', 'נוטה', 'שרטוט'], keys: ['s_lines'] },
    { id: 'linegap', label: 'בין שיטה לשיטה', q: 'הרווח בין השורות בסדר?', words: ['שיטה', 'בין השורות', 'בין שורה', 'בין שורות'], keys: ['s_linegap', 's_ratio13'] },
    { id: 'grid', label: 'צורת האותיות', q: 'האותיות יושבות על 9 המשבצות?', words: ['משבצ', 'רוחב', 'חלל', 'צורה', 'צורת', 'רחבה', 'רחבות', 'צרה', 'צרות'], keys: ['s_grid', 's_inner'] },
    { id: 'height', label: 'גובה האותיות', q: 'האותיות באותו גובה?', words: ['גובה', 'נמוכ', 'גבוה', 'קצר'], keys: ['s_height'] },
    { id: 'weight', label: 'אחידות העובי', q: 'העובי של הקווים אחיד?', words: ['משקל', 'אחיד', 'עבה', 'עבות', ' דק', ' דקים', 'עובי'], keys: ['s_weight'] },
    { id: 'touch', label: 'אותיות נוגעות', q: 'יש כאן אותיות נוגעות?', words: ['נוגע', 'נוגעות', 'מחובר', 'דבוק'] }
  ];
  const BY = Object.fromEntries(TOPICS.map(t => [t.id, t]));

  // על מה השאלה: לפי המילים שבה. "עובי קולמוס" נבדק לפני "עובי", כדי לא לבלבל עם אחידות העובי
  function topicsOf(q) {
    const s = ' ' + String(q || '') + ' ';
    const out = [];
    for (const t of TOPICS) {
      if (t.id === 'weight' && out.includes('pen')) continue;
      if (t.words.some(w => s.includes(w))) out.push(t.id);
    }
    return out;
  }

  let qs = { q: '', photo: null, busy: false, err: '', res: null, cur: null };
  const n1 = v => (Math.round(v * 10) / 10).toLocaleString('he-IL', { maximumFractionDigits: 1 });
  const color = s => s >= 80 ? 'var(--c-green)' : s >= 60 ? 'var(--c-yellow)' : 'var(--c-red)';
  const verdict = s => s >= 85 ? 'טוב מאוד' : s >= 70 ? 'בסדר, יש מה לשפר' : 'כאן צריך עבודה';
  const has = v => typeof v === 'number' && !isNaN(v);
  const iso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const r1 = v => Math.round(v * 10) / 10;
  const num = v => v !== '' && v != null && !isNaN(Number(v));
  const day = w => { const p = String(w || '').split('-'); return p.length === 3 ? `${+p[2]}.${+p[1]}` : ''; };

  // היעד של עובי קולמוס בשורה: נשמר בהגדרות, ומוצג גם בבדיקת מזוזה
  const PT = {
    get(h) { const v = parseFloat(String((h.settings || {}).penTarget || '').replace(',', '.')); return v > 0 ? v : null; },
    // "היעד שלך 6.5 · אצלך 6.9 · 0.4 מעל היעד", בירוק כשקרוב (עד 0.2), בצהוב עד 0.5, ובאדום מעבר לזה
    html(h, line) {
      const t = PT.get(h); if (t == null || line == null) return '';
      const d = r1(line) - t, a = Math.abs(d);
      const c = a <= 0.2 ? 'var(--c-green)' : a <= 0.5 ? 'var(--c-yellow)' : 'var(--c-red)';
      const how = a < 0.05 ? 'בדיוק ביעד' : `${n1(a)} ${d > 0 ? 'מעל היעד' : 'מתחת ליעד'}${a <= 0.2 ? ', בטווח הטוב' : ''}`;
      return `<span style="color:${c};font-weight:700">היעד שלך ${n1(t)} · אצלך ${n1(line)} · ${how}</span>`;
    },
    input(h, extra) {
      const t = PT.get(h);
      return `<label style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:15px${extra || ''}"><span>היעד שלי לעובי קולמוס בשורה:</span>
        <input type="number" inputmode="decimal" step="0.1" min="3" max="15" data-pen-target value="${t != null ? t : ''}" placeholder="למשל 6.5" style="width:96px;font-size:16px;padding:8px;border-radius:10px;border:1px solid var(--line);font-family:inherit;direction:ltr;text-align:center"></label>`;
    }
  };
  window.StamPenTarget = PT;

  // קו קטן של הערכים לאורך זמן. lo ו־hi קובעים את הגובה, ו־mark הוא קו מקווקו (היעד)
  function spark(vals, lo, hi, mark) {
    if (vals.length < 2) return '';
    const W = 110, H = 34, P = 4;
    if (mark != null) { lo = Math.min(lo, mark); hi = Math.max(hi, mark); }
    if (hi - lo < 0.5) { const m = (hi + lo) / 2; lo = m - 0.25; hi = m + 0.25; }
    const xs = i => P + i * (W - 2 * P) / (vals.length - 1), ys = v => H - P - (v - lo) / (hi - lo) * (H - 2 * P);
    return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="direction:ltr;flex:none" aria-hidden="true">
      ${mark != null ? `<line x1="${P}" x2="${W - P}" y1="${ys(mark)}" y2="${ys(mark)}" stroke="var(--c-green)" stroke-dasharray="3 3"/>` : ''}
      <polyline points="${vals.map((v, i) => xs(i) + ',' + ys(v)).join(' ')}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${xs(vals.length - 1)}" cy="${ys(vals[vals.length - 1])}" r="3.5" fill="var(--accent)"/></svg>`;
  }

  // מקטינים את הצילום, כדי לשמור ולשלוח מהר
  function shrink(file) {
    return new Promise((res, rej) => {
      const u = URL.createObjectURL(file); const i = new Image();
      i.onload = () => { const k = Math.min(1, 1600 / Math.max(i.width, i.height)); const c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', 0.88)); };
      i.onerror = rej; i.src = u;
    });
  }

  // שורה של מדד אחד: שם, ציון, ומה נמצא
  function metricHtml(h, r, k, title) {
    const M = A.METRICS[k];
    const s = r.scores[k];
    if (!has(s)) return `<div style="padding:10px 0;border-bottom:1px solid var(--line)"><b>${h.esc(title || M.label)}</b>
      <p class="muted" style="margin:4px 0 0">בצילום הזה אין מספיק כתב כדי למדוד את זה. צלם עוד שורות, מקרוב ובאור טוב.</p></div>`;
    return `<div style="padding:10px 0;border-bottom:1px solid var(--line)">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b>${h.esc(title || M.label)}</b><b style="color:${color(s)}">${verdict(s)} · ${s}</b></div>
      <p style="margin:4px 0 8px">${h.esc(M.tip(r.facts))}</p>${window.StamMarks(h, r, k)}</div>`;
  }

  function penHtml(h, r) {
    const P = r.facts.pen;
    if (!P) return `<p style="margin:0">לא הצלחתי למדוד את עובי הקולמוס בצילום הזה. צריך כמה אותיות עם גג רחב (כמו ב׳, כ׳, ר׳), צילום מקרוב, חד וישר.</p>`;
    const big = P.line != null
      ? `<div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap"><b style="font-size:52px;line-height:1;color:var(--accent)">${n1(P.line)}</b><span>עובי קולמוס בשורה</span></div>
         ${PT.get(h) != null ? `<p style="margin:8px 0 0;font-size:16px">${PT.html(h, P.line)}</p>` : ''}
         <p class="muted" style="margin:6px 0 10px;font-size:15px">מקו הגגות של שורה אחת עד קו הגגות של השורה הבאה: האות עצמה, ועוד הרווח עד השורה הבאה.</p>`
      : `<p style="margin:0 0 10px">בצילום יש שורה אחת, אז אי אפשר למדוד כמה עובי קולמוס יש בשורה שלמה. צלם לפחות שתי שורות, אחת מתחת לשנייה.</p>`;
    const row = (a, b) => `<div style="display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid var(--line);font-size:15px"><span>${a}</span><b>${b}</b></div>`;
    const pairs = P.pairs.length > 1 ? P.pairs.map(x => row(`בין שורה ${x.a} לשורה ${x.b}`, n1(x.v))).join('') : '';
    return `${big}
      ${row('גובה האות', `${n1(P.letter)} ע״ק`)}
      ${P.gap != null ? row('הרווח בין השורות', `${n1(P.gap)} ע״ק`) : ''}
      ${pairs ? `<details style="margin-top:10px"><summary style="cursor:pointer;font-size:15px"><b>לפי השורות (${P.pairs.length})</b> · מ־${n1(Math.min(...P.pairs.map(x => x.v)))} עד ${n1(Math.max(...P.pairs.map(x => x.v)))}</summary>${pairs}</details>` : ''}
      ${P.cv != null ? `<p style="margin:10px 0 0">${P.cv <= 0.3 ? 'עובי הקולמוס אחיד לאורך הכתב.' : `עובי הגגות משתנה בין האותיות (שונות ${Math.round(P.cv * 100)}%), אז המספר פחות מדויק. כדאי לשמור על אותו לחץ ואותה זווית של הקולמוס.`}</p>` : ''}
      <p class="muted" style="margin:10px 0 0;font-size:14px">המדידה לפי עובי הגגות של ${P.n} אותיות בצילום. צילום מקרוב, חד וישר נותן מספר מדויק יותר.</p>
      ${PT.input(h, ';margin-top:12px;padding-top:12px;border-top:1px solid var(--line)')}`;
  }

  function topicHtml(h, r, id) {
    const t = BY[id];
    if (id === 'pen') return penHtml(h, r);
    if (id === 'touch') return r.facts.touching
      ? `<p style="margin:0">מצאתי ${r.facts.touching} מקומות שנראים כמו אותיות נוגעות. הם מסומנים באדום בתמונה למטה. זו מדידה מהצילום בלבד, אז כדאי להראות למגיה או לרב.</p>`
      : `<p style="margin:0">לא מצאתי אותיות שנראות נוגעות בצילום הזה.</p>`;
    let extra = '';
    // בין שיטה לשיטה: היחס 1:3 בין החלל שבתוך האות לרווח שבין השורות, על כל אות
    if (id === 'linegap' && r.facts.ratio) {
      const f = r.facts, v = Math.round(f.ratio * 10) / 10, ok = v >= 2.8 && v <= 3.8;
      extra = `<div style="padding:12px 0;border-bottom:1px solid var(--line)"><b>החלל מול הרווח שבין השורות (1:3)</b>
        <div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-top:6px"><b style="font-size:46px;line-height:1;color:${ok ? 'var(--c-green)' : 'var(--c-yellow)'}">${v.toFixed(1)}</b><span>פעמים נכנס החלל של האות ברווח שמתחתיה. צריך 3.</span></div>
        <p style="margin:8px 0 0">${v < 2.8 ? 'הרווח בין השורות צפוף מעט ביחס לחלל שבתוך האותיות (קרוב ל־1:2 נותן כתב "בהתפזרות").' : v > 3.8 ? 'הרווח בין השורות גדול ביחס לחלל שבתוך האותיות (קרוב ל־1:4 נותן כתב "נמלים").' : 'היחס טוב, קרוב ל־1:3.'}
          מדדתי ${f.ratioN} אותיות: ${f.ratioLow || 0} מתחת ל־2.8${f.ratioHigh ? `, ${f.ratioHigh} מעל 3.8` : ''}.</p></div>`;
    }
    if (id === 'roof' && r.facts.gridRoof) extra = `<div style="padding:10px 0;border-bottom:1px solid var(--line)"><b>עובי הגג</b><p style="margin:4px 0 0">באותיות הרחבות הגג בעובי ${n1(r.facts.gridRoof)} ע״ק. בלוח הגג בעובי 1 ע״ק.</p></div>`;
    const titles = id === 'roof' ? { s_lines: 'קו הגגות ישר?', s_height: 'כל הגגות נוגעים בקו?', s_weight: 'עובי הגגות אחיד?' } : {};
    const ms = t.keys.map(k => metricHtml(h, r, k, titles[k])).join('');
    return id === 'linegap' ? extra + ms : ms + extra;
  }

  // הכללים מהחומרים שקשורים לשאלה
  function rulesFor(h, ids) {
    const rules = h.rows.rules || [];
    const want = new Set();
    for (const id of ids) {
      for (const k of BY[id].keys || []) (A.METRICS[k].rules || []).forEach(x => want.add(x));
      if (id === 'pen') rules.filter(x => (x.title + ' ' + (x.text || '')).includes('קולמוס')).slice(0, 3).forEach(x => want.add(x.id));
    }
    return [...want].map(id => rules.find(x => x.id === id)).filter(Boolean).slice(0, 4);
  }

  function answerHtml(h) {
    const r = qs.res, cur = qs.cur;
    const ids = cur.topics;
    let main;
    if (ids.length) {
      main = ids.map(id => `<section class="card set"><h3 style="margin:0 0 8px">${h.esc(BY[id].label)}</h3>${topicHtml(h, r, id)}</section>`).join('');
    } else {
      const weak = Object.keys(A.METRICS).filter(k => has(r.scores[k])).sort((a, b) => r.scores[a] - r.scores[b]).slice(0, 3);
      main = `<section class="card set"><p style="margin:0 0 6px">לא זיהיתי על איזה חלק של הכתב השאלה, אז הנה מה שהכי בולט בצילום.${window.StamAI && window.StamAI.on ? ' קלוד יענה על השאלה עצמה למטה.' : ' אפשר לשלוח את השאלה לקלוד בכפתור למטה.'}</p>
        ${weak.map(k => metricHtml(h, r, k)).join('')}</section>`;
    }
    const rl = rulesFor(h, ids);
    const asked = new Set(ids);
    return `<section class="card set" style="border:2px solid var(--accent)">
        <small class="muted">השאלה שלך</small>
        <h2 style="margin:2px 0 0">${h.esc(cur.q)}</h2></section>
      ${main}
      ${window.StamAI ? window.StamAI.block(h, cur, 'q') : ''}
      ${cur.saved
        ? `<section class="card set" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><b style="color:var(--c-green)">${h.icon('check')} נשמר בהתקדמות</b><a href="#/x/q" data-q-progress style="margin-inline-start:auto">לראות את ההתקדמות</a></section>`
        : `<button class="btn" data-q-save style="width:100%;margin:0 0 14px">${h.icon('check')}שמירה להתקדמות</button>`}
      ${rl.length ? `<section class="section"><div class="section__head"><h2>מה כתוב בחומרים</h2></div><div class="list">${rl.map(x => `<a class="item" href="#/t/rules/${h.esc(x.id)}"><span class="item__main"><b>${h.esc(x.title)}</b><small>${h.esc(x.text || '')}</small></span></a>`).join('')}</div></section>` : ''}
      <section class="card set"><h3 style="margin-top:0">הצילום עם הסימונים</h3>
        <img src="${r.image}" data-zoom alt="הצילום עם סימונים" style="width:100%;border-radius:12px;cursor:zoom-in">
        <p class="muted" style="font-size:14px;margin:6px 0 0">לחיצה על התמונה פותחת אותה בגדול. קו טורקיז: קו הגגות · קו כחול: קו המושבים · כתום: אות נמוכה · צהוב: מרווח חריג · סגול: אות רחוקה מ־9 המשבצות · אדום: נראה נוגע.</p></section>
      <section class="card set"><h3 style="margin-top:0">עוד שאלה על אותו צילום</h3>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">${TOPICS.filter(t => !asked.has(t.id)).map(t => `<button class="chip-btn" data-q-ask="${h.esc(t.q)}">${h.esc(t.label)}</button>`).join('')}</div>
        <textarea data-q-text rows="2" placeholder="או כתוב שאלה משלך" style="width:100%;font-size:16px;padding:10px;border-radius:12px;border:1px solid var(--line);font-family:inherit"></textarea>
        <button class="btn" data-q-again style="width:100%;margin-top:8px">${h.icon('search')}לשאול</button></section>
      <button class="btn btn--ghost" data-q-reset style="width:100%">צילום אחר</button>`;
  }

  // מה נשמר בכל נושא: לפי השדה "על מה", שמכיל את שמות הנושאים
  const savedRows = h => [...(h.rows.questions || [])].filter(x => !x._sample)
    .sort((a, b) => String(a.when).localeCompare(String(b.when)) || String(a.created_at || '').localeCompare(String(b.created_at || '')));

  function progressHtml(h) {
    const rows = savedRows(h);
    const T = PT.get(h);
    const penRows = rows.filter(x => num(x.pen_line));
    let pen = '';
    if (penRows.length) {
      const v = penRows.map(x => Number(x.pen_line));
      const first = v[0], last = v[v.length - 1];
      const ch = r1(last - first);
      const toward = T != null && penRows.length > 1 ? (Math.abs(last - T) < Math.abs(first - T) ? 'מתקרב ליעד' : Math.abs(last - T) > Math.abs(first - T) ? 'מתרחק מהיעד' : 'באותו מרחק מהיעד') : '';
      pen = `<div style="padding:10px 0;border-bottom:1px solid var(--line)">
          <div style="display:flex;align-items:center;gap:10px;justify-content:space-between"><span><b>עובי קולמוס בשורה</b><br>
            <span class="muted" style="font-size:15px">${penRows.length > 1 ? `בפעם הראשונה ${n1(first)} · עכשיו ${n1(last)}${ch ? ` (<span dir="ltr">${ch > 0 ? '+' : '−'}${n1(Math.abs(ch))}</span>)` : ' (בלי שינוי)'}${toward ? ` · ${toward}` : ''}` : `נמדד פעם אחת: ${n1(last)}`}</span></span>
            ${spark(v, Math.min(...v), Math.max(...v), T)}</div>
          ${T != null ? `<p style="margin:6px 0 0;font-size:15px">${PT.html(h, last)}</p>` : ''}
          <details style="margin-top:6px"><summary style="cursor:pointer;font-size:15px">כל המדידות (${penRows.length})</summary>
            ${[...penRows].reverse().map(x => `<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid var(--line);font-size:15px"><span>${day(x.when)}${num(x.pen_target) ? ` <span class="muted">(יעד ${n1(Number(x.pen_target))})</span>` : ''}</span><b>${n1(Number(x.pen_line))}</b></div>`).join('')}</details>
        </div>`;
    }
    // שאר הנושאים: הציון לאורך זמן, מהשאלות ששמרת על הנושא
    const others = TOPICS.filter(t => t.keys).map(t => {
      const tr = rows.filter(x => String(x.about || '').split(', ').includes(t.label));
      const k = t.keys.find(k => tr.some(x => num(x[k])));
      if (!k) return '';
      const v = tr.filter(x => num(x[k])).map(x => Number(x[k]));
      const first = v[0], last = v[v.length - 1];
      return `<div style="display:flex;align-items:center;gap:10px;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--line)">
          <span><b>${h.esc(t.label)}</b><br><span class="muted" style="font-size:15px">${v.length > 1 ? `ציון ${first} ← ${last}` : `ציון ${last}`} · ${v.length} ${v.length === 1 ? 'מדידה' : 'מדידות'}</span></span>
          ${v.length > 1 ? spark(v, 0, 100) : `<b style="color:${color(last)}">${last}</b>`}</div>`;
    }).join('');
    if (!pen && !others) return `<section class="card set"><h3 style="margin-top:0">ההתקדמות שלך</h3>
        <p class="muted" style="margin:0 0 10px;font-size:15px">אחרי כל תשובה יש כפתור "שמירה להתקדמות". כאן תראה איך כל נושא משתנה עם הזמן.</p>${PT.input(h)}</section>`;
    return `<section class="card set" id="q-progress"><h3 style="margin-top:0">ההתקדמות שלך</h3>
        ${pen}${others}
        ${penRows.length ? '' : PT.input(h, ';margin-top:10px')}
        <a href="#/t/questions" style="display:inline-block;margin-top:10px;font-size:15px">כל השאלות ששמרתי (${rows.length})</a></section>`;
  }

  async function saveQ(h) {
    const r = qs.res, cur = qs.cur;
    if (!r || !cur || cur.saved || cur.saving) return;
    const ids = cur.topics;
    const keys = new Set();
    for (const id of ids) (BY[id].keys || []).forEach(k => keys.add(k));
    if (!ids.length) Object.keys(A.METRICS).filter(k => has(r.scores[k])).sort((a, b) => r.scores[a] - r.scores[b]).slice(0, 3).forEach(k => keys.add(k));
    const row = { when: iso(), q: cur.q, about: ids.map(id => BY[id].label).join(', ') || 'שאלה כללית', photo: r.image, ai: cur.ai && cur.ai.text ? cur.ai.text : '' };
    for (const k of keys) if (has(r.scores[k])) row[k] = r.scores[k];
    if (ids.includes('touch')) row.touching = r.facts.touching || 0;
    const P = r.facts.pen;
    if (ids.includes('pen') && P) {
      if (P.line != null) row.pen_line = r1(P.line);
      if (P.letter != null) row.pen_letter = r1(P.letter);
      if (P.gap != null) row.pen_gap = r1(P.gap);
      if (PT.get(h) != null) row.pen_target = PT.get(h);
    }
    cur.saving = true;
    try {
      const saved = await h.save('questions', row);
      cur.saved = saved.id; h.render(); h.toast('נשמר בהתקדמות');
    } catch (err) { h.toast(err.message || 'השמירה נכשלה'); }
    cur.saving = false;
  }

  LazyApp.view('q', (params, h) => {
    const pre = params.get('t');
    if (pre && BY[pre] && !qs.res && !qs.q) qs.q = BY[pre].q;
    let body;
    if (qs.busy) body = `<section class="card set" style="text-align:center"><b>בודק בצילום...</b><p class="muted">זה לוקח כמה שניות.</p></section>`;
    else if (qs.res && qs.cur) body = answerHtml(h);
    else {
      const sel = new Set(topicsOf(qs.q));
      body = `<section class="card set">
          <h3 style="margin-top:0">1. מה לבדוק?</h3>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">${TOPICS.map(t => `<button class="chip-btn" data-q-pick="${h.esc(t.q)}" ${sel.has(t.id) ? 'style="background:var(--accent);color:#fff;border-color:var(--accent)"' : ''}>${h.esc(t.label)}</button>`).join('')}</div>
          <textarea data-q-text rows="2" placeholder="או כתוב שאלה משלך. למשל: מה אתה אומר על הגגות כאן?" style="width:100%;font-size:16px;padding:10px;border-radius:12px;border:1px solid var(--line);font-family:inherit">${h.esc(qs.q)}</textarea>
        </section>
        <section class="card set">
          <h3 style="margin-top:0">2. מצלמים</h3>
          <p class="muted" style="margin:0 0 10px;font-size:15px">מלמעלה וישר, מקרוב ובאור טוב. לעובי קולמוס בשורה צריך לפחות שתי שורות בצילום.</p>
          ${qs.err ? `<p style="color:var(--c-red);margin:0 0 10px"><b>${h.esc(qs.err)}</b></p>` : ''}
          ${h.pickPhoto('data-q-file', 'צילום במצלמה')}
        </section>
        ${progressHtml(h)}`;
    }
    return `${h.top('שאלה על צילום', 'מצלמים, שואלים, ומקבלים תשובה על מה ששאלת')}
      ${body}
      <div style="height:90px"></div>`;
  });

  function ask(text) {
    const q = String(text || '').trim() || 'מה אתה אומר על הכתב כאן?';
    qs.cur = { q, topics: topicsOf(q) };
    LazyApp.helpers.render();
    window.scrollTo(0, 0);
  }

  document.addEventListener('input', e => {
    const t = e.target.closest('[data-q-text]');
    if (t && !qs.res) qs.q = t.value;
  });
  document.addEventListener('click', e => {
    const h = LazyApp.helpers;
    const p = e.target.closest('[data-q-pick]');
    if (p) { qs.q = p.dataset.qPick; h.render(); return; }
    const a = e.target.closest('[data-q-ask]');
    if (a) { ask(a.dataset.qAsk); return; }
    if (e.target.closest('[data-q-again]')) { const t = document.querySelector('[data-q-text]'); if (t && t.value.trim()) ask(t.value); else h.toast('כתוב שאלה, או בחר נושא'); return; }
    if (e.target.closest('[data-q-save]')) { saveQ(h); return; }
    if (e.target.closest('[data-q-progress]')) { e.preventDefault(); qs = { q: '', photo: null, busy: false, err: '', res: null, cur: null }; h.render(); setTimeout(() => { const el = document.getElementById('q-progress'); if (el) el.scrollIntoView({ block: 'start' }); }, 30); return; }
    if (e.target.closest('[data-q-reset]')) { qs = { q: qs.cur ? qs.cur.q : '', photo: null, busy: false, err: '', res: null, cur: null }; h.render(); }
  });
  document.addEventListener('change', async e => {
    const pt = e.target.closest('[data-pen-target]');
    if (pt) {
      const h = LazyApp.helpers;
      const raw = String(pt.value || '').trim().replace(',', '.');
      const v = raw === '' ? '' : r1(parseFloat(raw));
      if (v !== '' && !(v >= 3 && v <= 15)) { h.toast('היעד צריך להיות מספר בין 3 ל־15, למשל 6.5'); return; }
      try { await h.saveSettings({ penTarget: v === '' ? '' : String(v) }); h.toast(v === '' ? 'היעד נמחק' : `היעד נשמר: ${n1(v)}`); h.render(); }
      catch (err) { h.toast(err.message || 'השמירה נכשלה'); }
      return;
    }
    const inp = e.target.closest('[data-q-file]');
    if (!inp || !inp.files[0]) return;
    const h = LazyApp.helpers;
    const file = inp.files[0];
    qs.busy = true; qs.err = ''; h.render();
    await new Promise(r => setTimeout(r, 30));
    try {
      qs.photo = await shrink(file);
      qs.res = await A.analyze(file, { single: true, allImages: true });
      qs.busy = false;
      ask(qs.q);
    } catch (err) {
      qs = { ...qs, busy: false, res: null, cur: null, err: err.message || 'המדידה נכשלה' };
      h.render();
    }
  });

  // קלוד עונה על אותה שאלה, עם המדידות שהאפליקציה מצאה
  if (window.StamAI) window.StamAI.register('q', h => {
    const r = qs.res, cur = qs.cur; if (!r || !cur) return null;
    const sc = Object.keys(A.METRICS).filter(k => has(r.scores[k])).map(k => `${A.METRICS[k].label}: ${r.scores[k]}`).join(', ');
    const P = r.facts.pen;
    const pen = P ? `עובי קולמוס (לפי עובי הגגות): ${P.line != null ? `בשורה (מקו גגות לקו גגות) ${n1(P.line)} ע״ק, ` : ''}גובה האות ${n1(P.letter)} ע״ק${P.gap != null ? `, הרווח בין השורות ${n1(P.gap)} ע״ק` : ''}.` : '';
    const T = PT.get(h);
    const goal = T != null ? ` היעד שהסופר הציב לעצמו: ${n1(T)} עובי קולמוס בשורה${P && P.line != null ? ` (נמדד ${n1(P.line)}, הפרש ${n1(Math.abs(r1(P.line) - T))} ${r1(P.line) > T ? 'מעל היעד' : 'מתחת ליעד'})` : ''}. אם השאלה על עובי הקולמוס, התייחס ליעד ואמור מה לשנות כדי להגיע אליו.` : '';
    return { target: cur, images: [qs.photo || r.image],
      done: text => { if (cur.saved && text) { const row = (h.rows.questions || []).find(x => x.id === cur.saved); if (row) h.save('questions', { ...row, ai: text }).catch(() => {}); } },
      prompt: `הסופר צילם את הכתב שלו ושואל: "${cur.q}"
המדידות של האפליקציה בצילום (ציונים מתוך 100): ${sc}. זוהו ${r.facts.lines} שורות ובערך ${r.facts.letters} אותיות.${r.facts.touching ? ` יש ${r.facts.touching} מקומות שנראים נוגעים.` : ''} ${pen}${goal}
עובי קולמוס (ע״ק) הוא רוחב הקו העבה של הקולמוס. "כמה עובי קולמוס בשורה" פירושו כמה פעמים העובי הזה נכנס בגובה השורה, למשל 6 או 6.2 או 7.
תסתכל בעצמך על הצילום וענה בדיוק על השאלה: מה אתה רואה, מה טוב, ומה לתקן ואיך. עד 150 מילים. אם המדידה נראית לך לא נכונה לפי הצילום, אמור את זה.` };
  });

  // היעד גם בהגדרות האפליקציה
  if (LazyApp.settings) LazyApp.settings(h => `<section class="card set"><h3>עובי קולמוס</h3>${PT.input(h)}
    <p class="muted" style="margin:8px 0 0;font-size:14px">היעד מופיע בתשובה על עובי הקולמוס ובבדיקת מזוזה. בירוק כשאתה עד 0.2 מהיעד.</p></section>`);

  // כרטיס בדף הבית
  const homeCard = () => LazyApp.home(h => `<a class="card set" href="#/x/q" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit">
      <span style="font-size:30px">${h.icon('search')}</span>
      <span><b>שאלה על צילום</b><br><span class="muted">מה עם הגגות? המושבים? כמה עובי קולמוס בשורה?</span></span></a>`);
  // אחרי הכרטיסים העיקריים, כדי שהצעד הבא יופיע ראשון
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', homeCard); else homeCard();
})();
