export type KostType = 'Putri' | 'Putra' | 'Campur';

export type CampusCode =
  | 'Semua'
  | 'BINUS'
  | 'UB'
  | 'UM'
  | 'UIN'
  | 'Polinema'
  | 'Custom';

export type NavTab =
  | 'beranda'
  | 'cari-peta'
  | 'detail'
  | 'booking'
  | 'profil';

export interface KostItem {
  id: string;
  name: string;
  address: string;
  areaLabel: string;
  campus: Exclude<CampusCode, 'Semua' | 'Custom'>;
  distanceText: string;
  distanceMeters: number;
  type: KostType;
  typeBadge: string;
  statusType: 'ready' | 'limited' | 'full';
  statusBadge: string;
  roomsLeft: number;
  price: number;
  priceNote: string;
  image: string;
  facilities: string[];
  hasAC: boolean;
  hasWifi: boolean;
  hasPrivateBath: boolean;
  has360: boolean;
  rating: number;
  reviewCount: number;
  description: string;
  roomSize: string;
  deposit: number;
  electricityNote: string;
  waterNote: string;
  minStayMonths: number;
  paymentTerms: string;
  mapPos: { x: number; y: number };
  rules: string[];
}

export interface MalangAreaHighlight {
  id: string;
  kicker: string;
  title: string;
  description: string;
  activeCount: number;
  image: string;
  campus: Exclude<CampusCode, 'Semua' | 'Custom'>;
  tourTitle: string;
  tourSubtitle: string;
  updatedText: string;
}

export interface UserPreferences {
  campus: CampusCode;
  customCampus?: string;
  kostType: KostType;
  maxBudget: number;
  quickReady: boolean;
  quickAcWifi: boolean;
  quickPrivateBath: boolean;
}

export const CORRIDOR_360_IMAGE =
  '/src/assets/images/kost_corridor_360_1795676658484.jpg';

export const USER_AVATAR_IMAGE =
  '/src/assets/images/avatar_nadia_1795676662730.jpg';

export const KOST_LIST: KostItem[] = [
  {
    id: 'araya-living-binus',
    name: 'Araya Living BINUS',
    address: 'Jl. Araya Mansion No. 12, Tirtomoyo, Pakis',
    areaLabel: 'Araya • Dekat BINUS Malang',
    campus: 'BINUS',
    distanceText: '350m dari Kampus BINUS Malang',
    distanceMeters: 350,
    type: 'Campur',
    typeBadge: 'Campur • Dekat BINUS',
    statusType: 'ready',
    statusBadge: 'Ready • Sisa 3 Kamar',
    roomsLeft: 3,
    price: 1850000,
    priceNote: 'Mulai dari',
    image: '/src/assets/images/kost_mansion_cengger_1795676660593.jpg',
    facilities: ['AC', 'KM Dalam', 'WiFi 100M', 'Meja Kerja'],
    hasAC: true,
    hasWifi: true,
    hasPrivateBath: true,
    has360: true,
    rating: 4.9,
    reviewCount: 38,
    description:
      'Kost modern di kawasan Araya yang sangat dekat dengan Kampus BINUS @Malang. Didesain nyaman untuk mahasiswa dengan meja belajar luas, koneksi internet stabil, keamanan CCTV 24 jam, dan akses cepat ke Plaza Araya.',
    roomSize: '3.5 x 4.5 m',
    deposit: 500000,
    electricityNote: 'Token prabayar pribadi per kamar',
    waterNote: 'Sudah termasuk air bersih & kebersihan mingguan',
    minStayMonths: 3,
    paymentTerms: 'Wajib minimal pembayaran 3 bulan pertama di awal (+ deposit keamanan yang dikembalikan saat check-out).',
    mapPos: { x: 80, y: 24 },
    rules: [
      'Akses kartu pintar penghuni 24 jam penuh',
      'Tamu hanya diperbolehkan di lounge bersama hingga pukul 21.30 WIB',
      'Parkir motor dalam gerbang beratap & CCTV aktif',
    ],
  },
  {
    id: 'griya-brawijaya-suhat',
    name: 'Griya Brawijaya Suhat',
    address: 'Jl. Bunga Coklat, Suhat, Lowokwaru',
    areaLabel: 'Suhat • Lowokwaru',
    campus: 'UB',
    distanceText: '200m dari Gerbang UB',
    distanceMeters: 200,
    type: 'Putri',
    typeBadge: 'Kost Putri',
    statusType: 'ready',
    statusBadge: 'Ready • Sisa 2 Kamar',
    roomsLeft: 2,
    price: 1650000,
    priceNote: 'Mulai dari',
    image: '/src/assets/images/kost_griya_brawijaya_1795676659292.jpg',
    facilities: ['AC', 'KM Dalam', 'WiFi 100M', 'Parkir'],
    hasAC: true,
    hasWifi: true,
    hasPrivateBath: true,
    has360: true,
    rating: 4.9,
    reviewCount: 42,
    description:
      'Kost putri eksklusif dengan pencahayaan alami yang tenang, hanya 3 menit jalan kaki menuju Gerbang Veteran Universitas Brawijaya. Lingkungan bersih, aman dengan akses smart-lock 24 jam, dan dapur bersama yang terawat.',
    roomSize: '3.5 x 4 m',
    deposit: 0,
    electricityNote: 'Token pribadi per kamar (estimasi Rp 80rb–120rb/bln)',
    waterNote: 'Sudah termasuk biaya air PDAM & kebersihan',
    minStayMonths: 3,
    paymentTerms: 'Wajib minimal pembayaran 3 bulan pertama di awal saat check-in.',
    mapPos: { x: 48, y: 42 },
    rules: [
      'Akses gerbang 24 jam dengan kartu pintar penghuni',
      'Tamu lawan jenis hanya di ruang tamu hingga pukul 21.00 WIB',
      'Gratis parkir motor beratap & CCTV aktif 24 jam',
    ],
  },
  {
    id: 'de-pine-sigura',
    name: 'De Pine Sigura Kost',
    address: 'Jl. Sigura-gura Barat No. 17',
    areaLabel: 'Sigura-gura • Lowokwaru',
    campus: 'UB',
    distanceText: 'Dekat FEB & Kampus UB',
    distanceMeters: 450,
    type: 'Putra',
    typeBadge: 'Kost Putra',
    statusType: 'limited',
    statusBadge: 'Ready • Sisa 1 Kamar',
    roomsLeft: 1,
    price: 1400000,
    priceNote: 'Mulai dari',
    image: '/src/assets/images/kost_depine_sigura_1795676659658.jpg',
    facilities: ['WiFi', 'Cuci/Jemur', 'Meja Kerja', 'Parkir'],
    hasAC: false,
    hasWifi: true,
    hasPrivateBath: false,
    has360: true,
    rating: 4.8,
    reviewCount: 31,
    description:
      'Kost putra bernuansa kayu hangat di koridor kuliner Sigura-gura. Dekat dengan Fakultas Ekonomi & Bisnis UB serta banyak pilihan kafe belajar 24 jam.',
    roomSize: '3 x 3.5 m',
    deposit: 0,
    electricityNote: 'Sudah termasuk listrik pemakaian wajar',
    waterNote: 'Air bersih lancar 24 jam + water heater bersama',
    minStayMonths: 1,
    paymentTerms: 'Pembayaran fleksibel, minimal 1 bulan di awal tanpa deposit.',
    mapPos: { x: 32, y: 54 },
    rules: [
      'Bebas jam malam dengan kunci gerbang masing-masing',
      'Dilarang merokok di dalam kamar (tersedia area balkon)',
      'Pembersihan koridor & area bersama rutin 3x seminggu',
    ],
  },
  {
    id: 'omah-cantik-dinoyo',
    name: 'Omah Cantik Dinoyo',
    address: 'Jl. MT Haryono Gg 9, Lowokwaru',
    areaLabel: 'Dinoyo • MT Haryono',
    campus: 'UIN',
    distanceText: 'Dekat Kampus UIN & Dinoyo',
    distanceMeters: 350,
    type: 'Putri',
    typeBadge: 'Kost Putri',
    statusType: 'full',
    statusBadge: 'Penuh (28 Okt Tersedia)',
    roomsLeft: 0,
    price: 1350000,
    priceNote: 'Tersedia Bulan Depan',
    image: '/src/assets/images/kost_omah_dinoyo_1795676659497.jpg',
    facilities: ['AC', 'KM Dalam', 'Dapur', 'Kasur'],
    hasAC: true,
    hasWifi: true,
    hasPrivateBath: true,
    has360: true,
    rating: 4.9,
    reviewCount: 57,
    description:
      'Hunian nyaman bergaya minimalis cerah di gang tenang kawasan Dinoyo. Sangat strategis bagi mahasiswi UIN Malang dan Universitas Brawijaya dengan akses mudah ke pusat perbelanjaan Dinoyo.',
    roomSize: '3 x 4 m',
    deposit: 0,
    electricityNote: 'Token mandiri per kamar',
    waterNote: 'Sudah termasuk iuran air & sampah bulanan',
    minStayMonths: 3,
    paymentTerms: 'Wajib minimal pembayaran 3 bulan pertama di awal sewa.',
    mapPos: { x: 24, y: 31 },
    rules: [
      'Khusus mahasiswi / karyawati muslimah atau umum yang tertib',
      'Jam tenang mulai pukul 22.30 WIB',
      'Tersedia kulkas bersama & dispenser air minum gratis',
    ],
  },
  {
    id: 'mansion-cengger-ayam',
    name: 'Mansion Cengger Ayam',
    address: 'Jl. Cengger Ayam I No. 28, Malang',
    areaLabel: 'Cengger Ayam • Suhat',
    campus: 'Polinema',
    distanceText: 'Area Pusat Kuliner & Cafe',
    distanceMeters: 650,
    type: 'Campur',
    typeBadge: 'Campur • Eksklusif',
    statusType: 'ready',
    statusBadge: 'Ready • Akses 24 Jam',
    roomsLeft: 4,
    price: 2200000,
    priceNote: 'Mulai dari',
    image: '/src/assets/images/kost_mansion_cengger_1795676660593.jpg',
    facilities: ['Smart TV', 'AC', 'KM Dalam', 'Parkir'],
    hasAC: true,
    hasWifi: true,
    hasPrivateBath: true,
    has360: true,
    rating: 4.9,
    reviewCount: 64,
    description:
      'Kost eksklusif rasa studio hotel di jantung kawasan kuliner Cengger Ayam. Dilengkapi Smart TV, AC inverter, kamar mandi dalam water heater, serta area parkir mobil dan motor yang luas.',
    roomSize: '4 x 5 m',
    deposit: 500000,
    electricityNote: 'Token prabayar 1300VA per unit kamar',
    waterNote: 'Gratis air panas/dingin & housekeeping 1x seminggu',
    minStayMonths: 3,
    paymentTerms: 'Wajib minimal pembayaran 3 bulan pertama di awal (+ deposit keamanan).',
    mapPos: { x: 70, y: 29 },
    rules: [
      'Akses fingerprint 24 jam penuh',
      'Tersedia area parkir mobil terbatas (konfirmasi saat booking)',
      'Dilarang membawa hewan peliharaan',
    ],
  },
  {
    id: 'paviliun-veteran-um',
    name: 'Paviliun Veteran Asri',
    address: 'Jl. Surabaya No. 14, Klojen, Malang',
    areaLabel: 'Jl. Surabaya • Dekat UM',
    campus: 'UM',
    distanceText: '300m dari Gerbang UM',
    distanceMeters: 300,
    type: 'Putri',
    typeBadge: 'Kost Putri',
    statusType: 'ready',
    statusBadge: 'Ready • Sisa 3 Kamar',
    roomsLeft: 3,
    price: 1550000,
    priceNote: 'Mulai dari',
    image: '/src/assets/images/kost_griya_brawijaya_1795676659292.jpg',
    facilities: ['AC', 'KM Dalam', 'WiFi 100M', 'Dapur'],
    hasAC: true,
    hasWifi: true,
    hasPrivateBath: true,
    has360: true,
    rating: 4.8,
    reviewCount: 28,
    description:
      'Berada tepat di kawasan rindang Jalan Surabaya, selangkah menuju Universitas Negeri Malang dan Malang Town Square.',
    roomSize: '3.5 x 3.5 m',
    deposit: 0,
    electricityNote: 'Sudah termasuk listrik dasar, tambahan AC via meteran',
    waterNote: 'Gratis air PDAM & WiFi fiber',
    minStayMonths: 1,
    paymentTerms: 'Minimal pembayaran 1 bulan pertama di awal, tersedia opsi 3 & 6 bulan.',
    mapPos: { x: 56, y: 69 },
    rules: [
      'Khusus mahasiswi aktif',
      'Keamanan penjaga kost 24 jam',
      'Parkir sepeda motor di dalam gerbang',
    ],
  },
  {
    id: 'karsa-residence-polinema',
    name: 'Karsa Residence Soekarno Hatta',
    address: 'Jl. Semanggi Barat No. 8, Lowokwaru',
    areaLabel: 'Semanggi • Polinema',
    campus: 'Polinema',
    distanceText: '400m dari Polinema',
    distanceMeters: 400,
    type: 'Putra',
    typeBadge: 'Kost Putra',
    statusType: 'ready',
    statusBadge: 'Ready • Sisa 2 Kamar',
    roomsLeft: 2,
    price: 1750000,
    priceNote: 'Mulai dari',
    image: '/src/assets/images/kost_depine_sigura_1795676659658.jpg',
    facilities: ['AC', 'KM Dalam', 'WiFi 100M', 'Parkir'],
    hasAC: true,
    hasWifi: true,
    hasPrivateBath: true,
    has360: true,
    rating: 4.7,
    reviewCount: 19,
    description:
      'Kost putra modern dengan ruang komunal luas untuk kerja kelompok, hanya 4 menit jalan kaki ke kampus Polinema dan UB sisi utara.',
    roomSize: '3.2 x 4 m',
    deposit: 0,
    electricityNote: 'Token masing-masing kamar',
    waterNote: 'Sudah termasuk biaya air & sampah',
    minStayMonths: 6,
    paymentTerms: 'Khusus kontrak semester: minimal pembayaran 6 bulan pertama di awal.',
    mapPos: { x: 64, y: 47 },
    rules: [
      'Akses kunci gerbang pribadi 24 jam',
      'Ruang tamu dan pantry tersedia di lantai 1',
      'Bebas biaya parkir motor',
    ],
  },
];

export const AREA_HIGHLIGHTS: MalangAreaHighlight[] = [
  {
    id: 'sigura',
    kicker: 'SIGURA-GURA • 3 MENIT KE UB',
    title: 'Kawasan Kuliner Sigura',
    description:
      'Suasana tenang, akses mudah ke minimarket & kafe 24 jam.',
    activeCount: 48,
    image: '/src/assets/images/malang_sigura_area_1795676660787.jpg',
    campus: 'UB',
    tourTitle: 'Akses Gang Kost Griya Brawijaya',
    tourSubtitle: 'KOST PUTRI • KAWASAN BRAWIJAYA',
    updatedText: 'Update Terakhir: Kemarin',
  },
  {
    id: 'gajayana',
    kicker: 'DINOYO • 4 MENIT KE UIN/UB',
    title: 'Jalan Gajayana & MT Haryono',
    description:
      'Dekat rute angkot, warung makan, dan fotokopian.',
    activeCount: 64,
    image: '/src/assets/images/malang_gajayana_area_1795676662599.jpg',
    campus: 'UIN',
    tourTitle: 'Koridor Hunian Dinoyo & Gajayana',
    tourSubtitle: 'KOST PUTRI & CAMPUR • KAWASAN UIN/UB',
    updatedText: 'Update Terakhir: 2 Hari Lalu',
  },
  {
    id: 'stasiun',
    kicker: 'KLOJEN / STASIUN • PUSAT KOTA',
    title: 'Pusat Kota & Stasiun',
    description:
      'Akses cepat ke Stasiun Kota Baru dan coworking space.',
    activeCount: 29,
    image: '/src/assets/images/malang_stasiun_area_1795676662243.jpg',
    campus: 'UM',
    tourTitle: 'Lingkungan Sekitar Stasiun & UM',
    tourSubtitle: 'KOST EKSKLUSIF • KAWASAN KLOJEN',
    updatedText: 'Update Terakhir: Hari Ini',
  },
];

export const CAMPUSES = [
  { code: 'BINUS' as const, label: 'BINUS Malang', fullName: 'BINUS University @Malang', pos: { x: 80, y: 24 } },
  { code: 'UB' as const, label: 'UB (Brawijaya)', fullName: 'Universitas Brawijaya', pos: { x: 46, y: 46 } },
  { code: 'UM' as const, label: 'UM (Negeri Malang)', fullName: 'Universitas Negeri Malang', pos: { x: 54, y: 66 } },
  { code: 'UIN' as const, label: 'UIN Maulana Malik', fullName: 'UIN Maulana Malik Ibrahim', pos: { x: 26, y: 34 } },
  { code: 'Polinema' as const, label: 'Polinema', fullName: 'Politeknik Negeri Malang', pos: { x: 67, y: 40 } },
];

export function formatRupiah(amount: number): string {
  return 'Rp ' + amount.toLocaleString('id-ID');
}
