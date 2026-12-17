import React, { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  MessageSquareQuote,
  Send,
  Star,
} from 'lucide-react';
import { KOST_LIST } from '../data/kostData';
import {
  GooglePopupBlockedError,
  ReviewDoc,
  isGoogleAuthenticated,
} from '../firebase';

interface ReviewSectionProps {
  user: User | null;
  reviews: ReviewDoc[];
  loadingReviews: boolean;
  onSubmitReview: (input: {
    nickname: string;
    rating: number;
    comment: string;
    kostName?: string;
  }) => Promise<void>;
  onLoginWithGoogle: () => Promise<void>;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Kurang Memuaskan',
  2: 'Cukup',
  3: 'Bagus',
  4: 'Sangat Bagus',
  5: 'Luar Biasa',
};

function formatReviewDate(review: ReviewDoc): string {
  if (!review.createdAt) return 'Baru saja';
  try {
    const date = review.createdAt.toDate();
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return 'Baru saja';
  }
}

const GoogleIcon = () => (
  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
    />
  </svg>
);

export const ReviewSection: React.FC<ReviewSectionProps> = ({
  user,
  reviews,
  loadingReviews,
  onSubmitReview,
  onLoginWithGoogle,
}) => {
  const canSubmitWithGoogle = isGoogleAuthenticated(user);
  const [nickname, setNickname] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [kostName, setKostName] = useState<string>('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [popupBlockedInIframe, setPopupBlockedInIframe] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const nicknameInitializedRef = useRef(false);

  useEffect(() => {
    if (
      canSubmitWithGoogle &&
      user?.displayName &&
      !nicknameInitializedRef.current
    ) {
      nicknameInitializedRef.current = true;
      setNickname((prev) =>
        prev.trim().length > 0
          ? prev
          : user.displayName!.split(' ')[0].slice(0, 50)
      );
    }
    if (!canSubmitWithGoogle) {
      nicknameInitializedRef.current = false;
    }
  }, [canSubmitWithGoogle, user?.displayName]);

  const handleGoogleLoginClick = async () => {
    setErrorMsg(null);
    setPopupBlockedInIframe(false);
    setSuccessMsg(null);
    setLoggingIn(true);
    try {
      await onLoginWithGoogle();
    } catch (err) {
      if (err instanceof GooglePopupBlockedError && err.inIframe) {
        setPopupBlockedInIframe(true);
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal login dengan Google. Silakan coba lagi.'
      );
    } finally {
      setLoggingIn(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setPopupBlockedInIframe(false);
    setSuccessMsg(null);

    if (!canSubmitWithGoogle) {
      setErrorMsg('Silakan login dengan akun Google terlebih dahulu untuk mengirim ulasan.');
      return;
    }

    const cleanNickname = nickname.trim();
    const cleanComment = comment.trim();

    if (cleanNickname.length < 1) {
      setErrorMsg('Nama panggilan wajib diisi.');
      return;
    }
    if (cleanComment.length < 3) {
      setErrorMsg('Komentar minimal 3 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitReview({
        nickname: cleanNickname.slice(0, 50),
        rating,
        comment: cleanComment.slice(0, 500),
        kostName: kostName || undefined,
      });
      setComment('');
      setRating(5);
      setKostName('');
      setSuccessMsg('Terima kasih! Ulasan kamu berhasil disimpan ke Firestore dan tampil untuk semua pengunjung.');
    } catch (err) {
      let friendly = 'Gagal mengirim ulasan ke Firestore. Pastikan koneksi stabil dan coba lagi.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          if (parsed && parsed.error) {
            friendly = `Gagal menyimpan ulasan ke Firestore: ${parsed.error}`;
          } else {
            friendly = err.message;
          }
        } catch {
          friendly = err.message;
        }
      }
      setErrorMsg(friendly);
    } finally {
      setSubmitting(false);
    }
  };

  const visibleReviews = reviews.slice(0, 10);
  const activeStars = hoverRating || rating;
  const avgRating =
    visibleReviews.length > 0
      ? (
          visibleReviews.reduce((acc, item) => acc + item.rating, 0) /
          visibleReviews.length
        ).toFixed(1)
      : null;

  return (
    <section
      id="ulasan-kostku"
      className="border-t border-[#EFEAE2] bg-[#FAF7F3] py-14"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#925D2F]">
              ULASAN PENGHUNI &amp; PENCARI KOST
            </p>
            <h2 className="mt-1.5 text-[24px] font-extrabold tracking-tight text-[#241D17] sm:text-[28px]">
              10 Ulasan Terbaru KostKu Malang
            </h2>
            <p className="mt-1.5 text-[13.5px] text-[#6A5F53]">
              Semua pengunjung dapat membaca ulasan terbaru. Login dengan Google untuk ikut menulis ulasan.
            </p>
          </div>

          {avgRating && (
            <div className="inline-flex items-center gap-2 self-start rounded-full border border-[#EAE3DA] bg-white px-4 py-2 text-xs font-bold text-[#241D17] shadow-2xs sm:self-auto">
              <Star className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B]" />
              <span className="tabular-nums">{avgRating} / 5.0</span>
              <span className="font-medium text-[#6A5F53]">
                ({visibleReviews.length} ulasan terbaru)
              </span>
            </div>
          )}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-start">
          {/* Left: Form Ulasan */}
          <div className="rounded-3xl border border-[#EAE3DA] bg-white p-6 shadow-xs lg:col-span-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F3EFE9] text-[#512F10]">
                <MessageSquareQuote className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-[16px] font-extrabold text-[#241D17]">
                  Kirim Ulasan Kamu
                </h3>
                <p className="text-[11.5px] text-[#6A5F53]">
                  Bagikan pengalaman survei atau tinggal di kost Malang
                </p>
              </div>
            </div>

            {!canSubmitWithGoogle && (
              <div className="mt-4 rounded-2xl border border-[#EAE3DA] bg-[#FAF7F3] p-4 space-y-3">
                <p className="text-xs leading-relaxed text-[#5C5044]">
                  {user
                    ? 'Akun Anda saat ini masuk tanpa Google. Silakan login menggunakan Google untuk mengirim ulasan.'
                    : 'Formulir ulasan hanya dapat dikirim setelah login menggunakan akun Google.'}
                </p>
                <button
                  type="button"
                  disabled={loggingIn}
                  onClick={handleGoogleLoginClick}
                  className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-[#D8CFC3] bg-white px-4 py-2.5 text-xs font-bold text-[#241D17] shadow-2xs transition-colors hover:bg-[#F2EDE6] disabled:opacity-60"
                >
                  <GoogleIcon />
                  <span>
                    {loggingIn
                      ? 'Menghubungkan ke Google...'
                      : 'Login dengan Google untuk Kirim Ulasan'}
                  </span>
                </button>

                {errorMsg && (
                  <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C] space-y-2">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                    {popupBlockedInIframe && typeof window !== 'undefined' && (
                      <a
                        href={window.location.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#512F10] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#3A2009]"
                      >
                        <span>Buka Halaman di Tab Baru</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="review-nickname"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#6A5F53]"
                >
                  Nama Panggilan
                </label>
                <input
                  id="review-nickname"
                  type="text"
                  maxLength={50}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  disabled={!canSubmitWithGoogle || submitting}
                  placeholder="Contoh: Raka, Dina, atau Alevia"
                  className="mt-1.5 w-full rounded-xl border border-[#EAE3DA] bg-[#FAF7F3] px-3.5 py-2.5 text-xs text-[#241D17] placeholder:text-[#85786A] focus:border-[#512F10] focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-[#6A5F53]">
                    Penilaian (Bintang 1–5)
                  </span>
                  <span className="text-[11px] font-semibold text-[#7D532D]">
                    {activeStars} / 5 — {RATING_LABELS[activeStars]}
                  </span>
                </div>
                <div
                  className="mt-2 flex items-center gap-1.5"
                  role="radiogroup"
                  aria-label="Pilih rating bintang"
                >
                  {[1, 2, 3, 4, 5].map((star) => {
                    const filled = star <= activeStars;
                    return (
                      <button
                        key={star}
                        type="button"
                        disabled={!canSubmitWithGoogle || submitting}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => setRating(star)}
                        aria-label={`${star} bintang`}
                        className="cursor-pointer rounded-lg p-1.5 transition-transform hover:scale-110 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <Star
                          className={`h-6 w-6 transition-colors ${
                            filled
                              ? 'fill-[#F59E0B] text-[#F59E0B]'
                              : 'text-[#D8CFC3]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="review-kost"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#6A5F53]"
                >
                  Kost yang Diulas (Opsional)
                </label>
                <select
                  id="review-kost"
                  value={kostName}
                  onChange={(e) => setKostName(e.target.value)}
                  disabled={!canSubmitWithGoogle || submitting}
                  className="mt-1.5 w-full rounded-xl border border-[#EAE3DA] bg-[#FAF7F3] px-3.5 py-2.5 text-xs font-medium text-[#241D17] focus:border-[#512F10] focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <option value="">Pengalaman Umum KostKu</option>
                  {KOST_LIST.map((kost) => (
                    <option key={kost.id} value={kost.name}>
                      {kost.name} ({kost.campus})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="review-comment"
                    className="block text-[11px] font-bold uppercase tracking-wider text-[#6A5F53]"
                  >
                    Komentar
                  </label>
                  <span className="text-[10.5px] text-[#85786A] tabular-nums">
                    {comment.length}/500
                  </span>
                </div>
                <textarea
                  id="review-comment"
                  rows={4}
                  maxLength={500}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  disabled={!canSubmitWithGoogle || submitting}
                  placeholder="Ceritakan pengalamanmu: kondisi kamar, lingkungan sekitar, atau kemudahan proses booking..."
                  className="mt-1.5 w-full resize-none rounded-xl border border-[#EAE3DA] bg-[#FAF7F3] px-3.5 py-2.5 text-xs leading-relaxed text-[#241D17] placeholder:text-[#85786A] focus:border-[#512F10] focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>

              {canSubmitWithGoogle && errorMsg && (
                <div className="flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="flex items-start gap-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs text-[#15803D]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={!canSubmitWithGoogle || submitting}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#512F10] px-4 py-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#3A2009] disabled:cursor-not-allowed disabled:bg-[#C6BAB0]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>
                  {submitting
                    ? 'Mengirim Ulasan...'
                    : canSubmitWithGoogle
                    ? 'Kirim Ulasan'
                    : 'Login Google Terlebih Dahulu'}
                </span>
              </button>
            </form>
          </div>

          {/* Right: 10 Ulasan Terbaru */}
          <div className="lg:col-span-7">
            {loadingReviews ? (
              <div className="space-y-3.5">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-28 animate-pulse rounded-2xl border border-[#EAE3DA] bg-white/80 p-5"
                  />
                ))}
              </div>
            ) : visibleReviews.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#D8CFC3] bg-white/80 p-10 text-center">
                <MessageSquareQuote className="mx-auto h-9 w-9 text-[#B89B7D]" />
                <h3 className="mt-3 text-sm font-bold text-[#241D17]">
                  Belum Ada Ulasan Terbaru
                </h3>
                <p className="mt-1 text-xs text-[#6A5F53]">
                  Jadilah pengguna pertama yang login dengan Google dan membagikan ulasan tentang kost di Malang.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {visibleReviews.map((review) => (
                  <article
                    key={review.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#EAE3DA] bg-white p-4.5 shadow-2xs"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F3EFE9] text-xs font-extrabold text-[#512F10]">
                            {review.nickname.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-extrabold text-[#241D17]">
                              {review.nickname}
                            </p>
                            <p className="text-[10.5px] text-[#85786A]">
                              {formatReviewDate(review)}
                            </p>
                          </div>
                        </div>

                        <div
                          className="flex shrink-0 items-center gap-0.5"
                          aria-label={`Rating ${review.rating} dari 5`}
                        >
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`h-3.5 w-3.5 ${
                                star <= review.rating
                                  ? 'fill-[#F59E0B] text-[#F59E0B]'
                                  : 'text-[#E5DFD6]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      {review.kostName && (
                        <p className="mt-2.5 inline-block rounded-lg bg-[#FAF7F3] px-2.5 py-1 text-[10.5px] font-semibold text-[#7D532D]">
                          {review.kostName}
                        </p>
                      )}

                      <p className="mt-2.5 text-[12.5px] leading-relaxed text-[#4A3F35] whitespace-pre-line break-words">
                        {review.comment}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
