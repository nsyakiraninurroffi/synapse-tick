'use client';

import Link from 'next/link';
import { CATEGORY_LABEL, rupiah, summarizeEvent } from '@/lib/eventFormat';

/** Kartu poster: gambar, tanggal, judul, tempat, harga. Tidak ada lencana yang menumpuk di atas gambar. */
export default function EventCard({ event }: { event: any }) {
  const s = summarizeEvent(event);
  const nama = event.namaEvent || event.nama || 'Event';
  const gambar = event.bannerUrl || event.logoUrl;
  const kategori = CATEGORY_LABEL[event.kategoriEvent] || event.kategoriEvent || 'Event';

  return (
    <Link href={`/event/${event.id}`} className="group block">
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg" style={{ background: 'rgb(var(--sys-surface))' }}>
        {gambar && (
          <img
            src={gambar}
            alt={nama}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
            onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
          />
        )}
      </div>
      <div className="pt-3">
        <p className="flex items-baseline justify-between gap-3 text-[13px]" style={{ color: 'var(--text-2)' }}>
          <span>{s.hari}, {s.tanggal} {s.bulan} {s.tahun}</span>
          <span style={{ color: 'var(--text-3)' }}>{kategori}</span>
        </p>
        <h3 className="mt-1 line-clamp-2 font-display text-[1.6rem] font-semibold leading-[1.08] group-hover:text-[var(--brand-primary)]">
          {nama}
        </h3>
        <p className="mt-1 truncate text-sm" style={{ color: 'var(--text-2)' }}>{event.lokasi}</p>
        <div className="mt-3 flex items-baseline justify-between gap-3 text-sm">
          <span>
            <span style={{ color: 'var(--text-3)' }}>{s.hargaMulai > 0 ? 'mulai ' : ''}</span>
            <span className="font-semibold">{s.hargaMulai > 0 ? rupiah(s.hargaMulai) : 'Gratis'}</span>
          </span>
          {s.hampirHabis ? (
            <span className="text-xs font-semibold" style={{ color: 'var(--state-warning)' }}>Hampir habis</span>
          ) : s.seated ? (
            <span className="text-xs" style={{ color: 'var(--text-3)' }}>Pilih kursi di denah 3D</span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
