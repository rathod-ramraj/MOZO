#!/usr/bin/env python3
"""
Fast upstream file-level sync from kushagrasinghx/BitChord without pulling commits
or merging branches.

Usage:
    python3 tools/sync_upstream.py [--base <commit>] [--target <ref>] [--apply-manual]

Defaults:
    --base   7709344e  (last synced upstream commit: v1.12)
    --target upstream/main
"""

import argparse
import os
import subprocess
import sys

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Files completely owned by MOZO/MUZO — never overwrite automatically.
PROTECTED = {
    "README.md",
    "Banner.png",
    "Logo.png",
    "upi_support.jpg",
    "CODE_OF_CONDUCT.md",
    "MAINTAINERS.md",
    "gradle.properties",
    ".github/FUNDING.yml",
    ".github/workflows/close-issue.yml",
    ".github/workflows/deploy-backend.yml",
    ".github/workflows/release.yml",
    "docs/UPSTREAM_SYNC.md",
    "tools/sync_upstream.py",
    "backend/README.md",
    "backend/deploy/bitchord-deploy.sh",
    "backend/deploy/bitchord-jam.service",
    "backend/deploy/setup.sh",
    "web/README.md",
    "web/app/.env.example",
    "web/app/src/config.ts",
    "web/app/src/lib/platformDownload.ts",
    "web/app/src/lib/platformDownload.test.ts",
    "web/app/src/pages/DownloadPage.tsx",
    "web/app/src/party/invite.ts",
    "web/app/src/party/party.test.ts",
    "web/desktop/build/entitlements.mac.plist",
    "web/extension/lib/discord.ts",
    "web/extension/site.config.ts",
    "web/extension/wxt.config.ts",
}

# Files with local MOZO/MUZO customizations (domains, signing fallback, links, etc.)
# that require inspecting upstream diff and merging carefully.
MANUAL_MERGE = {
    ".github/workflows/android.yml",
    ".github/workflows/desktop.yml",
    "SECURITY.md",
    "build.gradle.kts",
    "settings.gradle.kts",
    "app/build.gradle.kts",
    "tv/build.gradle.kts",
    "wearos/build.gradle.kts",
    "shared/build.gradle.kts",
    "app/src/main/AndroidManifest.xml",
    "tv/src/main/AndroidManifest.xml",
    "app/src/main/java/com/music/bitchord/AppIcon.kt",
    "app/src/main/java/com/music/bitchord/BitChordApplication.kt",
    "app/src/main/res/values/strings.xml",
    "app/src/main/java/com/music/bitchord/data/AppUpdateChecker.kt",
    "app/src/main/java/com/music/bitchord/data/discord/DiscordRPC.kt",
    "app/src/main/java/com/music/bitchord/data/listentogether/JamInviteLink.kt",
    "app/src/main/java/com/music/bitchord/ui/screens/SettingsSheet.kt",
    "app/src/test/java/com/music/bitchord/JamInviteLinkTest.kt",
    "backend/main.go",
    "docs/web-app-build-prompt.md",
    "app/src/main/java/com/music/bitchord/playback/smart/AutomixModels.kt",
    "web/app/src/pageRegistry.tsx",
    "web/app/src/pages/ExtensionPage.tsx",
    "web/app/src/shell/Sidebar.tsx",
    "web/desktop/README.md",
    "web/desktop/electron-builder.yml",
    "web/desktop/package.json",
    "web/desktop/src/main.ts",
    "shared/src/commonMain/kotlin/com/music/bitchord/data/listentogether/JamInvite.kt",
    "shared/src/commonTest/kotlin/com/music/bitchord/data/listentogether/JamInviteTest.kt",
    "shared/src/jvmSharedMain/kotlin/com/music/bitchord/data/presence/Presence.kt",
}


def transform_kt(text: str) -> str:
    return (
        text.replace("package com.music.bitchord", "package com.music.MUZO")
        .replace("import com.music.bitchord.", "import com.music.MUZO.")
        .replace("com.music.bitchord.", "com.music.MUZO.")
        .replace("com.music.bitchord", "com.music.MUZO")
        .replace("https://github.com/kushagrasinghx/BitChord/releases/latest/download/model_", "__UPSTREAM_MODEL_URL__")
        .replace("https://github.com/TeamBitChord/BitChord/releases/latest/download/model_", "__UPSTREAM_MODEL_URL__")
        .replace("https://github.com/kushagrasinghx/BitChord", "https://github.com/rathod-ramraj/MOZO")
        .replace("https://github.com/TeamBitChord/BitChord-PC", "https://github.com/rathod-ramraj/MOZO")
        .replace("https://github.com/TeamBitChord/BitChord", "https://github.com/rathod-ramraj/MOZO")
        .replace("bitchord-connect/v1", "__UPSTREAM_CONNECT_V1__")
        .replace("_bitchord._tcp", "_muzo._tcp")
        .replace("BitChordIcons", "MUZOIcons")
        .replace("BitChordTheme", "MUZOTheme")
        .replace("BitChordTypography", "MUZOTypography")
        .replace("BitChordApplication", "MUZOApplication")
        .replace("BitChordApp", "MUZOApp")
        .replace("BitChordTvTheme", "MUZOTvTheme")
        .replace("BitChordWearTheme", "MUZOWearTheme")
        .replace("BITCHORD_LYRICS", "MUZO_LYRICS")
        .replace("BitChord", "MUZO")
        .replace("bitchord", "MUZO")
        .replace("__UPSTREAM_CONNECT_V1__", "bitchord-connect/v1")
        .replace("__UPSTREAM_MODEL_URL__", "https://github.com/TeamBitChord/BitChord/releases/latest/download/model_")
    )


def transform_cpp(text: str) -> str:
    return (
        text.replace("Java_com_music_bitchord_", "Java_com_music_MUZO_")
        .replace("bitchord", "MUZO")
        .replace("BitChord", "MUZO")
        .replace("BITCHORD", "MUZO")
    )


def transform_xml(text: str) -> str:
    return (
        text.replace("com.music.bitchord.", "com.music.MUZO.")
        .replace("com.music.bitchord", "com.music.MUZO")
        .replace("بیت‌کورد", "MUZO")
        .replace("BitChord", "MUZO")
        .replace("bitchord", "MUZO")
    )


def transform_generic(text: str) -> str:
    return (
        text.replace("app://bitchord", "app://muzo")
        .replace("${APP_SCHEME}://bitchord", "${APP_SCHEME}://muzo")
        .replace("https://github.com/kushagrasinghx/BitChord", "https://github.com/rathod-ramraj/MOZO")
        .replace("https://github.com/TeamBitChord/BitChord-PC", "https://github.com/rathod-ramraj/MOZO")
        .replace("https://github.com/TeamBitChord/BitChord", "https://github.com/rathod-ramraj/MOZO")
        .replace("bitchord-connect/v1", "__UPSTREAM_CONNECT_V1__")
        .replace("_bitchord._tcp", "_muzo._tcp")
        .replace("bitchord-media", "muzo-media")
        .replace("bitchord-cover", "muzo-cover")
        .replace("bitchord-local", "muzo-local")
        .replace("bitchord-thumb", "muzo-thumb")
        .replace("bitchord-extension://", "muzo-extension://")
        .replace("BitChord", "MUZO")
        .replace("bitchord", "MUZO")
        .replace("BITCHORD", "MUZO")
        .replace("__UPSTREAM_CONNECT_V1__", "bitchord-connect/v1")
    )


def transform(text: str, filepath: str) -> str:
    if filepath.endswith(".kt"):
        return transform_kt(text)
    if filepath.endswith((".cpp", ".h", ".c")):
        return transform_cpp(text)
    if filepath.endswith(".xml"):
        return transform_xml(text)
    if filepath.endswith(".txt") and "baselineProfiles/" in filepath:
        return text.replace("com/music/bitchord/", "com/music/MUZO/")
    if filepath.endswith((".ts", ".tsx", ".js", ".mjs", ".vue", ".html", ".css", ".md", ".sh", ".py", ".config", ".go", ".json", ".yaml", ".yml", ".nsh")):
        return transform_generic(text)
    return text


def main() -> int:
    parser = argparse.ArgumentParser(description="Sync file-level changes from upstream BitChord.")
    parser.add_argument("--base", default="7709344e", help="Last synced upstream commit hash (default: 7709344e)")
    parser.add_argument("--target", default="upstream/main", help="Upstream ref to sync to (default: upstream/main)")
    parser.add_argument("--no-fetch", action="store_true", help="Skip 'git fetch upstream'")
    args = parser.parse_args()

    os.chdir(REPO_ROOT)

    if not args.no_fetch:
        print("Fetching upstream...")
        subprocess.run(["git", "fetch", "upstream", "--tags"], check=True)

    target_hash = subprocess.check_output(["git", "rev-parse", "--short", args.target], text=True).strip()
    if target_hash == args.base[: len(target_hash)]:
        print(f"Already up to date at {target_hash}.")
        return 0

    raw_diff = subprocess.check_output(
        ["git", "diff", "--name-status", args.base, args.target],
        text=True,
    ).splitlines()

    if not raw_diff:
        print("No changes between base and target.")
        return 0

    added, modified, deleted, manual, skipped_protected = 0, 0, 0, [], []

    for line in raw_diff:
        parts = line.split("\t")
        status = parts[0]
        # Handle renames (R100 old new) cleanly as delete + add
        if status.startswith("R") and len(parts) == 3:
            old_path, new_path = parts[1], parts[2]
            if (
                old_path not in PROTECTED
                and not old_path.startswith("web/")
                and old_path not in {".github/workflows/desktop.yml", ".github/workflows/web.yml", "docs/web-app-build-prompt.md"}
                and os.path.exists(old_path)
            ):
                os.remove(old_path)
                deleted += 1
            filepath = new_path
            status = "A"
        else:
            filepath = parts[1]

        if filepath in PROTECTED or filepath.startswith("docs/images/"):
            skipped_protected.append(filepath)
            continue

        if filepath in MANUAL_MERGE:
            manual.append((status, filepath))
            continue

        if status.startswith("D"):
            if (
                filepath.startswith("web/")
                or filepath in {".github/workflows/desktop.yml", ".github/workflows/web.yml", "docs/web-app-build-prompt.md"}
            ):
                skipped_protected.append(filepath)
                continue
            if os.path.exists(filepath):
                os.remove(filepath)
                deleted += 1
        elif status.startswith(("A", "M")):
            raw_bytes = subprocess.check_output(["git", "show", f"{args.target}:{filepath}"])
            parent = os.path.dirname(filepath)
            if parent:
                os.makedirs(parent, exist_ok=True)
            try:
                text = raw_bytes.decode("utf-8")
                with open(filepath, "w", encoding="utf-8") as f:
                    f.write(transform(text, filepath))
            except UnicodeDecodeError:
                with open(filepath, "wb") as f:
                    f.write(raw_bytes)
            if status.startswith("A"):
                added += 1
            else:
                modified += 1

    print(f"\nSync complete ({args.base} -> {target_hash}):")
    print(f"  Added:   {added}")
    print(f"  Modified:{modified}")
    print(f"  Deleted: {deleted}")

    if skipped_protected:
        print(f"\nSkipped protected files ({len(skipped_protected)}):")
        for f in skipped_protected:
            print(f"  - {f}")

    if manual:
        print(f"\nMANUAL MERGE REQUIRED ({len(manual)}) — review upstream diff and apply carefully:")
        for st, f in manual:
            print(f"  [{st}] {f}")
            print(f"      git diff {args.base} {args.target} -- {f}")

    print(f"\nNext steps:")
    print(f"  1. Review/merge any manual files listed above.")
    print(f"  2. Verify tests: JAVA_HOME=/opt/homebrew/opt/openjdk@17 ./gradlew testDevDebugUnitTest")
    print(f"  3. Update default --base in tools/sync_upstream.py to '{target_hash}' after committing.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
