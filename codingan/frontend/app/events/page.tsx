'use client';

import { useEffect, useState } from 'react';
import { eventAPI } from '@/lib/api';
import Link from 'next/link';
import { MapPin, Calendar, Users, ArrowRight, Ticket, Search, Grid, List, DollarSign } from 'lucide-react';
import { format, isToday, isThisWeek, isThisMonth } from 'date-fns';
import { id } from 'date-fns/locale';
import clsx from 'clsx';
import { motion } from 'framer-motion';
import { SkeletonEventCard } from '@/components/ui/Skeleton';
import Badge from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

interface Event {
  id: string;
  namaEvent: string;
  lokasi: string;
  tanggal: string;
  kapasitas: number;
  logoUrl: string;
  deskripsi: string;
  seats: Array<{ kategori: string; harga: number; kuota: number }>;
  _count: { tickets: number };
}

export default function EventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });

  // Advanced Filters
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'weekend' | 'month'>('all');
  const [priceFilter, setPriceFilter] = useState<'all' | 'under250' | '250to1m' | 'above1m'>('all');

  const fetchEvents = async (q = '', p = 1) => {
    setLoading(true);
    try {
      const res = await eventAPI.getAll({ search: q, page: p, limit: 9 });
      setEvents(res.data.data);
      setPagination(res.data.pagination);
    } catch {
      console.error('Failed to fetch events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents(search, page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchEvents(search, 1);
  };

  const filteredEvents = events.filter((event) => {
    if (dateFilter === 'today' && !isToday(new Date(event.tanggal))) return false;
    if (dateFilter === 'weekend' && !isThisWeek(new Date(event.tanggal))) return false;
    if (dateFilter === 'month' && !isThisMonth(new Date(event.tanggal))) return false;

    const minPrice = event.seats && event.seats.length > 0 ? Math.min(...event.seats.map((s) => Number(s.harga))) : 0;
    if (priceFilter === 'under250' && minPrice >= 250000) return false;
    if (priceFilter === '250to1m' && (minPrice < 250000 || minPrice > 1000000)) return false;
    if (priceFilter === 'above1m' && minPrice <= 1000000) return false;

    return true;
  });

  return (
    <div className="pt-24 sm:pt-28 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="py-6 text-center max-w-2xl mx-auto space-y-3">
        <Badge variant="accent" size="sm" dot>
          Jelajahi Event
        </Badge>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight" style={{ color: 'var(--text-1)' }}>
          Semua <span style={{ color: '#6366F1' }}>Event & Konser</span>
        </h1>
        <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--text-2)' }}>
          Temukan konser musik, festival, seminar, dan turnamen eksklusif di seluruh Indonesia
        </p>
      </div>

      {/* Search & View Toggle Controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        <form onSubmit={handleSearch} className="flex-1 flex gap-2">
          <div className="flex-1 relative flex items-center">
            <Search
              className="absolute left-3.5 w-4 h-4 pointer-events-none"
              style={{ color: 'var(--text-3)' }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama event, lokasi, atau artis..."
              className="w-full rounded-2xl pl-10 pr-4 py-3 text-sm transition-all duration-200 outline-none"
              style={{
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
                color: 'var(--text-1)',
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = 'var(--accent-border)';
                e.currentTarget.style.background = 'var(--glass-bg-hov)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = 'var(--glass-border)';
                e.currentTarget.style.background = 'var(--glass-bg)';
              }}
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 rounded-2xl font-semibold text-sm text-white flex-shrink-0 transition-all duration-200 active:scale-[0.98]"
            style={{
              background: '#6366F1',
              boxShadow: 'var(--shadow-accent)',
            }}
          >
            Cari
          </button>
        </form>

        {/* View Mode Toggle */}
        <div
          className="flex gap-1 p-1 rounded-2xl self-start flex-shrink-0"
          style={{
            background: 'var(--glass-bg)',
            border: '1px solid var(--glass-border)',
          }}
        >
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={cn(
              'p-2.5 rounded-xl transition-all',
              viewMode === 'grid'
                ? 'bg-[#6366F1] text-white shadow-sm'
                : 'text-[var(--text-3)] hover:text-[var(--text-1)]'
            )}
            title="Grid View"
            aria-label="Grid View"
          >
            <Grid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={cn(
              'p-2.5 rounded-xl transition-all',
              viewMode === 'list'
                ? 'bg-[#6366F1] text-white shadow-sm'
                : 'text-[var(--text-3)] hover:text-[var(--text-1)]'
            )}
            title="List View"
            aria-label="List View"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filter Pills Bar */}
      <div
        className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-4 rounded-2xl backdrop-blur-xl"
        style={{
          background: 'var(--glass-bg)',
          border: '1px solid var(--glass-border)',
        }}
      >
        {/* Date Filters */}
        <div className="flex items-center gap-2 flex-wrap text-xs">
          <span className="font-semibold text-[11px] uppercase tracking-wider flex items-center gap-1 mr-1" style={{ color: 'var(--text-3)' }}>
            <Calendar className="w-3.5 h-3.5 text-[#6366F1]" /> Waktu:
          </span>
          {[
            { id: 'all', label: 'Semua Tanggal' },
            { id: 'today', label: 'Hari Ini' },
            { id: 'weekend', label: 'Minggu Ini' },
            { id: 'month', label: 'Bulan Ini' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setDateFilter(item.id as any)}
              className={cn(
                'px-3 py-1.5 rounded-xl font-semibold transition-all duration-200 text-xs',
                dateFilter === item.id
                  ? 'bg-[#6366F1] text-white shadow-sm'
                  : 'text-[var(--text-2)] hover:text-[var(--text-1)]'
              )}
              style={
                dateFilter !== item.id
                  ? {
                      background: 'var(--glass-bg)',
                      border: '1px solid var(--glass-border)',
                    }
                  : {}
              }
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Price Filters */}
        <div className="flex items-center gap-2 flex-wrap text-xs">
          <span className="font-semibold text-[11px] uppercase tracking-wider flex items-center gap-1 mr-1" style={{ color: 'var(--text-3)' }}>
            <DollarSign className="w-3.5 h-3.5 text-emerald-500" /> Harga:
          </span>
          {[
            { id: 'all', label: 'Semua Harga' },
            { id: 'under250', label: '< Rp 250rb' },
            { id: '250to1m', label: 'Rp 250rb - 1Jt' },
            { id: 'above1m', label: '> Rp 1Jt' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPriceFilter(item.id as any)}
              className={cn(
                'px-3 py-1.5 rounded-xl font-semibold transition-all duration-200 text-xs',
                priceFilter === item.id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-[var(--text-2)] hover:text-[var(--text-1)]'
              )}
              style={
                priceFilter !== item.id
                  ? {
                      background: 'var(--glass-bg)',
                      border: '1px solid var(--glass-border)',
                    }
                  : {}
              }
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results Counter */}
      {!loading && (
        <p className="text-xs" style={{ color: 'var(--text-3)' }}>
          Menampilkan{' '}
          <span className="font-bold" style={{ color: 'var(--text-1)' }}>
            {filteredEvents.length}
          </span>{' '}
          dari{' '}
          <span className="font-bold" style={{ color: 'var(--text-1)' }}>
            {pagination.total}
          </span>{' '}
          event aktif
        </p>
      )}

      {/* Events List / Grid */}
      {loading ? (
        <div
          className={cn(
            'gap-6',
            viewMode === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
              : 'flex flex-col space-y-3'
          )}
        >
          {[...Array(6)].map((_, i) => (
            <SkeletonEventCard key={i} />
          ))}
        </div>
      ) : filteredEvents.length === 0 ? (
        <div
          className="p-12 text-center space-y-3 rounded-3xl"
          style={{
            background: 'var(--glass-bg)',
            border: '1px solid var(--glass-border)',
          }}
        >
          <Ticket className="w-12 h-12 mx-auto" style={{ color: 'var(--text-3)' }} />
          <p className="text-base font-bold" style={{ color: 'var(--text-1)' }}>
            Tidak Ada Event Sesuai Filter
          </p>
          <p className="text-xs" style={{ color: 'var(--text-2)' }}>
            Coba ganti kata kunci pencarian, tanggal, atau range harga di atas.
          </p>
          <button
            type="button"
            onClick={() => {
              setDateFilter('all');
              setPriceFilter('all');
              setSearch('');
              fetchEvents('', 1);
            }}
            className="px-4 py-2 rounded-xl text-xs font-semibold transition-all mt-2"
            style={{
              background: 'var(--accent-soft)',
              color: 'var(--accent-text)',
              border: '1px solid var(--accent-border)',
            }}
          >
            Reset Filter
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map((event, idx) => {
            const minPrice =
              event.seats.length > 0 ? Math.min(...event.seats.map((s) => Number(s.harga))) : 0;
            const totalSold = event._count?.tickets || 0;
            const totalCap = event.seats.reduce((sum, s) => sum + Number(s.kuota), 0);
            const occupancy = totalCap > 0 ? (totalSold / totalCap) * 100 : 0;

            return (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.04 }}
              >
                <Link href={`/event/${event.id}`} className="group block h-full">
                  <div
                    className="h-full flex flex-col justify-between rounded-2xl overflow-hidden transition-all duration-300 group-hover:-translate-y-1.5"
                    style={{
                      background: 'var(--glass-bg)',
                      border: '1px solid var(--glass-border)',
                      boxShadow: 'var(--shadow-sm)',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'var(--glass-bord-h)';
                      e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                      e.currentTarget.style.background = 'var(--glass-bg-hov)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'var(--glass-border)';
                      e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                      e.currentTarget.style.background = 'var(--glass-bg)';
                    }}
                  >
                    <div>
                      <div className="relative h-48 bg-black/5 overflow-hidden">
                        {event.logoUrl ? (
                          <img
                            src={event.logoUrl}
                            alt={event.namaEvent}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Ticket className="w-12 h-12 text-[#6366F1]/30" />
                          </div>
                        )}
                        <div
                          className="absolute top-3 right-3 text-xs font-semibold px-3 py-1 rounded-full backdrop-blur-md"
                          style={{
                            background: 'rgba(99,102,241,0.90)',
                            color: '#ffffff',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                          }}
                        >
                          Mulai Rp {minPrice.toLocaleString('id-ID')}
                        </div>
                      </div>

                      <div className="p-5 space-y-3">
                        <h3
                          className="font-bold text-base line-clamp-1 group-hover:text-[#6366F1] transition-colors"
                          style={{ color: 'var(--text-1)' }}
                        >
                          {event.namaEvent}
                        </h3>
                        <div className="space-y-1.5 text-xs" style={{ color: 'var(--text-2)' }}>
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-[#6366F1] flex-shrink-0" />
                            <span>
                              {format(new Date(event.tanggal), 'EEEE, d MMM yyyy', { locale: id })}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                            <span className="line-clamp-1">{event.lokasi}</span>
                          </div>
                        </div>

                        {/* Occupancy Indicator */}
                        <div className="pt-2">
                          <div
                            className="w-full h-1.5 rounded-full overflow-hidden"
                            style={{ background: 'var(--divider)' }}
                          >
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${Math.min(occupancy, 100)}%`,
                                background: occupancy > 80 ? '#FF453A' : '#34C759',
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div
                      className="p-5 pt-3 flex items-center justify-between mt-auto"
                      style={{ borderTop: '1px solid var(--divider)' }}
                    >
                      <span className="text-[11px]" style={{ color: 'var(--text-3)' }}>
                        {occupancy.toFixed(0)}% kuota terisi
                      </span>
                      <span
                        className="text-xs font-semibold flex items-center gap-1 group-hover:gap-1.5 transition-all"
                        style={{ color: '#6366F1' }}
                      >
                        Beli Tiket <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className="space-y-3">
          {filteredEvents.map((event, idx) => {
            const minPrice =
              event.seats.length > 0 ? Math.min(...event.seats.map((s) => Number(s.harga))) : 0;
            return (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.03 }}
              >
                <Link href={`/event/${event.id}`} className="group block">
                  <div
                    className="p-4 rounded-2xl flex items-center gap-4 transition-all duration-300 group-hover:-translate-y-0.5"
                    style={{
                      background: 'var(--glass-bg)',
                      border: '1px solid var(--glass-border)',
                      boxShadow: 'var(--shadow-sm)',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'var(--glass-bord-h)';
                      e.currentTarget.style.background = 'var(--glass-bg-hov)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'var(--glass-border)';
                      e.currentTarget.style.background = 'var(--glass-bg)';
                    }}
                  >
                    <div className="w-20 h-20 rounded-xl overflow-hidden bg-black/5 shrink-0">
                      {event.logoUrl ? (
                        <img
                          src={event.logoUrl}
                          alt={event.namaEvent}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Ticket className="w-8 h-8 text-[#6366F1]/30" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3
                        className="font-bold text-base truncate group-hover:text-[#6366F1] transition-colors"
                        style={{ color: 'var(--text-1)' }}
                      >
                        {event.namaEvent}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 text-xs mt-1" style={{ color: 'var(--text-2)' }}>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-[#6366F1]" />
                          {format(new Date(event.tanggal), 'd MMM yyyy', { locale: id })}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-amber-500" />
                          <span className="truncate">{event.lokasi}</span>
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold" style={{ color: '#6366F1' }}>
                        Rp {minPrice.toLocaleString('id-ID')}
                      </p>
                      <span
                        className="text-xs font-semibold flex items-center justify-end gap-1 mt-1"
                        style={{ color: 'var(--text-2)' }}
                      >
                        Pesan <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Pagination Controls */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-6">
          <button
            type="button"
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page === 1}
            className="px-4 py-2 rounded-xl text-xs font-semibold transition-all disabled:opacity-40"
            style={{
              background: 'var(--glass-bg)',
              border: '1px solid var(--glass-border)',
              color: 'var(--text-1)',
            }}
          >
            ← Sebelumnya
          </button>

          <div className="flex gap-1.5">
            {[...Array(pagination.totalPages)].map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setPage(i + 1)}
                className={cn(
                  'w-8 h-8 rounded-xl text-xs font-bold transition-all',
                  page === i + 1
                    ? 'bg-[#6366F1] text-white shadow-sm'
                    : 'text-[var(--text-2)] hover:text-[var(--text-1)]'
                )}
                style={
                  page !== i + 1
                    ? {
                        background: 'var(--glass-bg)',
                        border: '1px solid var(--glass-border)',
                      }
                    : {}
                }
              >
                {i + 1}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setPage(Math.min(pagination.totalPages, page + 1))}
            disabled={page === pagination.totalPages}
            className="px-4 py-2 rounded-xl text-xs font-semibold transition-all disabled:opacity-40"
            style={{
              background: 'var(--glass-bg)',
              border: '1px solid var(--glass-border)',
              color: 'var(--text-1)',
            }}
          >
            Berikutnya →
          </button>
        </div>
      )}
    </div>
  );
}
