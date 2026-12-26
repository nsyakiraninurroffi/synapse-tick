/** Event lama menyimpan warna kategori dari palet sebelumnya. Dipetakan saat tampil supaya tidak perlu isi ulang database. */
const OLD_TO_NEW: Record<string, string> = { '#ff6f59': '#c2559b', '#f2c879': '#7fb2d9' };

export const seatColor = (warna?: string | null, fallback = '#a394ff') =>
  warna ? OLD_TO_NEW[warna.toLowerCase()] ?? warna : fallback;
