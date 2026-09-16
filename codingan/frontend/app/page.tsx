'use client';

import { useState, useEffect } from 'react';
import { eventAPI } from '@/lib/api';
import HeroSection from '@/components/home/HeroSection';
import SpotlightSlider, { type SliderTicket } from '@/components/home/SpotlightSlider';
import EventGrid from '@/components/home/EventGrid';
import BentoFeatures from '@/components/home/BentoFeatures';
import HowItWorks from '@/components/home/HowItWorks';
import PlatformMetrics from '@/components/home/PlatformMetrics';
import TestimonialSection from '@/components/home/TestimonialSection';
import CTABanner from '@/components/home/CTABanner';

/* ── VIP SPOTLIGHT TICKET PASSES DATA ── */
const SLIDER_TICKETS: SliderTicket[] = [
  {
    id: 'slider-01',
    eventId: 'event-demo-001',
    nama: 'Java Jazz Festival 2026',
    tier: 'VVIP 3-Days All Access Pass',
    kategori: 'Konser Musik',
    tanggal: '15 - 17 Mei 2026',
    waktu: '16:00 - 23:30 WIB',
    lokasi: 'JIExpo Kemayoran, Jakarta Pusat',
    gate: 'Pintu Masuk VVIP Lobby A',
    harga: 'Rp 1.850.000',
    sisa: 18,
    image: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1200&q=80',
    organizer: 'PT Java Festival Production',
    badge: 'Tier Terbatas',
  },
  {
    id: 'slider-02',
    eventId: 'event-demo-003',
    nama: 'We The Fest 2026',
    tier: 'GA Early Entry (3-Day Pass)',
    kategori: 'Festival Musik & Seni',
    tanggal: '24 - 26 Juli 2026',
    waktu: '14:00 - Selesai WIB',
    lokasi: 'GBK Sports Complex, Senayan, Jakarta',
    gate: 'Gate Selatan Plaza Timur',
    harga: 'Rp 1.250.000',
    sisa: 42,
    image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1200&q=80',
    organizer: 'Ismaya Live',
    badge: 'Hampir Habis',
  },
  {
    id: 'slider-03',
    eventId: 'event-demo-005',
    nama: 'El Clasico: Persija vs Persib',
    tier: 'VIP Barat Royal Lounge',
    kategori: 'Pertandingan Olahraga',
    tanggal: '05 September 2026',
    waktu: '15:30 WIB Kickoff',
    lokasi: 'Stadion Utama Gelora Bung Karno',
    gate: 'Pintu Barat Utama',
    harga: 'Rp 450.000',
    sisa: 8,
    image: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=1200&q=80',
    organizer: 'PT Liga Indonesia Baru',
    badge: 'Laga Akbar',
  },
  {
    id: 'slider-04',
    eventId: 'event-demo-002',
    nama: 'TEDxJakarta: Reshaping Future',
    tier: 'Executive In-Person Pass',
    kategori: 'Seminar & Konferensi',
    tanggal: '20 Juni 2026',
    waktu: '09:00 - 17:00 WIB',
    lokasi: 'Teater Besar Taman Ismail Marzuki',
    gate: 'Lobby Teater Lantai 2',
    harga: 'Rp 500.000',
    sisa: 25,
    image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&q=80',
    organizer: 'Komunitas TEDx Indonesia',
    badge: 'Eksklusif',
  },
];

/* ── FALLBACK EVENT DATA ── */
const FALLBACK_EVENTS = [
  {
    id: 'event-demo-001',
    nama: 'Java Jazz Festival 2026',
    kategori: 'Konser',
    deskripsi: 'Festival jazz internasional terbesar di Asia Tenggara menghadirkan musisi kelas dunia dan legenda jazz Indonesia.',
    tanggal: '2026-05-15T18:00:00.000Z',
    lokasi: 'JIExpo Kemayoran, Jakarta Pusat',
    bannerUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1200&q=80',
    organizer: { nama: 'PT Java Festival Production' },
    seats: [
      { id: 's1', kategori: 'Reguler Pass', harga: 450000, kuota: 500, terisi: 410 },
      { id: 's2', kategori: 'VIP Daily', harga: 850000, kuota: 200, terisi: 175 },
    ],
    status: 'PUBLISHED',
  },
  {
    id: 'event-demo-003',
    nama: 'We The Fest 2026 (3-Day Pass)',
    kategori: 'Festival',
    deskripsi: 'A summer festival of music, arts, fashion and food di jantung kota Jakarta.',
    tanggal: '2026-07-24T15:00:00.000Z',
    lokasi: 'GBK Sports Complex, Senayan, Jakarta',
    bannerUrl: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1200&q=80',
    organizer: { nama: 'Ismaya Live' },
    seats: [
      { id: 's3', kategori: 'GA 3-Day', harga: 950000, kuota: 400, terisi: 365 },
      { id: 's4', kategori: 'VVIP 3-Day', harga: 2200000, kuota: 100, terisi: 92 },
    ],
    status: 'PUBLISHED',
  },
  {
    id: 'event-demo-002',
    nama: 'TEDxJakarta 2026: Reshaping Future',
    kategori: 'Seminar',
    deskripsi: 'Konferensi ide-ide transformatif dari para inovator, ilmuwan, dan kreator terkemuka Indonesia.',
    tanggal: '2026-06-20T09:00:00.000Z',
    lokasi: 'Teater Besar Taman Ismail Marzuki, Jakarta Pusat',
    bannerUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&q=80',
    organizer: { nama: 'Komunitas TEDx Indonesia' },
    seats: [
      { id: 's5', kategori: 'Reguler In-Person', harga: 250000, kuota: 300, terisi: 195 },
      { id: 's6', kategori: 'VIP Front Row', harga: 500000, kuota: 80, terisi: 68 },
    ],
    status: 'PUBLISHED',
  },
  {
    id: 'event-demo-004',
    nama: 'Teater Koma: Lakon Sampek Engtay',
    kategori: 'Teater',
    deskripsi: 'Karya legendaris panggung seni teater tentang cinta, takdir, dan tradisi seni panggung Indonesia.',
    tanggal: '2026-08-10T19:30:00.000Z',
    lokasi: 'Gedung Kesenian Jakarta, Pasar Baru',
    bannerUrl: 'https://images.unsplash.com/photo-1469488865564-c2de10f69f96?w=1200&q=80',
    organizer: { nama: 'Yayasan Teater Koma' },
    seats: [
      { id: 's7', kategori: 'Balkon', harga: 150000, kuota: 150, terisi: 110 },
      { id: 's8', kategori: 'VIP Utama', harga: 350000, kuota: 100, terisi: 85 },
    ],
    status: 'PUBLISHED',
  },
  {
    id: 'event-demo-005',
    nama: 'El Clasico Indonesia: Persija vs Persib',
    kategori: 'Olahraga',
    deskripsi: 'Laga sarat gengsi dan rivalitas sengit Liga 1 Indonesia di Stadion Utama GBK.',
    tanggal: '2026-09-05T15:30:00.000Z',
    lokasi: 'Stadion Utama Gelora Bung Karno, Senayan',
    bannerUrl: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=1200&q=80',
    organizer: { nama: 'PT Liga Indonesia Baru' },
    seats: [
      { id: 's9', kategori: 'Tribun Timur', harga: 125000, kuota: 800, terisi: 785 },
      { id: 's10', kategori: 'VIP Barat', harga: 300000, kuota: 200, terisi: 198 },
    ],
    status: 'PUBLISHED',
  },
  {
    id: 'event-demo-006',
    nama: 'Art Jakarta 2026: Contemporary Fair',
    kategori: 'Pameran',
    deskripsi: 'Pameran seni rupa kontemporer internasional menghadirkan galeri seni terkemuka dari seluruh penjuru Asia.',
    tanggal: '2026-10-12T10:00:00.000Z',
    lokasi: 'Hutan Kota Plataran, GBK Senayan, Jakarta',
    bannerUrl: 'https://images.unsplash.com/photo-1561214115-f2f134cc4912?w=1200&q=80',
    organizer: { nama: 'Art Jakarta Fair Inc.' },
    seats: [
      { id: 's11', kategori: 'General Day Pass', harga: 125000, kuota: 600, terisi: 350 },
    ],
    status: 'PUBLISHED',
  },
];


/* ══════════════════════════════════════════════════════════════════════════
   HOMEPAGE
   ══════════════════════════════════════════════════════════════════════════ */

export default function HomePage() {
  /* ── State ── */
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [qrTimer, setQrTimer] = useState(30);

  /* ── QR countdown ── */
  useEffect(() => {
    const interval = setInterval(() => {
      setQrTimer(c => (c <= 1 ? 30 : c - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  /* ── Auto-play slider (6s) ── */
  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setActiveSlide(s => (s + 1) % SLIDER_TICKETS.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [isPaused]);

  /* ── Fetch events ── */
  const fetchEvents = async (q = '', cat = '') => {
    setLoading(true);
    try {
      const res = await eventAPI.getAll({ search: q, kategori: cat, limit: 6 });
      if (res.data?.data && Array.isArray(res.data.data) && res.data.data.length > 0) {
        setEvents(res.data.data);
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
    let filtered = FALLBACK_EVENTS;
    if (cat) filtered = filtered.filter(e => e.kategori.toLowerCase() === cat.toLowerCase());
    if (q) filtered = filtered.filter(e =>
      e.nama.toLowerCase().includes(q.toLowerCase()) || e.lokasi.toLowerCase().includes(q.toLowerCase())
    );
    setEvents(filtered);
  };

  useEffect(() => { fetchEvents(); }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchEvents(search, activeCategory);
  };

  const handleCategory = (val: string) => {
    const next = activeCategory === val ? '' : val;
    setActiveCategory(next);
    fetchEvents(search, next);
  };

  const categories = ['Konser', 'Festival', 'Seminar', 'Teater', 'Olahraga', 'Pameran'];

  /* ── Render ── */
  return (
    <div className="pt-24 pb-20 overflow-x-hidden">

      {/* 1. Hero */}
      <HeroSection
        search={search}
        setSearch={setSearch}
        handleSearch={handleSearch}
        activeCategory={activeCategory}
        handleCategory={handleCategory}
        categories={categories}
      />

      {/* 2. Spotlight VIP Slider */}
      <SpotlightSlider
        tickets={SLIDER_TICKETS}
        activeSlide={activeSlide}
        setActiveSlide={setActiveSlide}
        setIsPaused={setIsPaused}
        qrTimer={qrTimer}
      />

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
