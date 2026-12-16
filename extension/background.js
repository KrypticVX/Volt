importScripts('lib.js', 'capture.js');

function badge(text) {
  chrome.action.setBadgeBackgroundColor({ color: '#22ff88' });
  chrome.action.setBadgeText({ text });
  setTimeout(() => chrome.action.setBadgeText({ text: '' }), 2500);
}
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() =>
    chrome.contextMenus.create({ id: 'volt', title: 'Download with Volt', contexts: ['link', 'video', 'audio', 'image'] }));
  hello();
});
// A light heartbeat so the app can show "Browser connected".
chrome.alarms.create('hello', { periodInMinutes: 1 });
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'hello') hello(); });
chrome.runtime.onStartup.addListener(hello);

// The "Download File Info" window lives in the Volt app (centered, always on top).
// We send it the job, then wait for what the person chose there.
async function cookieHeader(url) {
  try {
    const list = await chrome.cookies.getAll({ url });
    return list.map(c => c.name + '=' + c.value).join('; ');
  } catch { return ''; }
}
async function ask(job) {
  const hasCookie = job.headers?.some(h => /^cookie:/i.test(h));
  const body = { ...job, ua: navigator.userAgent, cookie: !hasCookie && /^https?:/i.test(job.url) ? await cookieHeader(job.url) : '', browserCopy: job.downloadId !== undefined };
  const r = await fetch(PAIR + '/ask', { method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(3000) });
  const id = (await r.json()).id;
  if (!id) throw new Error('no dialog');
  await chrome.storage.session.set({ ['ask' + id]: { downloadId: job.downloadId, size: job.size || 0, t: Date.now() } });
  waitFor(id);
}
const waiting = new Set();
async function waitFor(id) {
  if (waiting.has(id)) return;
  waiting.add(id);
  try {
    const key = 'ask' + id;
    const rec = (await chrome.storage.session.get(key))[key];
    if (!rec) return;
    const resume = () => rec.downloadId !== undefined && chrome.downloads.resume(rec.downloadId).catch(() => {});
    let d = null;
    for (let i = 0; i < 1700 && !d; i++) {                 // about 20 minutes
      await sleep(700);
      try {
        const r = await (await fetch(PAIR + '/result', { method: 'POST', body: JSON.stringify({ id }), signal: AbortSignal.timeout(3000) })).json();
        if (!r.pending) d = r;
      } catch { if (i > 6) break; }                          // Volt closed
      if (i % 20 === 0) chrome.runtime.getPlatformInfo();    // keeps the worker alive
    }
    await chrome.storage.session.remove(key);
    if (!d) return resume();
    const has = rec.downloadId !== undefined;
    if (d.action === 'start' && d.gid) { if (has) handover(d.gid, rec.downloadId, rec.size, false); else badge('OK'); }
    else if (d.action === 'later') { if (has) { await chrome.downloads.cancel(rec.downloadId).catch(() => {}); await chrome.downloads.erase({ id: rec.downloadId }).catch(() => {}); } }
    else if (d.action === 'browser') resume();
    else if (has) { await chrome.downloads.cancel(rec.downloadId).catch(() => {}); await chrome.downloads.erase({ id: rec.downloadId }).catch(() => {}); }
  } finally { waiting.delete(id); }
}
// If the worker was restarted while a dialog was open, keep waiting for its answer.
async function resumeAsks() {
  const all = await chrome.storage.session.get(null);
  for (const k of Object.keys(all)) if (k.startsWith('ask')) waitFor(k.slice(3));
}
resumeAsks();

// What Volt should send with the request: the headers the browser really used, when we saw them.
function optionsFor(job) {
  const o = { 'user-agent': navigator.userAgent };
  if (job.filename && isStream(job.url)) o.out = job.filename;
  if (job.referrer) o.referer = job.referrer;
  if (job.headers?.length) o.header = job.headers;
  return o;
}

chrome.contextMenus.onClicked.addListener(async info => {
  const url = info.linkUrl || info.srcUrl || '';
  try {
    if (!/^(https?:|ftp:|magnet:)/i.test(url)) throw new Error('unsupported link');
    await rpc('getVersion');
    const seen = captured(url);
    const job = { url, referrer: seen?.referer || info.pageUrl || '', headers: seen?.method === 'GET' ? seen.headers : undefined };
    if ((await settings()).ask) return await ask(job);
    const gid = await addDownload(url, optionsFor(job), (await settings()).conns);
    overlay(gid);
    badge('OK');
  } catch { badge('!'); }
});

// Catch browser downloads. The browser copy is paused, and only cancelled after Volt
// has taken over, so a failed hand-over never loses the download.
chrome.downloads.onCreated.addListener(async item => {
  const { capture, ask: askFirst, minMB, conns } = await settings();
  const url = item.finalUrl || item.url;
  if (!capture || item.incognito || item.byExtensionId || item.state !== 'in_progress') return;
  const torrent = /\.torrent([?#]|$)/i.test(url) || item.mime === 'application/x-bittorrent';   // small, but always Volt's job
  if (!/^https?:/i.test(url)) return;
  if (!torrent && (!(item.totalBytes > 0) || item.totalBytes < minMB * 1048576)) return;
  // Volt can only repeat plain GET requests. A form post or a file made by the site stays with the browser.
  const seen = captured(item.finalUrl, item.url);
  if (seen && seen.method !== 'GET') return;
  try { await rpc('getVersion'); } catch { return; }          // Volt is closed: leave the browser alone
  try { await chrome.downloads.pause(item.id); } catch { return; }
  const job = { url, referrer: seen?.referer || item.referrer || '', size: item.totalBytes, downloadId: item.id, filename: baseName(item.filename), headers: seen?.headers };
  try {
    if (askFirst) return await ask(job);
    const gid = await addDownload(url, optionsFor(job), conns);
    overlay(gid);
    handover(gid, item.id, item.totalBytes, false);
  } catch {
    await chrome.downloads.resume(item.id).catch(() => {});
    badge('!');
  }
});

// Volt has the link. The browser's own copy stays paused until Volt is really receiving the same
// file, so a refused link, a login page or a one-time link never loses the download.
async function handover(gid, downloadId, size, paused) {
  const dropBrowserCopy = async () => {
    await chrome.downloads.cancel(downloadId).catch(() => {});
    await chrome.downloads.erase({ id: downloadId }).catch(() => {});
    badge('OK');
  };
  const giveBack = async () => {
    try { await rpc('forceRemove', gid); } catch {}
    try { await rpc('removeDownloadResult', gid); } catch {}
    await chrome.downloads.resume(downloadId).catch(() => {});
    badge('!');
  };
  if (paused) return dropBrowserCopy();
  for (let i = 0; i < 30; i++) {
    await sleep(400);
    let st;
    try { st = await rpc('tellStatus', gid, ['status', 'completedLength', 'totalLength']); } catch { continue; }
    const total = Number(st.totalLength);
    if (st.status === 'error' || (size > 0 && total > 0 && total !== size)) return giveBack();
    if (st.status === 'complete' || Number(st.completedLength) > 0) return dropBrowserCopy();
  }
  return giveBack();
}
chrome.runtime.onMessage.addListener(m => { if (m?.type === 'handover') handover(m.gid, m.downloadId, m.size, m.paused); });

/* ---------- link clicks (see clicker.js) ---------- */
async function takeClick(url, referrer) {
  const { capture, ask: askFirst, minMB, conns } = await settings();
  if (!capture) return false;
  try { await rpc('getVersion'); } catch { return false; }           // Volt is closed: the browser does it
  let size = 0;
  const magnet = /^magnet:/i.test(url), torrent = /\.torrent([?#]|$)/i.test(url);
  if (!magnet) try {
    const r = await fetch(url, { method: 'HEAD', credentials: 'include', signal: AbortSignal.timeout(2500) });
    if (/text\/html/i.test(r.headers.get('content-type') || '')) return false;   // a web page, not a file
    size = Number(r.headers.get('content-length')) || 0;
  } catch {}
  if (!torrent && !magnet && !isStream(url) && size > 0 && size < minMB * 1048576) return false;
  const seen = captured(url);
  const job = { url, referrer: seen?.referer || referrer || '', size, headers: seen?.method === 'GET' ? seen.headers : undefined };
  if (askFirst) await ask(job);
  else { const gid = await addDownload(url, optionsFor(job), conns); overlay(gid); badge('OK'); }
  return true;
}
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (m?.type !== 'volt-click') return;
  takeClick(m.url, m.referrer).then(take => reply({ take }), () => reply({ take: false }));
  return true;
});

/* ---------- video grabber ---------- */
const titleToName = t => (t || 'video').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) || 'video';
async function grab(tabId, url) {
  const item = (await getMedia(tabId)).find(i => i.url === url);
  if (!item) throw new Error('That video is gone. Play it again.');
  try { await rpc('getVersion'); } catch { throw new Error('Open Volt first.'); }
  const tab = await chrome.tabs.get(tabId).catch(() => ({}));
  const job = { url: item.url, referrer: item.referer || tab.url || '', size: item.size, filename: titleToName(tab.title) + '.' + item.ext, headers: item.headers };
  if ((await settings()).ask) return ask(job);
  const gid = await addDownload(job.url, optionsFor(job), (await settings()).conns);
  overlay(gid);
}
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (m?.type !== 'volt-media-get' && m?.type !== 'volt-grab') return;
  const tabId = sender.tab?.id ?? m.tabId;
  if (m.type === 'volt-media-get') getMedia(tabId).then(l => reply({ items: brief(new Map(l.map(i => [i.url, i]))) }), () => reply({ items: [] }));
  else grab(tabId, m.url).then(() => reply({ ok: true }), e => reply({ ok: false, error: e.message }));
  return true;
});
