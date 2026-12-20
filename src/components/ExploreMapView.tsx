import React, { useMemo, useState } from 'react';
import {
  Compass,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  CAMPUSES,
  CampusCode,
  KostItem,
  KOST_LIST,
  KostType,
  UserPreferences,
  formatRupiah,
} from '../data/kostData';
import { KostCard } from './KostCard';

interface ExploreMapViewProps {
  preferences: UserPreferences;
  waitlistedIds: string[];
  onUpdatePreferences: (prefs: UserPreferences) => void;
  onSelectDetail: (kost: KostItem) => void;
  onOpen360: (kost: KostItem) => void;
  onToggleWaitlist: (kostId: string) => void;
}

export const ExploreMapView: React.FC<ExploreMapViewProps> = ({
  preferences,
  waitlistedIds,
  onUpdatePreferences,
  onSelectDetail,
  onOpen360,
  onToggleWaitlist,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [radiusMeters, setRadiusMeters] = useState<500 | 1000 | 2000>(1000);
  const [typeFilter, setTypeFilter] = useState<'Semua' | KostType>('Semua');
  const [highlightedId, setHighlightedId] = useState<string>(KOST_LIST[0].id);

  const filteredKosts = useMemo(() => {
    return KOST_LIST.filter((k) => {
      if (preferences.campus === 'Custom') {
        const customQ = (preferences.customCampus || '').trim().toLowerCase();
        if (customQ) {
          const matchesCustom =
            k.name.toLowerCase().includes(customQ) ||
            k.address.toLowerCase().includes(customQ) ||
            k.areaLabel.toLowerCase().includes(customQ) ||
            k.description.toLowerCase().includes(customQ);
          if (!matchesCustom) return false;
        }
      } else if (
        preferences.campus !== 'Semua' &&
        k.campus !== preferences.campus
      ) {
        return false;
      }
      if (typeFilter !== 'Semua' && k.type !== typeFilter) {
        return false;
      }
      if (k.price > preferences.maxBudget) {
        return false;
      }
      if (k.distanceMeters > radiusMeters) {
        return false;
      }
      if (preferences.quickReady && k.statusType === 'full') {
        return false;
      }
      if (preferences.quickAcWifi && !(k.hasAC && k.hasWifi)) {
        return false;
      }
      if (preferences.quickPrivateBath && !k.hasPrivateBath) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          k.name.toLowerCase().includes(q) ||
          k.address.toLowerCase().includes(q) ||
          k.areaLabel.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [preferences, typeFilter, radiusMeters, searchQuery]);

  const activeCampusObj =
    CAMPUSES.find((c) => c.code === preferences.campus) || CAMPUSES[0];

  const activeMapFocusLabel =
    preferences.campus === 'Custom'
      ? preferences.customCampus?.trim() || 'Lokasi Kampus Lainnya (Custom)'
      : preferences.campus === 'Semua'
      ? 'Semua Area Malang'
      : activeCampusObj.fullName;

  const highlightedKost =
    KOST_LIST.find((k) => k.id === highlightedId) ||
    filteredKosts[0] ||
    KOST_LIST[0];

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Header & Interactive Filter Controls */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#925D2F]">
            <Compass className="h-3.5 w-3.5" />
            <span>PETA INTERAKTIF &amp; RADIUS KAMPUS MALANG</span>
          </span>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#241D17] sm:text-3xl">
            Cari Kost &amp; Eksplorasi Peta Sekitar Kampus
          </h1>
          <p className="mt-1 text-sm text-[#6A5F53]">
            Filter berdasarkan radius jarak dari BINUS Malang, UB, UM, UIN, Polinema, atau ketik lokasi kampus custom.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#6A5F53]">Radius:</span>
          {([500, 1000, 2000] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRadiusMeters(r)}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                radiusMeters === r
                  ? 'bg-[#512F10] text-white'
                  : 'border border-[#EAE3DA] bg-white text-[#6A5F53] hover:text-[#241D17]'
              }`}
            >
              {r >= 1000 ? `${r / 1000} km` : `${r} m`}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="mt-6 space-y-3 rounded-2xl border border-[#EAE3DA] bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-center">
          <div className="relative lg:col-span-3">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85786A]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama kost, Araya, Suhat..."
              className="w-full rounded-xl border border-[#EAE3DA] bg-[#FAF7F3] py-2.5 pl-10 pr-4 text-sm text-[#241D17] placeholder:text-[#85786A] focus:border-[#512F10] focus:outline-none"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Pilih lokasi kampus"
              value={preferences.campus}
              onChange={(e) =>
                onUpdatePreferences({
                  ...preferences,
                  campus: e.target.value as CampusCode,
                })
              }
              className="w-full cursor-pointer rounded-xl border border-[#EAE3DA] bg-[#FAF7F3] px-3 py-2.5 text-xs font-semibold text-[#241D17] focus:border-[#512F10] focus:outline-none"
            >
              {CAMPUSES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
              <option value="Semua">Semua Area Malang</option>
              <option value="Custom">Lokasi Kampus Lainnya (Custom)</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 lg:col-span-3">
            {(['Semua', 'Putri', 'Putra', 'Campur'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`cursor-pointer rounded-full px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  typeFilter === t
                    ? 'bg-[#512F10] text-white'
                    : 'border border-[#EAE3DA] bg-[#FAF7F3] text-[#6A5F53] hover:text-[#241D17]'
                }`}
              >
                {t === 'Semua' ? 'Semua' : t}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 lg:col-span-3">
            <div className="flex-1 min-w-[130px]">
              <div className="flex justify-between text-[11px] font-semibold text-[#6A5F53]">
                <span>Maks Budget</span>
                <span className="text-[#512F10] tabular-nums">
                  {formatRupiah(preferences.maxBudget)}
                </span>
              </div>
              <input
                type="range"
                min={1000000}
                max={4500000}
                step={100000}
                value={preferences.maxBudget}
                onChange={(e) =>
                  onUpdatePreferences({
                    ...preferences,
                    maxBudget: Number(e.target.value),
                  })
                }
                className="kostku-slider mt-1.5 w-full bg-[#E5DFD6]"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setTypeFilter('Semua');
                setRadiusMeters(2000);
                onUpdatePreferences({
                  campus: 'Semua',
                  customCampus: '',
                  kostType: 'Putri',
                  maxBudget: 3500000,
                  quickReady: false,
                  quickAcWifi: false,
                  quickPrivateBath: false,
                });
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#EAE3DA] px-3 py-2 text-xs font-semibold text-[#6A5F53] hover:bg-[#FAF7F3]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {preferences.campus === 'Custom' && (
          <div className="flex flex-col gap-2 border-t border-[#EFEAE2] pt-3 sm:flex-row sm:items-center">
            <label
              htmlFor="explore-custom-campus"
              className="shrink-0 text-xs font-bold text-[#512F10]"
            >
              Lokasi Kampus Custom:
            </label>
            <div className="relative flex-1">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#925D2F]" />
              <input
                id="explore-custom-campus"
                type="text"
                maxLength={100}
                value={preferences.customCampus || ''}
                onChange={(e) =>
                  onUpdatePreferences({
                    ...preferences,
                    campus: 'Custom',
                    customCampus: e.target.value,
                  })
                }
                placeholder="Contoh: UMM, ITN, Universitas Ma Chung, Blimbing..."
                className="w-full rounded-xl border border-[#D8CFC3] bg-[#FAF7F3] py-2 pl-9 pr-3 text-xs font-medium text-[#241D17] placeholder:text-[#85786A] focus:border-[#512F10] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Main Split: Left List + Right Interactive Campus Radius Map */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between text-xs text-[#6A5F53]">
            <span>
              Menampilkan{' '}
              <strong className="text-[#241D17] tabular-nums">
                {filteredKosts.length}
              </strong>{' '}
              kost terverifikasi dalam radius{' '}
              {radiusMeters >= 1000 ? `${radiusMeters / 1000} km` : `${radiusMeters} m`}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-[#16A34A]">
              <Sparkles className="h-3.5 w-3.5" />
              Status kamar real-time
            </span>
          </div>

          {filteredKosts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D5C9BA] bg-white p-10 text-center">
              <p className="text-sm font-bold text-[#241D17]">
                Belum ada kost yang sesuai filter saat ini
              </p>
              <p className="mt-1 text-xs text-[#6A5F53]">
                Coba perbesar radius jarak kampus menjadi 2 km atau naikkan batas budget bulanan.
              </p>
              <button
                type="button"
                onClick={() => {
                  setRadiusMeters(2000);
                  setTypeFilter('Semua');
                  onUpdatePreferences({
                    ...preferences,
                    campus: 'Semua',
                    maxBudget: 3500000,
                    quickReady: false,
                    quickAcWifi: false,
                    quickPrivateBath: false,
                  });
                }}
                className="mt-4 cursor-pointer rounded-xl bg-[#512F10] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3B210A]"
              >
                Tampilkan Semua Kost Malang
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {filteredKosts.map((kost) => (
                <div
                  key={kost.id}
                  onMouseEnter={() => setHighlightedId(kost.id)}
                  className={`rounded-2xl transition-all ${
                    highlightedKost?.id === kost.id
                      ? 'ring-2 ring-[#512F10]/25'
                      : ''
                  }`}
                >
                  <KostCard
                    kost={kost}
                    isWaitlisted={waitlistedIds.includes(kost.id)}
                    onSelectDetail={onSelectDetail}
                    onOpen360={onOpen360}
                    onToggleWaitlist={onToggleWaitlist}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Interactive Campus Map Panel */}
        <div className="lg:col-span-5">
          <div className="sticky top-28 overflow-hidden rounded-3xl border border-[#EAE3DA] bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFEAE2] px-5 py-3.5">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#241D17]">
                  Peta Radius Kampus Malang
                </p>
                <p className="truncate text-[11px] text-[#6A5F53]">
                  Titik fokus: {activeMapFocusLabel}
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                {CAMPUSES.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() =>
                      onUpdatePreferences({ ...preferences, campus: c.code })
                    }
                    className={`cursor-pointer rounded-lg px-2 py-1 text-[10px] font-bold transition-colors ${
                      preferences.campus === c.code
                        ? 'bg-[#512F10] text-white'
                        : 'bg-[#FAF7F3] text-[#6A5F53] hover:text-[#241D17]'
                    }`}
                  >
                    {c.code}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Stylized Map Canvas */}
            <div className="relative h-[380px] w-full overflow-hidden bg-[#DCE8D5]">
              {/* Subtle Street Grid Lines */}
              <svg
                viewBox="0 0 400 380"
                className="absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <rect width="400" height="380" fill="#E6EFE0" />
                <path
                  d="M0 120 Q 180 95, 400 140 M0 230 Q 210 250, 400 205 M120 0 Q 135 190, 110 380 M265 0 Q 245 190, 290 380"
                  stroke="#FFFFFF"
                  strokeWidth="8"
                  fill="none"
                  opacity="0.85"
                />
                <path
                  d="M40 40 L360 340 M350 30 L50 350"
                  stroke="#F7F4EE"
                  strokeWidth="4"
                  fill="none"
                  opacity="0.7"
                />
                {/* Green campus zones */}
                <rect x="145" y="135" width="90" height="70" rx="14" fill="#CBE1C2" />
                <rect x="70" y="95" width="60" height="50" rx="12" fill="#D2E6CA" />
                <rect x="190" y="220" width="75" height="55" rx="12" fill="#D2E6CA" />
              </svg>

              {/* Radius Circle centered on active campus */}
              <div
                style={{
                  left: `${activeCampusObj.pos.x}%`,
                  top: `${activeCampusObj.pos.y}%`,
                  width:
                    radiusMeters === 500
                      ? '130px'
                      : radiusMeters === 1000
                      ? '210px'
                      : '310px',
                  height:
                    radiusMeters === 500
                      ? '130px'
                      : radiusMeters === 1000
                      ? '210px'
                      : '310px',
                }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-[#512F10]/45 bg-[#512F10]/8 transition-all duration-300"
              />

              {/* Campus Pins */}
              {CAMPUSES.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() =>
                    onUpdatePreferences({ ...preferences, campus: c.code })
                  }
                  style={{ left: `${c.pos.x}%`, top: `${c.pos.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full px-2.5 py-1 text-[10px] font-bold shadow-md transition-transform hover:scale-105 ${
                    preferences.campus === c.code
                      ? 'bg-[#241D17] text-white ring-4 ring-white/80 z-20'
                      : 'bg-white text-[#512F10] border border-[#EAE3DA] z-10'
                  }`}
                >
                  {c.code}
                </button>
              ))}

              {/* Kost Price Pins */}
              {KOST_LIST.map((kost) => {
                const isSelected = highlightedKost?.id === kost.id;
                const priceShort = `${(kost.price / 1000000).toFixed(1)}jt`;
                return (
                  <button
                    key={kost.id}
                    type="button"
                    onClick={() => setHighlightedId(kost.id)}
                    style={{ left: `${kost.mapPos.x}%`, top: `${kost.mapPos.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold shadow-md transition-all tabular-nums ${
                      isSelected
                        ? 'z-30 scale-110 bg-[#512F10] text-white ring-2 ring-white'
                        : 'z-20 bg-white text-[#241D17] border border-[#D5C9BA] hover:bg-[#FAF7F3]'
                    }`}
                  >
                    {priceShort}
                  </button>
                );
              })}
            </div>

            {/* Selected Kost Quick Preview Card */}
            {highlightedKost && (
              <div className="border-t border-[#EFEAE2] bg-[#FAF7F3] p-4">
                <div className="flex items-center gap-3.5">
                  <img
                    src={highlightedKost.image}
                    alt={highlightedKost.name}
                    referrerPolicy="no-referrer"
                    className="h-16 w-20 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1 text-[11px] font-medium text-[#925D2F]">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{highlightedKost.distanceText}</span>
                    </div>
                    <h4 className="truncate text-sm font-bold text-[#241D17]">
                      {highlightedKost.name}
                    </h4>
                    <p className="text-xs font-extrabold text-[#512F10] tabular-nums">
                      {formatRupiah(highlightedKost.price)}
                      <span className="font-normal text-[#6A5F53]">/bln</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectDetail(highlightedKost)}
                    className="cursor-pointer rounded-xl bg-[#512F10] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#3B210A] whitespace-nowrap"
                  >
                    Lihat Detail
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
