'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Calendar, MapPin, ShieldCheck, ArrowRight, Radio, QrCode } from 'lucide-react';
import Link from 'next/link';
import clsx from 'clsx';

export interface SliderTicket {
  id: string;
  eventId: string;
  nama: string;
  tier: string;
  kategori: string;
  tanggal: string;
  waktu: string;
  lokasi: string;
  gate: string;
  harga: string;
  sisa: number;
  image: string;
  organizer: string;
  badge: string;
}

interface SpotlightSliderProps {
  tickets: SliderTicket[];
  activeSlide: number;
  setActiveSlide: (fn: (s: number) => number) => void;
  setIsPaused: (val: boolean) => void;
  qrTimer: number;
}

export default function SpotlightSlider({
  tickets,
  activeSlide,
  setActiveSlide,
  setIsPaused,
  qrTimer,
}: SpotlightSliderProps) {
  const currentTicket = tickets[activeSlide];

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 mb-12">
      {/* Section Header */}
      <div className="flex items-center justify-between mb-8">
        <motion.div
          initial={{ opacity: 0, x: -12 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
        >
          <span className="section-label mb-2">✦ Spotlight Pass</span>
          <h2 className="text-heading-lg sm:text-display-sm font-display text-zinc-900 dark:text-white mt-2">
            Tiket Unggulan Eksklusif
          </h2>
        </motion.div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSlide(s => (s === 0 ? tickets.length - 1 : s - 1))}
            className="w-10 h-10 rounded-full frosted-glass flex items-center justify-center text-zinc-700 dark:text-white hover:border-[rgba(var(--brand-primary-rgb),0.4)] transition-colors"
            aria-label="Previous Slide"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => setActiveSlide(s => (s + 1) % tickets.length)}
            className="w-10 h-10 rounded-full frosted-glass flex items-center justify-center text-zinc-700 dark:text-white hover:border-[rgba(var(--brand-primary-rgb),0.4)] transition-colors"
            aria-label="Next Slide"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Ticket Card */}
      <div
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="relative card-3d"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={currentTicket.id}
            initial={{ opacity: 0, x: 30, scale: 0.98 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -30, scale: 0.98 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="card-3d-inner frosted-glass ticket-notch overflow-hidden"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">

              {/* Left: Event Details */}
              <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden">
                {/* Subtle gradient overlay */}
                <div className="absolute top-0 right-0 w-72 h-72 rounded-full -z-10"
                  style={{ background: 'radial-gradient(circle, rgba(var(--brand-primary-rgb), 0.06) 0%, transparent 70%)' }} />

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                    <div className="flex items-center gap-2">
                      <span className="badge-holo">{currentTicket.badge}</span>
                      <span className="text-caption text-zinc-500 dark:text-zinc-400">{currentTicket.kategori}</span>
                    </div>
                    <span className="text-caption font-mono flex items-center gap-1.5 px-3 py-1 rounded-full"
                      style={{ background: 'var(--state-success-bg)', color: 'var(--state-success)', border: '1px solid var(--state-success-border)' }}>
                      <ShieldCheck className="w-3.5 h-3.5" /> NIK KTP Validated
                    </span>
                  </div>

                  <h3 className="text-2xl sm:text-4xl font-display font-black text-zinc-900 dark:text-white tracking-tight mb-2 leading-tight">
                    {currentTicket.nama}
                  </h3>
                  <p className="text-body-sm font-semibold text-brand-500 dark:text-brand-300 mb-6">
                    {currentTicket.tier}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="flex items-center gap-3 p-3.5 rounded-2xl clear-glass">
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                        style={{ background: 'var(--state-info-bg)' }}>
                        <Calendar className="w-4 h-4" style={{ color: 'var(--state-info)' }} />
                      </div>
                      <div>
                        <p className="text-caption text-zinc-400 uppercase">Tanggal & Waktu</p>
                        <p className="font-semibold text-zinc-900 dark:text-white text-sm">{currentTicket.tanggal}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-3.5 rounded-2xl clear-glass">
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                        style={{ background: 'rgba(236,72,153,0.1)' }}>
                        <MapPin className="w-4 h-4 text-pink-500" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-caption text-zinc-400 uppercase">Lokasi Venue</p>
                        <p className="font-semibold text-zinc-900 dark:text-white text-sm truncate">{currentTicket.lokasi}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Price & Action */}
                <div className="mt-8 pt-6 border-t flex flex-wrap items-center justify-between gap-4"
                  style={{ borderColor: 'var(--divider)' }}>
                  <div>
                    <span className="text-caption text-zinc-400 uppercase block mb-0.5">Harga Tiket</span>
                    <span className="text-2xl font-black text-zinc-900 dark:text-white font-mono">{currentTicket.harga}</span>
                    <span className="text-xs font-bold ml-2" style={{ color: 'var(--state-danger)' }}>
                      Sisa {currentTicket.sisa} tiket!
                    </span>
                  </div>
                  <Link
                    href={`/event/${currentTicket.eventId}`}
                    className="btn-primary btn-lg shadow-lg flex items-center gap-2"
                  >
                    Beli Tiket <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {/* Right: QR Stub */}
              <div className="lg:col-span-4 p-6 sm:p-8 border-t lg:border-t-0 lg:border-l flex flex-col justify-between items-center text-center"
                style={{ borderColor: 'var(--divider)' }}>
                <div className="w-full">
                  <div className="flex justify-between items-center text-caption text-zinc-400 uppercase mb-5">
                    <span>Gate Pass</span>
                    <span className="flex items-center gap-1.5" style={{ color: 'var(--state-success)' }}>
                      <Radio className="w-3 h-3 animate-pulse" /> Live
                    </span>
                  </div>

                  {/* QR Box */}
                  <div className="w-40 h-40 mx-auto bg-white p-3 rounded-3xl shadow-lg flex flex-col items-center justify-center mb-4 relative overflow-hidden">
                    <div className="w-full h-full border-2 border-dashed border-zinc-300 rounded-2xl flex items-center justify-center relative">
                      <QrCode className="w-24 h-24 text-zinc-800" />
                      {/* Scan line */}
                      <div className="absolute left-0 right-0 h-0.5 bg-brand-500 animate-scan-line" style={{ boxShadow: '0 0 8px rgba(99,102,241,0.5)' }} />
                    </div>
                  </div>

                  <p className="text-sm font-bold text-zinc-900 dark:text-white">QR Dinamis Anti-Calo</p>
                  <p className="text-caption text-zinc-500 dark:text-zinc-400 mt-1">
                    Rotasi token otomatis dalam{' '}
                    <strong className="text-brand-500 dark:text-brand-300 font-mono">{qrTimer}s</strong>
                  </p>
                </div>

                <div className="w-full mt-6 pt-4 border-t text-caption text-zinc-500 font-mono space-y-0.5"
                  style={{ borderColor: 'var(--divider)' }}>
                  <p>{currentTicket.gate}</p>
                  <p className="truncate">UID: SEC_PASS_{currentTicket.id.toUpperCase()}</p>
                </div>
              </div>

            </div>
          </motion.div>
        </AnimatePresence>

        {/* Pagination Dots */}
        <div className="flex items-center justify-center gap-2 mt-6">
          {tickets.map((t, idx) => (
            <button
              key={t.id}
              onClick={() => setActiveSlide(() => idx)}
              className={clsx(
                'h-2 rounded-full transition-all duration-350',
                activeSlide === idx
                  ? 'w-10 shadow-sm'
                  : 'w-2 bg-zinc-300 dark:bg-white/15 hover:bg-zinc-400 dark:hover:bg-white/25'
              )}
              style={activeSlide === idx ? { background: 'var(--brand-gradient)' } : undefined}
              aria-label={`Slide ${idx + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
