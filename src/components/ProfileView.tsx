import React from 'react';
import { FileText, LogOut, ShieldCheck } from 'lucide-react';
import type { RpwProfile, RpwProfileDraft, ThemeMode } from '../types';
import { ProfileForm } from './ProfileForm';
import { ThemeToggle } from './ThemeToggle';
import { InstallAppButton } from './InstallAppButton';

interface ProfileViewProps {
  profile: RpwProfile;
  privateEmail: string;
  emailVerified: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSaveProfile: (draft: RpwProfileDraft) => Promise<void>;
  onUpdatePhoto: (photoData: string) => Promise<void>;
  onOpenRules: () => void;
  onSignOut: () => Promise<void>;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  privateEmail,
  emailVerified,
  theme,
  onToggleTheme,
  onSaveProfile,
  onUpdatePhoto,
  onOpenRules,
  onSignOut,
}) => {
  return (
    <section aria-label="Profile and Settings" className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="lg:col-span-7 space-y-6">
        <div className="border-b border-line pb-5">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">
            Your RPW profile
          </h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Update how chatmates discover you. Your email stays private.
          </p>
        </div>

        <div className="theme-surface rounded-2xl border border-line bg-surface p-6">
          <ProfileForm
            initialValues={{
              rpName: profile.rpName,
              handle: profile.handle,
              ageRange: profile.ageRange,
              pronouns: profile.pronouns,
              lookingFor: profile.lookingFor,
              vibe: profile.vibe,
              rpStyle: profile.rpStyle,
              bio: profile.bio,
              avatarAccent: profile.avatarAccent,
              photoData: profile.photoData ?? '',
              discoverable: profile.discoverable,
            }}
            submitLabel="Save profile changes"
            onSubmit={onSaveProfile}
            onInstantPhotoChange={onUpdatePhoto}
          />
        </div>
      </div>

      <aside className="lg:col-span-5 space-y-6">
        <div className="theme-surface rounded-2xl border border-line bg-surface p-6 space-y-4">
          <div className="flex items-center gap-2 text-ink">
            <ShieldCheck className="h-5 w-5 text-sage" aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold">Private account</h2>
          </div>
          <div className="space-y-1 text-sm">
            <div className="text-xs text-ink-muted">Gmail (visible only to you)</div>
            <div className="font-mono text-ink break-all">{privateEmail}</div>
            <div className="text-xs text-ink-secondary">
              {emailVerified ? 'Email verified' : 'Verification email sent on signup'}
            </div>
          </div>
        </div>

        <div className="theme-surface rounded-2xl border border-line bg-surface p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-ink">
            App preferences
          </h2>

          <div className="flex items-center justify-between gap-4 border-b border-line pb-4">
            <div>
              <div className="text-sm font-medium text-ink">Theme vibe</div>
              <div className="text-xs text-ink-muted">Morning daylight or night dark</div>
            </div>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </div>

          <div className="space-y-2.5">
            <InstallAppButton className="w-full" />

            <button
              type="button"
              onClick={onOpenRules}
              className="theme-surface inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-muted cursor-pointer"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>Read Rules &amp; Regulations</span>
            </button>

            <button
              type="button"
              onClick={onSignOut}
              className="theme-surface inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-medium text-accent hover:bg-accent-soft cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      </aside>
    </section>
  );
};
