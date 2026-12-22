'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { Search } from 'lucide-react';
import clsx from 'clsx';
import HandNote from '@/components/ui/HandNote';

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
      <div className="relative isolate overflow-hidden rounded-2xl border bg-[#cfe6f7] text-fg dark:bg-[#0c0c0e] lg:min-h-[600px]" style={{ borderColor: 'var(--glass-border)' }}>
        {/* HP/tablet: stadion di atas, teks di bawahnya. Desktop: stadion di kanan, teks di kiri. */}
        <div className="relative h-[290px] sm:h-[380px] lg:absolute lg:inset-0 lg:left-[30%] lg:h-auto">
          <HeroStadium eventId={event.id} title={event.nama} />
          <HandNote arrow="up" className="absolute bottom-3 right-4 hidden sm:flex lg:bottom-6 lg:right-8">
            coba geser, lalu ketuk satu blok
          </HandNote>
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[170px] h-[121px] bg-gradient-to-t from-[#cfe6f7] to-transparent dark:from-[#0c0c0e] sm:top-[260px] lg:hidden" />
        <div aria-hidden className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-[#cfe6f7] from-20% via-[#cfe6f7]/70 via-40% to-transparent to-60% dark:from-[#0c0c0e] dark:via-[#0c0c0e]/70 lg:block" />

        <div className="pointer-events-none relative z-10 flex flex-col gap-8 px-5 pb-7 pt-1 sm:px-10 sm:pb-10 lg:min-h-[600px] lg:justify-center lg:gap-9 lg:py-12 lg:pr-[48%]">
          <div className="[&>*]:pointer-events-auto">
            <h1 className="text-[3.2rem] sm:text-7xl lg:text-[5rem]">
              Pilih kursimu.<br />Lihat panggungnya dari sana.
            </h1>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-fg/80 sm:text-base">
              Putar stadion dalam 3D, masuk ke blok mana pun, dan lihat pemandangan dari kursi yang akan kamu beli. Setelah bayar, tiketmu langsung aktif sebagai kode QR.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link href={`/event/${event.id}/kursi`} className="btn-primary btn-lg">
                Pilih kursi di stadion 3D
              </Link>
              <Link href="/events" className="btn-secondary btn-lg">
                Lihat semua event
              </Link>
            </div>
            <dl className="mt-7 grid max-w-md grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-sm">
              <dt className="text-fg/60">Event</dt>
              <dd>{event.nama.split(':')[0]}</dd>
              <dt className="text-fg/60">Tempat</dt>
              <dd>{event.lokasi}</dd>
              <dt className="text-fg/60">Tanggal</dt>
              <dd>{when}</dd>
              {event.hargaMulai > 0 && (<><dt className="text-fg/60">Harga</dt><dd>mulai Rp {event.hargaMulai.toLocaleString('id-ID')}</dd></>)}
            </dl>
          </div>

          <div className="pointer-events-auto max-w-xl">
            <form onSubmit={handleSearch} className="mb-3 flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg/60" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari event atau kota"
                  aria-label="Cari event"
                  className="input-field pl-10"
                />
              </div>
              <button type="submit" className="btn-secondary">Cari</button>
            </form>
            <div className="-mx-5 flex items-center gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
              {['', ...categories].map((cat) => (
                <button
                  key={cat || 'semua'}
                  onClick={() => handleCategory(cat)}
                  className={clsx('chip flex-shrink-0', activeCategory === cat && 'chip-selected')}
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
