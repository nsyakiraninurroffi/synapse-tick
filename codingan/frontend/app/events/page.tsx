'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { eventAPI } from '@/lib/api';
import { EVENT_CATEGORIES, type IndonesianEvent } from '@/lib/data/indonesianEvents';
import {
  Search, Calendar, MapPin, Users, Ticket, ArrowRight, Grid, List,
  DollarSign, Filter, X, ArrowUpDown, ShieldCheck, Check, Clock,
  Sparkles, Music, PartyPopper, Trophy, Mic2, Palette, Film, Laugh,
  Utensils, Flame, Zap, ArrowLeft, RefreshCw
} from 'lucide-react';
import { format, isThisMonth, isThisWeek, parseISO } from 'date-fns';
import { id } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import Badge from '@/components/ui/Badge';

// Category Icon Mapping
const CATEGORY_ICONS: Record<string, any> = {
  all: Sparkles,
  konser: Music,
  festival: PartyPopper,
  olahraga: Trophy,
  seminar: Mic2,
  exhibition: Palette,
  theater: Film,
  lainnya: Laugh,
  workshop: Utensils,
};

// Category Badge Color Mapping
const CATEGORY_STYLES: Record<string, { label: string; badge: string; border: string; glow: string }> = {
  konser: { label: 'Konser Musik', badge: 'bg-violet-500/15 text-violet-300 border-violet-500/30', border: 'hover:border-violet-500/40', glow: 'rgba(30,166,196, 0.15)' },
  festival: { label: 'Festival Musik & Seni', badge: 'bg-pink-500/15 text-pink-300 border-pink-500/30', border: 'hover:border-pink-500/40', glow: 'rgba(255,111,89, 0.15)' },
  olahraga: { label: 'Olahraga & Turnamen', badge: 'bg-blue-500/15 text-blue-300 border-blue-500/30', border: 'hover:border-blue-500/40', glow: 'rgba(59, 130, 246, 0.15)' },
  seminar: { label: 'Seminar & Tech', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', border: 'hover:border-emerald-500/40', glow: 'rgba(16, 185, 129, 0.15)' },
  exhibition: { label: 'Pameran & Expo', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30', border: 'hover:border-amber-500/40', glow: 'rgba(245, 158, 11, 0.15)' },
  theater: { label: 'Teater & Drama', badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30', border: 'hover:border-rose-500/40', glow: 'rgba(225, 29, 72, 0.15)' },
  lainnya: { label: 'Stand-Up Comedy', badge: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30', border: 'hover:border-yellow-500/40', glow: 'rgba(234, 179, 8, 0.15)' },
  workshop: { label: 'Workshop & Kuliner', badge: 'bg-teal-500/15 text-teal-300 border-teal-500/30', border: 'hover:border-teal-500/40', glow: 'rgba(20, 184, 166, 0.15)' },
};

export default function EventsPage() {
  // Data hanya dari backend. Tidak ada data statis cadangan supaya tampilan selalu sama dengan database.
  const [events, setEvents] = useState<IndonesianEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // Filters State
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'this_month' | 'this_week' | 'year_2026'>('all');
  const [priceFilter, setPriceFilter] = useState<'all' | 'under250' | '250to1m' | 'above1m'>('all');
  const [sortBy, setSortBy] = useState<'date_asc' | 'price_asc' | 'price_desc' | 'popular' | 'name_asc'>('date_asc');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const fetchEvents = async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await eventAPI.getAll({ limit: 50 });
      const apiEvents = res.data?.data;
      if (Array.isArray(apiEvents)) {
        // Map backend events and normalize format
        const mapped: IndonesianEvent[] = apiEvents.map((e: any) => ({
          id: e.id,
          namaEvent: e.namaEvent,
          lokasi: e.lokasi,
          lokasiDetail: e.lokasiDetail,
          tanggal: e.tanggal,
          tanggalSelesai: e.tanggalSelesai,
          jamBuka: e.jamBuka,
          jamTutup: e.jamTutup,
          kapasitas: e.kapasitas || 10000,
          kategoriEvent: e.kategoriEvent || 'konser',
          seatingType: e.seatingType || 'zone',
          logoUrl: e.logoUrl || 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800&q=80',
          bannerUrl: e.bannerUrl || e.logoUrl || 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=1200&q=80',
          deskripsi: e.deskripsi || '',
          syaratKetentuan: e.syaratKetentuan || 'Wajib membawa E-KTP asli yang sesuai dengan nama pada tiket.',
          minAge: e.minAge,
          maxTicketPerUser: e.maxTicketPerUser || 4,
          organizer: {
            nama: e.organizer?.nama || 'Promotor Resmi SynapseTick',
            email: e.organizer?.email,
            verified: true,
          },
          seats: Array.isArray(e.seats) ? e.seats.map((s: any) => ({
            id: s.id,
            kategori: s.kategori,
            harga: Number(s.harga),
            kuota: Number(s.kuota),
            deskripsi: s.deskripsi,
            benefits: typeof s.benefits === 'string' ? JSON.parse(s.benefits || '[]') : (s.benefits || []),
            warna: s.warna,
          })) : [],
          _count: {
            tickets: e._count?.tickets || 0,
          },
        }));
        setEvents(mapped);
      } else {
        throw new Error('Format respons event tidak dikenali');
      }
    } catch {
      setEvents([]);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  // Category event counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: events.length };
    events.forEach((e) => {
      const cat = e.kategoriEvent;
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return counts;
  }, [events]);

  // Filtering & Sorting
  const filteredEvents = useMemo(() => {
    return events
      .filter((ev) => {
        // Category Filter
        if (activeCategory !== 'all' && ev.kategoriEvent !== activeCategory) {
          return false;
        }

        // Search Filter (name, venue, city, description)
        if (search.trim()) {
          const q = search.toLowerCase();
          const matchName = ev.namaEvent.toLowerCase().includes(q);
          const matchLoc = ev.lokasi.toLowerCase().includes(q);
          const matchOrganizer = ev.organizer.nama.toLowerCase().includes(q);
          const matchDesc = ev.deskripsi.toLowerCase().includes(q);
          if (!matchName && !matchLoc && !matchOrganizer && !matchDesc) {
            return false;
          }
        }

        // Date Filter
        if (dateFilter !== 'all') {
          const evDate = new Date(ev.tanggal);
          if (dateFilter === 'this_week' && !isThisWeek(evDate)) return false;
          if (dateFilter === 'this_month' && !isThisMonth(evDate)) return false;
          if (dateFilter === 'year_2026' && evDate.getFullYear() !== 2026) return false;
        }

        // Price Filter
        const minPrice = ev.seats && ev.seats.length > 0 ? Math.min(...ev.seats.map((s) => s.harga)) : 0;
        if (priceFilter === 'under250' && minPrice >= 250000) return false;
        if (priceFilter === '250to1m' && (minPrice < 250000 || minPrice > 1000000)) return false;
        if (priceFilter === 'above1m' && minPrice <= 1000000) return false;

        return true;
      })
      .sort((a, b) => {
        const minPriceA = a.seats.length > 0 ? Math.min(...a.seats.map((s) => s.harga)) : 0;
        const minPriceB = b.seats.length > 0 ? Math.min(...b.seats.map((s) => s.harga)) : 0;
        const dateA = new Date(a.tanggal).getTime();
        const dateB = new Date(b.tanggal).getTime();
        const ticketsA = a._count?.tickets || 0;
        const ticketsB = b._count?.tickets || 0;

        if (sortBy === 'date_asc') return dateA - dateB;
        if (sortBy === 'price_asc') return minPriceA - minPriceB;
        if (sortBy === 'price_desc') return minPriceB - minPriceA;
        if (sortBy === 'popular') return ticketsB - ticketsA;
        if (sortBy === 'name_asc') return a.namaEvent.localeCompare(b.namaEvent);
        return 0;
      });
  }, [events, activeCategory, search, dateFilter, priceFilter, sortBy]);

  const hasActiveFilters = search || activeCategory !== 'all' || dateFilter !== 'all' || priceFilter !== 'all';

  const handleResetFilters = () => {
    setSearch('');
    setActiveCategory('all');
    setDateFilter('all');
    setPriceFilter('all');
    setSortBy('date_asc');
  };

  return (
    <div className="min-h-screen pt-24 sm:pt-28 pb-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8 relative">
      {/* Background Ambient Aura */}
      <div
        className="absolute top-10 left-1/2 -translate-x-1/2 w-[700px] h-[350px] rounded-full pointer-events-none blur-[140px] -z-10"
        style={{ background: 'radial-gradient(ellipse, rgba(60,215,240,0.14) 0%, rgba(255,111,89,0.05) 60%, transparent 80%)' }}
      />

      {/* ── 1. Hero Header Section ── */}
      <div className="text-center max-w-3xl mx-auto space-y-4 pt-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-indigo-500/10 border border-indigo-500/25 text-indigo-400 backdrop-blur-md">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
          <span>Katalog Event & Tiket Resmi Indonesia 2026</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
          Eksplorasi Tiket Event <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-400 bg-clip-text text-transparent">Terbaik</span> di Indonesia
        </h1>

        <p className="text-sm sm:text-base text-zinc-400 max-w-2xl mx-auto leading-relaxed">
          Temukan tiket konser musik akbar, festival seni legendaris, laga kualifikasi timnas di GBK, konferensi teknologi, hingga pameran otomotif dengan tiket digital ber-QR dinamis.
        </p>

        {/* Feature Badges */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2 text-xs text-zinc-300">
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-xl clear-glass border border-white/10 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Tiket Digital Resmi
          </span>
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-xl clear-glass border border-white/10 font-medium">
            <Zap className="w-3.5 h-3.5 text-amber-400" /> QR Diperbarui Otomatis
          </span>
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-xl clear-glass border border-white/10 font-medium">
            <Ticket className="w-3.5 h-3.5 text-indigo-400" /> Cashless E-Wallet Venue
          </span>
        </div>
      </div>

      {/* ── 2. Category Filter Pills Bar (Horizontal Scrollable) ── */}
      <div className="relative">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none snap-x">
          {EVENT_CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.id] || Sparkles;
            const isSelected = activeCategory === cat.id;
            const count = categoryCounts[cat.id] || 0;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={cn(
                  'flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-semibold whitespace-nowrap transition-all duration-200 snap-start shrink-0 border',
                  isSelected
                    ? 'bg-indigo-600 text-[#03141A] border-indigo-500 shadow-lg shadow-indigo-600/30 scale-[1.02]'
                    : 'clear-glass text-zinc-300 hover:text-white hover:border-white/20 hover:bg-white/5'
                )}
              >
                <Icon className={cn('w-4 h-4', isSelected ? 'text-white' : 'text-zinc-400')} />
                <span>{cat.label}</span>
                <span
                  className={cn(
                    'text-[10px] px-1.5 py-0.5 rounded-full font-mono',
                    isSelected ? 'bg-white/20 text-white' : 'bg-white/10 text-zinc-400'
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── 3. Search & Comprehensive Filter Controls ── */}
      <div className="p-4 sm:p-5 rounded-3xl clear-glass border border-white/10 space-y-4 backdrop-blur-2xl">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          {/* Search Input */}
          <div className="flex-1 relative flex items-center">
            <Search className="absolute left-4 w-4 h-4 text-zinc-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari artis (Sheila on 7, Dewa 19, Hindia), stadion GBK, JIS, ICE BSD, atau kategori..."
              className="w-full bg-white/5 border border-white/10 rounded-2xl pl-11 pr-10 py-3 text-xs sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-all"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3.5 p-1 text-zinc-400 hover:text-white rounded-full hover:bg-white/10"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Quick Actions (Sort & View Mode) */}
          <div className="flex items-center gap-2 justify-between md:justify-end">
            {/* Sort Selector */}
            <div className="relative flex items-center">
              <ArrowUpDown className="absolute left-3 w-3.5 h-3.5 text-zinc-400 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-white/5 border border-white/10 rounded-2xl pl-9 pr-8 py-3 text-xs font-semibold text-zinc-200 appearance-none focus:outline-none focus:border-indigo-500 cursor-pointer hover:bg-white/10 transition-all"
              >
                <option value="date_asc" className="bg-zinc-900 text-white">Waktu Terdekat</option>
                <option value="price_asc" className="bg-zinc-900 text-white">Harga Terendah</option>
                <option value="price_desc" className="bg-zinc-900 text-white">Harga Tertinggi</option>
                <option value="popular" className="bg-zinc-900 text-white">Paling Populer</option>
                <option value="name_asc" className="bg-zinc-900 text-white">Abjad Nama (A-Z)</option>
              </select>
            </div>

            {/* View Mode Switcher */}
            <div className="flex items-center bg-white/5 border border-white/10 p-1 rounded-2xl">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={cn(
                  'p-2 rounded-xl transition-all',
                  viewMode === 'grid' ? 'bg-indigo-600 text-[#03141A] shadow-sm' : 'text-zinc-400 hover:text-white'
                )}
                title="Tampilan Grid"
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={cn(
                  'p-2 rounded-xl transition-all',
                  viewMode === 'list' ? 'bg-indigo-600 text-[#03141A] shadow-sm' : 'text-zinc-400 hover:text-white'
                )}
                title="Tampilan List"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Filter Pills: Waktu & Harga */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1 mr-1">
              <Calendar className="w-3.5 h-3.5 text-indigo-400" /> Waktu:
            </span>
            {[
              { id: 'all', label: 'Semua Waktu' },
              { id: 'this_month', label: 'Bulan Ini' },
              { id: 'this_week', label: 'Minggu Ini' },
              { id: 'year_2026', label: 'Tahun 2026' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setDateFilter(item.id as any)}
                className={cn(
                  'px-3 py-1.5 rounded-xl font-medium transition-all text-xs border',
                  dateFilter === item.id
                    ? 'bg-indigo-600/30 text-indigo-300 border-indigo-500/50 shadow-sm'
                    : 'bg-white/5 text-zinc-400 border-transparent hover:text-white hover:bg-white/10'
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1 mr-1">
              <DollarSign className="w-3.5 h-3.5 text-emerald-400" /> Harga:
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
                  'px-3 py-1.5 rounded-xl font-medium transition-all text-xs border',
                  priceFilter === item.id
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-sm'
                    : 'bg-white/5 text-zinc-400 border-transparent hover:text-white hover:bg-white/10'
                )}
              >
                {item.label}
              </button>
            ))}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 transition-all ml-1 flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Reset Filter
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── 4. Results Counter Header ── */}
      <div className="flex items-center justify-between text-xs text-zinc-400 px-1">
        <p>
          Menampilkan <span className="font-bold text-white">{filteredEvents.length}</span> event pilihan di Indonesia
          {activeCategory !== 'all' && (
            <span> • Kategori <span className="text-indigo-400 font-semibold">{CATEGORY_STYLES[activeCategory]?.label || activeCategory}</span></span>
          )}
        </p>
        <span className="text-zinc-500">Tiket Resmi Terverifikasi</span>
      </div>

      {/* ── 5. Events Display (Grid vs List) ── */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-96 rounded-3xl clear-glass animate-pulse border border-white/5" />
          ))}
        </div>
      ) : loadError ? (
        <div className="p-10 text-center space-y-4 rounded-3xl clear-glass border border-white/10 max-w-md mx-auto">
          <h3 className="text-lg font-bold text-white">Event belum bisa dimuat</h3>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Server tidak terjangkau. Pastikan backend berjalan di port 3001, lalu coba lagi.
          </p>
          <button type="button" onClick={fetchEvents} className="px-5 py-2.5 rounded-2xl bg-[#3CD7F0] text-[#03141A] font-bold text-xs hover:bg-[#6FE3F5] transition-colors">
            Coba lagi
          </button>
        </div>
      ) : events.length === 0 ? (
        <div className="p-10 text-center space-y-2 rounded-3xl clear-glass border border-white/10 max-w-md mx-auto">
          <h3 className="text-lg font-bold text-white">Belum ada event yang akan datang</h3>
          <p className="text-xs text-zinc-400 leading-relaxed">Event baru akan muncul di sini setelah organizer mempublikasikannya.</p>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="p-12 text-center space-y-4 rounded-3xl clear-glass border border-white/10 max-w-md mx-auto">
          <div className="w-16 h-16 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto text-indigo-400">
            <Ticket className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white">Tidak Ada Event Ditemukan</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Coba sesuaikan kata kunci pencarian, rentang tanggal, atau filter harga untuk menemukan event lainnya.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-5 py-2.5 rounded-2xl bg-indigo-600 text-[#03141A] font-semibold text-xs hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-600/30"
          >
            Tampilkan Semua Event
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* ── GRID VIEW ── */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map((ev, idx) => {
            const minPrice = ev.seats.length > 0 ? Math.min(...ev.seats.map((s) => s.harga)) : 0;
            const totalCap = ev.seats.reduce((sum, s) => sum + s.kuota, 0) || ev.kapasitas || 0;
            const totalSold = ev._count?.tickets || 0;
            // Only derive occupancy from real sales data — never fabricate urgency.
            const occupancy = totalCap > 0 && totalSold > 0
              ? Math.min(100, Math.round((totalSold / totalCap) * 100))
              : null;
            const catStyle = CATEGORY_STYLES[ev.kategoriEvent] || CATEGORY_STYLES.konser;
            const Icon = CATEGORY_ICONS[ev.kategoriEvent] || Music;

            return (
              <motion.div
                key={ev.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: Math.min(0.25, idx * 0.04) }}
                className="group flex flex-col justify-between rounded-3xl overflow-hidden clear-glass border border-white/10 hover:border-white/20 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl"
                style={{
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.37)',
                }}
              >
                <div>
                  {/* Top Media Banner */}
                  <div className="relative aspect-[16/10] overflow-hidden bg-zinc-900">
                    <img
                      src={ev.bannerUrl || ev.logoUrl}
                      alt={ev.namaEvent}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&q=80';
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/30 to-transparent" />

                    {/* Floating Category Pill (Top-Left) */}
                    <div className="absolute top-3.5 left-3.5 flex items-center gap-1.5">
                      <span className={cn('px-3 py-1 rounded-full text-[11px] font-bold border backdrop-blur-md flex items-center gap-1', catStyle.badge)}>
                        <Icon className="w-3 h-3" />
                        {catStyle.label}
                      </span>
                      {ev.minAge && (
                        <span className="px-2 py-1 rounded-full text-[10px] font-bold bg-black/60 text-amber-300 border border-amber-500/30 backdrop-blur-md">
                          {ev.minAge}+
                        </span>
                      )}
                    </div>

                    {/* Floating Price Pill (Top-Right) */}
                    <div className="absolute top-3.5 right-3.5 px-3 py-1 rounded-full text-xs font-extrabold bg-indigo-600/90 text-[#03141A] border border-indigo-400/40 backdrop-blur-md shadow-lg">
                      Mulai Rp {minPrice.toLocaleString('id-ID')}
                    </div>

                    {/* Status Pill (Bottom-Right over Image) */}
                    <div className="absolute bottom-3 right-3">
                      {occupancy !== null && occupancy > 75 ? (
                        <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/80 text-white border border-rose-400/30 backdrop-blur-md">
                          <Flame className="w-3 h-3 text-amber-300" /> Fast Selling ({100 - occupancy}% Sisa)
                        </span>
                      ) : occupancy !== null && occupancy > 50 ? (
                        <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/80 text-white border border-amber-400/30 backdrop-blur-md">
                          <Zap className="w-3 h-3 text-yellow-200" /> Kuota Terbatas
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/80 text-white border border-emerald-400/30 backdrop-blur-md">
                          <Check className="w-3 h-3" /> Tiket Tersedia
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Content Body */}
                  <div className="p-5 space-y-3.5">
                    {/* Organizer verified tag */}
                    <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                      <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                      <span className="font-medium truncate">{ev.organizer.nama}</span>
                    </div>

                    {/* Event Title */}
                    <Link href={`/event/${ev.id}`}>
                      <h3 className="font-bold text-base text-white group-hover:text-indigo-400 transition-colors line-clamp-2 leading-snug">
                        {ev.namaEvent}
                      </h3>
                    </Link>

                    {/* Date & Venue Metadata */}
                    <div className="space-y-2 text-xs text-zinc-300 pt-1">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                        <span className="font-medium">
                          {format(new Date(ev.tanggal), 'EEEE, d MMMM yyyy', { locale: id })}
                        </span>
                      </div>
                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <span className="line-clamp-1 text-zinc-400">{ev.lokasi}</span>
                      </div>
                    </div>

                    {/* Seat Tier Tags Preview */}
                    {ev.seats && ev.seats.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {ev.seats.slice(0, 3).map((st, sIdx) => (
                          <span
                            key={sIdx}
                            className="text-[10px] font-medium px-2 py-0.5 rounded-lg bg-white/5 border border-white/10 text-zinc-400"
                          >
                            {st.kategori}
                          </span>
                        ))}
                        {ev.seats.length > 3 && (
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-lg bg-white/5 text-zinc-500">
                            +{ev.seats.length - 3} tier
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="p-5 pt-3 border-t border-white/10 flex items-center justify-between mt-auto bg-white/[0.02]">
                  <div className="space-y-0.5">
                    <p className="text-[10px] text-zinc-400 uppercase tracking-wider">Mulai Dari</p>
                    <p className="text-sm font-extrabold text-white">
                      Rp {minPrice.toLocaleString('id-ID')}
                    </p>
                  </div>

                  <Link
                    href={`/event/${ev.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#03141A] bg-indigo-600 hover:bg-indigo-500 transition-all shadow-md shadow-indigo-600/20 group-hover:gap-2"
                  >
                    <span>Pilih Tiket</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        /* ── LIST VIEW ── */
        <div className="space-y-3.5">
          {filteredEvents.map((ev, idx) => {
            const minPrice = ev.seats.length > 0 ? Math.min(...ev.seats.map((s) => s.harga)) : 0;
            const catStyle = CATEGORY_STYLES[ev.kategoriEvent] || CATEGORY_STYLES.konser;
            const Icon = CATEGORY_ICONS[ev.kategoriEvent] || Music;

            return (
              <motion.div
                key={ev.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(0.2, idx * 0.03) }}
                className="group clear-glass rounded-3xl border border-white/10 hover:border-white/20 p-4 sm:p-5 transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4"
              >
                {/* Thumbnail & Title */}
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className="relative w-24 sm:w-28 aspect-square rounded-2xl overflow-hidden shrink-0 bg-zinc-900 border border-white/10">
                    <img
                      src={ev.logoUrl || ev.bannerUrl}
                      alt={ev.namaEvent}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80';
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>

                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={cn('px-2.5 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1', catStyle.badge)}>
                        <Icon className="w-3 h-3" />
                        {catStyle.label}
                      </span>
                      <span className="text-[11px] text-zinc-400 flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                        {ev.organizer.nama}
                      </span>
                    </div>

                    <Link href={`/event/${ev.id}`}>
                      <h3 className="text-base font-bold text-white group-hover:text-indigo-400 transition-colors truncate">
                        {ev.namaEvent}
                      </h3>
                    </Link>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
                      <span className="flex items-center gap-1.5 text-zinc-300">
                        <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                        {format(new Date(ev.tanggal), 'd MMMM yyyy', { locale: id })}
                      </span>
                      <span className="flex items-center gap-1.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-amber-400" />
                        {ev.lokasi}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Price & Action */}
                <div className="flex items-center justify-between md:justify-end gap-6 pt-3 md:pt-0 border-t md:border-t-0 border-white/5">
                  <div className="text-left md:text-right">
                    <p className="text-[10px] text-zinc-400 uppercase tracking-wider">Mulai Dari</p>
                    <p className="text-base font-extrabold text-white">
                      Rp {minPrice.toLocaleString('id-ID')}
                    </p>
                  </div>

                  <Link
                    href={`/event/${ev.id}`}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold text-[#03141A] bg-indigo-600 hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-600/30"
                  >
                    <span>Pilih Kursi</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
