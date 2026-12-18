'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { eventAPI, promoAPI } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { useCheckout } from '@/lib/hooks/useCheckout';
import { VenueMap } from '@/components/ui/VenueMap';
import { FloorPlan } from '@/components/ui/FloorPlan';
import {
  MapPin, Calendar, Users, Ticket, Clock, Shield, Minus, Plus,
  CheckCircle, AlertCircle, Loader2, ArrowLeft, Zap, Lock, Tag,
  Info, Sparkles, Check, Music, Mic2, Star, Film, Trophy, Palette, AlertTriangle,
  Laugh, Utensils
} from 'lucide-react';
import { INDONESIAN_EVENTS } from '@/lib/data/indonesianEvents';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import Link from 'next/link';
import clsx from 'clsx';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import Badge from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

interface Seat {
  id: string;
  kategori: string;
  harga: number;
  kuota: number;
  terjual: number;
  tersedia: number;
  deskripsi?: string;
  benefits?: string[];
  warna?: string;
}

interface Event {
  id: string;
  namaEvent: string;
  lokasi: string;
  tanggal: string;
  kapasitas: number;
  logoUrl: string;
  bannerUrl?: string;
  deskripsi: string;
  kategoriEvent?: string;
  seatingType?: string;
  jamBuka?: string;
  jamTutup?: string;
  syaratKetentuan?: string;
  minAge?: number;
  maxTicketPerUser?: number;
  seats: Seat[];
  organizer: { nama: string; email: string };
  hasActivePromo?: boolean;
  seated?: boolean; // true bila event punya denah kursi 3D (Event.layout)
}

const categoryBadgeMap: Record<string, { label: string; icon: any; color: string }> = {
  konser: { label: 'Konser Musik', icon: Music, color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' },
  seminar: { label: 'Seminar & Talk', icon: Mic2, color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
  festival: { label: 'Festival Musik & Seni', icon: Star, color: 'bg-pink-500/10 text-pink-400 border-pink-500/20' },
  theater: { label: 'Teater & Drama', icon: Film, color: 'bg-rose-500/10 text-rose-400 border-rose-500/20' },
  olahraga: { label: 'Olahraga & Turnamen', icon: Trophy, color: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
  exhibition: { label: 'Pameran & Expo', icon: Palette, color: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20' },
  lainnya: { label: 'Stand-Up Comedy', icon: Laugh, color: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
  workshop: { label: 'Workshop & Kuliner', icon: Utensils, color: 'bg-teal-500/10 text-teal-400 border-teal-500/20' },
};

export default function EventDetailPage() {
  const { id: eventId } = useParams();
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();

  const fallbackInitial = INDONESIAN_EVENTS.find((e) => e.id === eventId);
  const normalizedInitial: any = fallbackInitial ? {
    ...fallbackInitial,
    seats: fallbackInitial.seats.map((s: any, idx: number) => ({
      ...s,
      id: s.id || `seat-${fallbackInitial.id}-${idx}`,
      terjual: s.terjual || 0,
      tersedia: s.tersedia !== undefined ? s.tersedia : s.kuota,
      benefits: s.benefits || [],
    })),
  } : null;

  const [event, setEvent] = useState<Event | null>(normalizedInitial);
  const [loading, setLoading] = useState(!normalizedInitial);
  const [selectedSeat, setSelectedSeat] = useState<Seat | null>(
    normalizedInitial?.seats?.[0] || null
  );
  const [quantity, setQuantity] = useState(1);

  // Promo Code State
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<any>(null);
  const [validatingPromo, setValidatingPromo] = useState(false);

  const checkout = useCheckout(eventId as string);

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const res = await eventAPI.getById(eventId as string);
        const eventData = res.data?.data;
        if (eventData) {
          if (Array.isArray(eventData.seats)) {
            eventData.seats = eventData.seats.map((s: any) => ({
              ...s,
              terjual: s.terjual || 0,
              tersedia: s.tersedia !== undefined ? s.tersedia : Math.max(0, (s.kuota || 0) - (s.terjual || 0)),
              benefits: typeof s.benefits === 'string' ? JSON.parse(s.benefits || '[]') : (s.benefits || []),
            }));
          }
          setEvent(eventData);
          if (eventData.seats && eventData.seats.length > 0) {
            const available = eventData.seats.find((s: Seat) => s.tersedia > 0) || eventData.seats[0];
            setSelectedSeat(available || null);
          }
          setLoading(false);
          return;
        }
      } catch (err) {
        console.warn('Backend event fetch failed, checking local Indonesian event dataset:', err);
      }

      // Check fallback from INDONESIAN_EVENTS
      const fallback = INDONESIAN_EVENTS.find((e) => e.id === eventId);
      if (fallback) {
        const normalizedFallback: any = {
          ...fallback,
          seats: fallback.seats.map((s: any, idx: number) => ({
            ...s,
            id: s.id || `seat-${fallback.id}-${idx}`,
            terjual: s.terjual || 0,
            tersedia: s.tersedia !== undefined ? s.tersedia : s.kuota,
          })),
        };
        setEvent(normalizedFallback);
        if (normalizedFallback.seats?.length > 0) {
          setSelectedSeat(normalizedFallback.seats[0]);
        }
      } else {
        toast.error('Event tidak ditemukan.');
        router.push('/events');
      }
      setLoading(false);
    };
    fetchEvent();
  }, [eventId, router]);

  const handleApplyPromo = async () => {
    if (!promoCodeInput.trim() || !selectedSeat) {
      toast.error('Masukkan kode promo terlebih dahulu.');
      return;
    }
    setValidatingPromo(true);
    try {
      const subtotal = Number(selectedSeat.harga) * quantity;
      const res = await promoAPI.validate({
        kode: promoCodeInput.trim(),
        eventId: eventId as string,
        totalHarga: subtotal,
      });
      setAppliedPromo(res.data.data);
      toast.success(
        `Promo "${res.data.data.kode}" berhasil dipasang! Diskon Rp ${res.data.data.discountAmount.toLocaleString('id-ID')}`
      );
    } catch (err: any) {
      setAppliedPromo(null);
      toast.error(err.response?.data?.message || 'Kode promo tidak valid.');
    } finally {
      setValidatingPromo(false);
    }
  };

  const handleBook = () => {
    if (!selectedSeat) {
      toast.error('Pilih kategori tiket terlebih dahulu.');
      return;
    }
    checkout.book(selectedSeat.id, quantity, appliedPromo?.kode);
  };

  if (loading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center pt-24">
        <div className="text-center space-y-3">
          <Loader2 className="w-10 h-10 text-[#FFC933] animate-spin mx-auto" />
          <p className="text-sm font-medium" style={{ color: 'var(--text-2)' }}>
            Memuat detail event...
          </p>
        </div>
      </div>
    );
  }

  if (!event) return null;

  const rawSubtotal = selectedSeat ? Number(selectedSeat.harga) * quantity : 0;
  const discountAmount = appliedPromo ? appliedPromo.discountAmount : 0;
  const finalPrice = Math.max(0, rawSubtotal - discountAmount);
  const maxAllowed = event.maxTicketPerUser || 4;
  const seated = Boolean(event.seated);

  const categoryBadge = categoryBadgeMap[event.kategoriEvent || 'konser'] || categoryBadgeMap.konser;

  return (
    <div className="pt-24 sm:pt-28 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Back Link */}
      <Link
        href="/events"
        className="inline-flex items-center gap-2 text-xs font-semibold mb-6 transition-colors"
        style={{ color: 'var(--text-2)' }}
        onMouseEnter={(e) => {
          e.currentTarget.style.color = 'var(--text-1)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.color = 'var(--text-2)';
        }}
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Event
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Hero, Details, Seat Zones, Venue Map */}
        <div className="lg:col-span-2 space-y-6">
          {/* Hero Banner */}
          <div
            className="relative h-64 sm:h-80 md:h-96 rounded-3xl overflow-hidden"
            style={{
              border: '1px solid var(--glass-border)',
              boxShadow: 'var(--shadow-md)',
            }}
          >
            <img
              src={event.bannerUrl || event.logoUrl}
              alt={event.namaEvent}
              decoding="async"
              onError={(e) => {
                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&q=80';
              }}
              className="w-full h-full object-cover"
            />
            <div
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(to top, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.1) 60%, transparent 100%)',
              }}
            />
            <div className="absolute bottom-6 left-6 flex flex-wrap items-center gap-2">
              <span className={`px-3 py-1 rounded-full text-xs font-bold border backdrop-blur-md ${categoryBadge.color}`}>
                {categoryBadge.label}
              </span>
              {event.minAge && (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 backdrop-blur-md">
                  {event.minAge}+ Only
                </span>
              )}
            </div>
          </div>

          {/* Pemilih kursi 3D — hanya untuk event dengan denah kursi */}
          {seated && (
            <Link
              href={`/event/${event.id}/kursi`}
              className="group relative block overflow-hidden rounded-3xl p-6 sm:p-8"
              style={{ background: 'linear-gradient(135deg, #0b0e16 0%, #141a2b 60%, #1b2340 100%)', border: '1px solid var(--glass-border)', boxShadow: 'var(--shadow-md)' }}
            >
              <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-300">Kursi bernomor</p>
                  <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Pilih kursimu, lihat panggung dari sana</h2>
                  <p className="mt-1 max-w-xl text-sm text-white/65">Putar stadion 3D, buka blok yang kamu mau, lalu klik kursi untuk melihat pemandangannya sebelum membeli.</p>
                </div>
                <span className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#ffc933] px-6 py-3.5 text-sm font-extrabold text-black shadow-[0_8px_30px_rgba(255,201,51,.35)] transition-colors group-hover:bg-[#ffd75e]">
                  Pilih kursi di stadion 3D
                </span>
              </div>
            </Link>
          )}

          {/* Event Header Info Card */}
          <div
            className="p-6 sm:p-8 rounded-3xl space-y-6 backdrop-blur-xl"
            style={{
              background: 'var(--glass-bg)',
              border: '1px solid var(--glass-border)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div>
              <Badge variant="accent" size="sm" dot>
                Detail Informasi
              </Badge>
              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight mt-2 leading-tight" style={{ color: 'var(--text-1)' }}>
                {event.namaEvent}
              </h1>
            </div>

            <div
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl"
              style={{
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
              }}
            >
              <div className="flex items-start gap-3">
                <div
                  className="p-2.5 rounded-xl shrink-0"
                  style={{ background: 'var(--accent-soft)', color: '#FFC933' }}
                >
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] uppercase font-bold tracking-wider" style={{ color: 'var(--text-3)' }}>
                    Waktu & Tanggal
                  </p>
                  <p className="text-sm font-semibold mt-0.5" style={{ color: 'var(--text-1)' }}>
                    {format(new Date(event.tanggal), 'EEEE, d MMMM yyyy', { locale: id })}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-2)' }}>
                    {event.jamBuka && event.jamTutup
                      ? `${event.jamBuka} - ${event.jamTutup} WIB`
                      : `${format(new Date(event.tanggal), 'HH:mm')} WIB`}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div
                  className="p-2.5 rounded-xl shrink-0"
                  style={{ background: 'rgba(255,159,10,0.12)', color: '#FF9F0A' }}
                >
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] uppercase font-bold tracking-wider" style={{ color: 'var(--text-3)' }}>
                    Lokasi Venue
                  </p>
                  <p className="text-sm font-semibold mt-0.5" style={{ color: 'var(--text-1)' }}>
                    {event.lokasi}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div
                  className="p-2.5 rounded-xl shrink-0"
                  style={{ background: 'rgba(52,199,89,0.12)', color: '#34C759' }}
                >
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] uppercase font-bold tracking-wider" style={{ color: 'var(--text-3)' }}>
                    Kapasitas
                  </p>
                  <p className="text-sm font-semibold mt-0.5" style={{ color: 'var(--text-1)' }}>
                    {event.kapasitas.toLocaleString('id-ID')} orang
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div
                  className="p-2.5 rounded-xl shrink-0"
                  style={{ background: 'rgba(191,90,242,0.12)', color: '#BF5AF2' }}
                >
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] uppercase font-bold tracking-wider" style={{ color: 'var(--text-3)' }}>
                    Organizer
                  </p>
                  <p className="text-sm font-semibold mt-0.5" style={{ color: 'var(--text-1)' }}>
                    {event.organizer.nama}
                  </p>
                </div>
              </div>
            </div>

            {/* Description */}
            {event.deskripsi && (
              <div className="space-y-2">
                <h3 className="text-base font-bold" style={{ color: 'var(--text-1)' }}>
                  Deskripsi Event
                </h3>
                <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: 'var(--text-2)' }}>
                  {event.deskripsi}
                </p>
              </div>
            )}

            {/* Terms & Conditions */}
            {event.syaratKetentuan && (
              <div
                className="p-4 rounded-2xl space-y-2"
                style={{
                  background: 'rgba(255,159,10,0.06)',
                  border: '1px solid rgba(255,159,10,0.20)',
                }}
              >
                <h4 className="text-xs font-bold text-amber-500 flex items-center gap-1.5 uppercase tracking-wider">
                  <AlertTriangle className="w-4 h-4" /> Syarat & Ketentuan
                </h4>
                <p className="text-xs leading-relaxed whitespace-pre-line" style={{ color: 'var(--text-2)' }}>
                  {event.syaratKetentuan}
                </p>
              </div>
            )}
          </div>

          {/* Visual 2D Venue Seating Map */}
          {!seated && event.seats && event.seats.length > 0 && (
            <FloorPlan
              seats={event.seats}
              selectedSeatId={selectedSeat?.id}
              onSelectSeat={(seat) => {
                setSelectedSeat(seat);
                setQuantity(1);
              }}
            />
          )}

          {/* Seat Categories & Zone Selector */}
          {!seated && (
          <div
            className="p-6 sm:p-8 rounded-3xl space-y-4 backdrop-blur-xl"
            style={{
              background: 'var(--glass-bg)',
              border: '1px solid var(--glass-border)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div>
              <h2 className="text-xl font-bold tracking-tight" style={{ color: 'var(--text-1)' }}>
                Pilih Zona / Kategori Tiket
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-2)' }}>
                Pilih kategori tempat duduk dan nikmati konser terbaik
              </p>
            </div>

            <div className="space-y-3">
              {event.seats.map((seat) => {
                const isSelected = selectedSeat?.id === seat.id;
                const availableCount = seat.tersedia !== undefined ? seat.tersedia : Math.max(0, (seat.kuota || 0) - (seat.terjual || 0));
                const isSoldOut = availableCount <= 0;

                return (
                  <div
                    key={seat.id}
                    onClick={() => !isSoldOut && setSelectedSeat(seat)}
                    className={cn(
                      'p-5 rounded-2xl transition-all duration-200 cursor-pointer space-y-2.5',
                      isSelected
                        ? 'shadow-[var(--shadow-md)]'
                        : !isSoldOut
                        ? 'hover:-translate-y-0.5'
                        : 'opacity-50 cursor-not-allowed'
                    )}
                    style={{
                      background: isSelected ? 'var(--accent-soft)' : 'var(--glass-bg)',
                      border: isSelected
                        ? '1px solid var(--accent-border)'
                        : '1px solid var(--glass-border)',
                    }}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        {seat.warna && (
                          <div
                            className="w-4 h-4 rounded-full shrink-0"
                            style={{ backgroundColor: seat.warna }}
                          />
                        )}
                        <span className="font-bold text-base" style={{ color: 'var(--text-1)' }}>
                          {seat.kategori}
                        </span>
                        {isSoldOut ? (
                          <Badge variant="danger" size="sm">
                            Habis
                          </Badge>
                        ) : availableCount <= 15 ? (
                          <Badge variant="warning" size="sm">
                            Tersisa {availableCount}
                          </Badge>
                        ) : (
                          <Badge variant="success" size="sm">
                            Tersedia ({availableCount})
                          </Badge>
                        )}
                      </div>

                      <div className="text-left sm:text-right">
                        <p className="text-xl font-bold" style={{ color: '#FFC933' }}>
                          Rp {Number(seat.harga).toLocaleString('id-ID')}
                        </p>
                      </div>
                    </div>

                    {seat.deskripsi && (
                      <p className="text-xs" style={{ color: 'var(--text-2)' }}>
                        {seat.deskripsi}
                      </p>
                    )}

                    {/* Zone Benefits Checklist */}
                    {seat.benefits && seat.benefits.length > 0 && (
                      <div
                        className="pt-2.5 flex flex-wrap gap-2"
                        style={{ borderTop: '1px solid var(--divider)' }}
                      >
                        {seat.benefits.map((b, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-lg"
                            style={{
                              background: 'var(--glass-bg)',
                              border: '1px solid var(--glass-border)',
                              color: 'var(--text-2)',
                            }}
                          >
                            <Check className="w-3 h-3 text-[#34C759]" /> {b}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          )}

          {/* Leaflet OpenStreetMap */}
          <div
            className="p-6 sm:p-8 rounded-3xl backdrop-blur-xl"
            style={{
              background: 'var(--glass-bg)',
              border: '1px solid var(--glass-border)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <VenueMap address={event.lokasi} venueName={event.namaEvent} />
          </div>
        </div>

        {/* Right 1 Col: Order Summary & Checkout Action */}
        <div className="lg:col-span-1">
          <div className="sticky top-28 space-y-4">
            {seated ? (
              <div
                className="p-6 rounded-3xl space-y-5 backdrop-blur-2xl"
                style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', boxShadow: 'var(--shadow-lg)' }}
              >
                <h2 className="text-lg font-bold tracking-tight" style={{ color: 'var(--text-1)' }}>
                  Harga Kursi
                </h2>
                <ul className="space-y-3">
                  {event.seats.map((seat) => (
                    <li key={seat.id} className="flex items-center justify-between gap-3 text-sm">
                      <span className="flex items-center gap-2 font-semibold" style={{ color: 'var(--text-1)' }}>
                        <span className="h-3 w-3 rounded-sm" style={{ background: seat.warna || '#FFC933' }} />
                        {seat.kategori}
                      </span>
                      <span style={{ color: 'var(--text-2)' }}>Rp {Number(seat.harga).toLocaleString('id-ID')}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href={`/event/${event.id}/kursi`}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#ffc933] px-4 py-3.5 text-sm font-extrabold text-black shadow-[0_8px_30px_rgba(255,201,51,.3)] transition-colors hover:bg-[#ffd75e]"
                >
                  <Zap className="w-4 h-4" />
                  Pilih kursi di stadion 3D
                </Link>
                <p className="text-center text-xs" style={{ color: 'var(--text-3)' }}>
                  Maksimal {maxAllowed} kursi per akun. Pembayaran lewat Midtrans.
                </p>
              </div>
            ) : (
            <div
              className="p-6 rounded-3xl space-y-6 backdrop-blur-2xl"
              style={{
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
                boxShadow: 'var(--shadow-lg)',
              }}
            >
              <h2 className="text-lg font-bold tracking-tight" style={{ color: 'var(--text-1)' }}>
                Ringkasan Pemesanan
              </h2>

              {/* Selected Seat Box */}
              {selectedSeat ? (
                <div
                  className="p-4 rounded-2xl space-y-1"
                  style={{
                    background: 'var(--accent-soft)',
                    border: '1px solid var(--accent-border)',
                  }}
                >
                  <p className="text-[11px] uppercase font-bold tracking-wider" style={{ color: 'var(--accent-text)' }}>
                    Zona Dipilih
                  </p>
                  <p className="font-bold text-base" style={{ color: 'var(--text-1)' }}>
                    {selectedSeat.kategori}
                  </p>
                  <p className="text-sm font-semibold" style={{ color: '#FFC933' }}>
                    Rp {Number(selectedSeat.harga).toLocaleString('id-ID')} / tiket
                  </p>
                </div>
              ) : (
                <div
                  className="p-4 rounded-2xl text-center text-xs"
                  style={{
                    background: 'var(--glass-bg)',
                    border: '1px dashed var(--glass-border)',
                    color: 'var(--text-3)',
                  }}
                >
                  Silakan pilih zona tiket terlebih dahulu
                </div>
              )}

              {/* Quantity Counter */}
              <div className="space-y-2">
                <label className="text-xs font-semibold block" style={{ color: 'var(--text-2)' }}>
                  Jumlah Tiket (Maks. {maxAllowed} per transaksi)
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1 || checkout.step !== 'idle'}
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-bold transition-all disabled:opacity-40"
                    style={{
                      background: 'var(--glass-bg)',
                      border: '1px solid var(--glass-border)',
                      color: 'var(--text-1)',
                    }}
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="text-xl font-bold w-8 text-center" style={{ color: 'var(--text-1)' }}>
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.min(maxAllowed, quantity + 1))}
                    disabled={quantity >= maxAllowed || checkout.step !== 'idle'}
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-bold transition-all disabled:opacity-40"
                    style={{
                      background: 'var(--glass-bg)',
                      border: '1px solid var(--glass-border)',
                      color: 'var(--text-1)',
                    }}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Promo Code Input Box */}
              <div className="space-y-2 pt-2" style={{ borderTop: '1px solid var(--divider)' }}>
                <label className="text-xs font-semibold flex items-center gap-1" style={{ color: 'var(--text-2)' }}>
                  <Tag className="w-3.5 h-3.5 text-[#FFC933]" /> Kode Promo
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoCodeInput}
                    onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                    placeholder="Contoh: EARLYBIRD"
                    className="w-full rounded-xl px-3 py-2 text-xs uppercase tracking-wider outline-none transition-all flex-1"
                    style={{
                      background: 'var(--glass-bg)',
                      border: '1px solid var(--glass-border)',
                      color: 'var(--text-1)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    disabled={validatingPromo || !promoCodeInput.trim()}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold transition-all shrink-0"
                    style={{
                      background: 'var(--accent-soft)',
                      color: 'var(--accent-text)',
                      border: '1px solid var(--accent-border)',
                    }}
                  >
                    {validatingPromo ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Pasang'}
                  </button>
                </div>
                {appliedPromo && (
                  <div
                    className="p-2.5 rounded-xl text-xs flex items-center justify-between"
                    style={{
                      background: 'rgba(52,199,89,0.10)',
                      border: '1px solid rgba(52,199,89,0.20)',
                      color: '#34C759',
                    }}
                  >
                    <span>
                      Diskon <strong>{appliedPromo.kode}</strong>: -Rp {appliedPromo.discountAmount.toLocaleString('id-ID')}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedPromo(null);
                        setPromoCodeInput('');
                      }}
                      className="opacity-60 hover:opacity-100"
                    >
                      ✕
                    </button>
                  </div>
                )}
              </div>

              {/* Price Breakdown */}
              <div className="pt-4 space-y-2 text-xs" style={{ borderTop: '1px solid var(--divider)' }}>
                <div className="flex justify-between" style={{ color: 'var(--text-2)' }}>
                  <span>Subtotal ({quantity} tiket)</span>
                  <span>Rp {rawSubtotal.toLocaleString('id-ID')}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between font-semibold" style={{ color: '#34C759' }}>
                    <span>Diskon Promo</span>
                    <span>- Rp {discountAmount.toLocaleString('id-ID')}</span>
                  </div>
                )}
                <div
                  className="flex justify-between items-center text-sm pt-2 font-bold"
                  style={{ borderTop: '1px solid var(--divider)' }}
                >
                  <span style={{ color: 'var(--text-1)' }}>Total Bayar</span>
                  <span className="text-2xl font-bold" style={{ color: '#FFC933' }}>
                    Rp {finalPrice.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>

              {/* Book Button */}
              <button
                type="button"
                onClick={handleBook}
                disabled={checkout.isProcessing || !selectedSeat}
                className="w-full py-3.5 px-4 rounded-xl font-semibold text-sm text-white flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed shadow-[var(--shadow-accent)]"
                style={{
                  background: '#FFC933',
                }}
              >
                {checkout.isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memproses Tiket...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>Lanjut ke Pembayaran Midtrans</span>
                  </>
                )}
              </button>

              {!isAuthenticated && (
                <p className="text-center text-xs" style={{ color: 'var(--text-3)' }}>
                  <Link href="/login" className="font-semibold hover:underline" style={{ color: '#FFC933' }}>
                    Masuk
                  </Link>{' '}
                  untuk pesan tiket
                </p>
              )}
            </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
