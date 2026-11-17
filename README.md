# MUZO

### Aesthetic Music & Audio Client for Android and Web

[![Android Release APK](https://github.com/rathod-ramraj/spotifyy/actions/workflows/android.yml/badge.svg)](https://github.com/rathod-ramraj/spotifyy/actions/workflows/android.yml)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](https://github.com/rathod-ramraj/spotifyy/blob/main/LICENSE)
[![GitHub Releases](https://img.shields.io/github/v/release/rathod-ramraj/spotifyy?style=flat&color=success)](https://github.com/rathod-ramraj/spotifyy/releases)

---

## 📥 Download the App

### Option 1: Direct APK Download (Latest Builds)
Every update pushed to this repository automatically builds ready-to-install Android APKs via GitHub Actions:

1. Go to **[GitHub Actions — Android Release APK](https://github.com/rathod-ramraj/spotifyy/actions/workflows/android.yml)**.
2. Click the latest workflow run with a green checkmark (`✓`).
3. Scroll down to the **Artifacts** section at the bottom.
4. Click **`MUZO-prod-release-signed`** to download the `.zip` archive.
5. Extract the zip file and tap the `.apk` on your phone to install:
   * **`app-prod-arm64-v8a-...apk`**: Optimized for modern Android smartphones (recommended).
   * **`app-prod-universal-...apk`**: Universal build that works on all Android devices.

> **Installation Note:** Because the APK is installed outside the Play Store, tap **"Settings" → "Allow from this source"** (or **"More details" → "Install anyway"**) if prompted by Android.

---

### Option 2: GitHub Releases
You can also download tagged releases directly from:
👉 **[Releases Page](https://github.com/rathod-ramraj/spotifyy/releases)**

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

## 🛠️ Building From Source

### Android App
**Requirements:** JDK 17+ and Android SDK

```bash
# Clone the repository
git clone https://github.com/rathod-ramraj/spotifyy.git
cd spotifyy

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
