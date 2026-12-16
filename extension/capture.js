// Watches the browser's real requests (nothing leaves the PC):
//  1. the exact headers and method of each request, so Volt can repeat it properly,
//  2. video and audio files that a page loads, so they can be grabbed with one click.
const NOHDR = new Set(['host', 'connection', 'content-length', 'accept-encoding', 'range', 'if-range', 'if-none-match', 'if-modified-since',
  'upgrade-insecure-requests', 'user-agent', 'cache-control', 'pragma', 'accept', 'te', 'priority', 'dnt', 'x-client-data', 'referer']);
const byId = new Map(), byUrl = new Map();
const remember = rec => { byUrl.delete(rec.url); byUrl.set(rec.url, rec); while (byUrl.size > 300) byUrl.delete(byUrl.keys().next().value); };
const FILTER = { urls: ['http://*/*', 'https://*/*'], types: ['main_frame', 'sub_frame', 'xmlhttprequest', 'media', 'other', 'object'] };
const hv = (list, name) => list?.find(h => h.name.toLowerCase() === name)?.value || '';

chrome.webRequest.onBeforeRequest.addListener(d => {
  const rec = { url: d.url, method: d.method, tabId: d.tabId, type: d.type, headers: [], t: Date.now() };
  byId.set(d.requestId, rec); remember(rec);
}, FILTER, ['requestBody']);
chrome.webRequest.onSendHeaders.addListener(d => {
  const rec = byId.get(d.requestId); if (!rec) return;
  rec.headers = d.requestHeaders.filter(h => !NOHDR.has(h.name.toLowerCase()) && !/^sec-/i.test(h.name) && h.value).map(h => h.name + ': ' + h.value);
  rec.referer = hv(d.requestHeaders, 'referer'); rec.range = hv(d.requestHeaders, 'range');
}, FILTER, ['requestHeaders', 'extraHeaders']);
chrome.webRequest.onHeadersReceived.addListener(d => {
  const rec = byId.get(d.requestId); if (!rec) return;
  rec.status = d.statusCode; rec.ctype = hv(d.responseHeaders, 'content-type');
  rec.clen = Number(hv(d.responseHeaders, 'content-length')) || 0; rec.crange = hv(d.responseHeaders, 'content-range');
  rec.disp = hv(d.responseHeaders, 'content-disposition');
  detectMedia(rec).catch(() => {});
}, FILTER, ['responseHeaders', 'extraHeaders']);
const done = d => byId.delete(d.requestId);
chrome.webRequest.onCompleted.addListener(done, FILTER);
chrome.webRequest.onErrorOccurred.addListener(done, FILTER);

// What the browser really sent for a download, or nothing if we never saw it.
const captured = (...urls) => { for (const u of urls) { const r = u && byUrl.get(u); if (r) return r; } return null; };

/* ---------- video and audio on the page ---------- */
const MEDIA_EXT = /\.(mp4|m4v|webm|mkv|mov|avi|flv|mp3|m4a|aac|flac|ogg|opus|wav)(?:[?#]|$)/i;
const EXT_OF = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/x-matroska': 'mkv', 'video/quicktime': 'mov', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/aac': 'aac', 'audio/ogg': 'ogg', 'audio/flac': 'flac', 'audio/wav': 'wav', 'audio/webm': 'webm' };
const mediaByTab = new Map();           // tabId -> Map(url -> item)
const MIN_MEDIA = 512 * 1024;
const addMedia = async (tabId, item) => {
  await getMedia(tabId);
  let list = mediaByTab.get(tabId); if (!list) mediaByTab.set(tabId, list = new Map());
  const had = list.has(item.url);
  list.delete(item.url); list.set(item.url, item);
  while (list.size > 8) list.delete(list.keys().next().value);
  persistMedia(tabId);
  if (!had) announce(tabId);
};
// Streaming videos (.m3u8): the page's master playlist, not the many small playlists it points to.
const seenStreams = new Set();
async function detectStream(rec) {
  if (seenStreams.has(rec.tabId + rec.url)) return;
  seenStreams.add(rec.tabId + rec.url); if (seenStreams.size > 200) seenStreams.delete(seenStreams.values().next().value);
  let text = '';
  try { const r = await fetch(rec.url, { credentials: 'include', signal: AbortSignal.timeout(4000) }); text = (await r.text()).slice(0, 400000); } catch { return; }
  if (!text.trimStart().startsWith('#EXTM3U')) return;
  const master = /#EXT-X-STREAM-INF/.test(text);
  if (!master && !/#EXTINF/.test(text)) return;
  if (!master && !/#EXT-X-ENDLIST/.test(text) && !/PLAYLIST-TYPE:VOD/.test(text)) return;                    // live
  if (/#EXT-X-(SESSION-)?KEY:[^\n]*METHOD=(?!NONE|AES-128)/.test(text) || /KEYFORMAT="(?!identity)/.test(text)) return;    // protected (DRM)
  const list = await getMedia(rec.tabId);
  if (!master && list.some(i => i.stream && i.master)) return;                          // a piece of a stream we already list
  if (master) for (const i of list) if (i.stream && !i.master) mediaByTab.get(rec.tabId)?.delete(i.url);
  const dur = [...text.matchAll(/#EXTINF:([\d.]+)/g)].reduce((a, m) => a + Number(m[1]), 0);
  await addMedia(rec.tabId, { url: rec.url, size: 0, type: 'application/vnd.apple.mpegurl', ext: 'mp4', stream: true, master, dur: Math.round(dur),
    audio: false, headers: rec.headers, referer: rec.referer, t: Date.now() });
}
async function detectMedia(rec) {
  if (rec.tabId < 0 || rec.method !== 'GET' || (rec.status !== 200 && rec.status !== 206)) return;
  if (/\.m3u8([?#]|$)/i.test(rec.url.split('?')[0] + (rec.url.includes('#') ? '#' : '')) || /mpegurl/i.test(rec.ctype || '')) return detectStream(rec);
  if (/[?&](range|bytestart|byte_start|sq|segment)=\d/i.test(rec.url) || /\.(m3u8|mpd|ts|m4s)(?:[?#]|$)/i.test(rec.url)) return;   // pieces of a stream, not a file
  if (rec.range && !/^bytes=\d+-$/.test(rec.range)) return;
  const ct = (rec.ctype || '').split(';')[0].trim().toLowerCase();
  const kind = /^(video|audio)\//.test(ct) && !/mpegurl|dash/.test(ct);
  const generic = /^(application|binary)\/octet-stream$/.test(ct) && MEDIA_EXT.test(rec.url);
  if (!kind && !generic) return;
  const total = rec.status === 206 ? Number(/\/(\d+)$/.exec(rec.crange || '')?.[1]) || 0 : rec.clen;
  if (total < MIN_MEDIA) return;
  const m = MEDIA_EXT.exec(rec.url);
  const item = { url: rec.url, size: total, type: ct, ext: EXT_OF[ct] || (m ? m[1].toLowerCase() : 'mp4'), audio: ct.startsWith('audio/'),
    headers: rec.headers, referer: rec.referer, t: Date.now() };
  await addMedia(rec.tabId, item);
}
const brief = list => [...list.values()].reverse().map(i => ({ url: i.url, size: i.size, ext: i.ext, audio: i.audio, stream: !!i.stream, dur: i.dur || 0 }));
function announce(tabId) {
  const list = mediaByTab.get(tabId); const n = list ? list.size : 0;
  chrome.action.setBadgeBackgroundColor({ tabId, color: '#22ff88' }).catch(() => {});
  chrome.action.setBadgeText({ tabId, text: n ? String(n) : '' }).catch(() => {});
  if (n) chrome.tabs.sendMessage(tabId, { type: 'volt-media', items: brief(list) }, { frameId: 0 }).catch(() => {});
}
const persistTimers = new Map();
function persistMedia(tabId) {                       // the worker can be stopped at any time: keep the list
  clearTimeout(persistTimers.get(tabId));
  persistTimers.set(tabId, setTimeout(() => {
    const list = mediaByTab.get(tabId);
    chrome.storage.session.set({ ['media' + tabId]: list ? [...list.values()] : [] }).catch(() => {});
  }, 400));
}
async function getMedia(tabId) {
  if (!mediaByTab.has(tabId)) {
    try {
      const saved = (await chrome.storage.session.get('media' + tabId))['media' + tabId];
      if (saved?.length) mediaByTab.set(tabId, new Map(saved.map(i => [i.url, i])));
    } catch {}
  }
  return [...(mediaByTab.get(tabId)?.values() || [])];
}
function clearMedia(tabId) {
  mediaByTab.delete(tabId); persistMedia(tabId);
  chrome.action.setBadgeText({ tabId, text: '' }).catch(() => {});
}
chrome.tabs.onUpdated.addListener((tabId, ch) => { if (ch.status === 'loading' && ch.url) clearMedia(tabId); });
chrome.tabs.onRemoved.addListener(tabId => { mediaByTab.delete(tabId); chrome.storage.session.remove('media' + tabId).catch(() => {}); });
