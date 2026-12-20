import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Bell,
  CheckCircle2,
  LogIn,
  Menu,
  UserPlus,
  X,
} from 'lucide-react';
import {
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
  onOpenAuth: (mode: AuthMode) => void;
  waitlistCount: number;
}

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'cari-peta', label: 'Cari Kost & Peta' },
  { id: 'detail', label: 'Detail Kost Unggulan' },
  { id: 'booking', label: 'Booking & Pembayaran' },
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
  onOpenAuth,
  waitlistCount,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const navItems = NAV_ITEMS;
  const displayName =
    userProfile?.displayName ||
    user?.displayName ||
    user?.email?.split('@')[0] ||
    'Pengguna';
  const firstName = displayName.split(' ')[0];
  const photoURL = userProfile?.photoURL || user?.photoURL || undefined;

  const campusLabel =
    preferences.campus === 'Semua'
      ? 'Semua Malang'
      : preferences.campus === 'Custom'
      ? preferences.customCampus?.trim()
        ? `Sekitar ${preferences.customCampus.trim()}`
        : 'Lokasi Custom'
      : preferences.campus === 'BINUS'
      ? 'Dekat BINUS Malang'
      : `Dekat ${preferences.campus}`;

  return (
    <div className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md">
      {/* Main Top Navigation */}
      <header className="border-b border-[#EFEAE2]">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-4 py-2 sm:px-6 lg:px-8">
          {/* Brand Logo (image only, cropped to remove empty margins so mark renders large & crisp) */}
          <button
            type="button"
            onClick={() => onChangeTab('beranda')}
            aria-label="KostKu Beranda"
            className="flex h-11 w-[148px] shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#512F10] sm:h-12 sm:w-[164px]"
          >
            <img
              src="/assets/aistudio/KostKu_House_Pin_Logo_8a1db9d8.png"
              alt="KostKu"
              className="h-full w-full scale-[1.16] object-cover object-[50%_48%] mix-blend-multiply"
            />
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

                {/* Profile Icon Button (top-right access only; Settings & Logout live in Profile) */}
                <button
                  type="button"
                  title="Profil Saya"
                  aria-label="Profil Saya"
                  onClick={() => {
                    setNotifOpen(false);
                    onChangeTab('profil');
                  }}
                  className={`flex h-9 w-9 cursor-pointer items-center justify-center overflow-hidden rounded-full border transition-all ${
                    activeTab === 'profil'
                      ? 'border-[#512F10] ring-2 ring-[#512F10]/20'
                      : 'border-[#EAE3DA] hover:border-[#C6BAB0]'
                  } bg-[#512F10]`}
                >
                  {photoURL && !avatarError ? (
                    <img
                      src={photoURL}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarError(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-[11px] font-bold text-white">
                      {getInitials(displayName)}
                    </span>
                  )}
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
          </div>
        )}
      </header>

      {/* Sub-header Personalization Strip: ONLY visible when logged in */}
      {user && (
        <div className="border-b border-[#EFEAE2] bg-[#FAF7F3]">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-2 px-4 py-2 text-[12px] text-[#6A5F53] sm:px-6 lg:px-8">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#241D17] whitespace-nowrap">
              <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
              Halo {firstName}!
            </span>
            <span className="hidden sm:inline text-[#85786A]">
              Preferensi saat ini:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="whitespace-nowrap rounded-full border border-[#E5DFD6] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#4A3F35]">
                {campusLabel}
              </span>
              <span className="whitespace-nowrap rounded-full border border-[#E5DFD6] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#4A3F35]">
                Kost {preferences.kostType}
              </span>
              <span className="whitespace-nowrap rounded-full border border-[#E5DFD6] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#4A3F35]">
                Maks {formatRupiah(preferences.maxBudget)} / bln
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
