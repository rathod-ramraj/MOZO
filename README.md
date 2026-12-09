# MUZO

### Aesthetic Music & Audio Client for Android and Web

[![Android Release APK](https://github.com/rathod-ramraj/MOZO/actions/workflows/android.yml/badge.svg)](https://github.com/rathod-ramraj/MOZO/actions/workflows/android.yml)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](https://github.com/rathod-ramraj/MOZO/blob/main/LICENSE)
[![GitHub Releases](https://img.shields.io/github/v/release/rathod-ramraj/MOZO?style=flat&color=success)](https://github.com/rathod-ramraj/MOZO/releases)
[![GitHub Downloads](https://img.shields.io/github/downloads/rathod-ramraj/MOZO/total.svg?style=flat&color=success&label=Downloads)](https://github.com/rathod-ramraj/MOZO/releases)

---

## 📥 Download the App

[![Download APK](https://img.shields.io/badge/Download_APK-ARM64_(Recommended)-brightgreen?style=for-the-badge&logo=android&logoColor=white)](https://github.com/rathod-ramraj/MOZO/releases/latest/download/app-prod-arm64-v8a-release.apk)
[![Download Universal APK](https://img.shields.io/badge/Download_APK-Universal-blue?style=for-the-badge&logo=android&logoColor=white)](https://github.com/rathod-ramraj/MOZO/releases/latest/download/app-prod-universal-release.apk)
[![Total Downloads](https://img.shields.io/github/downloads/rathod-ramraj/MOZO/total.svg?style=for-the-badge&logo=github&color=3DDC84&label=Downloads)](https://github.com/rathod-ramraj/MOZO/releases)

### Direct APK Downloads (Latest Release)

| File | Target Device | Direct Download |
| :--- | :--- | :--- |
| **`app-prod-arm64-v8a-release.apk`** | Modern Android smartphones (Recommended) | [📥 Download](https://github.com/rathod-ramraj/MOZO/releases/latest/download/app-prod-arm64-v8a-release.apk) |
| **`app-prod-universal-release.apk`** | All Android phones & tablets | [📥 Download](https://github.com/rathod-ramraj/MOZO/releases/latest/download/app-prod-universal-release.apk) |
| **`MUZOWear-prod-release.apk`** | Wear OS smartwatches | [📥 Download](https://github.com/rathod-ramraj/MOZO/releases/latest/download/MUZOWear-prod-release.apk) |

> 💡 *Every download from the links above automatically increments the **Downloads** counter badge.*

> **Installation Note:** Because the APK is installed outside the Play Store, tap **"Settings" → "Allow from this source"** (or **"More details" → "Install anyway"**) if prompted by Android.

---

### Desktop Apps (macOS, Windows & Linux — No Extension Required)

> Auto-detect the recommended build for your computer at **[muzoo.pages.dev/download](https://muzoo.pages.dev/download)**, or download any installer from the **[Latest Release](https://github.com/rathod-ramraj/MOZO/releases/latest)**:

| Platform | File Pattern | Notes |
| :--- | :--- | :--- |
| **macOS · Apple Silicon (M1–M4)** | **`MUZO-<ver>-mac-arm64.dmg`** (or `.zip`) | Recommended native ARM64 build for Apple Silicon |
| **macOS · Universal (Apple Silicon & Intel)** | **`MUZO-<ver>-mac-universal.dmg`** (or `.zip`) | Single DMG running natively on both Apple Silicon & Intel Macs |
| **macOS · Intel** | **`MUZO-<ver>-mac-x64.dmg`** (or `.zip`) | Native x64 build for Intel Macs |
| **Windows (64-bit)** | **`MUZO-<ver>-win-x64.exe`** / `.msi` | Windows 10/11 installer |
| **Linux (64-bit)** | **`.AppImage`** / **`.deb`** / **`.rpm`** | Portable AppImage & Debian/RPM packages |

> **macOS Gatekeeper Note:** Until Apple Developer ID notarization credentials are configured, right-click **MUZO.app** in Applications → **Open** (or run `xattr -cr /Applications/MUZO.app`) on first launch.

### Alternative: GitHub Releases Page
You can also view all releases, changelogs, and older versions directly from the:
👉 **[Releases Page](https://github.com/rathod-ramraj/MOZO/releases)**

---

## ✨ Features

### 🎵 Playback & Audio
- **Full YouTube Music Catalog:** Search, browse, and stream any track, album, or playlist.
- **High-Fidelity Audio:** Streams Opus 160 kbps directly with lossless FLAC/ALAC support from pluggable sources.
- **True Crossfade & Gapless Playback:** Seamless track transitions customizable from 0 to 12 seconds.
- **AutoMix:** Beat-matching and tempo-stretching transitions.
- **Offline Downloads:** Download full tracks with embedded metadata and album covers.
- **Background Playback:** Runs smoothly in the background with lock-screen media controls.
- **System Equalizer Integration:** Full audio output control.

### 📜 Lyrics & Visuals
- **Synchronized & Word-by-Word Lyrics:** Real-time highlighting powered by multiple providers (LRCLIB, Musixmatch, Genius, KuGou, and more).
- **Apple Music-Style Motion Artwork:** Dynamic animated album covers and artist banners.
- **Dynamic Theming:** Material 3 UI palette generated dynamically from current album art.

### 🔗 Integrations
- **Google / YouTube Sign-In:** Connect your Google account to sync your playlists and liked music.
- **Spotify Integration:** Import and play your Spotify playlists and saved library.
- **Discord Rich Presence:** Broadcast your currently playing tracks to your Discord profile.
- **Wear OS Support:** Companion smartwatch app for remote playback controls.

---

## 🔍 How Playback Works (Architecture & Pipeline)

Across all platforms, audio streams directly from YouTube Music's media servers (`googlevideo.com`), but each platform uses its own specialized audio engine:

### 🌐 1. Web Player Architecture

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Web as Web App (React)
    participant Ext as Chrome Extension
    participant YT as YouTube (googlevideo.com)
    participant Shaka as Shaka Player (MSE)
    participant AudioCtx as Web Audio API

    User->>Web: Clicks "Play"
    Web->>YT: Calls InnerTube API (youtubei.js)
    YT-->>Web: Returns encrypted stream URL
    Web->>Web: Deciphers cipher signature & 'n' parameter
    Web->>Shaka: Sends final direct audio URL
    Shaka->>Ext: Requests byte ranges (bytes=0-1048576)
    Ext->>YT: Injects Origin/Referer & rewrites CORS headers
    YT-->>Ext: Returns raw Opus audio chunks
    Ext-->>Shaka: Forwards audio chunks to browser
    Shaka->>AudioCtx: Feeds SourceBuffer into <audio> element
    AudioCtx->>User: Equalizer, Crossfade & Speakers
```

1. **Stream Resolution & Decryption (`youtubei.js`):** Queries YouTube's internal InnerTube API and deciphers the `s` (cipher signature) and `n` (speed throttling) parameters in memory, unlocking unthrottled Opus 160 kbps streams (itag 251).
2. **CORS & Header Bypass (`declarativeNetRequest`):** Because browsers enforce Same-Origin Policy (CORS) on `googlevideo.com`, the companion browser extension intercepts requests to inject `Origin: https://www.youtube.com`, `Referer`, and `Access-Control-Allow-Origin: *`.
3. **Media Buffering (`Shaka Player` + MSE):** Feeds the decrypted URL into Google's Shaka Player, which makes byte-range requests (`bytes=0-1048576`) via MediaSource Extensions (MSE) directly into the browser's HTML5 `<audio>` element.
4. **Audio Processing (`Web Audio API`):** Audio flows through an `AudioContext` graph for real-time equalizer filters, true crossfade transitions (0–12s), and WebAssembly tempo stretching (`signalsmith-stretch`).

---

### 📱 2. Android APK Architecture

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant App as Android App (Compose)
    participant Downloader as ChunkedDataSource
    participant YT as YouTube (googlevideo.com)
    participant Exo as ExoPlayer + FFmpeg (C++)
    participant Oboe as Google Oboe / AudioTrack
    participant OS as Android Background Service

    User->>App: Clicks "Play"
    App->>YT: Native HTTPS request (no CORS restrictions)
    YT-->>App: Stream URL + audio metadata
    App->>Downloader: Requests audio in 1MB chunks
    Downloader->>YT: Byte-range requests (bypasses speed throttling)
    YT-->>Downloader: Streams raw Opus/FLAC audio
    Downloader->>App: Stores in local LRU disk cache (Offline)
    App->>Exo: Passes audio stream to ExoPlayer & FFmpeg JNI
    Exo->>Oboe: Decodes raw PCM audio
    Oboe->>OS: Android Foreground MediaSession Service
    OS->>User: Phone Speakers / Bluetooth / Lock Screen
```

1. **Direct Native Requests:** Native Android apps are not bound by browser CORS policies, allowing the app to communicate directly with YouTube's mobile InnerTube endpoints without any extensions or proxies.
2. **High-Speed Chunking & Caching (`ChunkedDataSource`):** YouTube paces continuous streaming down to 1x playback speed. The app overcomes this by requesting parallel 1 MB byte ranges, downloading the full track in seconds and saving it to an LRU disk cache (`AudioCache`) for offline playback.
3. **Audio Decoding (`Media3 ExoPlayer` + `FFmpeg JNI`):** Standard Opus/AAC tracks are decoded using hardware `MediaCodec` for minimal battery usage. Lossless FLAC/ALAC tracks are decoded using custom precompiled C++ FFmpeg native libraries (`libffmpegJNI.so`) bundled inside the APK.
4. **Native Output & Foreground Service (`Google Oboe`):** Runs inside a high-priority Android **Foreground MediaSession Service** so playback never stops when the screen is locked. Uses **Google Oboe** for low-latency audio routing, and supports bit-perfect USB exclusive output for external USB DACs.

---

### 📊 Web vs Android Comparison

| Feature | 🌐 Web Player | 📱 Android APK |
| :--- | :--- | :--- |
| **Network Engine** | Browser `fetch` + Extension (CORS bypass) | Native `OkHttp` (Direct native calls) |
| **Streaming Player** | Google Shaka Player (MSE) | Android Media3 (ExoPlayer) |
| **Audio Decoders** | Browser Web Audio decoders | Hardware MediaCodec + Embedded C++ FFmpeg |
| **Audio Pipeline** | Web Audio API (`AudioContext`) | Google Oboe (C++) + Android AudioTrack |
| **Background Play** | Active browser tab | Foreground MediaSession Service (Screen-off playback) |
| **Offline Cache** | Browser IndexedDB | Local Encrypted Disk Cache |

---

## 🛠️ Building From Source

### Android App
**Requirements:** JDK 17+ and Android SDK

```bash
# Clone the repository
git clone https://github.com/rathod-ramraj/MOZO.git
cd MOZO

# Build debug APK
./gradlew :app:assembleProdDebug

# Find the generated APK
open app/build/outputs/apk/prod/debug
```

### Web Player
**Requirements:** Node.js 22+ and pnpm

```bash
# Navigate to web directory
cd web

# Install dependencies
pnpm install

# Build companion browser extension
pnpm --filter @MUZO/extension build

# Start development server
pnpm dev
```
The web player will run at `http://localhost:5173`. Load the extension from `web/extension/.output/chrome-mv3` in `chrome://extensions` to enable audio streaming.

---

## ⚖️ Legal & Disclaimer

* MUZO is an independent, community-driven third-party audio player and client. It is not affiliated with, endorsed by, or connected to Google LLC, YouTube, Spotify, or Discord.
* This project does not host, upload, or store copyrighted music files. It functions as a client interface to stream media from public or user-authenticated APIs.

---

## 📄 License

This project is licensed under the **GNU General Public License v3.0 (GPLv3)**. See the [LICENSE](LICENSE) file for details.
