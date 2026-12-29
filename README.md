<p align="center">
  <img src="assets/logo.png" width="96" alt="Volt logo">
</p>

<h1 align="center">Volt</h1>
<p align="center"><b>A free, fast download manager for Windows.</b><br>
Up to 64 connections per file, torrents, streaming videos, a browser extension that connects by itself, and a window that stays out of your way.</p>

<p align="center">
  <a href="../../releases/latest"><img alt="Download" src="https://img.shields.io/badge/Download-Volt%20for%20Windows-22ff88?style=for-the-badge&labelColor=0b1a14"></a>
</p>
<p align="center"><a href="https://krypticvx.github.io/Volt/">Website</a> &nbsp;·&nbsp; <a href="https://krypticvx.github.io/Volt/privacy.html">Privacy</a> &nbsp;·&nbsp; <a href="../../issues/new/choose">Report a bug</a></p>
<p align="center">
  <a href="../../releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/KrypticVX/Volt?color=22ff88&labelColor=0b1a14"></a>
  <img alt="Platform" src="https://img.shields.io/badge/Windows-10%20%7C%2011-22ff88?labelColor=0b1a14">
  <a href="../../issues/new/choose"><img alt="Issues" src="https://img.shields.io/github/issues/KrypticVX/Volt?color=22ff88&labelColor=0b1a14"></a>
</p>

<p align="center"><img src="assets/main.png" alt="Volt main window" width="860"></p>

## Why Volt

- **Fast on purpose.** VoltCore, the download engine, opens up to **64 connections** per file and has **dynamic segmentation**: when a connection goes quiet near the end of a download, idle connections help finish its piece, so the last 1% doesn't drag.
- **Catches downloads from your browser.** Click a link and Volt's window opens before the browser starts its own copy. The extension pairs with the app by itself, no keys to copy.
- **Video grabber.** A small Download button appears over videos on the page. Plain video files and **streaming videos (.m3u8)** both work: Volt downloads the pieces in parallel, unlocks encrypted ones, and saves one `.mp4` file. You choose the quality in the start dialog. If you close Volt halfway, the video waits for you and carries on where it stopped.
- **YouTube and other video sites.** Paste the link and pick **MP4 or MP3**, the **resolution** or the **audio quality** (96 to 320 kbps). Works with YouTube, Vimeo, SoundCloud, TikTok, X, Reddit, Twitch and more. Progress, pause and resume work like any other download.
- **Playlists and live streams.** Grab a whole playlist in one go, or record a live stream and stop when you like.
- **Catches copied links**, and comes in dark and light.
- **Torrents and magnet links.** Open `.torrent` files and magnet links (drag a file in, use *Torrent file...*, or click a magnet link in your browser). Volt shows the files inside and lets you **tick only what you want**. Public trackers are added automatically, so magnets find peers faster.
- **Select several at once.** Click, Ctrl-click or Shift-click downloads, then pause, resume, copy links or remove them together. Right-click any download for a menu, including a **speed limit for just that one**.
- **Keeps your session.** Cookies, referrer and headers your browser used are sent along, so logged-in and hotlink-protected downloads work.
- **Recovers by itself.** Dropped connections are retried, failed downloads resume, and the engine restarts if it ever stops. Errors are explained in plain words.
- **Warns about duplicates.** Adding a link you already have shows a notice before it makes a second copy.
- **Verify your files.** Paste a SHA-256, SHA-512, SHA-1 or MD5 when you start a download and Volt checks it when it finishes. A Verify button on finished downloads hashes any file.
- **Updates itself.** Volt checks this repository for new releases and installs them with one click. Updates are signed, so a fake one is rejected.
- **Schedule.** Only download at chosen hours (overnight, say), and sleep or shut down the PC when everything is finished.
- **Finds your best setting.** *Settings → Find my fastest setting* tests 16, 32 and 64 connections on your own internet and picks the best.
- **Looks good.** Live speed graph, a piece map, sorting into category folders, tray icon, MB/s or Mbps.

<p align="center">
  <img src="assets/start-dialog.png" width="420" alt="Start download dialog">
  &nbsp;
  <img src="assets/progress.png" width="420" alt="Progress window">
</p>
<p align="center">
  <img src="assets/torrent-files.png" width="420" alt="Choosing files inside a torrent">
  &nbsp;
  <img src="assets/select-and-menu.png" width="420" alt="Selecting several downloads and the right-click menu">
</p>
<p align="center"><sub>Screenshots are from a test build with sample files. Your colours and fonts may differ slightly on Windows.</sub></p>

## Install

1. Download **Volt_x.y.z_x64-setup.exe** from the [latest release](../../releases/latest).
2. Run it. Windows may say "unknown publisher" because Volt isn't code-signed yet: choose **More info → Run anyway**.
3. Connect your browser: Volt's first-run guide has a **Pick your browser** step. It opens the extensions page and copies the folder path for you. In the browser turn on **Developer mode**, click **Load unpacked** and paste the path. Volt shows "Connected" when it's done. Works with Chrome, Edge, Brave and other Chromium browsers.

Windows 10 or 11, 64-bit. Volt uses WebView2, which is already part of Windows 11 and recent Windows 10.

## Questions

**Windows says "unknown publisher". Is it safe?**
Volt isn't code-signed yet (a certificate costs money). That is why SmartScreen warns. You can read the extension and engine source in this repository, and every update is signed with Volt's own key.

**Windows Firewall asked about Volt.**
Click **Allow**. Torrents need to accept incoming connections, and they are much slower if it is blocked.

**A magnet link takes a while at "Getting torrent info".**
Volt has to find other people sharing that torrent first. Public trackers are added to help, but a torrent with very few people sharing can still take a minute or more.

**Volt asks to download "audio converter" or a video helper.**
Video sites use the open-source tool [yt-dlp](https://github.com/yt-dlp/yt-dlp), which Volt fetches from GitHub the first time you use it (it is not part of the installer). MP3 and MKV also need FFmpeg, a one-time download of about 180 MB. MP4 and M4A do not. Some antivirus programs dislike yt-dlp because it is a command-line tool that downloads files; that is a false alarm, and you can read its source on GitHub.

**A YouTube video says it wants proof I am not a bot.**
In the start dialog open *More options* and choose the browser you are signed in to YouTube with. If a site stops working, try *Settings → Video sites → Update*.

**Where are my files?**
In your Downloads folder, sorted into Video, Music, Documents and so on. Change it with *Download folder...* in the sidebar.

**Something went wrong.**
Open an [issue](../../issues/new/choose) and attach `%APPDATA%\Volt\volt.log` and `engine.log`.

## Good to know

- Volt can repeat plain downloads (GET requests). Files a site generates on the fly after a form submit, or one-time links, stay with your browser.
- Video sites: playlists are limited to the first 500 videos; whole channels are not supported. DRM-protected videos are not supported. Only download what you have the right to; some sites' terms forbid it.
- Streaming videos: `.m3u8` (HLS) and `.mpd` (DASH). Live streams are recorded from the moment you add them. Protected (DRM) videos are not supported.
- "Open it" after a download only applies to safe file types. Programs and scripts are shown in their folder, never started by themselves.
- There is no telemetry. Volt talks only to the sites you download from, GitHub (for updates, a list of public torrent trackers, and the video helper yt-dlp and FFmpeg the first time you use them) and the torrent network when you use torrents.

## What's in this repository

| Folder | What it is |
|---|---|
| `extension/` | The browser extension (open source) |
| `engine/` | Source code and licences of **VoltCore**, Volt's download engine, and the notice for the small **FFmpeg** Volt uses to make `.mp4` files |
| `assets/` | Images used by this page |

VoltCore is a modified build of [aria2](https://aria2.github.io/) 1.37.0 and is licensed under the **GNU GPL v2**. The changes (64 connections, bigger socket buffer, async DNS via c-ares, dynamic segmentation) are listed in [`engine/ENGINE SOURCE.txt`](engine/ENGINE%20SOURCE.txt) and the full source is in `engine/VoltCore source.tar.xz`.

## Terms

Volt is free to use. The app, its name and its artwork are © 2026 KrypticVX, all rights reserved. See the terms shown in the installer and in *Settings → Terms of use*. Third-party parts keep their own licences. Only download things you have the right to download.

## Bugs and ideas

Open an [issue](../../issues/new/choose). See [CONTRIBUTING.md](CONTRIBUTING.md) if you want to help.
