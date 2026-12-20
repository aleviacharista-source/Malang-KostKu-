import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  CAMPUSES,
  CampusCode,
  KostType,
  UserPreferences,
  formatRupiah,
} from '../data/kostData';

interface PreferenceModalProps {
  isOpen: boolean;
  isOnboarding?: boolean;
  userName?: string;
  preferences: UserPreferences;
  onClose: () => void;
  onSave: (updated: UserPreferences) => Promise<void> | void;
}

export const PreferenceModal: React.FC<PreferenceModalProps> = ({
  isOpen,
  isOnboarding = false,
  userName,
  preferences,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<UserPreferences>(preferences);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDraft(preferences);
    }
  }, [isOpen, preferences]);

  if (!isOpen) return null;

  const campusOptions: { code: CampusCode; label: string }[] = [
    ...CAMPUSES.map((c) => ({ code: c.code, label: c.label })),
    { code: 'Semua', label: 'Semua Area Malang' },
    { code: 'Custom', label: 'Lokasi Kampus Lainnya (Custom)' },
  ];

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(draft);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={isOnboarding ? undefined : onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-[#EAE3DA] bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#EFEAE2] pb-3">
          <div>
            <h3 className="text-base font-bold text-[#241D17]">
              {isOnboarding
                ? `Lengkapi Preferensi Kost${userName ? `, ${userName}` : ''}`
                : `Preferensi Pencarian${userName ? ` ${userName}` : ''}`}
            </h3>
            <p className="text-xs text-[#6A5F53]">
              {isOnboarding
                ? 'Atur preferensi pencarian Anda agar rekomendasi kost di Malang lebih akurat.'
                : 'Sesuaikan rekomendasi kamar harian di Malang'}
            </p>
          </div>
          {!isOnboarding && (
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#6A5F53] hover:bg-[#FAF7F3]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mt-5 space-y-5">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#6A5F53]">
              Area Kampus Tujuan
            </label>
            <select
              value={draft.campus}
              onChange={(e) =>
                setDraft({ ...draft, campus: e.target.value as CampusCode })
              }
              className="mt-2 w-full rounded-xl border border-[#EAE3DA] bg-[#FAF7F3] px-3.5 py-2.5 text-sm font-medium text-[#241D17] focus:border-[#512F10] focus:outline-none"
            >
              {campusOptions.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>

            {draft.campus === 'Custom' && (
              <input
                type="text"
                maxLength={100}
                value={draft.customCampus || ''}
                onChange={(e) =>
                  setDraft({ ...draft, customCampus: e.target.value })
                }
                placeholder="Ketik nama kampus (cth: UMM, ITN, Ma Chung)..."
                className="mt-2 w-full rounded-xl border border-[#D8CFC3] bg-white px-3.5 py-2 text-xs font-medium text-[#241D17] placeholder:text-[#85786A] focus:border-[#512F10] focus:outline-none"
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#6A5F53]">
              Tipe Kost
            </label>
            <div className="mt-2 grid grid-cols-3 gap-2 rounded-xl bg-[#FAF7F3] p-1 border border-[#EFEAE2]">
              {(['Putri', 'Putra', 'Campur'] as KostType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setDraft({ ...draft, kostType: type })}
                  className={`cursor-pointer rounded-lg py-2 text-xs font-semibold transition-colors ${
                    draft.kostType === type
                      ? 'bg-[#512F10] text-white shadow-xs'
                      : 'text-[#6A5F53] hover:text-[#241D17]'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-[#6A5F53]">
                Budget Maksimal / Bulan
              </label>
              <span className="text-sm font-bold text-[#512F10] tabular-nums">
                {formatRupiah(draft.maxBudget)}
              </span>
            </div>
            <input
              type="range"
              min={600000}
              max={4500000}
              step={100000}
              value={draft.maxBudget}
              onChange={(e) =>
                setDraft({ ...draft, maxBudget: Number(e.target.value) })
              }
              className="kostku-slider mt-3 w-full bg-[#E5DFD6]"
            />
            <div className="mt-1.5 flex justify-between text-[11px] text-[#85786A] tabular-nums">
              <span>Rp 600 rb</span>
              <span>Rp 4.5 jt+</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#6A5F53]">
              Prioritas Fasilitas
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  setDraft({ ...draft, quickReady: !draft.quickReady })
                }
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  draft.quickReady
                    ? 'border-[#16A34A] bg-[#DCFCE7] text-[#15803D]'
                    : 'border-[#EAE3DA] bg-[#FAF7F3] text-[#5C5044]'
                }`}
              >
                Ready Siap Huni
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft({ ...draft, quickAcWifi: !draft.quickAcWifi })
                }
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  draft.quickAcWifi
                    ? 'border-[#512F10] bg-[#512F10] text-white'
                    : 'border-[#EAE3DA] bg-[#FAF7F3] text-[#5C5044]'
                }`}
              >
                AC &amp; WiFi Cepat
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    quickPrivateBath: !draft.quickPrivateBath,
                  })
                }
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  draft.quickPrivateBath
                    ? 'border-[#512F10] bg-[#512F10] text-white'
                    : 'border-[#EAE3DA] bg-[#FAF7F3] text-[#5C5044]'
                }`}
              >
                KM Dalam
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[#EFEAE2] pt-4">
          {!isOnboarding && (
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-[#EAE3DA] px-4 py-2 text-xs font-semibold text-[#6A5F53] hover:bg-[#FAF7F3]"
            >
              Batal
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="cursor-pointer rounded-xl bg-[#512F10] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3B210A] disabled:opacity-60"
          >
            {saving
              ? 'Menyimpan...'
              : isOnboarding
              ? 'Simpan & Lanjutkan'
              : 'Terapkan Preferensi'}
          </button>
        </div>
      </div>
    </div>
  );
};
