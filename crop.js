// חיתוך צילום לפני המדידה: אחרי שמצלמים או בוחרים מהגלריה, נפתח מסך שבו גוררים את הפינות
// ומשאירים רק את הכתב. ככה רקע, צללים וקצוות מטושטשים לא מבלבלים את המדידה.
// אפשר להגדיל עם שתי אצבעות (או גלגלת בעכבר), ואחרי הגדלה להזיז את התמונה באצבע אחת.
// עובד על כל כפתורי הצילום באפליקציה, בלי לשנות את המסכים עצמם.
(function () {
  'use strict';
  const MAX_OUT = 4000;  // הצד הארוך של התמונה אחרי החיתוך, כדי לא להעמיס על הטלפון
  const MAX_VIEW = 2400; // הצד הארוך של התמונה שמוצגת, כדי שתהיה חדה גם בהגדלה
  const MAX_ZOOM = 8;

  function loadImage(src) {
    return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  }

  // מסובבים ב־90 מעלות על קנבס, ומחזירים קנבס חדש
  function rotate(src) {
    const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height;
    const c = document.createElement('canvas'); c.width = h; c.height = w;
    const g = c.getContext('2d'); g.translate(h, 0); g.rotate(Math.PI / 2); g.drawImage(src, 0, 0);
    return c;
  }

  const CSS = `
  .crop-ov{position:fixed;inset:0;z-index:9999;background:#111;color:#fff;display:flex;flex-direction:column;font-family:inherit;direction:rtl}
  .crop-ov__top{padding:14px 16px 8px}
  .crop-ov__top b{font-size:19px}
  .crop-ov__top p{margin:4px 0 0;font-size:15px;color:#ccc;line-height:1.5}
  .crop-ov__stage{flex:1;min-height:0;margin:8px 14px;position:relative;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab}
  .crop-ov__stage canvas{position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:none}
  .crop-ov__box{position:absolute;border:2px solid #fff;box-shadow:0 0 0 9999px rgba(0,0,0,.6);cursor:move;touch-action:none}
  .crop-ov__box::before,.crop-ov__box::after{content:"";position:absolute;inset:33.33% 0;border-top:1px solid rgba(255,255,255,.35);border-bottom:1px solid rgba(255,255,255,.35);pointer-events:none}
  .crop-ov__box::after{inset:0 33.33%;border:0;border-left:1px solid rgba(255,255,255,.35);border-right:1px solid rgba(255,255,255,.35)}
  .crop-ov__h{position:absolute;width:34px;height:34px;touch-action:none}
  .crop-ov__h::after{content:"";position:absolute;width:18px;height:18px;border:4px solid var(--accent,#2aa198);background:transparent}
  .crop-ov__h[data-h=nw]{top:-12px;left:-12px;cursor:nwse-resize}.crop-ov__h[data-h=nw]::after{top:8px;left:8px;border-right:0;border-bottom:0}
  .crop-ov__h[data-h=ne]{top:-12px;right:-12px;cursor:nesw-resize}.crop-ov__h[data-h=ne]::after{top:8px;right:8px;border-left:0;border-bottom:0}
  .crop-ov__h[data-h=sw]{bottom:-12px;left:-12px;cursor:nesw-resize}.crop-ov__h[data-h=sw]::after{bottom:8px;left:8px;border-right:0;border-top:0}
  .crop-ov__h[data-h=se]{bottom:-12px;right:-12px;cursor:nwse-resize}.crop-ov__h[data-h=se]::after{bottom:8px;right:8px;border-left:0;border-top:0}
  .crop-ov__zoom{position:absolute;bottom:10px;left:10px;display:flex;gap:6px;z-index:2}
  .crop-ov__zoom button{width:44px;height:44px;border-radius:50%;border:1px solid #666;background:rgba(20,20,20,.85);color:#fff;font:inherit;font-size:24px;line-height:1;cursor:pointer}
  .crop-ov__zl{position:absolute;top:10px;left:10px;z-index:2;background:rgba(20,20,20,.85);border-radius:10px;padding:4px 10px;font-size:15px;direction:ltr;display:none}
  .crop-ov__bar{display:flex;flex-wrap:wrap;gap:8px;padding:6px 16px calc(14px + env(safe-area-inset-bottom))}
  .crop-ov__bar button{flex:1 1 140px;min-height:48px;border-radius:14px;font:inherit;font-size:16px;font-weight:700;cursor:pointer;border:1px solid #555;background:#222;color:#fff}
  .crop-ov__bar button.go{flex-basis:100%;background:var(--accent,#2aa198);border-color:transparent}
  `;

  // פותח את מסך החיתוך. מחזיר קובץ חדש, או את הקובץ המקורי ("בלי חיתוך"), או null ("ביטול")
  async function open(file) {
    if (!document.getElementById('crop-css')) { const s = document.createElement('style'); s.id = 'crop-css'; s.textContent = CSS; document.head.append(s); }
    const url = URL.createObjectURL(file);
    let src;
    try { src = await loadImage(url); } catch { URL.revokeObjectURL(url); return file; }
    // קנבס שמחזיק את התמונה המלאה (אחרי סיבוב, אם היה)
    let full = document.createElement('canvas');
    full.width = src.naturalWidth; full.height = src.naturalHeight; full.getContext('2d').drawImage(src, 0, 0);
    URL.revokeObjectURL(url);

    const ov = document.createElement('div');
    ov.className = 'crop-ov';
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'חיתוך הצילום');
    ov.innerHTML = `<div class="crop-ov__top"><b>חיתוך הצילום</b>
        <p>גרור את הפינות כך שיישאר רק הכתב. להגדלה: שתי אצבעות על התמונה, או הכפתור +. אחרי הגדלה, אצבע אחת מזיזה את התמונה.</p></div>
      <div class="crop-ov__stage"><canvas></canvas>
        <div class="crop-ov__box"><i class="crop-ov__h" data-h="nw"></i><i class="crop-ov__h" data-h="ne"></i><i class="crop-ov__h" data-h="sw"></i><i class="crop-ov__h" data-h="se"></i></div>
        <span class="crop-ov__zl"></span>
        <div class="crop-ov__zoom"><button type="button" data-z="in" aria-label="הגדלה">+</button><button type="button" data-z="out" aria-label="הקטנה">−</button></div></div>
      <div class="crop-ov__bar"><button class="go" data-c="ok">המשך עם החיתוך</button>
        <button data-c="rot">סיבוב</button><button data-c="all">בלי חיתוך</button><button data-c="no">ביטול</button></div>`;
    document.body.append(ov);
    const prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    const stage = ov.querySelector('.crop-ov__stage'), view = ov.querySelector('canvas'), boxEl = ov.querySelector('.crop-ov__box'), zl = ov.querySelector('.crop-ov__zl');

    // SW,SH: גודל המסך. W,H: גודל התמונה בהגדלה 1. z,tx,ty: ההגדלה וההזזה. box: המסגרת, בנקודות של המסך
    let SW = 0, SH = 0, W = 0, H = 0, z = 1, tx = 0, ty = 0, box = null;
    const img = () => ({ x: tx, y: ty, w: W * z, h: H * z });
    // האזור שרואים מהתמונה: המסגרת חייבת להישאר בתוכו
    const vis = () => { const r = img(); const x0 = Math.max(0, r.x), y0 = Math.max(0, r.y); return { x0, y0, x1: Math.min(SW, r.x + r.w), y1: Math.min(SH, r.y + r.h) }; };

    function clampView() {
      const r = img();
      tx = r.w <= SW ? (SW - r.w) / 2 : Math.min(0, Math.max(SW - r.w, tx));
      ty = r.h <= SH ? (SH - r.h) / 2 : Math.min(0, Math.max(SH - r.h, ty));
    }
    function clampBox() {
      const v = vis(); const MIN = 40;
      let { x, y, w, h } = box;
      w = Math.min(Math.max(MIN, w), v.x1 - v.x0); h = Math.min(Math.max(MIN, h), v.y1 - v.y0);
      x = Math.min(Math.max(v.x0, x), v.x1 - w); y = Math.min(Math.max(v.y0, y), v.y1 - h);
      box = { x, y, w, h };
    }
    function draw() {
      view.style.transform = `translate(${tx}px,${ty}px) scale(${z})`;
      Object.assign(boxEl.style, { left: box.x + 'px', top: box.y + 'px', width: box.w + 'px', height: box.h + 'px' });
      zl.style.display = z > 1.01 ? 'block' : 'none'; zl.textContent = '×' + (Math.round(z * 10) / 10);
    }
    function layout(reset) {
      const oSW = SW, oSH = SH;
      SW = stage.clientWidth; SH = stage.clientHeight;
      const k = Math.min(SW / full.width, SH / full.height);
      W = full.width * k; H = full.height * k;
      if (reset) {
        const r = Math.min(1, MAX_VIEW / Math.max(full.width, full.height));
        view.width = Math.round(full.width * r); view.height = Math.round(full.height * r);
        view.getContext('2d').drawImage(full, 0, 0, view.width, view.height);
        z = 1;
      }
      view.style.width = W + 'px'; view.style.height = H + 'px';
      if (reset || !box) { clampView(); const m = 0.04, r = img(); box = { x: r.x + r.w * m, y: r.y + r.h * m, w: r.w * (1 - 2 * m), h: r.h * (1 - 2 * m) }; }
      else { tx += (SW - oSW) / 2; ty += (SH - oSH) / 2; box.x += (SW - oSW) / 2; box.y += (SH - oSH) / 2; clampView(); }
      clampBox(); draw();
    }
    // הגדלה סביב נקודה במסך (cx,cy): הנקודה שמתחת לאצבעות נשארת במקום
    function zoomAt(nz, cx, cy) {
      nz = Math.min(MAX_ZOOM, Math.max(1, nz));
      const ix = (cx - tx) / z, iy = (cy - ty) / z;
      z = nz; tx = cx - ix * z; ty = cy - iy * z;
      clampView(); clampBox(); draw();
    }
    layout(true); // המסך כבר בעמוד, אז הגודל שלו ידוע
    const onResize = () => layout(false);
    addEventListener('resize', onResize);

    // מגע: שתי אצבעות מגדילות, אצבע אחת על המסגרת מזיזה או משנה אותה, ומחוץ למסגרת מזיזה את התמונה
    const pts = new Map();
    let g = null; // הפעולה הנוכחית
    const local = e => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    function startOne(e) {
      const p = local(e);
      const hnd = e.target.closest && e.target.closest('[data-h]');
      // בהגדלה, גרירה בתוך המסגרת מזיזה את התמונה מתחתיה (המסגרת ממלאת את המסך ואין איפה לגרור מחוצה לה)
      if (hnd || (e.target.closest('.crop-ov__box') && z <= 1.01)) g = { t: 'box', h: hnd ? hnd.dataset.h : 'move', p, b: { ...box } };
      else g = { t: 'pan', p, tx, ty };
    }
    function startPinch() {
      const [a, b] = [...pts.values()];
      g = { t: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y) || 1, m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, z, tx, ty };
    }
    stage.addEventListener('pointerdown', e => {
      if (!box || e.target.closest('.crop-ov__zoom')) return;
      e.preventDefault();
      pts.set(e.pointerId, local(e));
      try { stage.setPointerCapture(e.pointerId); } catch { /* ריק */ }
      if (pts.size === 2) startPinch(); else if (pts.size === 1) startOne(e);
    });
    stage.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId) || !g) return;
      const p = local(e); pts.set(e.pointerId, p);
      if (g.t === 'pinch' && pts.size >= 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const nz = Math.min(MAX_ZOOM, Math.max(1, g.z * d / g.d));
        const ix = (g.m.x - g.tx) / g.z, iy = (g.m.y - g.ty) / g.z; // הנקודה בתמונה שהייתה בין האצבעות
        z = nz; tx = m.x - ix * z; ty = m.y - iy * z;
        clampView(); clampBox(); draw();
      } else if (g.t === 'pan') {
        tx = g.tx + p.x - g.p.x; ty = g.ty + p.y - g.p.y; clampView(); clampBox(); draw();
      } else if (g.t === 'box') {
        const dx = p.x - g.p.x, dy = p.y - g.p.y, b = g.b, v = vis(), MIN = 40;
        let { x, y, w, h } = b;
        if (g.h === 'move') { x = Math.min(Math.max(v.x0, b.x + dx), v.x1 - b.w); y = Math.min(Math.max(v.y0, b.y + dy), v.y1 - b.h); }
        else {
          if (g.h.includes('w')) { x = Math.min(Math.max(v.x0, b.x + dx), b.x + b.w - MIN); w = b.x + b.w - x; }
          if (g.h.includes('e')) { w = Math.min(Math.max(MIN, b.w + dx), v.x1 - b.x); }
          if (g.h.includes('n')) { y = Math.min(Math.max(v.y0, b.y + dy), b.y + b.h - MIN); h = b.y + b.h - y; }
          if (g.h.includes('s')) { h = Math.min(Math.max(MIN, b.h + dy), v.y1 - b.y); }
        }
        box = { x, y, w, h }; draw();
      }
    });
    const end = e => {
      pts.delete(e.pointerId);
      if (pts.size === 1) { // נשארה אצבע אחת אחרי הגדלה: ממשיכים להזיז את התמונה ממנה
        const p = [...pts.values()][0]; g = { t: 'pan', p, tx, ty };
      } else if (!pts.size) g = null;
    };
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
    // גלגלת בעכבר, ותנועת צביטה במשטח מגע של מחשב
    stage.addEventListener('wheel', e => { e.preventDefault(); if (!box) return; const p = local(e); zoomAt(z * Math.exp(-e.deltaY * 0.0025), p.x, p.y); }, { passive: false });
    // כפתורי + ו־−: מגדילים סביב מרכז המסגרת
    ov.querySelector('.crop-ov__zoom').addEventListener('click', e => {
      const b = e.target.closest('[data-z]'); if (!b || !box) return;
      zoomAt(z * (b.dataset.z === 'in' ? 1.5 : 1 / 1.5), box.x + box.w / 2, box.y + box.h / 2);
    });

    return new Promise(resolve => {
      function close(v) { removeEventListener('resize', onResize); document.body.style.overflow = prevOverflow; ov.remove(); resolve(v); }
      ov.querySelector('.crop-ov__bar').addEventListener('click', e => {
        const c = e.target.closest('[data-c]'); if (!c) return;
        const act = c.dataset.c;
        if (act === 'rot') { full = rotate(full); layout(true); return; }
        if (act === 'no') { close(null); return; }
        const whole = act === 'all';
        if (whole && full.width === src.naturalWidth && full.height === src.naturalHeight) { close(file); return; }
        // מהמסגרת במסך לפיקסלים בתמונה המלאה ("בלי חיתוך" אחרי סיבוב שומר את הסיבוב)
        const k = full.width / (W * z);
        let sx = 0, sy = 0, sw = full.width, sh = full.height;
        if (!whole) {
          sx = Math.max(0, Math.round((box.x - tx) * k)); sy = Math.max(0, Math.round((box.y - ty) * k));
          sw = Math.min(full.width - sx, Math.round(box.w * k)); sh = Math.min(full.height - sy, Math.round(box.h * k));
        }
        const s = Math.min(1, MAX_OUT / Math.max(sw, sh));
        const out = document.createElement('canvas'); out.width = Math.max(1, Math.round(sw * s)); out.height = Math.max(1, Math.round(sh * s));
        out.getContext('2d').drawImage(full, sx, sy, sw, sh, 0, 0, out.width, out.height);
        out.toBlob(b => close(b ? new File([b], (file.name || 'photo').replace(/\.\w+$/, '') + '-crop.jpg', { type: 'image/jpeg' }) : file), 'image/jpeg', 0.93);
      });
    });
  }

  // תופסים כל בחירה של צילום לפני שהמסך מקבל אותה, ומחליפים בצילום החתוך
  const WATCH = '[data-q-file],[data-check-file],[data-cmp-file],[data-drill-file],[data-photo]';
  let passing = null;
  document.addEventListener('change', async e => {
    const inp = e.target;
    if (!(inp instanceof HTMLInputElement) || inp.type !== 'file' || !inp.matches(WATCH)) return;
    if (passing === inp) return; // זה הצילום החתוך שאנחנו מעבירים הלאה
    const f = inp.files && inp.files[0];
    if (!f || !/^image\//.test(f.type || 'image/')) return;
    e.stopImmediatePropagation();
    const out = await open(f);
    if (!out) { inp.value = ''; return; }
    try { const dt = new DataTransfer(); dt.items.add(out); inp.files = dt.files; } catch { /* דפדפן ישן: ממשיכים עם המקור */ }
    passing = inp;
    try { inp.dispatchEvent(new Event('change', { bubbles: true })); } finally { passing = null; }
  }, true);

  window.StamCrop = { open };
})();
