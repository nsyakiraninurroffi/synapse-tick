'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { Search } from 'lucide-react';
import clsx from 'clsx';

const HeroStadium = dynamic(() => import('./HeroStadium'), { ssr: false });

export interface StadiumHeroEvent {
  id: string;
  nama: string;
  lokasi: string;
  tanggal: string;
  hargaMulai: number;
}

interface Props {
  event: StadiumHeroEvent;
  search: string;
  setSearch: (val: string) => void;
  handleSearch: (e: React.FormEvent) => void;
  activeCategory: string;
  handleCategory: (val: string) => void;
  categories: string[];
}

/** Hero landing: stadion 3D hidup sebagai latar, ajakan langsung ke pemilih kursi, pencarian tetap di bawahnya. */
export default function HeroStadiumSection({ event, search, setSearch, handleSearch, activeCategory, handleCategory, categories }: Props) {
  const when = new Date(event.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <section className="relative mx-auto mt-2 max-w-7xl px-4 sm:px-6">
      <div className="relative isolate min-h-[640px] overflow-hidden rounded-[2rem] border border-white/10 bg-[#05070d] text-white shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)] lg:min-h-[600px]">
        <HeroStadium eventId={event.id} title={event.nama} />

        {/* Pudarkan sisi kiri supaya teks terbaca di atas stadion */}
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05070d] via-[#05070d]/55 to-transparent lg:bg-gradient-to-r lg:from-[#05070d] lg:via-[#05070d]/80 lg:to-transparent" />

        <div className="relative z-10 flex min-h-[640px] flex-col justify-end gap-8 p-6 sm:p-10 lg:min-h-[600px] lg:justify-center lg:gap-10 lg:pr-[45%]">
          <div>
            <h1 className="font-display text-[2.6rem] font-black leading-[1.02] tracking-tight sm:text-6xl lg:text-[4.1rem]">
              Pilih kursimu.<br />Lihat panggungnya dari sana.
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-white/70">
              Putar stadion dalam 3D, masuk ke blok mana pun, dan lihat pemandangan dari kursi yang akan kamu beli. Bayar lewat Midtrans, tiketmu langsung aktif dengan QR dinamis.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={`/event/${event.id}/kursi`}
                className="rounded-xl bg-[#ffc933] px-6 py-3.5 text-sm font-extrabold text-black shadow-[0_10px_34px_rgba(255,201,51,.35)] transition-colors hover:bg-[#ffd75e]"
              >
                Pilih kursi di stadion 3D
              </Link>
              <Link href="/events" className="rounded-xl border border-white/25 px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-white/10">
                Lihat semua event
              </Link>
            </div>
            <p className="mt-4 text-sm text-white/55">
              {event.nama.split(':')[0]} · {event.lokasi} · {when}
              {event.hargaMulai > 0 && <> · mulai Rp {event.hargaMulai.toLocaleString('id-ID')}</>}
            </p>
          </div>

          <div className="max-w-xl">
            <form onSubmit={handleSearch} className="mb-4">
              <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 p-1.5 backdrop-blur-md focus-within:border-white/40">
                <div className="flex flex-1 items-center gap-3 px-4">
                  <Search className="h-4 w-4 flex-shrink-0 text-white/50" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari konser, artis, festival, atau kota..."
                    aria-label="Cari event"
                    className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/45"
                  />
                </div>
                <button type="submit" className="flex flex-shrink-0 items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-bold text-black hover:bg-white/90">
                  <Search className="h-3.5 w-3.5" />
                  Cari
                </button>
              </div>
            </form>
            <div className="flex flex-wrap items-center gap-2">
              {['', ...categories].map((cat) => (
                <button
                  key={cat || 'semua'}
                  onClick={() => handleCategory(cat)}
                  className={clsx(
                    'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                    activeCategory === cat ? 'border-white bg-white text-black' : 'border-white/20 bg-white/5 text-white/80 hover:bg-white/15',
                  )}
                >
                  {cat || 'Semua'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
