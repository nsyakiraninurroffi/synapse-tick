'use client';

import { useEffect, useRef } from 'react';
import { eventAPI } from '@/lib/api';
import { createStadium } from '@/lib/stadium3d';

/**
 * Stadion 3D yang berputar pelan sebagai latar hero. Tidak bisa disentuh (pemilihan kursi ada di
 * halaman /event/:id/kursi). Kalau WebGL atau data tidak ada, latar gradien hero tetap tampil.
 */
export default function HeroStadium({ eventId, title }: { eventId: string; title: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let stop = () => {};
    let cancelled = false;
    eventAPI.getSeatMap(eventId)
      .then((res) => {
        if (cancelled) return;
        const map = res.data.data;
        const stadium = createStadium(el, {
          layout: map.layout,
          colors: Object.fromEntries((map.categories as { id: string; warna?: string }[]).map((c) => [c.id, c.warna || '#ffc933'])),
          stageTitle: title.split(':')[0],
          still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          callbacks: { hoverSection() {}, hoverSeat() {}, pickSection() {}, pickSeat() {} },
        });
        stadium.setTaken(new Set<string>(map.taken));
        // Hemat baterai: berhenti menggambar saat hero keluar dari layar.
        const watcher = new IntersectionObserver(([entry]) => stadium.setActive(entry.isIntersecting));
        watcher.observe(el);
        stop = () => { watcher.disconnect(); stadium.dispose(); };
      })
      .catch(() => { /* tanpa WebGL atau tanpa data: gradien saja */ });
    return () => { cancelled = true; stop(); };
  }, [eventId, title]);

  return (
    <div
      ref={host}
      aria-hidden
      className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-1000 [&:has(canvas)]:opacity-100 lg:left-[28%]"
    />
  );
}
