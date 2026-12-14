// מדידת כתב מתוך צילום, בתוך הדפדפן. בלי אינטרנט ובלי שירות חיצוני.
// מה נמדד (לפי הכללים שבחומרים):
//   מרווחים אחידים בין האותיות · גובה אחיד (אותיות נמוכות מהשורה) · שורות ישרות (כיוון הזרימה)
//   בין שיטה לשיטה כמלא שיטה · משקלים אחידים (עובי הגגות) · מקומות שנראים נוגעים
// זו מדידה של צורה כללית בלבד. היא לא מזהה אותיות ולא בודקת כשרות.
window.StamAnalyze = (function () {
  'use strict';
  const median = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const std = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
  const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
  const clamp01 = v => Math.max(0, Math.min(1, v));

  function loadImage(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); res(img); };
      img.onerror = () => rej(new Error('לא הצלחתי לפתוח את התמונה'));
      img.src = url;
    });
  }

  // סף מקומי (לפי ממוצע הסביבה) כדי להתמודד עם תאורה לא אחידה
  function binarize(gray, W, H) {
    const I = new Float64Array((W + 1) * (H + 1));
    for (let y = 0; y < H; y++) { let row = 0; for (let x = 0; x < W; x++) { row += gray[y * W + x]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + row; } }
    const r = Math.max(15, Math.round(Math.max(W, H) / 12));
    const out = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) {
      const y0 = Math.max(0, y - r), y1 = Math.min(H - 1, y + r);
      for (let x = 0; x < W; x++) {
        const x0 = Math.max(0, x - r), x1 = Math.min(W - 1, x + r);
        const n = (y1 - y0 + 1) * (x1 - x0 + 1);
        const s = I[(y1 + 1) * (W + 1) + x1 + 1] - I[y0 * (W + 1) + x1 + 1] - I[(y1 + 1) * (W + 1) + x0] + I[y0 * (W + 1) + x0];
        const g = gray[y * W + x];
        out[y * W + x] = g < (s / n) * 0.72 ? 1 : 0;
      }
    }
    // סגירה קטנה: ממלאת נקודות לבנות בתוך הדיו (ברק, גרגרי קלף)
    const d = new Uint8Array(W * H);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; d[i] = out[i] | out[i - 1] | out[i + 1] | out[i - W] | out[i + W]; }
    const c = new Uint8Array(W * H);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; c[i] = d[i] & d[i - 1] & d[i + 1] & d[i - W] & d[i + W]; }
    return c;
  }

  function components(bin, W, H) {
    const lab = new Int32Array(W * H);
    const comps = [];
    const stack = new Int32Array(W * H);
    let id = 0;
    for (let i = 0; i < W * H; i++) {
      if (!bin[i] || lab[i]) continue;
      id++;
      let sp = 0; stack[sp++] = i; lab[i] = id;
      let x0 = W, y0 = H, x1 = 0, y1 = 0, area = 0;
      while (sp) {
        const p = stack[--sp]; const x = p % W, y = (p / W) | 0;
        area++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const q = ny * W + nx;
          if (bin[q] && !lab[q]) { lab[q] = id; stack[sp++] = q; }
        }
      }
      comps.push({ id, x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1, area, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 });
    }
    return { comps, lab };
  }

  // עובי הגג: אורך הרצף השחור מלמעלה, באמצע רוחב האות
  function roofThickness(c, lab, W) {
    const runs = [];
    const xa = Math.round(c.x0 + c.w * 0.25), xb = Math.round(c.x1 - c.w * 0.25);
    for (let x = xa; x <= xb; x++) {
      const start = c.bt ?? c.y0;
      let y = start; while (y <= c.y1 && lab[y * W + x] !== c.id) y++;
      if (y > start + c.h * 0.15) continue;
      let n = 0; while (y <= c.y1 && lab[y * W + x] === c.id) { n++; y++; }
      if (n) runs.push(n);
    }
    return runs.length >= 3 ? median(runs) : 0;
  }

  // מוצאים את הקלף: האזור הבהיר והגדול ביותר בתמונה. כך הרקע, הבד והמגנטים לא נמדדים
  function findParchment(img, level) {
    const k = Math.min(1, 320 / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data;
    const g = new Uint8Array(w * h); const hist = new Array(256).fill(0);
    for (let i = 0; i < w * h; i++) { g[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]; hist[g[i]]++; }
    // סף אוטסו
    let sum = 0; for (let t = 0; t < 256; t++) sum += t * hist[t];
    let sB = 0, wB = 0, best = 0, thr = 128;
    for (let t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; const wF = w * h - wB; if (!wF) break; sB += t * hist[t]; const mB = sB / wB, mF = (sum - sB) / wF; const v = wB * wF * (mB - mF) ** 2; if (v > best) { best = v; thr = t; } }
    if (level) { // סף שני, רק בתוך החלק הבהיר: מפריד דף לבן מרקע בהיר
      let n2 = 0, s2 = 0; for (let t = thr + 1; t < 256; t++) { n2 += hist[t]; s2 += t * hist[t]; }
      let b2 = 0, w2 = 0, best2 = 0, t2 = thr;
      for (let t = thr + 1; t < 256; t++) { w2 += hist[t]; if (!w2) continue; const wF = n2 - w2; if (!wF) break; b2 += t * hist[t]; const v = w2 * wF * (b2 / w2 - (s2 - b2) / wF) ** 2; if (v > best2) { best2 = v; t2 = t; } }
      thr = t2;
    }
    // מסכה בהירה, וסגירה גסה כדי שהאותיות לא יחררו את הקלף
    let m = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) m[i] = g[i] > thr ? 1 : 0;
    const R = Math.max(2, Math.round(Math.max(w, h) / 60));
    const dil = (src, val) => { const o = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) { let v = !val; for (let dy = -R; dy <= R && v !== val; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue; for (let dx = -R; dx <= R; dx++) { const x2 = xx + dx; if (x2 < 0 || x2 >= w) continue; if (src[yy * w + x2] === +val) { v = val; break; } } } o[y * w + xx] = v ? 1 : 0; } return o; };
    m = dil(dil(m, false), true); // פתיחה: מנתקת את הקלף מכתמים בהירים ברקע
    m = dil(dil(m, true), false); // סגירה: ממלאת את האותיות
    const lab = new Int32Array(w * h); let bestA = 0, bestS = 0, bb = null, id = 0; const st = [];
    for (let i = 0; i < w * h; i++) {
      if (!m[i] || lab[i]) continue; id++; st.push(i); lab[i] = id; let a = 0, x0 = w, y0 = h, x1 = 0, y1 = 0;
      while (st.length) { const p = st.pop(); const px = p % w, py = (p / w) | 0; a++; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
        for (const q of [p - 1, p + 1, p - w, p + w]) { if (q < 0 || q >= w * h) continue; if (Math.abs((q % w) - px) > 1) continue; if (m[q] && !lab[q]) { lab[q] = id; st.push(q); } } }
      // דף שנחתך בשולי התמונה (למשל דף נוסף מתחת למזוזה) מקבל עדיפות נמוכה
      const edges = (x0 <= 1) + (y0 <= 1) + (x1 >= w - 2) + (y1 >= h - 2);
      const score = a * (edges >= 2 ? 0.35 : 1);
      if (score > bestS) { bestS = score; bestA = a; bb = { x0, y0, x1, y1 }; }
    }
    if (!bb || bestA < w * h * 0.08) return { x: 0, y: 0, w: img.width, h: img.height };
    const ins = 0.012;
    const bw = bb.x1 - bb.x0 + 1, bh = bb.y1 - bb.y0 + 1;
    return { x: Math.round((bb.x0 + bw * ins) / k), y: Math.round((bb.y0 + bh * ins) / k), w: Math.round(bw * (1 - 2 * ins) / k), h: Math.round(bh * (1 - 2 * ins) / k) };
  }

  // הגוף של האות: השורה הראשונה מלמעלה (והאחרונה מלמטה) שבה הדיו רחב. כך תגין, צוואר הל׳ וזנבות לא נספרים
  function bodyOf(c, lab, W) {
    const need = Math.max(2, c.w * 0.35);
    const rowW = y => { let n = 0; for (let x = c.x0; x <= c.x1; x++) if (lab[y * W + x] === c.id) n++; return n; };
    let t = c.y0; while (t < c.y1 && rowW(t) < need) t++;
    let b = c.y1; while (b > t && rowW(b) < need) b--;
    c.bt = t; c.bb = b; c.bh = c.y1 - t + 1; // מהגג עד התחתית
  }

  // בודקים שוב גוש רחב בסף מחמיר: אם הוא מתפרק לכמה אותיות, החיבור הוא רק טשטוש של הצילום
  function reallyJoined(c, gray, W, core) {
    const w = c.x1 - c.x0 + 1, h = c.y1 - c.y0 + 1, vals = [];
    for (let y = c.y0; y <= c.y1; y++) for (let x = c.x0; x <= c.x1; x++) vals.push(gray[y * W + x]);
    vals.sort((a, b) => a - b);
    const ink = vals[Math.floor(vals.length * 0.1)], paper = vals[Math.floor(vals.length * 0.9)];
    if (paper - ink < 30) return true;
    const thr = ink + (paper - ink) * 0.3;
    const m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = gray[(y + c.y0) * W + x + c.x0] < thr ? 1 : 0;
    const seen = new Uint8Array(w * h); let big = 0; const st = [];
    for (let i = 0; i < w * h; i++) {
      if (!m[i] || seen[i]) continue; seen[i] = 1; st.push(i); let x0 = w, x1 = 0;
      while (st.length) { const p = st.pop(), px = p % w; if (px < x0) x0 = px; if (px > x1) x1 = px;
        for (const q of [p - 1, p + 1, p - w, p + w]) { if (q < 0 || q >= w * h || Math.abs((q % w) - px) > 1) continue; if (m[q] && !seen[q]) { seen[q] = 1; st.push(q); } } }
      if (x1 - x0 + 1 >= core * 0.35) big++;
    }
    return big < 2;
  }

  // 9 המשבצות של אות רחבה: רוחב מול גובה, עובי הגג וגובה החלל, באמצע האות. בלוח: 0.97, 0.32, 0.37 מהגובה
  function gridOf(c, lab, W, bodyH) {
    const rs = [], gs = [];
    const cx = Math.round(c.cx);
    for (let x = cx - 2; x <= cx + 2; x++) {
      let y = c.bt; while (y <= c.y1 && lab[y * W + x] !== c.id) y++;
      if (y > c.bt + bodyH * 0.12) continue;
      let r = 0; while (y <= c.y1 && lab[y * W + x] === c.id) { r++; y++; }
      let g = 0; while (y <= c.y1 && lab[y * W + x] !== c.id) { g++; y++; }
      if (r) rs.push(r / bodyH);
      if (y <= c.y1 && g) gs.push(g / bodyH);
    }
    return { w: c.w / bodyH, roof: rs.length >= 3 ? median(rs) : null, gap: gs.length >= 3 ? median(gs) : null };
  }

  // פרטים קטנים של אות רחבה: ישרות הגג והמושב, אחידות עובי הגג, ועובי הרגל באמצע הגובה (בפיקסלים)
  function detailOf(c, lab, W, bodyH) {
    const xa = Math.round(c.x0 + c.w * 0.12), xb = Math.round(c.x1 - c.w * 0.12);
    const top = [], bot = [], runs = [];
    for (let x = xa; x <= xb; x++) {
      let y = c.bt; while (y <= c.y1 && lab[y * W + x] !== c.id) y++;
      if (y > c.bt + bodyH * 0.25) continue;
      top.push(y); let r = 0; while (y <= c.y1 && lab[y * W + x] === c.id) { r++; y++; } runs.push(r);
      let yb = c.y1; while (yb > c.bt && lab[yb * W + x] !== c.id) yb--;
      if (yb > c.y1 - bodyH * 0.2) bot.push(yb);
    }
    const sd = a => { if (a.length < 4) return null; const m = mean(a); return Math.sqrt(mean(a.map(v => (v - m) ** 2))); };
    // רגל: הריצה הדקה ביותר של דיו בשורה שבאמצע גובה האות
    const legs = [];
    for (const f of [0.45, 0.55, 0.65]) {
      const y = Math.round(c.bt + (c.y1 - c.bt) * f); let r = 0;
      for (let x = c.x0; x <= c.x1 + 1; x++) { if (x <= c.x1 && lab[y * W + x] === c.id) r++; else if (r) { legs.push(r); r = 0; } }
    }
    const tFrac = top.length / Math.max(1, xb - xa + 1);
    return {
      roofFlat: top.length >= 4 && tFrac > 0.7 ? sd(top) : null,
      seatFlat: bot.length >= Math.max(4, (xb - xa) * 0.7) ? sd(bot) : null,
      roofEven: runs.length >= 4 && tFrac > 0.7 ? sd(runs) / (mean(runs) || 1) : null,
      roofRun: runs.length >= 4 ? median(runs) : null,
      leg: legs.length ? Math.min(...legs) : null
    };
  }

  function fitLine(pts) { // y = a + b*x
    const n = pts.length; if (n < 2) return { a: pts[0]?.[1] || 0, b: 0 };
    const mx = mean(pts.map(p => p[0])), my = mean(pts.map(p => p[1]));
    let sxx = 0, sxy = 0; for (const [x, y] of pts) { sxx += (x - mx) ** 2; sxy += (x - mx) * (y - my); }
    const b = sxx ? sxy / sxx : 0; return { a: my - b * mx, b };
  }

  // קו מעט מעוקל (y = a + b*x + c*x²): צילום של קלף שמתעקם קצת לא נחשב לשורה עקומה
  function fitQuad(pts) {
    if (pts.length < 8) { const f = fitLine(pts); return { ...f, c: 0, at: x => f.a + f.b * x }; }
    const mx = mean(pts.map(p => p[0])), sx = std(pts.map(p => p[0])) || 1;
    const S = [0, 0, 0, 0, 0], T = [0, 0, 0];
    for (const [x0, y] of pts) { const x = (x0 - mx) / sx; let xp = 1; for (let k = 0; k < 5; k++) { S[k] += xp; if (k < 3) T[k] += xp * y; xp *= x; } }
    const M = [[S[0], S[1], S[2], T[0]], [S[1], S[2], S[3], T[1]], [S[2], S[3], S[4], T[2]]];
    for (let i = 0; i < 3; i++) { let piv = i; for (let r = i + 1; r < 3; r++) if (Math.abs(M[r][i]) > Math.abs(M[piv][i])) piv = r; [M[i], M[piv]] = [M[piv], M[i]]; if (!M[i][i]) { const f = fitLine(pts); return { ...f, c: 0, at: x => f.a + f.b * x }; } for (let r = 0; r < 3; r++) if (r !== i) { const k = M[r][i] / M[i][i]; for (let cc = i; cc < 4; cc++) M[r][cc] -= k * M[i][cc]; } }
    const q = [M[0][3] / M[0][0], M[1][3] / M[1][1], M[2][3] / M[2][2]];
    const lin = fitLine(pts);
    return { a: lin.a, b: lin.b, at: x => { const u = (x - mx) / sx; return q[0] + q[1] * u + q[2] * u * u; } };
  }

  // כמה פיזור יש, בלי שכמה ערכים חריגים (אות שבורה בצילום) יקבעו הכל
  const robustCv = a => { if (a.length < 4) return 0; const m = median(a); return m ? 1.4826 * median(a.map(v => Math.abs(v - m))) / m : 0; };

  async function analyzeOnce(file, opt) {
    const aopt = opt || {};
    const img = await loadImage(file);
    const crop = opt && opt.nocrop ? { x: 0, y: 0, w: img.width, h: img.height } : findParchment(img);
    const scale = Math.min(1.5, 1800 / Math.max(crop.w, crop.h));
    const W = Math.round(crop.w * scale), H = Math.round(crop.h * scale);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d'); ctx.drawImage(img, crop.x, crop.y, crop.w, crop.h, 0, 0, W, H);
    const px = ctx.getImageData(0, 0, W, H).data;
    const gray = new Uint8ClampedArray(W * H);
    for (let i = 0; i < W * H; i++) gray[i] = 0.3 * px[i * 4] + 0.59 * px[i * 4 + 1] + 0.11 * px[i * 4 + 2];
    const bin = binarize(gray, W, H);
    const { comps, lab } = components(bin, W, H);

    // מסננים רעש, מסגרת וצללים
    const big = comps.filter(c => c.area > 30 && c.w < W * 0.3 && c.h < H * 0.3 && c.x0 > 1 && c.y0 > 1 && c.x1 < W - 2 && c.y1 < H - 2);
    if (big.length < 8) throw new Error('לא מצאתי מספיק אותיות בתמונה. צלם מקרוב יותר, באור טוב, ושהכתב ימלא את התמונה.');
    const areas = big.map(b => b.area).sort((x, y) => x - y);
    const a90 = areas[Math.floor(areas.length * 0.9)];
    const hMed = median(big.filter(c => c.area > a90 * 0.25).map(c => c.h));
    let letters0 = big.filter(c => c.h > hMed * 0.45 && c.h < hMed * 2.6 && c.area > hMed * hMed * 0.06);
    // שני דפים או שני טורים בצילום אחד: מוצאים רצועה ריקה לאורך הדף, ומודדים רק את הטור הגדול
    {
      const xs0 = Math.min(...letters0.map(c => c.x0)), xs1 = Math.max(...letters0.map(c => c.x1));
      const cov = new Uint16Array(xs1 - xs0 + 2);
      for (const c of letters0) for (let x = c.x0; x <= c.x1; x++) cov[x - xs0]++;
      const minRun = hMed * 2.5; let best = null;
      for (let x = 0, run = 0; x < cov.length; x++) {
        if (cov[x] === 0) run++; else { if (run >= minRun && (!best || run > best.run)) best = { run, mid: xs0 + x - run / 2 }; run = 0; }
      }
      if (best) {
        const L = letters0.filter(c => c.cx < best.mid), R = letters0.filter(c => c.cx >= best.mid);
        if (L.length >= 20 && R.length >= 20) letters0 = R.length >= L.length ? R : L;
      }
    }

    // מקבצים לשורות לפי מרכז גובה
    const sorted = [...letters0].sort((a, b) => a.cy - b.cy);
    const lines = [];
    for (const c of sorted) {
      const L = lines[lines.length - 1];
      if (L && Math.abs(c.cy - L.cyAvg) < hMed * 0.55) { L.items.push(c); L.cyAvg = mean(L.items.map(i => i.cy)); }
      else lines.push({ items: [c], cyAvg: c.cy });
    }
    const good = lines.filter(L => L.items.length >= 3);
    const minL = opt && opt.single ? 1 : 2; // בתרגול מספיקה שורה אחת
    if (good.length < minL) throw new Error(minL === 1 ? 'לא מצאתי שורה של כתב. צלם מקרוב, באור טוב, ושהשורה תהיה ישרה בתמונה.' : 'לא הצלחתי לזהות שורות. ודא שהתמונה ישרה ושכל המזוזה בתוכה.');

    const marks = []; // סימונים לציור
    const allGapsN = [], lowFlags = [], roofRes = [], seatRes = [], thick = [], grids = [], penAll = [], wItems = [];
    let letterCount = 0, touching = 0;
    // רצועת השורה: לפי אותיות בגובה רגיל בלבד (בלי ל׳, בלי אותיות יורדות, בלי יו״ד)
    const bandOf = items => {
      const reg = items.filter(i => i.h > hMed * 0.75 && i.h < hMed * 1.25);
      const use = reg.length >= 3 ? reg : items;
      const top = median(use.map(i => i.y0)), bot = median(use.map(i => i.y1));
      return { top, bot, core: Math.max(4, bot - top) };
    };
    let bands = good.map(L => bandOf(L.items)).sort((a, b) => a.top - b.top);
    // אם בתמונה יש עוד דף (למשל דף מודפס מתחת), שומרים רק את הגוש הגדול של שורות רצופות
    if (bands.length >= 4) {
      const pitch = median(bands.slice(1).map((b, i) => b.top - bands[i].top));
      const blocks = [[bands[0]]];
      for (let i = 1; i < bands.length; i++) {
        if (bands[i].top - bands[i - 1].top > pitch * 1.8) blocks.push([]);
        blocks[blocks.length - 1].push(bands[i]);
      }
      bands = blocks.sort((a, b) => b.length - a.length)[0];
    }
    // משייכים כל אות לשורה שהיא חופפת לה הכי הרבה (ל׳ שעולה, ך׳ שיורדת, נשארות בשורה שלהן)
    const groups = bands.map(() => []);
    for (const c of letters0) {
      let bi = -1, bo = 0;
      bands.forEach((b, i) => { const ov = (Math.min(c.y1, b.bot) - Math.max(c.y0, b.top)) / b.core; if (ov > bo) { bo = ov; bi = i; } });
      if (bi >= 0 && bo > 0.45) groups[bi].push(c);
    }
    let lineInfo = groups.filter(g => g.length >= 3).map(items => ({ items, ...bandOf(items) }));
    // כותרת, הקדשה או הערה בגודל אחר הן לא חלק מהכתב שנבדק
    if (lineInfo.length >= 3) {
      const cm = median(lineInfo.map(l => l.core));
      const same = lineInfo.filter(l => l.core > cm * 0.75 && l.core < cm * 1.33);
      if (same.length >= minL) lineInfo = same;
    }
    if (lineInfo.length < minL) throw new Error(minL === 1 ? 'לא מצאתי שורה של כתב. צלם מקרוב, באור טוב, ושהשורה תהיה ישרה בתמונה.' : 'לא הצלחתי לזהות שורות. ודא שהתמונה ישרה ושכל המזוזה בתוכה.');
    const coreMed = median(lineInfo.map(l => l.core));

    for (const L of lineInfo) {
      letterCount += L.items.length;
      for (const c of L.items) bodyOf(c, lab, W);
      const sized = L.items.filter(i => i.h >= L.core * 0.55 && i.h <= L.core * 1.35); // בלי יו״ד, ל׳ ואותיות יורדות
      const bodyH = median(sized.map(c => c.bh));
      const bodies = sized.filter(c => c.bh > bodyH * 0.7);
      // קו הגגות: קו ישר דרך ראשי הגופים, עם סינון חריגים, כך שגם צילום קצת עקום נמדד נכון
      let fit = fitLine(bodies.map(c => [c.cx, c.bt]));
      for (let k = 0; k < 2; k++) {
        const inl = bodies.filter(c => Math.abs(c.bt - (fit.a + fit.b * c.cx)) < bodyH * 0.18);
        if (inl.length >= 4) fit = fitLine(inl.map(c => [c.cx, c.bt]));
      }
      L.fit = fit; L.bodyH = bodyH;
      const qf = fitQuad(bodies.filter(c => Math.abs(c.bt - (fit.a + fit.b * c.cx)) < bodyH * 0.25).map(c => [c.cx, c.bt]));
      const res = bodies.map(c => (c.bt - qf.at(c.cx)) / bodyH);
      // ישרות: כמה הגגות סוטים מהקו (בלי האותיות החריגות, שנמדדות בנפרד)
      const inRes = res.filter(r => Math.abs(r) < 0.25).map(Math.abs);
      if (inRes.length >= 4) roofRes.push(median(inRes) * 1.48);
      // ישרות המושבים: קו ישר דרך תחתית האותיות (המושבים), באותה שיטה כמו הגגות
      let sfit = fitLine(bodies.map(c => [c.cx, c.y1]));
      for (let k = 0; k < 2; k++) {
        const inl = bodies.filter(c => Math.abs(c.y1 - (sfit.a + sfit.b * c.cx)) < bodyH * 0.18);
        if (inl.length >= 4) sfit = fitLine(inl.map(c => [c.cx, c.y1]));
      }
      L.sfit = sfit;
      const sq = fitQuad(bodies.filter(c => Math.abs(c.y1 - (sfit.a + sfit.b * c.cx)) < bodyH * 0.25).map(c => [c.cx, c.y1]));
      const sres = bodies.map(c => (c.y1 - sq.at(c.cx)) / bodyH);
      const sIn = sres.filter(r => Math.abs(r) < 0.25).map(Math.abs);
      if (sIn.length >= 4) seatRes.push(median(sIn) * 1.48);
      // מושב שבורח מהקו (עולה או יורד יותר מ־12% מגובה האות) מסומן בכחול
      // מושב שעולה מעל הקו מסומן מ־15%. ירידה קטנה מתחת לקו (כמו בע׳ או בק׳) טבעית, ומסומנת רק כשהיא מוגזמת
      bodies.forEach((c, i) => { const r = sres[i]; if (((r < 0 && -r > 0.15) || (r > 0 && r > 0.3)) && Math.abs(r) < 0.45) marks.push({ type: 'seat', c, up: r < 0 }); });
      // גובה: בסת״ם האותיות תלויות מהשרטוט, אז הגג של כל אות צריך לגעת בקו הגגות. גג נמוך מדי (כמו ר׳ נמוכה) מסומן
      bodies.forEach((c, i) => {
        const flag = res[i] > 0.18;
        lowFlags.push(flag ? 1 : 0);
        if (flag) marks.push({ type: 'height', c });
      });
      // מרווחים: מימין לשמאל
      const rtl = [...L.items].sort((a, b) => b.cx - a.cx);
      const gaps = [];
      for (let i = 1; i < rtl.length; i++) gaps.push({ g: rtl[i - 1].x0 - rtl[i].x1, a: rtl[i - 1], b: rtl[i] });
      const gMed = median(gaps.filter(x => x.g > 0).map(x => x.g));
      for (const x of gaps) {
        if (x.g <= 0) continue; // חפיפה בגובה שונה (כמו צוואר הל׳) היא טבעית
        if (gMed && x.g < gMed * 2.2) { // לא רווח בין מילים
          allGapsN.push(x.g / L.core);
          if (x.g < gMed * 0.22 || x.g > gMed * 1.95) marks.push({ type: 'gap', a: x.a, b: x.b, big: x.g > gMed });
        }
      }
      // אותיות שנוגעות מתחברות לגוש אחד רחב
      for (const c of L.items) if (c.w > L.core * 2.2 && c.h < L.core * 1.35 && reallyJoined(c, gray, W, L.core)) { touching++; marks.push({ type: 'touch1', c }); }
      // 9 המשבצות: רק אותיות רחבות בגובה רגיל (ב׳, כ׳, מ׳, ס׳ וכדומה)
      for (const c of bodies) {
        if (c.w < bodyH * 0.75 || c.w > bodyH * 1.3) continue;
        const g = gridOf(c, lab, W, bodyH); g.c = c; g.li = lineInfo.indexOf(L); g.bodyH = bodyH; g.d = detailOf(c, lab, W, bodyH); grids.push(g);
      }
      // עובי גגות
      L.penPx = [];
      for (const c of bodies) { if (c.w < bodyH * 0.6) continue; const t = roofThickness(c, lab, W); if (t) { thick.push(t / bodyH); wItems.push({ c, v: t / bodyH }); if (c.w >= bodyH * 0.75) { L.penPx.push(t); penAll.push(t); } } } // רק אותיות עם גג רחב
    }

    // בין שיטה לשיטה: הרווח בין סוף שורה לתחילת הבאה, ביחס לגובה השורה
    const lgRatios = [];
    for (let i = 1; i < lineInfo.length; i++) {
      const A = lineInfo[i - 1], B = lineInfo[i];
      const xa = Math.max(Math.min(...A.items.map(c => c.cx)), Math.min(...B.items.map(c => c.cx)));
      const xb = Math.min(Math.max(...A.items.map(c => c.cx)), Math.max(...B.items.map(c => c.cx)));
      const xm = xb > xa ? (xa + xb) / 2 : W / 2, bh = (A.bodyH + B.bodyH) / 2;
      const gap = (B.fit.a + B.fit.b * xm) - (A.fit.a + A.fit.b * xm + A.bodyH);
      if (gap > 0 && gap < bh * 4) lgRatios.push(gap / bh);
    }
    // בין שיטה לשיטה מול החלל, על כל אות: הרווח עד השורה הבאה צריך להכיל את החלל של האות 3 פעמים (1:3).
    // 1:2 נותן כתב "בהתפזרות", 1:4 כתב "נמלים". אות שהרווח מכיל פחות מ־2.8 מהחלל שלה מסומנת
    const ratioItems = [];
    for (const g of grids) {
      if (g.gap == null) continue;
      const inner = g.gap * g.bodyH; if (inner < 2) continue;
      const L = lineInfo[g.li], N = lineInfo[g.li + 1], P = lineInfo[g.li - 1], cx = g.c.cx;
      let sp = N ? (N.fit.a + N.fit.b * cx) - g.c.y1 : null;
      if ((sp == null || sp <= 0 || sp > g.bodyH * 2.2) && P && P.sfit) sp = g.c.bt - (P.sfit.a + P.sfit.b * cx);
      if (sp == null || sp <= 0 || sp > g.bodyH * 2.2) continue;
      ratioItems.push({ c: g.c, v: sp / inner, inner });
    }
    const ratioMed = median(ratioItems.map(x => x.v));
    const ratioFrac = ratioItems.length ? ratioItems.filter(x => x.v < 2.8).length / ratioItems.length : 0;
    const q25 = a => { const t = [...a].sort((x, y) => x - y); return t[Math.floor(t.length * 0.25)] || 0; };
    // גם הצד השני: אות שהחלל שלה נכנס יותר מ־3.8 פעמים (קרוב ל־1:4, כתב "נמלים") מסומנת בצבע אחר
    // חלל קטן מאוד (כמו בש׳ או בצ׳) נמדד פחות טוב, אז "נמלים" מסומן רק באותיות שהחלל שלהן לא קטן מהרגיל
    const innerMed = median(ratioItems.map(x => x.inner));
    if (ratioItems.length >= 5) ratioItems.filter(x => x.v < 2.8 || (x.v > 3.8 && x.v < 7 && x.inner >= innerMed * 0.7)).forEach(x => marks.push({ type: 'ratio', c: x.c, v: x.v, hi: x.v > 3.8 }));
    // עובי הגג של כל אות מול השאר: אות שהגג שלה עבה או דק ביותר מ־35% מסומנת
    const wMed = median(wItems.map(x => x.v));
    if (wItems.length >= 10) wItems.filter(x => Math.abs(x.v / wMed - 1) > 0.35).forEach(x => marks.push({ type: 'weight', c: x.c, thick: x.v > wMed }));
    // שורה שדילגו עליה בכוונה (רווח של פרשה, או שורה ריקה בין קבוצות) לא נחשבת לרווח לא אחיד
    if (lgRatios.length >= 3) { const m = median(lgRatios); for (let i = lgRatios.length - 1; i >= 0; i--) if (lgRatios[i] > m * 1.8) lgRatios.splice(i, 1); }

    // עובי קולמוס: עובי הגג (הקו האופקי) הוא רוחב הקולמוס. בודקים כמה פעמים הוא נכנס בשורה:
    // מקו הגגות של שורה אחת עד קו הגגות של השורה הבאה (האות ועוד הרווח שעד השורה הבאה)
    // אותיות שהראש שלהן לא גג מלא (ש׳, ט׳, ע׳) נותנות עובי קטן מדי, אז לוקחים את העובי הגבוה מהאמצע (האחוזון ה־70)
    const q70 = a => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * 0.7))]; };
    const pen = penAll.length ? q70(penAll) : 0;
    const penPairs = [];
    if (pen) for (let i = 1; i < lineInfo.length; i++) {
      const A = lineInfo[i - 1], B = lineInfo[i];
      const xa = Math.max(Math.min(...A.items.map(c => c.cx)), Math.min(...B.items.map(c => c.cx)));
      const xb = Math.min(Math.max(...A.items.map(c => c.cx)), Math.max(...B.items.map(c => c.cx)));
      const xm = xb > xa ? (xa + xb) / 2 : W / 2, bh = (A.bodyH + B.bodyH) / 2;
      const pitch = (B.fit.a + B.fit.b * xm) - (A.fit.a + A.fit.b * xm);
      if (pitch > bh * 1.2 && pitch < bh * 5) {
        penPairs.push({ a: i, b: i + 1, v: pitch / pen });
      }
    }
    // זוג שורות שיצא רחוק מאוד מהשאר הוא כנראה טעות בזיהוי (שורה חלקית), אז לא סופרים אותו
    if (penPairs.length >= 3) { const m = median(penPairs.map(x => x.v)); for (let i = penPairs.length - 1; i >= 0; i--) if (penPairs[i].v < m * 0.8 || penPairs[i].v > m * 1.25) penPairs.splice(i, 1); }
    const penInfo = pen && penAll.length >= 3 ? {
      n: penAll.length,
      line: penPairs.length ? median(penPairs.map(x => x.v)) : null,
      pairs: penPairs,
      letter: median(lineInfo.map(L => L.bodyH)) / pen,
      gap: lgRatios.length ? median(lineInfo.map(L => L.bodyH)) * median(lgRatios) / pen : null,
      cv: penAll.length > 5 ? std(penAll) / mean(penAll) : null
    } : null;

    const cvGap = allGapsN.length > 5 ? robustCv(allGapsN) : 0.5;
    const lowFrac = mean(lowFlags);
    const roof = median(roofRes), seat = median(seatRes);
    const lgMed = median(lgRatios), lgCv = lgRatios.length > 1 ? std(lgRatios) / mean(lgRatios) : 0;
    const cvThick = thick.length > 5 ? std(thick) / mean(thick) : 0.4;

    // 9 המשבצות: כמה האותיות הרחבות רחוקות מהריבוע של הלוח
    // היעדים מכוילים לפי כתב של סופר מומחה (יענקי שוורץ): כך נמדדת אצלו אות רחבה, כולל המושב שיוצא מעט מהגג
    const G = { w: 1.07, roof: 0.326, gap: 0.315 };
    const gw = median(grids.map(g => g.w)), gr = median(grids.filter(g => g.roof != null).map(g => g.roof)), gg = median(grids.filter(g => g.gap != null).map(g => g.gap));
    const over = (v, t, tol) => Math.max(0, Math.abs(v - t) - tol);
    let gridScore = null, weak = [];
    if (grids.length >= 6) {
      gridScore = 100 - over(gw, G.w, 0.1) * 220;
      if (gr) gridScore -= over(gr, G.roof, 0.016) * 1000;
      if (gg) gridScore -= over(gg, G.gap, 0.052) * 600;
      gridScore = Math.round(clamp(gridScore));
      // מסמנים רק את 12 האותיות הרחוקות ביותר מהריבוע, כדי שהתמונה תישאר קריאה
      const dev = g => Math.max(Math.abs(g.w - G.w) - 0.22, g.gap != null ? Math.abs(g.gap - G.gap) - 0.15 : -1);
      grids.filter(g => dev(g) > 0).sort((p, q) => dev(q) - dev(p)).slice(0, 12).forEach(g => { const dw = Math.abs(g.w - G.w) - 0.22, dg = g.gap != null ? Math.abs(g.gap - G.gap) - 0.15 : -1; marks.push({ type: 'grid', c: g.c, why: dw >= dg ? (g.w > G.w ? 'רחבה' : 'צרה') : (g.gap > G.gap ? 'חלל גדול' : 'חלל קטן') }); });
      // חיתוך של 4 האותיות הרחוקות ביותר, כדי להשוות כל אחת ללוח
      // החיתוך נעשה מהצילום המקורי ברזולוציה מלאה, כדי שהאות תהיה חדה
      weak = [...grids].sort((p, q) => dev(q) - dev(p)).slice(0, 7).map(g => {
        const c = g.c, pad = Math.max(c.w, c.h) * 0.2;
        const x0 = Math.max(0, c.x0 - pad), y0 = Math.max(0, c.y0 - pad), x1 = Math.min(W, c.x1 + pad), y1 = Math.min(H, c.y1 + pad);
        const sx = crop.x + x0 / scale, sy = crop.y + y0 / scale, sw = (x1 - x0) / scale, sh = (y1 - y0) / scale;
        const k = Math.min(1, 320 / Math.max(sw, sh));
        const cc = document.createElement('canvas'); cc.width = Math.round(sw * k); cc.height = Math.round(sh * k);
        cc.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, cc.width, cc.height);
        return cc.toDataURL('image/jpeg', 0.92);
      });
    }

    // הספים מכוילים כך שכתב של סופר מומחה (יענקי שוורץ, מזוזות ומגילות) מקבל 100.
    // אותיות קטנות בצילום (פחות מ־35 נקודות גובה) מודדות פחות מדויק, אז נותנים להן מרווח
    const small = Math.max(0, 35 - coreMed);
    const scores = {
      s_spacing: Math.round(clamp(100 - Math.max(0, cvGap - 0.48) * 150)),
      s_height: Math.round(clamp(100 - Math.max(0, lowFrac - 0.03) * 400)),
      s_lines: Math.round(clamp(100 - Math.max(0, roof - 0.04) * 700)),
      s_linegap: Math.round(clamp(100 - Math.max(0, Math.abs(lgMed - 1) - 0.12) * 150 - Math.max(0, lgCv - 0.1) * 150)),
      s_weight: Math.round(clamp(100 - Math.max(0, cvThick - 0.18 - small * 0.008) * 220))
    };
    // 1:3 בין החלל לרווח שבין השורות (לפי הממוצע של כל האותיות, כי אות בודדת רועשת בצילום)
    // היחס 1:3 נמדד עכשיו במדד נפרד (s_ratio13), אז הוא לא נספר כאן פעמיים
    if (!lgRatios.length) delete scores.s_linegap; // שורה אחת: אין רווח בין שורות למדוד
    // כשיש מעט אותיות (צילום של תרגיל קצר) לא נותנים ציון שאין לו מספיק נתונים
    if (allGapsN.length < 12) delete scores.s_spacing;
    if (thick.length < 10) delete scores.s_weight;
    if (seatRes.length) scores.s_seats = Math.round(clamp(100 - Math.max(0, seat - 0.056 - small * 0.0012) * 800));
    if (gridScore != null) scores.s_grid = gridScore;
    // ---------- רמת מומחה: הפרטים הקטנים, מול הכתב של יענקי שוורץ ----------
    // כל מדד מקבל 100 בטווח שנמדד אצל יענקי (בכל הצילומים שלו), ויורד עד 0 במרחק קבוע מעבר לטווח.
    // הממוצע של כל אות רחבה בדף (בלי 10% הקיצוניים מכל צד), כדי שאות אחת שבורה בצילום לא תקבע
    const tmean = a => { a = a.filter(v => v != null && isFinite(v)).sort((x, y) => x - y); if (a.length < 8) return null; const b = a.slice(Math.floor(a.length * 0.1), Math.ceil(a.length * 0.9)); return mean(b); };
    const band = (v, lo, hi, zlo, zhi) => v == null ? null : Math.round(100 * clamp01(v < lo ? 1 - (lo - v) / (lo - zlo) : v > hi ? 1 - (v - hi) / (zhi - hi) : 1));
    const det = {
      inner: tmean(grids.map(g => g.gap)),
      roofW: tmean(grids.map(g => g.d && g.d.roofRun ? g.d.roofRun / g.bodyH : null)),
      contrast: tmean(grids.map(g => g.d && g.d.leg && g.d.roofRun ? g.d.roofRun / g.d.leg : null)),
      roofEven: tmean(grids.map(g => g.d ? g.d.roofEven : null))
    };
    if (grids.length >= 20) {
      const add = (k, v) => { if (v != null) scores[k] = v; };
      add('s_inner', band(det.inner, 0.27, 0.352, 0.2, 0.45));
      add('s_roofw', band(det.roofW, 0.315, 0.4, 0.28, 0.48));
      add('s_contrast', band(det.contrast, 2.88, 9, 2.6, 10));
      add('s_roofeven', band(det.roofEven, 0, 0.476, 0, 0.53));
    }
    // סימון האותיות של כל פרט: עד 14 האותיות הרחוקות ביותר מיענקי
    const flag = (type, list, val, bad, low) => list.map(g => ({ g, v: val(g) })).filter(x => x.v != null && bad(x.v)).sort((a, b) => low ? a.v - b.v : b.v - a.v).slice(0, 14).forEach(x => marks.push({ type, c: x.g.c, v: x.v }));
    if (grids.length >= 20) {
      flag('inner', grids, g => g.gap, v => v > 0.42);
      flag('roofw', grids, g => g.d && g.d.roofRun ? g.d.roofRun / g.bodyH : null, v => v < 0.26, true);
      flag('contrast', grids, g => g.d && g.d.leg && g.d.roofRun ? g.d.roofRun / g.d.leg : null, v => v < 2.2, true);
      flag('roofeven', grids, g => g.d ? g.d.roofEven : null, v => v > 0.62);
    }
    if (ratioItems.length >= 20) scores.s_ratio13 = band(ratioMed, 2.87, 3.7, 2.4, 4.5);
    if (seatRes.length) scores.s_seats = Math.min(scores.s_seats, band(seat, 0, 0.067 + small * 0.0012, 0, 0.086));
    // הציון הכללי ברמת מומחה: כל הפרטים צריכים להתקיים יחד, אז כל חוסר מכפיל את הציון (מדד אחד ב־50 מוריד את הכל לחצי)
    const total = Math.round(100 * Object.values(scores).reduce((p, v) => p * Math.max(0.35, v / 100), 1));
    if (gridScore != null && gridScore >= 95) weak = []; // האותיות יושבות על המשבצות: אין אותיות "רחוקות מהלוח" להראות
    // כשהמדד יוצא 95 ומעלה, הסימונים שלו הם שונות טבעית של הכתב ולא טעות, אז לא מסמנים אותם
    const MK = { gap: 's_spacing', seat: 's_seats', height: 's_height', grid: 's_grid', ratio: 's_ratio13', weight: 's_weight', inner: 's_inner', roofw: 's_roofw', contrast: 's_contrast', roofeven: 's_roofeven' };
    if (!aopt.allImages) for (let i = marks.length - 1; i >= 0; i--) { const k = MK[marks[i].type]; if (k && (scores[k] == null || scores[k] >= 95)) marks.splice(i, 1); }
    if (aopt.debug) aopt.debug.det = { pen, grids: grids.map(g => ({ w: g.w, gap: g.gap, roof: g.roof, bodyH: g.bodyH, ...g.d })), ratios: ratioItems.map(x => x.v) };
    const facts = {
      lines: lineInfo.length, letters: letterCount, cvGap, lowFrac, lowCount: lowFlags.filter(Boolean).length,
      pen: penInfo, coreMed, det, ratio: ratioItems.length >= 5 ? ratioMed : null, ratioFrac, ratioQ25: q25(ratioItems.map(x => x.v)), ratioN: ratioItems.length, ratioLow: marks.filter(m => m.type === 'ratio' && !m.hi).length, ratioHigh: marks.filter(m => m.type === 'ratio' && m.hi).length, weightMarks: marks.filter(m => m.type === 'weight').length, roof, seat, seatMarks: marks.filter(m => m.type === 'seat').length, lgMed, lgCv, cvThick, touching, gapMarks: marks.filter(m => m.type === 'gap').length,
      gridN: grids.length, gridW: gw / G.w * 3, gridRoof: gr ? gr * 3.1 : null, gridGap: gg ? gg / G.gap * 1.05 : null, gridMarks: marks.filter(m => m.type === 'grid').length
    };

    // ציור הסימונים: תמונה אחת עם הכל, ותמונה נפרדת לכל מדד שיש בו הערה, עם הסימונים שלו בלבד
    const DCOL = { inner: '#845EF7', roofw: '#0B7285', contrast: '#C2255C', roofeven: '#E67700' };
    const DLBL = { inner: v => (Math.round(v * 30) / 10).toFixed(1), roofw: v => Math.round(v * 100) + '%', contrast: v => 'פי ' + (Math.round(v * 10) / 10).toFixed(1), roofeven: v => Math.round(v * 100) + '%' };
    const draw = (types, opt) => {
      opt = opt || {};
      const out = document.createElement('canvas'); out.width = W; out.height = H;
      const o = out.getContext('2d'); o.drawImage(img, crop.x, crop.y, crop.w, crop.h, 0, 0, W, H);
      if (opt.dim) { o.fillStyle = 'rgba(255,255,255,.35)'; o.fillRect(0, 0, W, H); }
      o.lineWidth = Math.max(2, Math.round(coreMed / 14));
      for (const L of lineInfo) {
        const xs = L.items.map(i => i.cx); const xa = Math.min(...xs), xb = Math.max(...xs);
        o.setLineDash([coreMed / 3, coreMed / 5]);
        if (opt.roof !== false) { o.strokeStyle = 'rgba(33,173,173,.75)'; o.beginPath(); o.moveTo(xa, L.fit.a + L.fit.b * xa); o.lineTo(xb, L.fit.a + L.fit.b * xb); o.stroke(); }
        if (L.sfit && opt.seat !== false) { o.strokeStyle = 'rgba(28,126,214,.7)'; o.beginPath(); o.moveTo(xa, L.sfit.a + L.sfit.b * xa); o.lineTo(xb, L.sfit.a + L.sfit.b * xb); o.stroke(); }
      }
      o.setLineDash([]);
      const box = (c, col) => { o.strokeStyle = col; o.strokeRect(c.x0 - 3, c.y0 - 3, c.w + 6, c.h + 6); };
      const label = (c, text, col) => { const fs = Math.max(12, Math.round(coreMed * 0.42)); o.font = `bold ${fs}px Arial, sans-serif`; o.textAlign = 'center'; o.lineWidth = Math.max(3, fs / 4); o.strokeStyle = '#fff'; o.strokeText(text, c.cx, c.y0 - 6); o.fillStyle = col; o.fillText(text, c.cx, c.y0 - 6); o.lineWidth = Math.max(2, Math.round(coreMed / 14)); };
      for (const m of marks) {
        if (!types.includes(m.type)) continue;
        if (m.type === 'height') box(m.c, '#E8590C');
        if (m.type === 'seat') { o.save(); o.strokeStyle = '#1C7ED6'; o.lineWidth *= 1.5; o.beginPath(); o.moveTo(m.c.x0, m.c.y1 + 4); o.lineTo(m.c.x1, m.c.y1 + 4); o.stroke(); o.restore(); if (opt.big) box(m.c, '#1C7ED6'); }
        if (m.type === 'gap') { o.fillStyle = 'rgba(250,176,5,.45)'; const x0 = Math.min(m.a.x0, m.b.x1), x1 = Math.max(m.a.x0, m.b.x1); o.fillRect(x0 - 2, Math.min(m.a.y0, m.b.y0), Math.max(4, x1 - x0 + 4), Math.max(m.a.y1, m.b.y1) - Math.min(m.a.y0, m.b.y0)); }
        if (m.type === 'touch') { o.strokeStyle = '#E03131'; o.lineWidth *= 1.6; o.beginPath(); o.arc((m.a.x0 + m.b.x1) / 2, (m.a.cy + m.b.cy) / 2, coreMed * 0.7, 0, Math.PI * 2); o.stroke(); o.lineWidth /= 1.6; }
        if (m.type === 'grid') {
          const c = m.c, x0 = c.x0, y0 = c.bt, w = c.w, hh = c.y1 - c.bt + 1;
          o.save(); o.strokeStyle = 'rgba(132,94,247,.85)'; o.lineWidth = Math.max(1.5, o.lineWidth * 0.6);
          o.strokeRect(x0, y0, w, hh);
          for (let k = 1; k < 3; k++) { o.beginPath(); o.moveTo(x0 + w * k / 3, y0); o.lineTo(x0 + w * k / 3, y0 + hh); o.moveTo(x0, y0 + hh * k / 3); o.lineTo(x0 + w, y0 + hh * k / 3); o.stroke(); }
          o.restore();
        }
        if (m.type === 'touch1') { o.strokeStyle = '#E03131'; o.lineWidth *= 1.6; box(m.c, '#E03131'); o.lineWidth /= 1.6; }
        if (m.type === 'ratio') { const col = m.hi ? '#0C8599' : '#D6336C'; box(m.c, col); if (opt.big) label(m.c, (Math.round(m.v * 10) / 10).toFixed(1), col); }
        if (m.type === 'weight') box(m.c, m.thick ? '#5C2D91' : '#0CA678');
        if (DCOL[m.type]) { box(m.c, DCOL[m.type]); if (opt.big) label(m.c, DLBL[m.type](m.v), DCOL[m.type]); }
      }
      const k = Math.min(1, (opt.size || 900) / Math.max(W, H));
      const t = document.createElement('canvas'); t.width = Math.round(W * k); t.height = Math.round(H * k);
      t.getContext('2d').drawImage(out, 0, 0, t.width, t.height);
      return t.toDataURL('image/jpeg', opt.size ? 0.72 : 0.62);
    };
    const image = draw(['height', 'seat', 'gap', 'touch', 'grid', 'touch1', 'ratio', 'weight', 'inner', 'roofw', 'contrast', 'roofeven']);
    // תמונה לכל מדד עם הערה (ציון מתחת ל־95), רק עם הסימונים של אותו מדד, ובגודל שאפשר להגדיל בו
    const PER = {
      s_spacing: [['gap'], { roof: false, seat: false }],
      s_height: [['height'], { seat: false }],
      s_lines: [['height'], { seat: false }],
      s_seats: [['seat'], { roof: false }],
      s_ratio13: [['ratio'], {}],
      s_inner: [['inner'], { roof: false, seat: false }],
      s_roofw: [['roofw'], { roof: false, seat: false }],
      s_contrast: [['contrast'], { roof: false, seat: false }],
      s_roofeven: [['roofeven'], { roof: false, seat: false }],
      s_weight: [['weight'], { roof: false, seat: false }],
      s_grid: [['grid'], { roof: false, seat: false }]
    };
    const images = {};
    for (const [k, [types, opt]] of Object.entries(PER)) if (scores[k] != null && (scores[k] < 95 || (aopt.allImages && marks.some(m => types.includes(m.type))))) images[k] = draw(types, { ...opt, big: true, dim: true, size: 1500 });
    if (touching) images.touching = draw(['touch', 'touch1'], { roof: false, seat: false, big: true, dim: true, size: 1500 });
    // כל אות מסומנת לבד, מוגדלת, עם המספר או הסיבה שלה (עד 12 לכל הערה, החמורות קודם)
    const COL = { ...DCOL, height: '#E8590C', seat: '#1C7ED6', gap: '#E0A100', grid: '#845EF7', touch1: '#E03131', touch: '#E03131', weight: '#5C2D91' };
    const why = m => m.type === 'ratio' ? (Math.round(m.v * 10) / 10).toFixed(1) : m.type === 'weight' ? (m.thick ? 'גג עבה' : 'גג דק') : m.type === 'seat' ? (m.up ? 'מושב עולה' : 'מושב יורד') : m.type === 'height' ? 'גג נמוך' : m.type === 'gap' ? (m.big ? 'רווח גדול' : 'רווח צמוד') : m.type === 'grid' ? m.why : DLBL[m.type] ? ({ inner: 'חלל ', roofw: 'גג ', contrast: 'גג ', roofeven: 'שינוי ' })[m.type] + DLBL[m.type](m.v) : 'נוגעות';
    const sev = m => m.type === 'ratio' ? (m.hi ? (m.v - 3.8) / 10 : 10 + (2.8 - m.v)) : 0;
    const bboxOf = m => m.c ? { x0: m.c.x0, y0: m.c.y0, x1: m.c.x1, y1: m.c.y1 } : { x0: Math.min(m.a.x0, m.b.x0), y0: Math.min(m.a.y0, m.b.y0), x1: Math.max(m.a.x1, m.b.x1), y1: Math.max(m.a.y1, m.b.y1) };
    const sx = crop.w / W, sy = crop.h / H;
    const cropOf = m => {
      const b = bboxOf(m), pad = coreMed * 0.55, x0 = Math.max(0, b.x0 - pad), y0 = Math.max(0, b.y0 - pad), x1 = Math.min(W, b.x1 + pad), y1 = Math.min(H, b.y1 + pad);
      const k = Math.min(3, 180 / Math.max(1, y1 - y0)), cw = Math.round((x1 - x0) * k), ch = Math.round((y1 - y0) * k);
      const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const x = cv.getContext('2d');
      x.drawImage(img, crop.x + x0 * sx, crop.y + y0 * sy, (x1 - x0) * sx, (y1 - y0) * sy, 0, 0, cw, ch);
      const col = m.type === 'ratio' ? (m.hi ? '#0C8599' : '#D6336C') : m.type === 'weight' && !m.thick ? '#0CA678' : COL[m.type];
      x.strokeStyle = col; x.lineWidth = 3; x.strokeRect((b.x0 - 3 - x0) * k, (b.y0 - 3 - y0) * k, (b.x1 - b.x0 + 6) * k, (b.y1 - b.y0 + 6) * k);
      return { src: cv.toDataURL('image/jpeg', 0.8), label: why(m), col, spot: [b.x0 / W, b.y0 / H, (b.x1 - b.x0) / W, (b.y1 - b.y0) / H] };
    };
    const crops = {};
    for (const [k, [types]] of Object.entries(PER)) if (images[k]) crops[k] = marks.filter(m => types.includes(m.type)).sort((p, q) => sev(q) - sev(p)).slice(0, 12).map(cropOf);
    if (images.touching) crops.touching = marks.filter(m => m.type === 'touch1' || (m.type === 'touch' && m.a)).slice(0, 12).map(cropOf);

    return { scores, total, facts, weak, image, images, crops };
  }

  // מה כל מדד אומר, ואיזה כלל מהחומרים קשור אליו
  const n2 = v => (Math.round(v * 10) / 10).toFixed(1);
  const METRICS = {
    s_spacing: { label: 'מרווחים אחידים', rules: ['r4', 'r2'], tip: f => `המרווחים בין האותיות משתנים (שונות ${Math.round(f.cvGap * 100)}%). סימנתי בצהוב ${f.gapMarks} מקומות צפופים או רחוקים מדי.` },
    s_height: { label: 'גובה אחיד', rules: ['r9', 'r60'], tip: f => `${f.lowCount} אותיות יוצאות מקו הגגות או לא מגיעות לקו המושב. הן מסומנות בכתום.` },
    s_seats: { label: 'ישרות המושבים', rules: ['r30', 'r31'], tip: f => `המושבים סוטים מקו ישר בממוצע ${Math.round(f.seat * 100)}% מגובה האות. הקו הכחול הוא קו המושבים, ו־${f.seatMarks} מושבים שבורחים ממנו מסומנים בקו כחול מתחתם.` },
    s_lines: { label: 'שורות ישרות', rules: ['r18', 'r22'], tip: f => `הגגות סוטים מקו ישר בממוצע ${Math.round(f.roof * 100)}% מגובה השורה. הקו המקווקו מראה את הכיוון.` },
    s_linegap: { label: 'בין שיטה לשיטה', rules: ['r1'], tip: f => `הרווח בין השורות הוא ${f.lgMed.toFixed(2)} מגובה השורה (הכלל: כמלא שיטה, כלומר 1).${f.lgCv > 0.15 ? ' וגם הוא לא אחיד בין השורות.' : ''}` },
    s_weight: { label: 'משקלים אחידים', rules: ['r7', 'r8'], tip: f => `עובי הגגות משתנה בין האותיות (שונות ${Math.round(f.cvThick * 100)}%).${f.weightMarks ? ` ${f.weightMarks} אותיות שהגג שלהן שונה מהשאר מסומנות: סגול לגג עבה מדי, ירוק לגג דק מדי.` : ''}` },
    s_inner: { label: 'החלל בתוך האות', rules: ['r67', 'r66'], tip: f => `החלל בתוך האותיות הרחבות הוא ${n2(f.det.inner * 3)} ע״ק בממוצע. אצל יענקי ${n2(0.33 * 3)}. ${f.det.inner > 0.352 ? 'החלל גדול מדי: הגג והמושב רחוקים זה מזה, והאות נראית חלולה. מעבים את הגג והמושב, והחלל קטן מעצמו.' : 'החלל קטן מדי: האות נראית סגורה.'}` },
    s_roofw: { label: 'עובי הגג', rules: ['r73', 'r7'], tip: f => `הגג באותיות הרחבות הוא ${Math.round(f.det.roofW * 100)}% מגובה האות. אצל יענקי ${Math.round(0.335 * 100)}%. גג דק מדי נותן כתב חלש. מורידים את הקולמוס במלוא הרוחב שלו בתחילת הגג.` },
    s_contrast: { label: 'גג עבה, דפנות דקות', rules: ['r73', 'r8'], tip: f => `הגג עבה פי ${n2(f.det.contrast)} מהדופן. אצל יענקי פי ${n2(3.3)}. הדפנות אצלך עבות מדי ביחס לגג. מושכים את הדופן בצד הדק של הקולמוס, בלי לחץ.` },
    s_roofeven: { label: 'גג אחיד לכל אורכו', rules: ['r22', 'r65'], tip: f => `עובי הגג משתנה לאורך האות ב־${Math.round(f.det.roofEven * 100)}% בממוצע. אצל יענקי ${Math.round(0.44 * 100)}%. הגג מתעבה או מצטמצם באמצע: לחץ אחיד ומהירות אחידה לאורך כל הגג.` },
    s_ratio13: { label: 'החלל מול הרווח בין השורות (1:3)', rules: ['r1', 'r67'], tip: f => `החלל של האותיות נכנס ${n2(f.ratio)} פעמים ברווח שבין השורות. אצל יענקי ${n2(3.0)}, והכלל אומר 3. ${f.ratio < 2.87 ? 'הרווח בין השורות קטן מדי ביחס לחלל, או שהחלל גדול מדי.' : 'הרווח בין השורות גדול מדי ביחס לחלל.'}` },
    s_grid: { label: '9 המשבצות', rules: ['r66', 'r67'], tip: f => {
      const n = v => (Math.round(v * 10) / 10).toLocaleString('he-IL');
      const parts = [`מדדתי ${f.gridN} אותיות רחבות. הרוחב שלהן ${n(f.gridW)} ע״ק (בלוח 3)`];
      if (f.gridRoof) parts.push(`הגג ${n(f.gridRoof)} ע״ק (בלוח 1)`);
      if (f.gridGap) parts.push(`החלל ${n(f.gridGap)} ע״ק (בלוח מעט יותר מ־1)`);
      return parts.join(', ') + '.' + (f.gridMarks ? ` ${f.gridMarks} אותיות רחוקות מהריבוע מסומנות ב־9 משבצות סגולות.` : '');
    } }
  };

  // קודם מנסים רק את אזור הקלף; אם התוצאה לא נראית כמו מזוזה שלמה (למשל נבחר דף אחר), בודקים את כל התמונה
  async function analyze(file, opt) {
    const q = r => r.facts.lines - r.facts.cvGap * 20;
    let a = null, err = null;
    // צילום שחתכו באפליקציה: כבר אין בו רקע, אז לא מחפשים בו את הקלף (החיפוש מתבלבל בלי רקע)
    if (file && /-crop\.jpg$/.test(file.name || '')) {
      try { return await analyzeOnce(file, { ...opt, nocrop: true }); } catch (e) { err = e; }
    }
    try { a = await analyzeOnce(file, opt); } catch (e) { err = err || e; }
    if (a && a.facts.lines >= 15 && a.facts.cvGap <= 0.6) return a;
    let b = null;
    try { b = await analyzeOnce(file, { ...opt, nocrop: true }); } catch (e) { if (!a) throw err || e; }
    if (!a) return b; if (!b) return a;
    return q(b) > q(a) ? b : a;
  }

  return { analyze, METRICS, findParchment };
})();
