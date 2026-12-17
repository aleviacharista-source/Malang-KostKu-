import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { KostItem, UserPreferences } from './data/kostData';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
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
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export type VirtualAccountBank =
  | 'BCA Virtual Account'
  | 'Mandiri Virtual Account'
  | 'BNI Virtual Account'
  | 'BRI Virtual Account';

export interface UserProfileDoc extends UserPreferences {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
}

export interface BookingDoc {
  id: string;
  userId: string;
  kostId: string;
  kostName: string;
  bankName: VirtualAccountBank;
  vaNumber: string;
  moveInDate: string;
  durationMonths: number;
  totalAmount: number;
  status: 'menunggu_pembayaran' | 'terkonfirmasi';
  createdAt?: Timestamp;
}

export interface SurveyDoc {
  kostId: string;
  kostName: string;
  scheduledDate: string;
}

export interface ReviewDoc {
  id: string;
  authorUid: string;
  nickname: string;
  rating: number;
  comment: string;
  kostName?: string;
  createdAt?: Timestamp | null;
}

const VALID_CAMPUSES = ['Semua', 'UB', 'UM', 'UIN', 'Polinema'] as const;
const VALID_TYPES = ['Putri', 'Putra', 'Campur'] as const;

function sanitizePreferences(prefs: UserPreferences): UserPreferences {
  const campus = VALID_CAMPUSES.includes(prefs.campus) ? prefs.campus : 'UB';
  const kostType = VALID_TYPES.includes(prefs.kostType)
    ? prefs.kostType
    : 'Putri';
  const maxBudget = Math.min(
    10000000,
    Math.max(600000, Math.round(Number(prefs.maxBudget) || 2500000))
  );
  return {
    campus,
    kostType,
    maxBudget,
    quickReady: Boolean(prefs.quickReady),
    quickAcWifi: Boolean(prefs.quickAcWifi),
    quickPrivateBath: Boolean(prefs.quickPrivateBath),
  };
}

export async function fetchUserProfile(
  uid: string
): Promise<UserProfileDoc | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid || uid),
      displayName: String(data.displayName || 'Pengguna KostKu'),
      email: String(data.email || ''),
      photoURL: typeof data.photoURL === 'string' ? data.photoURL : undefined,
      campus: data.campus || 'UB',
      kostType: data.kostType || 'Putri',
      maxBudget: Number(data.maxBudget || 2500000),
      quickReady: Boolean(data.quickReady),
      quickAcWifi: Boolean(data.quickAcWifi),
      quickPrivateBath: Boolean(data.quickPrivateBath),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createOrUpdateUserProfile(
  user: User,
  prefs: UserPreferences,
  displayNameOverride?: string
): Promise<UserProfileDoc> {
  const path = `users/${user.uid}`;
  const cleanPrefs = sanitizePreferences(prefs);
  const rawName = (
    displayNameOverride ||
    user.displayName ||
    user.email?.split('@')[0] ||
    'Mahasiswa Malang'
  )
    .trim()
    .slice(0, 80);
  const displayName = rawName.length >= 1 ? rawName : 'Mahasiswa Malang';
  const email = (user.email || 'user@kostku.id').trim().slice(0, 120);
  const photoURL = user.photoURL ? user.photoURL.slice(0, 500) : undefined;

  try {
    const ref = doc(db, 'users', user.uid);
    const existingSnap = await getDoc(ref);

    if (existingSnap.exists()) {
      const updates: Record<string, unknown> = {
        displayName,
        ...cleanPrefs,
        updatedAt: serverTimestamp(),
      };
      if (photoURL) {
        updates.photoURL = photoURL;
      }
      await updateDoc(ref, updates);
    } else {
      const payload: Record<string, unknown> = {
        uid: user.uid,
        displayName,
        email,
        ...cleanPrefs,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) {
        payload.photoURL = photoURL;
      }
      await setDoc(ref, payload);
    }

    return {
      uid: user.uid,
      displayName,
      email,
      photoURL,
      ...cleanPrefs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreferencesInDb(
  uid: string,
  prefs: UserPreferences
): Promise<UserPreferences> {
  const path = `users/${uid}`;
  const cleanPrefs = sanitizePreferences(prefs);
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...cleanPrefs,
      updatedAt: serverTimestamp(),
    });
    return cleanPrefs;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserBookings(uid: string): Promise<BookingDoc[]> {
  const path = `users/${uid}/bookings`;
  try {
    const q = query(
      collection(db, 'users', uid, 'bookings'),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: String(data.userId),
        kostId: String(data.kostId),
        kostName: String(data.kostName),
        bankName: data.bankName as VirtualAccountBank,
        vaNumber: String(data.vaNumber),
        moveInDate: String(data.moveInDate),
        durationMonths: Number(data.durationMonths),
        totalAmount: Number(data.totalAmount),
        status: data.status as 'menunggu_pembayaran' | 'terkonfirmasi',
        createdAt: data.createdAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createBookingInDb(
  uid: string,
  input: {
    kost: KostItem;
    bankName: VirtualAccountBank;
    vaNumber: string;
    moveInDate: string;
    durationMonths: number;
    totalAmount: number;
  }
): Promise<BookingDoc> {
  const bookingId = `BK_${Date.now()}`;
  const path = `users/${uid}/bookings/${bookingId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'bookings', bookingId), {
      userId: uid,
      kostId: input.kost.id,
      kostName: input.kost.name.slice(0, 120),
      bankName: input.bankName,
      vaNumber: input.vaNumber.replace(/[^0-9]/g, '').slice(0, 32),
      moveInDate: input.moveInDate,
      durationMonths: Math.min(12, Math.max(1, Math.round(input.durationMonths))),
      totalAmount: Math.min(100000000, Math.max(100000, input.totalAmount)),
      status: 'menunggu_pembayaran',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: bookingId,
      userId: uid,
      kostId: input.kost.id,
      kostName: input.kost.name.slice(0, 120),
      bankName: input.bankName,
      vaNumber: input.vaNumber.replace(/[^0-9]/g, '').slice(0, 32),
      moveInDate: input.moveInDate,
      durationMonths: Math.min(12, Math.max(1, Math.round(input.durationMonths))),
      totalAmount: input.totalAmount,
      status: 'menunggu_pembayaran',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function confirmBookingInDb(
  uid: string,
  bookingId: string
): Promise<void> {
  const path = `users/${uid}/bookings/${bookingId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'bookings', bookingId), {
      status: 'terkonfirmasi',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserWaitlist(uid: string): Promise<string[]> {
  const path = `users/${uid}/waitlist`;
  try {
    const q = query(collection(db, 'users', uid, 'waitlist'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleWaitlistInDb(
  uid: string,
  kost: KostItem,
  currentlyWaitlisted: boolean
): Promise<boolean> {
  const path = `users/${uid}/waitlist/${kost.id}`;
  try {
    const ref = doc(db, 'users', uid, 'waitlist', kost.id);
    if (currentlyWaitlisted) {
      await deleteDoc(ref);
      return false;
    }
    await setDoc(ref, {
      userId: uid,
      kostId: kost.id,
      kostName: kost.name.slice(0, 120),
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserSurveys(uid: string): Promise<SurveyDoc[]> {
  const path = `users/${uid}/surveys`;
  try {
    const q = query(collection(db, 'users', uid, 'surveys'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        kostId: String(data.kostId || d.id),
        kostName: String(data.kostName || ''),
        scheduledDate: String(data.scheduledDate || ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createSurveyInDb(
  uid: string,
  kost: KostItem,
  scheduledDate: string
): Promise<SurveyDoc> {
  const path = `users/${uid}/surveys/${kost.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'surveys', kost.id), {
      userId: uid,
      kostId: kost.id,
      kostName: kost.name.slice(0, 120),
      scheduledDate,
      createdAt: serverTimestamp(),
    });
    return {
      kostId: kost.id,
      kostName: kost.name.slice(0, 120),
      scheduledDate,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function isGoogleAuthenticated(user: User | null): boolean {
  if (!user) return false;
  return user.providerData.some((p) => p.providerId === 'google.com');
}

export async function fetchLatestReviews(): Promise<ReviewDoc[]> {
  const path = 'reviews';
  try {
    const q = query(
      collection(db, 'reviews'),
      orderBy('createdAt', 'desc'),
      limit(10)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        authorUid: String(data.authorUid || ''),
        nickname: String(data.nickname || 'Pengguna KostKu'),
        rating: Math.min(5, Math.max(1, Math.round(Number(data.rating) || 5))),
        comment: String(data.comment || ''),
        kostName:
          typeof data.kostName === 'string' && data.kostName.trim().length > 0
            ? data.kostName
            : undefined,
        createdAt: (data.createdAt as Timestamp | undefined) ?? null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createReviewInDb(
  user: User,
  input: {
    nickname: string;
    rating: number;
    comment: string;
    kostName?: string;
  }
): Promise<ReviewDoc> {
  if (!isGoogleAuthenticated(user)) {
    throw new Error('Hanya akun yang login dengan Google yang dapat mengirim ulasan.');
  }

  const nickname = input.nickname.trim().slice(0, 50);
  const comment = input.comment.trim().slice(0, 500);
  const rating = Math.min(5, Math.max(1, Math.round(input.rating)));
  const kostName = input.kostName?.trim().slice(0, 120);

  if (nickname.length < 1) {
    throw new Error('Nama panggilan wajib diisi.');
  }
  if (comment.length < 3) {
    throw new Error('Komentar minimal 3 karakter.');
  }

  const reviewId = `REV_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `reviews/${reviewId}`;

  const payload: Record<string, unknown> = {
    authorUid: user.uid,
    nickname,
    rating,
    comment,
    createdAt: serverTimestamp(),
  };

  if (kostName && kostName.length >= 1) {
    payload.kostName = kostName;
  }

  try {
    await setDoc(doc(db, 'reviews', reviewId), payload);
    return {
      id: reviewId,
      authorUid: user.uid,
      nickname,
      rating,
      comment,
      kostName: kostName && kostName.length >= 1 ? kostName : undefined,
      createdAt: Timestamp.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export const ADMIN_ACCOUNT_ID = 'aleviacharista@gmail.com';

export function isAdminAccount(user: User | null): boolean {
  if (!user) return false;
  if (user.uid === ADMIN_ACCOUNT_ID) return true;
  return (
    Boolean(user.emailVerified) &&
    user.email?.toLowerCase() === ADMIN_ACCOUNT_ID.toLowerCase()
  );
}

export async function fetchAllReviews(): Promise<ReviewDoc[]> {
  const path = 'reviews';
  try {
    const q = query(
      collection(db, 'reviews'),
      orderBy('createdAt', 'desc'),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        authorUid: String(data.authorUid || ''),
        nickname: String(data.nickname || 'Pengguna KostKu'),
        rating: Math.min(5, Math.max(1, Math.round(Number(data.rating) || 5))),
        comment: String(data.comment || ''),
        kostName:
          typeof data.kostName === 'string' && data.kostName.trim().length > 0
            ? data.kostName
            : undefined,
        createdAt: (data.createdAt as Timestamp | undefined) ?? null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteReviewInDb(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export class GooglePopupBlockedError extends Error {
  public readonly inIframe: boolean;
  constructor(message: string, inIframe: boolean) {
    super(message);
    this.name = 'GooglePopupBlockedError';
    this.inIframe = inIframe;
  }
}

export function isInsideIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export type GoogleRedirectContext = 'auth_modal' | 'review' | 'admin';

const REDIRECT_CTX_KEY = 'kostku_google_redirect_ctx';

export function peekGoogleRedirectContext(): GoogleRedirectContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.sessionStorage.getItem(REDIRECT_CTX_KEY);
    if (val === 'auth_modal' || val === 'review' || val === 'admin') {
      return val;
    }
    return null;
  } catch {
    return null;
  }
}

export function consumeGoogleRedirectContext(): GoogleRedirectContext | null {
  const val = peekGoogleRedirectContext();
  if (typeof window !== 'undefined' && val) {
    try {
      window.sessionStorage.removeItem(REDIRECT_CTX_KEY);
    } catch {
      // Ignore storage error
    }
  }
  return val;
}

export type GoogleSignInOutcome =
  | { status: 'signed_in'; user: User }
  | { status: 'redirecting' };

export async function signInWithGoogleSmart(
  context: GoogleRedirectContext
): Promise<GoogleSignInOutcome> {
  try {
    const cred = await signInWithPopup(auth, googleProvider);
    return { status: 'signed_in', user: cred.user };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: string }).code)
        : '';

    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      if (!isInsideIframe()) {
        try {
          window.sessionStorage.setItem(REDIRECT_CTX_KEY, context);
        } catch {
          // Ignore storage error
        }
        await signInWithRedirect(auth, googleProvider);
        return { status: 'redirecting' };
      }

      throw new GooglePopupBlockedError(
        'Pop-up login diblokir oleh browser di tampilan pratinjau. Izinkan pop-up untuk situs ini atau buka halaman di tab baru untuk login Google.',
        true
      );
    }

    if (code === 'auth/popup-closed-by-user') {
      throw new Error(
        'Jendela login Google ditutup sebelum selesai. Silakan coba lagi.'
      );
    }

    if (code === 'auth/cancelled-popup-request') {
      throw new Error(
        'Permintaan login Google sebelumnya dibatalkan. Silakan klik lagi.'
      );
    }

    if (code === 'auth/unauthorized-domain') {
      const host =
        typeof window !== 'undefined' ? window.location.hostname : 'domain ini';
      throw new Error(
        `Domain (${host}) belum terdaftar di Authorized Domains Firebase Authentication.`
      );
    }

    throw err;
  }
}

export async function readGoogleRedirectResult(): Promise<User | null> {
  const result = await getRedirectResult(auth);
  return result?.user ?? null;
}
