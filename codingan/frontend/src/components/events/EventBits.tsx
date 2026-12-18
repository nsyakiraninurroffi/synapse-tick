'use client';

import { useNow } from '@/lib/hooks';
import { duration } from '@/lib/format';
import type { PublicEvent } from '@/lib/types';

/** Poster event, atau blok judul bila organizer tidak mengunggah poster. */
export function Poster({ src, title, className = '' }: { src: string | null; title: string; className?: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={`Poster ${title}`} className={`aspect-[4/5] w-full object-cover ${className}`} />
  ) : (
    <div className={`flex aspect-[4/5] w-full items-end bg-cobalt-deep p-5 font-display text-3xl font-extrabold leading-none text-white ${className}`}>
      {title}
    </div>
  );
}

export function StateTag({ event }: { event: PublicEvent }) {
  const tag =
    event.salesState === 'sold_out' ? ['Habis terjual', 'bg-line text-ink']
    : event.salesState === 'upcoming' ? ['Segera dibuka', 'bg-cobalt-soft text-cobalt-dark']
    : event.salesState === 'cancelled' ? ['Dibatalkan', 'bg-brick-soft text-brick']
    : event.soldRatio >= 0.85 ? ['Hampir habis', 'bg-marigold text-black']
    : null;
  return tag ? <span className={`tag ${tag[1]}`}>{tag[0]}</span> : null;
}

export function Countdown({ to, label }: { to: string; label: string }) {
  const now = useNow();
  const left = new Date(to).getTime() - now;
  if (left <= 0) return null;
  return (
    <p className="inline-flex flex-wrap items-baseline gap-x-2 rounded-lg bg-marigold-soft px-3 py-2 text-sm">
      {label}
      <strong className="font-display text-lg tabular-nums">{duration(left)}</strong>
    </p>
  );
}
