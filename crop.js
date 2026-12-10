// חיתוך צילום לפני המדידה: אחרי שמצלמים או בוחרים מהגלריה, נפתח מסך שבו גוררים את הפינות
// ומשאירים רק את הכתב. ככה רקע, צללים וקצוות מטושטשים לא מבלבלים את המדידה.
// עובד על כל כפתורי הצילום באפליקציה, בלי לשנות את המסכים עצמם.
(function () {
  'use strict';
  const MAX_OUT = 4000; // הצד הארוך של התמונה אחרי החיתוך, כדי לא להעמיס על הטלפון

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
  .crop-ov__stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:14px;touch-action:none;user-select:none;-webkit-user-select:none}
  .crop-ov__wrap{position:relative;overflow:hidden;line-height:0}
  .crop-ov__wrap canvas{display:block;max-width:100%;max-height:100%}
  .crop-ov__box{position:absolute;border:2px solid #fff;box-shadow:0 0 0 9999px rgba(0,0,0,.6);cursor:move;touch-action:none}
  .crop-ov__box::before,.crop-ov__box::after{content:"";position:absolute;inset:33.33% 0;border-top:1px solid rgba(255,255,255,.35);border-bottom:1px solid rgba(255,255,255,.35);pointer-events:none}
  .crop-ov__box::after{inset:0 33.33%;border:0;border-left:1px solid rgba(255,255,255,.35);border-right:1px solid rgba(255,255,255,.35)}
  .crop-ov__h{position:absolute;width:34px;height:34px;touch-action:none}
  .crop-ov__h::after{content:"";position:absolute;width:18px;height:18px;border:4px solid var(--accent,#2aa198);background:transparent}
  .crop-ov__h[data-h=nw]{top:-12px;left:-12px;cursor:nwse-resize}.crop-ov__h[data-h=nw]::after{top:8px;left:8px;border-right:0;border-bottom:0}
  .crop-ov__h[data-h=ne]{top:-12px;right:-12px;cursor:nesw-resize}.crop-ov__h[data-h=ne]::after{top:8px;right:8px;border-left:0;border-bottom:0}
  .crop-ov__h[data-h=sw]{bottom:-12px;left:-12px;cursor:nesw-resize}.crop-ov__h[data-h=sw]::after{bottom:8px;left:8px;border-right:0;border-top:0}
  .crop-ov__h[data-h=se]{bottom:-12px;right:-12px;cursor:nwse-resize}.crop-ov__h[data-h=se]::after{bottom:8px;right:8px;border-left:0;border-top:0}
  .crop-ov__bar{display:flex;flex-wrap:wrap;gap:8px;padding:10px 16px calc(14px + env(safe-area-inset-bottom))}
  .crop-ov__bar button{flex:1 1 140px;min-height:48px;border-radius:14px;font:inherit;font-size:16px;font-weight:700;cursor:pointer;border:1px solid #555;background:#222;color:#fff}
  .crop-ov__bar button.go{flex-basis:100%;background:var(--accent,#2aa198);border-color:transparent}
  `;

  // פותח את מסך החיתוך. מחזיר קובץ חדש, או את הקובץ המקורי ("בלי חיתוך"), או null ("ביטול")
  async function open(file) {
    if (!document.getElementById('crop-css')) { const s = document.createElement('style'); s.id = 'crop-css'; s.textContent = CSS; document.head.append(s); }
    const url = URL.createObjectURL(file);
    let src;
    try { src = await loadImage(url); } catch { URL.revokeObjectURL(url); return file; }
    // קנבס שמחזיק את התמונה (אחרי סיבוב, אם היה)
    let full = document.createElement('canvas');
    full.width = src.naturalWidth; full.height = src.naturalHeight; full.getContext('2d').drawImage(src, 0, 0);
    URL.revokeObjectURL(url);

    const ov = document.createElement('div');
    ov.className = 'crop-ov';
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'חיתוך הצילום');
    ov.innerHTML = `<div class="crop-ov__top"><b>חיתוך הצילום</b>
        <p>גרור את הפינות כך שיישאר רק הכתב, בלי שוליים ובלי רקע. ככה המדידה מדויקת יותר.</p></div>
      <div class="crop-ov__stage"><div class="crop-ov__wrap"><canvas></canvas>
        <div class="crop-ov__box"><i class="crop-ov__h" data-h="nw"></i><i class="crop-ov__h" data-h="ne"></i><i class="crop-ov__h" data-h="sw"></i><i class="crop-ov__h" data-h="se"></i></div></div></div>
      <div class="crop-ov__bar"><button class="go" data-c="ok">המשך עם החיתוך</button>
        <button data-c="rot">סיבוב</button><button data-c="all">בלי חיתוך</button><button data-c="no">ביטול</button></div>`;
    document.body.append(ov);
    const prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    const stage = ov.querySelector('.crop-ov__stage'), view = ov.querySelector('canvas'), boxEl = ov.querySelector('.crop-ov__box');

    let W = 0, H = 0, box = null; // גודל התצוגה, והמלבן בפיקסלים של התצוגה
    function layout(reset) {
      const sw = stage.clientWidth - 28, sh = stage.clientHeight - 28;
      const k = Math.min(sw / full.width, sh / full.height, 1);
      const old = { W, H };
      W = Math.max(1, Math.round(full.width * k)); H = Math.max(1, Math.round(full.height * k));
      view.width = W; view.height = H; view.style.width = W + 'px'; view.style.height = H + 'px';
      view.getContext('2d').drawImage(full, 0, 0, W, H);
      if (reset || !box) { const m = 0.04; box = { x: W * m, y: H * m, w: W * (1 - 2 * m), h: H * (1 - 2 * m) }; }
      else { const fx = W / old.W, fy = H / old.H; box = { x: box.x * fx, y: box.y * fy, w: box.w * fx, h: box.h * fy }; }
      draw();
    }
    function draw() { Object.assign(boxEl.style, { left: box.x + 'px', top: box.y + 'px', width: box.w + 'px', height: box.h + 'px' }); }
    requestAnimationFrame(() => layout(true));
    const onResize = () => layout(false);
    addEventListener('resize', onResize);

    // גרירה: פינה משנה גודל, האמצע מזיז
    const MIN = 40;
    let drag = null;
    boxEl.addEventListener('pointerdown', e => {
      e.preventDefault();
      const hnd = e.target.closest('[data-h]');
      drag = { h: hnd ? hnd.dataset.h : 'move', x: e.clientX, y: e.clientY, b: { ...box }, id: e.pointerId };
      boxEl.setPointerCapture(e.pointerId);
    });
    boxEl.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y, b = drag.b;
      let { x, y, w, h } = b;
      if (drag.h === 'move') { x = Math.min(Math.max(0, b.x + dx), W - b.w); y = Math.min(Math.max(0, b.y + dy), H - b.h); }
      else {
        if (drag.h.includes('w')) { x = Math.min(Math.max(0, b.x + dx), b.x + b.w - MIN); w = b.x + b.w - x; }
        if (drag.h.includes('e')) { w = Math.min(Math.max(MIN, b.w + dx), W - b.x); }
        if (drag.h.includes('n')) { y = Math.min(Math.max(0, b.y + dy), b.y + b.h - MIN); h = b.y + b.h - y; }
        if (drag.h.includes('s')) { h = Math.min(Math.max(MIN, b.h + dy), H - b.y); }
      }
      box = { x, y, w, h }; draw();
    });
    const end = () => { drag = null; };
    boxEl.addEventListener('pointerup', end); boxEl.addEventListener('pointercancel', end);

    return new Promise(resolve => {
      function close(v) { removeEventListener('resize', onResize); document.body.style.overflow = prevOverflow; ov.remove(); resolve(v); }
      ov.querySelector('.crop-ov__bar').addEventListener('click', e => {
        const c = e.target.closest('[data-c]'); if (!c) return;
        const act = c.dataset.c;
        if (act === 'rot') { full = rotate(full); layout(true); return; }
        if (act === 'no') { close(null); return; }
        // "בלי חיתוך" אחרי סיבוב עדיין צריך לשמור את הסיבוב, אז חותכים את כל התמונה
        const whole = act === 'all';
        const k = full.width / W;
        const sx = whole ? 0 : Math.round(box.x * k), sy = whole ? 0 : Math.round(box.y * k);
        const sw = whole ? full.width : Math.round(box.w * k), sh = whole ? full.height : Math.round(box.h * k);
        if (whole && full.width === src.naturalWidth && full.height === src.naturalHeight) { close(file); return; }
        const z = Math.min(1, MAX_OUT / Math.max(sw, sh));
        const out = document.createElement('canvas'); out.width = Math.round(sw * z); out.height = Math.round(sh * z);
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
