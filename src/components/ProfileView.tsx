import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  BellRing,
  CalendarCheck,
  CheckCircle2,
  LogOut,
  Settings,
  SlidersHorizontal,
} from 'lucide-react';
import {
  KOST_LIST,
  KostItem,
  UserPreferences,
  formatRupiah,
} from '../data/kostData';
import { BookingDoc, UserProfileDoc } from '../firebase';

interface ProfileViewProps {
  user: User;
  userProfile: UserProfileDoc | null;
  preferences: UserPreferences;
  waitlistedIds: string[];
  bookings: BookingDoc[];
  scheduledSurveys: KostItem[];
  onOpenPreferences: () => void;
  onSelectDetail: (kost: KostItem) => void;
  onConfirmBooking: (bookingId: string) => Promise<void>;
  onLogout: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'KU';
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  userProfile,
  preferences,
  waitlistedIds,
  bookings,
  scheduledSurveys,
  onOpenPreferences,
  onSelectDetail,
  onConfirmBooking,
  onLogout,
}) => {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const waitlistedKosts = KOST_LIST.filter((k) => waitlistedIds.includes(k.id));
  const displayName =
    userProfile?.displayName ||
    user.displayName ||
    user.email?.split('@')[0] ||
    'Pengguna KostKu';
  const email = userProfile?.email || user.email || '';
  const photoURL = userProfile?.photoURL || user.photoURL || undefined;
  const campusChipLabel =
    preferences.campus === 'Semua'
      ? 'Semua Area Malang'
      : preferences.campus === 'Custom'
      ? preferences.customCampus?.trim()
        ? `Sekitar ${preferences.customCampus.trim()}`
        : 'Lokasi Custom'
      : preferences.campus === 'BINUS'
      ? 'Dekat BINUS Malang'
      : `Dekat ${preferences.campus}`;

  return (
    <section className="mx-auto max-w-[1140px] px-4 py-8 sm:px-6 lg:px-8">
      {/* User Banner */}
      <div className="flex flex-col gap-5 rounded-3xl border border-[#EAE3DA] bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {photoURL ? (
            <img
              src={photoURL}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-full object-cover ring-4 ring-[#FAF7F3]"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#512F10] text-lg font-extrabold text-white ring-4 ring-[#FAF7F3]">
              {getInitials(displayName)}
            </div>
          )}
          <div>
            <h1 className="text-xl font-extrabold text-[#241D17]">
              {displayName}
            </h1>
            <p className="text-xs font-medium text-[#6A5F53]">{email}</p>
            <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
              <span className="rounded-full bg-[#FAF7F3] border border-[#EAE3DA] px-2.5 py-0.5 font-semibold text-[#512F10]">
                {campusChipLabel}
              </span>
              <span className="rounded-full bg-[#FAF7F3] border border-[#EAE3DA] px-2.5 py-0.5 font-semibold text-[#512F10]">
                Kost {preferences.kostType}
              </span>
              <span className="rounded-full bg-[#FAF7F3] border border-[#EAE3DA] px-2.5 py-0.5 font-semibold text-[#512F10] tabular-nums">
                Maks {formatRupiah(preferences.maxBudget)}/bln
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center">
          <button
            type="button"
            onClick={onOpenPreferences}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#512F10] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#3B210A]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Ubah Preferensi Kost</span>
          </button>

          <div className="relative">
            <button
              type="button"
              aria-expanded={settingsOpen}
              onClick={() => setSettingsOpen((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#EAE3DA] bg-white px-4 py-2.5 text-xs font-bold text-[#4A3F35] hover:bg-[#FAF7F3]"
            >
              <Settings className="h-3.5 w-3.5" />
              <span>Setting</span>
            </button>

            {settingsOpen && (
              <div className="absolute right-0 z-20 mt-2 w-48 rounded-2xl border border-[#EAE3DA] bg-white p-2 shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen(false);
                    onOpenPreferences();
                  }}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#4A3F35] hover:bg-[#FAF7F3]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#512F10]" />
                  <span>Preferensi</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen(false);
                    onLogout();
                  }}
                  className="mt-0.5 flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-[#B91C1C] hover:bg-[#FEF2F2]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Activity Grid */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Waitlist */}
        <div className="rounded-3xl border border-[#EAE3DA] bg-white p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#241D17]">
            <BellRing className="h-4 w-4 text-[#925D2F]" />
            <span>Antrean Kabari Jika Kosong ({waitlistedKosts.length})</span>
          </div>
          <div className="mt-4 space-y-3">
            {waitlistedKosts.length === 0 ? (
              <p className="text-xs text-[#85786A]">
                Belum ada kost yang ditandai. Klik tombol "Kabari Jika Kosong" pada kost yang penuh.
              </p>
            ) : (
              waitlistedKosts.map((kost) => (
                <div
                  key={kost.id}
                  onClick={() => onSelectDetail(kost)}
                  className="flex cursor-pointer items-center gap-3 rounded-2xl border border-[#EFEAE2] bg-[#FAF7F3] p-3 hover:border-[#C6BAB0]"
                >
                  <img
                    src={kost.image}
                    alt={kost.name}
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#241D17]">
                      {kost.name}
                    </p>
                    <p className="text-[11px] text-[#6A5F53] tabular-nums">
                      {formatRupiah(kost.price)}/bln
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Scheduled Surveys */}
        <div className="rounded-3xl border border-[#EAE3DA] bg-white p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#241D17]">
            <CalendarCheck className="h-4 w-4 text-[#16A34A]" />
            <span>Jadwal Survei Offline ({scheduledSurveys.length})</span>
          </div>
          <div className="mt-4 space-y-3">
            {scheduledSurveys.length === 0 ? (
              <p className="text-xs text-[#85786A]">
                Belum ada jadwal survei. Anda bisa memesan pendampingan survei gratis dari halaman Detail Kost.
              </p>
            ) : (
              scheduledSurveys.map((kost) => (
                <div
                  key={kost.id}
                  onClick={() => onSelectDetail(kost)}
                  className="flex cursor-pointer items-center gap-3 rounded-2xl border border-[#EFEAE2] bg-[#FAF7F3] p-3 hover:border-[#C6BAB0]"
                >
                  <img
                    src={kost.image}
                    alt={kost.name}
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#241D17]">
                      {kost.name}
                    </p>
                    <p className="text-[11px] text-[#16A34A] font-semibold">
                      Didampingi Tim KostKu • Gratis
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Bookings (Virtual Account Only) */}
        <div className="rounded-3xl border border-[#EAE3DA] bg-white p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#241D17]">
            <CheckCircle2 className="h-4 w-4 text-[#512F10]" />
            <span>Riwayat Booking Virtual Account ({bookings.length})</span>
          </div>
          <div className="mt-4 space-y-3">
            {bookings.length === 0 ? (
              <p className="text-xs text-[#85786A]">
                Belum ada transaksi booking. Pilih kamar dan lanjutkan lewat menu Booking &amp; Pembayaran.
              </p>
            ) : (
              bookings.map((b) => (
                <div
                  key={b.id}
                  className="rounded-2xl border border-[#EFEAE2] bg-[#FAF7F3] p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-[#241D17]">{b.kostName}</p>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        b.status === 'terkonfirmasi'
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : 'bg-[#FEF3C7] text-[#B45309]'
                      }`}
                    >
                      {b.status === 'terkonfirmasi'
                        ? 'Terkonfirmasi'
                        : 'Menunggu VA'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6A5F53]">
                    {b.bankName} • VA:{' '}
                    <strong className="text-[#241D17] tabular-nums">
                      {b.vaNumber}
                    </strong>
                  </p>
                  <p className="text-[11px] text-[#6A5F53]">
                    Masuk: {b.moveInDate} ({b.durationMonths} bln)
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <p className="font-extrabold text-[#512F10] tabular-nums">
                      {formatRupiah(b.totalAmount)}
                    </p>
                    {b.status === 'menunggu_pembayaran' && (
                      <button
                        type="button"
                        onClick={() => onConfirmBooking(b.id)}
                        className="cursor-pointer rounded-lg bg-[#512F10] px-2.5 py-1 text-[10.5px] font-bold text-white hover:bg-[#3B210A]"
                      >
                        Konfirmasi Transfer
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
