import React, { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Compass, Heart, MessageCircle, User as UserIcon } from 'lucide-react';
import {
  blockMember,
  fetchDiscoverableProfiles,
  fetchIncomingLikes,
  fetchMatchesForUser,
  fetchMyBlocks,
  fetchMySentLikes,
  getMyProfile,
  getProfileByUid,
  saveMyProfile,
  sendLikeOrPass,
  signOutUser,
  submitSafetyReport,
  subscribeAuthState,
  testFirestoreConnection,
  updateProfilePhoto,
} from './lib/firebase';
import { RULES_VERSION } from './constants/rules';
import { useTheme } from './hooks/useTheme';
import type {
  AppView,
  MatchRecord,
  ReportReason,
  RpwProfile,
  RpwProfileDraft,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { RulesGateView } from './components/RulesGateView';
import { AuthView } from './components/AuthView';
import { ProfileForm } from './components/ProfileForm';
import { DiscoverView } from './components/DiscoverView';
import { MatchesView } from './components/MatchesView';
import { ChatsView } from './components/ChatsView';
import { ProfileView } from './components/ProfileView';
import { ReportModal } from './components/ReportModal';
import { ThemeToggle } from './components/ThemeToggle';
import { InstallAppButton } from './components/InstallAppButton';
import { OfflineBanner } from './components/OfflineBanner';

const RULES_ACCEPTED_KEY = 'falling-rpw-rules-accepted';

function hasAcceptedRulesLocally(): boolean {
  try {
    return window.localStorage.getItem(RULES_ACCEPTED_KEY) === RULES_VERSION;
  } catch {
    return false;
  }
}

function saveRulesAcceptedLocally(): void {
  try {
    window.localStorage.setItem(RULES_ACCEPTED_KEY, RULES_VERSION);
  } catch {
    // Ignore storage errors
  }
}

const NAV_ITEMS: Array<{ id: AppView; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'discover', label: 'Discover', icon: Compass },
  { id: 'matches', label: 'Matches', icon: Heart },
  { id: 'chats', label: 'Chats', icon: MessageCircle },
  { id: 'profile', label: 'Profile', icon: UserIcon },
];

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [rulesAccepted, setRulesAccepted] = useState<boolean>(() => hasAcceptedRulesLocally());
  const [showingRulesModal, setShowingRulesModal] = useState(false);
  const [authMode, setAuthMode] = useState<'signup' | 'login'>('signup');

  const [myProfile, setMyProfile] = useState<RpwProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [activeView, setActiveView] = useState<AppView>('discover');
  const [discoverProfiles, setDiscoverProfiles] = useState<RpwProfile[]>([]);
  const [incomingProfiles, setIncomingProfiles] = useState<RpwProfile[]>([]);
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [profileMap, setProfileMap] = useState<Record<string, RpwProfile>>({});
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<RpwProfile | null>(null);

  const showNotice = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = subscribeAuthState((firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadWorkspaceData = useCallback(async (uid: string) => {
    setDataLoading(true);
    try {
      const [allPublic, sentLikes, incomingLikes, myBlocks, myMatches] = await Promise.all([
        fetchDiscoverableProfiles(),
        fetchMySentLikes(uid),
        fetchIncomingLikes(uid),
        fetchMyBlocks(uid),
        fetchMatchesForUser(uid),
      ]);

      const blockedSet = new Set(myBlocks.map((b) => b.blockedId));
      const actedSet = new Set(sentLikes.map((l) => l.toUid));
      const map: Record<string, RpwProfile> = {};

      for (const p of allPublic) {
        map[p.ownerId] = p;
      }

      // Ensure profiles for existing matches & incoming likes are fetched even if discoverable=false
      const neededUids = new Set<string>();
      for (const m of myMatches) {
        const partnerId = m.userA === uid ? m.userB : m.userA;
        if (!map[partnerId]) neededUids.add(partnerId);
      }
      for (const inc of incomingLikes) {
        if (!map[inc.fromUid] && !blockedSet.has(inc.fromUid)) neededUids.add(inc.fromUid);
      }
      if (neededUids.size > 0) {
        const extras = await Promise.all(
          Array.from(neededUids).map((id) => getProfileByUid(id).catch(() => null))
        );
        for (const p of extras) {
          if (p) map[p.ownerId] = p;
        }
      }

      const filteredDiscover = allPublic.filter(
        (p) => p.ownerId !== uid && !blockedSet.has(p.ownerId) && !actedSet.has(p.ownerId)
      );

      const matchedPartnerIds = new Set(
        myMatches.map((m) => (m.userA === uid ? m.userB : m.userA))
      );
      const filteredIncoming = incomingLikes
        .map((l) => map[l.fromUid])
        .filter(
          (p): p is RpwProfile =>
            Boolean(p) && !blockedSet.has(p.ownerId) && !matchedPartnerIds.has(p.ownerId)
        );

      const filteredMatches = myMatches.filter((m) => {
        const partnerId = m.userA === uid ? m.userB : m.userA;
        return !blockedSet.has(partnerId);
      });

      setProfileMap(map);
      setDiscoverProfiles(filteredDiscover);
      setIncomingProfiles(filteredIncoming);
      setMatches(filteredMatches);
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setMyProfile(null);
      setDiscoverProfiles([]);
      setIncomingProfiles([]);
      setMatches([]);
      return;
    }

    let cancelled = false;
    setProfileLoading(true);
    getMyProfile(user.uid)
      .then(async (prof) => {
        if (cancelled) return;
        setMyProfile(prof);
        if (prof) {
          await loadWorkspaceData(user.uid);
        }
      })
      .finally(() => {
        if (!cancelled) setProfileLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user, loadWorkspaceData]);

  const handleRulesAccept = (mode: 'signup' | 'login') => {
    saveRulesAcceptedLocally();
    setRulesAccepted(true);
    setAuthMode(mode);
    setShowingRulesModal(false);
  };

  const handleCreateOrUpdateProfile = async (draft: RpwProfileDraft) => {
    if (!user) return;
    const isUpdate = Boolean(myProfile);
    const saved = await saveMyProfile(user.uid, draft, isUpdate);
    setMyProfile(saved);
    showNotice(isUpdate ? 'Profile updated.' : 'Welcome to Falling Game RPW.');
    await loadWorkspaceData(user.uid);
  };

  const handleUpdatePhoto = async (photoData: string) => {
    if (!user) return;
    const savedUrl = await updateProfilePhoto(user.uid, photoData);
    setMyProfile((prev) => (prev ? { ...prev, photoData: savedUrl } : prev));
    showNotice(savedUrl ? 'Profile picture saved.' : 'Profile picture removed.');
  };

  const handleLike = async (targetUid: string) => {
    if (!user) return;
    const res = await sendLikeOrPass(user.uid, targetUid, 'like');
    setDiscoverProfiles((prev) => prev.filter((p) => p.ownerId !== targetUid));
    if (res.matched && res.matchId) {
      setIncomingProfiles((prev) => prev.filter((p) => p.ownerId !== targetUid));
      showNotice('It is a match. Your private chat room is now open.');
      await loadWorkspaceData(user.uid);
      setActiveMatchId(res.matchId);
      setActiveView('chats');
    } else {
      showNotice('Connection sent.');
    }
  };

  const handlePass = async (targetUid: string) => {
    if (!user) return;
    await sendLikeOrPass(user.uid, targetUid, 'pass');
    setDiscoverProfiles((prev) => prev.filter((p) => p.ownerId !== targetUid));
  };

  const handleBlock = async (targetUid: string) => {
    if (!user) return;
    await blockMember(user.uid, targetUid);
    setDiscoverProfiles((prev) => prev.filter((p) => p.ownerId !== targetUid));
    setIncomingProfiles((prev) => prev.filter((p) => p.ownerId !== targetUid));
    setMatches((prev) =>
      prev.filter((m) => m.userA !== targetUid && m.userB !== targetUid)
    );
    if (activeMatchId && activeMatchId.includes(targetUid)) {
      setActiveMatchId(null);
    }
    showNotice('Member blocked.');
  };

  const handleSubmitReport = async (reason: ReportReason, details: string) => {
    if (!user || !reportTarget) return;
    await submitSafetyReport(user.uid, reportTarget.ownerId, reason, details);
    showNotice('Safety report submitted. Thank you for keeping RPW safe.');
  };

  const handleSignOut = async () => {
    await signOutUser();
    setMyProfile(null);
    setActiveMatchId(null);
    setActiveView('discover');
    showNotice('Signed out cleanly.');
  };

  return (
    <ErrorBoundary>
      {!authReady || profileLoading ? (
        <div className="min-h-dvh flex items-center justify-center bg-canvas text-ink theme-surface">
          <div className="text-center space-y-2">
            <div className="font-display text-3xl font-semibold tracking-tight">
              Falling Game RPW
            </div>
            <p className="text-xs text-ink-muted">Loading securely...</p>
          </div>
        </div>
      ) : showingRulesModal ? (
        <RulesGateView
          theme={theme}
          onToggleTheme={toggleTheme}
          onAccept={handleRulesAccept}
          alreadyAccepted={rulesAccepted}
          onClose={() => setShowingRulesModal(false)}
        />
      ) : !user ? (
        !rulesAccepted ? (
          <RulesGateView
            theme={theme}
            onToggleTheme={toggleTheme}
            onAccept={handleRulesAccept}
          />
        ) : (
          <AuthView
            initialMode={authMode}
            theme={theme}
            onToggleTheme={toggleTheme}
            onBackToRules={() => setRulesAccepted(false)}
          />
        )
      ) : !myProfile ? (
        <div className="min-h-dvh bg-canvas text-ink theme-surface">
          <header className="mx-auto flex max-w-4xl items-center justify-between gap-4 border-b border-line px-5 py-4 pt-safe md:px-8">
            <span className="font-display text-2xl font-semibold tracking-tight whitespace-nowrap shrink-0">
              Falling Game RPW
            </span>
            <div className="flex items-center gap-2.5 shrink-0">
              <ThemeToggle theme={theme} onToggle={toggleTheme} compact />
              <InstallAppButton />
            </div>
          </header>
          <main className="mx-auto max-w-2xl px-5 py-10 md:px-8">
            <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">
              Create your RPW profile
            </h1>
            <p className="mt-2 text-sm text-ink-secondary leading-relaxed">
              This persona is how real chatmates discover you. Your Gmail stays private.
            </p>
            <div className="mt-8 theme-surface rounded-2xl border border-line bg-surface p-6">
              <ProfileForm
                submitLabel="Enter Falling Game RPW"
                onSubmit={handleCreateOrUpdateProfile}
                isOnboarding
              />
            </div>
          </main>
        </div>
      ) : (
        <div className="min-h-dvh bg-canvas text-ink theme-surface pb-20 md:pb-12">
          {/* Desktop & Mobile 3-Zone Top Bar Contract */}
          <header className="sticky top-0 z-30 border-b border-line bg-surface-elevated backdrop-blur-md theme-surface pt-safe">
            <div className="mx-auto flex h-14 md:h-16 max-w-6xl items-center justify-between gap-6 px-5 md:px-8">
              <button
                type="button"
                onClick={() => setActiveView('discover')}
                className="font-display text-xl md:text-2xl font-semibold tracking-tight text-ink whitespace-nowrap shrink-0 cursor-pointer"
              >
                Falling Game RPW
              </button>

              <nav
                aria-label="Primary navigation"
                className="hidden md:flex items-center gap-6 text-sm font-medium text-ink-secondary"
              >
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveView(item.id)}
                    aria-current={activeView === item.id ? 'page' : undefined}
                    className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 ${
                      activeView === item.id
                        ? 'text-ink font-semibold underline decoration-accent underline-offset-8'
                        : 'hover:text-ink'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </nav>

              <div className="flex items-center gap-2.5 shrink-0">
                <ThemeToggle theme={theme} onToggle={toggleTheme} compact />
                <InstallAppButton />
              </div>
            </div>
          </header>

          {/* Main View Canvas */}
          <main className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-10">
            {activeView === 'discover' && (
              <DiscoverView
                profiles={discoverProfiles}
                loading={dataLoading}
                onLike={handleLike}
                onPass={handlePass}
                onBlock={handleBlock}
                onReport={(p) => setReportTarget(p)}
                onRefresh={() => loadWorkspaceData(user.uid)}
              />
            )}
            {activeView === 'matches' && (
              <MatchesView
                currentUid={user.uid}
                matches={matches}
                incomingProfiles={incomingProfiles}
                profileMap={profileMap}
                loading={dataLoading}
                onRefresh={() => loadWorkspaceData(user.uid)}
                onOpenChat={(matchId) => {
                  setActiveMatchId(matchId);
                  setActiveView('chats');
                }}
                onAcceptLike={handleLike}
                onGoDiscover={() => setActiveView('discover')}
              />
            )}
            {activeView === 'chats' && (
              <ChatsView
                currentUid={user.uid}
                matches={matches}
                profileMap={profileMap}
                activeMatchId={activeMatchId}
                onSelectMatch={setActiveMatchId}
                onBlock={handleBlock}
                onReport={(p) => setReportTarget(p)}
                onGoDiscover={() => setActiveView('discover')}
              />
            )}
            {activeView === 'profile' && (
              <ProfileView
                profile={myProfile}
                privateEmail={user.email || ''}
                emailVerified={user.emailVerified}
                theme={theme}
                onToggleTheme={toggleTheme}
                onSaveProfile={handleCreateOrUpdateProfile}
                onUpdatePhoto={handleUpdatePhoto}
                onOpenRules={() => setShowingRulesModal(true)}
                onSignOut={handleSignOut}
              />
            )}
          </main>

          {/* Mobile Fixed Bottom Tab Bar (56px compact, within 15% sticky cap with top bar) */}
          <nav
            aria-label="Mobile navigation"
            className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 border-t border-line bg-surface-elevated backdrop-blur-md md:hidden pb-safe theme-surface"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                    active ? 'text-accent' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}

      {reportTarget && (
        <ReportModal
          target={reportTarget}
          onClose={() => setReportTarget(null)}
          onSubmit={handleSubmitReport}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-5 z-50 rounded-xl border border-line bg-surface px-4 py-3 text-sm font-medium text-ink shadow-lg theme-surface"
        >
          {toast}
        </div>
      )}

      <OfflineBanner />
    </ErrorBoundary>
  );
}
