'use client';

import { memo, useState, useEffect } from 'react';
import Link from 'next/link';
import { eventAPI } from '@/lib/api';
import HeroSection from '@/components/home/HeroSection';
import HeroStadiumSection, { type StadiumHeroEvent } from '@/components/home/HeroStadiumSection';
import EventGrid from '@/components/home/EventGrid';
import Wordmark from '@/components/home/Wordmark';

/* Bagian statis di bawah daftar event: dibungkus memo supaya mengetik di kolom cari tidak merendernya ulang. */
const OrganizerBand = memo(function OrganizerBand() {
  return (
    <section className="border-t" style={{ borderColor: 'var(--divider)' }}>
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:px-6 md:grid-cols-[1.2fr_1fr] lg:px-8">
        <div>
          <h2 className="text-4xl sm:text-5xl">Punya event sendiri?</h2>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed" style={{ color: 'var(--text-2)' }}>
            Buka penjualan tiket, atur denah kursi, dan pantau penjualan dari satu dashboard. Petugas gerbang memindai QR langsung dari ponsel, dan dana penjualan bisa ditarik ke rekening setelah event berjalan.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/register" className="btn-primary">Daftar sebagai penyelenggara</Link>
            <Link href="/contact" className="btn-secondary">Hubungi kami</Link>
          </div>
        </div>
        <dl className="grid content-start gap-5 text-sm md:pl-8">
          {[
            ['Penonton', 'Pilih kursi, bayar, tiket QR langsung aktif di akun.'],
            ['Petugas gerbang', 'Pindai QR atau masukkan kode manual, hasilnya langsung terlihat.'],
            ['Vendor', 'Terima pembayaran dari saldo e-wallet pengunjung di booth.'],
          ].map(([k, v]) => (
            <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-3 border-t pt-4" style={{ borderColor: 'var(--divider)' }}>
              <dt className="font-semibold">{k}</dt>
              <dd style={{ color: 'var(--text-2)' }}>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
});

/* ══════════════════════════════════════════════════════════════════════════
   HOMEPAGE
   ══════════════════════════════════════════════════════════════════════════ */

export default function HomePage() {
  /* ── State ── */
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('');
  // Event berdenah kursi 3D (kalau ada) tampil sebagai hero stadion
  const [stadiumEvent, setStadiumEvent] = useState<StadiumHeroEvent | null>(null);

  /* ── Fetch events ── */
  const fetchEvents = async (q = '', cat = '') => {
    setLoading(true);
    try {
      const res = await eventAPI.getAll({ search: q, kategori: CATEGORY_VALUE[cat] || '', limit: 6 });
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      setEvents(list);
      setLoadError(false);
    } catch {
      setEvents([]);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchEvents(); }, []);

  useEffect(() => {
    eventAPI.getAll({ seated: 1, limit: 5 })
      .then((res) => {
        const e = (res.data?.data || []).find((x: any) => x.seated && new Date(x.tanggal) > new Date());
        if (!e) return;
        const prices = (e.seats || []).map((s: any) => Number(s.harga)).filter((n: number) => n > 0);
        setStadiumEvent({ id: e.id, nama: e.namaEvent, lokasi: e.lokasi, tanggal: e.tanggal, hargaMulai: prices.length ? Math.min(...prices) : 0 });
      })
      .catch(() => { /* tanpa event berdenah: hero standar */ });
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchEvents(search, activeCategory);
  };

  const handleCategory = (val: string) => {
    const next = activeCategory === val ? '' : val;
    setActiveCategory(next);
    fetchEvents(search, next);
  };

  // Label kategori di UI -> nilai EventCategory di database
  const CATEGORY_VALUE: Record<string, string> = {
    'Konser': 'konser', 'Festival': 'festival', 'Olahraga': 'olahraga', 'Seminar': 'seminar',
    'Pameran': 'exhibition', 'Teater': 'theater', 'Stand-Up Comedy': 'lainnya', 'Workshop': 'workshop',
  };

  const categories = ['Konser', 'Festival', 'Olahraga', 'Seminar', 'Pameran', 'Teater', 'Stand-Up Comedy', 'Workshop'];

  /* ── Render ── */
  return (
    <div className="pt-20 overflow-x-hidden">

      <Wordmark />

      {/* 1. Hero */}
      {stadiumEvent ? (
        <HeroStadiumSection
          event={stadiumEvent}
          search={search}
          setSearch={setSearch}
          handleSearch={handleSearch}
          activeCategory={activeCategory}
          handleCategory={handleCategory}
          categories={categories}
        />
      ) : (
        <HeroSection
          search={search}
          setSearch={setSearch}
          handleSearch={handleSearch}
          activeCategory={activeCategory}
          handleCategory={handleCategory}
          categories={categories}
        />
      )}

      {/* 3. Event Grid */}
      <EventGrid
        events={events}
        loading={loading}
        loadError={loadError}
        onRetry={() => fetchEvents(search, activeCategory)}
        activeCategory={activeCategory}
      />

      <OrganizerBand />

    </div>
  );
}
