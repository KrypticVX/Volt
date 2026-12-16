<p align="center">
  <img src="assets/logo.png" width="96" alt="Volt logo">
</p>

<h1 align="center">Volt</h1>
<p align="center"><b>A free, fast download manager for Windows.</b><br>
Up to 64 connections per file, a browser extension that connects by itself, and a window that stays out of your way.</p>

<p align="center">
  <a href="../../releases/latest"><img alt="Download" src="https://img.shields.io/badge/Download-Volt%20for%20Windows-22ff88?style=for-the-badge&labelColor=0b1a14"></a>
</p>

<p align="center"><img src="assets/main.png" alt="Volt main window" width="860"></p>

## Why Volt

- **Fast on purpose.** VoltCore, the download engine, opens up to **64 connections** per file and has **dynamic segmentation**: when a connection goes quiet near the end of a download, idle connections help finish its piece, so the last 1% doesn't drag.
- **Catches downloads from your browser.** Click a link and Volt's window opens before the browser starts its own copy. The extension pairs with the app by itself, no keys to copy.
- **Video grabber.** A small Download button appears over videos on the page. Plain video files and **streaming videos (.m3u8)** both work: Volt downloads the pieces in parallel, unlocks encrypted ones, and saves one `.mp4` file. You choose the quality in the start dialog.
- **Torrents.** Open `.torrent` files and magnet links (drag a file in, use *Torrent file...*, or click a magnet link in your browser). Pick whether Volt shares back after the download in Settings.
- **Keeps your session.** Cookies, referrer and headers your browser used are sent along, so logged-in and hotlink-protected downloads work.
- **Recovers by itself.** Dropped connections are retried, failed downloads resume, and the engine restarts if it ever stops.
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

## Install

1. Download **Volt_x.y.z_x64-setup.exe** from the [latest release](../../releases/latest).
2. Run it. Windows may say "unknown publisher" because Volt isn't code-signed yet: choose **More info → Run anyway**.
3. Connect your browser: Volt's first-run guide has a **Pick your browser** step. It opens the extensions page and copies the folder path for you. In the browser turn on **Developer mode**, click **Load unpacked** and paste the path. Volt shows "Connected" when it's done. Works with Chrome, Edge, Brave and other Chromium browsers.

Windows 10 or 11, 64-bit. Volt uses WebView2, which is already part of Windows 11 and recent Windows 10.

## Good to know

- Volt can repeat plain downloads (GET requests). Files a site generates on the fly after a form submit, or one-time links, stay with your browser.
- Streaming videos: only normal `.m3u8` (HLS) videos that have an end. Live streams, DASH (`.mpd`) and protected (DRM) videos are not supported.
- There is no telemetry. Volt talks only to the sites you download from.

## What's in this repository

| Folder | What it is |
|---|---|
| `extension/` | The browser extension (open source) |
| `engine/` | Source code and licences of **VoltCore**, Volt's download engine, and the notice for the small **FFmpeg** Volt uses to make `.mp4` files |
| `assets/` | Images used by this page |

VoltCore is a modified build of [aria2](https://aria2.github.io/) 1.37.0 and is licensed under the **GNU GPL v2**. The changes (64 connections, bigger socket buffer, async DNS via c-ares, dynamic segmentation) are listed in [`engine/ENGINE SOURCE.txt`](engine/ENGINE%20SOURCE.txt) and the full source is in `engine/VoltCore source.tar.xz`.

## Terms

Volt is free to use. The app, its name and its artwork are © 2026 KrypticVX, all rights reserved. See the terms shown in the installer. Third-party parts keep their own licences.

## Bugs and ideas

Open an [issue](../../issues/new/choose). If a download misbehaves, attach `%APPDATA%\Volt\volt.log` and `engine.log`.
