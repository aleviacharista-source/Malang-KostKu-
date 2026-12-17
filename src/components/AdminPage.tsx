import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Lock,
  LogOut,
  MessageSquareQuote,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import {
  ADMIN_ACCOUNT_ID,
  GooglePopupBlockedError,
  ReviewDoc,
  deleteReviewInDb,
  fetchAllReviews,
  isAdminAccount,
} from '../firebase';

interface AdminPageProps {
  user: User | null;
  authReady: boolean;
  onLoginWithGoogle: () => Promise<void>;
  onLogout: () => Promise<void>;
  onBackHome: () => void;
  onReviewDeleted: (reviewId: string) => void;
}

function formatReviewDate(review: ReviewDoc): string {
  if (!review.createdAt) return 'Baru saja';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(review.createdAt.toDate());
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

export const AdminPage: React.FC<AdminPageProps> = ({
  user,
  authReady,
  onLoginWithGoogle,
  onLogout,
  onBackHome,
  onReviewDeleted,
}) => {
  const isAllowed = isAdminAccount(user);
  const [reviews, setReviews] = useState<ReviewDoc[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [popupBlockedInIframe, setPopupBlockedInIframe] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadAllReviews = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchAllReviews();
      setReviews(data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal memuat daftar ulasan dari database.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authReady && isAllowed) {
      void loadAllReviews();
    } else {
      setReviews([]);
    }
  }, [authReady, isAllowed]);

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setPopupBlockedInIframe(false);
    setAuthLoading(true);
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
      setAuthLoading(false);
    }
  };

  const handleConfirmDelete = async (reviewId: string) => {
    setDeletingId(reviewId);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await deleteReviewInDb(reviewId);
      setReviews((prev) => prev.filter((item) => item.id !== reviewId));
      setConfirmDeleteId(null);
      onReviewDeleted(reviewId);
      setStatusMsg('Ulasan berhasil dihapus permanen.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal menghapus ulasan. Pastikan akun admin memiliki izin.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  const filteredReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return reviews;
    return reviews.filter(
      (r) =>
        r.nickname.toLowerCase().includes(q) ||
        r.comment.toLowerCase().includes(q) ||
        (r.kostName && r.kostName.toLowerCase().includes(q)) ||
        r.authorUid.toLowerCase().includes(q)
    );
  }, [reviews, searchQuery]);

  const avgRating =
    reviews.length > 0
      ? (
          reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        ).toFixed(1)
      : '0.0';

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FBFAF8] flex items-center justify-center px-4">
        <div className="rounded-3xl border border-[#EAE3DA] bg-white px-8 py-7 text-center shadow-xs">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#EAE3DA] border-t-[#512F10]" />
          <p className="mt-3 text-xs font-semibold text-[#6A5F53]">
            Memeriksa akses admin...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FBFAF8] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#EAE3DA] bg-white p-7 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F3EFE9] text-[#512F10]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-center text-lg font-extrabold text-[#241D17]">
            Akses Halaman Admin
          </h1>
          <p className="mt-1.5 text-center text-xs leading-relaxed text-[#6A5F53]">
            Halaman <span className="font-semibold text-[#241D17]">/admin</span> hanya dapat dibuka oleh akun{' '}
            <span className="font-bold text-[#512F10]">{ADMIN_ACCOUNT_ID}</span>.
          </p>

          {errorMsg && (
            <div className="mt-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C] space-y-2">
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

          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              disabled={authLoading}
              onClick={handleGoogleLogin}
              className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-[#512F10] px-4 py-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#3A2009] disabled:opacity-60"
            >
              <GoogleIcon />
              <span>
                {authLoading ? 'Memproses Login...' : 'Login dengan Google'}
              </span>
            </button>

            <button
              type="button"
              onClick={onBackHome}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#EAE3DA] bg-[#FAF7F3] px-4 py-2.5 text-xs font-bold text-[#241D17] transition-colors hover:bg-[#EFEAE2]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Kembali ke Beranda</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAllowed) {
    return (
      <div className="min-h-screen bg-[#FBFAF8] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#FECACA] bg-white p-7 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEF2F2] text-[#B91C1C]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-center text-lg font-extrabold text-[#241D17]">
            Akses Ditolak
          </h1>
          <p className="mt-1.5 text-center text-xs leading-relaxed text-[#6A5F53]">
            Akun Anda (<span className="font-semibold text-[#241D17]">{user.email || user.uid}</span>) tidak memiliki izin untuk membuka halaman admin. Hanya akun{' '}
            <span className="font-bold text-[#512F10]">{ADMIN_ACCOUNT_ID}</span> yang diizinkan.
          </p>

          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              onClick={async () => {
                await onLogout();
              }}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#512F10] px-4 py-3 text-xs font-bold text-white transition-colors hover:bg-[#3A2009]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar &amp; Login Akun Admin</span>
            </button>

            <button
              type="button"
              onClick={onBackHome}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#EAE3DA] bg-[#FAF7F3] px-4 py-2.5 text-xs font-bold text-[#241D17] transition-colors hover:bg-[#EFEAE2]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Kembali ke Beranda</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBFAF8] text-[#241D17]">
      <header className="border-b border-[#EAE3DA] bg-white">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#EAE3DA] bg-[#FAF7F3] px-3 py-1.5 text-xs font-bold text-[#241D17] hover:bg-[#EFEAE2]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Beranda</span>
            </button>
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
                <h1 className="text-base font-extrabold text-[#241D17]">
                  Admin Moderasi Ulasan KostKu
                </h1>
              </div>
              <p className="text-[11px] text-[#6A5F53]">
                Masuk sebagai {user.email || user.uid}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadAllReviews()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#EAE3DA] bg-white px-3.5 py-1.5 text-xs font-bold text-[#241D17] hover:bg-[#FAF7F3] disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              />
              <span>Muat Ulang</span>
            </button>

            <button
              type="button"
              onClick={() => void onLogout()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#EAE3DA] bg-[#FAF7F3] px-3.5 py-1.5 text-xs font-bold text-[#B91C1C] hover:bg-[#FEF2F2]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
        {/* Summary & Search */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-2xl border border-[#EAE3DA] bg-white px-4 py-3 shadow-2xs">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#85786A]">
                Total Ulasan
              </p>
              <p className="mt-0.5 text-xl font-extrabold text-[#241D17] tabular-nums">
                {reviews.length}
              </p>
            </div>
            <div className="rounded-2xl border border-[#EAE3DA] bg-white px-4 py-3 shadow-2xs">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#85786A]">
                Rata-rata Bintang
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-xl font-extrabold text-[#241D17] tabular-nums">
                <Star className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B]" />
                <span>{avgRating}</span>
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85786A]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, kost, atau isi komentar..."
              className="w-full rounded-2xl border border-[#EAE3DA] bg-white py-2.5 pl-10 pr-4 text-xs text-[#241D17] placeholder:text-[#85786A] focus:border-[#512F10] focus:outline-none"
            />
          </div>
        </div>

        {errorMsg && (
          <div className="mt-5 flex items-start gap-2 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs text-[#B91C1C]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {statusMsg && (
          <div className="mt-5 flex items-start gap-2 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-3.5 text-xs text-[#15803D]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        <div className="mt-6">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-2xl border border-[#EAE3DA] bg-white"
                />
              ))}
            </div>
          ) : filteredReviews.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#D8CFC3] bg-white p-12 text-center">
              <MessageSquareQuote className="mx-auto h-10 w-10 text-[#B89B7D]" />
              <h2 className="mt-3 text-sm font-bold text-[#241D17]">
                {searchQuery.trim()
                  ? 'Tidak Ada Ulasan yang Cocok'
                  : 'Belum Ada Ulasan'}
              </h2>
              <p className="mt-1 text-xs text-[#6A5F53]">
                {searchQuery.trim()
                  ? 'Coba kata kunci pencarian lain.'
                  : 'Semua ulasan yang masuk dari pengguna akan tampil di sini.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredReviews.map((review) => {
                const isConfirming = confirmDeleteId === review.id;
                const isDeleting = deletingId === review.id;
                return (
                  <article
                    key={review.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-[#EAE3DA] bg-white p-5 shadow-2xs sm:flex-row sm:items-start"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F3EFE9] text-xs font-extrabold text-[#512F10]">
                          {review.nickname.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-sm font-extrabold text-[#241D17]">
                          {review.nickname}
                        </span>
                        <div
                          className="flex items-center gap-0.5"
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
                        {review.kostName && (
                          <span className="rounded-lg bg-[#FAF7F3] px-2.5 py-0.5 text-[11px] font-semibold text-[#7D532D]">
                            {review.kostName}
                          </span>
                        )}
                        <span className="text-[11px] text-[#85786A]">
                          {formatReviewDate(review)}
                        </span>
                      </div>

                      <p className="mt-2.5 text-[13px] leading-relaxed text-[#4A3F35] whitespace-pre-line break-words">
                        {review.comment}
                      </p>

                      <p className="mt-2 text-[10.5px] text-[#85786A] font-mono break-all">
                        ID: {review.id} • UID Penulis: {review.authorUid}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {isConfirming ? (
                        <>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => void handleConfirmDelete(review.id)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#B91C1C] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#991B1B] disabled:opacity-60"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>
                              {isDeleting ? 'Menghapus...' : 'Yakin Hapus'}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                            className="cursor-pointer rounded-xl border border-[#EAE3DA] bg-[#FAF7F3] px-3 py-2 text-xs font-bold text-[#6A5F53] hover:bg-[#EFEAE2]"
                          >
                            Batal
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteId(review.id);
                            setStatusMsg(null);
                            setErrorMsg(null);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs font-bold text-[#B91C1C] transition-colors hover:bg-[#FEE2E2]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
