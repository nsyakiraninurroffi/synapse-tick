/**
 * Smart image fallback utility
 * Returns high-resolution, guaranteed Unsplash images based on event title or category
 */

export const DEFAULT_FALLBACK_IMAGES: Record<string, { logo: string; banner: string }> = {
  olahraga: {
    logo: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=800&q=80',
    banner: 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=1200&q=80',
  },
  konser: {
    logo: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&q=80',
    banner: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200&q=80',
  },
  seminar: {
    logo: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=800&q=80',
    banner: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&q=80',
  },
  festival: {
    logo: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800&q=80',
    banner: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1200&q=80',
  },
  theater: {
    logo: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=800&q=80',
    banner: 'https://images.unsplash.com/photo-1469488865564-c2de10f69f96?w=1200&q=80',
  },
  exhibition: {
    logo: 'https://images.unsplash.com/photo-1531058020387-3be344556be6?w=800&q=80',
    banner: 'https://images.unsplash.com/photo-1561214115-f2f134cc4912?w=1200&q=80',
  },
};

export function getEventImageUrl(
  url?: string | null,
  kategori?: string | null,
  namaEvent?: string | null,
  type: 'logo' | 'banner' = 'logo'
): string {
  if (url && typeof url === 'string' && url.trim() !== '' && !url.includes('photo-1508098682722') && !url.includes('photo-1574629810360')) {
    return url;
  }

  const name = (namaEvent || '').toLowerCase();
  const cat = (kategori || '').toLowerCase();

  if (name.includes('smakzie') || name.includes('sekolah') || name.includes('smk')) {
    return type === 'banner'
      ? 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=1200&q=80'
      : 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=800&q=80';
  }

  if (cat.includes('olahraga') || name.includes('match') || name.includes('liga') || name.includes('persija') || name.includes('persib')) {
    return type === 'banner'
      ? DEFAULT_FALLBACK_IMAGES.olahraga.banner
      : DEFAULT_FALLBACK_IMAGES.olahraga.logo;
  }

  if (name.includes('nusantara') || cat.includes('konser') || name.includes('konser') || name.includes('music') || name.includes('musik')) {
    return type === 'banner'
      ? DEFAULT_FALLBACK_IMAGES.konser.banner
      : DEFAULT_FALLBACK_IMAGES.konser.logo;
  }

  if (cat.includes('seminar') || name.includes('talk') || name.includes('conference') || name.includes('tedx')) {
    return type === 'banner'
      ? DEFAULT_FALLBACK_IMAGES.seminar.banner
      : DEFAULT_FALLBACK_IMAGES.seminar.logo;
  }

  if (cat.includes('festival') || name.includes('fair') || name.includes('fest')) {
    return type === 'banner'
      ? DEFAULT_FALLBACK_IMAGES.festival.banner
      : DEFAULT_FALLBACK_IMAGES.festival.logo;
  }

  if (cat.includes('theater') || cat.includes('teater') || name.includes('drama') || name.includes('lakon')) {
    return type === 'banner'
      ? DEFAULT_FALLBACK_IMAGES.theater.banner
      : DEFAULT_FALLBACK_IMAGES.theater.logo;
  }

  if (cat.includes('exhibition') || name.includes('art') || name.includes('pameran')) {
    return type === 'banner'
      ? DEFAULT_FALLBACK_IMAGES.exhibition.banner
      : DEFAULT_FALLBACK_IMAGES.exhibition.logo;
  }

  return type === 'banner'
    ? DEFAULT_FALLBACK_IMAGES.olahraga.banner
    : DEFAULT_FALLBACK_IMAGES.olahraga.logo;
}
