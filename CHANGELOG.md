# Changelog

## 5.12.0
- Stream (m3u8) downloads now survive closing Volt: they come back paused and carry on where they stopped
- Torrents: choose which files to download before it starts (a setting turns this off)
- Select several downloads (click, Ctrl-click, Shift-click, Ctrl+A) and pause, resume, copy links or remove them together
- Right-click menu on every download, with a speed limit for just that download
- Warning when you add a link you already have
- New setting: when a download finishes, show it in its folder or open it (programs and scripts are never opened)
- Cleaner settings layout, smoother list and dialog animations, and small fixes
- New screenshots and a better README, CONTRIBUTING and SECURITY pages in the repository

## 5.11.0
- Faster torrents and magnet links: public trackers added automatically (refreshed every few days), more peers, a saved DHT table so magnets start quicker
- Magnet links show 'Getting torrent info' with the real name instead of [METADATA]
- A torrent whose files are already in the folder is now checked and finished instead of failing with 'control file does not exist'
- Errors are explained in plain words (expired link, sign-in needed, disk full, and more)
- Library updates

## 5.10.1
- Fixed: the progress window of a torrent (or magnet) download stayed at 0% after the download had started

## 5.10
- Torrents: `.torrent` files and magnet links, with an option to share back
- Streaming videos (.m3u8) saved as one .mp4, with a quality list
- Terms of use screen in the app (first run, and in Settings)

## 5.9
- Download schedule and sleep / shut down when finished

## 5.8
- Automatic updates from GitHub releases (signed)

## 5.7
- VoltCore: dynamic segmentation, so one slow connection no longer holds up the end of a download
- Link clicks go straight to Volt; the browser no longer starts its own copy first
- Checksum field in the start dialog and a Verify button on finished downloads
- "Find my fastest setting" connection test
- Real-time speed (not a 10-second average) and an MB/s / Mbps switch
- Automatic retry for dropped connections; shorter timeouts; engine falls back to the official aria2 after repeated crashes
- Terms page in the installer
