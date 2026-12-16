// The "Download with Volt" button on pages that play a video or audio file.
(() => {
  if (window.top !== window || window.__voltGrab) return;
  window.__voltGrab = true;
  let items = [], host, root, pill, menu, dismissed = false, timer = 0;

  const CSS = `
  :host{all:initial}
  .wrap{position:fixed;z-index:2147483647;font:600 12.5px/1 "Segoe UI",system-ui,sans-serif;color:#eafff4;opacity:0;transform:translateY(-6px) scale(.96);transition:opacity .25s,transform .3s cubic-bezier(.3,1.4,.4,1);pointer-events:none}
  .wrap.on{opacity:.92;transform:none;pointer-events:auto}.wrap.on:hover{opacity:1}
  .pill{display:flex;align-items:center;gap:7px;padding:7px 8px 7px 10px;border-radius:999px;background:rgba(5,14,11,.92);border:1px solid #22ff8877;box-shadow:0 6px 24px rgba(0,0,0,.45),0 0 18px #22ff8833;cursor:pointer;user-select:none;backdrop-filter:blur(6px)}
  .pill:hover{border-color:#22ff88;box-shadow:0 6px 24px rgba(0,0,0,.45),0 0 26px #22ff8877}
  .pill svg{width:15px;height:15px;flex:none;filter:drop-shadow(0 0 4px #22ff88aa)}
  .x{width:18px;height:18px;border-radius:50%;display:grid;place-items:center;color:#8fb3a2;font-size:13px;margin-left:2px}.x:hover{background:#ffffff1a;color:#fff}
  .menu{margin-top:6px;min-width:210px;border-radius:14px;background:rgba(5,14,11,.96);border:1px solid #22ff8855;box-shadow:0 10px 30px rgba(0,0,0,.5);overflow:hidden}
  .menu div{display:flex;gap:10px;align-items:center;padding:9px 12px;cursor:pointer}.menu div:hover{background:#22ff8820}
  .menu b{font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:#03140c;background:#22ff88;border-radius:6px;padding:3px 6px}
  .menu span{color:#9dc2b2;font-weight:500}.msg{color:#ffb3be}.ok{color:#b9ffd9}`;

  const dur = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0') };
  const fmt = n => { const u = ['B', 'KB', 'MB', 'GB']; let i = 0; while (n >= 1024 && i < 3) { n /= 1024; i++ } return n.toFixed(i > 1 ? 1 : 0) + ' ' + u[i] };

  function build() {
    host = document.createElement('div'); host.style.cssText = 'all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647';
    root = host.attachShadow({ mode: 'closed' });
    try { const sh = new CSSStyleSheet(); sh.replaceSync(CSS); root.adoptedStyleSheets = [sh]; }
    catch { const st = document.createElement('style'); st.textContent = CSS; root.append(st); }
    const w = document.createElement('div'); w.className = 'wrap';
    w.innerHTML = `<div class="pill"><svg viewBox="0 0 128 128"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8dffc0"/><stop offset="1" stop-color="#00e676"/></linearGradient></defs><path d="M70 10 32 66h23l-9 18-13-1 32 33 32-33-23 1 23-43H73l13-25z" fill="url(#g)"/></svg><span class="t">Download</span><span class="x" title="Hide">×</span></div><div class="menu" hidden></div>`;
    root.append(w); document.documentElement.append(host);
    pill = w; menu = w.querySelector('.menu');
    w.querySelector('.x').onclick = e => { e.stopPropagation(); dismissed = true; show(false) };
    w.querySelector('.pill').onclick = () => { if (items.length === 1) send(items[0]); else menu.hidden = !menu.hidden };
  }
  const label = t => { const el = pill.querySelector('.t'); el.textContent = t.text; el.className = 't ' + (t.cls || '') };
  function send(it) {
    menu.hidden = true; label({ text: 'Sending…' });
    chrome.runtime.sendMessage({ type: 'volt-grab', url: it.url }, r => {
      if (chrome.runtime.lastError || !r?.ok) label({ text: r?.error || 'Volt is not reachable', cls: 'msg' });
      else label({ text: 'Sent to Volt', cls: 'ok' });
      setTimeout(() => label({ text: items.length > 1 ? `Download (${items.length})` : 'Download' }), 2600);
    });
  }
  function biggestVideo() {
    let best = null, area = 20000;
    for (const v of document.querySelectorAll('video')) {
      const r = v.getBoundingClientRect(), vis = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) * Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0));
      if (vis > area) { area = vis; best = r; }
    }
    return best;
  }
  function place() {
    if (!pill) return;
    const r = biggestVideo(), w = pill.offsetWidth || 120;
    const x = r ? Math.min(innerWidth - w - 8, Math.max(8, r.right - w - 10)) : innerWidth - w - 16;
    const y = r ? Math.min(innerHeight - 50, Math.max(8, r.top + 10)) : 84;
    pill.style.left = x + 'px'; pill.style.top = y + 'px';
  }
  function show(on) {
    if (!pill) { if (!on) return; build() }
    pill.classList.toggle('on', on);
    if (on) { place(); if (!timer) timer = setInterval(place, 400) } else { clearInterval(timer); timer = 0; menu.hidden = true }
  }
  function update(list) {
    items = list || [];
    if (!items.length || dismissed) return show(false);
    if (!pill) build();
    menu.replaceChildren(...items.map(it => { const d = document.createElement('div'); d.innerHTML = `<b></b><span></span>`; d.querySelector('b').textContent = it.ext; d.querySelector('span').textContent = (it.stream ? 'Stream' + (it.dur ? ' · ' + dur(it.dur) : '') : fmt(it.size)) + (it.audio ? ' · audio' : ''); d.onclick = () => send(it); return d }));
    label({ text: items.length > 1 ? `Download (${items.length})` : 'Download' });
    show(true);
  }
  chrome.runtime.onMessage.addListener(m => { if (m?.type === 'volt-media') update(m.items) });
  chrome.runtime.sendMessage({ type: 'volt-media-get' }, r => { if (!chrome.runtime.lastError && r?.items?.length) update(r.items) });
})();
