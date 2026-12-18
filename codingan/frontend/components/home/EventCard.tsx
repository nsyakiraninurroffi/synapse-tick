'use client';

import { motion } from 'framer-motion';
import { Calendar, MapPin, ArrowRight, Eye } from 'lucide-react';
import Link from 'next/link';
import clsx from 'clsx';

interface EventCardProps {
  event: any;
  index: number;
}

export default function EventCard({ event, index }: EventCardProps) {
  const lowestPrice = event.seats && event.seats.length > 0
    ? Math.min(...event.seats.map((s: any) => s.harga))
    : 0;
  const hasSeatData = event.seats && event.seats.length > 0;
  const totalQuota = hasSeatData
    ? event.seats.reduce((acc: number, s: any) => acc + (s.kuota || 0), 0)
    : 0;
  const totalSold = hasSeatData
    ? event.seats.reduce((acc: number, s: any) => acc + (s.terisi || 0), 0)
    : 0;
  const occupancy = totalQuota > 0 ? Math.round((totalSold / totalQuota) * 100) : null;
  const isAlmostFull = occupancy !== null && occupancy > 80;

  const dateStr = new Date(event.tanggal).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ delay: index * 0.06, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    >
      <Link
        href={`/event/${event.id}`}
        className="group block frosted-glass overflow-hidden transition-all duration-350 hover:-translate-y-2 hover:shadow-[var(--shadow-xl)]"
      >
        {/* Thumbnail */}
        <div className="relative h-52 overflow-hidden">
          <img
            src={event.bannerUrl || event.logoUrl || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1200&q=80'}
            alt={event.namaEvent || event.nama || 'Event'}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1200&q=80';
            }}
          />
          {/* Overlay gradient */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

          {/* Category badge */}
          <div className="absolute top-3.5 left-3.5">
            <span className="badge-info text-[10px] backdrop-blur-md">
              {event.kategoriEvent || event.kategori || 'Event'}
            </span>
          </div>

          {/* Price & Info */}
          <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between">
            <span className="text-sm font-black text-white font-mono px-3 py-1.5 rounded-xl"
              style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.1)' }}>
              {lowestPrice > 0 ? `Rp ${lowestPrice.toLocaleString('id-ID')}` : 'Gratis'}
            </span>
            <span className="text-caption text-zinc-300 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <Eye className="w-3 h-3" /> Lihat Detail
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="p-5">
          <h3 className="font-display font-bold text-zinc-900 dark:text-white text-base line-clamp-1 group-hover:text-brand-500 transition-colors duration-200">
            {event.namaEvent || event.nama}
          </h3>
          <p className="text-caption text-zinc-500 dark:text-zinc-400 mt-0.5 line-clamp-1">
            {event.organizer?.nama || 'Official Organizer'}
          </p>

          <div className="mt-4 space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: 'var(--state-info-bg)' }}>
                <Calendar className="w-3.5 h-3.5" style={{ color: 'var(--state-info)' }} />
              </div>
              <span className="font-medium">{dateStr}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: 'rgba(168,85,247,0.1)' }}>
                <MapPin className="w-3.5 h-3.5 text-purple-500" />
              </div>
              <span className="truncate font-medium">{event.lokasi}</span>
            </div>
          </div>

          {/* Progress — only when real seat data is available */}
          {occupancy !== null && (
            <div className="mt-4 pt-3.5 border-t" style={{ borderColor: 'var(--divider)' }}>
              <div className="flex justify-between text-caption mb-2">
                <span className="text-zinc-500 dark:text-zinc-400">{totalSold} terjual</span>
                <span className={clsx('font-bold', isAlmostFull ? 'text-rose-500' : 'text-emerald-500')}>
                  {100 - occupancy}% tersisa
                </span>
              </div>
              <div className="progress-bar">
                <div
                  className={isAlmostFull ? 'progress-fill-danger' : 'progress-fill'}
                  style={{ width: `${Math.min(occupancy, 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between mt-4 pt-3.5 border-t" style={{ borderColor: 'var(--divider)' }}>
            <div className="flex gap-1.5">
              {event.seats?.slice(0, 2).map((s: any) => (
                <span key={s.id || s.kategori} className="text-[10px] font-semibold px-2.5 py-1 rounded-full"
                  style={{ background: 'var(--glass-bg)', color: 'rgb(var(--sys-text-secondary))', border: '1px solid var(--glass-border)' }}>
                  {s.kategori}
                </span>
              ))}
            </div>
            <span className="text-xs font-bold text-brand-500 group-hover:translate-x-1 transition-transform duration-200 flex items-center gap-1">
              Beli <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
