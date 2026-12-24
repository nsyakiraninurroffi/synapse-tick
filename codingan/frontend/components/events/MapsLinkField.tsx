'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { eventAPI } from '@/lib/api';
import { mapsEmbedUrl } from '@/lib/maps';

export interface Point { lat: number; lng: number }

/** Organizer menempel link Google Maps; titiknya dibaca server dan langsung dipratinjau. */
export default function MapsLinkField({ point, onPoint }: { point: Point | null; onPoint: (p: Point | null) => void }) {
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const read = async (value: string) => {
    onPoint(null);
    setProblem('');
    if (!value.trim()) return;
    setBusy(true);
    try {
      const res = await eventAPI.resolveMap(value.trim());
      onPoint(res.data.data);
    } catch (err: any) {
      setProblem(err.response?.data?.message || 'Link tidak bisa dibaca.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <label htmlFor="maps-link" className="block text-xs font-bold text-[hsl(var(--text-secondary))]">
        Link Google Maps venue (opsional)
      </label>
      <div className="relative">
        <input
          id="maps-link"
          type="url"
          value={link}
          onChange={(e) => { setLink(e.target.value); onPoint(null); setProblem(''); }}
          onBlur={() => read(link)}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData('text');
            e.preventDefault();
            setLink(pasted);
            read(pasted);
          }}
          placeholder="https://maps.app.goo.gl/..."
          className="input-field"
        />
        {busy && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin" />}
      </div>
      {problem && <p className="text-[11px] text-rose-600 dark:text-rose-400">{problem}</p>}
      {!problem && !point && (
        <p className="text-[11px] text-[hsl(var(--text-muted))]">
          Di Google Maps buka venue, tekan Bagikan, salin link, lalu tempel di sini. Tanpa link, peta memakai nama venue.
        </p>
      )}
      {point && (
        <iframe
          title="Pratinjau titik venue"
          src={mapsEmbedUrl(`${point.lat},${point.lng}`)}
          loading="lazy"
          className="h-56 w-full rounded-2xl border border-fg/10"
        />
      )}
    </div>
  );
}
