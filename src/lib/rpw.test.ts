import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLikeId,
  buildMatchId,
  validateChatMessage,
  validateGmailAddress,
  validatePassword,
  validateRpwProfile,
} from './validation';
import {
  installPrivacyShield,
  isBlockedTrackerUrl,
  sanitizeLinksInText,
  stripTrackingParametersFromUrl,
} from './privacyShield';
import { validatePhotoDataUrl, validatePhotoFile } from './photo';

test('validateGmailAddress enforces valid @gmail.com format', () => {
  assert.equal(validateGmailAddress('someone@gmail.com').valid, true);
  assert.equal(validateGmailAddress('  USER.NAME+tag@GMAIL.COM  ').email, 'user.name+tag@gmail.com');
  assert.equal(validateGmailAddress('someone@yahoo.com').valid, false);
  assert.equal(validateGmailAddress('').valid, false);
});

test('validatePassword requires 6 or more characters', () => {
  assert.equal(validatePassword('12345').valid, false);
  assert.equal(validatePassword('123456').valid, true);
  assert.equal(validatePassword('fallingRPW99').valid, true);
});

test('validateRpwProfile checks bounds and strips leading @ from handle', () => {
  const res = validateRpwProfile({
    rpName: 'A',
    handle: '@bad handle!',
    ageRange: '21-24',
    pronouns: 'she/her',
    lookingFor: 'Chatmate',
    vibe: 'Morning Soft',
    rpStyle: 'Semi-Lit',
    bio: 'Too short',
    avatarAccent: 'dawn',
    discoverable: true,
  });
  assert.equal(res.valid, false);
  assert.ok(res.errors.rpName);
  assert.ok(res.errors.handle);
  assert.ok(res.errors.bio);

  const ok = validateRpwProfile({
    rpName: 'Luna',
    handle: '@luna.dawn',
    ageRange: '21-24',
    pronouns: 'she/her',
    lookingFor: 'Slow-burn RP',
    vibe: 'Night Owl',
    rpStyle: 'Literate',
    bio: 'Looking for calm late-night storytelling and thoughtful RP chats.',
    avatarAccent: 'twilight',
    discoverable: true,
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.sanitized.handle, 'luna.dawn');
});

test('validateChatMessage enforces non-empty message limits', () => {
  assert.equal(validateChatMessage('   ').valid, false);
  assert.equal(validateChatMessage('Hello there!').valid, true);
  assert.equal(validateChatMessage('a'.repeat(1200)).body.length, 1000);
});

test('buildMatchId is deterministic regardless of argument order', () => {
  assert.equal(buildMatchId('uid_b', 'uid_a'), 'uid_a_uid_b');
  assert.equal(buildMatchId('uid_a', 'uid_b'), 'uid_a_uid_b');
  assert.equal(buildLikeId('uid_a', 'uid_b'), 'uid_a_uid_b');
});

test('privacy shield blocks known ad and tracking domains accurately', () => {
  assert.equal(isBlockedTrackerUrl('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js'), true);
  assert.equal(isBlockedTrackerUrl('https://stats.g.doubleclick.net/r/collect'), true);
  assert.equal(isBlockedTrackerUrl('https://www.google-analytics.com/g/collect'), true);
  assert.equal(isBlockedTrackerUrl('https://connect.facebook.net/en_US/fbevents.js'), true);
  assert.equal(isBlockedTrackerUrl('https://falling-game-rpw.app/discover'), false);
});

test('privacy shield strips tracking parameters from URLs and text links', () => {
  const cleaned = stripTrackingParametersFromUrl(
    'https://example.org/story?chapter=2&utm_source=social&fbclid=xyz123&gclid=abc'
  );
  assert.equal(cleaned.removedCount, 3);
  assert.equal(cleaned.cleanUrl, 'https://example.org/story?chapter=2');

  const textRes = sanitizeLinksInText(
    'Read this moodboard https://example.org/board?id=7&utm_campaign=fall&igshid=999 tonight'
  );
  assert.equal(textRes.removedParams, 2);
  assert.equal(textRes.sanitizedText, 'Read this moodboard https://example.org/board?id=7 tonight');
});

test('installPrivacyShield does not throw when window.fetch has only a getter', () => {
  const prevWindow = (globalThis as Record<string, unknown>).window;
  const mockWindow = {
    location: { href: 'https://falling.local/?utm_source=test' },
    history: { replaceState: () => {} },
    document: { title: 'Falling Game RPW' },
    localStorage: {
      getItem: () => null,
      setItem: () => {},
    },
    dispatchEvent: () => true,
  };
  Object.defineProperty(mockWindow, 'fetch', {
    get: () => async () => new Response('ok'),
    configurable: false,
  });
  (globalThis as Record<string, unknown>).window = mockWindow;
  (globalThis as Record<string, unknown>).document = mockWindow.document;
  try {
    assert.doesNotThrow(() => installPrivacyShield());
  } finally {
    (globalThis as Record<string, unknown>).window = prevWindow;
  }
});

test('validatePhotoFile permits valid image formats under 10 MB and rejects SVG/oversized files', () => {
  assert.equal(validatePhotoFile({ type: 'image/jpeg', size: 250_000 }).valid, true);
  assert.equal(validatePhotoFile({ type: 'image/jpg', size: 250_000 }).valid, true);
  assert.equal(validatePhotoFile({ type: '', size: 180_000, name: 'avatar.jpg' }).valid, true);
  assert.equal(validatePhotoFile({ type: '', size: 180_000, name: 'avatar.svg' }).valid, false);
  assert.equal(validatePhotoFile({ type: 'image/png', size: 120_000 }).valid, true);
  assert.equal(validatePhotoFile({ type: 'image/webp', size: 90_000 }).valid, true);
  assert.equal(validatePhotoFile({ type: 'image/svg+xml', size: 1000 }).valid, false);
  assert.equal(validatePhotoFile({ type: 'image/jpeg', size: 12 * 1024 * 1024 }).valid, false);
  assert.equal(validatePhotoFile({ type: 'image/jpeg', size: 0 }).valid, false);
});

test('validatePhotoDataUrl enforces safe image MIME types and size bound', () => {
  assert.equal(validatePhotoDataUrl('').valid, true);
  assert.equal(validatePhotoDataUrl('data:image/jpeg;base64,/9j/4AAQSkZJRg==').valid, true);
  assert.equal(validatePhotoDataUrl('data:image/svg+xml;base64,PHN2Zz4=').valid, false);
  assert.equal(validatePhotoDataUrl('javascript:alert(1)').valid, false);
  assert.equal(
    validatePhotoDataUrl(`data:image/jpeg;base64,${'A'.repeat(85000)}`).valid,
    false
  );
});
