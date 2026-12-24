/** Alamat Google Maps tanpa API key: peta tertanam dan tautan petunjuk arah. */
export const mapsEmbedUrl = (query: string) =>
  `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=16&output=embed`;

export const mapsSearchUrl = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
