'use client';

import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function CTABanner() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="frosted-glass p-10 md:p-14 relative overflow-hidden"
      >
        {/* Ambient glow decorations */}
        <div className="absolute -top-20 -left-20 w-72 h-72 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(var(--brand-primary-rgb), 0.12) 0%, transparent 70%)', filter: 'blur(60px)' }} />
        <div className="absolute -bottom-20 -right-20 w-72 h-72 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(236,72,153,0.1) 0%, transparent 70%)', filter: 'blur(60px)' }} />

        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="text-center md:text-left max-w-xl">
            <span className="badge-holo mb-4 inline-flex">Untuk Organizer & Promotor</span>
            <h2 className="text-display-sm sm:text-display-md font-display text-zinc-900 dark:text-white mt-1 leading-tight tracking-tight">
              Siap Selenggarakan<br />
              <span className="holo-text">Event Berikutnya?</span>
            </h2>
            <p className="text-body-sm sm:text-body-md text-zinc-500 dark:text-zinc-400 mt-4 leading-relaxed">
              Analytics real-time, gate scanner via kamera atau barcode-gun, integrasi merchant cashless, dan verifikasi KYC — semua dalam satu platform.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 flex-shrink-0">
            <Link href="/register" className="btn-primary btn-lg whitespace-nowrap">
              Daftar Sebagai Organizer <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/events" className="btn-glass btn-lg">
              Lihat Semua Event
            </Link>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
