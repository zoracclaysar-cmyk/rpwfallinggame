import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  sendEmailVerification,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { RULES_VERSION } from '../constants/rules';
import type {
  BlockRecord,
  ChatMessage,
  LikeRecord,
  MatchRecord,
  ReportReason,
  RpwProfile,
  RpwProfileDraft,
  UserAccount,
} from '../types';
import { buildLikeId, buildMatchId, validateChatMessage, validateRpwProfile } from './validation';
import { validatePhotoDataUrl } from './photo';
import { sanitizeLinksInText, recordStrippedParams } from './privacyShield';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function subscribeAuthState(callback: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, callback);
}

export async function signUpWithGmail(email: string, password: string): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await ensureUserAccountDoc(cred.user);
  // Best-effort verification email without blocking onboarding
  sendEmailVerification(cred.user).catch(() => {});
  return cred.user;
}

export async function logInWithGmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  await ensureUserAccountDoc(cred.user);
  return cred.user;
}

export async function signInWithGooglePopup(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  await ensureUserAccountDoc(cred.user);
  return cred.user;
}

export async function signOutUser(): Promise<void> {
  await firebaseSignOut(auth);
}

export async function ensureUserAccountDoc(user: User): Promise<UserAccount> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserAccount;
    }
    const payload = {
      ownerId: user.uid,
      email: (user.email || 'unknown@gmail.com').slice(0, 254),
      acceptedRulesVersion: RULES_VERSION,
      privacyShieldEnabled: true,
      stripTrackingParams: true,
      blockThirdPartyAds: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return {
      ownerId: user.uid,
      email: payload.email,
      acceptedRulesVersion: payload.acceptedRulesVersion,
      privacyShieldEnabled: true,
      stripTrackingParams: true,
      blockThirdPartyAds: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getPrivateAccount(uid: string): Promise<UserAccount | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserAccount) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateAccountPrivacy(
  uid: string,
  updates: Pick<
    UserAccount,
    'privacyShieldEnabled' | 'stripTrackingParams' | 'blockThirdPartyAds'
  >
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function getMyProfile(uid: string): Promise<RpwProfile | null> {
  const path = `profiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'profiles', uid));
    return snap.exists() ? (snap.data() as RpwProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveMyProfile(
  uid: string,
  draft: RpwProfileDraft,
  isUpdate: boolean
): Promise<RpwProfile> {
  const validated = validateRpwProfile(draft);
  if (!validated.valid) {
    throw new Error(Object.values(validated.errors)[0] || 'Invalid profile details.');
  }
  const cleanBio = sanitizeLinksInText(validated.sanitized.bio);
  if (cleanBio.removedParams > 0) {
    recordStrippedParams(cleanBio.removedParams);
  }

  const path = `profiles/${uid}`;
  const ref = doc(db, 'profiles', uid);
  try {
    if (isUpdate) {
      await updateDoc(ref, {
        rpName: validated.sanitized.rpName,
        handle: validated.sanitized.handle,
        ageRange: validated.sanitized.ageRange,
        pronouns: validated.sanitized.pronouns,
        lookingFor: validated.sanitized.lookingFor,
        vibe: validated.sanitized.vibe,
        rpStyle: validated.sanitized.rpStyle,
        bio: cleanBio.sanitizedText.slice(0, 320),
        avatarAccent: validated.sanitized.avatarAccent,
        photoData: validated.sanitized.photoData ?? '',
        discoverable: validated.sanitized.discoverable,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        rpName: validated.sanitized.rpName,
        handle: validated.sanitized.handle,
        ageRange: validated.sanitized.ageRange,
        pronouns: validated.sanitized.pronouns,
        lookingFor: validated.sanitized.lookingFor,
        vibe: validated.sanitized.vibe,
        rpStyle: validated.sanitized.rpStyle,
        bio: cleanBio.sanitizedText.slice(0, 320),
        avatarAccent: validated.sanitized.avatarAccent,
        photoData: validated.sanitized.photoData ?? '',
        discoverable: validated.sanitized.discoverable,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      ownerId: uid,
      ...validated.sanitized,
      photoData: validated.sanitized.photoData ?? '',
      bio: cleanBio.sanitizedText.slice(0, 320),
    };
  } catch (error) {
    handleFirestoreError(error, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function updateProfilePhoto(uid: string, photoData: string): Promise<string> {
  const checked = validatePhotoDataUrl(photoData);
  if (!checked.valid) {
    throw new Error(checked.error || 'Invalid profile photo.');
  }
  const path = `profiles/${uid}`;
  try {
    await updateDoc(doc(db, 'profiles', uid), {
      photoData: checked.value,
      updatedAt: serverTimestamp(),
    });
    return checked.value;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchDiscoverableProfiles(): Promise<RpwProfile[]> {
  if (!auth.currentUser) return [];
  const path = 'profiles';
  try {
    const q = query(
      collection(db, path),
      where('discoverable', '==', true),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as RpwProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMySentLikes(uid: string): Promise<LikeRecord[]> {
  const path = 'likes';
  try {
    const q = query(collection(db, path), where('fromUid', '==', uid), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LikeRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchIncomingLikes(uid: string): Promise<LikeRecord[]> {
  const path = 'likes';
  try {
    const q = query(
      collection(db, path),
      where('toUid', '==', uid),
      where('direction', '==', 'like'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LikeRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyBlocks(uid: string): Promise<BlockRecord[]> {
  const path = 'blocks';
  try {
    const q = query(collection(db, path), where('blockerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BlockRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function sendLikeOrPass(
  fromUid: string,
  toUid: string,
  direction: 'like' | 'pass'
): Promise<{ matched: boolean; matchId: string | null }> {
  const likeId = buildLikeId(fromUid, toUid);
  const path = `likes/${likeId}`;
  try {
    const likeRef = doc(db, 'likes', likeId);
    const existingLike = await getDoc(likeRef);
    if (!existingLike.exists()) {
      await setDoc(likeRef, {
        fromUid,
        toUid,
        direction,
        createdAt: serverTimestamp(),
      });
    } else if (existingLike.data().direction !== direction) {
      await updateDoc(likeRef, {
        direction,
        createdAt: serverTimestamp(),
      });
    }

    if (direction === 'like') {
      // Check reciprocal like
      const reciprocalId = buildLikeId(toUid, fromUid);
      const reciprocalSnap = await getDoc(doc(db, 'likes', reciprocalId));
      if (reciprocalSnap.exists() && reciprocalSnap.data().direction === 'like') {
        const matchId = buildMatchId(fromUid, toUid);
        const [userA, userB] = fromUid < toUid ? [fromUid, toUid] : [toUid, fromUid];
        const matchRef = doc(db, 'matches', matchId);
        const existingMatch = await getDoc(matchRef);
        if (!existingMatch.exists()) {
          await setDoc(matchRef, {
            userA,
            userB,
            lastMessagePreview: 'Matched! Say hello to start your story.',
            lastMessageAt: serverTimestamp(),
            createdAt: serverTimestamp(),
          });
        }
        return { matched: true, matchId };
      }
    }

    return { matched: false, matchId: null };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchMatchesForUser(uid: string): Promise<MatchRecord[]> {
  const path = 'matches';
  try {
    const qA = query(collection(db, path), where('userA', '==', uid), limit(50));
    const qB = query(collection(db, path), where('userB', '==', uid), limit(50));
    const [snapA, snapB] = await Promise.all([getDocs(qA), getDocs(qB)]);
    const map = new Map<string, MatchRecord>();
    for (const d of [...snapA.docs, ...snapB.docs]) {
      map.set(d.id, { id: d.id, ...(d.data() as Omit<MatchRecord, 'id'>) });
    }
    return Array.from(map.values()).sort((a, b) => {
      const tA = a.lastMessageAt?.toMillis?.() ?? 0;
      const tB = b.lastMessageAt?.toMillis?.() ?? 0;
      return tB - tA;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeMatchMessages(
  matchId: string,
  onMessages: (messages: ChatMessage[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `matches/${matchId}/messages`;
  const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(150));
  return onSnapshot(
    q,
    (snapshot) => {
      const msgs: ChatMessage[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ChatMessage, 'id'>),
      }));
      onMessages(msgs);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function sendChatMessage(
  matchId: string,
  senderId: string,
  rawBody: string
): Promise<void> {
  const validated = validateChatMessage(rawBody);
  if (!validated.valid) {
    throw new Error(validated.error || 'Message cannot be empty.');
  }
  const scrubbed = sanitizeLinksInText(validated.body);
  if (scrubbed.removedParams > 0) {
    recordStrippedParams(scrubbed.removedParams);
  }
  const body = scrubbed.sanitizedText.slice(0, 1000);
  const path = `matches/${matchId}/messages`;
  try {
    await addDoc(collection(db, path), {
      matchId,
      senderId,
      body,
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'matches', matchId), {
      lastMessagePreview: body.slice(0, 120),
      lastMessageAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function blockMember(blockerId: string, blockedId: string): Promise<void> {
  const blockId = buildLikeId(blockerId, blockedId);
  const path = `blocks/${blockId}`;
  try {
    await setDoc(doc(db, 'blocks', blockId), {
      blockerId,
      blockedId,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function unblockMember(blockerId: string, blockedId: string): Promise<void> {
  const blockId = buildLikeId(blockerId, blockedId);
  const path = `blocks/${blockId}`;
  try {
    await deleteDoc(doc(db, 'blocks', blockId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitSafetyReport(
  reporterId: string,
  targetUid: string,
  reason: ReportReason,
  details: string
): Promise<void> {
  const path = 'reports';
  try {
    await addDoc(collection(db, path), {
      reporterId,
      targetUid,
      reason,
      details: details.trim().slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getProfileByUid(uid: string): Promise<RpwProfile | null> {
  const path = `profiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'profiles', uid));
    return snap.exists() ? (snap.data() as RpwProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}
