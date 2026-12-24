'use client';

import { ExternalLink, MapPin } from 'lucide-react';
import { mapsEmbedUrl, mapsSearchUrl } from '@/lib/maps';

interface VenueMapProps {
  address: string;
  venueName?: string;
  latitude?: number | string | null;
  longitude?: number | string | null;
}

/** Peta venue di halaman event: titik dari link organizer, atau pencarian nama venue. */
export function VenueMap({ address, venueName, latitude, longitude }: VenueMapProps) {
  const pinned = latitude != null && longitude != null;
  const query = pinned ? `${Number(latitude)},${Number(longitude)}` : address;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-bold text-[hsl(var(--text-primary))]">Lokasi venue</h3>
        <a href={mapsSearchUrl(query)} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-sm">
          <ExternalLink className="h-3.5 w-3.5" />
          Buka di Google Maps
        </a>
      </div>
      <iframe
        title={`Peta ${venueName || address}`}
        src={mapsEmbedUrl(query)}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="h-72 w-full rounded-2xl border border-fg/10 sm:h-80"
      />
      <p className="flex items-start gap-2 px-1 text-sm text-[hsl(var(--text-secondary))]">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
        {address}
      </p>
    </div>
  );
}
