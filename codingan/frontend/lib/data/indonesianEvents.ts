export interface SeatTier {
  id?: string;
  kategori: string;
  harga: number;
  kuota: number;
  terjual?: number;
  tersedia?: number;
  deskripsi?: string;
  benefits?: string[];
  warna?: string;
  sortOrder?: number;
}

export interface IndonesianEvent {
  id: string;
  namaEvent: string;
  lokasi: string;
  lokasiDetail?: string;
  tanggal: string;
  tanggalSelesai?: string;
  jamBuka?: string;
  jamTutup?: string;
  kapasitas: number;
  kategoriEvent: 'konser' | 'festival' | 'olahraga' | 'seminar' | 'exhibition' | 'theater' | 'lainnya' | 'workshop';
  seatingType: 'zone' | 'numbered' | 'general' | 'timed_entry';
  logoUrl: string;
  bannerUrl: string;
  deskripsi: string;
  syaratKetentuan: string;
  minAge?: number;
  maxTicketPerUser: number;
  organizer: {
    id?: string;
    nama: string;
    email?: string;
    verified?: boolean;
  };
  seats: SeatTier[];
  _count?: {
    tickets: number;
  };
}

export const EVENT_CATEGORIES = [
  { id: 'all', label: 'Semua Event', icon: 'Sparkles', count: 20 },
  { id: 'konser', label: 'Konser Musik', icon: 'Music', count: 3, color: 'from-violet-500/20 to-purple-500/10 text-violet-400 border-violet-500/30' },
  { id: 'festival', label: 'Festival Musik & Seni', icon: 'PartyPopper', count: 3, color: 'from-pink-500/20 to-rose-500/10 text-pink-400 border-pink-500/30' },
  { id: 'olahraga', label: 'Olahraga & Turnamen', icon: 'Trophy', count: 3, color: 'from-blue-500/20 to-cyan-500/10 text-blue-400 border-blue-500/30' },
  { id: 'seminar', label: 'Seminar & Tech', icon: 'Mic2', count: 2, color: 'from-emerald-500/20 to-teal-500/10 text-emerald-400 border-emerald-500/30' },
  { id: 'exhibition', label: 'Pameran & Expo', icon: 'Palette', count: 3, color: 'from-amber-500/20 to-orange-500/10 text-amber-400 border-amber-500/30' },
  { id: 'theater', label: 'Teater & Drama', icon: 'Film', count: 2, color: 'from-red-500/20 to-rose-500/10 text-red-400 border-red-500/30' },
  { id: 'lainnya', label: 'Stand-Up Comedy', icon: 'Laugh', count: 2, color: 'from-yellow-500/20 to-amber-500/10 text-yellow-400 border-yellow-500/30' },
  { id: 'workshop', label: 'Workshop & Kuliner', icon: 'Utensils', count: 2, color: 'from-teal-500/20 to-cyan-500/10 text-teal-400 border-teal-500/30' },
] as const;
