'use client';

import { useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import { createStadium } from '@/lib/stadium3d';
import type { PublicEvent } from '@/lib/types';

/** Stadion 3D yang berputar pelan sebagai latar hero. Tidak bisa disentuh; kalau WebGL tidak ada, latar gradien tetap tampil. */
export default function HeroStadium({ event }: { event: PublicEvent }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let stop = () => {};
    let cancelled = false;
    api<{ layout: Parameters<typeof createStadium>[1]['layout']; taken: string[] }>(`/events/${event.id}/seats`)
      .then((data) => {
        if (cancelled) return;
        const stadium = createStadium(el, {
          layout: data.layout,
          colors: Object.fromEntries(event.ticketTypes.map((t) => [t.id, t.color])),
          stageTitle: event.title.split(':')[0],
          still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          callbacks: { hoverSection() {}, hoverSeat() {}, pickSection() {}, pickSeat() {} },
        });
        stadium.setTaken(new Set(data.taken));
        const watcher = new IntersectionObserver(([entry]) => stadium.setActive(entry.isIntersecting));
        watcher.observe(el);
        stop = () => { watcher.disconnect(); stadium.dispose(); };
      })
      .catch(() => { /* tanpa WebGL atau tanpa data: gradien saja */ });
    return () => { cancelled = true; stop(); };
  }, [event]);

  return <div ref={host} aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-full opacity-0 md:w-[68%] transition-opacity duration-1000 [&:has(canvas)]:opacity-100" />;
}
