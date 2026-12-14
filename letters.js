// כל האותיות בצילום, אחת אחת. בתוך הדפדפן, בלי אינטרנט.
// 1. הצילום נקרא ברזולוציה מלאה (עד כ־12 מגה פיקסל), כדי שכל פיקסל של דיו יימדד.
// 2. כל אות נמצאת לבד, יחד עם הרגל והתגין שלה, לפי השורות ומימין לשמאל.
// 3. כל אות מונחת על כל 27 האותיות של הלוח, ואחר כך כל הרצף מיושר מול נוסח המזוזה (713 אותיות).
//    כך גם אות שנכתבה לא טוב מזוהה נכון, לפי המקום שלה במילה.
// 4. כל אות מונחת על 9 המשבצות של האות שלה בלוח, בדיוק של פיקסל אחד, ונמדדת כמו בהשוואה ללוח.
window.StamLetters = (function () {
  'use strict';
  const TEXT = 'שמע ישראל יהוה אלהינו יהוה אחד ואהבת את יהוה אלהיך בכל לבבך ובכל נפשך ובכל מאדך והיו הדברים האלה אשר אנכי מצוך היום על לבבך ושננתם לבניך ודברת בם בשבתך בביתך ובלכתך בדרך ובשכבך ובקומך וקשרתם לאות על ידך והיו לטטפת בין עיניך וכתבתם על מזזות ביתך ובשעריך והיה אם שמע תשמעו אל מצותי אשר אנכי מצוה אתכם היום לאהבה את יהוה אלהיכם ולעבדו בכל לבבכם ובכל נפשכם ונתתי מטר ארצכם בעתו יורה ומלקוש ואספת דגנך ותירשך ויצהרך ונתתי עשב בשדך לבהמתך ואכלת ושבעת השמרו לכם פן יפתה לבבכם וסרתם ועבדתם אלהים אחרים והשתחויתם להם וחרה אף יהוה בכם ועצר את השמים ולא יהיה מטר והאדמה לא תתן את יבולה ואבדתם מהרה מעל הארץ הטבה אשר יהוה נתן לכם ושמתם את דברי אלה על לבבכם ועל נפשכם וקשרתם אתם לאות על ידכם והיו לטוטפת בין עיניכם ולמדתם אתם את בניכם לדבר בם בשבתך בביתך ובלכתך בדרך ובשכבך ובקומך וכתבתם על מזוזות ביתך ובשעריך למען ירבו ימיכם וימי בניכם על האדמה אשר נשבע יהוה לאבתיכם לתת להם כימי השמים על הארץ';
  const WORDS = TEXT.split(' ');
  const SEQ = [], WORD_OF = [];
  WORDS.forEach((w, wi) => { for (const ch of w) { SEQ.push(ch); WORD_OF.push(wi); } });
  const ALL = 'אבגדהוזחטיכךלמםנןסעפףצץקרשת'.split('');
  const DESC = ['ך', 'ן', 'ף', 'ץ', 'ק'];
  const median = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
  const tick = () => new Promise(r => setTimeout(r, 0));
  const C = () => window.StamCompare._i;

  function loadImage(file) {
    return new Promise((res, rej) => { const u = URL.createObjectURL(file); const i = new Image(); i.onload = () => { URL.revokeObjectURL(u); res(i); }; i.onerror = () => rej(new Error('לא הצלחתי לפתוח את התמונה')); i.src = u; });
  }

  function grayOf(img, crop, k) {
    const W = Math.max(1, Math.round(crop.w * k)), H = Math.max(1, Math.round(crop.h * k));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const cx = cv.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(img, crop.x, crop.y, crop.w, crop.h, 0, 0, W, H);
    const d = cx.getImageData(0, 0, W, H).data; const g = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) g[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];
    return { cv, W, H, g };
  }

  // דיו: כהה מהסביבה (ממוצע מקומי) וגם כהה מסף אוטסו. כמו בהשוואה ללוח
  function inkMask(g, W, H, r) {
    const hist = new Float64Array(256); for (let i = 0; i < W * H; i++) hist[g[i]]++;
    let sum = 0; for (let t = 0; t < 256; t++) sum += t * hist[t];
    let sB = 0, wB = 0, best = 0, thr = 128;
    for (let t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; const wF = W * H - wB; if (!wF) break; sB += t * hist[t]; const v = wB * wF * (sB / wB - (sum - sB) / wF) ** 2; if (v > best) { best = v; thr = t; } }
    const W1 = W + 1, ii = new Float64Array(W1 * (H + 1));
    for (let y = 0; y < H; y++) { let row = 0; const o = (y + 1) * W1, p = y * W1; for (let x = 0; x < W; x++) { row += g[y * W + x]; ii[o + x + 1] = ii[p + x + 1] + row; } }
    const m = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) {
      const b = Math.max(0, y - r), e = Math.min(H, y + r + 1);
      for (let x = 0; x < W; x++) {
        const v = g[y * W + x]; if (v >= thr + 10) continue;
        const a = Math.max(0, x - r), c = Math.min(W, x + r + 1);
        const mean = (ii[e * W1 + c] - ii[b * W1 + c] - ii[e * W1 + a] + ii[b * W1 + a]) / ((c - a) * (e - b));
        if (v < mean * 0.62) m[y * W + x] = 1;
      }
    }
    return { m, thr };
  }

  function components(m, W, H, minN) {
    const lab = new Int32Array(W * H); const comps = []; const st = new Int32Array(W * H); let id = 0;
    for (let i = 0; i < W * H; i++) {
      if (!m[i] || lab[i]) continue;
      id++; lab[i] = id; let sp = 0; st[sp++] = i;
      let n = 0, x0 = W, y0 = H, x1 = 0, y1 = 0, sx = 0, sy = 0;
      while (sp) {
        const p = st[--sp], px = p % W, py = (p / W) | 0; n++; sx += px; sy += py;
        if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
        for (let dy = -1; dy <= 1; dy++) { const qy = py + dy; if (qy < 0 || qy >= H) continue; for (let dx = -1; dx <= 1; dx++) { const qx = px + dx; if (qx < 0 || qx >= W) continue; const q = qy * W + qx; if (m[q] && !lab[q]) { lab[q] = id; st[sp++] = q; } } }
      }
      if (n >= minN) comps.push({ id, n, x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1, cx: sx / n, cy: sy / n });
    }
    return { lab, comps };
  }

  // גובה אות טיפוסי, מתוך הרכיבים הגדולים
  function letterHeight(comps) {
    const ns = comps.map(c => c.n).sort((a, b) => a - b); const a90 = ns[Math.floor(ns.length * 0.9)] || 0;
    return median(comps.filter(c => c.n > a90 * 0.25).map(c => c.h));
  }

  // שורות, ובכל שורה האותיות מימין לשמאל. רגל של ה׳ או ק׳, ותגין נפרדים, מצטרפים לאות שלהם
  function units(P) {
    const { W, H, lab, comps } = P;
    const hMed = letterHeight(comps.filter(c => c.w < W * 0.3 && c.h < H * 0.3));
    const letters0 = comps.filter(c => c.h > hMed * 0.45 && c.h < hMed * 2.6 && c.n > hMed * hMed * 0.04 && c.w < W * 0.3);
    const sorted = [...letters0].sort((a, b) => a.cy - b.cy); const lines = [];
    for (const c of sorted) { const L = lines[lines.length - 1]; if (L && Math.abs(c.cy - L.cyAvg) < hMed * 0.55) { L.items.push(c); L.cyAvg = L.items.reduce((s, i) => s + i.cy, 0) / L.items.length; } else lines.push({ items: [c], cyAvg: c.cy }); }
    const bandOf = items => { const reg = items.filter(i => i.h > hMed * 0.75 && i.h < hMed * 1.25); const use = reg.length >= 3 ? reg : items; const top = median(use.map(i => i.y0)), bot = median(use.map(i => i.y1)); return { top, bot, core: Math.max(4, bot - top) }; };
    let bands = lines.filter(L => L.items.length >= 3).map(L => bandOf(L.items)).sort((a, b) => a.top - b.top);
    if (bands.length >= 4) {
      const pitch = median(bands.slice(1).map((b, i) => b.top - bands[i].top)); const blocks = [[bands[0]]];
      for (let i = 1; i < bands.length; i++) { if (bands[i].top - bands[i - 1].top > pitch * 1.8) blocks.push([]); blocks[blocks.length - 1].push(bands[i]); }
      bands = blocks.sort((a, b) => b.length - a.length)[0];
    }
    // שורות שנחפפות (שורה שזוהתה פעמיים) מתאחדות
    bands = bands.filter((b, i) => !bands.some((o, k) => k !== i && o.core > b.core && b.top >= o.top - o.core * 0.3 && b.bot <= o.bot + o.core * 0.3));
    if (!bands.length) return { lines: [], hMed };
    const coreMed = median(bands.map(b => b.core));
    const minN = coreMed * coreMed * 0.006;
    const per = bands.map(() => []);
    for (const c of comps) {
      if (c.n < minN || c.w > coreMed * 4 || c.h > coreMed * 3.2) continue;
      let bi = -1, bo = -1;
      bands.forEach((b, i) => {
        const ov = (Math.min(c.y1, b.bot) - Math.max(c.y0, b.top)) / b.core;
        const near = c.cy >= b.top - b.core * 0.75 && c.cy <= b.bot + b.core * 0.6;
        if (!near) return; const sc = ov > 0 ? ov : ov / 4; if (sc > bo) { bo = sc; bi = i; }
      });
      if (bi >= 0) per[bi].push(c);
    }
    const out = [];
    bands.forEach((b, li) => {
      const cs = per[li]; const core = b.core;
      const isPrim = c => c.y1 > b.top + core * 0.3 && (c.h >= core * 0.28 || c.w >= core * 0.45) && c.n >= core * core * 0.025;
      let prim = cs.filter(isPrim).map(c => ({ comps: [c], x0: c.x0, x1: c.x1, y0: c.y0, y1: c.y1, n: c.n, sx: c.cx * c.n }));
      const minor = cs.filter(c => !isPrim(c));
      // רגל או חלק שבור: יושבים מתחת לגג של אות גדולה יותר, באותו רוחב
      const inkIn = (u, xa, xb, ya, yb) => { const ids = new Set(u.comps.map(c => c.id)); for (let y = Math.max(0, ya | 0); y <= Math.min(H - 1, yb | 0); y++) for (let x = Math.max(0, xa); x <= Math.min(W - 1, xb); x++) if (ids.has(lab[y * W + x])) return true; return false; };
      prim.sort((p, q) => q.n - p.n);
      for (let i = 0; i < prim.length; i++) {
        const a = prim[i]; if (!a) continue;
        for (let k = i + 1; k < prim.length; k++) {
          const s = prim[k]; if (!s) continue;
          const sw = s.x1 - s.x0 + 1, ov = (Math.min(a.x1, s.x1) - Math.max(a.x0, s.x0) + 1) / sw;
          if (ov < 0.7 || s.n > a.n * 0.6) continue;
          if (s.y0 < a.y0 + core * 0.15) continue; // החלק הקטן לא מתחיל מהגג
          if (!inkIn(a, s.x0, s.x1, b.top + core * 0.02, s.y0)) continue; // יש דיו של האות הגדולה מעליו, בתוך השורה
          a.comps.push(...s.comps); a.x0 = Math.min(a.x0, s.x0); a.x1 = Math.max(a.x1, s.x1); a.y0 = Math.min(a.y0, s.y0); a.y1 = Math.max(a.y1, s.y1); a.n += s.n; a.sx += s.sx; prim[k] = null;
        }
      }
      prim = prim.filter(Boolean);
      for (const c of minor) {
        let best = null, bov = 0;
        for (const u of prim) { const ov = (Math.min(u.x1 + core * 0.08, c.x1) - Math.max(u.x0 - core * 0.08, c.x0) + 1) / c.w; if (ov > bov) { bov = ov; best = u; } }
        if (best && bov >= 0.5) { best.comps.push(c); best.x0 = Math.min(best.x0, c.x0); best.x1 = Math.max(best.x1, c.x1); best.y0 = Math.min(best.y0, c.y0); best.y1 = Math.max(best.y1, c.y1); }
      }
      prim.forEach(u => { u.cx = u.sx / u.n; u.line = li; u.core = core; u.band = b; });
      prim.sort((p, q) => q.cx - p.cx);
      out.push(prim);
    });
    return { lines: out, hMed: coreMed };
  }

  // המסכה של אות אחת, בחיתוך קטן סביבה: הדיו שלה, וסף שני באמצע בין הדיו לקלף כדי שהעובי יימדד נכון גם בצילום רך
  function maskOf(P, u) {
    const { W, H, g, m, lab } = P;
    const keep = new Set(u.comps.map(c => c.id));
    const mw = u.x1 - u.x0 + 1, mh = u.y1 - u.y0 + 1;
    const pad = Math.round(Math.max(mw, mh) * 0.08) + 2;
    const ox = Math.max(0, u.x0 - pad), oy = Math.max(0, u.y0 - pad), ex = Math.min(W - 1, u.x1 + pad), ey = Math.min(H - 1, u.y1 + pad);
    const lw = ex - ox + 1, lh = ey - oy + 1;
    const inkV = [], papV = [];
    for (let y = oy; y <= ey; y++) for (let x = ox; x <= ex; x++) { const i = y * W + x; if (keep.has(lab[i])) inkV.push(g[i]); else if (!m[i]) papV.push(g[i]); }
    inkV.sort((p, q) => p - q); papV.sort((p, q) => p - q);
    const ink = inkV[Math.floor(inkV.length * 0.2)] || 0, paper = papV[Math.floor(papV.length * 0.6)] || 255;
    const T2 = ink + 0.5 * (paper - ink);
    const um = new Uint8Array(lw * lh); const st = [];
    for (let y = oy; y <= ey; y++) for (let x = ox; x <= ex; x++) if (keep.has(lab[y * W + x])) { const q = (y - oy) * lw + (x - ox); um[q] = 1; st.push(q); }
    while (st.length) {
      const p = st.pop(), px = p % lw, py = (p / lw) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const qx = px + dx, qy = py + dy; if (qx < 0 || qy < 0 || qx >= lw || qy >= lh) continue;
        const q = qy * lw + qx; if (um[q]) continue;
        const gi = (qy + oy) * W + qx + ox; const lb = lab[gi];
        if (g[gi] < T2 && !(lb && !keep.has(lb))) { um[q] = 1; st.push(q); }
      }
    }
    return { W: lw, H: lh, m: um, ox, oy, box: { x0: u.x0 - ox, y0: u.y0 - oy, x1: u.x1 - ox, y1: u.y1 - oy } };
  }

  // מניחים את האות על האות מהלוח, בקנה מידה ובהזזה נתונים
  function mapInto(R, fr, U2, fu, s, dx, dy, out) {
    out.fill(0);
    const ux = new Int32Array(R.w);
    for (let x = 0; x < R.w; x++) ux[x] = Math.round(fu.x1 + (x - fr.x1 - dx) / s);
    for (let y = 0; y < R.h; y++) {
      const uy = Math.round(fu.top + (y - fr.top - dy) / s); if (uy < 0 || uy >= U2.H) continue;
      const row = uy * U2.W, o = y * R.w;
      for (let x = 0; x < R.w; x++) { const u = ux[x]; if (u >= 0 && u < U2.W && U2.m[row + u]) out[o + x] = 1; }
    }
    return out;
  }
  const iou = (a, b) => { let i = 0, o = 0; for (let k = 0; k < a.length; k++) { const p = a[k], q = b[k]; if (p & q) i++; if (p | q) o++; } return o ? i / o : 0; };

  // הכתב של יענקי שוורץ, אות אות: נלמד מכ־1,800 אותיות בארבעה צילומים שלו.
  // לכל אות: ההתאמה ללוח (מתחתיה כבר מוריד), ולכל מדידה הטווח של יענקי בע״ק (1 ע״ק = 14 פיקסלים בלוח)
  const YN = {"ן":{"v":0.665,"roof":[1.071,1.071],"gap":[0.134,0.277],"width":[1.286,1.286],"stroke":[0.286,0.357]},"ש":{"v":0.687,"roof":[1.143,1.214],"gap":[0.112,0.898],"width":[4,4.071],"stroke":[0.286,0.357]},"ו":{"v":0.786,"roof":[1,1.071],"width":[1.143,1.214],"stroke":[0.357,0.429]},"מ":{"v":0.799,"roof":[1.071,1.071],"base":[1,1.071],"gap":[1.107,1.179],"width":[3.286,3.357],"stroke":[0.357,0.429]},"כ":{"v":0.862,"roof":[1,1.071],"base":[1,1.071],"gap":[1.112,1.184],"width":[2.929,3.286],"stroke":[0.357,0.5]},"ל":{"v":0.811,"roof":[1,1.071],"base":[0.929,1],"gap":[1.081,1.152],"width":[3.143,3.286],"stroke":[0.357,0.5]},"ע":{"v":0.696,"roof":[1,1.143],"width":[2.786,2.857],"stroke":[0.286,0.286]},"א":{"v":0.787,"roof":[1.071,1.143],"base":[1.071,1.143],"gap":[0.571,0.714],"width":[3.143,3.357],"stroke":[0.214,0.286]},"ד":{"v":0.79,"roof":[1,1],"width":[3.071,3.143],"stroke":[0.5,0.571]},"י":{"v":0.788,"roof":[1,1.071],"width":[1.143,1.286],"stroke":[0.214,0.214]},"ה":{"v":0.772,"roof":[1,1],"base":[1,1.143],"gap":[0.976,1.119],"width":[3.143,3.214],"stroke":[0.357,0.429]},"ך":{"v":0.847,"roof":[0.929,1],"width":[2.643,2.786],"stroke":[0.429,0.5]},"נ":{"v":0.749,"roof":[1,1.286],"base":[1,1.071],"gap":[1.052,1.123],"width":[1.714,1.857],"stroke":[0.357,0.429]},"ם":{"v":0.844,"roof":[1.071,1.071],"base":[1,1.071],"gap":[1.096,1.168],"width":[3.286,3.357],"stroke":[0.286,0.429]},"ח":{"v":0.706,"roof":[1,1.071],"gap":[0,0.277],"width":[3.214,3.286],"stroke":[0.429,0.5]},"ת":{"v":0.783,"roof":[1,1],"base":[1.071,1.214],"gap":[0.541,0.612],"width":[3.571,3.714],"stroke":[0.357,0.429]},"ט":{"v":0.729,"roof":[1,1.214],"base":[1,1.071],"gap":[0.991,1.063],"width":[3.357,3.571],"stroke":[0.214,0.357]},"ב":{"v":0.837,"roof":[1,1],"base":[1,1],"gap":[1.119,1.119],"width":[3,3.214],"stroke":[0.286,0.357]},"ר":{"v":0.848,"roof":[0.929,1],"width":[2.929,3],"stroke":[0.429,0.5]},"פ":{"v":0.792,"roof":[1.071,1.143],"base":[1.071,1.143],"gap":[0.563,0.634],"width":[2.571,2.786],"stroke":[0.357,0.5]},"ג":{"v":0.696,"roof":[1.071,1.143],"base":[1,1],"gap":[1.119,1.119],"width":[1.929,1.929],"stroke":[0.429,0.429]},"ס":{"v":0.813,"roof":[1,1],"base":[0.929,1],"gap":[1.041,1.112],"width":[3.071,3.286],"stroke":[0.357,0.429]},"צ":{"v":0.718,"roof":[1.071,1.071],"base":[1,1.071],"gap":[1.101,1.173],"width":[2.786,2.929],"stroke":[0.5,0.5]},"ק":{"v":0.744,"roof":[1,1],"base":[0.929,1],"gap":[1.031,1.103],"width":[3,3.071],"stroke":[0.357,0.5]},"ז":{"v":0.713,"roof":[1,1.786],"width":[1.214,1.5],"stroke":[0.429,0.571]},"ף":{"v":0.79},"ץ":{"v":0.7}};
  const FK = ['roof', 'base', 'gap', 'width', 'stroke'];
  const FL = { shape: 'צורת האות מול הלוח', roof: 'עובי הגג', base: 'עובי המושב', gap: 'גובה החלל', width: 'רוחב האות', stroke: 'עובי הדפנות' };
  const HALF = 0.5 / 14, TOL = 0.15, WV = 0.05, FLOOR = 0.35;
  // ציון מומחה: 100 כשהאות כמו של יענקי בכל הפרטים. כל פרט שחורג מוריד, והפרטים מוכפלים זה בזה
  function expert(ch, v, F) {
    const n = YN[ch] || { v: 0.7 }; const parts = [];
    const sh = Math.max(0, Math.min(1, 1 - (n.v - v) / WV)); let p = Math.max(FLOOR, sh);
    parts.push({ k: 'shape', label: FL.shape, s: Math.round(sh * 100), val: v, lo: n.v });
    for (const f of FK) {
      if (!n[f] || F[f] == null) continue;
      const x = F[f], lo = n[f][0] - HALF, hi = n[f][1] + HALF, d = Math.max(0, lo - x, x - hi);
      const s = Math.max(0, 1 - d / TOL); p *= Math.max(FLOOR, s);
      parts.push({ k: f, label: FL[f], s: Math.round(s * 100), val: x, lo: n[f][0], hi: n[f][1], dir: x < lo ? -1 : x > hi ? 1 : 0 });
    }
    return { score: Math.round(p * 100), parts };
  }

  const ADJ = { roof: ['דק', 'עבה'], base: ['דק', 'עבה'], gap: ['נמוך', 'גבוה'], width: ['צרה', 'רחבה'], stroke: ['דקות', 'עבות'] };
  const SUBJ = { roof: 'הגג', base: 'המושב', gap: 'החלל', width: 'האות', stroke: 'הדפנות' };
  // משפט על פרט אחד: כמה אצלך, כמה אצל יענקי, ובכמה פיקסלים של הלוח
  function describe(pt) {
    const f2 = v => (Math.round(v * 100) / 100).toLocaleString('he-IL');
    if (pt.k === 'shape') return `הצורה רחוקה מהלוח: התאמה של ${Math.round(pt.val * 100)}%, ואצל יענקי לפחות ${Math.round(pt.lo * 100)}%.`;
    const px = Math.max(1, Math.round(Math.max(pt.lo - pt.val, pt.val - pt.hi) * 14));
    return `${SUBJ[pt.k]} ${ADJ[pt.k][pt.dir > 0 ? 1 : 0]} מדי: ${f2(pt.val)} ע״ק, ואצל יענקי ${pt.hi !== pt.lo ? f2(pt.lo) + ' עד ' + f2(pt.hi) : f2(pt.lo)} (${px === 1 ? 'פיקסל אחד' : px + ' פיקסלים'} בלוח).`;
  }
  const FR = {};
  const frOf = ch => FR[ch] || (FR[ch] = C().frame(C().ref(ch).m, C().ref(ch).w, C().ref(ch).h));

  // התאמה מדויקת: קנה מידה בצעדים של 1.5%, והזזה בצעדים של פיקסל אחד
  function alignFine(R, U2, ch, fu) {
    const fr = frOf(ch); if (!fr || !fu) return null;
    const s0 = DESC.includes(ch) ? fr.W / fu.W : fr.H / fu.H;
    const buf = new Uint8Array(R.w * R.h); let best = { v: -1 };
    const tryAt = (s, dx, dy) => { const v = iou(R.m, mapInto(R, fr, U2, fu, s, dx, dy, buf)); if (v > best.v) best = { v, s, dx, dy }; };
    for (const sf of [0.94, 0.97, 1, 1.03, 1.06]) for (let dx = -4; dx <= 4; dx += 2) for (let dy = -4; dy <= 4; dy += 2) tryAt(s0 * sf, dx, dy);
    for (let round = 0; round < 2; round++) {
      const b = best;
      for (const sf of [0.985, 1, 1.015]) for (let dx = b.dx - 1; dx <= b.dx + 1; dx++) for (let dy = b.dy - 1; dy <= b.dy + 1; dy++) tryAt(b.s * sf, dx, dy);
    }
    best.um = mapInto(R, fr, U2, fu, best.s, best.dx, best.dy, new Uint8Array(R.w * R.h));
    return { best, fr, fu };
  }

  // יישור מול נוסח המזוזה: כל אות בצילום מקבלת את המקום שלה בנוסח. אות מיותרת (כתם) או חסרה עולות במחיר
  function alignText(cost, n) {
    const m = SEQ.length, M1 = m + 1, SK = 1, MG = 1.25;
    const D = new Float32Array((n + 1) * M1), B = new Uint8Array((n + 1) * M1);
    for (let i = 1; i <= n; i++) { D[i * M1] = i * SK; B[i * M1] = 2; }
    for (let i = 1; i <= n; i++) {
      const ci = cost[i - 1];
      for (let j = 1; j <= m; j++) {
        let v = D[(i - 1) * M1 + j - 1] + ci[j - 1], b = 1;
        const u = D[(i - 1) * M1 + j] + SK; if (u < v) { v = u; b = 2; }
        const t = D[i * M1 + j - 1] + SK; if (t < v) { v = t; b = 3; }
        if (j >= 2) { const g = D[(i - 1) * M1 + j - 2] + MG; if (g < v) { v = g; b = 4; } }
        D[i * M1 + j] = v; B[i * M1 + j] = b;
      }
    }
    let j = 0; for (let k = 1; k <= m; k++) if (D[n * M1 + k] < D[n * M1 + j]) j = k;
    const lab = new Int32Array(n).fill(-1); let i = n;
    while (i > 0 && j > 0) {
      const b = B[i * M1 + j];
      if (b === 1) { lab[i - 1] = j - 1; i--; j--; } else if (b === 2) i--; else if (b === 3) j--; else { lab[i - 1] = -2; i--; j -= 2; }
    }
    return lab;
  }

  // כל האותיות. onProgress(טקסט, אחוז)
  async function run(file, onProgress) {
    const say = (t, p) => { if (onProgress) onProgress(t, p); };
    const C0 = C();
    say('קורא את הצילום ברזולוציה מלאה', 2); await tick();
    const img = await loadImage(file);
    const crop = window.StamAnalyze && window.StamAnalyze.findParchment ? window.StamAnalyze.findParchment(img) : { x: 0, y: 0, w: img.width, h: img.height };
    // מעבר מהיר כדי לדעת את גודל האותיות, ואז רזולוציה שבה לאות יש כ־90 פיקסלים בגובה
    const k0 = Math.min(1, 1400 / Math.max(crop.w, crop.h));
    const Q = grayOf(img, crop, k0);
    const q = components(inkMask(Q.g, Q.W, Q.H, Math.max(15, Math.round(Math.min(Q.W, Q.H) / 6))).m, Q.W, Q.H, 6);
    const hq = letterHeight(q.comps.filter(c => c.w < Q.W * 0.3 && c.h < Q.H * 0.3)) / k0 || 60;
    const k = Math.min(1, 90 / hq, Math.sqrt(12e6 / (crop.w * crop.h)));
    say('מוצא כל אות בנפרד', 6); await tick();
    const G = grayOf(img, crop, k);
    const hS = hq * k;
    const { m } = inkMask(G.g, G.W, G.H, Math.max(15, Math.round(hS * 2.5)));
    const { lab, comps } = components(m, G.W, G.H, Math.max(4, Math.round(hS * hS * 0.002)));
    const P = { W: G.W, H: G.H, g: G.g, m, lab, comps, cv: G.cv };
    const { lines } = units(P);
    const list = [].concat(...lines);
    if (list.length < 3) throw new Error('לא מצאתי אותיות בצילום');
    // כל אות מול כל 27 האותיות של הלוח
    const iouT = [], masks = [];
    for (let i = 0; i < list.length; i++) {
      const U2 = maskOf(P, list[i]); const fu = C0.frame(U2.m, U2.W, U2.H); masks.push({ U2, fu });
      const row = new Float32Array(ALL.length);
      if (fu && fu.W >= 3 && fu.H >= 3) ALL.forEach((ch, a) => {
        const R = C0.ref(ch), fr = frOf(ch); const s0 = DESC.includes(ch) ? fr.W / fu.W : fr.H / fu.H;
        const asp = (fu.W / fu.H) / (fr.W / fr.H); if (asp < 0.45 || asp > 2.2) return;
        const buf = new Uint8Array(R.w * R.h); let v = 0;
        for (const [dx, dy] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) v = Math.max(v, iou(R.m, mapInto(R, fr, U2, fu, s0, dx, dy, buf)));
        row[a] = v;
      });
      iouT.push(row);
      if (i % 25 === 0) { say(`מזהה אותיות: ${i} מתוך ${list.length}`, 8 + Math.round(i / list.length * 30)); await tick(); }
    }
    const AI = Object.fromEntries(ALL.map((c, i) => [c, i]));
    const cost = iouT.map(row => { const mx = Math.max(...row); const c = new Float32Array(SEQ.length); for (let j = 0; j < SEQ.length; j++) c[j] = Math.min(2, (mx - row[AI[SEQ[j]]]) * 6); return c; });
    say('מיישר מול נוסח המזוזה', 40); await tick();
    const tl = alignText(cost, list.length);
    const diag = []; for (let i = 0; i < list.length; i++) if (tl[i] >= 0) diag.push(cost[i][tl[i]]);
    const meanC = diag.length ? diag.reduce((a, b) => a + b, 0) / diag.length : 9;
    const mezuzah = diag.length >= Math.max(30, list.length * 0.7) && meanC < 0.35;
    // אילו אותיות נבדקות, ואיזו אות כל אחת
    const items = [];
    for (let i = 0; i < list.length; i++) {
      let ch = null, j = -1, sure = false; const row = iouT[i];
      const order = Array.from(row, (v, a) => [v, a]).sort((p, q) => q[0] - p[0]);
      if (mezuzah) {
        if (tl[i] >= 0) {
          j = tl[i]; ch = SEQ[j];
          const c = cost[i][j]; const nb = d => i + d >= 0 && i + d < list.length && tl[i + d] >= 0 && cost[i + d][tl[i + d]] < 0.5;
          sure = c < 0.9 || (nb(-1) && nb(1));
        }
      } else if (order[0][0] >= 0.42 && order[0][0] - order[1][0] >= 0.03) { ch = ALL[order[0][1]]; sure = true; }
      items.push({ i, u: list[i], ch, j, sure, guess: ALL[order[0][1]] });
    }
    // כל אות על 9 המשבצות שלה
    const out = []; const todo = items.filter(x => x.ch && x.sure);
    for (let t = 0; t < todo.length; t++) {
      const it = todo[t]; const { U2, fu } = masks[it.i]; const R = C0.ref(it.ch);
      const al = alignFine(R, U2, it.ch, fu); if (!al) continue;
      const F = C0.features(R.m, al.best.um, R, it.ch), Z = C0.zones(R.m, al.best.um, R), gaps = C0.gapsFrom(F, Z, it.ch);
      const u = it.u; const Fu = {}; FK.forEach(f => { if (F[f]) Fu[f] = F[f].user; });
      const ex = expert(it.ch, al.best.v, Fu);
      out.push({ ch: it.ch, j: it.j, word: it.j >= 0 ? WORDS[WORD_OF[it.j]] : '', line: u.line + 1, box: [u.x0, u.y0, u.x1, u.y1], v: al.best.v, match: C0.score(al.best.v), score: ex.score, parts: ex.parts, F, Fu, gaps, _a: al, _U: U2 });
      if (t % 20 === 0) { say(`מניח על 9 המשבצות: ${t} מתוך ${todo.length}`, 42 + Math.round(t / todo.length * 55)); await tick(); }
    }
    const merged = items.filter(x => x.j === -2).length;
    const byLetter = {};
    for (const x of out) (byLetter[x.ch] = byLetter[x.ch] || []).push(x);
    const avg = a => a.length ? Math.round(a.reduce((s, x) => s + x, 0) / a.length) : null;
    // לכל אות: החציון של כל המופעים שלה בדף, מול הטווח של יענקי. כך אות אחת שיצאה עקומה לא קובעת הכל
    const letters = ALL.filter(ch => byLetter[ch]).map(ch => {
      const xs = byLetter[ch].sort((a, b) => a.score - b.score || a.v - b.v);
      const Fm = {}; FK.forEach(f => { const a = xs.map(x => x.Fu[f]).filter(v => v != null); if (a.length) Fm[f] = median(a); });
      const ex = expert(ch, median(xs.map(x => x.v)), Fm);
      const cnt = {}; xs.forEach(x => x.gaps.forEach(g => { cnt[g.label] = (cnt[g.label] || 0) + 1; }));
      const common = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([label, n]) => ({ label, n }));
      return { ch, n: xs.length, score: ex.score, parts: ex.parts, match: avg(xs.map(x => x.match)), list: xs, common };
    });
    const tot = letters.reduce((a, l) => a + l.n, 0);
    say('מסיים', 99); await tick();
    const res = { mezuzah, units: list.length, found: out.length, expected: mezuzah ? SEQ.length : null, merged, lines: lines.length, match: avg(out.map(x => x.match)), score: tot ? Math.round(letters.reduce((a, l) => a + l.score * l.n, 0) / tot) : null, small: median(out.map(x => x.box[3] - x.box[1])) < 38, letters, all: out, P, k, crop };
    res.overview = overview(res);
    return res;
  }

  // תמונה של כל הדף, וכל אות במסגרת בצבע של הציון שלה מול יענקי
  function overview(res) {
    const { P } = res; const z = Math.min(1, 1500 / Math.max(P.W, P.H));
    const c = document.createElement('canvas'); c.width = Math.round(P.W * z); c.height = Math.round(P.H * z);
    const x = c.getContext('2d'); x.drawImage(P.cv, 0, 0, c.width, c.height);
    x.lineWidth = Math.max(1.5, c.width / 700);
    for (const it of res.all) {
      const [x0, y0, x1, y1] = it.box; x.strokeStyle = it.score >= 80 ? '#2B8A3E' : it.score >= 50 ? '#E8A400' : '#E03131';
      x.strokeRect(x0 * z - 1, y0 * z - 1, (x1 - x0) * z + 2, (y1 - y0) * z + 2);
    }
    return c.toDataURL('image/jpeg', 0.85);
  }

  // תמונות של אות אחת (כמו בהשוואה ללוח): החיתוך מהצילום, הלוח, שלך על המשבצות, וההבדל
  function render(res, it) {
    if (it._img) return it._img;
    const U = it._U; const cv = document.createElement('canvas'); cv.width = U.W; cv.height = U.H;
    cv.getContext('2d').drawImage(res.P.cv, U.ox, U.oy, U.W, U.H, 0, 0, U.W, U.H);
    // הסביבה של האות בצילום (חצי אות לכל צד) לחיתוך "בצילום שלך"
    const R = C().ref(it.ch);
    const r = C().finish(R, { ...U, canvas: cv }, it.ch, it._a, null);
    it._img = r; return r;
  }

  // חיתוך קטן מהצילום, לרשימות
  function thumb(res, it, hgt = 64) {
    if (it._th) return it._th;
    const [x0, y0, x1, y1] = it.box; const pad = Math.round((y1 - y0) * 0.15);
    const sx = Math.max(0, x0 - pad), sy = Math.max(0, y0 - pad), sw = Math.min(res.P.W, x1 + pad) - sx, sh = Math.min(res.P.H, y1 + pad) - sy;
    const c = document.createElement('canvas'); const kk = hgt * 2 / sh; c.width = Math.max(1, Math.round(sw * kk)); c.height = hgt * 2;
    c.getContext('2d').drawImage(res.P.cv, sx, sy, sw, sh, 0, 0, c.width, c.height);
    return (it._th = c.toDataURL('image/jpeg', 0.85));
  }

  return { run, render, thumb, expert, describe, TEXT, SEQ, WORDS, FL };
})();
