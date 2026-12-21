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
    <section className="relative mx-auto mt-2 max-w-7xl px-3 sm:px-6">
      <div className="relative isolate overflow-hidden rounded-[1.5rem] border border-white/10 bg-[#05070d] text-white shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)] sm:rounded-[2rem] lg:min-h-[600px]">
        {/* HP/tablet: stadion di atas, teks di bawahnya. Desktop: stadion di kanan, teks di kiri. */}
        <div className="relative h-[290px] sm:h-[380px] lg:absolute lg:inset-0 lg:left-[28%] lg:h-auto">
          <HeroStadium eventId={event.id} title={event.nama} />
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[170px] h-[121px] bg-gradient-to-t from-[#05070d] to-transparent sm:top-[260px] lg:hidden" />
        <div aria-hidden className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-[#05070d] via-[#05070d]/80 to-transparent lg:block" />

        <div className="relative z-10 flex flex-col gap-7 px-5 pb-7 pt-1 sm:px-10 sm:pb-10 lg:min-h-[600px] lg:justify-center lg:gap-10 lg:py-12 lg:pr-[45%]">
          <div>
            <h1 className="font-display text-[2.15rem] font-black leading-[1.05] tracking-tight sm:text-5xl lg:text-[4rem]">
              Pilih kursimu.<br />Lihat panggungnya dari sana.
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/70 sm:text-base">
              Putar stadion dalam 3D, masuk ke blok mana pun, dan lihat pemandangan dari kursi yang akan kamu beli. Bayar lewat Midtrans, tiketmu langsung aktif dengan QR dinamis.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                href={`/event/${event.id}/kursi`}
                className="rounded-xl bg-[#3cd7f0] px-6 py-3.5 text-center text-sm font-extrabold text-black shadow-[0_10px_34px_rgba(60,215,240,.35)] transition-colors hover:bg-[#6fe3f5]"
              >
                Pilih kursi di stadion 3D
              </Link>
              <Link href="/events" className="rounded-xl border border-white/25 px-6 py-3.5 text-center text-sm font-bold text-white transition-colors hover:bg-white/10">
                Lihat semua event
              </Link>
            </div>
            <p className="mt-4 text-[13px] leading-relaxed text-white/55 sm:text-sm">
              {event.nama.split(':')[0]} · {event.lokasi} · {when}
              {event.hargaMulai > 0 && <> · mulai Rp {event.hargaMulai.toLocaleString('id-ID')}</>}
            </p>
          </div>

          <div className="max-w-xl">
            <form onSubmit={handleSearch} className="mb-4">
              <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 p-1.5 focus-within:border-white/40">
                <div className="flex flex-1 items-center gap-3 px-4">
                  <Search className="h-4 w-4 flex-shrink-0 text-white/50" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari event atau kota..."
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
            <div className="-mx-5 flex items-center gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
              {['', ...categories].map((cat) => (
                <button
                  key={cat || 'semua'}
                  onClick={() => handleCategory(cat)}
                  className={clsx(
                    'flex-shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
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
