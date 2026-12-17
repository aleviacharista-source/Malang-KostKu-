import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Bell,
  CheckCircle2,
  Home,
  LogIn,
  LogOut,
  Menu,
  SlidersHorizontal,
  UserPlus,
  X,
} from 'lucide-react';
import {
  CampusCode,
  NavTab,
  UserPreferences,
  formatRupiah,
} from '../data/kostData';
import { UserProfileDoc } from '../firebase';
import { AuthMode } from './AuthModal';

interface NavbarProps {
  activeTab: NavTab;
  onChangeTab: (tab: NavTab) => void;
  user: User | null;
  userProfile: UserProfileDoc | null;
  preferences: UserPreferences;
  onSelectCampus: (campus: CampusCode) => void;
  onOpenPreferences: () => void;
  onOpenAuth: (mode: AuthMode) => void;
  onLogout: () => void;
  waitlistCount: number;
}

const PUBLIC_NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'cari-peta', label: 'Cari Kost & Peta' },
  { id: 'detail', label: 'Detail Kost Unggulan' },
  { id: 'booking', label: 'Booking & Pembayaran' },
];

const AUTH_NAV_ITEMS: { id: NavTab; label: string }[] = [
  ...PUBLIC_NAV_ITEMS,
  { id: 'profil', label: 'Profil Saya' },
];

const CAMPUS_QUICK: { code: CampusCode; label: string }[] = [
  { code: 'Semua', label: 'Semua' },
  { code: 'UB', label: 'UB' },
  { code: 'UM', label: 'UM' },
  { code: 'UIN', label: 'UIN' },
  { code: 'Polinema', label: 'Polinema' },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'KU';
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onChangeTab,
  user,
  userProfile,
  preferences,
  onSelectCampus,
  onOpenPreferences,
  onOpenAuth,
  onLogout,
  waitlistCount,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const navItems = user ? AUTH_NAV_ITEMS : PUBLIC_NAV_ITEMS;
  const displayName =
    userProfile?.displayName ||
    user?.displayName ||
    user?.email?.split('@')[0] ||
    'Pengguna';
  const firstName = displayName.split(' ')[0];
  const photoURL = userProfile?.photoURL || user?.photoURL || undefined;

  const campusLabel =
    preferences.campus === 'Semua' ? 'Semua Malang' : `Dekat ${preferences.campus}`;

  return (
    <div className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md">
      {/* Main Top Navigation */}
      <header className="border-b border-[#EFEAE2]">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => onChangeTab('beranda')}
            className="flex shrink-0 cursor-pointer items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#512F10] rounded-lg"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#512F10] text-white shadow-sm">
              <Home className="h-4.5 w-4.5" strokeWidth={2.2} />
            </div>
            <span className="text-[19px] font-bold tracking-tight text-[#241D17] whitespace-nowrap">
              KostKu
            </span>
          </button>

          {/* Center Pill Navigation */}
          <nav
            aria-label="Navigasi utama"
            className="hidden xl:flex items-center gap-1 rounded-full border border-[#EFEAE2] bg-[#FAF7F3] p-1"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeTab(item.id)}
                  className={`cursor-pointer whitespace-nowrap rounded-full px-4 py-1.5 text-[13px] font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-[#512F10] text-white shadow-sm'
                      : 'text-[#6A5F53] hover:bg-[#EFEAE2]/70 hover:text-[#241D17]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Auth Buttons when logged out OR User Profile when logged in */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            {user ? (
              <>
                {/* Compact Campus Switcher */}
                <div className="hidden md:flex items-center gap-0.5 rounded-full border border-[#EAE3DA] bg-[#FAF7F3] p-1">
                  {CAMPUS_QUICK.map((item) => {
                    const active = preferences.campus === item.code;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => onSelectCampus(item.code)}
                        className={`cursor-pointer whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          active
                            ? 'bg-[#512F10] text-white'
                            : 'text-[#6A5F53] hover:text-[#241D17]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                {/* Notification Bell */}
                <div className="relative">
                  <button
                    type="button"
                    aria-label="Notifikasi"
                    onClick={() => setNotifOpen((prev) => !prev)}
                    className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#EAE3DA] bg-white text-[#4A3F35] transition-colors hover:bg-[#FAF7F3]"
                  >
                    <Bell className="h-4 w-4" />
                    <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#D9534F] ring-2 ring-white" />
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#EAE3DA] bg-white p-4 shadow-xl z-50">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs font-bold text-[#241D17]">
                          Notifikasi KostKu
                        </span>
                        <button
                          type="button"
                          onClick={() => setNotifOpen(false)}
                          className="text-xs text-[#6A5F53] hover:text-[#241D17] cursor-pointer"
                        >
                          Tutup
                        </button>
                      </div>
                      <div className="space-y-2.5 text-xs">
                        <div className="flex items-start gap-2.5 rounded-xl bg-[#FAF7F3] p-2.5">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                          <div>
                            <p className="font-semibold text-[#241D17]">
                              Griya Brawijaya Suhat tersisa 2 kamar
                            </p>
                            <p className="mt-0.5 text-[#6A5F53]">
                              Sesuai preferensi {campusLabel} &amp; Kost{' '}
                              {preferences.kostType} Anda.
                            </p>
                          </div>
                        </div>
                        <div className="rounded-xl border border-[#EFEAE2] p-2.5">
                          <p className="font-semibold text-[#241D17]">
                            Daftar Tunggu Aktif ({waitlistCount})
                          </p>
                          <p className="mt-0.5 text-[#6A5F53]">
                            Kami akan memberi tahu langsung jika ada kamar kosong.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Profile Chip */}
                <button
                  type="button"
                  onClick={() => onChangeTab('profil')}
                  className="flex cursor-pointer items-center gap-2.5 rounded-full border border-[#EAE3DA] bg-[#FAF7F3] py-1 pl-1 pr-3 transition-colors hover:border-[#D5C9BA]"
                >
                  <div className="h-7 w-7 overflow-hidden rounded-full bg-[#512F10]">
                    {photoURL && !avatarError ? (
                      <img
                        src={photoURL}
                        alt={displayName}
                        referrerPolicy="no-referrer"
                        onError={() => setAvatarError(true)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[11px] font-bold text-white">
                        {getInitials(displayName)}
                      </div>
                    )}
                  </div>
                  <div className="hidden sm:block text-left leading-tight">
                    <p className="max-w-[120px] truncate text-[12px] font-semibold text-[#241D17]">
                      {displayName}
                    </p>
                    <p className="text-[10px] text-[#6A5F53] whitespace-nowrap">
                      Profil Saya
                    </p>
                  </div>
                </button>

                {/* Quick Logout Button */}
                <button
                  type="button"
                  title="Keluar Akun"
                  aria-label="Keluar Akun"
                  onClick={onLogout}
                  className="hidden sm:flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#EAE3DA] bg-white text-[#6A5F53] transition-colors hover:bg-[#FAF7F3] hover:text-[#B91C1C]"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              /* Logged Out: Show Login & Sign In buttons, NO Profile */
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D8CFC3] bg-white px-4 py-2 text-[12.5px] font-bold text-[#241D17] transition-colors hover:bg-[#FAF7F3] whitespace-nowrap"
                >
                  <LogIn className="h-3.5 w-3.5 text-[#512F10]" />
                  <span>Login</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signin')}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#512F10] px-4 py-2 text-[12.5px] font-bold text-white shadow-xs transition-colors hover:bg-[#3A2009] whitespace-nowrap"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Sign Up</span>
                </button>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              type="button"
              aria-label="Menu navigasi"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="flex xl:hidden h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#EAE3DA] bg-white text-[#241D17]"
            >
              {mobileMenuOpen ? (
                <X className="h-4.5 w-4.5" />
              ) : (
                <Menu className="h-4.5 w-4.5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden border-t border-[#EFEAE2] bg-white px-4 py-3">
            <div className="flex flex-wrap gap-2">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onChangeTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-[#512F10] text-white'
                        : 'bg-[#FAF7F3] text-[#6A5F53] hover:text-[#241D17]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {user && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 md:hidden">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-[#6A5F53] mr-1">
                    Kampus:
                  </span>
                  {CAMPUS_QUICK.map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => onSelectCampus(item.code)}
                      className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        preferences.campus === item.code
                          ? 'bg-[#512F10] text-white'
                          : 'bg-[#FAF7F3] text-[#6A5F53]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="text-xs font-semibold text-[#B91C1C]"
                >
                  Keluar Akun
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Sub-header Personalization Strip: ONLY visible when logged in */}
      {user && (
        <div className="border-b border-[#EFEAE2] bg-[#FAF7F3]">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#6A5F53]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#241D17]">
                <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
                Halo {firstName}!
              </span>
              <span className="hidden sm:inline text-[#85786A]">
                Preferensi saat ini:
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-full border border-[#E5DFD6] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#4A3F35]">
                  {campusLabel}
                </span>
                <span className="rounded-full border border-[#E5DFD6] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#4A3F35]">
                  Kost {preferences.kostType}
                </span>
                <span className="rounded-full border border-[#E5DFD6] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#4A3F35] tabular-nums">
                  Maks {formatRupiah(preferences.maxBudget)}/bln
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenPreferences}
              className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-semibold text-[#512F10] hover:text-[#3A2009] transition-colors"
            >
              <span>Ubah Preferensi</span>
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
