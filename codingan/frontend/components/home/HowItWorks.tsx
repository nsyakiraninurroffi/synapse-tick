'use client';

import { motion } from 'framer-motion';
import { Search, CreditCard, ScanLine } from 'lucide-react';
import SectionHeader from '@/components/ui/SectionHeader';

const STEPS = [
  {
    step: '01',
    title: 'Pilih Event & Kategori',
    desc: 'Temukan konser atau festival impianmu. Pilih layout zona kursi favorit dan jumlah tiket yang diinginkan.',
    icon: Search,
    color: 'var(--state-info)',
    colorBg: 'var(--state-info-bg)',
  },
  {
    step: '02',
    title: 'Bayar Instan & Aman',
    desc: 'Selesaikan transaksi dengan mudah via QRIS, Virtual Account bank, atau E-Wallet terpercaya.',
    icon: CreditCard,
    color: 'var(--state-success)',
    colorBg: 'var(--state-success-bg)',
  },
  {
    step: '03',
    title: 'Scan QR di Gate',
    desc: 'Dapatkan tiket digital dengan QR dinamis terenkripsi. Cukup scan 0.3 detik di pintu masuk venue.',
    icon: ScanLine,
    color: 'var(--state-warning)',
    colorBg: 'var(--state-warning-bg)',
  },
];

export default function HowItWorks() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 cv-auto">
      <SectionHeader
        label="🎯 Praktis & Mudah"
        title={<>Bagaimana Cara <span className="holo-text">Kerjanya?</span></>}
        description="Tiga langkah instan mulai dari memilih event hingga memasuki gate venue"
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-14 relative">
        {/* Animated connecting line (desktop only) */}
        <motion.div
          className="hidden md:block absolute top-1/2 left-[16.67%] right-[16.67%] h-px -translate-y-1/2 z-0 origin-left"
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.2, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
          style={{ background: 'linear-gradient(90deg, rgba(var(--brand-primary-rgb), 0.5), rgba(236,72,153,0.4), rgba(var(--brand-primary-rgb), 0.5))' }}
        />

        {STEPS.map((item, i) => (
          <motion.div
            key={item.step}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.15, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="frosted-glass p-8 text-center relative overflow-hidden z-10 group"
          >
            {/* Large step number with 3D perspective */}
            <motion.div
              className="absolute top-3 right-4 text-7xl font-display font-black pointer-events-none select-none"
              style={{ color: 'rgba(var(--brand-primary-rgb), 0.05)' }}
              initial={{ rotateX: 90, opacity: 0 }}
              whileInView={{ rotateX: 0, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.2 + 0.3, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            >
              {item.step}
            </motion.div>

            {/* Icon with glow ring */}
            <motion.div
              className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 relative"
              style={{ background: item.colorBg, border: `1px solid ${item.color}22` }}
              whileHover={{ scale: 1.12, rotate: 5 }}
              transition={{ type: 'spring', stiffness: 300 }}
            >
              <item.icon className="w-7 h-7" style={{ color: item.color }} />
              {/* Glow ring behind icon */}
              <div
                className="absolute inset-0 rounded-2xl animate-pulse-glow opacity-50"
                style={{ boxShadow: `0 0 30px ${item.color}30` }}
              />
            </motion.div>

            {/* Step indicator dot */}
            <motion.div
              className="w-3 h-3 rounded-full mx-auto mb-5"
              style={{ background: 'var(--brand-gradient)' }}
              animate={{ scale: [1, 1.3, 1], opacity: [0.7, 1, 0.7] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 }}
            />

            <h3 className="text-heading-sm text-zinc-900 dark:text-white mb-2.5">{item.title}</h3>
            <p className="text-body-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">{item.desc}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
