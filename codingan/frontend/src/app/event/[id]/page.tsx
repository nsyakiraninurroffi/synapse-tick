'use client';

import { useParams } from 'next/navigation';
import { useApi } from '@/lib/hooks';
import { categoryLabel, clock, dateLong } from '@/lib/format';
import type { PublicEvent } from '@/lib/types';
import { Failure, Loading } from '@/components/ui';
import { Poster, StateTag } from '@/components/events/EventBits';
import { BuyPanel } from '@/components/events/BuyPanel';

export default function EventPage() {
  const { id } = useParams<{ id: string }>();
  const { data: event, error, reload } = useApi<PublicEvent>(`/events/${id}`);

  if (error) return <Failure message={error} retry={reload} />;
  if (!event) return <Loading />;

  const facts = [
    ['Tanggal', dateLong(event.startsAt)],
    ['Mulai', clock(event.startsAt)],
    ...(event.doorsAt ? [['Gerbang buka', clock(event.doorsAt)]] : []),
    ['Tempat', [event.venue, event.address, event.city].filter(Boolean).join(', ')],
    ...(event.minAge ? [['Usia', `${event.minAge} tahun ke atas`]] : []),
    ['Penyelenggara', event.organizerName],
  ];
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${event.venue} ${event.city}`)}`;

  return (
    <div className="page grid gap-8 lg:grid-cols-[1fr_400px]">
      <div className="space-y-8">
        <div className="grid gap-6 sm:grid-cols-[240px_1fr]">
          <Poster src={event.posterUrl} title={event.title} className="mx-auto max-w-[280px] rounded-xl" />
          <div>
            <div className="flex gap-2"><span className="tag bg-wash">{categoryLabel[event.category]}</span><StateTag event={event} /></div>
            <h1 className="mt-3 text-4xl font-extrabold leading-none">{event.title}</h1>
            {event.tagline && <p className="mt-3 text-muted">{event.tagline}</p>}
            <dl className="mt-5 space-y-2 text-sm">
              {facts.map(([label, value]) => (
                <div key={label} className="grid grid-cols-[110px_1fr] gap-2">
                  <dt className="text-muted">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <a href={maps} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-bold text-cobalt">Buka di Google Maps</a>
          </div>
        </div>

        {event.lineup.length > 0 && (
          <section>
            <h2 className="text-xl font-bold">Penampil</h2>
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {event.lineup.map((artist) => <li key={artist} className="py-3 font-display text-2xl font-bold">{artist}</li>)}
            </ul>
          </section>
        )}
        <section>
          <h2 className="text-xl font-bold">Tentang acara</h2>
          <p className="mt-2 max-w-prose whitespace-pre-line text-muted">{event.description}</p>
        </section>
        {event.terms && (
          <section>
            <h2 className="text-xl font-bold">Syarat dan ketentuan</h2>
            <p className="mt-2 max-w-prose whitespace-pre-line text-sm text-muted">{event.terms}</p>
          </section>
        )}
      </div>
      <aside className="lg:sticky lg:top-20 lg:self-start"><BuyPanel event={event} /></aside>
    </div>
  );
}
