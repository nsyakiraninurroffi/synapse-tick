/** Pemformat bersama untuk kartu dan baris event. */

export const CATEGORY_LABEL: Record<string, string> = {
  konser: 'Konser',
  festival: 'Festival',
  olahraga: 'Olahraga',
  seminar: 'Seminar',
  exhibition: 'Pameran',
  theater: 'Teater',
  lainnya: 'Stand-up comedy',
  workshop: 'Workshop',
};

const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export interface EventSummary {
  hari: string;
  tanggal: number;
  bulan: string;
  tahun: number;
  hargaMulai: number;
  terjual: number | null;
  kapasitas: number;
  hampirHabis: boolean;
  seated: boolean;
}

export function summarizeEvent(ev: any): EventSummary {
  const d = new Date(ev.tanggal);
  const seats: any[] = Array.isArray(ev.seats) ? ev.seats : [];
  const prices = seats.map((s) => Number(s.harga)).filter((n) => Number.isFinite(n));
  const kapasitas = seats.reduce((a, s) => a + Number(s.kuota || 0), 0);
  const terjualSeat = seats.reduce((a, s) => a + Number(s.terisi || 0), 0);
  const terjual = typeof ev._count?.tickets === 'number' ? ev._count.tickets : (terjualSeat > 0 ? terjualSeat : null);
  // Hanya dari data penjualan nyata: tidak pernah mengarang rasa mendesak.
  const hampirHabis = kapasitas > 0 && terjual !== null && terjual / kapasitas >= 0.8;
  return {
    hari: HARI[d.getDay()],
    tanggal: d.getDate(),
    bulan: BULAN[d.getMonth()],
    tahun: d.getFullYear(),
    hargaMulai: prices.length ? Math.min(...prices) : 0,
    terjual,
    kapasitas,
    hampirHabis,
    seated: Boolean(ev.seated),
  };
}

export const rupiah = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;
