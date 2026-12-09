import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Watch } from 'lucide-react';
import { useEffect, useState, type ComponentType } from 'react';
import { FaAndroid, FaApple, FaLinux, FaWindows } from 'react-icons/fa';
import { PageHeader } from '@/components/PageHeader';
import { PrefetchLink } from '@/components/PrefetchLink';
import { config } from '@/config';
import {
  LATEST_RELEASE_API_URL,
  detectDevicePlatform,
  detectInitialDevice,
  resolveReleaseDownloads,
  type DetectedDevice,
  type DownloadOption,
  type LatestReleaseInfo,
} from '@/lib/platformDownload';
import { settingsUi } from './settingsStyles';

async function fetchLatestRelease(): Promise<LatestReleaseInfo> {
  const response = await fetch(LATEST_RELEASE_API_URL, {
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!response.ok) throw new Error(`GitHub Releases returned ${response.status}`);
  return (await response.json()) as LatestReleaseInfo;
}

function osIconFor(option: DownloadOption): ComponentType<{ size?: number; className?: string }> {
  if (option.id === 'wear-os') return Watch;
  switch (option.os) {
    case 'mac':
      return FaApple;
    case 'windows':
      return FaWindows;
    case 'linux':
      return FaLinux;
    case 'android':
    default:
      return FaAndroid;
  }
}

function DownloadRow({
  option,
  highlight = false,
  onSelect,
}: {
  option: DownloadOption;
  highlight?: boolean;
  onSelect?: (option: DownloadOption) => void;
}) {
  const Icon = osIconFor(option);
  const meta = [option.sizeLabel, !option.directAsset ? 'View on GitHub Releases' : null].filter(Boolean).join(' · ');

  return (
    <a
      className={settingsUi.download}
      href={option.href}
      {...(option.directAsset ? { download: '' } : { target: '_blank', rel: 'noopener noreferrer' })}
      onClick={() => onSelect?.(option)}
    >
      <Icon size={26} className="text-primary" aria-hidden="true" />
      <span className={settingsUi.downloadText}>
        <span className="flex flex-wrap items-center gap-2">
          <span className={settingsUi.downloadTitle}>{option.title}</span>
          {(highlight || option.badge) && (
            <span className="rounded-[10px] bg-key/15 px-2 py-0.5 type-subhead-emphasized text-key">
              {option.badge ?? 'Recommended'}
            </span>
          )}
        </span>
        <span className={settingsUi.downloadDetail}>
          {option.detail}
          {meta ? ` · ${meta}` : ''}
        </span>
      </span>
      <ChevronRight size={16} strokeWidth={2.4} className={settingsUi.chevron} aria-hidden="true" />
    </a>
  );
}

export default function DownloadPage() {
  const [device, setDevice] = useState<DetectedDevice>(() => detectInitialDevice());
  const [selected, setSelected] = useState<DownloadOption | null>(null);

  useEffect(() => {
    let active = true;
    void detectDevicePlatform().then((resolved) => {
      if (active) setDevice(resolved);
    });
    return () => {
      active = false;
    };
  }, []);

  const releaseQuery = useQuery({
    queryKey: ['github', 'release', 'latest'],
    queryFn: fetchLatestRelease,
    staleTime: 5 * 60_000,
    retry: 1,
  });

  const resolved = resolveReleaseDownloads(releaseQuery.data ?? null, device);
  const activeSteps = selected?.steps ?? resolved.recommended?.steps ?? null;

  return (
    <div className={settingsUi.centered}>
      <PageHeader title="Download MUZO" back fallback="/home" />
      <div className={settingsUi.body}>
        <section className={settingsUi.group} aria-live="polite">
          <div className={settingsUi.row}>
            <span>Device</span>
            <span className={settingsUi.value}>{device.label}</span>
          </div>
          <div className={settingsUi.row}>
            <span>Latest release</span>
            <span className={settingsUi.value}>
              {releaseQuery.isPending && 'Checking…'}
              {!releaseQuery.isPending && resolved.releaseTag && (
                <>
                  <span className={settingsUi.dot} aria-hidden="true" />
                  {resolved.releaseTag}
                </>
              )}
              {!releaseQuery.isPending && !resolved.releaseTag && 'GitHub Releases'}
            </span>
          </div>
          {config.desktop && (
            <div className={settingsUi.row}>
              <span>Current app</span>
              <span className={settingsUi.value}>MUZO Desktop</span>
            </div>
          )}
        </section>

        {resolved.recommended && (
          <>
            <h2 className={settingsUi.sectionHeader}>Recommended for this device</h2>
            <section className={settingsUi.group}>
              <DownloadRow option={resolved.recommended} highlight onSelect={setSelected} />
            </section>
          </>
        )}

        {activeSteps && (
          <ol className={settingsUi.steps}>
            {activeSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        )}

        <h2 className={settingsUi.sectionHeader}>Desktop (No Extension Required)</h2>
        <section className={settingsUi.group}>
          {resolved.desktop.map((option) => (
            <DownloadRow key={option.id} option={option} onSelect={setSelected} />
          ))}
        </section>
        <p className={settingsUi.footer}>
          MUZO Desktop includes the built-in YouTube Music, addons, lyrics, Spotify and Discord bridge — no browser extension is needed.
        </p>

        <h2 className={settingsUi.sectionHeader}>Android &amp; Wear OS</h2>
        <section className={settingsUi.group}>
          {resolved.mobile.map((option) => (
            <DownloadRow key={option.id} option={option} onSelect={setSelected} />
          ))}
        </section>

        <p className={settingsUi.footer}>
          Prefer using MUZO in your web browser?{' '}
          <PrefetchLink to="/extension" className={settingsUi.inlineLink}>
            Get the browser extension
          </PrefetchLink>{' '}
          or view{' '}
          <a
            href={resolved.releasesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={settingsUi.inlineLink}
          >
            all assets &amp; SHA256SUMS on GitHub
          </a>
          .
        </p>
      </div>
    </div>
  );
}
