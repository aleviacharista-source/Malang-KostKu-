import React, { useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  MapPin,
  X,
} from 'lucide-react';
import { CORRIDOR_360_IMAGE, KostItem } from '../data/kostData';

interface VirtualTourModalProps {
  isOpen: boolean;
  onClose: () => void;
  kost?: KostItem | null;
  areaTitle?: string;
  onGoToDetail?: (kost: KostItem) => void;
}

export const VirtualTourModal: React.FC<VirtualTourModalProps> = ({
  isOpen,
  onClose,
  kost,
  areaTitle,
  onGoToDetail,
}) => {
  const [panPercent, setPanPercent] = useState(50);
  const [sceneIndex, setSceneIndex] = useState(0);

  if (!isOpen) return null;

  const scenes = [
    {
      label: 'Koridor & Akses Kamar',
      image: CORRIDOR_360_IMAGE,
      note: 'Pencahayaan alami & sirkulasi udara koridor utama',
    },
    {
      label: 'Interior Kamar Contoh',
      image:
        kost?.image || '/src/assets/images/kost_griya_brawijaya_1795676659292.jpg',
      note: 'Kondisi nyata perabotan standar siap huni',
    },
    {
      label: 'Lingkungan Sekitar',
      image: '/src/assets/images/malang_sigura_area_1795676660787.jpg',
      note: 'Akses jalan depan kost & kuliner terdekat',
    },
  ];

  const currentScene = scenes[sceneIndex];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl overflow-hidden rounded-3xl border border-[#EAE3DA] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="flex items-center justify-between border-b border-[#EFEAE2] px-6 py-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#16A34A]">
              <Compass className="h-3.5 w-3.5" />
              <span>TUR VIRTUAL 360° TERVERIFIKASI</span>
            </div>
            <h3 className="mt-0.5 text-lg font-bold text-[#241D17]">
              {kost ? kost.name : areaTitle || 'Akses Gang Kost Griya Brawijaya'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#EAE3DA] text-[#6A5F53] hover:bg-[#FAF7F3] hover:text-[#241D17]"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Interactive Panoramic Viewport */}
        <div className="relative h-[340px] sm:h-[420px] w-full overflow-hidden bg-[#1D1610]">
          <img
            src={currentScene.image}
            alt={currentScene.label}
            referrerPolicy="no-referrer"
            style={{
              objectPosition: `${panPercent}% center`,
            }}
            className="h-full w-full object-cover transition-[object-position] duration-300"
          />

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />

          {/* Top-left angle indicator */}
          <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-xs">
            <Camera className="h-3.5 w-3.5" />
            <span>
              {currentScene.label} • Sudut {Math.round((panPercent / 100) * 360)}°
            </span>
          </div>

          {/* Left / Right Pan Controls */}
          <button
            type="button"
            aria-label="Putar ke kiri"
            onClick={() => setPanPercent((p) => Math.max(0, p - 25))}
            className="absolute left-4 top-1/2 -translate-y-1/2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#241D17] shadow-lg transition hover:bg-white"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Putar ke kanan"
            onClick={() => setPanPercent((p) => Math.min(100, p + 25))}
            className="absolute right-4 top-1/2 -translate-y-1/2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#241D17] shadow-lg transition hover:bg-white"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {/* Bottom Caption & Pan Slider */}
          <div className="absolute bottom-4 left-4 right-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="text-white">
              <p className="text-xs text-white/80 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                <span>{currentScene.note}</span>
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 backdrop-blur-xs">
              <span className="text-[11px] text-white/85 whitespace-nowrap">
                Geser Sudut:
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={panPercent}
                onChange={(e) => setPanPercent(Number(e.target.value))}
                className="w-28 accent-[#CBAE91] cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Scene Tabs & Action Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FAF7F3] px-6 py-4">
          <div className="flex flex-wrap gap-2">
            {scenes.map((scene, idx) => (
              <button
                key={scene.label}
                type="button"
                onClick={() => {
                  setSceneIndex(idx);
                  setPanPercent(50);
                }}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  sceneIndex === idx
                    ? 'bg-[#512F10] text-white'
                    : 'border border-[#EAE3DA] bg-white text-[#6A5F53] hover:text-[#241D17]'
                }`}
              >
                {scene.label}
              </button>
            ))}
          </div>

          {kost && onGoToDetail && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onGoToDetail(kost);
              }}
              className="cursor-pointer rounded-xl bg-[#512F10] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#3B210A]"
            >
              Lihat Detail & Booking Kamar
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
