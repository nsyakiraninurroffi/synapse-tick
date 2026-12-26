'use client';

import { seatColor } from '@/lib/seatColors';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { Loader2 } from 'lucide-react';
import { eventAPI } from '@/lib/api';
import { createStadium, type Stadium } from '@/lib/stadium3d';

interface Tip { x: number; y: number; title: string; line: string }

/**
 * Stadion 3D di hero: geser untuk memutar, sorot blok untuk melihat harga, klik blok untuk langsung
 * memilih kursi di sana. Kalau WebGL atau data tidak ada, latar hero tetap tampil.
 */
export default function HeroStadium({ eventId, title }: { eventId: string; title: string }) {
  const host = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const [tip, setTip] = useState<Tip | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const el = host.current;
    if (!el || !resolvedTheme) return;
    let stop = () => {};
    let cancelled = false;
    setLoading(true);
    eventAPI.getSeatMap(eventId)
      .then((res) => {
        if (cancelled) return;
        const map = res.data.data;
        const categories = map.categories as { id: string; kategori: string; harga: number; warna?: string }[];
        const taken = new Set<string>(map.taken);
        let stadium: Stadium | null = null;
        stadium = createStadium(el, {
          layout: map.layout,
          colors: Object.fromEntries(categories.map((c) => [c.id, seatColor(c.warna)])),
          stageTitle: title.split(':')[0],
          still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          day: resolvedTheme === 'light',
          embedded: true,
          callbacks: {
            hoverSection(code, x, y) {
              const section = code ? stadium?.sections.get(code) : null;
              if (!section) return setTip(null);
              const type = categories.find((c) => c.id === section.tier.typeId);
              const free = section.seats.filter((seat) => !taken.has(seat.key)).length;
              setTip({
                x, y, title: `Blok ${section.code}, ${section.tier.name}`,
                line: section.closed ? 'Ditutup untuk konser ini' : free ? `${free} kursi kosong, Rp ${Number(type?.harga ?? 0).toLocaleString('id-ID')}` : 'Sudah penuh',
              });
            },
            hoverSeat() {},
            pickSection: (code) => router.push(`/event/${eventId}/kursi?blok=${code}`),
            pickSeat() {},
          },
        });
        stadium.setTaken(taken);
        setLoading(false);
        // Hemat baterai: berhenti menggambar saat hero keluar dari layar.
        const watcher = new IntersectionObserver(([entry]) => stadium?.setActive(entry.isIntersecting));
        watcher.observe(el);
        stop = () => { watcher.disconnect(); stadium?.dispose(); };
      })
      .catch(() => { if (!cancelled) setLoading(false); /* tanpa WebGL atau tanpa data: latar saja */ });
    return () => { cancelled = true; stop(); setTip(null); };
  }, [eventId, title, resolvedTheme, router]);

  return (
    <>
      <div ref={host} role="img" aria-label="Denah stadion 3D. Geser untuk memutar, klik blok untuk memilih kursi." className="absolute inset-0" />
      {loading && (
        <div role="status" className="pointer-events-none absolute right-4 top-20 z-10 flex items-center gap-2 text-sm font-semibold text-fg/70 sm:right-10">
          <Loader2 className="h-4 w-4 animate-spin text-accent-ink" />Menyiapkan stadion 3D…
        </div>
      )}
      {tip && (
        <div className="pointer-events-none absolute z-20 w-max max-w-[15rem] rounded-lg border px-3 py-2 text-sm text-fg" style={{ left: Math.max(8, Math.min(tip.x + 14, (host.current?.clientWidth ?? 0) - 230)), top: tip.y + 14, background: 'var(--sheet-bg)', borderColor: 'var(--glass-border)' }}>
          <p className="font-bold">{tip.title}</p>
          <p className="text-fg/70">{tip.line}</p>
        </div>
      )}
    </>
  );
}
