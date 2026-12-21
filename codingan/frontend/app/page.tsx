'use client';

import { memo, useState, useEffect } from 'react';
import { eventAPI } from '@/lib/api';
import HeroSection from '@/components/home/HeroSection';
import HeroStadiumSection, { type StadiumHeroEvent } from '@/components/home/HeroStadiumSection';
import SpotlightSlider, { type SliderTicket } from '@/components/home/SpotlightSlider';
import EventGrid from '@/components/home/EventGrid';
import BentoFeatures from '@/components/home/BentoFeatures';
import HowItWorks from '@/components/home/HowItWorks';
import PlatformMetrics from '@/components/home/PlatformMetrics';
import TestimonialSection from '@/components/home/TestimonialSection';
import CTABanner from '@/components/home/CTABanner';

/* ── Map real events → spotlight slider tickets ── */
const buildSliderTickets = (events: any[]): SliderTicket[] =>
  events.slice(0, 4).map((e) => {
    const seats = Array.isArray(e.seats) ? e.seats : [];
    const cheapest = seats.length
      ? Math.min(...seats.map((s: any) => Number(s.harga)))
      : 0;
    const firstSeat = seats[0] || {};
    const kuota = Number(firstSeat.kuota || 0);
    const terisi = Number(firstSeat.terisi || 0);
    const sisa = Math.max(0, kuota - terisi);
    return {
      id: e.id,
      eventId: e.id,
      nama: e.namaEvent || 'Event',
      tier: firstSeat.kategori || 'Reguler',
      kategori: e.kategoriEvent || 'Event',
      tanggal: e.tanggal
        ? new Date(e.tanggal).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })
        : '',
      waktu: e.jamBuka ? `${e.jamBuka} WIB` : '',
      lokasi: e.lokasi || '',
      gate: 'Gate Utama',
      harga: cheapest > 0 ? `Rp ${cheapest.toLocaleString('id-ID')}` : 'Gratis',
      sisa,
      image: e.bannerUrl || e.logoUrl || '',
      organizer: e.organizer?.nama || '',
      badge: e.kategoriEvent || 'Spotlight',
    };
  });


/* Bagian statis di bawah lipatan: dibungkus memo supaya mengetik di kolom cari tidak merender ulangnya,
   dan content-visibility menunda layout/paint sampai mendekati layar. */
const BelowTheFold = memo(function BelowTheFold() {
  return (
    <>
      <div className="defer-paint"><BentoFeatures /></div>
      <div className="defer-paint"><HowItWorks /></div>
      <div className="defer-paint"><PlatformMetrics /></div>
      <div className="defer-paint"><TestimonialSection /></div>
      <div className="defer-paint"><CTABanner /></div>
    </>
  );
});

/* ══════════════════════════════════════════════════════════════════════════
   HOMEPAGE
   ══════════════════════════════════════════════════════════════════════════ */

export default function HomePage() {
  /* ── State ── */
  const [events, setEvents] = useState<any[]>([]);
  const [sliderTickets, setSliderTickets] = useState<SliderTicket[]>([]);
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
      setSliderTickets(buildSliderTickets(list));
      setLoadError(false);
    } catch {
      setEvents([]);
      setSliderTickets([]);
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
    <div className="pt-24 pb-20 overflow-x-hidden">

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

      {/* 2. Spotlight Slider — menampilkan event asli dari katalog */}
      {sliderTickets.length > 0 && (
        <SpotlightSlider tickets={sliderTickets} />
      )}

      {/* 3. Event Grid */}
      <EventGrid
        events={events}
        loading={loading}
        loadError={loadError}
        onRetry={() => fetchEvents(search, activeCategory)}
        activeCategory={activeCategory}
      />

      <BelowTheFold />

    </div>
  );
}
