// השוואת אות אחת ללוח צורת האותיות. הכל בתוך הדפדפן, בלי אינטרנט.
// האות שלך מונחת מעל האות מהלוח, על אותן 9 משבצות, ונמדדים: עובי הגג, עובי המושב, גובה החלל,
// רוחב האות, עובי הקווים, אורך הירידה, ואיפה חסר או מיותר דיו בכל משבצת.
window.StamCompare = (function () {
  const U = 14; // נקודות לע״ק אחד במסכות של הלוח
  const DESC = ['ך', 'ן', 'ף', 'ץ', 'ק'];
  const TAGIN = 'גזטנןעצץש'; // שעטנ״ז ג״ץ
  const SHARP = 'דהחרזוךןףץק'; // אותיות עם ירך שנגמרת בחוד
  const refCache = {};

  function ref(ch) {
    if (refCache[ch]) return refCache[ch];
    const r = window.STAM_REF[ch]; if (!r) return null;
    const bin = atob(r.b); const m = new Uint8Array(r.w * r.h);
    for (let i = 0; i < m.length; i++) m[i] = (bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
    return (refCache[ch] = { w: r.w, h: r.h, X: r.X, Y: r.Y, m });
  }

  // תיבה, ראש הגוף (בלי תגין וצוואר) וקצה ימין
  function frame(m, w, h, Y0hint) {
    let x0 = w, x1 = -1, y0 = h, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    const need = (x1 - x0 + 1) * 0.35;
    let top = y0;
    for (; top < y1; top++) { let n = 0; for (let x = x0; x <= x1; x++) n += m[top * w + x]; if (n >= need) break; }
    let bx0 = w, bx1 = -1;
    for (let y = top; y <= y1; y++) for (let x = x0; x <= x1; x++) if (m[y * w + x]) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; }
    return { x0: bx0, x1: bx1, top, bottom: y1, W: bx1 - bx0 + 1, H: y1 - top + 1 };
  }

  function loadImage(file) {
    return new Promise((res, rej) => { const u = URL.createObjectURL(file); const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('לא הצלחתי לפתוח את התמונה')); i.src = u; });
  }

  // מכינים את הצילום פעם אחת: גווני אפור, דיו, וכל הכתמים (אותיות) שבו
  function prep(img) {
    const k = Math.min(1, 1200 / Math.max(img.width, img.height));
    const W = Math.round(img.width * k), H = Math.round(img.height * k);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, W, H);
    const d = cx.getImageData(0, 0, W, H).data;
    const g = new Float32Array(W * H); const hist = new Array(256).fill(0);
    for (let i = 0; i < W * H; i++) { const v = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]; g[i] = v; hist[v | 0]++; }
    // אוטסו
    let sum = 0; for (let t = 0; t < 256; t++) sum += t * hist[t];
    let sB = 0, wB = 0, best = 0, thr = 128;
    for (let t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; const wF = W * H - wB; if (!wF) break; sB += t * hist[t]; const v = wB * wF * (sB / wB - (sum - sB) / wF) ** 2; if (v > best) { best = v; thr = t; } }
    // ממוצע מקומי, כדי שצל או אור לא אחיד לא יפריעו
    const ii = new Float64Array((W + 1) * (H + 1));
    for (let y = 0; y < H; y++) { let row = 0; for (let x = 0; x < W; x++) { row += g[y * W + x]; ii[(y + 1) * (W + 1) + x + 1] = ii[y * (W + 1) + x + 1] + row; } }
    const r = Math.max(15, Math.round(Math.min(W, H) / 6));
    const m = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const a = Math.max(0, x - r), b = Math.max(0, y - r), c = Math.min(W, x + r + 1), e = Math.min(H, y + r + 1);
      const mean = (ii[e * (W + 1) + c] - ii[b * (W + 1) + c] - ii[e * (W + 1) + a] + ii[b * (W + 1) + a]) / ((c - a) * (e - b));
      const v = g[y * W + x];
      m[y * W + x] = v < mean * 0.62 && v < thr + 10 ? 1 : 0;
    }
    // רכיבים
    const lab = new Int32Array(W * H); const comps = []; const st = [];
    for (let i = 0; i < W * H; i++) {
      if (!m[i] || lab[i]) continue;
      const id = comps.length + 1; lab[i] = id; st.push(i);
      let n = 0, x0 = W, y0 = H, x1 = 0, y1 = 0, sx = 0, sy = 0;
      while (st.length) {
        const p = st.pop(), px = p % W, py = (p / W) | 0; n++; sx += px; sy += py;
        if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const qx = px + dx, qy = py + dy; if (qx < 0 || qy < 0 || qx >= W || qy >= H) continue;
          const q = qy * W + qx; if (m[q] && !lab[q]) { lab[q] = id; st.push(q); }
        }
      }
      comps.push({ id, n, x0, y0, x1, y1, cx: sx / n, cy: sy / n });
    }
    // סף נמוך, כדי שגם אותיות דקות (ו׳, ז׳, נ׳, י׳) בצילום של דף שלם לא ייזרקו כרעש
    const big = comps.filter(c => c.n > Math.max(25, W * H * 0.00012) && !((c.x1 - c.x0) > W * 0.9 || (c.y1 - c.y0) > H * 0.95));
    return { cv, W, H, g, m, lab, comps, big, thr };
  }

  // מוצאים את האות בצילום: לפי נגיעה, או האות הגדולה שבמרכז
  function extract(img, opt) {
    const P = prep(img); const { W, H, lab, big } = P;
    if (!big.length) throw new Error('לא מצאתי אות בתמונה. צלם אות אחת מקרוב, על רקע בהיר.');
    let main;
    if (opt && opt.point) {
      // האות שנגעת בה: הרכיב שמתחת לאצבע, או הקרוב אליה
      const px = opt.point.x * W, py = opt.point.y * H;
      const dist = c => Math.hypot(Math.max(c.x0 - px, 0, px - c.x1), Math.max(c.y0 - py, 0, py - c.y1));
      const under = lab[Math.round(py) * W + Math.round(px)];
      main = big.find(c => c.id === under) || big.slice().sort((p, q) => dist(p) - dist(q) || q.n - p.n)[0];
    } else {
      const md = Math.hypot(W / 2, H / 2);
      big.forEach(c => { c.score = c.n * Math.pow(1 - Math.hypot(c.cx - W / 2, c.cy - H / 2) / md, 2); });
      main = big.slice().sort((a, b) => b.score - a.score)[0];
    }
    return maskFor(P, main);
  }

  // המסכה של אות אחת: הכתם שלה, יחד עם הרגל והתגין שלה
  function maskFor(P, main) {
    const { cv, W, H, g, m, lab, comps } = P;
    const mh = main.y1 - main.y0 + 1, mw = main.x1 - main.x0 + 1;
    const keep = new Set([main.id]);
    // חלקים של אותה אות (רגל של ה׳ או ק׳, תגין): רק מה שיושב בתוך רוחב האות, לא חתיכות של שכנות
    for (const c of comps) {
      if (c === main || c.n < main.n * 0.004) continue;
      const cw = c.x1 - c.x0 + 1;
      const ov = Math.max(0, Math.min(c.x1, main.x1 + mw * 0.06) - Math.max(c.x0, main.x0 - mw * 0.06) + 1) / cw;
      const inX = c.cx >= main.x0 - mw * 0.04 && c.cx <= main.x1 + mw * 0.04 && ov >= 0.75;
      const inY = c.y1 >= main.y0 && c.y0 <= main.y1 - mh * 0.1;
      const tag = c.y1 >= main.y0 - mh * 0.7 && c.y1 <= main.y0 + mh * 0.1 && c.n < main.n * 0.25;
      if (inX && (inY || tag) && c.n < main.n * 1.2) keep.add(c.id);
    }
    // סף שני, בתוך האות בלבד: באמצע בין צבע הדיו לצבע הקלף, כדי שהעובי יימדד נכון גם בצילום מטושטש
    let kx0 = W, ky0 = H, kx1 = 0, ky1 = 0; const inkV = [];
    for (const c of comps) if (keep.has(c.id)) { kx0 = Math.min(kx0, c.x0); ky0 = Math.min(ky0, c.y0); kx1 = Math.max(kx1, c.x1); ky1 = Math.max(ky1, c.y1); }
    for (let i = 0; i < W * H; i++) if (lab[i] && keep.has(lab[i])) inkV.push(g[i]);
    inkV.sort((p, q) => p - q);
    const ink = inkV[Math.floor(inkV.length * 0.2)] || 0;
    const pad = Math.round(Math.max(mw, mh) * 0.08);
    const ex0 = Math.max(0, kx0 - pad), ey0 = Math.max(0, ky0 - pad), ex1 = Math.min(W - 1, kx1 + pad), ey1 = Math.min(H - 1, ky1 + pad);
    const papV = []; for (let y = ey0; y <= ey1; y++) for (let x = ex0; x <= ex1; x++) if (!m[y * W + x]) papV.push(g[y * W + x]);
    papV.sort((p, q) => p - q);
    const paper = papV[Math.floor(papV.length * 0.6)] || 255;
    const T2 = ink + 0.5 * (paper - ink);
    const um = new Uint8Array(W * H); const st2 = [];
    for (let i = 0; i < W * H; i++) if (lab[i] && keep.has(lab[i])) { um[i] = 1; st2.push(i); }
    while (st2.length) {
      const p = st2.pop(), px = p % W, py = (p / W) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const qx = px + dx, qy = py + dy; if (qx < ex0 || qy < ey0 || qx > ex1 || qy > ey1) continue;
        const q = qy * W + qx; if (!um[q] && g[q] < T2 && !(lab[q] && !keep.has(lab[q]))) { um[q] = 1; st2.push(q); }
      }
    }
    return { canvas: cv, W, H, m: um, box: { x0: kx0, y0: ky0, x1: kx1, y1: ky1 } };
  }

  // מדידות על מסכה במסגרת של הלוח
  function measure(m, R) {
    const { w, h, X, Y } = R; const at = (x, y) => (x >= 0 && y >= 0 && x < w && y < h) ? m[(y | 0) * w + (x | 0)] : 0;
    const runV = (x, y) => { if (!at(x, y)) return null; let a = y, b = y; while (at(x, a - 1)) a--; while (at(x, b + 1)) b++; return [a, b]; };
    const near = (x, y, lim) => { for (let d = 0; d <= lim; d++) { if (at(x, y - d)) return y - d; if (at(x, y + d)) return y + d; } return null; };
    return { at, runV, near };
  }

  function features(refM, userM, R, ch) {
    const { w, X, Y } = R;
    const A = measure(refM, R), B = measure(userM, R);
    const out = {};
    const midTop = (Y[0] + Y[1]) / 2, midBot = (Y[2] + Y[3]) / 2;
    const cols = []; for (let x = Math.ceil(X[0]); x <= Math.floor(X[3]); x++) cols.push(x);
    const med = a => { if (!a.length) return null; const s = [...a].sort((p, q) => p - q); return s[s.length >> 1]; };
    const thick = (M, x, y, lim) => { const yy = M.near(x, y, lim); if (yy == null) return 0; const r = M.runV(x, yy); return r[1] - r[0] + 1; };
    // גג
    const roofCols = cols.filter(x => { const r = A.runV(x, midTop); return r && r[1] - r[0] + 1 >= (Y[1] - Y[0]) * 0.7; });
    if (roofCols.length >= U) out.roof = { ref: med(roofCols.map(x => thick(A, x, midTop, 0))) / U, user: med(roofCols.map(x => thick(B, x, midTop, (Y[1] - Y[0]) * 0.6))) / U };
    // מושב
    const baseCols = cols.filter(x => { const r = A.runV(x, midBot); return r && r[1] - r[0] + 1 >= (Y[3] - Y[2]) * 0.7; });
    if (baseCols.length >= U) out.base = { ref: med(baseCols.map(x => thick(A, x, midBot, 0))) / U, user: med(baseCols.map(x => thick(B, x, midBot, (Y[3] - Y[2]) * 0.6))) / U };
    // חלל: בין הגג למושב
    const both = roofCols.filter(x => baseCols.includes(x));
    if (both.length >= U * 0.5) {
      const gapOf = (M, x, lim) => { const t = M.near(x, midTop, lim), b = M.near(x, midBot, lim); if (t == null || b == null) return null; const r1 = M.runV(x, t), r2 = M.runV(x, b); if (r1[0] === r2[0]) return 0; return Math.max(0, r2[0] - r1[1] - 1); };
      const gr = both.map(x => gapOf(A, x, 0)).filter(v => v != null), gu = both.map(x => gapOf(B, x, U)).filter(v => v != null);
      if (gr.length && gu.length) out.gap = { ref: med(gr) / U, user: med(gu) / U };
    }
    // רוחב
    const widthOf = M => { let a = 1e9, b = -1; for (let y = Math.ceil(Y[0]); y <= Math.floor(Y[3]); y++) for (let x = 0; x < w; x++) if (M.at(x, y)) { if (x < a) a = x; if (x > b) b = x; } return b < 0 ? 0 : (b - a + 1) / U; };
    out.width = { ref: widthOf(A), user: widthOf(B) };
    // עובי קווים מאונכים בחלל
    const strokes = M => { const runs = []; for (let y = Math.ceil(Y[1] + 2); y <= Math.floor(Y[2] - 2); y++) { let s = -1; for (let x = 0; x <= w; x++) { const v = x < w && M.at(x, y); if (v && s < 0) s = x; if (!v && s >= 0) { const L = x - s; if (L < U * 1.2) runs.push(L); s = -1; } } } return med(runs); };
    const sr = strokes(A), su = strokes(B);
    if (sr && su) out.stroke = { ref: sr / U, user: su / U };
    // ירידה מתחת לשורה
    const lowest = M => { for (let y = R.h - 1; y > Y[3]; y--) for (let x = 0; x < w; x++) if (M.at(x, y)) return (y - Y[3]) / U; return 0; };
    const dr = lowest(A);
    if (dr > 0.5) out.desc = { ref: dr, user: lowest(B) };
    // תגין: גובה מעל ראש הגוף, וכמות הדיו בעיגול
    const fr = frame(refM, w, R.h);
    if (TAGIN.includes(ch) && fr) {
      const tag = M => { let top = -1, area = 0; const lim = fr.top - Math.round(U * 0.15);
        for (let y = 0; y < lim; y++) for (let x = Math.floor(X[0] - U); x <= Math.ceil(X[3] + U); x++) if (M.at(x, y)) { if (top < 0) top = y; area++; }
        return { h: top < 0 ? 0 : (fr.top - top) / U, a: area / (U * U) }; };
      const tr = tag(A), tu = tag(B);
      if (tr.h > 0.5) { out.tagin = { ref: tr.h, user: tu.h }; if (tu.h) out.taghead = { ref: tr.a, user: tu.a }; }
    }
    // חדות: רוחב הקצה של הירך (החצי ע״ק האחרון) ביחס לרוחב הירך מעליו. בלוח הקצה צר מאוד
    if (SHARP.includes(ch)) {
      const lowPt = (M, xa, xb) => { for (let y = R.h - 1; y > Y[1]; y--) { const xs = []; for (let x = Math.max(0, xa); x <= Math.min(w - 1, xb); x++) if (M.at(x, y)) xs.push(x); if (xs.length) return { y, x: xs.reduce((p, q) => p + q, 0) / xs.length }; } return null; };
      const runAt = (M, x, y) => { let c = -1; for (let d = 0; d <= U * 0.6; d++) { if (M.at(x + d, y)) { c = x + d; break; } if (M.at(x - d, y)) { c = x - d; break; } } if (c < 0) return 0; let a = c, b = c; while (M.at(a - 1, y)) a--; while (M.at(b + 1, y)) b++; return b - a + 1; };
      const taper = (M, p) => {
        if (!p) return null; const tip = [], body = [];
        for (let y = Math.round(p.y - U * 0.5); y <= Math.round(p.y - U * 0.1); y++) tip.push(runAt(M, p.x, y));
        for (let y = Math.round(p.y - U * 2); y <= Math.round(p.y - U * 1.2); y++) body.push(runAt(M, p.x, y));
        const t = med(tip.filter(v => v > 0)), bd = med(body.filter(v => v > 0));
        return t && bd ? t / bd : null;
      };
      const pr = lowPt(A, Math.floor(X[0] - U), Math.ceil(X[3] + U));
      if (pr) {
        const pu = lowPt(B, Math.floor(pr.x - U), Math.ceil(pr.x + U));
        const a = taper(A, pr), b = taper(B, pu);
        if (a && b) out.sharp = { ref: a, user: b };
      }
    }
    return out;
  }

  const ZR = ['בגג', 'בחלל', 'במושב'], ZC = ['בצד שמאל', 'באמצע', 'בצד ימין'];
  function zones(refM, userM, R) {
    const { w, h, X, Y } = R; const res = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      let miss = 0, extra = 0, area = 0;
      for (let y = Math.ceil(Y[r]); y < Y[r + 1]; y++) for (let x = Math.ceil(X[c]); x < X[c + 1]; x++) { area++; const a = refM[y * w + x], b = userM[y * w + x]; if (a && !b) miss++; if (b && !a) extra++; }
      res.push({ key: ZR[r] + ' ' + ZC[c], label: ZR[r].slice(1) + ', ' + ZC[c].slice(1), miss: miss / area, extra: extra / area });
    }
    // מחוץ למשבצות: למעלה (בלי תגין) ולמטה
    const band = (ya, yb) => { let miss = 0, extra = 0; for (let y = Math.max(0, Math.ceil(ya)); y < Math.min(h, yb); y++) for (let x = Math.ceil(X[0] - U); x < X[3] + U; x++) { if (x < 0 || x >= w) continue; const a = refM[y * w + x], b = userM[y * w + x]; if (a && !b) miss++; if (b && !a) extra++; } return { miss: miss / (U * U * 3), extra: extra / (U * U * 3) }; };
    res.push({ key: 'מתחת לשורה', label: 'מתחת לשורה', ...band(Y[3] + 1, h) });
    return res;
  }

  const f1 = v => (Math.round(v * 10) / 10).toLocaleString('he-IL');
  const LABELS = { roof: 'עובי הגג', base: 'עובי המושב', gap: 'גובה החלל', width: 'רוחב האות', stroke: 'עובי הקווים', desc: 'אורך הירידה', sharp: 'חדות סוף הירך', tagin: 'גובה התגין', taghead: 'גודל עיגול התגין' };
  // ל׳ (הצוואר עולה מעל השורה), א׳ (הרגליים יוצאות מעט מהמשבצות), ע׳ וק׳ (הרגל יורדת מתחת לשורה):
  // חריגה רגילה שלהן לא נחשבת טעות, רק חריגה מוגזמת. בב׳ כן מעירים על כל חריגה
  const OVER = {
    'ל': { width: 0.7, zoneExtra: 0.65, zones: ['בגג בצד ימין', 'בגג באמצע', 'בגג בצד שמאל', 'בחלל בצד ימין'] },
    'א': { width: 0.7, zoneExtra: 0.65, zones: ['בגג בצד ימין', 'בגג בצד שמאל', 'במושב בצד ימין', 'במושב בצד שמאל', 'מתחת לשורה'] },
    'ע': { width: 0.6, desc: 1, zoneExtra: 0.65, zones: ['מתחת לשורה', 'במושב בצד שמאל', 'במושב באמצע'] },
    'ק': { desc: 1, zoneExtra: 0.65, zones: ['מתחת לשורה', 'במושב בצד שמאל'] }
  };
  function gapsFrom(F, Z, ch) {
    const g = [];
    const ov = OVER[ch] || {};
    const add = (key, sev, text, tip) => { if (sev > 0) g.push({ key, label: LABELS[key] || key, sev, text, tip }); };
    if (F.roof) { const d = F.roof.user - F.roof.ref; if (Math.abs(d) >= 0.3) add('roof', Math.abs(d) / 0.5, `הגג ${d > 0 ? 'עבה' : 'דק'} מדי: ${f1(F.roof.user)} ע״ק, ובלוח ${f1(F.roof.ref)}.`, 'הגג צריך להיות בעובי ע״ק אחד, בדיוק השורה העליונה.'); }
    if (F.base) { const d = F.base.user - F.base.ref; if (Math.abs(d) >= 0.3) add('base', Math.abs(d) / 0.5, `המושב ${d > 0 ? 'עבה' : 'דק'} מדי: ${f1(F.base.user)} ע״ק, ובלוח ${f1(F.base.ref)}.`, 'המושב צריך להיות בעובי ע״ק אחד, בדיוק השורה התחתונה.'); }
    if (F.gap) { const d = F.gap.user - F.gap.ref; if (Math.abs(d) >= 0.3) add('gap', Math.abs(d) / 0.5, `החלל ${d > 0 ? 'גבוה' : 'נמוך'} מדי: ${f1(F.gap.user)} ע״ק, ובלוח ${f1(F.gap.ref)}.`, 'בלוח החלל מעט יותר מע״ק אחד.'); }
    if (F.width) { const d = F.width.user - F.width.ref; if (Math.abs(d) >= (d > 0 && ov.width ? ov.width : 0.25)) add('width', Math.abs(d) / 0.6, `האות ${d > 0 ? 'רחבה' : 'צרה'} מדי: ${f1(F.width.user)} ע״ק, ובלוח ${f1(F.width.ref)}.`, d > 0 ? 'רוחב מוגזם פותח חללים גדולים בתוך האות.' : ''); }
    if (F.stroke) { const d = F.stroke.user - F.stroke.ref; if (Math.abs(d) >= 0.1 && Math.abs(d) / F.stroke.ref >= 0.3) add('stroke', Math.abs(d) / F.stroke.ref, `הקווים המאונכים ${d > 0 ? 'עבים' : 'דקים'} מדי: ${f1(F.stroke.user)} ע״ק, ובלוח ${f1(F.stroke.ref)}.`, 'בלוח הדפנות והקווים המאונכים דקים, כרבע עד שליש ע״ק.'); }
    if (F.desc) { const d = F.desc.user - F.desc.ref; if (Math.abs(d) >= (d > 0 && ov.desc ? ov.desc : 0.4)) add('desc', Math.abs(d) / 1, `הירידה ${d > 0 ? 'ארוכה' : 'קצרה'} מדי: ${f1(F.desc.user)} ע״ק מתחת לקו, ובלוח ${f1(F.desc.ref)}.`, ''); }
    if (F.sharp) { const d = F.sharp.user - F.sharp.ref; if (d >= 0.15 && F.sharp.user >= F.sharp.ref * 1.4) add('sharp', d / 0.4, `סוף הירך לא חד: הקצה ברוחב ${Math.round(F.sharp.user * 100)}% מהירך, ובלוח ${Math.round(F.sharp.ref * 100)}%.`, 'הירך צריכה להיגמר בחוד. בסוף הקו עוצרים, ומגלגלים את הקולמוס כך שרק הפינה שלו נוגעת.'); }
    if (F.tagin) {
      if (!F.tagin.user) add('tagin', 1.2, 'לא מצאתי תגין על האות. בלוח יש לה תגין.', 'אם יש תגין בצילום, צלם מקרוב יותר. תגין דקים מאוד לפעמים נעלמים בצילום.');
      else { const d = F.tagin.user - F.tagin.ref; if (Math.abs(d) >= 0.3) add('tagin', Math.abs(d) / 0.6, `התגין ${d > 0 ? 'גבוהים' : 'נמוכים'} מדי: ${f1(F.tagin.user)} ע״ק מעל הגג, ובלוח ${f1(F.tagin.ref)}.`, 'התגין בגובה אחיד, כע״ק מעל הגג.'); }
    }
    if (F.taghead) { const d = F.taghead.user - F.taghead.ref; if (d > 0 && d / F.taghead.ref >= 0.35) add('taghead', d / F.taghead.ref, `עיגול התגין גדול מדי: יש בו פי ${f1(F.taghead.user / F.taghead.ref)} דיו מבלוח.`, 'העיגול שבראש התג קטן וחד. קיבלת על זה הערה אישית.'); }
    for (const z of Z) {
      if (z.miss >= 0.3 && z.miss >= z.extra) g.push({ key: z.key, label: z.label, sev: z.miss * 0.9, text: `חסר דיו ${z.key}: בלוח יש כאן דיו, ואצלך לא.`, tip: '' });
      else if (z.extra >= (ov.zones && ov.zones.includes(z.key) ? ov.zoneExtra : 0.3)) g.push({ key: z.key, label: z.label, sev: z.extra * 0.9, text: `יש דיו מיותר ${z.key}: בלוח המקום הזה ריק.`, tip: '' });
    }
    return g.sort((a, b) => b.sev - a.sev);
  }

  // מניחים את האות מהצילום על האות מהלוח, ומחפשים את המיקום והגודל שבהם הן הכי חופפות
  function align(R, U2, ch, coarse) {
    const fr = frame(R.m, R.w, R.h), fu = frame(U2.m, U2.W, U2.H);
    if (!fr || !fu) return null;
    const s0 = DESC.includes(ch) ? fr.W / fu.W : fr.H / fu.H;
    const mapped = (s, dx, dy) => {
      const out = new Uint8Array(R.w * R.h);
      for (let y = 0; y < R.h; y++) { const uy = Math.round(fu.top + (y - fr.top - dy) / s); if (uy < 0 || uy >= U2.H) continue; for (let x = 0; x < R.w; x++) { const ux = Math.round(fu.x1 + (x - fr.x1 - dx) / s); if (ux >= 0 && ux < U2.W && U2.m[uy * U2.W + ux]) out[y * R.w + x] = 1; } }
      return out;
    };
    const iou = um => { let a = 0, o = 0; for (let i = 0; i < um.length; i++) { const p = R.m[i], q = um[i]; if (p && q) a++; if (p || q) o++; } return o ? a / o : 0; };
    let best = { v: -1 };
    if (coarse) { for (let dx = -4; dx <= 4; dx += 4) for (let dy = -4; dy <= 4; dy += 4) { const um = mapped(s0, dx, dy); const v = iou(um); if (v > best.v) best = { v, s: s0, dx, dy, um }; } return { best, fr, fu }; }
    for (const sf of [0.96, 1, 1.04]) for (let dx = -4; dx <= 4; dx += 2) for (let dy = -4; dy <= 4; dy += 2) { const um = mapped(s0 * sf, dx, dy); const v = iou(um); if (v > best.v) best = { v, s: s0 * sf, dx, dy, um }; }
    for (let dx = best.dx - 1; dx <= best.dx + 1; dx++) for (let dy = best.dy - 1; dy <= best.dy + 1; dy++) { const um = mapped(best.s, dx, dy); const v = iou(um); if (v > best.v) best = { v, s: best.s, dx, dy, um }; }
    return { best, fr, fu };
  }

  async function compare(file, ch, opt) {
    const R = ref(ch); if (!R) throw new Error('אין לי את האות הזו בלוח');
    const img = await loadImage(file);
    const U2 = extract(img, opt);
    const al = align(R, U2, ch);
    if (!al) throw new Error('לא מצאתי אות בתמונה');
    return finish(R, U2, ch, al, img);
  }

  // מוצאים לבד את האות הכי מתאימה בצילום: כל כתם בגודל של אות נבדק מול כל אחת מהאותיות האפשריות
  async function autoCompare(file, letters) {
    const img = await loadImage(file);
    const P = prep(img);
    if (!P.big.length) throw new Error('לא מצאתי אותיות בתמונה. צלם מקרוב, באור טוב.');
    const hs = P.big.map(c => c.y1 - c.y0 + 1).sort((a, b) => a - b), ns = P.big.map(c => c.n).sort((a, b) => a - b);
    const hMed = hs[Math.floor(hs.length * 0.6)], nMed = ns[Math.floor(ns.length * 0.5)];
    const cands = P.big.filter(c => { const h = c.y1 - c.y0 + 1; return h > hMed * 0.45 && h < hMed * 3 && c.n > nMed * 0.2; })
      .sort((a, b) => b.n - a.n).slice(0, 40);
    const set = [...new Set(letters)].filter(ch => ref(ch));
    const tries = [];
    for (const c of cands) {
      const U2 = maskFor(P, c); const fu = frame(U2.m, U2.W, U2.H); if (!fu || fu.W < 6 || fu.H < 6) continue;
      for (const ch of set) {
        const R = ref(ch); const fr = frame(R.m, R.w, R.h);
        const asp = (fu.W / fu.H) / (fr.W / fr.H); if (asp < 0.6 || asp > 1.65) continue;
        const al = align(R, U2, ch, true); if (al) tries.push({ c, ch, v: al.best.v, U2 });
      }
    }
    // כשמחפשים אות אחת: כתם שאות אחרת מתאימה לו יותר הוא כנראה אות אחרת (למשל צ׳ כשמחפשים ג׳), אז מדלגים עליו
    if (set.length === 1 && tries.length) {
      const ALL = 'אבגדהוזחטיכךלמםנןסעפףצץקרשת'.split('').filter(ch => ch !== set[0] && ref(ch));
      const ok = tries.filter(t => {
        const fu = frame(t.U2.m, t.U2.W, t.U2.H);
        for (const ch of ALL) {
          const R = ref(ch); const fr = frame(R.m, R.w, R.h);
          const asp = (fu.W / fu.H) / (fr.W / fr.H); if (asp < 0.6 || asp > 1.65) continue;
          const al = align(R, t.U2, ch, true); if (al && al.best.v > t.v + 0.03) return false;
        }
        return true;
      });
      if (ok.length) tries.splice(0, tries.length, ...ok);
    }
    if (!tries.length) throw new Error(set.length === 1 ? `לא מצאתי ${set[0]} בתמונה. צלם אותה מקרוב, או גע בה בעצמך.` : 'לא מצאתי בתמונה אף אחת מהאותיות של התחום הזה. צלם מקרוב יותר.');
    tries.sort((a, b) => b.v - a.v);
    // ארבעת הכתמים השונים הכי טובים, כל אחד עם האות שהכי מתאימה לו
    const top = [], used = new Set();
    for (const t of tries) { if (used.has(t.c.id)) continue; used.add(t.c.id); top.push(t); if (top.length >= 4) break; }
    const results = top.map(t => { const R = ref(t.ch); const al = align(R, t.U2, t.ch); return finish(R, t.U2, t.ch, al, img); }).sort((a, b) => b.raw - a.raw);
    return { results, found: tries.length, crowd: P.big.length, hMed: hMed / (P.scale || 1) };
  }

  // ציון ההתאמה מכויל לפי כתב של סופר מומחה (יענקי שוורץ): חפיפה של 75% ומעלה עם הלוח היא כבר 100.
  // חפיפה מלאה לא אפשרית, כי הלוח מצויר במשבצות קטנות ותמיד יש הבדל קטן בקצוות
  const score = v => Math.round(Math.max(0, Math.min(1, (v - 0.3) / 0.45)) * 100);

  function finish(R, U2, ch, al, img) {
    const { best, fr, fu } = al;
    const F = features(R.m, best.um, R, ch);
    const Z = zones(R.m, best.um, R);
    const gaps = gapsFrom(F, Z, ch);
    // תמונות
    const z = 4;
    const grid = (cx) => {
      cx.strokeStyle = 'rgba(220,40,40,.75)'; cx.lineWidth = 1.5;
      for (const x of R.X) { cx.beginPath(); cx.moveTo(x * z, 0); cx.lineTo(x * z, R.h * z); cx.stroke(); }
      for (const y of R.Y) { cx.beginPath(); cx.moveTo(0, y * z); cx.lineTo(R.w * z, y * z); cx.stroke(); }
    };
    const mk = () => { const c = document.createElement('canvas'); c.width = R.w * z; c.height = R.h * z; const cx = c.getContext('2d'); cx.fillStyle = '#fbf8f1'; cx.fillRect(0, 0, c.width, c.height); return [c, cx]; };
    const paint = (cx, M, col) => { cx.fillStyle = col; for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) if (M[y * R.w + x]) cx.fillRect(x * z, y * z, z, z); };
    const [c1, x1] = mk(); paint(x1, R.m, '#111'); grid(x1);
    const [c2, x2] = mk();
    x2.setTransform(z * best.s, 0, 0, z * best.s, z * (fr.x1 + best.dx - fu.x1 * best.s), z * (fr.top + best.dy - fu.top * best.s));
    x2.drawImage(U2.canvas, 0, 0); x2.setTransform(1, 0, 0, 1, 0, 0); grid(x2);
    const [c3, x3] = mk();
    for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) { const a = R.m[y * R.w + x], b = best.um[y * R.w + x]; if (!a && !b) continue; x3.fillStyle = a && b ? '#222' : a ? '#E5484D' : '#F0A020'; x3.fillRect(x * z, y * z, z, z); }
    grid(x3);
    // איפה האות בצילום המקורי: חיתוך סביבה, עם מסגרת
    let whereImg = '';
    if (U2.box) {
      const b = U2.box, bw = b.x1 - b.x0 + 1, bh = b.y1 - b.y0 + 1, padX = bw * 1.6, padY = bh * 1.1;
      const sx = Math.max(0, b.x0 - padX), sy = Math.max(0, b.y0 - padY), sw = Math.min(U2.W, b.x1 + padX) - sx, sh = Math.min(U2.H, b.y1 + padY) - sy;
      const k = (R.h * z) / sh; const c4 = document.createElement('canvas'); c4.width = Math.round(sw * k); c4.height = R.h * z;
      const x4 = c4.getContext('2d'); x4.drawImage(U2.canvas, sx, sy, sw, sh, 0, 0, c4.width, c4.height);
      x4.strokeStyle = '#21ADAD'; x4.lineWidth = 6; x4.strokeRect((b.x0 - sx) * k - 6, (b.y0 - sy) * k - 6, bw * k + 12, bh * k + 12);
      whereImg = c4;
    }
    // תמונה אחת מסכמת: איפה בצילום · בלוח · שלך · ההבדל, עם כותרות ומקרא
    const panels = [[whereImg, 'בצילום שלך'], [c1, 'בלוח'], [c2, 'שלך על המשבצות'], [c3, 'ההבדל']].filter(p => p[0]);
    const gap = 24, head = 90, foot = 70, ph = R.h * z;
    const cw = panels.reduce((a, p) => a + p[0].width, 0) + gap * (panels.length + 1);
    const sum = document.createElement('canvas'); sum.width = cw; sum.height = head + ph + 50 + foot;
    const sx2 = sum.getContext('2d'); sx2.fillStyle = '#ffffff'; sx2.fillRect(0, 0, cw, sum.height);
    sx2.direction = 'rtl'; sx2.textAlign = 'right'; sx2.fillStyle = '#16302f'; sx2.font = 'bold 44px Assistant, Arial, sans-serif';
    sx2.fillText(`${ch}׳ · התאמה ${score(best.v)}% לאות שבלוח`, cw - gap, 60);
    let px = cw - gap;
    for (const [cnv, cap] of panels) {
      px -= cnv.width; sx2.drawImage(cnv, px, head); sx2.strokeStyle = '#d9e2e2'; sx2.lineWidth = 2; sx2.strokeRect(px, head, cnv.width, ph);
      sx2.textAlign = 'center'; sx2.font = 'bold 30px Assistant, Arial, sans-serif'; sx2.fillStyle = '#16302f'; sx2.fillText(cap, px + cnv.width / 2, head + ph + 38); px -= gap;
    }
    sx2.textAlign = 'right'; sx2.font = '26px Assistant, Arial, sans-serif'; sx2.fillStyle = '#4a5c5c';
    sx2.fillText('קווים אדומים: 9 המשבצות של הלוח · בתמונת ההבדל: שחור = כמו בלוח, אדום = חסר אצלך, כתום = מיותר אצלך', cw - gap, head + ph + 50 + 44);
    return {
      summaryImg: sum.toDataURL('image/jpeg', 0.88),
      letter: ch, match: score(best.v), raw: Math.round(best.v * 100), features: F, zones: Z, gaps,
      refImg: c1.toDataURL('image/png'), userImg: c2.toDataURL('image/jpeg', 0.8), overlayImg: c3.toDataURL('image/png')
    };
  }

  return { compare, autoCompare, LABELS, _i: { ref, frame, features, zones, gapsFrom, score, finish, OVER }, ZONE_LABELS: [].concat(...ZR.map(r => ZC.map(c => r.slice(1) + ', ' + c.slice(1)))).concat(['מתחת לשורה']) };
})();
