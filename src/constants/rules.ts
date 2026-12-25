export const RULES_VERSION = '1.0';
export const RULES_EFFECTIVE_DATE = 'December 2026';

export interface RuleSection {
  id: string;
  number: string;
  title: string;
  summary: string;
  points: string[];
}

export const RULES_AND_REGULATIONS: RuleSection[] = [
  {
    id: 'age-and-accounts',
    number: '01',
    title: 'Eligibility & Real Account Entry',
    summary:
      'Every member must read and accept these rules before signing up or entering Falling Game RPW.',
    points: [
      'You must be 18 years or older to create an account and interact with chatmates.',
      'Register using a valid Gmail address with a password of at least 6 characters, or sign in securely with Google.',
      'One personal account per member. Impersonating real people without consent or running automated bots is prohibited.',
      'Full discovery, matching, and private chats stay locked until you sign up or log in.',
    ],
  },
  {
    id: 'privacy-and-anti-tracking',
    number: '02',
    title: 'Built-In Privacy & Zero-Ad Protection',
    summary:
      'Your account credentials stay isolated from your RPW persona, and tracking parameters are scrubbed automatically.',
    points: [
      'Your Gmail address, passwords, and account preferences are never shown on your public RPW profile.',
      'Third-party advertising networks and common cross-site tracking beacons are blocked automatically by the Privacy Shield.',
      'Tracking query parameters (such as utm_, fbclid, gclid, and similar tags) are stripped from URLs and shared links.',
      'Do not attempt to fingerprint, trace, screenshot-share, or collect real-life information about any member.',
    ],
  },
  {
    id: 'rpw-conduct',
    number: '03',
    title: 'Respectful RPW & Chatmate Conduct',
    summary:
      'Keep every interaction grounded in mutual consent, clear boundaries, and genuine storytelling.',
    points: [
      'Respect the difference between in-character (IC) scenes and out-of-character (OOC) comfort limits.',
      'Ask before moving conversations to another platform, and honor a "no" immediately without pressure.',
      'Harassment, hate speech, threats, unwanted explicit content, and manipulative behavior result in removal.',
      'Use Block or Report immediately if a member violates these community boundaries.',
    ],
  },
  {
    id: 'no-spam-or-doxxing',
    number: '04',
    title: 'Zero Ads, Spam, or Personal Leaks',
    summary:
      'Falling Game RPW is a quiet, ad-free space built for finding chatmates without clutter or risk.',
    points: [
      'Never post referral links, paid promotions, crypto solicitations, phishing pages, or ad trackers.',
      'Keep phone numbers, home addresses, financial details, and real-life IDs out of bios and early chats.',
      'Sharing another member’s private messages or real identity without permission is strictly forbidden.',
    ],
  },
  {
    id: 'profile-honesty',
    number: '05',
    title: 'Clean Launch & Authentic Profiles',
    summary:
      'This app launches with zero placeholder accounts—every profile you see belongs to a real member who signed up.',
    points: [
      'Keep your RP name, handle, vibe, and bio accurate to what you are looking for in a chatmate.',
      'You can hide your profile from discovery at any time using the Discoverable toggle in your profile settings.',
      'We may update these rules as the community grows; continuing to use the app requires agreeing to current rules.',
    ],
  },
];
