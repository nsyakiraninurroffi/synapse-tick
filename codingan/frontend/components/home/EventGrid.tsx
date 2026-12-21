'use client';

import Link from 'next/link';
import { CATEGORY_LABEL, rupiah, summarizeEvent } from '@/lib/eventFormat';

interface EventGridProps {
  events: any[];
  loading: boolean;
  loadError?: boolean;
  onRetry?: () => void;
  activeCategory: string;
}

/** Jadwal terdekat sebagai daftar baris, seperti papan pengumuman: tanggal besar di kiri, harga di kanan. */
export default function EventGrid({ events, loading, loadError, onRetry, activeCategory }: EventGridProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 cv-auto">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-4xl sm:text-5xl">Event terdekat</h2>
          {activeCategory && <p className="mt-1 text-sm" style={{ color: 'var(--text-2)' }}>Kategori {activeCategory}</p>}
        </div>
        <Link href="/events" className="text-sm font-semibold hover:underline" style={{ color: 'var(--accent-text)' }}>
          Semua event
        </Link>
      </div>

      {loading ? (
        <div className="border-t" style={{ borderColor: 'var(--divider)' }}>
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="flex items-center gap-5 border-b py-5" style={{ borderColor: 'var(--divider)' }}>
              <div className="h-12 w-14 animate-pulse rounded" style={{ background: 'var(--glass-bg)' }} />
              <div className="flex-1 space-y-2">
                <div className="h-5 w-2/3 animate-pulse rounded" style={{ background: 'var(--glass-bg)' }} />
                <div className="h-3 w-1/3 animate-pulse rounded" style={{ background: 'var(--glass-bg)' }} />
              </div>
            </div>
          ))}
        </div>
      ) : loadError ? (
        <div className="rounded-lg border p-8" style={{ borderColor: 'var(--glass-border)' }}>
          <h3 className="text-lg">Event belum bisa dimuat</h3>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-2)' }}>Server tidak terjangkau. Pastikan backend berjalan di port 3001.</p>
          {onRetry && <button type="button" onClick={onRetry} className="btn-primary btn-sm mt-4">Coba lagi</button>}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-lg border p-8" style={{ borderColor: 'var(--glass-border)' }}>
          <h3 className="text-lg">Tidak ada event yang cocok</h3>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-2)' }}>Coba kata kunci atau kategori lain. Hanya event yang belum berakhir yang ditampilkan.</p>
        </div>
      ) : (
        <ul className="border-t" style={{ borderColor: 'var(--divider)' }}>
          {events.map((event) => {
            const s = summarizeEvent(event);
            return (
              <li key={event.id} className="border-b" style={{ borderColor: 'var(--divider)' }}>
                <Link href={`/event/${event.id}`} className="group grid grid-cols-[3.5rem_1fr_auto] items-center gap-4 py-5 sm:grid-cols-[5rem_1fr_auto] sm:gap-6">
                  <div className="leading-none">
                    <div className="font-display text-5xl font-bold sm:text-6xl">{s.tanggal}</div>
                    <div className="mt-1 text-sm" style={{ color: 'var(--text-2)' }}>{s.bulan} {s.tahun}</div>
                  </div>
                  <div className="min-w-0">
                    <h3 className="line-clamp-2 font-display text-[1.6rem] font-semibold leading-tight group-hover:text-[var(--brand-primary)] sm:text-[2rem]">
                      {event.namaEvent || event.nama}
                    </h3>
                    <p className="mt-1 truncate text-sm" style={{ color: 'var(--text-2)' }}>
                      {event.lokasi}, {CATEGORY_LABEL[event.kategoriEvent] || event.kategoriEvent}
                    </p>
                  </div>
                  <div className="text-right text-sm">
                    {s.hargaMulai > 0 ? (
                      <>
                        <div style={{ color: 'var(--text-3)' }}>mulai</div>
                        <div className="font-semibold">{rupiah(s.hargaMulai)}</div>
                      </>
                    ) : (
                      <div className="font-semibold">Gratis</div>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
