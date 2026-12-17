import React, { useState } from 'react';
import {
  Bell,
  BellRing,
  Car,
  Check,
  MapPin,
  RotateCw,
  Snowflake,
  Tv,
  Wifi,
  Bath,
  Utensils,
  BedDouble,
} from 'lucide-react';
import { KostItem, formatRupiah } from '../data/kostData';

interface KostCardProps {
  kost: KostItem;
  isWaitlisted: boolean;
  onSelectDetail: (kost: KostItem) => void;
  onOpen360: (kost: KostItem) => void;
  onToggleWaitlist: (kostId: string) => void;
}

function getFacilityIcon(facility: string) {
  const lower = facility.toLowerCase();
  if (lower.includes('ac')) return <Snowflake className="h-3 w-3" />;
  if (lower.includes('wifi')) return <Wifi className="h-3 w-3" />;
  if (lower.includes('km')) return <Bath className="h-3 w-3" />;
  if (lower.includes('parkir')) return <Car className="h-3 w-3" />;
  if (lower.includes('tv')) return <Tv className="h-3 w-3" />;
  if (lower.includes('dapur')) return <Utensils className="h-3 w-3" />;
  if (lower.includes('kasur')) return <BedDouble className="h-3 w-3" />;
  return <Check className="h-3 w-3" />;
}

export const KostCard: React.FC<KostCardProps> = ({
  kost,
  isWaitlisted,
  onSelectDetail,
  onOpen360,
  onToggleWaitlist,
}) => {
  const [imgError, setImgError] = useState(false);

  const statusStyles =
    kost.statusType === 'ready'
      ? 'bg-[#DCFCE7] text-[#15803D]'
      : kost.statusType === 'limited'
      ? 'bg-[#FEF3C7] text-[#B45309]'
      : 'bg-[#F3F4F6] text-[#4B5563]';

  const statusDot =
    kost.statusType === 'ready'
      ? 'bg-[#16A34A]'
      : kost.statusType === 'limited'
      ? 'bg-[#D97706]'
      : 'bg-[#6B7280]';

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#EAE3DA] bg-white shadow-[0_2px_10px_rgba(36,29,23,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(36,29,23,0.08)]">
      {/* Image Header */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFEAE2]">
        {!imgError ? (
          <img
            src={kost.image}
            alt={kost.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            onClick={() => onSelectDetail(kost)}
            className="h-full w-full cursor-pointer object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F2EDE6] to-[#E5DFD6] p-4 text-center">
            <span className="text-xs font-semibold text-[#512F10]">
              {kost.name}
            </span>
          </div>
        )}

        {/* Top Left Availability Pill */}
        <div
          className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold shadow-sm ${statusStyles}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${statusDot}`} />
          <span>{kost.statusBadge}</span>
        </div>

        {/* Top Right Type Pill */}
        <div className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-[#241D17] shadow-sm backdrop-blur-xs">
          {kost.typeBadge}
        </div>

        {/* Bottom Right 360 Quick Trigger */}
        {kost.has360 && (
          <button
            type="button"
            title="Lihat Tur 360°"
            onClick={(e) => {
              e.stopPropagation();
              onOpen360(kost);
            }}
            className="absolute bottom-3 right-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/95 text-[#512F10] shadow-md transition-transform hover:scale-105 hover:bg-[#512F10] hover:text-white"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4">
        {/* Distance Row */}
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#6A5F53]">
          <MapPin className="h-3 w-3 shrink-0 text-[#925D2F]" />
          <span className="truncate">{kost.distanceText}</span>
        </div>

        {/* Title & Address */}
        <h3
          onClick={() => onSelectDetail(kost)}
          className="mt-1.5 cursor-pointer text-[15px] font-bold leading-snug text-[#241D17] transition-colors group-hover:text-[#512F10]"
        >
          {kost.name}
        </h3>
        <p className="mt-0.5 truncate text-[12px] text-[#85786A]">
          {kost.address}
        </p>

        {/* Facility Chips */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {kost.facilities.slice(0, 4).map((fac) => (
            <span
              key={fac}
              className="inline-flex items-center gap-1 rounded-md border border-[#EFEAE2] bg-[#FAF7F3] px-2 py-1 text-[10.5px] font-medium text-[#5C5044]"
            >
              {getFacilityIcon(fac)}
              <span>{fac}</span>
            </span>
          ))}
        </div>

        {/* Divider & Price Footer */}
        <div className="mt-auto pt-4">
          <div className="flex items-end justify-between gap-2 border-t border-[#F3EEE7] pt-3">
            <div>
              <p className="text-[10.5px] font-medium text-[#85786A]">
                {kost.priceNote}
              </p>
              <p className="text-[16px] font-extrabold tracking-tight text-[#241D17] tabular-nums">
                {formatRupiah(kost.price)}
                <span className="text-[11px] font-medium text-[#85786A]">
                  /bln
                </span>
              </p>
            </div>

            {kost.statusType === 'full' ? (
              <button
                type="button"
                onClick={() => onToggleWaitlist(kost.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  isWaitlisted
                    ? 'bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]'
                    : 'bg-[#F3EEE7] text-[#512F10] hover:bg-[#E7DFD3]'
                }`}
              >
                {isWaitlisted ? (
                  <>
                    <BellRing className="h-3.5 w-3.5" />
                    <span>Terdaftar</span>
                  </>
                ) : (
                  <>
                    <Bell className="h-3.5 w-3.5" />
                    <span>Kabari Jika Kosong</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSelectDetail(kost)}
                className="cursor-pointer rounded-xl bg-[#512F10] px-4 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#3B210A] whitespace-nowrap"
              >
                Detail
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
