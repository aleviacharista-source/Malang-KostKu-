import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  Camera,
  CheckCircle2,
  Compass,
  MapPin,
  Play,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  AREA_HIGHLIGHTS,
  CAMPUSES,
  CORRIDOR_360_IMAGE,
  CampusCode,
  KOST_LIST,
  KostItem,
  KostType,
  NavTab,
  UserPreferences,
  formatRupiah,
} from './data/kostData';
import {
  BookingDoc,
  ReviewDoc,
  UserProfileDoc,
  VirtualAccountBank,
  auth,
  confirmBookingInDb,
  consumeGoogleRedirectContext,
  createBookingInDb,
  createOrUpdateUserProfile,
  createReviewInDb,
  createSurveyInDb,
  fetchLatestReviews,
  fetchUserBookings,
  fetchUserProfile,
  fetchUserSurveys,
  fetchUserWaitlist,
  peekGoogleRedirectContext,
  readGoogleRedirectResult,
  signInWithGoogleSmart,
  toggleWaitlistInDb,
  updateUserPreferencesInDb,
} from './firebase';
import { Navbar } from './components/Navbar';
import { KostCard } from './components/KostCard';
import { VirtualTourModal } from './components/VirtualTourModal';
import { PreferenceModal } from './components/PreferenceModal';
import { AuthModal, AuthMode } from './components/AuthModal';
import { ExploreMapView } from './components/ExploreMapView';
import { KostDetailView } from './components/KostDetailView';
import { BookingVaView } from './components/BookingVaView';
import { ProfileView } from './components/ProfileView';
import { ReviewSection } from './components/ReviewSection';
import { AdminPage } from './components/AdminPage';

const DEFAULT_PREFERENCES: UserPreferences = {
  campus: 'UB',
  kostType: 'Putri',
  maxBudget: 2500000,
  quickReady: false,
  quickAcWifi: false,
  quickPrivateBath: false,
};

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(() =>
    typeof window !== 'undefined'
      ? window.location.pathname.replace(/\/+$/, '') || '/'
      : '/'
  );
  const [activeTab, setActiveTab] = useState<NavTab>('beranda');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfileDoc | null>(null);
  const [preferences, setPreferences] =
    useState<UserPreferences>(DEFAULT_PREFERENCES);

  const [selectedKost, setSelectedKost] = useState<KostItem>(KOST_LIST[0]);
  const [activeAreaId, setActiveAreaId] = useState<string>(AREA_HIGHLIGHTS[0].id);
  const [waitlistedIds, setWaitlistedIds] = useState<string[]>([]);
  const [scheduledSurveys, setScheduledSurveys] = useState<KostItem[]>([]);
  const [bookings, setBookings] = useState<BookingDoc[]>([]);
  const [latestReviews, setLatestReviews] = useState<ReviewDoc[]>([]);
  const [loadingReviews, setLoadingReviews] = useState<boolean>(true);

  const [tourModalOpen, setTourModalOpen] = useState(false);
  const [tourKost, setTourKost] = useState<KostItem | null>(null);
  const [prefModalOpen, setPrefModalOpen] = useState(false);
  const [prefOnboarding, setPrefOnboarding] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthMode>('login');
  const [authPromptMessage, setAuthPromptMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const signInInFlightRef = useRef(false);
  const pendingActionRef = useRef<(() => void) | null>(null);

  const isAdminRoute = currentPath === '/admin';

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname.replace(/\/+$/, '') || '/');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (!firebaseUser) {
        setUserProfile(null);
        setWaitlistedIds([]);
        setScheduledSurveys([]);
        setBookings([]);
        setPrefOnboarding(false);
        setTourModalOpen(false);
        setActiveTab('beranda');
        return;
      }

      if (signInInFlightRef.current) {
        return;
      }

      try {
        const profile = await fetchUserProfile(firebaseUser.uid);
        if (profile) {
          setUserProfile(profile);
          setPreferences({
            campus: profile.campus,
            kostType: profile.kostType,
            maxBudget: profile.maxBudget,
            quickReady: profile.quickReady,
            quickAcWifi: profile.quickAcWifi,
            quickPrivateBath: profile.quickPrivateBath,
          });
          const [loadedBookings, loadedWaitlist, loadedSurveys] =
            await Promise.all([
              fetchUserBookings(firebaseUser.uid),
              fetchUserWaitlist(firebaseUser.uid),
              fetchUserSurveys(firebaseUser.uid),
            ]);
          setBookings(loadedBookings);
          setWaitlistedIds(loadedWaitlist);
          setScheduledSurveys(
            loadedSurveys
              .map((s) => KOST_LIST.find((k) => k.id === s.kostId))
              .filter((item): item is KostItem => Boolean(item))
          );
        } else if (
          firebaseUser.emailVerified &&
          window.location.pathname.replace(/\/+$/, '') !== '/admin' &&
          peekGoogleRedirectContext() !== 'review'
        ) {
          // New Google Login user who hasn't filled preferences yet
          setPrefOnboarding(true);
          setPrefModalOpen(true);
        }
      } catch {
        // Error handler already logs details; keep UI responsive
      }
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    let active = true;
    const handleRedirectReturn = async () => {
      try {
        const redirectUser = await readGoogleRedirectResult();
        const ctx = consumeGoogleRedirectContext();
        if (!active || !redirectUser) return;

        if (ctx === 'review') {
          showToast('Login Google berhasil! Anda sekarang dapat mengirim ulasan.');
          window.setTimeout(() => {
            document
              .getElementById('ulasan-kostku')
              ?.scrollIntoView({ behavior: 'smooth' });
          }, 150);
        } else if (ctx === 'admin') {
          showToast('Login Google admin berhasil.');
        } else if (ctx === 'auth_modal') {
          showToast(`Selamat datang, ${redirectUser.displayName || 'Pengguna KostKu'}!`);
        }
      } catch (err) {
        if (!active) return;
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: string }).code)
            : '';
        if (code === 'auth/unauthorized-domain') {
          showToast(
            `Domain (${window.location.hostname}) belum terdaftar di Firebase Authorized Domains.`
          );
        } else if (err instanceof Error) {
          showToast(err.message);
        }
      }
    };
    void handleRedirectReturn();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const loadReviews = async () => {
      try {
        const loaded = await fetchLatestReviews();
        if (active) {
          setLatestReviews(loaded);
        }
      } catch {
        // Error already logged via handleFirestoreError
      } finally {
        if (active) {
          setLoadingReviews(false);
        }
      }
    };
    void loadReviews();
    return () => {
      active = false;
    };
  }, []);

  const activeArea =
    AREA_HIGHLIGHTS.find((a) => a.id === activeAreaId) || AREA_HIGHLIGHTS[0];

  const displayedFeaturedKosts = useMemo(() => {
    const baseFour = KOST_LIST.slice(0, 4);
    const hasQuickFilter =
      preferences.quickReady ||
      preferences.quickAcWifi ||
      preferences.quickPrivateBath;

    if (!hasQuickFilter) {
      return baseFour;
    }

    const filtered = KOST_LIST.filter((k) => {
      if (preferences.quickReady && k.statusType === 'full') return false;
      if (preferences.quickAcWifi && !(k.hasAC && k.hasWifi)) return false;
      if (preferences.quickPrivateBath && !k.hasPrivateBath) return false;
      return k.price <= preferences.maxBudget + 500000;
    });

    return filtered.length > 0 ? filtered.slice(0, 4) : baseFour;
  }, [preferences]);

  const handleOpenAuth = (mode: AuthMode, prompt?: string | null) => {
    setAuthModalMode(mode);
    setAuthPromptMessage(prompt ?? null);
    setAuthModalOpen(true);
  };

  const requireAuth = (prompt: string, onAllowed: () => void) => {
    if (user) {
      onAllowed();
      return;
    }
    pendingActionRef.current = onAllowed;
    handleOpenAuth('login', prompt);
  };

  const handleAuthSuccess = async (
    authedUser: User,
    options: {
      mode: AuthMode;
      preferences?: UserPreferences;
      displayName?: string;
    }
  ) => {
    signInInFlightRef.current = true;
    try {
      if (options.mode === 'signin' && options.preferences) {
        setPreferences(options.preferences);
        if (authedUser.emailVerified) {
          const saved = await createOrUpdateUserProfile(
            authedUser,
            options.preferences,
            options.displayName
          );
          setUserProfile(saved);
          showToast(
            `Selamat datang, ${saved.displayName}! Preferensi kost Anda telah tersimpan.`
          );
        } else {
          setUserProfile({
            uid: authedUser.uid,
            displayName:
              options.displayName ||
              authedUser.displayName ||
              authedUser.email?.split('@')[0] ||
              'Pengguna',
            email: authedUser.email || '',
            ...options.preferences,
          });
          showToast(
            'Akun dibuat! Cek email untuk verifikasi agar data tersinkron permanen.'
          );
        }
        const nextAction = pendingActionRef.current;
        pendingActionRef.current = null;
        nextAction?.();
        return;
      }

      // Login mode
      const existingProfile = await fetchUserProfile(authedUser.uid);
      if (existingProfile) {
        setUserProfile(existingProfile);
        setPreferences({
          campus: existingProfile.campus,
          kostType: existingProfile.kostType,
          maxBudget: existingProfile.maxBudget,
          quickReady: existingProfile.quickReady,
          quickAcWifi: existingProfile.quickAcWifi,
          quickPrivateBath: existingProfile.quickPrivateBath,
        });
        const [loadedBookings, loadedWaitlist, loadedSurveys] =
          await Promise.all([
            fetchUserBookings(authedUser.uid),
            fetchUserWaitlist(authedUser.uid),
            fetchUserSurveys(authedUser.uid),
          ]);
        setBookings(loadedBookings);
        setWaitlistedIds(loadedWaitlist);
        setScheduledSurveys(
          loadedSurveys
            .map((s) => KOST_LIST.find((k) => k.id === s.kostId))
            .filter((item): item is KostItem => Boolean(item))
        );
        showToast(`Selamat datang kembali, ${existingProfile.displayName}!`);
        const nextAction = pendingActionRef.current;
        pendingActionRef.current = null;
        nextAction?.();
      } else {
        setPrefOnboarding(true);
        setPrefModalOpen(true);
        showToast('Login berhasil! Silakan lengkapi preferensi kost Anda.');
      }
    } finally {
      signInInFlightRef.current = false;
    }
  };

  const handleSavePreferences = async (updated: UserPreferences) => {
    setPreferences(updated);
    if (!user) return;

    if (!user.emailVerified) {
      setUserProfile((prev) =>
        prev ? { ...prev, ...updated } : null
      );
      showToast('Preferensi diperbarui untuk sesi ini.');
      return;
    }

    if (prefOnboarding || !userProfile) {
      const saved = await createOrUpdateUserProfile(user, updated);
      setUserProfile(saved);
      setPrefOnboarding(false);
      showToast('Preferensi kost Anda berhasil disimpan!');
      const nextAction = pendingActionRef.current;
      pendingActionRef.current = null;
      nextAction?.();
    } else {
      await updateUserPreferencesInDb(user.uid, updated);
      setUserProfile((prev) => (prev ? { ...prev, ...updated } : prev));
      showToast('Preferensi pencarian kost berhasil diperbarui.');
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setActiveTab('beranda');
    showToast('Anda telah keluar dari akun KostKu.');
  };

  const handleOpenDetail = (kost: KostItem) => {
    requireAuth(
      'Silakan Login atau Sign Up terlebih dahulu untuk melihat detail kost lengkap.',
      () => {
        setSelectedKost(kost);
        setActiveTab('detail');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    );
  };

  const handleOpen360 = (kost?: KostItem) => {
    requireAuth(
      'Silakan Login atau Sign Up terlebih dahulu untuk membuka Tur Video 360°.',
      () => {
        setTourKost(kost || null);
        setTourModalOpen(true);
      }
    );
  };

  const handleToggleWaitlist = async (kostId: string) => {
    if (!user) {
      handleOpenAuth(
        'signin',
        'Silakan Login atau Sign Up untuk mengaktifkan pengingat kamar kosong.'
      );
      return;
    }
    const kost = KOST_LIST.find((k) => k.id === kostId);
    if (!kost) return;

    const currentlyWaitlisted = waitlistedIds.includes(kostId);
    if (user.emailVerified && userProfile) {
      const added = await toggleWaitlistInDb(user.uid, kost, currentlyWaitlisted);
      setWaitlistedIds((prev) =>
        added ? [...prev, kostId] : prev.filter((id) => id !== kostId)
      );
      showToast(
        added
          ? `Berhasil! Kamu akan dikabari jika ${kost.name} ada kamar kosong.`
          : `Notifikasi ${kost.name} dinonaktifkan.`
      );
    } else {
      setWaitlistedIds((prev) =>
        currentlyWaitlisted
          ? prev.filter((id) => id !== kostId)
          : [...prev, kostId]
      );
      showToast(`Status pengingat ${kost.name} diperbarui.`);
    }
  };

  const handleProceedBooking = (kost: KostItem) => {
    setSelectedKost(kost);
    setActiveTab('booking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateBooking = async (input: {
    kost: KostItem;
    bankName: VirtualAccountBank;
    vaNumber: string;
    moveInDate: string;
    durationMonths: number;
    totalAmount: number;
  }): Promise<BookingDoc | null> => {
    if (!user) {
      handleOpenAuth('login');
      return null;
    }

    if (!user.emailVerified) {
      showToast('Verifikasi email Anda atau gunakan Google Login untuk menyimpan booking.');
      return null;
    }

    let ensuredProfile = userProfile;
    if (!ensuredProfile) {
      ensuredProfile = await createOrUpdateUserProfile(user, preferences);
      setUserProfile(ensuredProfile);
    }

    const created = await createBookingInDb(user.uid, input);
    setBookings((prev) => [created, ...prev]);
    showToast(
      `Nomor ${input.bankName} berhasil dibuat untuk ${input.kost.name}.`
    );
    return created;
  };

  const handleConfirmBookingPayment = async (bookingId: string) => {
    if (!user || !user.emailVerified) return;
    await confirmBookingInDb(user.uid, bookingId);
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId ? { ...b, status: 'terkonfirmasi' } : b
      )
    );
    showToast('Pembayaran Virtual Account berhasil dikonfirmasi!');
  };

  const handleScheduleSurvey = async (kost: KostItem) => {
    if (!user) {
      handleOpenAuth(
        'signin',
        'Silakan Login atau Sign Up untuk menjadwalkan survei offline gratis.'
      );
      return;
    }

    if (user.emailVerified && userProfile) {
      const tomorrow = new Date(Date.now() + 86400000)
        .toISOString()
        .slice(0, 10);
      await createSurveyInDb(user.uid, kost, tomorrow);
    }

    setScheduledSurveys((prev) =>
      prev.some((item) => item.id === kost.id) ? prev : [...prev, kost]
    );
    showToast(`Jadwal survei offline gratis untuk ${kost.name} terkirim.`);
  };

  const handleReviewGoogleLogin = async () => {
    signInInFlightRef.current = true;
    try {
      const outcome = await signInWithGoogleSmart('review');
      if (outcome.status === 'redirecting') {
        return;
      }
      const existingProfile = await fetchUserProfile(outcome.user.uid);
      if (existingProfile) {
        setUserProfile(existingProfile);
        setPreferences({
          campus: existingProfile.campus,
          kostType: existingProfile.kostType,
          maxBudget: existingProfile.maxBudget,
          quickReady: existingProfile.quickReady,
          quickAcWifi: existingProfile.quickAcWifi,
          quickPrivateBath: existingProfile.quickPrivateBath,
        });
      }
      showToast('Login Google berhasil! Silakan tulis dan kirim ulasan Anda.');
    } finally {
      signInInFlightRef.current = false;
    }
  };

  const handleSubmitReview = async (input: {
    nickname: string;
    rating: number;
    comment: string;
    kostName?: string;
  }) => {
    const activeUser = user ?? auth.currentUser;
    if (!activeUser) {
      throw new Error('Silakan login dengan Google terlebih dahulu.');
    }
    const created = await createReviewInDb(activeUser, input);
    setLatestReviews((prev) => [created, ...prev].slice(0, 10));
    try {
      const refreshed = await fetchLatestReviews();
      if (refreshed.length > 0) {
        setLatestReviews(refreshed);
      }
    } catch {
      // Keep newly created review visible if background refresh fails
    }
    showToast('Ulasan kamu berhasil disimpan ke Firestore!');
  };

  const handleNavigateTab = (tab: NavTab) => {
    if (tab !== 'beranda' && !user) {
      const labelMap: Record<Exclude<NavTab, 'beranda'>, string> = {
        'cari-peta': 'pencarian peta & radius kampus',
        detail: 'detail kost lengkap',
        booking: 'booking & pembayaran Virtual Account',
        profil: 'halaman profil Anda',
      };
      requireAuth(
        `Silakan Login atau Sign Up untuk mengakses ${labelMap[tab]}.`,
        () => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      );
      return;
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const effectiveTab: NavTab = user ? activeTab : 'beranda';

  const sliderProgress =
    ((preferences.maxBudget - 600000) / (4500000 - 600000)) * 100;

  if (isAdminRoute) {
    return (
      <AdminPage
        user={user}
        authReady={authReady}
        onLoginWithGoogle={async () => {
          await signInWithGoogleSmart('admin');
        }}
        onLogout={handleLogout}
        onBackHome={() => {
          window.history.pushState({}, '', '/');
          setCurrentPath('/');
          setActiveTab('beranda');
        }}
        onReviewDeleted={(deletedId) => {
          setLatestReviews((prev) => prev.filter((item) => item.id !== deletedId));
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FBFAF8] text-[#241D17] flex flex-col">
      <Navbar
        activeTab={activeTab}
        onChangeTab={handleNavigateTab}
        user={authReady ? user : null}
        userProfile={userProfile}
        preferences={preferences}
        onSelectCampus={async (campus) => {
          const updated = { ...preferences, campus };
          await handleSavePreferences(updated);
          showToast(
            campus === 'Semua'
              ? 'Menampilkan seluruh area Kota Malang.'
              : `Filter kampus diubah ke area sekitar ${campus}.`
          );
        }}
        onOpenPreferences={() => {
          setPrefOnboarding(false);
          setPrefModalOpen(true);
        }}
        onOpenAuth={handleOpenAuth}
        onLogout={handleLogout}
        waitlistCount={waitlistedIds.length}
      />

      {/* Non-blocking Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl border border-[#EAE3DA] bg-[#241D17] px-4 py-3 text-xs font-medium text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4ADE80]" />
          <span>{toastMessage}</span>
        </div>
      )}

      <main className="flex-1">
        {effectiveTab === 'beranda' && (
          <>
            {/* SECTION 1: HERO & SEARCH CARD */}
            <section className="relative overflow-hidden border-b border-[#EFEAE2] bg-[#FBFAF8] pb-14 pt-9 sm:pt-12">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-32 top-6 h-[420px] w-[420px] rounded-full bg-[#F6DFC9]/60 blur-[90px]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-32 top-8 h-[420px] w-[420px] rounded-full bg-[#F6DFC9]/60 blur-[90px]"
              />

              <div className="relative mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8">
                {/* Live Verified Status Line */}
                <div className="flex justify-center">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#EAE3DA] bg-white/90 px-4 py-1.5 text-[12px] text-[#6A5F53] shadow-2xs">
                    <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
                    <span>
                      <strong className="font-bold text-[#241D17] tabular-nums">
                        1.420 Hunian Terverifikasi Aktif Hari Ini
                      </strong>{' '}
                      di Kota Malang
                    </span>
                  </div>
                </div>

                {/* Hero Display Headline */}
                <h1 className="mx-auto mt-5 max-w-2xl text-center text-[34px] font-extrabold leading-[1.15] tracking-tight text-[#241D17] sm:text-[48px] text-balance">
                  Cari Kost di Malang{' '}
                  <span className="block sm:inline">
                    <em className="italic font-bold text-[#7D532D]">
                      Makin Pasti
                    </em>{' '}
                    &amp; Nyaman
                  </span>
                </h1>

                {/* Quote Box */}
                <div className="mx-auto mt-5 max-w-[540px] rounded-2xl border border-[#EAE3DA]/80 bg-[#F2EDE6]/85 px-6 py-4 text-center backdrop-blur-xs">
                  <p className="text-[13px] leading-relaxed text-[#5C5044]">
                    <span className="mr-1 font-serif text-lg font-bold text-[#B89B7D]">
                      “
                    </span>
                    Setiap sudut Malang punya cerita, dan tempat yang tepat adalah awal dari setiap langkah sukses kuliahmu.
                    <span className="ml-1 font-serif text-lg font-bold text-[#B89B7D]">
                      ”
                    </span>
                  </p>
                  <p className="mt-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#85786A]">
                    — KOSTKU MALANG
                  </p>
                </div>

                {/* Main Elevated Search Bar Card */}
                <div className="mx-auto mt-7 max-w-[960px] rounded-3xl border border-[#EAE3DA] bg-white p-4 sm:p-5 shadow-[0_14px_40px_rgba(81,47,16,0.07)]">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center">
                    {/* 1. Area Kampus */}
                    <div className="md:col-span-3 md:border-r md:border-[#EFEAE2] md:pr-4">
                      <label
                        htmlFor="hero-campus"
                        className="block text-[10px] font-bold uppercase tracking-wider text-[#85786A]"
                      >
                        AREA KAMPUS
                      </label>
                      <select
                        id="hero-campus"
                        value={preferences.campus}
                        onChange={(e) =>
                          setPreferences((prev) => ({
                            ...prev,
                            campus: e.target.value as CampusCode,
                          }))
                        }
                        className="mt-1.5 w-full cursor-pointer rounded-xl border border-[#EAE3DA] bg-[#FAF7F3] px-3 py-2 text-[13px] font-semibold text-[#241D17] focus:border-[#512F10] focus:outline-none"
                      >
                        <option value="Semua">Semua Area Malang</option>
                        {CAMPUSES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* 2. Tipe Kost */}
                    <div className="md:col-span-3 md:border-r md:border-[#EFEAE2] md:pr-4">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-[#85786A]">
                        TIPE KOST
                      </span>
                      <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-xl border border-[#EFEAE2] bg-[#FAF7F3] p-1">
                        {(['Putri', 'Putra', 'Campur'] as KostType[]).map(
                          (type) => {
                            const active = preferences.kostType === type;
                            return (
                              <button
                                key={type}
                                type="button"
                                onClick={() =>
                                  setPreferences((prev) => ({
                                    ...prev,
                                    kostType: type,
                                  }))
                                }
                                className={`cursor-pointer rounded-lg py-1.5 text-[12px] font-semibold transition-colors ${
                                  active
                                    ? 'bg-white text-[#512F10] shadow-xs ring-1 ring-[#EAE3DA]'
                                    : 'text-[#6A5F53] hover:text-[#241D17]'
                                }`}
                              >
                                {type}
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>

                    {/* 3. Budget / Bulan */}
                    <div className="md:col-span-4 md:pr-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#85786A]">
                          BUDGET / BULAN
                        </span>
                        <span className="text-[12px] font-extrabold text-[#512F10] tabular-nums">
                          {formatRupiah(preferences.maxBudget)} / bln
                        </span>
                      </div>
                      <input
                        type="range"
                        aria-label="Budget maksimal per bulan"
                        min={600000}
                        max={4500000}
                        step={100000}
                        value={preferences.maxBudget}
                        onChange={(e) =>
                          setPreferences((prev) => ({
                            ...prev,
                            maxBudget: Number(e.target.value),
                          }))
                        }
                        style={{
                          background: `linear-gradient(to right, #512F10 0%, #512F10 ${sliderProgress}%, #E5DFD6 ${sliderProgress}%, #E5DFD6 100%)`,
                        }}
                        className="kostku-slider mt-3 w-full"
                      />
                      <div className="mt-1 flex justify-between text-[10px] font-medium text-[#85786A] tabular-nums">
                        <span>Rp 600 rb</span>
                        <span>Rp 4.5 jt+</span>
                      </div>
                    </div>

                    {/* 4. Cari Kost CTA */}
                    <div className="md:col-span-2">
                      <button
                        type="button"
                        onClick={() => handleNavigateTab('cari-peta')}
                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#512F10] px-4 py-3.5 text-[13px] font-bold text-white shadow-sm transition-colors hover:bg-[#3A2009] whitespace-nowrap"
                      >
                        <Search className="h-4 w-4" />
                        <span>Cari Kost</span>
                      </button>
                    </div>
                  </div>

                  {/* Quick Filter Row */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F3EEE7] pt-3.5 text-[11.5px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#85786A]">
                        Filter Cepat:
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          setPreferences((prev) => ({
                            ...prev,
                            quickReady: !prev.quickReady,
                          }))
                        }
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                          preferences.quickReady
                            ? 'border-[#16A34A] bg-[#DCFCE7] text-[#15803D]'
                            : 'border-[#EAE3DA] bg-[#FAF7F3] text-[#4A3F35] hover:border-[#C6BAB0]'
                        }`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                        <span>Ready Siap Huni</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setPreferences((prev) => ({
                            ...prev,
                            quickAcWifi: !prev.quickAcWifi,
                          }))
                        }
                        className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                          preferences.quickAcWifi
                            ? 'border-[#512F10] bg-[#512F10] text-white'
                            : 'border-[#EAE3DA] bg-[#FAF7F3] text-[#4A3F35] hover:border-[#C6BAB0]'
                        }`}
                      >
                        AC &amp; WiFi Cepat
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setPreferences((prev) => ({
                            ...prev,
                            quickPrivateBath: !prev.quickPrivateBath,
                          }))
                        }
                        className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                          preferences.quickPrivateBath
                            ? 'border-[#512F10] bg-[#512F10] text-white'
                            : 'border-[#EAE3DA] bg-[#FAF7F3] text-[#4A3F35] hover:border-[#C6BAB0]'
                        }`}
                      >
                        Kamar Mandi Dalam
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpen360(KOST_LIST[0])}
                      className="cursor-pointer text-[11.5px] font-semibold text-[#7D532D] hover:underline"
                    >
                      Tersedia gambar 360° yang terverifikasi
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 2: TUR VIDEO 360° & SUASANA ASLI MALANG */}
            <section className="border-b border-[#EFEAE2] bg-[#FAF7F3] py-12 sm:py-14">
              <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#15803D]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                      <span>
                        VIRTUAL TOUR ASLI • TANPA FILTER • SESUAI KONDISI NYATA
                      </span>
                    </div>
                    <h2 className="mt-2.5 text-[24px] font-extrabold tracking-tight text-[#241D17] sm:text-[28px]">
                      Tur Video 360° &amp; Suasana Asli Malang
                    </h2>
                    <p className="mt-1 text-[13.5px] text-[#6A5F53]">
                      Cek langsung lingkungan, suasana malam, parkiran, dan kondisi asli sebelum survei langsung.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpen360(KOST_LIST[0])}
                    className="inline-flex cursor-pointer items-center gap-2 self-start rounded-full border border-[#D8CFC3] bg-white px-4 py-2 text-[12px] font-bold text-[#241D17] shadow-2xs transition-colors hover:bg-[#F2EDE6] sm:self-auto whitespace-nowrap"
                  >
                    <Camera className="h-3.5 w-3.5 text-[#512F10]" />
                    <span>Buka Tur Virtual</span>
                  </button>
                </div>

                <div className="mt-7 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
                  <div className="flex flex-col overflow-hidden rounded-3xl border border-[#EAE3DA] bg-white shadow-xs lg:col-span-7">
                    <div
                      onClick={() => handleOpen360(KOST_LIST[0])}
                      className="group relative flex-1 min-h-[290px] sm:min-h-[340px] cursor-pointer overflow-hidden bg-[#241D17]"
                    >
                      <img
                        src={CORRIDOR_360_IMAGE}
                        alt={activeArea.tourTitle}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/25" />

                      <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                        <Compass className="h-3.5 w-3.5" />
                        <span>360° Interactive • 360° View</span>
                      </div>

                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-[#512F10] shadow-xl ring-8 ring-white/25 transition-transform duration-200 group-hover:scale-110">
                          <Play className="ml-0.5 h-6 w-6 fill-[#512F10]" />
                        </div>
                      </div>

                      <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                        <div className="text-white">
                          <p className="text-[10.5px] font-bold uppercase tracking-wider text-white/80">
                            {activeArea.tourSubtitle}
                          </p>
                          <h3 className="mt-0.5 text-[18px] font-bold sm:text-[20px]">
                            {activeArea.tourTitle}
                          </h3>
                        </div>

                        <span className="shrink-0 rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-xs border border-white/25">
                          Lihat 360°
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-[11.5px] text-[#6A5F53]">
                      <span className="flex items-center gap-1.5">
                        <Compass className="h-3.5 w-3.5 text-[#925D2F]" />
                        Gerak menggunakan mouse atau sentuh layar untuk memutar sudut pandang
                      </span>
                      <span className="font-semibold text-[#241D17]">
                        {activeArea.updatedText}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between gap-3.5 lg:col-span-5">
                    {AREA_HIGHLIGHTS.map((area) => {
                      const isActive = area.id === activeAreaId;
                      return (
                        <button
                          key={area.id}
                          type="button"
                          onClick={() => setActiveAreaId(area.id)}
                          className={`flex w-full cursor-pointer items-center gap-4 rounded-2xl border p-3.5 text-left transition-all ${
                            isActive
                              ? 'border-[#512F10] bg-white shadow-sm ring-1 ring-[#512F10]/15'
                              : 'border-[#EAE3DA] bg-white hover:border-[#C6BAB0]'
                          }`}
                        >
                          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#EFEAE2]">
                            <img
                              src={area.image}
                              alt={area.title}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#925D2F]">
                              {area.kicker}
                            </p>
                            <h3 className="mt-0.5 text-[15px] font-bold text-[#241D17]">
                              {area.title}
                            </h3>
                            <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-[#6A5F53]">
                              {area.description}
                            </p>
                            <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#16A34A] tabular-nums">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                              <span>{area.activeCount} Kost Aktif di Area Ini</span>
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 3: KAMAR PILIHAN DI MALANG HARI INI */}
            <section className="bg-[#FBFAF8] py-12 sm:py-14">
              <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#925D2F]">
                      PILIHAN TERBAIK &amp; TERPERCAYA MINGGU INI
                    </p>
                    <h2 className="mt-1 text-[24px] font-extrabold tracking-tight text-[#241D17] sm:text-[28px]">
                      Kamar Pilihan di Malang Hari Ini
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 text-[11.5px] text-[#6A5F53]">
                    <span>Diperbarui 5 menit lalu</span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 font-bold text-[#15803D]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                      <span>100% Terverifikasi</span>
                    </span>
                  </div>
                </div>

                <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {displayedFeaturedKosts.map((kost) => (
                    <KostCard
                      key={kost.id}
                      kost={kost}
                      isWaitlisted={waitlistedIds.includes(kost.id)}
                      onSelectDetail={handleOpenDetail}
                      onOpen360={(k) => handleOpen360(k)}
                      onToggleWaitlist={handleToggleWaitlist}
                    />
                  ))}
                </div>

                <div className="mt-9 flex justify-center">
                  <button
                    type="button"
                    onClick={() => handleNavigateTab('cari-peta')}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#D8CFC3] bg-white px-6 py-2.5 text-[12.5px] font-bold text-[#241D17] shadow-2xs transition-colors hover:border-[#512F10] hover:bg-[#FAF7F3]"
                  >
                    <span>Jelajahi 120+ Kost Lainnya di Seluruh Malang</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </section>

            {/* SECTION 4: STANDAR BARU SEWA KOST DI MALANG */}
            <section className="border-t border-[#EFEAE2] bg-[#F5F1EB] py-14">
              <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-xl text-center">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#925D2F]">
                    KENAPA RIBUAN MAHASISWA MEMILIH KAMI?
                  </p>
                  <h2 className="mt-1.5 text-[24px] font-extrabold tracking-tight text-[#241D17] sm:text-[28px]">
                    Standar Baru Sewa Kost di Malang
                  </h2>
                  <p className="mt-2 text-[13.5px] text-[#6A5F53]">
                    Bebas drama survei zonk, biaya siluman saat check-in, dan proses yang berbelit-belit.
                  </p>
                </div>

                <div className="mt-9 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-2xl border border-[#EAE3DA] bg-white p-6 shadow-2xs">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
                      <CalendarCheck className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-[15px] font-bold text-[#241D17]">
                      Status Kamar Live Update
                    </h3>
                    <p className="mt-2 text-[12.5px] leading-relaxed text-[#6A5F53]">
                      Data ketersediaan terhubung langsung dengan sistem pengelola kost lokal. Tak ada lagi PHP kamar penuh saat tiba.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#EAE3DA] bg-white p-6 shadow-2xs">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFEDD5] text-[#C2410C]">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-[15px] font-bold text-[#241D17]">
                      Bayar Aman Virtual Account
                    </h3>
                    <p className="mt-2 text-[12.5px] leading-relaxed text-[#6A5F53]">
                      Dukung transfer resmi melalui BCA, Mandiri, BNI, dan BRI Virtual Account dengan verifikasi otomatis tanpa biaya tersembunyi.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#EAE3DA] bg-white p-6 shadow-2xs">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-[15px] font-bold text-[#241D17]">
                      Transparansi Biaya Nol Tipu
                    </h3>
                    <p className="mt-2 text-[12.5px] leading-relaxed text-[#6A5F53]">
                      Semua biaya tertera jelas di awal termasuk token listrik, iuran air, iuran sampah, dan pajak sewa saat awal.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#EAE3DA] bg-white p-6 shadow-2xs">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3EFE9] text-[#512F10]">
                      <Users className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-[15px] font-bold text-[#241D17]">
                      Bantuan Survei Offline Gratis
                    </h3>
                    <p className="mt-2 text-[12.5px] leading-relaxed text-[#6A5F53]">
                      Baru tiba di stasiun Malang? Tim lapangan kami siap mendampingi survei 3 kost pilihan tanpa dipungut biaya.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 5: DARK BROWN CAMPUS MAP BANNER */}
            <section className="bg-[#F5F1EB] pb-14 pt-2">
              <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
                <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#593514] via-[#4D2C0F] to-[#3B210A] p-7 text-white shadow-xl sm:p-10">
                  <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                    <div className="lg:col-span-7">
                      <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#D8B894]">
                        PETA INTERAKTIF KAMPUS
                      </p>
                      <h2 className="mt-2 text-[26px] font-extrabold leading-tight tracking-tight sm:text-[34px] text-balance">
                        Cari Kost Sesuai Jarak Langkah dari Fakultasmu
                      </h2>
                      <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-[#E7D8C7]">
                        Gunakan visualisasi radius 500m hingga 2km dari gerbang utama kampus UB, UM, UIN, atau Polinema agar hemat ongkos.
                      </p>

                      <div className="mt-6 flex flex-wrap items-center gap-4">
                        <button
                          type="button"
                          onClick={() => handleNavigateTab('cari-peta')}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[12.5px] font-bold text-[#512F10] shadow-md transition-transform hover:-translate-y-0.5 hover:bg-[#FAF7F3]"
                        >
                          <MapPin className="h-4 w-4" />
                          <span>Buka Peta &amp; Radius Kampus</span>
                        </button>
                        <span className="text-[11.5px] text-[#D8C5B0]">
                          Login atau Sign Up untuk akses peta &amp; detail kost
                        </span>
                      </div>
                    </div>

                    <div className="lg:col-span-5">
                      <div
                        onClick={() => handleNavigateTab('cari-peta')}
                        className="group relative h-[210px] cursor-pointer overflow-hidden rounded-2xl border border-white/15 bg-[#DCE9D5] shadow-lg"
                      >
                        <svg
                          viewBox="0 0 360 210"
                          className="h-full w-full"
                          aria-hidden="true"
                        >
                          <rect width="360" height="210" fill="#DDEBD6" />
                          <path
                            d="M0 70 Q 150 50, 360 95 M0 155 Q 190 170, 360 135 M95 0 L 115 210 M245 0 L 230 210"
                            stroke="#FFFFFF"
                            strokeWidth="6"
                            fill="none"
                            opacity="0.9"
                          />
                          <circle
                            cx="180"
                            cy="105"
                            r="68"
                            fill="#512F10"
                            fillOpacity="0.1"
                            stroke="#512F10"
                            strokeOpacity="0.35"
                            strokeDasharray="5 5"
                            strokeWidth="1.5"
                          />
                          <circle cx="95" cy="65" r="14" fill="#C4B5FD" opacity="0.8" />
                          <circle cx="255" cy="70" r="16" fill="#C4B5FD" opacity="0.8" />
                          <circle cx="130" cy="150" r="13" fill="#C4B5FD" opacity="0.8" />
                          <circle cx="265" cy="145" r="14" fill="#C4B5FD" opacity="0.8" />
                        </svg>

                        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[11.5px] font-bold text-[#241D17] shadow-lg transition-transform group-hover:scale-105 whitespace-nowrap">
                          <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" />
                          <span>Gerbang Utama UB Malang</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 6: ULASAN PENGHUNI & PENCARI KOST */}
            <ReviewSection
              user={authReady ? user : null}
              reviews={latestReviews}
              loadingReviews={loadingReviews}
              onSubmitReview={handleSubmitReview}
              onLoginWithGoogle={handleReviewGoogleLogin}
            />
          </>
        )}

        {effectiveTab === 'cari-peta' && user && (
          <ExploreMapView
            preferences={preferences}
            waitlistedIds={waitlistedIds}
            onUpdatePreferences={setPreferences}
            onSelectDetail={handleOpenDetail}
            onOpen360={(k) => handleOpen360(k)}
            onToggleWaitlist={handleToggleWaitlist}
          />
        )}

        {effectiveTab === 'detail' && user && (
          <KostDetailView
            kost={selectedKost}
            isWaitlisted={waitlistedIds.includes(selectedKost.id)}
            onBack={() => handleNavigateTab('beranda')}
            onSelectKost={setSelectedKost}
            onOpen360={(k) => handleOpen360(k)}
            onProceedBooking={handleProceedBooking}
            onToggleWaitlist={handleToggleWaitlist}
            onScheduleSurvey={handleScheduleSurvey}
          />
        )}

        {effectiveTab === 'booking' && user && (
          <BookingVaView
            selectedKost={selectedKost}
            isAuthenticated={Boolean(user)}
            onSelectKost={setSelectedKost}
            onRequireAuth={() => {
              handleOpenAuth(
                'login',
                'Silakan Login atau Sign Up untuk membuat Virtual Account.'
              );
            }}
            onCreateBooking={handleCreateBooking}
            onConfirmPayment={handleConfirmBookingPayment}
          />
        )}

        {effectiveTab === 'profil' && user && (
          <ProfileView
            user={user}
            userProfile={userProfile}
            preferences={preferences}
            waitlistedIds={waitlistedIds}
            bookings={bookings}
            scheduledSurveys={scheduledSurveys}
            onOpenPreferences={() => {
              setPrefOnboarding(false);
              setPrefModalOpen(true);
            }}
            onSelectDetail={handleOpenDetail}
            onConfirmBooking={handleConfirmBookingPayment}
            onLogout={handleLogout}
          />
        )}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-[#EAE3DA] bg-white py-6">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-3 px-4 text-xs text-[#6A5F53] sm:flex-row sm:px-6 lg:px-8">
          <p>
            © {new Date().getFullYear()} <strong className="text-[#241D17]">KostKu Malang</strong>. Hunian mahasiswa terverifikasi di sekitar UB, UM, UIN &amp; Polinema.
          </p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigateTab('cari-peta')}
              className="cursor-pointer hover:text-[#512F10]"
            >
              Peta Kampus
            </button>
            <button
              type="button"
              onClick={() => handleOpen360(KOST_LIST[0])}
              className="cursor-pointer hover:text-[#512F10]"
            >
              Tur 360°
            </button>
            <button
              type="button"
              onClick={() => handleNavigateTab('booking')}
              className="cursor-pointer hover:text-[#512F10]"
            >
              Booking &amp; Virtual Account
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <VirtualTourModal
        isOpen={tourModalOpen}
        onClose={() => setTourModalOpen(false)}
        kost={tourKost}
        areaTitle={activeArea.tourTitle}
        onGoToDetail={handleOpenDetail}
      />

      <PreferenceModal
        isOpen={prefModalOpen}
        isOnboarding={prefOnboarding}
        userName={
          userProfile?.displayName?.split(' ')[0] ||
          user?.displayName?.split(' ')[0]
        }
        preferences={preferences}
        onClose={() => {
          setPrefModalOpen(false);
          setPrefOnboarding(false);
        }}
        onSave={handleSavePreferences}
      />

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        promptMessage={authPromptMessage}
        defaultPreferences={preferences}
        onClose={() => {
          setAuthModalOpen(false);
          setAuthPromptMessage(null);
          pendingActionRef.current = null;
        }}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}
