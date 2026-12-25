import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Ban, Flag, Send } from 'lucide-react';
import type { ChatMessage, MatchRecord, RpwProfile } from '../types';
import { sendChatMessage, subscribeMatchMessages } from '../lib/firebase';
import { AvatarEmblem } from './AvatarEmblem';
import { PROFILE_LIMITS } from '../lib/validation';

interface ChatsViewProps {
  currentUid: string;
  matches: MatchRecord[];
  profileMap: Record<string, RpwProfile>;
  activeMatchId: string | null;
  onSelectMatch: (matchId: string | null) => void;
  onBlock: (targetUid: string) => Promise<void>;
  onReport: (profile: RpwProfile) => void;
  onGoDiscover: () => void;
}

export const ChatsView: React.FC<ChatsViewProps> = ({
  currentUid,
  matches,
  profileMap,
  activeMatchId,
  onSelectMatch,
  onBlock,
  onReport,
  onGoDiscover,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  const selectedMatch = matches.find((m) => m.id === activeMatchId) || null;
  const otherUid = selectedMatch
    ? selectedMatch.userA === currentUid
      ? selectedMatch.userB
      : selectedMatch.userA
    : null;
  const otherProfile = otherUid ? profileMap[otherUid] : undefined;

  useEffect(() => {
    if (!activeMatchId) {
      setMessages([]);
      return;
    }
    setChatError('');
    const unsub = subscribeMatchMessages(
      activeMatchId,
      (list) => {
        setMessages(list);
      },
      () => {
        setChatError('Could not load messages for this chat.');
      }
    );
    return unsub;
  }, [activeMatchId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMatchId || !draft.trim() || sending) return;
    setSending(true);
    setChatError('');
    try {
      await sendChatMessage(activeMatchId, currentUid, draft);
      setDraft('');
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Message could not be sent.');
    } finally {
      setSending(false);
    }
  };

  if (matches.length === 0) {
    return (
      <section aria-label="Chats" className="space-y-8">
        <div className="border-b border-line pb-6">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">
            Chats
          </h1>
          <p className="mt-2 text-sm text-ink-secondary">
            Private, ad-free real-time conversations with your mutual RPW matches.
          </p>
        </div>

        <div className="theme-surface rounded-2xl border border-line bg-surface px-6 py-14 text-center">
          <h2 className="font-display text-3xl font-semibold text-ink">
            Your inbox is quiet for now
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-ink-secondary leading-relaxed">
            Once you match with a real RPW member, your live conversation thread appears here with automatic tracking-link scrubbing.
          </p>
          <button
            type="button"
            onClick={onGoDiscover}
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-accent px-5 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover cursor-pointer"
          >
            Go to Discover
          </button>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Chats" className="grid grid-cols-1 gap-6 lg:grid-cols-12 min-h-[60dvh]">
      {/* Match Thread List */}
      <aside
        className={`lg:col-span-4 rounded-2xl border border-line bg-surface overflow-hidden theme-surface ${
          activeMatchId ? 'hidden lg:block' : 'block'
        }`}
      >
        <div className="border-b border-line px-5 py-4">
          <h1 className="font-display text-2xl font-semibold text-ink">Chats</h1>
        </div>
        <div className="divide-y divide-line">
          {matches.map((match) => {
            const partnerId = match.userA === currentUid ? match.userB : match.userA;
            const partner = profileMap[partnerId];
            const isActive = match.id === activeMatchId;
            return (
              <button
                key={match.id}
                type="button"
                onClick={() => onSelectMatch(match.id)}
                className={`flex w-full items-center gap-3.5 px-5 py-4 text-left transition-colors cursor-pointer ${
                  isActive ? 'bg-accent-soft/70' : 'hover:bg-surface-muted'
                }`}
              >
                <AvatarEmblem
                  name={partner?.rpName || 'RPW'}
                  accent={partner?.avatarAccent || 'slate'}
                  photoData={partner?.photoData}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-ink truncate">
                    {partner?.rpName || 'RPW Member'}
                  </div>
                  <div className="mt-0.5 text-xs text-ink-secondary truncate">
                    {match.lastMessagePreview}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Active Conversation Panel */}
      <div
        className={`lg:col-span-8 flex flex-col rounded-2xl border border-line bg-surface overflow-hidden theme-surface min-h-[55dvh] ${
          activeMatchId ? 'flex' : 'hidden lg:flex'
        }`}
      >
        {selectedMatch ? (
          <>
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectMatch(null)}
                  aria-label="Back to conversation list"
                  className="lg:hidden inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-ink-secondary hover:bg-surface-muted cursor-pointer"
                >
                  <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <AvatarEmblem
                  name={otherProfile?.rpName || 'RPW'}
                  accent={otherProfile?.avatarAccent || 'slate'}
                  photoData={otherProfile?.photoData}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className="font-display text-2xl font-semibold text-ink truncate">
                    {otherProfile?.rpName || 'RPW Member'}
                  </div>
                  <div className="text-xs text-ink-muted truncate">
                    {otherProfile ? `${otherProfile.vibe} · ${otherProfile.rpStyle}` : 'Protected chat'}
                  </div>
                </div>
              </div>

              {otherProfile && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onReport(otherProfile)}
                    aria-label={`Report ${otherProfile.rpName}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
                  >
                    <Flag className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onBlock(otherProfile.ownerId)}
                    aria-label={`Block ${otherProfile.rpName}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
                  >
                    <Ban className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-6 space-y-3 max-h-[55dvh]">
              {messages.length === 0 ? (
                <p className="py-10 text-center text-sm text-ink-muted">
                  Send the first message to start your scene or chat. Links are cleaned of tracking parameters automatically.
                </p>
              ) : (
                messages.map((msg) => {
                  const mine = msg.senderId === currentUid;
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed break-words ${
                          mine
                            ? 'bg-accent text-accent-ink'
                            : 'bg-surface-muted text-ink'
                        }`}
                      >
                        {msg.body}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={endRef} />
            </div>

            {chatError && (
              <p role="alert" className="px-5 pb-2 text-xs text-accent">
                {chatError}
              </p>
            )}

            <form
              onSubmit={handleSend}
              className="flex items-center gap-2 border-t border-line p-3"
            >
              <input
                type="text"
                value={draft}
                maxLength={PROFILE_LIMITS.messageMax}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a message..."
                aria-label="Message text"
                className="theme-surface min-h-[44px] flex-1 rounded-xl border border-line bg-canvas px-4 text-sm text-ink placeholder:text-ink-muted"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                aria-label="Send message"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-10 text-center text-sm text-ink-muted">
            Select a conversation to begin chatting.
          </div>
        )}
      </div>
    </section>
  );
};
