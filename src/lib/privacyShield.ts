/**
 * Built-in Ad & Tracking Data Shield for Falling Game RPW.
 * Blocks known third-party advertising & tracking domains on fetch/sendBeacon,
 * strips cross-site tracking parameters from URLs and shared text links,
 * and keeps all counters strictly local to this device.
 */

export const BLOCKED_AD_TRACKER_DOMAINS: readonly string[] = [
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'google-analytics.com',
  'googletagmanager.com',
  'googletagservices.com',
  'connect.facebook.net',
  'graph.facebook.com',
  'facebook.com/tr',
  'analytics.tiktok.com',
  'ads-api.twitter.com',
  'ads.twitter.com',
  'static.ads-twitter.com',
  'taboola.com',
  'outbrain.com',
  'criteo.com',
  'criteo.net',
  'scorecardresearch.com',
  'quantserve.com',
  'hotjar.com',
  'mixpanel.com',
  'amplitude.com',
  'segment.io',
  'segment.com',
  'branch.io',
  'adjust.com',
  'appsflyer.com',
  'adnxs.com',
  'pubmatic.com',
  'rubiconproject.com',
  'openx.net',
  'amazon-adsystem.com',
  'pixel.advertising.com',
  'clarity.ms',
  'bat.bing.com',
];

export const TRACKING_QUERY_PARAMS: readonly string[] = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'fbclid',
  'gclid',
  'gclsrc',
  'dclid',
  'ttclid',
  'msclkid',
  'twclid',
  'mc_eid',
  'mc_cid',
  'igshid',
  'si',
  'ref_src',
  '_hsenc',
  '_hsmi',
  'yclid',
  'vero_id',
  'mkt_tok',
];

export interface PrivacyShieldStats {
  blockedRequests: number;
  strippedParams: number;
  lastProtectedAt: string | null;
}

export interface PrivacyShieldSettings {
  enabled: boolean;
  blockThirdPartyAds: boolean;
  stripTrackingParams: boolean;
}

const STATS_STORAGE_KEY = 'falling-rpw-privacy-stats';
const SETTINGS_STORAGE_KEY = 'falling-rpw-privacy-settings';

export const DEFAULT_SHIELD_SETTINGS: PrivacyShieldSettings = {
  enabled: true,
  blockThirdPartyAds: true,
  stripTrackingParams: true,
};

export function isBlockedTrackerUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl, typeof window !== 'undefined' ? window.location.origin : 'https://falling.local');
  } catch {
    return false;
  }

  const host = parsed.hostname.toLowerCase();
  const hostAndPath = `${host}${parsed.pathname.toLowerCase()}`;

  return BLOCKED_AD_TRACKER_DOMAINS.some((domain) => {
    const d = domain.toLowerCase();
    if (d.includes('/')) {
      return hostAndPath.startsWith(d) || hostAndPath.includes(`.${d}`);
    }
    return host === d || host.endsWith(`.${d}`);
  });
}

export function stripTrackingParametersFromUrl(rawUrl: string): {
  cleanUrl: string;
  removedCount: number;
  removedKeys: string[];
} {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { cleanUrl: rawUrl, removedCount: 0, removedKeys: [] };
  }

  const removedKeys: string[] = [];
  const keysToDelete: string[] = [];
  parsed.searchParams.forEach((_value, key) => {
    const lower = key.toLowerCase();
    if (lower.startsWith('utm_') || TRACKING_QUERY_PARAMS.includes(lower)) {
      keysToDelete.push(key);
    }
  });

  for (const key of keysToDelete) {
    parsed.searchParams.delete(key);
    removedKeys.push(key);
  }

  return {
    cleanUrl: parsed.toString(),
    removedCount: removedKeys.length,
    removedKeys,
  };
}

export function sanitizeLinksInText(input: string): {
  sanitizedText: string;
  removedParams: number;
} {
  let removedParams = 0;
  const sanitizedText = input.replace(/https?:\/\/[^\s<>")]+/gi, (match) => {
    const result = stripTrackingParametersFromUrl(match);
    removedParams += result.removedCount;
    return result.cleanUrl;
  });
  return { sanitizedText, removedParams };
}

export function readPrivacySettings(): PrivacyShieldSettings {
  if (typeof window === 'undefined') return DEFAULT_SHIELD_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SHIELD_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PrivacyShieldSettings>;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
      blockThirdPartyAds:
        typeof parsed.blockThirdPartyAds === 'boolean' ? parsed.blockThirdPartyAds : true,
      stripTrackingParams:
        typeof parsed.stripTrackingParams === 'boolean' ? parsed.stripTrackingParams : true,
    };
  } catch {
    return DEFAULT_SHIELD_SETTINGS;
  }
}

export function writePrivacySettings(settings: PrivacyShieldSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function readPrivacyStats(): PrivacyShieldStats {
  if (typeof window === 'undefined') {
    return { blockedRequests: 0, strippedParams: 0, lastProtectedAt: null };
  }
  try {
    const raw = window.localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return { blockedRequests: 0, strippedParams: 0, lastProtectedAt: null };
    const parsed = JSON.parse(raw) as Partial<PrivacyShieldStats>;
    return {
      blockedRequests:
        typeof parsed.blockedRequests === 'number' && parsed.blockedRequests >= 0
          ? parsed.blockedRequests
          : 0,
      strippedParams:
        typeof parsed.strippedParams === 'number' && parsed.strippedParams >= 0
          ? parsed.strippedParams
          : 0,
      lastProtectedAt:
        typeof parsed.lastProtectedAt === 'string' ? parsed.lastProtectedAt : null,
    };
  } catch {
    return { blockedRequests: 0, strippedParams: 0, lastProtectedAt: null };
  }
}

function recordShieldEvent(blockedDelta: number, strippedDelta: number): void {
  if (typeof window === 'undefined') return;
  const current = readPrivacyStats();
  const next: PrivacyShieldStats = {
    blockedRequests: current.blockedRequests + blockedDelta,
    strippedParams: current.strippedParams + strippedDelta,
    lastProtectedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new CustomEvent('falling-rpw-shield-updated', { detail: next }));
}

export function resetPrivacyStats(): PrivacyShieldStats {
  const empty: PrivacyShieldStats = {
    blockedRequests: 0,
    strippedParams: 0,
    lastProtectedAt: null,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(empty));
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new CustomEvent('falling-rpw-shield-updated', { detail: empty }));
  }
  return empty;
}

export function recordStrippedParams(count: number): void {
  if (count > 0) {
    recordShieldEvent(0, count);
  }
}

export function testTrackerBlocking(testUrl: string): {
  blocked: boolean;
  cleanUrl: string;
  removedKeys: string[];
} {
  const settings = readPrivacySettings();
  const blocked =
    settings.enabled && settings.blockThirdPartyAds && isBlockedTrackerUrl(testUrl);
  const stripResult =
    settings.enabled && settings.stripTrackingParams
      ? stripTrackingParametersFromUrl(testUrl)
      : { cleanUrl: testUrl, removedCount: 0, removedKeys: [] };

  if (blocked || stripResult.removedCount > 0) {
    recordShieldEvent(blocked ? 1 : 0, stripResult.removedCount);
  }

  return {
    blocked,
    cleanUrl: stripResult.cleanUrl,
    removedKeys: stripResult.removedKeys,
  };
}

let shieldInstalled = false;

/**
 * Installs runtime privacy protection across the current tab:
 * 1. Strips tracking query params from the active browser URL on load.
 * 2. Intercepts fetch() and navigator.sendBeacon() to block known ad/tracker hosts.
 */
export function installPrivacyShield(): void {
  if (typeof window === 'undefined' || shieldInstalled) return;
  shieldInstalled = true;

  // 1. Clean current URL tracking query parameters on boot
  try {
    const initialSettings = readPrivacySettings();
    if (initialSettings.enabled && initialSettings.stripTrackingParams) {
      const cleaned = stripTrackingParametersFromUrl(window.location.href);
      if (cleaned.removedCount > 0) {
        window.history.replaceState({}, document.title, cleaned.cleanUrl);
        recordShieldEvent(0, cleaned.removedCount);
      }
    }
  } catch {
    // Skip URL rewrite if restricted by sandboxed iframe context
  }

  // 2. Intercept fetch requests to known ad/tracker domains when permitted
  try {
    const fetchDesc = Object.getOwnPropertyDescriptor(window, 'fetch');
    const canReplaceFetch =
      !fetchDesc || fetchDesc.writable === true || fetchDesc.configurable === true;

    if (canReplaceFetch && typeof window.fetch === 'function') {
      const originalFetch = window.fetch.bind(window);
      const wrappedFetch: typeof window.fetch = async (
        input: RequestInfo | URL,
        init?: RequestInit
      ) => {
        const settings = readPrivacySettings();
        const urlStr =
          typeof input === 'string'
            ? input
            : input instanceof URL
              ? input.toString()
              : input.url;

        if (settings.enabled && settings.blockThirdPartyAds && isBlockedTrackerUrl(urlStr)) {
          recordShieldEvent(1, 0);
          return new Response('', {
            status: 204,
            statusText: 'Blocked by Falling Game RPW Privacy Shield',
          });
        }

        return originalFetch(input, init);
      };

      if (fetchDesc?.writable) {
        window.fetch = wrappedFetch;
      } else {
        Object.defineProperty(window, 'fetch', {
          value: wrappedFetch,
          configurable: true,
          writable: true,
        });
      }
    }
  } catch {
    // Host environment exposes window.fetch as non-configurable/getter-only; continue cleanly
  }

  // 3. Intercept sendBeacon telemetry to known ad/tracker domains when permitted
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const beaconDesc = Object.getOwnPropertyDescriptor(navigator, 'sendBeacon');
      const canReplaceBeacon =
        !beaconDesc || beaconDesc.writable === true || beaconDesc.configurable === true;

      if (canReplaceBeacon) {
        const originalBeacon = navigator.sendBeacon.bind(navigator);
        const wrappedBeacon: typeof navigator.sendBeacon = (
          url: string | URL,
          data?: BodyInit | null
        ): boolean => {
          const settings = readPrivacySettings();
          const urlStr = typeof url === 'string' ? url : url.toString();
          if (settings.enabled && settings.blockThirdPartyAds && isBlockedTrackerUrl(urlStr)) {
            recordShieldEvent(1, 0);
            return true;
          }
          return originalBeacon(url, data);
        };

        if (beaconDesc?.writable) {
          navigator.sendBeacon = wrappedBeacon;
        } else {
          Object.defineProperty(navigator, 'sendBeacon', {
            value: wrappedBeacon,
            configurable: true,
            writable: true,
          });
        }
      }
    }
  } catch {
    // Host environment exposes sendBeacon as non-configurable/getter-only; continue cleanly
  }
}
