import React, { useState } from 'react';
import { Heart, X, Share2, Check, Flag, Ban, RotateCcw } from 'lucide-react';
import {
  LOOKING_FOR_OPTIONS,
  type LookingFor,
  type RpwProfile,
} from '../types';
import { AvatarEmblem } from './AvatarEmblem';
import { stripTrackingParametersFromUrl } from '../lib/privacyShield';

interface DiscoverViewProps {
  profiles: RpwProfile[];
  loading: boolean;
  onLike: (targetUid: string) => Promise<void>;
  onPass: (targetUid: string) => Promise<void>;
  onBlock: (targetUid: string) => Promise<void>;
  onReport: (profile: RpwProfile) => void;
  onRefresh: () => Promise<void>;
}

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  profiles,
  loading,
  onLike,
  onPass,
  onBlock,
  onReport,
  onRefresh,
}) => {
  const [filter, setFilter] = useState<'All' | LookingFor>('All');
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const visibleProfiles =
    filter === 'All' ? profiles : profiles.filter((p) => p.lookingFor === filter);

  const handleCopyInvite = async () => {
    const clean = stripTrackingParametersFromUrl(window.location.origin).cleanUrl;
    try {
      await navigator.clipboard.writeText(clean);
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 2500);
    } catch {
      setCopiedInvite(false);
    }
  };

  const handleAction = async (uid: string, action: () => Promise<void>) => {
    setBusyUid(uid);
    try {
      await action();
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <section aria-label="Discover RPW Chatmates" className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-line pb-6">
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">
            Find your chatmate
          </h1>
          <p className="mt-2 max-w-xl text-sm text-ink-secondary leading-relaxed">
            Real RPW members only. No ads, no tracking scripts, and no placeholder accounts.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="theme-surface inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-muted whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
        >
          <RotateCcw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Interactive Filter Tabs */}
      <div
        className="flex flex-wrap items-center gap-2"
        role="tablist"
        aria-label="Filter by connection type"
      >
        {(['All', ...LOOKING_FOR_OPTIONS] as const).map((option) => (
          <button
            key={option}
            type="button"
            role="tab"
            aria-selected={filter === option}
            onClick={() => setFilter(option)}
            className={`min-h-[40px] rounded-xl px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === option
                ? 'bg-accent text-accent-ink'
                : 'border border-line bg-surface text-ink-secondary hover:bg-surface-muted hover:text-ink'
            }`}
          >
            {option}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-64 animate-pulse rounded-2xl border border-line bg-surface-muted/60"
            />
          ))}
        </div>
      ) : visibleProfiles.length === 0 ? (
        <div className="theme-surface rounded-2xl border border-line bg-surface px-6 py-14 text-center">
          <h2 className="font-display text-3xl font-semibold text-ink tracking-tight">
            {filter === 'All'
              ? 'Clean launch — waiting for real members'
              : `No members under ${filter} yet`}
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-ink-secondary leading-relaxed">
            {filter === 'All'
              ? 'Falling Game RPW launches with zero fake or placeholder users. Share your clean, tracker-free link to invite fellow RPW members to join you.'
              : 'Try switching back to All to check other RPW vibes, or invite someone who matches this mood.'}
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {filter !== 'All' && (
              <button
                type="button"
                onClick={() => setFilter('All')}
                className="theme-surface inline-flex min-h-[44px] items-center justify-center rounded-xl border border-line bg-surface px-5 text-sm font-medium text-ink hover:bg-surface-muted cursor-pointer"
              >
                Show all vibes
              </button>
            )}
            <button
              type="button"
              onClick={handleCopyInvite}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover cursor-pointer"
            >
              {copiedInvite ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Invite link copied</span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  <span>Copy clean invite link</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visibleProfiles.map((profile) => {
            const busy = busyUid === profile.ownerId;
            return (
              <article
                key={profile.ownerId}
                className="theme-surface flex flex-col justify-between rounded-2xl border border-line bg-surface p-6"
              >
                <div>
                  <div className="flex items-start gap-4">
                    <AvatarEmblem
                      name={profile.rpName}
                      accent={profile.avatarAccent}
                      photoData={profile.photoData}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <h2 className="font-display text-2xl font-semibold text-ink truncate">
                        {profile.rpName}
                      </h2>
                      <p className="font-mono text-xs text-ink-muted truncate">
                        @{profile.handle}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-1.5 text-xs text-ink-secondary">
                    <span>{profile.ageRange}</span>
                    {profile.pronouns && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{profile.pronouns}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{profile.vibe}</span>
                    <span aria-hidden="true">·</span>
                    <span>{profile.rpStyle}</span>
                  </div>

                  <p className="mt-3 text-sm text-ink leading-relaxed">
                    {profile.bio}
                  </p>

                  <p className="mt-4 text-xs text-ink-muted">
                    Looking for {profile.lookingFor.toLowerCase()}
                  </p>
                </div>

                <div className="mt-6 border-t border-line pt-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleAction(profile.ownerId, () => onPass(profile.ownerId))
                      }
                      aria-label={`Pass ${profile.rpName}`}
                      className="theme-surface inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:opacity-50 cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                      <span>Pass</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleAction(profile.ownerId, () => onLike(profile.ownerId))
                      }
                      aria-label={`Like ${profile.rpName}`}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-50 cursor-pointer"
                    >
                      <Heart className="h-4 w-4" aria-hidden="true" />
                      <span>Connect</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onReport(profile)}
                      aria-label={`Report ${profile.rpName}`}
                      title="Report"
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
                    >
                      <Flag className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleAction(profile.ownerId, () => onBlock(profile.ownerId))
                      }
                      aria-label={`Block ${profile.rpName}`}
                      title="Block"
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
                    >
                      <Ban className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
