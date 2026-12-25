# Fast Upstream Sync Guide (`kushagrasinghx/BitChord` → `MOZO`)

This repository tracks file-level changes from `https://github.com/kushagrasinghx/BitChord` **without** pulling upstream commit history or merging branches, preserving `com.music.MUZO` package declarations, `MOZO` branding, Cloudflare domains (`muzoo.pages.dev`), release workflows, and signing fallbacks.

- **Last Synced Upstream Commit:** `7709344e` (`v1.12`: Smart Track Buffering, Lock Screen player, planner-driven Automix overhaul, Karaoke vocals-only fallback, Library search & Spotify-style list view, landscape/tablet full-screen cover, Christmas theme, Discord web-client identity fix, Connect & addon reliability fixes)

---

## One-Time Remote Verification

Ensure the `upstream` remote is configured:

```bash
git remote -v
# If missing:
git remote add upstream https://github.com/kushagrasinghx/BitChord.git
```

---

## Fast Sync Workflow (For Future Releases)

Whenever a new version of BitChord is released on GitHub, run these steps:

### 1. Run the Automated File Sync Script

```bash
python3 tools/sync_upstream.py
```

What [sync_upstream.py](file:///Users/rathodram/Desktop/Projects/Spotify-v2/tools/sync_upstream.py) does automatically:
- Runs `git fetch upstream --tags`
- Diffs from the last synced commit (`7709344e`) to `upstream/main`
- **Adds, updates, and deletes** non-conflicting files directly in the working tree
- Automatically rewrites `com.music.bitchord` → `com.music.MUZO`, JNI symbols (`Java_com_music_bitchord_` → `Java_com_music_MUZO_`), and `BitChord` / `bitchord` → `MUZO`
- **Skips protected files** (`README.md`, `Banner.png`, `.github/workflows/release.yml`, `site.config.ts`, `web/app/src/party/invite.ts`, etc.)
- **Lists files requiring manual merge** with exact `git diff` commands

### 2. Merge Any Listed Manual Files

If the script prints files under `MANUAL MERGE REQUIRED`, inspect each upstream diff with the printed command:

```bash
git diff <last_synced_commit> upstream/main -- <file>
```

Keep these local customizations intact when applying changes:
- **Package & Application ID:** `com.music.MUZO` / `com.dev.MUZO` (`app/build.gradle.kts`, `tv/build.gradle.kts`, `shared/build.gradle.kts`, `wearos/build.gradle.kts`)
- **Signing Fallback:** `signingConfig = signingConfigs.findByName("release") ?: signingConfigs.getByName("debug")`
- **Listen Together Default Server:** `https://bitchord-listen-together.onrender.com` with `.takeIf { it.isNotEmpty() }` guard
- **Domains & Deep Links:** `https://muzoo.pages.dev`, `https://api.muzoo.pages.dev`, and both `muzo` + `MUZO` schemes in `AndroidManifest.xml`
- **Links & Repo URLs:** `https://github.com/rathod-ramraj/MOZO` in `AppUpdateChecker.kt`, `DiscordRPC.kt`, `SettingsSheet.kt`, `BitChordApplication.kt`, and `backend/main.go`

### 3. Verify Builds & Tests

Run Android unit tests and Web build/tests:

```bash
# Android unit tests (app + tv + shared + sharedUi)
JAVA_HOME=/opt/homebrew/opt/openjdk@17 ./gradlew testDevDebugUnitTest

# Web tests & production build
npx pnpm --dir web test
VITE_PARTY_SERVER_URL=https://api.muzoo.pages.dev npx pnpm --dir web build:site
```

### 4. Update Sync Marker & Commit

Once verified:
1. Update `--base` default in [tools/sync_upstream.py](file:///Users/rathodram/Desktop/Projects/Spotify-v2/tools/sync_upstream.py) and the **Last Synced Upstream Commit** hash at the top of this doc to the new `upstream/main` short SHA.
2. Stage and commit your clean local changes.
