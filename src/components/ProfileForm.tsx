import React, { useEffect, useRef, useState } from 'react';
import { Camera, Shield, Trash2 } from 'lucide-react';
import {
  AGE_RANGE_OPTIONS,
  AVATAR_ACCENT_OPTIONS,
  LOOKING_FOR_OPTIONS,
  RP_STYLE_OPTIONS,
  VIBE_OPTIONS,
  type AvatarAccent,
  type RpwProfileDraft,
} from '../types';
import { PROFILE_LIMITS, validateRpwProfile } from '../lib/validation';
import { compressProfilePhoto } from '../lib/photo';
import { AvatarEmblem } from './AvatarEmblem';

const ACCENT_LABELS: Record<AvatarAccent, string> = {
  dawn: 'Dawn',
  rose: 'Rose',
  sage: 'Sage',
  slate: 'Slate',
  twilight: 'Twilight',
  amber: 'Amber',
};

interface ProfileFormProps {
  initialValues?: RpwProfileDraft;
  submitLabel: string;
  onSubmit: (draft: RpwProfileDraft) => Promise<void>;
  onInstantPhotoChange?: (photoData: string) => Promise<void>;
  isOnboarding?: boolean;
}

const DEFAULT_DRAFT: RpwProfileDraft = {
  rpName: '',
  handle: '',
  ageRange: '21-24',
  pronouns: 'she/her',
  lookingFor: 'Chatmate',
  vibe: 'Morning Soft',
  rpStyle: 'Semi-Lit',
  bio: '',
  avatarAccent: 'dawn',
  photoData: '',
  discoverable: true,
};

export const ProfileForm: React.FC<ProfileFormProps> = ({
  initialValues = DEFAULT_DRAFT,
  submitLabel,
  onSubmit,
  onInstantPhotoChange,
  isOnboarding = false,
}) => {
  const [draft, setDraft] = useState<RpwProfileDraft>({
    ...DEFAULT_DRAFT,
    ...initialValues,
    photoData: initialValues.photoData ?? '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof RpwProfileDraft, string>>>({});
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoSavedMsg, setPhotoSavedMsg] = useState('');
  const [submitError, setSubmitError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraft((prev) => ({
      ...prev,
      photoData: initialValues.photoData ?? prev.photoData ?? '',
    }));
  }, [initialValues.photoData]);

  const handlePhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;

    setErrors((prev) => ({ ...prev, photoData: undefined }));
    setPhotoSavedMsg('');
    setUploadingPhoto(true);
    try {
      const compressedDataUrl = await compressProfilePhoto(file);
      if (onInstantPhotoChange) {
        await onInstantPhotoChange(compressedDataUrl);
        setDraft((prev) => ({ ...prev, photoData: compressedDataUrl }));
        setPhotoSavedMsg('Profile picture saved.');
      } else {
        setDraft((prev) => ({ ...prev, photoData: compressedDataUrl }));
        setPhotoSavedMsg('Photo ready — tap button below to save your profile.');
      }
    } catch (err) {
      let readable = 'Could not save that photo. Please try a JPG, PNG, or WebP file.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          readable = parsed?.error || err.message;
        } catch {
          readable = err.message;
        }
      }
      setErrors((prev) => ({
        ...prev,
        photoData: readable,
      }));
    } finally {
      setUploadingPhoto(false);
      inputEl.value = '';
    }
  };

  const handleRemovePhoto = async () => {
    setErrors((prev) => ({ ...prev, photoData: undefined }));
    setPhotoSavedMsg('');
    setUploadingPhoto(true);
    try {
      if (onInstantPhotoChange) {
        await onInstantPhotoChange('');
        setPhotoSavedMsg('Profile picture removed.');
      }
      setDraft((prev) => ({ ...prev, photoData: '' }));
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        photoData:
          err instanceof Error ? err.message : 'Could not remove profile picture.',
      }));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    const result = validateRpwProfile(draft);
    setErrors(result.errors);
    if (!result.valid) return;

    setSaving(true);
    try {
      await onSubmit(result.sanitized);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Could not save profile right now.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {/* Live Card Preview & Photo Upload */}
      <div className="space-y-3 border-b border-line pb-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 min-w-0">
            <AvatarEmblem
              name={draft.rpName || 'RP'}
              accent={draft.avatarAccent}
              photoData={draft.photoData}
              size="lg"
            />
            <div className="min-w-0 flex-1">
              <div className="font-display text-2xl font-semibold text-ink truncate">
                {draft.rpName.trim() || 'Your RP Name'}
              </div>
              <div className="mt-0.5 font-mono text-xs text-ink-muted truncate">
                @{draft.handle.trim().replace(/^@+/, '') || 'yourhandle'}
              </div>
              <div className="mt-1.5 text-xs text-ink-secondary">
                {draft.vibe} · {draft.rpStyle} · {draft.ageRange}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoSelected}
              aria-label="Choose profile picture file"
              className="sr-only"
            />
            <button
              type="button"
              disabled={uploadingPhoto}
              onClick={() => fileInputRef.current?.click()}
              className="theme-surface inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-xs font-medium text-ink transition-colors hover:bg-surface-muted disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              <Camera className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>
                {uploadingPhoto
                  ? 'Processing...'
                  : draft.photoData
                    ? 'Change photo'
                    : 'Upload photo'}
              </span>
            </button>
            {draft.photoData && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                aria-label="Remove profile photo"
                title="Remove photo"
                className="theme-surface inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-line bg-surface text-ink-muted transition-colors hover:bg-surface-muted hover:text-accent cursor-pointer"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <p className="text-xs text-ink-muted">
          Optional JPG, PNG, or WebP (max 10 MB). Photos are cropped cleanly and stripped of location metadata automatically.
        </p>

        {photoSavedMsg && !errors.photoData && (
          <p role="status" className="text-xs font-medium text-sage">
            {photoSavedMsg}
          </p>
        )}

        {errors.photoData && (
          <p role="alert" className="text-xs font-medium text-accent">
            {errors.photoData}
          </p>
        )}
      </div>

      {/* Privacy Notice */}
      {isOnboarding && (
        <div className="flex items-start gap-2.5 text-xs text-ink-secondary leading-relaxed">
          <Shield className="mt-0.5 h-4 w-4 shrink-0 text-sage" aria-hidden="true" />
          <span>
            Only the RPW persona details below are visible to signed-in chatmates. Your Gmail address and account settings stay completely private.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pf-name" className="block text-xs font-medium text-ink-secondary mb-1.5">
            RP Display Name
          </label>
          <input
            id="pf-name"
            type="text"
            maxLength={PROFILE_LIMITS.rpNameMax}
            value={draft.rpName}
            onChange={(e) => setDraft({ ...draft, rpName: e.target.value })}
            placeholder="e.g. Celeste"
            className="theme-surface min-h-[44px] w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted"
          />
          {errors.rpName && <p className="mt-1 text-xs text-accent">{errors.rpName}</p>}
        </div>

        <div>
          <label htmlFor="pf-handle" className="block text-xs font-medium text-ink-secondary mb-1.5">
            RPW Handle
          </label>
          <input
            id="pf-handle"
            type="text"
            maxLength={PROFILE_LIMITS.handleMax}
            value={draft.handle}
            onChange={(e) => setDraft({ ...draft, handle: e.target.value })}
            placeholder="e.g. celeste.night"
            className="theme-surface min-h-[44px] w-full rounded-xl border border-line bg-surface px-3.5 font-mono text-sm text-ink placeholder:text-ink-muted"
          />
          {errors.handle && <p className="mt-1 text-xs text-accent">{errors.handle}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="pf-age" className="block text-xs font-medium text-ink-secondary mb-1.5">
            Age Range
          </label>
          <select
            id="pf-age"
            value={draft.ageRange}
            onChange={(e) =>
              setDraft({ ...draft, ageRange: e.target.value as RpwProfileDraft['ageRange'] })
            }
            className="theme-surface min-h-[44px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
          >
            {AGE_RANGE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="pf-pronouns" className="block text-xs font-medium text-ink-secondary mb-1.5">
            Pronouns
          </label>
          <input
            id="pf-pronouns"
            type="text"
            maxLength={PROFILE_LIMITS.pronounsMax}
            value={draft.pronouns}
            onChange={(e) => setDraft({ ...draft, pronouns: e.target.value })}
            placeholder="she/her, he/him, they/them"
            className="theme-surface min-h-[44px] w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted"
          />
        </div>

        <div>
          <label htmlFor="pf-style" className="block text-xs font-medium text-ink-secondary mb-1.5">
            RP Style
          </label>
          <select
            id="pf-style"
            value={draft.rpStyle}
            onChange={(e) =>
              setDraft({ ...draft, rpStyle: e.target.value as RpwProfileDraft['rpStyle'] })
            }
            className="theme-surface min-h-[44px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
          >
            {RP_STYLE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pf-looking" className="block text-xs font-medium text-ink-secondary mb-1.5">
            Looking for
          </label>
          <select
            id="pf-looking"
            value={draft.lookingFor}
            onChange={(e) =>
              setDraft({
                ...draft,
                lookingFor: e.target.value as RpwProfileDraft['lookingFor'],
              })
            }
            className="theme-surface min-h-[44px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
          >
            {LOOKING_FOR_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="pf-vibe" className="block text-xs font-medium text-ink-secondary mb-1.5">
            Vibe / Mood
          </label>
          <select
            id="pf-vibe"
            value={draft.vibe}
            onChange={(e) =>
              setDraft({ ...draft, vibe: e.target.value as RpwProfileDraft['vibe'] })
            }
            className="theme-surface min-h-[44px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
          >
            {VIBE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <span className="block text-xs font-medium text-ink-secondary mb-2">
          Card palette
        </span>
        <div className="flex flex-wrap gap-2">
          {AVATAR_ACCENT_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setDraft({ ...draft, avatarAccent: opt })}
              aria-pressed={draft.avatarAccent === opt}
              className={`min-h-[40px] rounded-xl border px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                draft.avatarAccent === opt
                  ? 'border-accent bg-accent-soft text-ink'
                  : 'border-line bg-surface text-ink-secondary hover:text-ink'
              }`}
            >
              {ACCENT_LABELS[opt]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="pf-bio" className="text-xs font-medium text-ink-secondary">
            Bio / Character Intro
          </label>
          <span className="font-mono text-xs text-ink-muted tabular-nums">
            {draft.bio.length}/{PROFILE_LIMITS.bioMax}
          </span>
        </div>
        <textarea
          id="pf-bio"
          rows={4}
          maxLength={PROFILE_LIMITS.bioMax}
          value={draft.bio}
          onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
          placeholder="Share what kind of stories, chatmates, or morning/late-night conversations you enjoy..."
          className="theme-surface w-full rounded-xl border border-line bg-surface p-3.5 text-sm text-ink placeholder:text-ink-muted leading-relaxed resize-none"
        />
        {errors.bio && <p className="mt-1 text-xs text-accent">{errors.bio}</p>}
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
        <div>
          <span className="block text-sm font-medium text-ink">
            Show my profile in discovery
          </span>
          <span className="block text-xs text-ink-muted">
            Turn off anytime to pause discovery while keeping current chats.
          </span>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={draft.discoverable}
          onClick={() => setDraft({ ...draft, discoverable: !draft.discoverable })}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
            draft.discoverable ? 'bg-accent' : 'bg-line-strong'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
              draft.discoverable ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {submitError && (
        <p
          role="alert"
          className="rounded-xl border border-accent/30 bg-accent-soft px-4 py-3 text-xs font-medium text-ink"
        >
          {submitError}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-accent px-6 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
      >
        {saving ? 'Saving...' : submitLabel}
      </button>
    </form>
  );
};
