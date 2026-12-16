const $ = id => document.getElementById(id);
const rows = new Map();

function row(gid) {
  const el = document.createElement('div');
  el.className = 'dl';
  el.innerHTML = '<div><b></b><button></button></div><div class="bar"><i></i></div><span class="dim"></span>';
  el.querySelector('button').onclick = () => rpc(el.paused ? 'unpause' : 'pause', gid).then(refresh).catch(() => {});
  $('list').append(el); rows.set(gid, el); return el;
}
async function refresh() {
  try {
    const [active, waiting] = await Promise.all([rpc('tellActive'), rpc('tellWaiting', 0, 20)]);
    $('state').textContent = 'Connected'; $('state').className = 'on'; $('manual').hidden = true;
    const shown = [...active, ...waiting].filter(d => !d.gid.startsWith('feed0000')).slice(0, 4);
    for (const d of shown) {
      const el = rows.get(d.gid) || row(d.gid);
      el.paused = d.status === 'paused';
      const pct = +d.totalLength ? d.completedLength / d.totalLength * 100 : 0;
      el.querySelector('b').textContent = d.bittorrent?.info?.name || baseName(d.files[0]?.path) || nameFromUrl(d.files[0]?.uris[0]?.uri || '');
      el.querySelector('button').textContent = el.paused ? 'Resume' : 'Pause';
      el.querySelector('i').style.width = pct + '%';
      el.querySelector('span').textContent = `${pct.toFixed(0)}% of ${size(+d.totalLength)}` + (d.status === 'active' ? ` · ${size(+d.downloadSpeed)}/s` : ` · ${d.status}`);
    }
    const ids = new Set(shown.map(d => d.gid));
    for (const [gid, el] of rows) if (!ids.has(gid)) { el.remove(); rows.delete(gid); }
    $('list').hidden = !shown.length;
  } catch (e) {
    const wrong = /unauthorized/i.test(e.message), none = !(await getKey());
    $('state').textContent = wrong || none ? 'Not connected' : 'Volt is closed';
    $('state').className = 'off'; $('manual').hidden = !(wrong || none); $('list').hidden = true;
  }
}
settings().then(s => {
  $('capture').checked = s.capture; $('ask').checked = s.ask; $('minMB').value = s.minMB; $('sort').checked = s.sort; $('key').value = s.key;
});
for (const id of ['capture', 'ask', 'sort']) $(id).onchange = () => chrome.storage.local.set({ [id]: $(id).checked });
$('minMB').onchange = () => chrome.storage.local.set({ minMB: Number($('minMB').value) });
$('key').oninput = () => chrome.storage.local.set({ key: $('key').value.trim() }).then(refresh);
(async function loop() { await refresh(); setTimeout(loop, 1000); })();

// Videos and audio the current page loaded
(async function videos() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const r = await chrome.runtime.sendMessage({ type: 'volt-media-get', tabId: tab.id });
    if (!r?.items?.length) return;
    for (const it of r.items) {
      const d = document.createElement('div'); d.className = 'vd';
      d.innerHTML = '<b></b><span></span><button>Download</button>';
      d.querySelector('b').textContent = it.ext; d.querySelector('span').textContent = it.stream ? 'Stream' + (it.dur ? ' · ' + Math.floor(it.dur / 60) + ' min' : '') : size(it.size) + (it.audio ? ' · audio' : '');
      d.querySelector('button').onclick = async e => {
        e.target.textContent = '…';
        const a = await chrome.runtime.sendMessage({ type: 'volt-grab', tabId: tab.id, url: it.url });
        e.target.textContent = a?.ok ? 'Sent' : (a?.error || 'Failed'); if (a?.ok) setTimeout(() => window.close(), 700);
      };
      $('vids').append(d);
    }
    $('vids').hidden = false;
  } catch {}
})();
