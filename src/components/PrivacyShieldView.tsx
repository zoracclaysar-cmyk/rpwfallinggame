import React, { useEffect, useState } from 'react';
import { ShieldCheck, RotateCcw, Check } from 'lucide-react';
import {
  BLOCKED_AD_TRACKER_DOMAINS,
  readPrivacySettings,
  readPrivacyStats,
  resetPrivacyStats,
  testTrackerBlocking,
  writePrivacySettings,
  type PrivacyShieldSettings,
  type PrivacyShieldStats,
} from '../lib/privacyShield';
import { updateAccountPrivacy } from '../lib/firebase';

interface PrivacyShieldViewProps {
  currentUid: string;
}

export const PrivacyShieldView: React.FC<PrivacyShieldViewProps> = ({ currentUid }) => {
  const [settings, setSettings] = useState<PrivacyShieldSettings>(readPrivacySettings);
  const [stats, setStats] = useState<PrivacyShieldStats>(readPrivacyStats);
  const [sampleUrl, setSampleUrl] = useState(
    'https://pagead2.googlesyndication.com/pagead/js?utm_source=tracker&fbclid=demo123'
  );
  const [testResult, setTestResult] = useState<{
    blocked: boolean;
    cleanUrl: string;
    removedKeys: string[];
  } | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    const onShieldUpdate = (e: Event) => {
      const custom = e as CustomEvent<PrivacyShieldStats>;
      if (custom.detail) setStats(custom.detail);
    };
    window.addEventListener('falling-rpw-shield-updated', onShieldUpdate);
    return () => window.removeEventListener('falling-rpw-shield-updated', onShieldUpdate);
  }, []);

  const updateSetting = async (patch: Partial<PrivacyShieldSettings>) => {
    const next: PrivacyShieldSettings = { ...settings, ...patch };
    setSettings(next);
    writePrivacySettings(next);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
    try {
      await updateAccountPrivacy(currentUid, {
        privacyShieldEnabled: next.enabled,
        stripTrackingParams: next.stripTrackingParams,
        blockThirdPartyAds: next.blockThirdPartyAds,
      });
    } catch {
      // Local protection still applies even while offline
    }
  };

  const handleRunTest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sampleUrl.trim()) return;
    setTestResult(testTrackerBlocking(sampleUrl.trim()));
  };

  return (
    <section aria-label="Privacy Shield" className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-line pb-6">
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">
            Privacy Shield
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-secondary leading-relaxed">
            Built-in ad and tracker blocking protects your RPW profile, blocks third-party tracking requests inside this app, and strips tracking tags automatically.
          </p>
        </div>
        {savedNotice && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sage">
            <Check className="h-4 w-4" aria-hidden="true" />
            Saved
          </span>
        )}
      </div>

      {/* Real Device-Local Counters */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="theme-surface rounded-2xl border border-line bg-surface p-6">
          <div className="text-xs text-ink-muted">Ads &amp; trackers blocked</div>
          <div className="mt-2 font-mono text-3xl font-medium text-ink tabular-nums">
            {stats.blockedRequests}
          </div>
          <div className="mt-1 text-xs text-ink-secondary">Stored locally on this device</div>
        </div>
        <div className="theme-surface rounded-2xl border border-line bg-surface p-6">
          <div className="text-xs text-ink-muted">Tracking tags stripped</div>
          <div className="mt-2 font-mono text-3xl font-medium text-ink tabular-nums">
            {stats.strippedParams}
          </div>
          <div className="mt-1 text-xs text-ink-secondary">From URLs, bios, and messages</div>
        </div>
        <div className="theme-surface rounded-2xl border border-line bg-surface p-6">
          <div className="text-xs text-ink-muted">Blocked domains active</div>
          <div className="mt-2 font-mono text-3xl font-medium text-ink tabular-nums">
            {settings.enabled && settings.blockThirdPartyAds
              ? BLOCKED_AD_TRACKER_DOMAINS.length
              : 0}
          </div>
          <div className="mt-1 text-xs text-ink-secondary">
            {settings.enabled ? 'Shield turned on' : 'Shield paused'}
          </div>
        </div>
      </div>

      {/* Protection Toggles */}
      <div className="theme-surface rounded-2xl border border-line bg-surface divide-y divide-line">
        {[
          {
            key: 'enabled' as const,
            title: 'Master Privacy Shield',
            desc: 'Automatically guards fetch requests, beacons, URLs, and chat links inside Falling Game RPW.',
            value: settings.enabled,
          },
          {
            key: 'blockThirdPartyAds' as const,
            title: 'Block third-party ads & tracker domains',
            desc: 'Intercepts requests targeting known ad networks, analytics pixels, and cross-site trackers.',
            value: settings.blockThirdPartyAds,
          },
          {
            key: 'stripTrackingParams' as const,
            title: 'Auto-strip tracking query parameters',
            desc: 'Removes utm_, fbclid, gclid, igshid, and similar tracking tags from URLs and outgoing chat links.',
            value: settings.stripTrackingParams,
          },
        ].map((item) => (
          <div
            key={item.key}
            className="flex items-center justify-between gap-4 p-5"
          >
            <div>
              <div className="text-sm font-semibold text-ink">{item.title}</div>
              <p className="mt-1 text-xs text-ink-secondary leading-relaxed">{item.desc}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={item.value}
              aria-label={item.title}
              onClick={() => updateSetting({ [item.key]: !item.value })}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                item.value ? 'bg-accent' : 'bg-line-strong'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                  item.value ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        ))}
      </div>

      {/* Interactive Link Cleaner & Blocker Tester */}
      <div className="theme-surface rounded-2xl border border-line bg-surface p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-sage" aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold text-ink">
              Test a link or tracker URL
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setStats(resetPrivacyStats());
              setTestResult(null);
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset counters</span>
          </button>
        </div>

        <form onSubmit={handleRunTest} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={sampleUrl}
            onChange={(e) => setSampleUrl(e.target.value)}
            aria-label="URL to test against Privacy Shield"
            className="theme-surface min-h-[44px] flex-1 rounded-xl border border-line bg-canvas px-4 font-mono text-xs text-ink"
          />
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-accent px-5 text-sm font-medium text-accent-ink hover:bg-accent-hover whitespace-nowrap shrink-0 cursor-pointer"
          >
            Check URL
          </button>
        </form>

        {testResult && (
          <div className="rounded-xl border border-line bg-surface-muted/60 p-4 text-xs space-y-2">
            <div className="font-semibold text-ink">
              {testResult.blocked
                ? 'Blocked — known ad or tracker domain stopped'
                : 'Allowed domain — no known tracker host detected'}
            </div>
            <div className="text-ink-secondary">
              Cleaned URL:{' '}
              <span className="font-mono text-ink break-all">{testResult.cleanUrl}</span>
            </div>
            <div className="text-ink-secondary">
              {testResult.removedKeys.length > 0
                ? `Stripped parameters: ${testResult.removedKeys.join(', ')}`
                : 'No tracking query parameters found'}
            </div>
          </div>
        )}
      </div>

      {/* Note on Browser Scope */}
      <p className="text-xs text-ink-muted leading-relaxed">
        Note: Falling Game RPW enforces ad/tracker blocking, URL parameter scrubbing, and strict profile-data isolation inside this app session and saved messages. Standard web apps cannot filter ads inside unrelated third-party browser tabs or native apps.
      </p>
    </section>
  );
};
