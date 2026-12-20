import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { KostItem, KOST_LIST, formatRupiah } from '../data/kostData';
import { BookingDoc, VirtualAccountBank } from '../firebase';

interface BookingVaViewProps {
  selectedKost: KostItem;
  isAuthenticated: boolean;
  onSelectKost: (kost: KostItem) => void;
  onRequireAuth: () => void;
  onCreateBooking: (input: {
    kost: KostItem;
    bankName: VirtualAccountBank;
    vaNumber: string;
    moveInDate: string;
    durationMonths: number;
    totalAmount: number;
  }) => Promise<BookingDoc | null>;
  onConfirmPayment: (bookingId: string) => Promise<void>;
}

const VA_BANKS: {
  name: VirtualAccountBank;
  short: string;
  prefix: string;
  note: string;
}[] = [
  {
    name: 'BCA Virtual Account',
    short: 'BCA VA',
    prefix: '39010',
    note: 'Verifikasi otomatis via m-BCA / KlikBCA / ATM BCA',
  },
  {
    name: 'Mandiri Virtual Account',
    short: 'Mandiri VA',
    prefix: '88010',
    note: 'Verifikasi otomatis via Livin’ by Mandiri / ATM Mandiri',
  },
  {
    name: 'BNI Virtual Account',
    short: 'BNI VA',
    prefix: '88100',
    note: 'Verifikasi otomatis via BNI Mobile Banking / ATM BNI',
  },
  {
    name: 'BRI Virtual Account',
    short: 'BRI VA',
    prefix: '88810',
    note: 'Verifikasi otomatis via BRImo / ATM BRI',
  },
];

export const BookingVaView: React.FC<BookingVaViewProps> = ({
  selectedKost,
  isAuthenticated,
  onSelectKost,
  onRequireAuth,
  onCreateBooking,
  onConfirmPayment,
}) => {
  const [selectedBank, setSelectedBank] = useState<VirtualAccountBank>(
    'BCA Virtual Account'
  );
  const [moveInDate, setMoveInDate] = useState('2026-12-15');
  const [durationMonths, setDurationMonths] = useState<1 | 3 | 6>(1);
  const [submitting, setSubmitting] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<BookingDoc | null>(null);
  const [copied, setCopied] = useState(false);

  const availableKosts = KOST_LIST.filter((k) => k.statusType !== 'full');
  const activeKost =
    selectedKost.statusType === 'full' ? availableKosts[0] : selectedKost;

  useEffect(() => {
    if (durationMonths < activeKost.minStayMonths) {
      const allowed = ([1, 3, 6] as const).find(
        (m) => m >= activeKost.minStayMonths
      );
      if (allowed) {
        setDurationMonths(allowed);
      }
    }
  }, [activeKost.id, activeKost.minStayMonths, durationMonths]);

  const subtotal = activeKost.price * durationMonths;
  const totalPay = subtotal + activeKost.deposit;

  const bankMeta =
    VA_BANKS.find((b) => b.name === selectedBank) || VA_BANKS[0];

  const previewVaNumber = useMemo(() => {
    const hash = activeKost.id
      .split('')
      .reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 100000000, 10293847);
    const suffix = String(hash).padStart(8, '0');
    return `${bankMeta.prefix}${suffix}`;
  }, [activeKost.id, bankMeta.prefix]);

  const handleCopyVa = async (va: string) => {
    try {
      await navigator.clipboard.writeText(va);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleSubmitBooking = async () => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    setSubmitting(true);
    try {
      const created = await onCreateBooking({
        kost: activeKost,
        bankName: selectedBank,
        vaNumber: previewVaNumber,
        moveInDate,
        durationMonths,
        totalAmount: totalPay,
      });
      if (created) {
        setActiveInvoice(created);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkConfirmed = async () => {
    if (!activeInvoice) return;
    setSubmitting(true);
    try {
      await onConfirmPayment(activeInvoice.id);
      setActiveInvoice({ ...activeInvoice, status: 'terkonfirmasi' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-[1140px] px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#925D2F]">
          <Building2 className="h-3.5 w-3.5" />
          <span>PEMBAYARAN AMAN VIA VIRTUAL ACCOUNT BANK</span>
        </span>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#241D17] sm:text-3xl">
          Booking Kamar &amp; Virtual Account
        </h1>
        <p className="mt-1 text-sm text-[#6A5F53]">
          Seluruh transaksi dilindungi verifikasi resmi antarbank melalui Virtual Account tanpa biaya tambahan tersembunyi.
        </p>
      </div>

      {activeInvoice ? (
        <div className="mt-8 rounded-3xl border border-[#EAE3DA] bg-white p-7 sm:p-9 shadow-sm">
          <div className="mx-auto max-w-xl text-center">
            <div
              className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
                activeInvoice.status === 'terkonfirmasi'
                  ? 'bg-[#DCFCE7] text-[#16A34A]'
                  : 'bg-[#FEF3C7] text-[#B45309]'
              }`}
            >
              {activeInvoice.status === 'terkonfirmasi' ? (
                <CheckCircle2 className="h-8 w-8" />
              ) : (
                <CreditCard className="h-7 w-7" />
              )}
            </div>

            <h2 className="mt-4 text-xl font-extrabold text-[#241D17]">
              {activeInvoice.status === 'terkonfirmasi'
                ? 'Pembayaran Virtual Account Terkonfirmasi!'
                : 'Nomor Virtual Account Siap Dibayar'}
            </h2>
            <p className="mt-2 text-sm text-[#6A5F53]">
              {activeInvoice.status === 'terkonfirmasi'
                ? `Kamar di ${activeInvoice.kostName} telah resmi dikunci untuk tanggal masuk ${activeInvoice.moveInDate}.`
                : `Selesaikan transfer ke nomor ${activeInvoice.bankName} di bawah ini untuk mengunci kamar di ${activeInvoice.kostName}.`}
            </p>

            {/* Virtual Account Number Box */}
            <div className="mt-6 rounded-2xl border border-[#EAE3DA] bg-[#FAF7F3] p-5 text-left">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#6A5F53]">
                    {activeInvoice.bankName}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold tracking-wider text-[#241D17] tabular-nums">
                    {activeInvoice.vaNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyVa(activeInvoice.vaNumber)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D8CFC3] bg-white px-3.5 py-2 text-xs font-bold text-[#512F10] hover:bg-[#F2EDE6]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Salin Nomor VA</span>
                    </>
                  )}
                </button>
              </div>

              <div className="mt-4 space-y-2 border-t border-[#EAE3DA] pt-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#6A5F53]">Kode Booking</span>
                  <span className="font-bold text-[#241D17] tabular-nums">
                    {activeInvoice.id}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6A5F53]">Tanggal Masuk</span>
                  <span className="font-bold text-[#241D17] tabular-nums">
                    {activeInvoice.moveInDate}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6A5F53]">Total Tagihan</span>
                  <span className="font-extrabold text-[#512F10] tabular-nums">
                    {formatRupiah(activeInvoice.totalAmount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6A5F53]">Status Pembayaran</span>
                  <span
                    className={`font-bold ${
                      activeInvoice.status === 'terkonfirmasi'
                        ? 'text-[#16A34A]'
                        : 'text-[#B45309]'
                    }`}
                  >
                    {activeInvoice.status === 'terkonfirmasi'
                      ? 'Lunas & Terkonfirmasi'
                      : 'Menunggu Transfer VA'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {activeInvoice.status !== 'terkonfirmasi' && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleMarkConfirmed}
                  className="cursor-pointer rounded-xl bg-[#512F10] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#3B210A] disabled:opacity-60"
                >
                  {submitting
                    ? 'Memverifikasi...'
                    : 'Konfirmasi Pembayaran VA'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveInvoice(null)}
                className="cursor-pointer rounded-xl border border-[#EAE3DA] bg-white px-5 py-2.5 text-xs font-bold text-[#512F10] hover:bg-[#FAF7F3]"
              >
                Buat Booking Baru
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Form */}
          <div className="lg:col-span-7 space-y-5">
            {/* Step 1: Pilih Kost & Durasi */}
            <div className="rounded-3xl border border-[#EAE3DA] bg-white p-6">
              <h2 className="text-sm font-bold text-[#241D17]">
                1. Pilih Kost &amp; Durasi Sewa
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#6A5F53]">
                    Kost Pilihan
                  </label>
                  <select
                    value={activeKost.id}
                    onChange={(e) => {
                      const found = availableKosts.find(
                        (k) => k.id === e.target.value
                      );
                      if (found) onSelectKost(found);
                    }}
                    className="mt-1.5 w-full rounded-xl border border-[#EAE3DA] bg-[#FAF7F3] px-3 py-2.5 text-xs font-semibold text-[#241D17] focus:border-[#512F10] focus:outline-none"
                  >
                    {availableKosts.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.name} — {formatRupiah(k.price)}/bln
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#6A5F53]">
                    Tanggal Mulai Masuk
                  </label>
                  <input
                    type="date"
                    value={moveInDate}
                    onChange={(e) => setMoveInDate(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#EAE3DA] bg-[#FAF7F3] px-3 py-2.5 text-xs font-semibold text-[#241D17] focus:border-[#512F10] focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-[11px] font-semibold text-[#6A5F53]">
                    Durasi Pembayaran
                  </label>
                  <span className="text-[11px] font-semibold text-[#925D2F]">
                    Minimal {activeKost.minStayMonths} bulan pertama sesuai ketentuan kost
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {([1, 3, 6] as const).map((m) => {
                    const isBelowMin = m < activeKost.minStayMonths;
                    return (
                      <button
                        key={m}
                        type="button"
                        disabled={isBelowMin}
                        onClick={() => setDurationMonths(m)}
                        className={`cursor-pointer rounded-xl border py-2.5 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                          durationMonths === m
                            ? 'border-[#512F10] bg-[#512F10] text-white'
                            : 'border-[#EAE3DA] bg-[#FAF7F3] text-[#5C5044] hover:border-[#C6BAB0]'
                        }`}
                      >
                        {m} Bulan
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Step 2: Virtual Account Only */}
            <div className="rounded-3xl border border-[#EAE3DA] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#241D17]">
                  2. Pembayaran Virtual Account Bank
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10.5px] font-bold text-[#15803D]">
                  <ShieldCheck className="h-3 w-3" />
                  <span>Resmi &amp; Terverifikasi</span>
                </span>
              </div>

              <p className="mt-1 text-xs text-[#6A5F53]">
                Untuk keamanan maksimal, pembayaran hanya diproses melalui transfer Virtual Account bank resmi atas nama mitra KostKu.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {VA_BANKS.map((bank) => {
                  const active = selectedBank === bank.name;
                  return (
                    <button
                      key={bank.name}
                      type="button"
                      onClick={() => setSelectedBank(bank.name)}
                      className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                        active
                          ? 'border-[#512F10] bg-[#FAF7F3] ring-1 ring-[#512F10]/20'
                          : 'border-[#EAE3DA] bg-white hover:border-[#C6BAB0]'
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                          active
                            ? 'bg-[#512F10] text-white'
                            : 'bg-[#F2EDE6] text-[#512F10]'
                        }`}
                      >
                        VA
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#241D17]">
                          {bank.name}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-[#6A5F53]">
                          {bank.note}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* VA Instructions Preview */}
              <div className="mt-5 rounded-2xl border border-[#EFEAE2] bg-[#FAF7F3] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#6A5F53]">
                    Pratinjau Nomor {selectedBank}
                  </span>
                  <span className="text-xs font-extrabold text-[#512F10] tabular-nums">
                    {previewVaNumber}
                  </span>
                </div>
                <ol className="mt-3 list-decimal space-y-1 pl-4 text-[11.5px] text-[#5C5044]">
                  <li>Buka aplikasi Mobile Banking atau ATM sesuai bank yang dipilih.</li>
                  <li>Pilih menu Transfer → Virtual Account Billing.</li>
                  <li>Masukkan nomor Virtual Account yang terbit setelah konfirmasi booking.</li>
                  <li>Pastikan nama penerima tertera <strong>KostKu Official Escrow</strong> dan nominal sesuai tagihan.</li>
                </ol>
              </div>
            </div>
          </div>

          {/* Right Summary Card */}
          <div className="lg:col-span-5">
            <div className="sticky top-28 rounded-3xl border border-[#EAE3DA] bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3.5 border-b border-[#EFEAE2] pb-4">
                <img
                  src={activeKost.image}
                  alt={activeKost.name}
                  referrerPolicy="no-referrer"
                  className="h-16 w-20 rounded-xl object-cover"
                />
                <div>
                  <span className="text-[10.5px] font-bold uppercase text-[#925D2F]">
                    {activeKost.typeBadge}
                  </span>
                  <h3 className="text-sm font-extrabold text-[#241D17]">
                    {activeKost.name}
                  </h3>
                  <p className="text-xs text-[#6A5F53]">{activeKost.address}</p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5 text-xs">
                <div className="flex justify-between text-[#5C5044]">
                  <span>
                    Sewa ({durationMonths} bulan × {formatRupiah(activeKost.price)})
                  </span>
                  <span className="font-semibold tabular-nums">
                    {formatRupiah(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-[#5C5044]">
                  <span>Deposit keamanan</span>
                  <span className="font-semibold tabular-nums">
                    {activeKost.deposit === 0
                      ? 'Rp 0'
                      : formatRupiah(activeKost.deposit)}
                  </span>
                </div>
                <div className="flex justify-between text-[#5C5044]">
                  <span>Metode pembayaran</span>
                  <span className="font-semibold text-[#241D17]">
                    {bankMeta.short}
                  </span>
                </div>
                <div className="flex justify-between text-[#5C5044]">
                  <span>Biaya admin Virtual Account</span>
                  <span className="font-semibold text-[#16A34A]">Gratis</span>
                </div>
                <div className="flex justify-between border-t border-[#EFEAE2] pt-3 text-sm font-extrabold text-[#241D17]">
                  <span>Total Pembayaran</span>
                  <span className="text-[#512F10] tabular-nums">
                    {formatRupiah(totalPay)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitBooking}
                className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#512F10] py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#3B210A] disabled:opacity-60"
              >
                {!isAuthenticated && <Lock className="h-4 w-4" />}
                <span>
                  {submitting
                    ? 'Membuat Virtual Account...'
                    : isAuthenticated
                    ? 'Buat Nomor Virtual Account & Booking'
                    : 'Login / Sign In untuk Booking VA'}
                </span>
              </button>

              <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#6A5F53]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" />
                <span>Pembayaran aman via rekening Virtual Account resmi</span>
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
