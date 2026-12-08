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
          ${l.chart ? `<img src="${h.esc(l.chart)}" alt="${h.esc(l.letter)} בלוח צורת האותיות" style="width:110px;flex:none;border-radius:12px;border:1px solid var(--line)">` : ''}
          ${l.shape ? `<p style="margin:0;font-size:16px"><b>על 9 המשבצות: </b>${h.esc(l.shape)}</p>` : ''}
        </div>` : ''}
        ${window.StamFixNotes ? window.StamFixNotes(h, l.id) : ''}
        <div class="list">${lr.map(ruleRow).join('')}</div>
        ${logBtn(`letter=${encodeURIComponent(l.id)}&when=${iso}&focus=${encodeURIComponent('צורת אות')}${lr[0] ? '&rule=' + encodeURIComponent(lr[0].id) : ''}`, 'רשמתי תרגול של האות הזו')}
      </section>`;
    };

    const ruleBlock = (r, heading, focus) => r ? `<section class="card set">
        <div class="section__head"><h2>${heading}</h2><a href="#/t/rules/${h.esc(r.id)}">לכלל</a></div>
        <div class="list">${ruleRow(r)}</div>
        ${logBtn(`rule=${encodeURIComponent(r.id)}&when=${iso}&focus=${encodeURIComponent(focus)}`, 'רשמתי תרגול')}
      </section>` : '';

    const empty = !weak.length && !tech && !general;
    return `${h.top('מה לתרגל היום', 'לפי האותיות הכי חלשות שלך והכללים מהחומרים')}
      ${empty ? `<div class="empty"><b>אין כרגע מה לתרגל</b>סמנת את כל הכללים כ"הופנם". כל הכבוד. אפשר לסמן אות כ"צריך עבודה" כדי שתחזור לכאן.</div>` : ''}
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
  const KEYS = ['s_spacing', 's_height', 's_lines', 's_linegap', 's_weight', 's_grid'];
  const has = v => v !== '' && v != null;
  const iso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const color = s => s >= 80 ? 'var(--c-green)' : s >= 60 ? 'var(--c-yellow)' : 'var(--c-red)';
  const bar = (label, s, extra = '') => `<div style="margin:10px 0">
      <div style="display:flex;justify-content:space-between;font-size:15px"><span>${label}</span><b>${s}${extra}</b></div>
      <div style="height:10px;border-radius:99px;background:var(--line);overflow:hidden;margin-top:6px"><div style="height:100%;width:${s}%;background:${color(s)};border-radius:99px"></div></div>
    </div>`;

  function improveList(h, scores, facts, n = 3) {
    const rules = h.rows.rules || [];
    return KEYS.map(k => ({ k, s: scores[k] })).filter(x => has(x.s)).sort((a, b) => a.s - b.s).slice(0, n).filter(x => x.s < 90).map(x => {
      const m = A.METRICS[x.k];
      const rs = m.rules.map(id => rules.find(r => r.id === id)).filter(Boolean);
      return { k: x.k, s: x.s, label: m.label, tip: m.tip(facts), rules: rs };
    });
  }

  function progressHtml(h) {
    const checks = [...(h.rows.checks || [])].filter(c => c.total !== '' && c.total != null).sort((a, b) => String(a.when).localeCompare(String(b.when)) || String(a.created_at).localeCompare(String(b.created_at)));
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
    const r = state.result;
    let body = '';
    if (state.busy) body = `<section class="card set" style="text-align:center"><b>מודד את הכתב...</b><p class="muted">זה לוקח כמה שניות.</p></section>`;
    else if (r) {
      const imp = improveList(h, r.scores, r.facts);
      body = `<section class="card set">
          <div style="display:flex;align-items:baseline;gap:10px"><b style="font-size:48px;line-height:1;color:${color(r.total)}">${r.total}</b><span>ציון כללי מתוך 100</span></div>
          <p class="muted" style="margin:6px 0 0">זיהיתי ${r.facts.lines} שורות ובערך ${r.facts.letters} אותיות.</p>
          ${KEYS.filter(k => has(r.scores[k])).map(k => bar(A.METRICS[k].label, r.scores[k])).join('')}
        </section>
        ${r.facts.touching ? `<section class="card set" style="border:2px solid var(--c-red)"><b>${r.facts.touching} מקומות שנראים כמו אותיות נוגעות</b><p style="margin:6px 0 0">מסומנים באדום על התמונה. זו מדידה של צילום ולא בדיקת כשרות. כדאי להראות למגיה.</p></section>` : ''}
        <section class="section"><div class="section__head"><h2>הכי חשוב לשפר</h2></div>
          ${imp.length ? imp.map((x, i) => `<div class="card set">
            <b style="font-size:18px">${i + 1}. ${x.label} <span style="color:${color(x.s)}">(${x.s})</span></b>
            <a href="#/t/areas/a-${({ s_spacing: 'spacing', s_height: 'height', s_lines: 'lines', s_linegap: 'linegap', s_weight: 'weight', s_grid: 'shape' })[x.k]}" style="font-size:15px;display:inline-block;margin-top:4px">ההתקדמות שלך בתחום הזה</a>
            <p style="margin:6px 0 10px">${h.esc(x.tip)}</p>
            <div class="list">${x.rules.map(rr => `<a class="item" href="#/t/rules/${h.esc(rr.id)}"><span class="item__main"><b>${h.esc(rr.title)}</b><small>${h.esc(rr.text || '')}</small></span></a>`).join('')}</div>
          </div>`).join('') : `<div class="empty"><b>הכל נראה אחיד</b>בכל המדדים יצא ציון 90 ומעלה.</div>`}
        </section>
        <section class="card set"><h3 style="margin-top:0">הצילום עם הסימונים</h3>
          <img src="${r.image}" alt="הצילום עם סימונים" style="width:100%;border-radius:12px">
          <p class="muted" style="font-size:14px;margin:8px 0 0">כתום: אות נמוכה או קצרה מהשורה · צהוב: מרווח צפוף או רחוק מדי · סגול: אות רחוקה מ־9 המשבצות · אדום: נראה נוגע · טורקיז: קו הגגות</p>
        </section>
        <button class="btn" data-check-save style="width:100%">${h.icon('check')}שמירת הבדיקה להתקדמות</button>
        <button class="btn btn--ghost" data-check-reset style="width:100%;margin-top:10px">ביטול</button>`;
    } else {
      body = `<a class="card set" href="#/x/compare" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit"><span style="font-size:30px">${h.icon('file')}</span><span><b>רוצה לבדוק אות אחת מול הלוח?</b><br><span class="muted">השוואה על 9 המשבצות, עם הפערים ומה לתקן</span></span></a>
        <section class="card set">
          <h3 style="margin-top:0">איך מצלמים</h3>
          <p style="margin:0">מלמעלה וישר, באור טוב ובלי צל. כל הכתב בתוך התמונה, והוא ממלא אותה. בפעם הבאה צלם באותו מקום ובאותו אור, כדי שההשוואה תהיה הוגנת.</p>
        </section>
        ${state.error ? `<section class="card set" style="border:2px solid var(--c-red)"><b>${h.esc(state.error)}</b></section>` : ''}
        <label class="btn" style="width:100%;cursor:pointer">${h.icon('camera')}צילום או בחירת תמונה<input type="file" accept="image/*" data-check-file hidden></label>
        <p class="muted" style="font-size:14px;margin:12px 0 0">המדידה נעשית בתוך הטלפון, בלי אינטרנט. היא בודקת אחידות, מרווחים, גובה, ישרות, עובי, ו־9 המשבצות של האותיות הרחבות. היא לא מזהה אותיות ולא בודקת כשרות.</p>`;
    }
    return `${h.top('בדיקת מזוזה', 'מצלמים, ומקבלים מה הכי חשוב לשפר')}
      ${body}
      ${state.busy || r ? '' : progressHtml(h)}
      <div style="height:90px"></div>`;
  });

  document.addEventListener('change', async e => {
    const inp = e.target.closest('[data-check-file]');
    if (!inp || !inp.files[0]) return;
    const h = LazyApp.helpers;
    state = { busy: true, result: null, error: '' }; h.render();
    await new Promise(res => setTimeout(res, 30));
    try { state = { busy: false, result: await A.analyze(inp.files[0]), error: '' }; }
    catch (err) { state = { busy: false, result: null, error: err.message || 'המדידה נכשלה' }; }
    h.render();
  });

  document.addEventListener('click', async e => {
    const h = LazyApp.helpers;
    if (e.target.closest('[data-check-reset]')) { state = { busy: false, result: null, error: '' }; h.render(); return; }
    if (!e.target.closest('[data-check-save]') || !state.result) return;
    const r = state.result;
    const imp = improveList(h, r.scores, r.facts);
    const n = (h.rows.checks || []).length + 1;
    const row = {
      when: iso(), title: `בדיקה ${n}`, total: r.total, ...r.scores, touching: r.facts.touching,
      top1: imp[0] ? imp[0].label : 'הכל אחיד',
      summary: imp.map((x, i) => `${i + 1}. ${x.label} (${x.s}): ${x.tip}`).join('\n'),
      photo: r.image
    };
    try {
      await h.save('checks', row);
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
  let st = { ch: 'ב', file: null, url: '', busy: false, result: null, error: '' };
  const iso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const color = s => s >= 80 ? 'var(--c-green)' : s >= 60 ? 'var(--c-yellow)' : 'var(--c-red)';
  const fixesOf = (h, id) => (h.rows.fixes || []).filter(f => f.letter === id);
  const ignored = (h, id) => new Set(fixesOf(h, id).filter(f => f.kind === 'לא לסמן יותר').map(f => f.about));
  const newFix = (id, about, kind) => `#/t/fixes/new?letter=${encodeURIComponent(id)}&about=${encodeURIComponent(about)}&kind=${encodeURIComponent(kind)}`;
  const audio = f => f.audio ? `<audio controls preload="none" src="${f.audio}" style="width:100%;margin-top:6px"></audio>` : '';

  // התיקונים של האות שמשנים את התיאור שלה. משמש גם במסכים אחרים.
  window.StamFixNotes = (h, id) => {
    const fx = fixesOf(h, id).filter(f => f.kind === 'התיאור לא נכון' || f.about === 'התיאור של האות');
    return fx.length ? fx.map(f => `<div style="margin-top:10px;padding:10px 12px;border-radius:12px;background:color-mix(in srgb, var(--c-orange) 12%, transparent)">
        <b>התיקון שלך${f.about && f.about !== 'התיאור של האות' ? ' (' + h.esc(f.about) + ')' : ''}: </b>${h.esc(f.text || 'יש הסבר בהקלטה')}${audio(f)}</div>`).join('') : '';
  };

  LazyApp.view('compare', (params, h) => {
    const q = params.get('letter');
    if (q) { const ch = q.replace(/^l-/, ''); if (ch !== st.ch && ORDER.includes(ch)) st = { ch, file: null, url: '', busy: false, result: null, error: '' }; }
    const id = 'l-' + st.ch;
    const L = (h.rows.letters || []).find(l => l.id === id) || { letter: st.ch };
    const rules = h.rows.rules || [];
    const picker = `<section class="card set"><h3 style="margin-top:0">איזו אות?</h3>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(44px,1fr));gap:6px">${ORDER.map(c => `<a href="#/x/compare?letter=${encodeURIComponent('l-' + c)}" style="display:flex;align-items:center;justify-content:center;height:46px;border-radius:10px;text-decoration:none;font-size:26px;font-family:'Frank Ruhl Libre','David',serif;${c === st.ch ? 'background:var(--accent);color:#fff' : 'border:1px solid var(--line);color:inherit'}">${c}</a>`).join('')}</div></section>`;
    const desc = `<section class="card set"><div style="display:flex;gap:14px;align-items:flex-start">
        ${L.chart ? `<img src="${h.esc(L.chart)}" alt="${h.esc(st.ch)} בלוח" style="width:96px;flex:none;border-radius:12px;border:1px solid var(--line)">` : ''}
        <div><b style="font-size:18px">${h.esc(L.name || st.ch)} בלוח</b><p style="margin:4px 0 0;font-size:16px">${h.esc(L.shape || '')}</p></div></div>
        ${window.StamFixNotes(h, id)}
        <a href="${newFix(id, 'התיאור של האות', 'התיאור לא נכון')}" class="muted" style="display:inline-block;margin-top:10px;font-size:15px">התיאור לא מדויק? תקן אותי</a></section>`;

    let body = '';
    if (st.busy) body = `<section class="card set" style="text-align:center"><b>מניח את האות שלך על הלוח...</b></section>`;
    else if (st.result) body = resultHtml(h, id, L, rules);
    else if (st.url) body = `<section class="card set"><h3 style="margin-top:0">גע באות ${h.esc(st.ch)} בתמונה</h3>
        <p class="muted" style="margin:0 0 10px">ככה אני יודע איזו אות לקחת, גם אם יש לידה אותיות אחרות.</p>
        <img src="${st.url}" data-cmp-tap alt="הצילום שלך" style="width:100%;border-radius:12px;cursor:crosshair;touch-action:manipulation">
        ${st.error ? `<p style="color:var(--c-red);font-weight:700">${h.esc(st.error)}</p>` : ''}
        <button class="btn btn--ghost" data-cmp-reset style="width:100%;margin-top:10px">צילום אחר</button></section>`;
    else body = `<section class="card set"><h3 style="margin-top:0">איך מצלמים אות</h3>
        <p style="margin:0">מקרוב, מלמעלה וישר, באור טוב. האות צריכה להיות חדה וגדולה בתמונה. אפשר גם צילום של שורה שלמה: אחר כך נוגעים באות.</p></section>
        ${st.error ? `<section class="card set" style="border:2px solid var(--c-red)"><b>${h.esc(st.error)}</b></section>` : ''}
        <label class="btn" style="width:100%;cursor:pointer">${h.icon('camera')}צילום או בחירת תמונה של ${h.esc(st.ch)}<input type="file" accept="image/*" data-cmp-file hidden></label>`;

    return `${h.top('השוואה ללוח', 'האות שלך על 9 המשבצות של הלוח')}
      ${st.result || st.url ? '' : picker}
      ${desc}
      ${body}
      ${st.busy || st.result || st.url ? '' : historyHtml(h, id)}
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

  function resultHtml(h, id, L, rules) {
    const r = st.result;
    const ign = ignored(h, id);
    const shown = r.gaps.filter(g => !ign.has(g.label));
    const hidden = r.gaps.length - shown.length;
    const top = shown.slice(0, 3), rest = shown.slice(3);
    const ruleLink = rr => `<a class="item" href="#/t/rules/${h.esc(rr.id)}"><span class="item__main"><b>${h.esc(rr.title)}</b><small>${h.esc(rr.text || '')}</small></span></a>`;
    const rulesFor = g => (GAP_RULES[g.key] || ['r66']).map(x => rules.find(rr => rr.id === x)).filter(Boolean);
    const img = (src, cap) => `<figure style="margin:0;text-align:center"><img src="${src}" alt="${cap}" style="width:100%;border-radius:10px;border:1px solid var(--line)"><figcaption style="font-size:14px;margin-top:4px"><b>${cap}</b></figcaption></figure>`;
    const letterRules = rules.filter(rr => rr.letter === id || (rr.category === 'מבנה 9 המשבצות' && (rr.title + rr.text).includes(st.ch + '׳'))).slice(0, 4);
    const fx = fixesOf(h, id);
    return `<section class="card set">
        <div style="display:flex;align-items:baseline;gap:10px"><b style="font-size:48px;line-height:1;color:${color(r.match)}">${r.match}%</b><span>התאמה לאות שבלוח</span></div>
        <div style="height:10px;border-radius:99px;background:var(--line);overflow:hidden;margin-top:10px"><div style="height:100%;width:${r.match}%;background:${color(r.match)}"></div></div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:14px;direction:rtl">
          ${img(r.refImg, 'בלוח')}${img(r.userImg, 'שלך')}${img(r.overlayImg, 'ההבדל')}
        </div>
        <p class="muted" style="font-size:14px;margin:8px 0 0">הקווים האדומים הם 9 המשבצות של הלוח. בתמונת ההבדל: שחור = כמו בלוח, <b style="color:#E5484D">אדום</b> = חסר אצלך, <b style="color:#F0A020">כתום</b> = מיותר אצלך.</p>
      </section>
      <section class="section"><div class="section__head"><h2>הכי חשוב לתקן</h2></div>
        ${top.length ? top.map((g, i) => `<div class="card set">
          <b style="font-size:18px">${i + 1}. ${h.esc(g.label)}</b>
          <p style="margin:6px 0 4px">${h.esc(g.text)}</p>
          ${g.tip ? `<p class="muted" style="margin:0 0 8px">${h.esc(g.tip)}</p>` : ''}
          <div class="list">${rulesFor(g).map(ruleLink).join('')}</div>
          ${GAP_AREA[g.key] ? `<a href="#/t/areas/${GAP_AREA[g.key]}" style="display:inline-block;margin-top:8px;font-size:15px">ההתקדמות שלך בתחום הזה</a><br>` : ''}
          <a class="btn btn--ghost btn--sm" href="${newFix(id, g.label, 'לא לסמן יותר')}" style="margin-top:10px">${h.icon('mic')}המערכת טועה כאן? תסביר לי</a>
        </div>`).join('') : `<div class="empty"><b>לא מצאתי פערים משמעותיים</b>האות שלך יושבת על המשבצות כמו בלוח.</div>`}
        ${rest.length ? `<details class="card set"><summary><b>עוד ${rest.length} הבדלים קטנים</b></summary><div class="list" style="margin-top:8px">${rest.map(g => `<div class="item"><span class="item__main"><b>${h.esc(g.label)}</b><small>${h.esc(g.text)}</small></span><a href="${newFix(id, g.label, 'לא לסמן יותר')}" style="font-size:14px;flex:none">טעות?</a></div>`).join('')}</div></details>` : ''}
        ${hidden ? `<p class="muted" style="font-size:14px">${hidden === 1 ? 'הבדל אחד לא מוצג' : hidden + ' הבדלים לא מוצגים'}, כי סימנת שהמערכת טועה בהם.</p>` : ''}
      </section>
      ${letterRules.length ? `<section class="section"><div class="section__head"><h2>הכללים של ${h.esc(st.ch)} מהחומרים</h2></div><div class="list">${letterRules.map(ruleLink).join('')}</div></section>` : ''}
      ${fx.length ? `<section class="section"><div class="section__head"><h2>התיקונים שלך לאות הזו</h2><a href="${newFix(id, 'אחר', 'הערה')}">+ תיקון</a></div>
        ${fx.map(f => `<a class="card set" href="#/t/fixes/${h.esc(f.id)}" style="display:block;text-decoration:none;color:inherit"><b>${h.esc(f.about)}</b> · <span class="muted">${h.esc(f.kind || '')}</span>${f.text ? `<p style="margin:4px 0 0">${h.esc(f.text)}</p>` : ''}${f.audio ? '<p class="muted" style="margin:4px 0 0">יש הקלטה</p>' : ''}</a>`).join('')}</section>` : ''}
      <button class="btn" data-cmp-save style="width:100%">${h.icon('check')}שמירה כתרגול, כדי לראות התקדמות</button>
      <button class="btn btn--ghost" data-cmp-reset style="width:100%;margin-top:10px">צילום אחר של ${h.esc(st.ch)}</button>
      <a class="btn btn--ghost" href="${newFix(id, 'אחר', 'הערה')}" style="width:100%;margin-top:10px">${h.icon('mic')}להקליט הערה על האות</a>`;
  }

  async function run(opt) {
    const h = LazyApp.helpers;
    st.busy = true; st.error = ''; h.render();
    await new Promise(res => setTimeout(res, 30));
    try { st.result = await C.compare(st.file, st.ch, opt); }
    catch (err) { st.error = err.message || 'ההשוואה נכשלה'; }
    st.busy = false; h.render();
  }

  document.addEventListener('change', e => {
    const inp = e.target.closest('[data-cmp-file]');
    if (!inp || !inp.files[0]) return;
    if (st.url) URL.revokeObjectURL(st.url);
    st.file = inp.files[0]; st.url = URL.createObjectURL(st.file); st.result = null; st.error = '';
    LazyApp.helpers.render();
  });

  document.addEventListener('click', async e => {
    const h = LazyApp.helpers;
    const tap = e.target.closest('[data-cmp-tap]');
    if (tap) {
      const b = tap.getBoundingClientRect();
      run({ point: { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height } });
      return;
    }
    if (e.target.closest('[data-cmp-reset]')) { if (st.url) URL.revokeObjectURL(st.url); st = { ch: st.ch, file: null, url: '', busy: false, result: null, error: '' }; h.render(); return; }
    if (e.target.closest('[data-cmp-save]') && st.result) {
      const r = st.result; const id = 'l-' + st.ch; const ign = ignored(h, id);
      const gaps = r.gaps.filter(g => !ign.has(g.label)).slice(0, 3);
      try {
        const F = r.features || {}; const sc = k => F[k] && F[k].ref ? Math.max(0, Math.round(100 - Math.abs(F[k].user - F[k].ref) / F[k].ref * 100)) : '';
        await h.save('practices', { when: iso(), letter: id, focus: 'צורת אות', match: r.match, area: 'דהחתרזךןףץק'.includes(st.ch) ? 'a-legs' : 'a-shape',
          s_roof: sc('roof'), s_base: sc('base'), s_gap: sc('gap'), s_width: sc('width'), s_stroke: sc('stroke'),
          s_sharp: F.sharp ? Math.max(0, Math.round(100 - Math.max(0, F.sharp.user - F.sharp.ref - 0.1) / F.sharp.ref * 100)) : '', s_tagin: F.tagin ? (F.tagin.user ? Math.round(((sc('tagin') || 0) + (F.taghead ? sc('taghead') || 0 : sc('tagin') || 0)) / 2) : 0) : '', feel: r.match >= 80 ? 'הצליח' : r.match >= 60 ? 'בסדר' : 'קשה', photo: r.userImg, notes: gaps.length ? 'מה לתקן: ' + gaps.map((g, i) => `${i + 1}. ${g.text}`).join(' ') : 'בלי פערים משמעותיים מול הלוח.' });
        if (st.url) URL.revokeObjectURL(st.url);
        st = { ch: st.ch, file: null, url: '', busy: false, result: null, error: '' };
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
  const FOCUS = { 'a-spacing': 'מרווחים ואיזון לובן', 'a-linegap': 'מרווחים ואיזון לובן', 'a-height': 'משיכת קווים', 'a-lines': 'משיכת קווים', 'a-weight': 'משקלים ונטיות',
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

  LazyApp.view('areas', (params, h) => {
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
    const measure = A.src === 'check' ? `<a class="btn" href="#/x/check" style="width:100%">${h.icon('camera')}מדידה חדשה: בדיקת מזוזה</a>`
      : A.src === 'cmp' ? `<a class="btn" href="#/x/compare${A.letters ? '?letter=' + encodeURIComponent('l-' + A.letters[0]) : ''}" style="width:100%">${h.icon('camera')}מדידה חדשה: השוואת אות ללוח</a>${A.alsoCheck ? `<a class="btn btn--ghost" href="#/x/check" style="width:100%;margin-top:10px">${h.icon('camera')}מדידה חדשה: בדיקת מזוזה</a>` : ''}`
      : '';
    const selfBtn = `<a class="btn ${A.src === 'self' ? '' : 'btn--ghost'}" href="#/t/practices/new?area=${encodeURIComponent(r.id)}&when=${iso()}&focus=${encodeURIComponent(FOCUS[r.id] || 'צורת אות')}" style="width:100%;margin-top:10px">${h.icon('plus')}רישום תרגול וציון עצמי בתחום הזה</a>`;
    const self = A.src === 'self' || A.withSelf ? [] : selfScores(h, r.id);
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
      ${rr.length ? `<section class="section"><div class="section__head"><h2>הכללים מהחומרים, עם חוות הדעת שלי</h2></div>
        <div class="list">${rr.map(x => `<a class="item" href="#/t/rules/${h.esc(x.id)}"><span class="item__main"><b>${h.esc(x.title)}</b><small>${h.esc(x.text || '')}</small>${x.opinion ? `<small style="display:block;margin-top:6px;color:inherit"><b>חוות דעת: </b>${h.esc(x.opinion)}</small>` : ''}</span></a>`).join('')}</div></section>` : ''}`;
  });
})();
