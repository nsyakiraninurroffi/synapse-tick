'use client';

import { motion } from 'framer-motion';
import { Star, Quote } from 'lucide-react';
import SectionHeader from '@/components/ui/SectionHeader';

const TESTIMONIALS = [
  {
    name: 'Anisa Rahma',
    role: 'Pengunjung Konser Musik',
    text: 'Beli tiket di SynapseTick super cepat! QR code langsung muncul dan update otomatis. Pas di gate tinggal scan 0.3 detik langsung masuk, anti ribet!',
    rating: 5,
  },
  {
    name: 'Budi Santoso',
    role: 'Promotor & Event Organizer',
    text: 'Dashboard analytics-nya sangat lengkap. Real-time tracking penjualan tiket dan okupansi per zona bikin manajemen gate jauh lebih tenang.',
    rating: 5,
  },
  {
    name: 'Citra Dewi',
    role: 'Staff Gate Access',
    text: 'Fitur scanner offline-first sangat membantu saat sinyal venue padat. Check-in penonton tetap kilat tanpa delay satu detik pun!',
    rating: 5,
  },
];

export default function TestimonialSection() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 cv-auto">
      <SectionHeader
        label="💬 Testimoni"
        title={<>Kata Mereka Tentang <span className="holo-text">SynapseTick</span></>}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-14">
        {TESTIMONIALS.map((t, i) => (
          <motion.div
            key={t.name}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="frosted-glass p-7 flex flex-col gap-5 group relative overflow-hidden"
          >
            {/* Large decorative quote */}
            <div className="absolute top-4 right-5 pointer-events-none select-none">
              <Quote className="w-10 h-10 rotate-180" style={{ color: 'rgba(var(--brand-primary-rgb), 0.08)' }} />
            </div>

            {/* Stars */}
            <div className="flex gap-1">
              {[...Array(t.rating)].map((_, j) => (
                <Star key={j} className="w-4 h-4 text-amber-400 fill-amber-400" />
              ))}
            </div>

            {/* Quote text */}
            <p className="text-body-sm text-zinc-600 dark:text-zinc-300 leading-relaxed italic flex-1">
              &ldquo;{t.text}&rdquo;
            </p>

            {/* Author */}
            <div className="flex items-center gap-3 pt-4 border-t" style={{ borderColor: 'var(--divider)' }}>
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-black ring-2 ring-brand-500/30 ring-offset-2 ring-offset-white dark:ring-offset-[rgb(9,9,13)]"
                style={{ background: 'var(--brand-gradient)' }}>
                {t.name.charAt(0)}
              </div>
              <div>
                <p className="text-sm font-bold text-zinc-900 dark:text-white">{t.name}</p>
                <p className="text-caption text-zinc-500 dark:text-zinc-400">{t.role}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
