'use client';

import { useState, useEffect } from 'react';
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
import { INDONESIAN_EVENTS } from '@/lib/data/indonesianEvents';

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


/* ══════════════════════════════════════════════════════════════════════════
   HOMEPAGE
   ══════════════════════════════════════════════════════════════════════════ */

export default function HomePage() {
  /* ── State ── */
  const [events, setEvents] = useState<any[]>([]);
  const [sliderTickets, setSliderTickets] = useState<SliderTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  // Event berdenah kursi 3D (kalau ada) tampil sebagai hero stadion
  const [stadiumEvent, setStadiumEvent] = useState<StadiumHeroEvent | null>(null);

  /* ── Auto-play slider (6s) ── */
  useEffect(() => {
    if (isPaused || sliderTickets.length === 0) return;
    const timer = setInterval(() => {
      setActiveSlide(s => (s + 1) % sliderTickets.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [isPaused, sliderTickets.length]);

  /* ── Fetch events ── */
  const fetchEvents = async (q = '', cat = '') => {
    setLoading(true);
    try {
      const res = await eventAPI.getAll({ search: q, kategori: cat, limit: 6 });
      if (res.data?.data && Array.isArray(res.data.data) && res.data.data.length > 0) {
        setEvents(res.data.data);
        setSliderTickets(buildSliderTickets(res.data.data));
      } else {
        applyFallback(q, cat);
      }
    } catch {
      applyFallback(q, cat);
    } finally {
      setLoading(false);
    }
  };

  const applyFallback = (q: string, cat: string) => {
    let filtered: any[] = INDONESIAN_EVENTS;
    if (cat) {
      const catLow = cat.toLowerCase();
      filtered = filtered.filter(e => {
        const evCat = (e.kategoriEvent || '').toLowerCase();
        if (catLow === 'pameran') return evCat === 'exhibition' || evCat === 'pameran';
        if (catLow === 'stand-up comedy') return evCat === 'lainnya';
        if (catLow === 'teater') return evCat === 'theater' || evCat === 'teater';
        return evCat === catLow;
      });
    }
    if (q) {
      const qLow = q.toLowerCase();
      filtered = filtered.filter(e =>
        (e.namaEvent || '').toLowerCase().includes(qLow) ||
        (e.lokasi || '').toLowerCase().includes(qLow)
      );
    }
    const result = filtered.slice(0, 6);
    setEvents(result);
    setSliderTickets(buildSliderTickets(result));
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
        <SpotlightSlider
          tickets={sliderTickets}
          activeSlide={activeSlide}
          setActiveSlide={setActiveSlide}
          setIsPaused={setIsPaused}
        />
      )}

      {/* 3. Event Grid */}
      <EventGrid
        events={events}
        loading={loading}
        activeCategory={activeCategory}
      />

      {/* 4. Bento Features */}
      <BentoFeatures />

      {/* 5. How It Works */}
      <HowItWorks />

      {/* 6. Platform Metrics */}
      <PlatformMetrics />

      {/* 7. Testimonials */}
      <TestimonialSection />

      {/* 8. CTA Banner */}
      <CTABanner />

    </div>
  );
}
