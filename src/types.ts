import type { Timestamp } from 'firebase/firestore';

export type AgeRange = '18-20' | '21-24' | '25-29' | '30+';
export type LookingFor =
  | 'Chatmate'
  | 'Slow-burn RP'
  | 'Long-term Partner'
  | 'Story Co-writer'
  | 'Late-night Talks';
export type RpvVibe = 'Morning Soft' | 'Night Owl' | 'Poetic' | 'Playful' | 'Mystery';
export type RpStyle = 'Literate' | 'Semi-Lit' | 'Casual' | 'One-Liner' | 'Flexible';
export type AvatarAccent = 'dawn' | 'rose' | 'sage' | 'slate' | 'twilight' | 'amber';
export type ReportReason =
  | 'Harassment'
  | 'Underage Concern'
  | 'Tracking or Doxxing'
  | 'Spam or Ads'
  | 'Impersonation'
  | 'Other';

export interface UserAccount {
  ownerId: string;
  email: string;
  acceptedRulesVersion: string;
  privacyShieldEnabled: boolean;
  stripTrackingParams: boolean;
  blockThirdPartyAds: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface RpwProfile {
  ownerId: string;
  rpName: string;
  handle: string;
  ageRange: AgeRange;
  pronouns: string;
  lookingFor: LookingFor;
  vibe: RpvVibe;
  rpStyle: RpStyle;
  bio: string;
  avatarAccent: AvatarAccent;
  photoData?: string;
  discoverable: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface RpwProfileDraft {
  rpName: string;
  handle: string;
  ageRange: AgeRange;
  pronouns: string;
  lookingFor: LookingFor;
  vibe: RpvVibe;
  rpStyle: RpStyle;
  bio: string;
  avatarAccent: AvatarAccent;
  photoData?: string;
  discoverable: boolean;
}

export interface LikeRecord {
  id: string;
  fromUid: string;
  toUid: string;
  direction: 'like' | 'pass';
  createdAt?: Timestamp;
}

export interface MatchRecord {
  id: string;
  userA: string;
  userB: string;
  lastMessagePreview: string;
  lastMessageAt?: Timestamp;
  createdAt?: Timestamp;
}

export interface ChatMessage {
  id: string;
  matchId: string;
  senderId: string;
  body: string;
  createdAt?: Timestamp;
}

export interface BlockRecord {
  id: string;
  blockerId: string;
  blockedId: string;
  createdAt?: Timestamp;
}

export type AppView = 'discover' | 'matches' | 'chats' | 'profile';
export type ThemeMode = 'morning' | 'night';

export const AGE_RANGE_OPTIONS: AgeRange[] = ['18-20', '21-24', '25-29', '30+'];
export const LOOKING_FOR_OPTIONS: LookingFor[] = [
  'Chatmate',
  'Slow-burn RP',
  'Long-term Partner',
  'Story Co-writer',
  'Late-night Talks',
];
export const VIBE_OPTIONS: RpvVibe[] = [
  'Morning Soft',
  'Night Owl',
  'Poetic',
  'Playful',
  'Mystery',
];
export const RP_STYLE_OPTIONS: RpStyle[] = [
  'Literate',
  'Semi-Lit',
  'Casual',
  'One-Liner',
  'Flexible',
];
export const AVATAR_ACCENT_OPTIONS: AvatarAccent[] = [
  'dawn',
  'rose',
  'sage',
  'slate',
  'twilight',
  'amber',
];
export const REPORT_REASON_OPTIONS: ReportReason[] = [
  'Harassment',
  'Underage Concern',
  'Tracking or Doxxing',
  'Spam or Ads',
  'Impersonation',
  'Other',
];
