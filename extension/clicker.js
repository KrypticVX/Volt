// Catches a click on a download link BEFORE the browser starts the download, so Volt's window
// opens first and the browser never shows its own download bubble.
// If Volt can't take it (closed, a web page, too small) the click is replayed untouched.
(() => {
  if (window.__voltClick) return;
  window.__voltClick = true;
  const FILE = /\.(zip|rar|7z|tar|gz|tgz|bz2|xz|zst|iso|img|bin|exe|msi|dmg|pkg|deb|rpm|apk|appx|msix|jar|cab|mp4|mkv|avi|mov|wmv|flv|webm|m4v|ts|mp3|flac|wav|aac|ogg|m4a|opus|wma|torrent|psd|ai|docx?|xlsx?|pptx?|epub|mobi|crx|xpi|vsix|whl|nupkg)$/i;
  let on = true, pass = false;
  try {
    chrome.storage.local.get({ capture: true }).then(s => { on = s.capture });
    chrome.storage.onChanged.addListener(c => { if (c.capture) on = c.capture.newValue !== false });
  } catch { on = false }

  function linkOf(e) {
    for (const n of e.composedPath ? e.composedPath() : []) {
      if (n instanceof Element && n.matches?.('a[href],area[href]')) return n;
    }
    return e.target?.closest?.('a[href],area[href]') || null;
  }
  function wanted(a) {
    let u; try { u = new URL(a.href, location.href) } catch { return null }
    if (u.protocol === 'magnet:') return a.href;             // torrents: Volt opens its own window for them
    if (!/^https?:$/.test(u.protocol)) return null;
    if (a.hasAttribute('download') || FILE.test(u.pathname)) return u.href;
    return null;
  }

  addEventListener('click', e => {
    if (pass || !on || !e.isTrusted || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = linkOf(e); if (!a) return;
    const url = wanted(a); if (!url) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const replay = () => { pass = true; try { a.click() } finally { pass = false } };
    try {
      chrome.runtime.sendMessage({ type: 'volt-click', url, referrer: location.href }, r => {
        if (chrome.runtime.lastError || !r?.take) replay();
      });
    } catch { replay() }
  }, true);
})();
