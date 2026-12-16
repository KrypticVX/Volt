// Shared by the background worker, the popup and the confirm window.
const DEFAULTS = { key: '', capture: true, ask: true, minMB: 0, conns: 64, folders: {}, sort: true };
const settings = () => chrome.storage.local.get(DEFAULTS);
const sleep = ms => new Promise(r => setTimeout(r, ms));

// After a Volt update the files on disk are newer than the loaded extension: reload once.
fetch(chrome.runtime.getURL('manifest.json'), { cache: 'no-store' }).then(r => r.json())
  .then(m => { if (m.version !== chrome.runtime.getManifest().version) chrome.runtime.reload(); }).catch(() => {});

// Volt writes key.json into this folder, so an extension loaded from here connects by itself.
// Loaded from anywhere else, it asks the app for the key (the app only answers extensions).
const PAIR = 'http://127.0.0.1:6801';
async function pairKey() {
  const r = await fetch(PAIR + '/pair', { method: 'POST', signal: AbortSignal.timeout(2000) });
  const key = (await r.json()).key;
  if (key) chrome.storage.local.set({ key });
  return key;
}
async function getKey(fresh) {
  if (!fresh) {
    try { const k = (await (await fetch(chrome.runtime.getURL('key.json'), { cache: 'no-store' })).json()).key; if (k) return k; } catch {}
  }
  try { const k = await pairKey(); if (k) return k; } catch {}
  return (await settings()).key;
}
// Tells the app the extension is installed, so it can show "Browser connected".
// Opens the progress window in the app, at the given screen position if there is one.
const overlay = (gid, pos) => fetch(PAIR + '/overlay', { method: 'POST', signal: AbortSignal.timeout(2500),
  body: JSON.stringify({ gid, ...(pos ? { x: pos.left, y: pos.top } : {}) }) }).catch(() => {});
const hello = () => fetch(PAIR + '/hello', { method: 'POST', signal: AbortSignal.timeout(2000) }).catch(() => {});
hello();

async function rpc(method, ...params) {
  for (let attempt = 0; ; attempt++) {
    const key = await getKey(attempt > 0);
    const r = await fetch('http://127.0.0.1:6800/jsonrpc', { method: 'POST', signal: AbortSignal.timeout(3000),
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'aria2.' + method, params: ['token:' + key, ...params] }) });
    const j = await r.json();
    if (j.error) {
      if (attempt === 0 && /unauthorized/i.test(j.error.message)) continue;   // stale key: pair again once
      throw new Error(j.error.message);
    }
    return j.result;
  }
}
// Sites that need you to be logged in: pass the browser's cookies for that link to Volt.
async function withCookies(url, options) {
  if (options.header || !/^https?:/i.test(url)) return options;
  try {
    const list = await chrome.cookies.getAll({ url });
    if (list.length) return { ...options, header: ['Cookie: ' + list.map(c => c.name + '=' + c.value).join('; ')] };
  } catch {}
  return options;
}
const size = n => { if (!(n > 0)) return 'Unknown size'; const u = ['B','KB','MB','GB','TB']; let i = 0; while (n >= 1024 && i < 4) { n /= 1024; i++; } return n.toFixed(i ? 2 : 0) + ' ' + u[i]; };
const baseName = p => (p || '').split(/[\\/]/).pop();
function nameFromUrl(url) {
  if (url.startsWith('magnet:')) return new URLSearchParams(url.slice(8)).get('dn') || 'Magnet download';
  try { return decodeURIComponent(baseName(new URL(url).pathname)) || 'download'; } catch { return 'download'; }
}

// Ask the engine to look at a link without downloading it.
async function probe(url, options) {
  // the "feed0000" id prefix tells the app to hide this check from the list
  const gid = 'feed0000' + crypto.randomUUID().slice(0, 8);
  await rpc('addUri', [url], { ...(await withCookies(url, options)), gid, 'dry-run': 'true' });
  for (let i = 0; i < 66; i++) {
    await sleep(120);
    const s = await rpc('tellStatus', gid, ['status', 'totalLength', 'files']);
    if (s.status === 'complete' || s.status === 'error') {
      await rpc('removeDownloadResult', gid);
      return { ok: s.status === 'complete', size: Number(s.totalLength), name: baseName(s.files?.[0]?.path) };
    }
  }
  await rpc('forceRemove', gid);
  return { ok: false, busy: true };
}

// Add to Volt, stepping the connection count down if the engine allows fewer.
// streaming videos (.m3u8) are handled by Volt itself, not by the engine's own address list
const isStream = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) && /\.m3u8$/i.test(x.pathname) } catch { return false } };
async function addStream(url, options) {
  const o = await withCookies(url, options);
  const r = await fetch(PAIR + '/hls', { method: 'POST', signal: AbortSignal.timeout(10000),
    body: JSON.stringify({ url, headers: o.header || [], referer: o.referer || '', ua: o['user-agent'] || '', out: o.out || '' }) }).then(r => r.json());
  if (!r.gid) throw new Error(r.error || 'Volt could not start this stream');
  return r.gid;
}
async function addDownload(url, options, conns) {
  if (isStream(url)) return addStream(url, options);
  for (let n = conns; ; n = Math.floor(n / 2)) {
    try { return await rpc('addUri', [url], { ...(await withCookies(url, options)), 'max-connection-per-server': String(n), split: String(n) }); }
    catch (e) { if (n <= 16 || !/max-connection-per-server/.test(e.message)) throw e; }
  }
}
// Some links only work once, so confirm the real download did not fail straight away.
async function mustStart(gid) {
  await sleep(1500);
  if ((await rpc('tellStatus', gid, ['status'])).status === 'error') {
    await rpc('removeDownloadResult', gid);
    throw new Error('The server refused Volt.');
  }
}
