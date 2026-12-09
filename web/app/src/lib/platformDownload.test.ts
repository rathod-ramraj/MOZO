import { describe, expect, it } from 'vitest';
import {
  classifyMacGpu,
  classifyOs,
  detectDevicePlatform,
  formatBytes,
  recommendedDownloadId,
  resolveReleaseDownloads,
  type LatestReleaseInfo,
} from './platformDownload';

const SAMPLE_RELEASE: LatestReleaseInfo = {
  tag_name: 'v1.10.1.18',
  html_url: 'https://github.com/rathod-ramraj/MOZO/releases/tag/v1.10.1.18',
  assets: [
    { name: 'MUZO-1.10.1.18-mac-arm64.dmg', browser_download_url: 'https://example.com/mac-arm64.dmg', size: 112 * 1024 * 1024 },
    { name: 'MUZO-1.10.1.18-mac-universal.dmg', browser_download_url: 'https://example.com/mac-universal.dmg', size: 186 * 1024 * 1024 },
    { name: 'MUZO-1.10.1.18-mac-x64.dmg', browser_download_url: 'https://example.com/mac-x64.dmg', size: 118 * 1024 * 1024 },
    { name: 'MUZO-1.10.1.18-win-x64.exe', browser_download_url: 'https://example.com/win.exe', size: 95 * 1024 * 1024 },
    { name: 'MUZO-1.10.1.18-win-x64.msi', browser_download_url: 'https://example.com/win.msi', size: 97 * 1024 * 1024 },
    { name: 'MUZO-1.10.1.18-linux-x86_64.AppImage', browser_download_url: 'https://example.com/linux.AppImage', size: 110 * 1024 * 1024 },
    { name: 'MUZO-1.10.1.18-linux-amd64.deb', browser_download_url: 'https://example.com/linux.deb', size: 84 * 1024 * 1024 },
    { name: 'MUZO-1.10.1.18-linux-x86_64.rpm', browser_download_url: 'https://example.com/linux.rpm', size: 85 * 1024 * 1024 },
    { name: 'app-prod-arm64-v8a-release.apk', browser_download_url: 'https://example.com/android-arm64.apk', size: 42 * 1024 * 1024 },
    { name: 'app-prod-universal-release.apk', browser_download_url: 'https://example.com/android-universal.apk', size: 68 * 1024 * 1024 },
    { name: 'MUZOWear-prod-release.apk', browser_download_url: 'https://example.com/wear.apk', size: 22 * 1024 * 1024 },
  ],
};

describe('classifyOs', () => {
  it('recognizes Android before Linux even though Android UA includes Linux', () => {
    expect(
      classifyOs({
        userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36',
        platform: 'Linux armv8l',
        maxTouchPoints: 5,
      }),
    ).toBe('android');
  });

  it('ignores iPadOS desktop-spoofed MacIntel based on touch points', () => {
    expect(
      classifyOs({
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15',
        platform: 'MacIntel',
        maxTouchPoints: 5,
      }),
    ).toBe('other');
  });

  it('recognizes macOS, Windows and Linux', () => {
    expect(classifyOs({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', platform: 'MacIntel', maxTouchPoints: 0 })).toBe('mac');
    expect(classifyOs({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', platform: 'Win32', maxTouchPoints: 0 })).toBe('windows');
    expect(classifyOs({ userAgent: 'Mozilla/5.0 (X11; Linux x86_64)', platform: 'Linux x86_64', maxTouchPoints: 0 })).toBe('linux');
  });
});

describe('classifyMacGpu', () => {
  it('identifies Apple Silicon vs Intel/AMD GPU strings', () => {
    expect(classifyMacGpu('Apple GPU')).toBe('arm64');
    expect(classifyMacGpu('ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)')).toBe('arm64');
    expect(classifyMacGpu('Intel(R) UHD Graphics 630')).toBe('x64');
    expect(classifyMacGpu('AMD Radeon Pro 5500M')).toBe('x64');
    expect(classifyMacGpu(null)).toBe('unknown');
  });
});

describe('detectDevicePlatform', () => {
  it('uses UA Client Hints architecture on Chromium Macs', async () => {
    const detected = await detectDevicePlatform({
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      platform: 'MacIntel',
      maxTouchPoints: 0,
      userAgentData: {
        platform: 'macOS',
        getHighEntropyValues: async () => ({ architecture: 'arm', platform: 'macOS' }),
      },
      webglRenderer: null,
    });
    expect(detected).toEqual({ os: 'mac', macArch: 'arm64', label: 'macOS · Apple Silicon' });
  });

  it('falls back to Apple GPU renderer on Safari/Firefox Apple Silicon', async () => {
    const detected = await detectDevicePlatform({
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15',
      platform: 'MacIntel',
      maxTouchPoints: 0,
      webglRenderer: 'Apple GPU',
    });
    expect(detected).toEqual({ os: 'mac', macArch: 'arm64', label: 'macOS · Apple Silicon' });
  });
});

describe('recommendedDownloadId & resolveReleaseDownloads', () => {
  it('recommends mac-arm64 for Apple Silicon, mac-x64 for Intel, and mac-universal when unknown', () => {
    expect(recommendedDownloadId({ os: 'mac', macArch: 'arm64', label: 'macOS · Apple Silicon' })).toBe('mac-arm64');
    expect(recommendedDownloadId({ os: 'mac', macArch: 'x64', label: 'macOS · Intel' })).toBe('mac-x64');
    expect(recommendedDownloadId({ os: 'mac', macArch: 'unknown', label: 'macOS' })).toBe('mac-universal');
  });

  it('falls back to mac-arm64 when unknown Mac arch and release lacks universal binary', () => {
    const withoutUniversal: LatestReleaseInfo = {
      ...SAMPLE_RELEASE,
      assets: SAMPLE_RELEASE.assets.filter((a) => !a.name.includes('universal.dmg')),
    };
    const resolved = resolveReleaseDownloads(withoutUniversal, { os: 'mac', macArch: 'unknown', label: 'macOS' });
    expect(resolved.recommended?.id).toBe('mac-arm64');
  });

  it('puts Apple Silicon first and populates direct release URLs & sizes', () => {
    const resolved = resolveReleaseDownloads(SAMPLE_RELEASE, { os: 'mac', macArch: 'arm64', label: 'macOS · Apple Silicon' });
    expect(resolved.releaseTag).toBe('v1.10.1.18');
    expect(resolved.recommended?.id).toBe('mac-arm64');
    expect(resolved.recommended?.href).toBe('https://example.com/mac-arm64.dmg');
    expect(resolved.recommended?.sizeLabel).toBe('112 MB');
    expect(resolved.desktop[0]?.id).toBe('mac-arm64');
    expect(resolved.desktop[0]?.badge).toBe('Recommended');
    expect(resolved.desktop[1]?.os).toBe('mac');
  });

  it('formats asset byte sizes cleanly', () => {
    expect(formatBytes(42 * 1024 * 1024)).toBe('42.0 MB');
    expect(formatBytes(118 * 1024 * 1024)).toBe('118 MB');
    expect(formatBytes(0)).toBe('');
  });
});
