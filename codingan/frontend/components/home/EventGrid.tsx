'use client';

import { motion } from 'framer-motion';
import { ArrowRight, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import EventCard from './EventCard';
import SectionHeader from '@/components/ui/SectionHeader';

interface EventGridProps {
  events: any[];
  loading: boolean;
  loadError?: boolean;
  onRetry?: () => void;
  activeCategory: string;
}

export default function EventGrid({ events, loading, loadError, onRetry, activeCategory }: EventGridProps) {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 cv-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-12 gap-4">
        <motion.div
          initial={{ opacity: 0, x: -12 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
        >
          <span className="section-label mb-3">Pilihan Terpopuler</span>
          <h2 className="text-display-sm sm:text-display-md font-display text-zinc-900 dark:text-white mt-2 tracking-tight">
            Jelajahi Event Pilihan
          </h2>
          <p className="text-body-sm text-zinc-500 dark:text-zinc-400 mt-1.5">
            {activeCategory ? `Menampilkan kategori ${activeCategory}` : 'Katalog event resmi dengan tiket digital'}
          </p>
        </motion.div>
        <Link href="/events" className="text-xs font-bold text-brand-500 hover:text-brand-400 flex items-center gap-1 transition-colors group">
          Lihat semua event
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      {/* Loading Skeleton */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="frosted-glass p-5 space-y-4 animate-pulse">
              <div className="h-52 rounded-2xl animate-shimmer" style={{ background: 'var(--glass-bg)' }} />
              <div className="h-4 rounded-full w-3/4 animate-shimmer" style={{ background: 'var(--glass-bg)' }} />
              <div className="h-3 rounded-full w-1/2 animate-shimmer" style={{ background: 'var(--glass-bg)' }} />
            </div>
          ))}
        </div>

      /* Gagal memuat */
      ) : loadError ? (
        <div className="text-center py-16 frosted-glass p-8">
          <AlertCircle className="w-12 h-12 mx-auto mb-4" style={{ color: 'var(--text-3)' }} />
          <h3 className="text-heading-sm text-zinc-900 dark:text-white">Event belum bisa dimuat</h3>
          <p className="text-body-sm text-zinc-500 mt-1.5">Server tidak terjangkau. Pastikan backend berjalan di port 3001.</p>
          {onRetry && (
            <button type="button" onClick={onRetry} className="mt-5 rounded-xl bg-[#3CD7F0] px-5 py-2.5 text-xs font-bold text-[#03141A] hover:bg-[#6FE3F5] transition-colors">
              Coba lagi
            </button>
          )}
        </div>

      /* Empty State */
      ) : events.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center py-20 frosted-glass p-8"
        >
          <AlertCircle className="w-14 h-14 mx-auto mb-4" style={{ color: 'var(--text-3)' }} />
          <h3 className="text-heading-sm text-zinc-900 dark:text-white">Tidak ada event ditemukan</h3>
          <p className="text-body-sm text-zinc-500 mt-1.5">Coba gunakan kata kunci atau kategori lain. Yang tampil hanya event yang belum berakhir.</p>
        </motion.div>

      /* Event Grid */
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event, idx) => (
            <EventCard key={event.id} event={event} index={idx} />
          ))}
        </div>
      )}
    </section>
  );
}
