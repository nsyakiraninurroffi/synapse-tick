'use client';

import { motion } from 'framer-motion';
import { Zap, ShieldCheck, CreditCard, ScanLine } from 'lucide-react';
import clsx from 'clsx';
import SectionHeader from '@/components/ui/SectionHeader';

const FEATURES = [
  {
    icon: Zap,
    title: 'Virtual Queue System',
    desc: 'Antrian cerdas berbasis Redis menangani lonjakan jutaan request tiket tanpa server crash saat war tiket berlangsung.',
    color: 'text-brand-500',
    colorBg: 'var(--state-info-bg)',
    badge: 'Kapasitas 100K RPS',
  },
  {
    icon: ShieldCheck,
    title: 'Dynamic QR Anti-Calo',
    desc: 'Kode QR tiket diperbarui otomatis setiap 30 detik berbasis HMAC-SHA256 untuk memblokir duplikasi screenshot calo.',
    color: 'text-pink-500',
    colorBg: 'rgba(236,72,153,0.1)',
    badge: 'AES-256 Encrypted',
  },
  {
    icon: CreditCard,
    title: 'Cashless E-Wallet Venue',
    desc: 'Dompet digital terintegrasi untuk transaksi tap NFC cepat di booth tenant makanan, minuman, dan merchandise resmi.',
    color: 'text-emerald-500',
    colorBg: 'var(--state-success-bg)',
    badge: 'Tap NFC 0.5s',
  },
  {
    icon: ScanLine,
    title: 'Offline Gate Scanner',
    desc: 'Validasi tiket 0.3 detik tetap berjalan lancar dan akurat meski koneksi internet venue terputus total.',
    color: 'text-amber-500',
    colorBg: 'var(--state-warning-bg)',
    badge: 'Offline SQLite Sync',
  },
];

export default function BentoFeatures() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 cv-auto">
      <SectionHeader
        label="⚡ Arsitektur Enterprise"
        title={<>Mengapa Memilih <span className="holo-text">SynapseTick?</span></>}
        description="Infrastruktur enterprise dirancang untuk keamanan tinggi, performa kilat, dan kenyamanan terbaik."
      />

      {/* Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mt-14">
        {FEATURES.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ delay: i * 0.08, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="bento-3d"
          >
            <div className="bento-card p-6 gap-5 group h-full">
              <div>
                <div className="flex items-center justify-between mb-5">
                  <motion.div
                    className={clsx('w-12 h-12 rounded-2xl flex items-center justify-center transition-transform duration-300', f.color)}
                    style={{ background: f.colorBg }}
                    whileHover={{ scale: 1.15, rotate: 6 }}
                    transition={{ type: 'spring', stiffness: 300 }}
                  >
                    <f.icon className="w-5.5 h-5.5" />
                  </motion.div>
                  <span className="text-[10px] font-mono font-bold px-3 py-1 rounded-full"
                    style={{ background: 'var(--state-info-bg)', color: 'var(--state-info)', border: '1px solid var(--state-info-border)' }}>
                    {f.badge}
                  </span>
                </div>
                <h3 className="text-heading-sm text-zinc-900 dark:text-white mb-2">{f.title}</h3>
                <p className="text-body-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">{f.desc}</p>
              </div>

              {/* Decorative bottom gradient line on hover */}
              <div className="h-0.5 w-0 group-hover:w-full rounded-full transition-all duration-500 ease-apple-spring mt-2"
                style={{ background: 'var(--brand-gradient)' }} />
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
