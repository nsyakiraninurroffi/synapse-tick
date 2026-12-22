'use client';

import HandNote from '@/components/ui/HandNote';
import { useEffect, useState, useMemo } from 'react';
import { eventAPI } from '@/lib/api';
import { EVENT_CATEGORIES, type IndonesianEvent } from '@/lib/data/indonesianEvents';
import { Search, X } from 'lucide-react';
import { isThisMonth, isThisWeek } from 'date-fns';
import { cn } from '@/lib/utils';
import EventCard from '@/components/home/EventCard';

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
          seated: Boolean(e.seated),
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

  const selectCls = 'input-field w-auto min-w-[9rem] cursor-pointer py-2.5 pr-8 text-[13px]';

  return (
    <div className="mx-auto min-h-screen max-w-7xl px-4 pb-24 pt-28 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-5xl sm:text-7xl">Semua event</h1>
          <HandNote className="mt-2">mau nonton apa akhir pekan ini?</HandNote>
        </div>
        {!loading && !loadError && (
          <p className="pb-1.5 text-sm" style={{ color: 'var(--text-2)' }}>
            {filteredEvents.length} dari {events.length} event
          </p>
        )}
      </header>

      {/* Kategori: tab teks dengan garis bawah */}
      <nav aria-label="Kategori" className="mt-8 flex gap-6 overflow-x-auto border-b [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ borderColor: 'var(--divider)' }}>
        {EVENT_CATEGORIES.map((cat) => {
          const isSelected = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={cn(
                'relative flex-shrink-0 whitespace-nowrap pb-3 text-sm font-medium transition-colors',
                isSelected ? 'text-[var(--text-1)]' : 'text-[var(--text-2)] hover:text-[var(--text-1)]'
              )}
            >
              {cat.label}
              <span className="ml-1.5 text-xs" style={{ color: 'var(--text-3)' }}>{categoryCounts[cat.id] || 0}</span>
              {isSelected && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-[var(--brand-primary)]" />}
            </button>
          );
        })}
      </nav>

      {/* Pencarian dan penyaring dalam satu baris */}
      <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: 'var(--text-3)' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama event, artis, atau kota"
            aria-label="Cari event"
            className="input-field pl-10 pr-10"
          />
          {search && (
            <button type="button" onClick={() => setSearch('')} aria-label="Hapus pencarian" className="absolute right-3 top-1/2 -translate-y-1/2 p-1" style={{ color: 'var(--text-3)' }}>
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Waktu" value={dateFilter} onChange={(e) => setDateFilter(e.target.value as any)} className={selectCls}>
            <option value="all">Semua waktu</option>
            <option value="this_week">Minggu ini</option>
            <option value="this_month">Bulan ini</option>
            <option value="year_2026">Tahun 2026</option>
          </select>
          <select aria-label="Harga" value={priceFilter} onChange={(e) => setPriceFilter(e.target.value as any)} className={selectCls}>
            <option value="all">Semua harga</option>
            <option value="under250">Di bawah Rp 250 rb</option>
            <option value="250to1m">Rp 250 rb sampai 1 jt</option>
            <option value="above1m">Di atas Rp 1 jt</option>
          </select>
          <select aria-label="Urutkan" value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} className={selectCls}>
            <option value="date_asc">Terdekat</option>
            <option value="price_asc">Harga terendah</option>
            <option value="price_desc">Harga tertinggi</option>
            <option value="popular">Paling laku</option>
            <option value="name_asc">Nama A sampai Z</option>
          </select>
          {hasActiveFilters && (
            <button type="button" onClick={handleResetFilters} className="px-2 text-[13px] font-semibold hover:underline" style={{ color: 'var(--accent-text)' }}>
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="mt-8">
        {loading ? (
          <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <div key={i}>
                <div className="aspect-[4/3] animate-pulse rounded-lg" style={{ background: 'var(--glass-bg)' }} />
                <div className="mt-3 h-4 w-1/3 animate-pulse rounded" style={{ background: 'var(--glass-bg)' }} />
                <div className="mt-2 h-6 w-3/4 animate-pulse rounded" style={{ background: 'var(--glass-bg)' }} />
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div className="max-w-md rounded-lg border p-6" style={{ borderColor: 'var(--glass-border)' }}>
            <h3 className="text-lg">Event belum bisa dimuat</h3>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-2)' }}>Server tidak terjangkau. Pastikan backend berjalan di port 3001, lalu coba lagi.</p>
            <button type="button" onClick={fetchEvents} className="btn-primary btn-sm mt-4">Coba lagi</button>
          </div>
        ) : events.length === 0 ? (
          <div className="max-w-md rounded-lg border p-6" style={{ borderColor: 'var(--glass-border)' }}>
            <h3 className="text-lg">Belum ada event yang akan datang</h3>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-2)' }}>Event baru muncul di sini setelah penyelenggara mempublikasikannya.</p>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="max-w-md rounded-lg border p-6" style={{ borderColor: 'var(--glass-border)' }}>
            <h3 className="text-lg">Tidak ada event yang cocok</h3>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-2)' }}>Ubah kata kunci, waktu, atau harga untuk melihat event lain.</p>
            <button type="button" onClick={handleResetFilters} className="btn-secondary btn-sm mt-4">Tampilkan semua event</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((ev) => (
              <EventCard key={ev.id} event={ev} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
