import type { RpwProfileDraft } from '../types';
import { validatePhotoDataUrl } from './photo';

export const PROFILE_LIMITS = {
  rpNameMin: 2,
  rpNameMax: 40,
  handleMin: 3,
  handleMax: 30,
  pronounsMax: 24,
  bioMin: 10,
  bioMax: 320,
  messageMin: 1,
  messageMax: 1000,
  passwordMin: 6,
  emailMax: 254,
} as const;

export const HANDLE_PATTERN = /^[a-zA-Z0-9._]+$/;
export const GMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;
export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export function validateGmailAddress(rawEmail: string): {
  valid: boolean;
  email: string;
  error?: string;
} {
  const email = rawEmail.trim().toLowerCase();
  if (!email) {
    return { valid: false, email, error: 'Please enter your Gmail address.' };
  }
  if (email.length > PROFILE_LIMITS.emailMax) {
    return { valid: false, email, error: 'Email address is too long.' };
  }
  if (!GMAIL_PATTERN.test(email)) {
    return {
      valid: false,
      email,
      error: 'Please use a valid @gmail.com address (for example, name@gmail.com).',
    };
  }
  return { valid: true, email };
}

export function validatePassword(password: string): {
  valid: boolean;
  error?: string;
} {
  if (!password) {
    return { valid: false, error: 'Please enter your password.' };
  }
  if (password.length < PROFILE_LIMITS.passwordMin) {
    return {
      valid: false,
      error: 'Password must be at least 6 characters long.',
    };
  }
  return { valid: true };
}

export function validateRpwProfile(draft: RpwProfileDraft): {
  valid: boolean;
  errors: Partial<Record<keyof RpwProfileDraft, string>>;
  sanitized: RpwProfileDraft;
} {
  const errors: Partial<Record<keyof RpwProfileDraft, string>> = {};
  const rpName = draft.rpName.trim().slice(0, PROFILE_LIMITS.rpNameMax);
  const handle = draft.handle.trim().replace(/^@+/, '').slice(0, PROFILE_LIMITS.handleMax);
  const pronouns = draft.pronouns.trim().slice(0, PROFILE_LIMITS.pronounsMax);
  const bio = draft.bio.trim().slice(0, PROFILE_LIMITS.bioMax);
  const photoCheck = validatePhotoDataUrl(draft.photoData);

  if (rpName.length < PROFILE_LIMITS.rpNameMin) {
    errors.rpName = `RP name must be at least ${PROFILE_LIMITS.rpNameMin} characters.`;
  }
  if (handle.length < PROFILE_LIMITS.handleMin) {
    errors.handle = `Handle must be at least ${PROFILE_LIMITS.handleMin} characters.`;
  } else if (!HANDLE_PATTERN.test(handle)) {
    errors.handle = 'Handle may only contain letters, numbers, dots, and underscores.';
  }
  if (bio.length < PROFILE_LIMITS.bioMin) {
    errors.bio = `Please write at least ${PROFILE_LIMITS.bioMin} characters about your RP vibe.`;
  }
  if (!photoCheck.valid) {
    errors.photoData = photoCheck.error;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      ...draft,
      rpName,
      handle,
      pronouns,
      bio,
      photoData: photoCheck.value,
    },
  };
}

export function validateChatMessage(rawBody: string): {
  valid: boolean;
  body: string;
  error?: string;
} {
  const body = rawBody.trim().slice(0, PROFILE_LIMITS.messageMax);
  if (body.length < PROFILE_LIMITS.messageMin) {
    return { valid: false, body, error: 'Write a message before sending.' };
  }
  return { valid: true, body };
}

export function buildMatchId(uid1: string, uid2: string): string {
  return uid1 < uid2 ? `${uid1}_${uid2}` : `${uid2}_${uid1}`;
}

export function buildLikeId(fromUid: string, toUid: string): string {
  return `${fromUid}_${toUid}`;
}

export function mapAuthError(code: string | undefined): string {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'This Gmail address is already registered. Try logging in instead.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect Gmail address or password. Please check your details and try again.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid @gmail.com address.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was closed before finishing. Try again when ready.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Allow popups for this tab or use Gmail and password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment before trying again.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-in is not yet enabled in Firebase Authentication Console. Use Continue with Google now, or enable Email/Password under Authentication → Sign-in method.';
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.';
    default:
      return 'Could not complete sign-in right now. Please try again.';
  }
}
