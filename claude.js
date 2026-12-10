// המורה של קלוד: חוות דעת על הצילומים, ושאלות חופשיות על כתיבת סת״ם.
// כשהאפליקציה פתוחה בתוך קלוד (claude.ai או אפליקציית קלוד), קלוד עונה כאן בתוך האפליקציה, על חשבון המנוי.
// מחוץ לקלוד, הכפתור שולח את הצילום והשאלה לאפליקציית קלוד בטלפון (שיתוף), כך שאין צורך במפתח או בתשלום.
window.StamAI = (function () {
  const CLAUDE_URL = 'https://claude.ai/artifact/3SQezn5b69WK6yvYSN1q5h'; // האפליקציה בתוך קלוד
  let sample = null, downloads = null;
  const kinds = {};
  const chat = { msgs: [], img: null, busy: false, err: '' };

  // מתחברים ליכולות של קלוד, אם האפליקציה רצה בתוכו
  let tries = 0;
  (function connect() {
    if (window.top === window && tries === 0 && !window.claude) return; // לא בתוך קלוד
    if (window.claude && typeof window.claude.use === 'function') {
      window.claude.use('sample').then(s => { sample = s; if (s) LazyApp.helpers.render(); }).catch(() => {});
      window.claude.use('downloads').then(d => { downloads = d; }).catch(() => {});
    } else if (++tries < 10) setTimeout(connect, 500);
  })();
  // הורדת קובץ בתוך קלוד (שם הורדה רגילה חסומה)
  window.StamClaudeDownload = async (blob, name) => {
    if (!downloads) return false;
    try { await downloads.save({ filename: name, data: blob }); return true; }
    catch (e) { if (e && e.code === 'declined') return true; return false; }
  };

  // תמונה שמורה (data:) לקובץ, בלי fetch (בתוך קלוד fetch לכתובות כאלה חסום)
  const toBlob = async url => {
    if (!String(url).startsWith('data:')) return (await fetch(url)).blob();
    const [head, b64] = url.split(','); const bin = atob(b64); const a = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return new Blob([a], { type: (head.match(/data:([^;]+)/) || [])[1] || 'image/jpeg' });
  };
  window.StamBlob = toBlob;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // ההקשר שקלוד מקבל: הכללים מחומרי הלימוד של המשתמש, עם חוות הדעת
  function rulesText(h, filter) {
    return (h.rows.rules || []).filter(filter || (() => true)).map(r => `- ${r.title}${r.text ? ': ' + r.text : ''}${r.opinion ? ' (הערה: ' + r.opinion + ')' : ''}`).join('\n');
  }
  const BASE = `אתה מורה ותיק ומומחה לכתיבת סת״ם (ספרי תורה, תפילין ומזוזות), שעוזר לסופר להשתפר בכתב שלו.
כתוב בעברית פשוטה וחמה, במשפטים קצרים, בגובה העיניים. בלי כותרות, בלי סימני markdown, בלי כוכביות ובלי אימוג'ים. רשימות כותבים כ־1. 2. 3.
אל תפסוק כשרות או פסלות. אם משהו נראה חשוד הלכתית (אותיות נוגעות, אות שצורתה משתנה), כתוב שכדאי להראות למגיה או לרב.
תסתמך על הכללים מחומרי הלימוד שלמטה. אם אתה לא בטוח במשהו בתמונה, אמור את זה ואל תמציא.
מבנה האות: כל אות בנויה על 9 משבצות, 3 שורות (גג, חלל, מושב) ו־3 עמודות. רוחב אות רחבה כמו ב׳ הוא 3 עובי קולמוס (ע״ק), הגג והמושב בעובי קולמוס, והחלל קצת יותר מקולמוס.`;

  // כפתור ותשובה, לשימוש בכל מסך. target הוא אובייקט התוצאה, ושם נשמרת התשובה
  function block(h, target, kind) {
    if (!target || !kinds[kind]) return '';
    const a = target.ai;
    if (!sample) {
      return `<section class="card set" style="border:1px dashed var(--accent)">
        <b>${h.icon('star')} רוצה חוות דעת של קלוד על הצילום?</b>
        <p class="muted" style="margin:6px 0 10px;font-size:15px">כפתור השליחה פותח את רשימת השיתוף. בוחרים בה את אפליקציית קלוד, והצילום והשאלה כבר בפנים.</p>
        <button class="btn btn--ghost" data-ai-share="${kind}" style="width:100%">${h.icon('star')}שליחה לקלוד</button></section>`;
    }
    if (!a) return `<button class="btn btn--ghost" data-ai-run="${kind}" style="width:100%;margin:0 0 14px">${h.icon('star')}חוות דעת של קלוד על הצילום</button>`;
    return `<section class="card set" style="border:2px solid var(--accent)">
        <h3 style="margin:0 0 8px">${h.icon('star')} מה קלוד אומר</h3>
        ${a.err ? `<p style="margin:0;color:var(--c-red)">${esc(a.err)}</p>` : `<div data-ai-live style="white-space:pre-wrap;font-size:16px;line-height:1.7">${esc(a.text || 'קלוד מסתכל על הצילום...')}</div>`}
        ${a.busy ? '' : `<button class="btn btn--ghost btn--sm" data-ai-run="${kind}" style="margin-top:10px">שאל שוב</button>`}
        <p class="muted" style="font-size:13px;margin:8px 0 0">זו חוות דעת של בינה מלאכותית, לא פסק כשרות. אפשר לטעות.</p>
      </section>`;
  }

  async function run(kind) {
    const k = kinds[kind]; if (!k || !sample) return;
    const h = LazyApp.helpers;
    const job = k(h); if (!job) return;
    const t = job.target;
    t.ai = { busy: true, text: '', err: '' }; h.render();
    try {
      const images = await Promise.all((job.images || []).map(toBlob));
      const res = await sample(BASE + '\n\nהכללים מחומרי הלימוד:\n' + (job.rules || rulesText(h)) + '\n\n' + job.prompt, {
        images, modelTier: 'complex', cache: false,
        onText: ({ text }) => { t.ai.text = text; const el = document.querySelector('[data-ai-live]'); if (el) el.textContent = text; }
      });
      t.ai = { busy: false, text: (res.text || '').trim(), err: '' };
      if (job.done) job.done(t.ai.text);
    } catch (e) {
      t.ai = { busy: false, text: '', err: e && e.code === 'rate_limited' ? 'קלוד עמוס כרגע. נסה שוב בעוד כמה דקות.' : e && e.code === 'not_granted' ? 'לא אישרת לאפליקציה לשאול את קלוד. אפשר לאשר בפעם הבאה שתלחץ.' : 'לא הצלחתי לקבל תשובה מקלוד. נסה שוב.' };
    }
    h.render();
  }

  // מחוץ לקלוד: שולחים את הצילום והשאלה לאפליקציית קלוד דרך השיתוף של הטלפון
  async function share(kind) {
    const k = kinds[kind]; if (!k) return;
    const h = LazyApp.helpers;
    const job = k(h); if (!job) return;
    const text = BASE.split('\n')[0] + '\n\n' + job.prompt;
    try {
      const files = await Promise.all((job.images || []).slice(0, 1).map(async (u, i) => new File([await toBlob(u)], `צילום-${i + 1}.jpg`, { type: 'image/jpeg' })));
      if (navigator.canShare && navigator.canShare({ files, text })) { await navigator.share({ files, text }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); } catch { /* ריק */ }
    h.toast('השאלה הועתקה. מדביקים אותה בקלוד, ומצרפים את הצילום.');
    window.open(CLAUDE_URL, '_blank');
  }

  document.addEventListener('click', e => {
    const r = e.target.closest('[data-ai-run]'); if (r) { run(r.dataset.aiRun); return; }
    const s = e.target.closest('[data-ai-share]'); if (s) { share(s.dataset.aiShare); return; }
  });

  // מסך "שאל את קלוד": שיחה חופשית, עם אפשרות לצרף צילום
  LazyApp.view('ask', (params, h) => {
    if (!sample) {
      return `${h.top('המורה של קלוד', 'שאלות על הכתב, עם צילום או בלי')}
        <section class="card set"><h3 style="margin-top:0">המורה זמין כשהאפליקציה פתוחה בתוך קלוד</h3>
          <p style="margin:0 0 12px">בתוך קלוד אפשר לשאול כל שאלה על הכתב, לצרף צילום, ולקבל תשובה מיד, על חשבון המנוי שלך. בלי מפתח ובלי תשלום נוסף.</p>
          <p class="muted" style="margin:0 0 12px;font-size:15px">כאן, מחוץ לקלוד, אפשר לשלוח כל צילום לאפליקציית קלוד בכפתור "שליחה לקלוד" שבמסכי הבדיקה וההשוואה.</p>
          <a class="btn" href="${CLAUDE_URL}" target="_blank" rel="noopener" style="width:100%">${h.icon('star')}פתיחת האפליקציה בתוך קלוד</a>
          <p class="muted" style="margin:10px 0 0;font-size:14px">הנתונים בכל מקום נשמרים בנפרד. כדי להעביר אותם: שומרים גיבוי בהגדרות כאן, ומשחזרים אותו שם.</p></section>
        <div style="height:90px"></div>`;
    }
    const bubble = m => `<div style="display:flex;justify-content:${m.role === 'user' ? 'flex-start' : 'flex-end'};margin:0 0 10px">
        <div style="max-width:88%;padding:10px 14px;border-radius:16px;${m.role === 'user' ? 'background:var(--accent);color:#fff' : 'background:var(--surface,#fff);border:1px solid var(--line)'}">
          ${m.img ? `<img src="${m.img}" data-zoom alt="הצילום ששלחת" style="max-width:180px;border-radius:10px;display:block;margin-bottom:6px;cursor:zoom-in">` : ''}
          <div ${m.live ? 'data-ai-chat-live' : ''} style="white-space:pre-wrap;font-size:16px;line-height:1.7">${esc(m.text || (m.live ? 'קלוד חושב...' : ''))}</div></div></div>`;
    const ideas = ['איך משפרים את החדות בסוף הירך?', 'מה ההבדל בין ד׳ לר׳ בכתב?', 'איך מחזיקים את הקולמוס נכון לגגות עבים?', 'תן לי תוכנית תרגול לשבוע'];
    return `${h.top('המורה של קלוד', 'שאלות על הכתב, עם צילום או בלי')}
      ${chat.msgs.length ? '' : `<section class="card set"><p style="margin:0 0 10px">שאל כל שאלה על הכתב. אפשר לצרף צילום של אות, שורה או מזוזה. קלוד מכיר את הכללים מהחומרים שלך ואת המדידות האחרונות.</p>
        <div style="display:flex;flex-wrap:wrap;gap:8px">${ideas.map(q => `<button class="chip-btn" data-ask-idea="${esc(q)}">${esc(q)}</button>`).join('')}</div></section>`}
      <div>${chat.msgs.map(bubble).join('')}</div>
      ${chat.err ? `<p style="color:var(--c-red)">${esc(chat.err)}</p>` : ''}
      <section class="card set" style="position:sticky;bottom:84px">
        ${chat.img ? `<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px"><img src="${chat.img}" alt="צילום מצורף" style="width:56px;height:56px;object-fit:cover;border-radius:8px"><button class="btn btn--ghost btn--sm" data-ask-unimg>הסרת הצילום</button></div>` : ''}
        <textarea data-ask-text rows="2" placeholder="מה תרצה לשאול?" style="width:100%;font-size:16px;padding:10px;border-radius:12px;border:1px solid var(--line);resize:vertical;font-family:inherit" ${chat.busy ? 'disabled' : ''}></textarea>
        <div style="display:flex;gap:8px;margin-top:8px">
          <button class="btn" data-ask-send style="flex:1" ${chat.busy ? 'disabled' : ''}>${chat.busy ? 'קלוד עונה...' : 'שליחה'}</button>
          <label class="btn btn--ghost" style="cursor:pointer" aria-label="צילום במצלמה">${h.icon('camera')}<input type="file" accept="image/*" capture="environment" data-ask-img hidden></label>
          <label class="btn btn--ghost" style="cursor:pointer" aria-label="תמונה מהגלריה">${h.icon('file')}<input type="file" accept="image/*" data-ask-img hidden></label>
          ${chat.msgs.length ? '<button class="btn btn--ghost" data-ask-clear>שיחה חדשה</button>' : ''}
        </div>
      </section>
      <div style="height:90px"></div>`;
  });

  // מה קלוד יודע על המצב שלך: המדידות האחרונות לפי תחום, והאותיות שצריכות עבודה
  function myState(h) {
    const areas = (h.rows.areas || []).map(a => `${a.name}: ${a.status || 'עוד לא נמדד'}`).join(', ');
    const weak = (h.rows.letters || []).filter(l => l.status === 'צריך עבודה').map(l => l.letter).join(' ');
    const last = [...(h.rows.checks || [])].filter(c => !c._sample).sort((a, b) => String(b.when).localeCompare(String(a.when)))[0];
    return `המצב של הסופר: תחומים: ${areas}.${weak ? ` אותיות שצריכות עבודה: ${weak}.` : ''}${last ? ` בדיקת מזוזה אחרונה (${last.when}): ציון ${last.total}, הכי חשוב לשפר: ${last.top1 || ''}.` : ''}`;
  }

  async function send(text) {
    const h = LazyApp.helpers;
    text = (text || '').trim(); if (!text && !chat.img) return;
    const img = chat.img;
    chat.msgs.push({ role: 'user', text: text || 'מה דעתך על הצילום?', img });
    chat.img = null; chat.busy = true; chat.err = '';
    const reply = { role: 'assistant', text: '', live: true }; chat.msgs.push(reply);
    h.render(); window.scrollTo(0, document.body.scrollHeight);
    try {
      const sys = BASE + '\n\nהכללים מחומרי הלימוד:\n' + rulesText(h) + '\n\n' + myState(h) + '\n\nענה על ההודעה האחרונה של הסופר. תשובה ממוקדת, עד 200 מילים, אלא אם ביקש יותר.';
      const msgs = chat.msgs.filter(m => m !== reply).map(m => ({ role: m.role, content: m.text + (m.img ? ' [צירפתי צילום]' : '') }));
      msgs[0] = { role: 'user', content: sys + '\n\n---\n\n' + msgs[0].content };
      const images = img ? [await toBlob(img)] : [];
      const res = await sample(msgs, { images, modelTier: 'complex', cache: false,
        onText: ({ text: t }) => { reply.text = t; const el = document.querySelector('[data-ai-chat-live]'); if (el) el.textContent = t; } });
      reply.text = (res.text || '').trim();
    } catch (e) {
      chat.msgs.pop();
      chat.err = e && e.code === 'rate_limited' ? 'קלוד עמוס כרגע. נסה שוב בעוד כמה דקות.' : 'לא הצלחתי לקבל תשובה. נסה שוב.';
    }
    reply.live = false; chat.busy = false; h.render(); window.scrollTo(0, document.body.scrollHeight);
  }
  // מקטינים צילום לפני שליחה, כדי שיעבור מהר
  function shrink(file) {
    return new Promise((res, rej) => {
      const u = URL.createObjectURL(file); const i = new Image();
      i.onload = () => { const k = Math.min(1, 1600 / Math.max(i.width, i.height)); const c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', 0.85)); };
      i.onerror = rej; i.src = u;
    });
  }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-ask-send]')) { const t = document.querySelector('[data-ask-text]'); send(t ? t.value : ''); return; }
    const idea = e.target.closest('[data-ask-idea]'); if (idea) { send(idea.dataset.askIdea); return; }
    if (e.target.closest('[data-ask-unimg]')) { chat.img = null; LazyApp.helpers.render(); return; }
    if (e.target.closest('[data-ask-clear]')) { chat.msgs = []; chat.err = ''; LazyApp.helpers.render(); }
  });
  document.addEventListener('change', async e => {
    const f = e.target.closest('[data-ask-img]'); if (!f || !f.files[0]) return;
    try { chat.img = await shrink(f.files[0]); } catch { LazyApp.helpers.toast('לא הצלחתי לפתוח את הצילום'); }
    LazyApp.helpers.render();
  });

  // כרטיס בדף הבית
  const homeCard = () => LazyApp.home(h => `<a class="card set" href="#/x/ask" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit">
      <span style="font-size:30px">${h.icon('star')}</span>
      <span><b>המורה של קלוד</b><br><span class="muted">${sample ? 'שאל כל שאלה על הכתב, עם צילום או בלי' : 'חוות דעת על הצילומים ושאלות על הכתב'}</span></span></a>`);
  // אחרי שכל הכרטיסים האחרים נרשמו, כדי שהצעד הבא יופיע ראשון
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', homeCard); else homeCard();

  return {
    register(kind, fn) { kinds[kind] = fn; },
    block, rulesText,
    get on() { return !!sample; }
  };
})();
