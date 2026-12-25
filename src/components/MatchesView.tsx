import React, { useState } from 'react';
import { MessageCircle, Heart, RotateCcw } from 'lucide-react';
import type { MatchRecord, RpwProfile } from '../types';
import { AvatarEmblem } from './AvatarEmblem';

interface MatchesViewProps {
  currentUid: string;
  matches: MatchRecord[];
  incomingProfiles: RpwProfile[];
  profileMap: Record<string, RpwProfile>;
  loading?: boolean;
  onRefresh?: () => Promise<void>;
  onOpenChat: (matchId: string) => void;
  onAcceptLike: (targetUid: string) => Promise<void>;
  onGoDiscover: () => void;
}

function formatReadableError(err: unknown): string {
  if (err instanceof Error) {
    try {
      const parsed = JSON.parse(err.message) as { error?: string };
      return parsed?.error || err.message;
    } catch {
      return err.message;
    }
  }
  return 'Could not match back right now. Please try again.';
}

export const MatchesView: React.FC<MatchesViewProps> = ({
  currentUid,
  matches,
  incomingProfiles,
  profileMap,
  loading = false,
  onRefresh,
  onOpenChat,
  onAcceptLike,
  onGoDiscover,
}) => {
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [errorByUid, setErrorByUid] = useState<Record<string, string>>({});

  const handleMatchBack = async (targetUid: string) => {
    setBusyUid(targetUid);
    setErrorByUid((prev) => {
      const next = { ...prev };
      delete next[targetUid];
      return next;
    });
    try {
      await onAcceptLike(targetUid);
    } catch (err) {
      setErrorByUid((prev) => ({
        ...prev,
        [targetUid]: formatReadableError(err),
      }));
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <section aria-label="Matches and Likes" className="space-y-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-line pb-6">
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">
            Matches
          </h1>
          <p className="mt-2 text-sm text-ink-secondary">
            Mutual connections and members who want to start a story with you.
          </p>
        </div>
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="theme-surface inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-muted whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
          >
            <RotateCcw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
        )}
      </div>

      {/* Incoming Likes */}
      {incomingProfiles.length > 0 && (
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-ink">
            People who connected with you
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {incomingProfiles.map((p) => {
              const busy = busyUid === p.ownerId;
              const errMsg = errorByUid[p.ownerId];
              return (
                <article
                  key={p.ownerId}
                  className="theme-surface flex flex-col justify-between rounded-2xl border border-line bg-surface p-5"
                >
                  <div>
                    <div className="flex items-start gap-3.5">
                      <AvatarEmblem
                        name={p.rpName}
                        accent={p.avatarAccent}
                        photoData={p.photoData}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-2xl font-semibold text-ink truncate">
                          {p.rpName}
                        </h3>
                        <p className="text-xs text-ink-muted">
                          {p.vibe} · {p.rpStyle}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-ink-secondary line-clamp-2">{p.bio}</p>
                  </div>
                  <div className="mt-4 space-y-2">
                    {errMsg && (
                      <p role="alert" className="text-xs font-medium text-accent">
                        {errMsg}
                      </p>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleMatchBack(p.ownerId)}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
                    >
                      <Heart className="h-4 w-4" aria-hidden="true" />
                      <span>{busy ? 'Matching...' : 'Match back'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Mutual Matches */}
      <div className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-ink">
          Mutual chatmates
        </h2>

        {matches.length === 0 ? (
          <div className="theme-surface rounded-2xl border border-line bg-surface px-6 py-12 text-center">
            <h3 className="font-display text-2xl font-semibold text-ink">
              No mutual matches yet
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-ink-secondary leading-relaxed">
              When both you and another RPW member tap Connect, your private real-time chat room opens here automatically.
            </p>
            <button
              type="button"
              onClick={onGoDiscover}
              className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-accent px-5 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover cursor-pointer"
            >
              Browse Discover
            </button>
          </div>
        ) : (
          <div className="divide-y divide-line border-y border-line">
            {matches.map((match) => {
              const otherUid = match.userA === currentUid ? match.userB : match.userA;
              const other = profileMap[otherUid];
              return (
                <div
                  key={match.id}
                  className="flex items-center justify-between gap-4 py-4"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <AvatarEmblem
                      name={other?.rpName || 'RPW'}
                      accent={other?.avatarAccent || 'slate'}
                      photoData={other?.photoData}
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="font-display text-2xl font-semibold text-ink truncate">
                        {other?.rpName || 'RPW Member'}
                      </div>
                      <p className="truncate text-sm text-ink-secondary">
                        {match.lastMessagePreview}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenChat(match.id)}
                    className="theme-surface inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-muted whitespace-nowrap cursor-pointer"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Message</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
