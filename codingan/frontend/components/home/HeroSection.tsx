'use client';

import { Search } from 'lucide-react';
import clsx from 'clsx';

interface HeroSectionProps {
  search: string;
  setSearch: (val: string) => void;
  handleSearch: (e: React.FormEvent) => void;
  activeCategory: string;
  handleCategory: (val: string) => void;
  categories: string[];
}

/** Hero standar (dipakai bila belum ada event berdenah kursi 3D): judul, pencarian, kategori. */
export default function HeroSection({ search, setSearch, handleSearch, activeCategory, handleCategory, categories }: HeroSectionProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-6 pt-12 sm:px-6 sm:pt-20 lg:px-8">
      <h1 className="max-w-3xl text-6xl sm:text-8xl">Tiket event, tanpa antre.</h1>
      <p className="mt-5 max-w-xl text-base leading-relaxed" style={{ color: 'var(--text-2)' }}>
        Beli tiket konser, festival, dan pertandingan. Tiketmu berupa kode QR yang dipindai di gerbang.
      </p>
      <form onSubmit={handleSearch} className="mt-8 flex max-w-xl gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: 'var(--text-3)' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari event atau kota"
            aria-label="Cari event"
            className="input-field pl-10"
          />
        </div>
        <button type="submit" className="btn-primary">Cari</button>
      </form>
      <div className="mt-4 flex flex-wrap gap-2">
        {['', ...categories].map((cat) => (
          <button key={cat || 'semua'} onClick={() => handleCategory(cat)} className={clsx('chip', activeCategory === cat && 'chip-selected')}>
            {cat || 'Semua'}
          </button>
        ))}
      </div>
    </section>
  );
}
