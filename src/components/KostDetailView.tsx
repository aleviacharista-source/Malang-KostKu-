import React, { useState } from 'react';
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Info,
  MapPin,
  RotateCw,
  ShieldCheck,
  Star,
} from 'lucide-react';
import {
  CORRIDOR_360_IMAGE,
  KostItem,
  KOST_LIST,
  formatRupiah,
} from '../data/kostData';

interface KostDetailViewProps {
  kost: KostItem;
  isWaitlisted: boolean;
  onBack: () => void;
  onSelectKost: (kost: KostItem) => void;
  onOpen360: (kost: KostItem) => void;
  onProceedBooking: (kost: KostItem) => void;
  onToggleWaitlist: (kostId: string) => void;
  onScheduleSurvey: (kost: KostItem) => void;
}

export const KostDetailView: React.FC<KostDetailViewProps> = ({
  kost,
  isWaitlisted,
  onBack,
  onSelectKost,
  onOpen360,
  onProceedBooking,
  onToggleWaitlist,
  onScheduleSurvey,
}) => {
  const [surveyBooked, setSurveyBooked] = useState(false);

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb & Quick Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#EAE3DA] bg-white px-4 py-1.5 text-xs font-semibold text-[#512F10] hover:bg-[#FAF7F3]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Beranda</span>
        </button>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-[#6A5F53] mr-1">Ganti Kost Unggulan:</span>
          {KOST_LIST.slice(0, 4).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSurveyBooked(false);
                onSelectKost(item);
              }}
              className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                item.id === kost.id
                  ? 'bg-[#512F10] text-white'
                  : 'border border-[#EAE3DA] bg-white text-[#6A5F53] hover:text-[#241D17]'
              }`}
            >
              {item.name.split(' ').slice(0, 2).join(' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Split */}
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Gallery & Details */}
        <div className="lg:col-span-8 space-y-6">
          {/* Gallery Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="relative sm:col-span-2 aspect-[16/10] overflow-hidden rounded-3xl bg-[#EFEAE2]">
              <img
                src={kost.image}
                alt={kost.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => onOpen360(kost)}
                className="absolute bottom-4 left-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-xs font-bold text-[#512F10] shadow-lg transition hover:bg-[#512F10] hover:text-white"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>Buka Tur Video 360°</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-1">
              <div className="overflow-hidden rounded-2xl bg-[#EFEAE2]">
                <img
                  src={CORRIDOR_360_IMAGE}
                  alt="Koridor Kost"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="relative overflow-hidden rounded-2xl bg-[#EFEAE2]">
                <img
                  src="/src/assets/images/malang_sigura_area_1795676660787.jpg"
                  alt="Lingkungan Sekitar"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => onOpen360(kost)}
                  className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/40 text-xs font-bold text-white transition hover:bg-black/55"
                >
                  + Lihat Suasana Area
                </button>
              </div>
            </div>
          </div>

          {/* Title & Highlights */}
          <div className="rounded-3xl border border-[#EAE3DA] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-bold text-[#15803D]">
                  {kost.statusBadge}
                </span>
                <span className="rounded-full border border-[#EAE3DA] bg-[#FAF7F3] px-3 py-1 text-xs font-semibold text-[#512F10]">
                  {kost.typeBadge}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#241D17] tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]" />
                  {kost.rating} ({kost.reviewCount} ulasan penghuni)
                </span>
              </div>
              <span className="text-xs font-semibold text-[#6A5F53]">
                Ukuran Kamar: <strong className="text-[#241D17]">{kost.roomSize}</strong>
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#241D17] sm:text-3xl">
              {kost.name}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-[#6A5F53]">
              <MapPin className="h-4 w-4 text-[#925D2F]" />
              <span>{kost.address}</span>
              <span>•</span>
              <span className="font-semibold text-[#512F10]">{kost.distanceText}</span>
            </p>

            <p className="mt-4 text-sm leading-relaxed text-[#4A3F35]">
              {kost.description}
            </p>

            {/* Facilities & Payment Terms */}
            <div className="mt-6 border-t border-[#EFEAE2] pt-5">
              <h2 className="text-sm font-bold text-[#241D17]">
                Ketentuan Sewa &amp; Fasilitas Kost
              </h2>

              {/* Prominent Payment Terms Callout */}
              <div className="mt-3 rounded-2xl border border-[#E5C9A8] bg-[#FFF8F0] p-4">
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#512F10] text-white">
                    <Info className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold uppercase tracking-wide text-[#512F10]">
                      Ketentuan Pembayaran Awal Kost
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#4A3F35]">
                      {kost.paymentTerms}
                    </p>
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div className="rounded-xl border border-[#EED9BF] bg-white px-3 py-2">
                        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#85786A]">
                          Minimal Pembayaran Awal
                        </p>
                        <p className="mt-0.5 text-xs font-extrabold text-[#512F10] tabular-nums">
                          {kost.minStayMonths} Bulan Pertama (
                          {formatRupiah(kost.price * kost.minStayMonths)})
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#EED9BF] bg-white px-3 py-2">
                        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#85786A]">
                          Uang Jaminan / Deposit
                        </p>
                        <p className="mt-0.5 text-xs font-extrabold text-[#241D17] tabular-nums">
                          {kost.deposit === 0
                            ? 'Rp 0 (Gratis)'
                            : formatRupiah(kost.deposit)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <h3 className="mt-5 text-xs font-bold uppercase tracking-wider text-[#6A5F53]">
                Fasilitas Kamar &amp; Bersama
              </h3>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {kost.facilities.map((fac) => (
                  <div
                    key={fac}
                    className="flex items-center gap-2 rounded-xl border border-[#EFEAE2] bg-[#FAF7F3] px-3 py-2.5 text-xs font-semibold text-[#241D17]"
                  >
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                    <span>{fac}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Rules */}
            <div className="mt-6 border-t border-[#EFEAE2] pt-5">
              <h2 className="text-sm font-bold text-[#241D17]">
                Peraturan & Keamanan Kost
              </h2>
              <ul className="mt-3 space-y-2">
                {kost.rules.map((rule) => (
                  <li
                    key={rule}
                    className="flex items-start gap-2 text-xs text-[#5C5044]"
                  >
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#512F10]" />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Right Sticky Booking & Cost Transparency Module */}
        <div className="lg:col-span-4">
          <div className="sticky top-28 rounded-3xl border border-[#EAE3DA] bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold text-[#85786A]">{kost.priceNote}</p>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-3xl font-extrabold text-[#241D17] tabular-nums">
                {formatRupiah(kost.price)}
              </span>
              <span className="text-sm font-medium text-[#6A5F53]">/ bulan</span>
            </div>

            {/* Transparent Cost Breakdown */}
            <div className="mt-5 rounded-2xl border border-[#EFEAE2] bg-[#FAF7F3] p-4 space-y-2.5 text-xs">
              <p className="font-bold text-[#241D17]">
                Transparansi Biaya Nol Tipu
              </p>
              <div className="flex justify-between text-[#5C5044]">
                <span>Sewa kamar per bulan</span>
                <span className="font-semibold tabular-nums">{formatRupiah(kost.price)}</span>
              </div>
              <div className="flex justify-between text-[#5C5044]">
                <span>Uang jaminan / deposit</span>
                <span className="font-semibold tabular-nums">
                  {kost.deposit === 0 ? 'Rp 0 (Gratis)' : formatRupiah(kost.deposit)}
                </span>
              </div>
              <div className="border-t border-[#EAE3DA] pt-2 text-[11px] text-[#6A5F53]">
                <p>• Listrik: {kost.electricityNote}</p>
                <p className="mt-1">• Air & Kebersihan: {kost.waterNote}</p>
              </div>
            </div>

            {/* Primary Actions */}
            <div className="mt-5 space-y-2.5">
              {kost.statusType === 'full' ? (
                <button
                  type="button"
                  onClick={() => onToggleWaitlist(kost.id)}
                  className={`w-full cursor-pointer rounded-xl py-3 text-sm font-bold transition-colors ${
                    isWaitlisted
                      ? 'bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]'
                      : 'bg-[#512F10] text-white hover:bg-[#3B210A]'
                  }`}
                >
                  {isWaitlisted
                    ? '✓ Terdaftar di Antrean Notifikasi'
                    : 'Kabari Saya Jika Ada Kamar Kosong'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onProceedBooking(kost)}
                  className="w-full cursor-pointer rounded-xl bg-[#512F10] py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#3B210A]"
                >
                  Ajukan Sewa &amp; Virtual Account
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setSurveyBooked(true);
                  onScheduleSurvey(kost);
                }}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#EAE3DA] bg-white py-3 text-xs font-bold text-[#512F10] transition-colors hover:bg-[#FAF7F3]"
              >
                <CalendarCheck className="h-4 w-4" />
                <span>
                  {surveyBooked
                    ? 'Permintaan Survei Gratis Terkirim ✓'
                    : 'Jadwalkan Survei Offline Gratis'}
                </span>
              </button>
            </div>

            <p className="mt-4 text-center text-[11px] text-[#85786A]">
              Dilindungi garansi uang kembali 100% jika kondisi kamar tidak sesuai Tur 360°.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
