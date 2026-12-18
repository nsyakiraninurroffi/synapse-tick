'use client';

import Link from 'next/link';
import { useDeferredValue, useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { categoryLabel, clock, dateLong, day, month, rupiah } from '@/lib/format';
import type { PublicEvent } from '@/lib/types';
import { Empty, Failure, Loading } from '@/components/ui';
import dynamic from 'next/dynamic';
import { Armchair, QrCode, Wallet } from 'lucide-react';
import { Countdown, Poster, StateTag } from '@/components/events/EventBits';

const HeroStadium = dynamic(() => import('@/components/home/HeroStadium'), { ssr: false });

/** Event terdekat yang bisa dibeli menjadi sorotan utama. */
function Featured({ event }: { event: PublicEvent }) {
  const today = new Date(event.startsAt).toDateString() === new Date().toDateString();
  return (
    <section className="bg-wash">
      <div className="page grid items-center gap-8 md:grid-cols-[minmax(0,360px)_1fr] md:!py-12">
        <Link href={`/event/${event.id}`} className="mx-auto w-full max-w-[220px] sm:max-w-[360px]">
          <Poster src={event.posterUrl} title={event.title} className="rounded-2xl" />
        </Link>
        <div>
          <p className="font-semibold text-cobalt">{today ? 'Hari ini di ' : 'Paling dekat di '}{event.city}</p>
          <h1 className="mt-2 text-4xl font-extrabold leading-[0.95] sm:text-6xl">{event.title}</h1>
          {event.tagline && <p className="mt-4 max-w-md text-lg text-muted">{event.tagline}</p>}
          <p className="mt-4 font-semibold">{dateLong(event.startsAt)}, {clock(event.startsAt)}</p>
          <p className="text-muted">{event.venue}</p>
          {event.lineup.length > 0 && <p className="mt-4 max-w-lg font-display text-xl font-bold">{event.lineup.join(', ')}</p>}
          <div className="mt-5"><Countdown to={event.doorsAt ?? event.startsAt} label="Gerbang dibuka dalam" /></div>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Link href={`/event/${event.id}`} className="btn-primary !px-6 !py-3">Pilih tiket</Link>
            {event.priceFrom !== null && <span className="text-sm text-muted">mulai {rupiah(event.priceFrom)}</span>}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Pembuka: stadion 3D berputar di belakang, ajakan langsung ke pemilih kursi. */
function Hero({ event }: { event: PublicEvent }) {
  return (
    <section className="relative isolate overflow-hidden bg-night">
      <HeroStadium event={event} />
      <div className="absolute inset-0 bg-gradient-to-r from-night via-night/70 to-transparent md:via-night/40" aria-hidden />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-night to-transparent" aria-hidden />
      <div className="page relative flex min-h-[78vh] flex-col justify-center !py-16 sm:min-h-[84vh]">
        <p className="font-semibold text-marigold">{event.venue}, {event.city}</p>
        <h1 className="mt-3 max-w-2xl text-5xl font-extrabold leading-[0.92] sm:text-7xl">Pilih kursimu. Lihat panggungnya dari sana.</h1>
        <p className="mt-5 max-w-md text-lg text-ink/75">Putar stadionnya, masuk ke blok, duduk di kursi yang kamu mau, lalu cek pemandangannya sebelum membayar.</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href={`/event/${event.id}/kursi`} className="btn-primary !px-7 !py-3.5 text-base"><Armchair className="h-5 w-5" />Pilih kursi</Link>
          <Link href="#jadwal" className="font-semibold text-ink/85 underline-offset-4 hover:underline">Lihat semua event</Link>
        </div>
        <div className="mt-10 max-w-md border-l-2 border-marigold pl-4">
          <p className="font-display text-xl font-bold">{event.title}</p>
          <p className="text-muted">{dateLong(event.startsAt)}, {clock(event.startsAt)}{event.priceFrom !== null && <> · mulai {rupiah(event.priceFrom)}</>}</p>
          <div className="mt-3"><Countdown to={event.doorsAt ?? event.startsAt} label="Gerbang dibuka dalam" /></div>
        </div>
      </div>
    </section>
  );
}

const perks = [
  { icon: Armchair, title: 'Kursi bernomor', text: 'Pilih sendiri baris dan nomornya. Kursi yang sudah dibeli orang lain ditandai gelap.' },
  { icon: QrCode, title: 'QR yang berganti', text: 'Kode tiket berubah tiap 30 detik dan dicek di gerbang tanpa internet, jadi tangkapan layar tidak berguna.' },
  { icon: Wallet, title: 'Saldo untuk booth', text: 'Isi saldo sekali, bayar makanan dan merchandise dengan kode sekali pakai.' },
];

function Perks() {
  return (
    <section className="page !pb-4">
      <ul className="grid gap-4 md:grid-cols-3">
        {perks.map(({ icon: Icon, title, text }) => (
          <li key={title} className="rounded-2xl border border-line bg-surface p-5">
            <Icon className="h-5 w-5 text-marigold" />
            <h2 className="mt-3 font-display text-lg font-bold">{title}</h2>
            <p className="mt-1 text-sm text-muted">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function EventCard({ event }: { event: PublicEvent }) {
  return (
    <Link href={`/event/${event.id}`} className="group block">
      <div className="relative overflow-hidden rounded-xl">
        <Poster src={event.posterUrl} title={event.title} />
        <span className="absolute left-2 top-2"><StateTag event={event} /></span>
      </div>
      <div className="mt-3 flex gap-3">
        <div className="w-10 shrink-0 text-center leading-tight">
          <p className="text-xs font-bold text-cobalt">{month(event.startsAt)}</p>
          <p className="font-display text-2xl font-extrabold">{day(event.startsAt)}</p>
        </div>
        <div className="min-w-0">
          <h3 className="font-bold leading-snug group-hover:text-cobalt">{event.title}</h3>
          <p className="truncate text-sm text-muted">{event.venue}, {event.city}</p>
          {event.priceFrom !== null && <p className="mt-1 text-sm font-semibold">{rupiah(event.priceFrom)}</p>}
        </div>
      </div>
    </Link>
  );
}

export default function HomePage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [city, setCity] = useState('');
  const query = useDeferredValue(search.trim().toLowerCase());
  const { data, error, reload } = useApi<PublicEvent[]>('/events');

  if (error) return <Failure message={error} retry={reload} />;
  if (!data) return <Loading />;

  const featured = data.find((e) => e.salesState === 'on_sale' && !e.seated) ?? data.find((e) => e.salesState === 'on_sale');
  const seated = data.find((e) => e.seated && e.salesState === 'on_sale');
  const filtering = Boolean(query || category || city);
  const list = data.filter(
    (e) =>
      (filtering || e.id !== (seated ?? featured)?.id) &&
      (!category || e.category === category) &&
      (!city || e.city === city) &&
      (!query || `${e.title} ${e.venue} ${e.city} ${e.lineup.join(' ')}`.toLowerCase().includes(query)),
  );
  const unique = (values: string[]) => Array.from(new Set(values)).sort();

  return (
    <>
      {!filtering && (seated ? <><Hero event={seated} /><Perks /></> : featured && <Featured event={featured} />)}
      <section id="jadwal" className="page scroll-mt-16">
        <h2 className="text-2xl font-bold sm:text-3xl">Jadwal berikutnya</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
          <label className="relative">
            <span className="sr-only">Cari event</span>
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted" />
            <input className="input !pl-9" placeholder="Cari event, artis, atau tempat" value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
          <label>
            <span className="sr-only">Kota</span>
            <select className="input" value={city} onChange={(e) => setCity(e.target.value)}>
              <option value="">Semua kota</option>
              {unique(data.map((e) => e.city)).map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">Jenis event</span>
            <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Semua jenis</option>
              {unique(data.map((e) => e.category)).map((c) => <option key={c} value={c}>{categoryLabel[c]}</option>)}
            </select>
          </label>
        </div>

        {list.length === 0 ? (
          <div className="mt-8"><Empty title="Tidak ada event yang cocok"><MapPin className="mx-auto mb-2 h-5 w-5" />Coba kota atau kata kunci lain.</Empty></div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
            {list.map((event) => <EventCard key={event.id} event={event} />)}
          </div>
        )}
      </section>
    </>
  );
}
