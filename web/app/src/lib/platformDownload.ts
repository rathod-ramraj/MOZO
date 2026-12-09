export type DeviceOs = 'mac' | 'windows' | 'linux' | 'android' | 'other';
export type MacArch = 'arm64' | 'x64' | 'unknown';

export type DownloadCategory = 'desktop' | 'mobile';

export type DownloadVariantId =
  | 'mac-arm64'
  | 'mac-universal'
  | 'mac-x64'
  | 'win-exe'
  | 'win-msi'
  | 'linux-appimage'
  | 'linux-deb'
  | 'linux-rpm'
  | 'android-arm64'
  | 'android-universal'
  | 'wear-os';

export interface DetectedDevice {
  os: DeviceOs;
  macArch: MacArch;
  label: string;
}

export interface ReleaseAssetInfo {
  name: string;
  browser_download_url: string;
  size: number;
}

export interface LatestReleaseInfo {
  tag_name: string;
  html_url: string;
  assets: ReleaseAssetInfo[];
}

export interface DownloadOption {
  id: DownloadVariantId;
  category: DownloadCategory;
  os: DeviceOs;
  title: string;
  detail: string;
  badge?: string;
  href: string;
  directAsset: boolean;
  sizeLabel: string | null;
  steps?: string[];
}

interface NavigatorUADataLike {
  platform?: string;
  getHighEntropyValues?: (hints: string[]) => Promise<{ architecture?: string; platform?: string }>;
}

export interface PlatformProbeEnv {
  userAgent: string;
  platform: string;
  maxTouchPoints: number;
  userAgentData?: NavigatorUADataLike;
  webglRenderer?: string | null;
}

export const GITHUB_REPO = 'rathod-ramraj/MOZO';
export const RELEASES_PAGE_URL = `https://github.com/${GITHUB_REPO}/releases/latest`;
export const LATEST_RELEASE_API_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;

/**
 * Reads the WebGL renderer string locally in memory only to tell Apple Silicon
 * GPUs ("Apple GPU" / "Apple M1..M4") apart from Intel/AMD GPUs when browsers
 * like Safari and Firefox freeze `navigator.platform` as "MacIntel".
 */
function readWebglRenderer(): string | null {
  if (typeof document === 'undefined') return null;
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return null;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return typeof renderer === 'string' && renderer.trim() ? renderer.trim() : null;
  } catch {
    return null;
  }
}

function browserProbeEnv(): PlatformProbeEnv {
  if (typeof navigator === 'undefined') {
    return { userAgent: '', platform: '', maxTouchPoints: 0, webglRenderer: null };
  }
  const nav = navigator as Navigator & { userAgentData?: NavigatorUADataLike };
  return {
    userAgent: nav.userAgent ?? '',
    platform: nav.platform ?? '',
    maxTouchPoints: nav.maxTouchPoints ?? 0,
    userAgentData: nav.userAgentData,
    webglRenderer: readWebglRenderer(),
  };
}

export function classifyMacGpu(renderer: string | null | undefined): MacArch {
  if (!renderer) return 'unknown';
  if (/\bapple\b/i.test(renderer)) return 'arm64';
  if (/\b(intel|amd|ati|radeon|nvidia)\b/i.test(renderer)) return 'x64';
  return 'unknown';
}

export function classifyOs(env: Pick<PlatformProbeEnv, 'userAgent' | 'platform' | 'maxTouchPoints' | 'userAgentData'>): DeviceOs {
  const chPlatform = env.userAgentData?.platform?.trim().toLowerCase() ?? '';
  if (chPlatform) {
    if (chPlatform.includes('android')) return 'android';
    if (chPlatform.includes('mac')) return 'mac';
    if (chPlatform.includes('win')) return 'windows';
    if (chPlatform.includes('linux')) return 'linux';
    if (chPlatform.includes('ios')) return 'other';
  }

  const ua = env.userAgent;
  const plat = env.platform;
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua)) return 'other';
  // iPadOS reports desktop "MacIntel" with touch points > 1; do not recommend a .dmg there.
  if ((/mac/i.test(plat) || /macintosh|mac os x/i.test(ua)) && env.maxTouchPoints > 1) return 'other';
  if (/mac|darwin/i.test(plat) || /macintosh|mac os x/i.test(ua)) return 'mac';
  if (/win/i.test(plat) || /windows/i.test(ua)) return 'windows';
  if (/linux|x11/i.test(plat) || /linux/i.test(ua)) return 'linux';
  return 'other';
}

export function formatDeviceLabel(os: DeviceOs, macArch: MacArch): string {
  switch (os) {
    case 'mac':
      return macArch === 'arm64' ? 'macOS · Apple Silicon' : macArch === 'x64' ? 'macOS · Intel' : 'macOS';
    case 'windows':
      return 'Windows';
    case 'linux':
      return 'Linux';
    case 'android':
      return 'Android';
    default:
      return 'All platforms';
  }
}

export function detectInitialDevice(env: PlatformProbeEnv = browserProbeEnv()): DetectedDevice {
  const os = classifyOs(env);
  const macArch: MacArch = os === 'mac' ? classifyMacGpu(env.webglRenderer) : 'unknown';
  return { os, macArch, label: formatDeviceLabel(os, macArch) };
}

/**
 * Uses User-Agent Client Hints first when available, falling back to the
 * browser's GPU string on macOS (Safari/Firefox) where UA-CH is absent.
 */
export async function detectDevicePlatform(env: PlatformProbeEnv = browserProbeEnv()): Promise<DetectedDevice> {
  let os = classifyOs(env);
  let macArch: MacArch = 'unknown';

  const getHints = env.userAgentData?.getHighEntropyValues;
  if (typeof getHints === 'function') {
    try {
      const hints = await getHints.call(env.userAgentData, ['architecture', 'platform']);
      if (hints.platform) {
        os = classifyOs({ ...env, userAgentData: { platform: hints.platform } });
      }
      if (os === 'mac') {
        const arch = hints.architecture?.toLowerCase() ?? '';
        if (arch === 'arm' || arch === 'arm64') macArch = 'arm64';
        else if (arch === 'x86' || arch === 'x86_64' || arch === 'x64') macArch = 'x64';
      }
    } catch {
      // Permission or browser restriction: fall back cleanly below.
    }
  }

  if (os === 'mac' && macArch === 'unknown') {
    macArch = classifyMacGpu(env.webglRenderer);
  }

  return { os, macArch, label: formatDeviceLabel(os, macArch) };
}

export function recommendedDownloadId(device: DetectedDevice, availableIds?: ReadonlySet<DownloadVariantId>): DownloadVariantId | null {
  const has = (id: DownloadVariantId) => !availableIds || availableIds.has(id);
  switch (device.os) {
    case 'mac':
      if (device.macArch === 'arm64' && has('mac-arm64')) return 'mac-arm64';
      if (device.macArch === 'x64' && has('mac-x64')) return 'mac-x64';
      if (has('mac-universal')) return 'mac-universal';
      if (device.macArch === 'x64' && has('mac-arm64')) return 'mac-arm64';
      return has('mac-arm64') ? 'mac-arm64' : has('mac-x64') ? 'mac-x64' : null;
    case 'windows':
      return has('win-exe') ? 'win-exe' : has('win-msi') ? 'win-msi' : null;
    case 'linux':
      return has('linux-appimage') ? 'linux-appimage' : has('linux-deb') ? 'linux-deb' : null;
    case 'android':
      return has('android-arm64') ? 'android-arm64' : has('android-universal') ? 'android-universal' : null;
    default:
      return null;
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  return mb >= 100 ? `${Math.round(mb)} MB` : `${mb.toFixed(1)} MB`;
}

interface VariantSpec {
  id: DownloadVariantId;
  category: DownloadCategory;
  os: DeviceOs;
  title: string;
  detail: string;
  badge?: string;
  matchAsset: (name: string) => boolean;
  fallbackHref?: string;
  steps?: string[];
}

const MAC_INSTALL_STEPS = [
  'Open the .dmg and drag MUZO into Applications.',
  'Because Apple Developer ID notarization is not configured yet, macOS may block the first open: right-click MUZO in Applications and choose Open, or run xattr -cr /Applications/MUZO.app in Terminal.',
  'Launch MUZO — YouTube Music, addons, lyrics, Spotify and Discord work right out of the box with no browser extension.',
];

const WIN_INSTALL_STEPS = [
  'Run the installer (.exe or .msi) to install MUZO Desktop.',
  'If Windows SmartScreen warns on first launch, choose More info → Run anyway.',
  'Launch MUZO — no browser extension is needed.',
];

const LINUX_INSTALL_STEPS = [
  'For AppImage: make it executable (chmod +x MUZO*.AppImage) and run it (add --no-sandbox on Ubuntu 24.04+ if user namespaces are restricted).',
  'For .deb / .rpm: install via your distribution package manager, then launch MUZO.',
];

const ANDROID_INSTALL_STEPS = [
  'Open the downloaded .apk on your Android device.',
  'Allow installation from this source when prompted by Android.',
];

const VARIANT_SPECS: VariantSpec[] = [
  {
    id: 'mac-arm64',
    category: 'desktop',
    os: 'mac',
    title: 'macOS · Apple Silicon',
    detail: 'Native ARM64 build for M1, M2, M3 & M4 Macs (.dmg)',
    matchAsset: (n) => n.endsWith('-mac-arm64.dmg'),
    steps: MAC_INSTALL_STEPS,
  },
  {
    id: 'mac-universal',
    category: 'desktop',
    os: 'mac',
    title: 'macOS · Universal',
    detail: 'Single .dmg running natively on both Apple Silicon & Intel Macs',
    matchAsset: (n) => n.endsWith('-mac-universal.dmg'),
    steps: MAC_INSTALL_STEPS,
  },
  {
    id: 'mac-x64',
    category: 'desktop',
    os: 'mac',
    title: 'macOS · Intel',
    detail: 'Native x64 build for Intel-based Macs (.dmg)',
    matchAsset: (n) => n.endsWith('-mac-x64.dmg'),
    steps: MAC_INSTALL_STEPS,
  },
  {
    id: 'win-exe',
    category: 'desktop',
    os: 'windows',
    title: 'Windows · Installer',
    detail: 'Windows 10/11 64-bit setup (.exe)',
    matchAsset: (n) => n.endsWith('-win-x64.exe'),
    steps: WIN_INSTALL_STEPS,
  },
  {
    id: 'win-msi',
    category: 'desktop',
    os: 'windows',
    title: 'Windows · MSI Package',
    detail: 'Windows 10/11 64-bit enterprise installer (.msi)',
    matchAsset: (n) => n.endsWith('-win-x64.msi'),
    steps: WIN_INSTALL_STEPS,
  },
  {
    id: 'linux-appimage',
    category: 'desktop',
    os: 'linux',
    title: 'Linux · AppImage',
    detail: 'Portable x86_64 AppImage for most distributions',
    matchAsset: (n) => n.endsWith('.AppImage'),
    steps: LINUX_INSTALL_STEPS,
  },
  {
    id: 'linux-deb',
    category: 'desktop',
    os: 'linux',
    title: 'Linux · Debian / Ubuntu',
    detail: '64-bit package for Ubuntu, Debian & Mint (.deb)',
    matchAsset: (n) => n.endsWith('.deb'),
    steps: LINUX_INSTALL_STEPS,
  },
  {
    id: 'linux-rpm',
    category: 'desktop',
    os: 'linux',
    title: 'Linux · Fedora / RHEL',
    detail: '64-bit RPM package (.rpm)',
    matchAsset: (n) => n.endsWith('.rpm'),
    steps: LINUX_INSTALL_STEPS,
  },
  {
    id: 'android-arm64',
    category: 'mobile',
    os: 'android',
    title: 'Android · ARM64',
    detail: 'Recommended for modern Android phones (.apk)',
    matchAsset: (n) => n === 'app-prod-arm64-v8a-release.apk',
    fallbackHref: `https://github.com/${GITHUB_REPO}/releases/latest/download/app-prod-arm64-v8a-release.apk`,
    steps: ANDROID_INSTALL_STEPS,
  },
  {
    id: 'android-universal',
    category: 'mobile',
    os: 'android',
    title: 'Android · Universal',
    detail: 'Works on all Android phones & tablets (.apk)',
    matchAsset: (n) => n === 'app-prod-universal-release.apk',
    fallbackHref: `https://github.com/${GITHUB_REPO}/releases/latest/download/app-prod-universal-release.apk`,
    steps: ANDROID_INSTALL_STEPS,
  },
  {
    id: 'wear-os',
    category: 'mobile',
    os: 'android',
    title: 'Wear OS',
    detail: 'Companion app for Android smartwatches (.apk)',
    matchAsset: (n) => n === 'MUZOWear-prod-release.apk',
    fallbackHref: `https://github.com/${GITHUB_REPO}/releases/latest/download/MUZOWear-prod-release.apk`,
    steps: ANDROID_INSTALL_STEPS,
  },
];

export interface ResolvedDownloads {
  recommended: DownloadOption | null;
  desktop: DownloadOption[];
  mobile: DownloadOption[];
  releaseTag: string | null;
  releasesUrl: string;
}

export function resolveReleaseDownloads(release: LatestReleaseInfo | null, device: DetectedDevice): ResolvedDownloads {
  const assets = release?.assets ?? [];
  const releasesUrl = release?.html_url || RELEASES_PAGE_URL;

  const built: DownloadOption[] = VARIANT_SPECS.map((spec) => {
    const asset = assets.find((a) => spec.matchAsset(a.name)) ?? null;
    return {
      id: spec.id,
      category: spec.category,
      os: spec.os,
      title: spec.title,
      detail: spec.detail,
      href: asset?.browser_download_url ?? spec.fallbackHref ?? releasesUrl,
      directAsset: asset !== null || Boolean(spec.fallbackHref),
      sizeLabel: asset ? formatBytes(asset.size) : null,
      steps: spec.steps,
    };
  });

  // Only prioritize variants actually present in this release (when release metadata has loaded).
  const presentIds =
    release !== null
      ? new Set(built.filter((item) => item.directAsset).map((item) => item.id))
      : undefined;
  const recommendedId = recommendedDownloadId(device, presentIds);

  const prioritized = built.map((item) =>
    item.id === recommendedId ? { ...item, badge: 'Recommended' } : item,
  );

  // Put the user's detected OS rows first inside Desktop so their exact Mac/Windows/Linux group leads.
  const desktop = prioritized
    .filter((item) => item.category === 'desktop')
    .sort((a, b) => {
      const aMatch = Number(a.os === device.os);
      const bMatch = Number(b.os === device.os);
      if (aMatch !== bMatch) return bMatch - aMatch;
      return Number(b.id === recommendedId) - Number(a.id === recommendedId);
    });

  const mobile = prioritized.filter((item) => item.category === 'mobile');
  const recommended = prioritized.find((item) => item.id === recommendedId) ?? null;

  return {
    recommended,
    desktop,
    mobile,
    releaseTag: release?.tag_name ?? null,
    releasesUrl,
  };
}
