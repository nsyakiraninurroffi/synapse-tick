const ZONE = 'Asia/Jakarta';

/** Warna teks yang terbaca di atas warna latar tertentu. */
export function onColor(hex: string) {
  const n = parseInt(hex.replace('#', '').padEnd(6, '0'), 16);
  const lum = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  return lum > 0.58 ? '#000000' : '#ffffff';
}

export const seatLabel = (seat: { section: string; row: number; number: number }) => `Blok ${seat.section}, baris ${seat.row}, kursi ${seat.number}`;

export const rupiah = (value: number) => `Rp${value.toLocaleString('id-ID')}`;

const format = (options: Intl.DateTimeFormatOptions) => (value: string | Date) =>
  new Intl.DateTimeFormat('id-ID', { timeZone: ZONE, ...options }).format(new Date(value));

export const dateLong = format({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const dateShort = format({ day: 'numeric', month: 'short', year: 'numeric' });
export const clock = (value: string | Date) => `${format({ hour: '2-digit', minute: '2-digit' })(value)} WIB`;
export const dateTime = (value: string | Date) => `${dateShort(value)}, ${clock(value)}`;
export const day = format({ day: 'numeric' });
export const month = format({ month: 'short' });

export function duration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86400);
  const two = (n: number) => String(n).padStart(2, '0');
  const rest = `${two(Math.floor(total / 3600) % 24)}:${two(Math.floor(total / 60) % 60)}:${two(total % 60)}`;
  return days ? `${days} hari ${rest}` : rest;
}

export const categoryLabel: Record<string, string> = {
  konser: 'Konser', festival: 'Festival', olahraga: 'Olahraga', teater: 'Teater', seminar: 'Seminar', lainnya: 'Lainnya',
};
