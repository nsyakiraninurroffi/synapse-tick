'use client';

import { motion } from 'framer-motion';
import { Users, CreditCard, RefreshCw, Activity } from 'lucide-react';

// Honest, verifiable platform capabilities — no fabricated vanity metrics.
const METRICS = [
  {
    Icon: Users,
    value: '5',
    label: 'Peran Pengguna',
    sub: 'Super Admin, Organizer, Pengunjung, Staff Gate & Vendor',
  },
  {
    Icon: CreditCard,
    value: '5',
    label: 'Kanal Pembayaran',
    sub: 'E-wallet, Bank VA, QRIS, Saldo & Kartu',
  },
  {
    Icon: RefreshCw,
    value: '30s',
    label: 'Rotasi QR Dinamis',
    sub: 'Token gate diperbarui otomatis tiap 30 detik',
  },
  {
    Icon: Activity,
    value: 'Real-time',
    label: 'Analitik Penjualan',
    sub: 'Omzet, okupansi & check-in per event',
  },
];

export default function PlatformMetrics() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="p-8 sm:p-10 relative overflow-hidden"
        style={{
          background: 'var(--glass-bg)',
          border: '1px solid var(--glass-border)',
          boxShadow: 'var(--shadow-md)',
        }}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {METRICS.map((item, i) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08, duration: 0.4 }}
              className="text-center"
            >
              <div
                className="w-11 h-11 mx-auto rounded-xl flex items-center justify-center mb-3"
                style={{ background: 'var(--accent-soft)' }}
              >
                <item.Icon className="w-5 h-5 text-[#3CD7F0]" />
              </div>
              <p className="text-2xl sm:text-3xl font-black tracking-tight" style={{ color: 'var(--text-1)' }}>
                {item.value}
              </p>
              <p className="text-sm font-bold mt-1" style={{ color: 'var(--text-1)' }}>
                {item.label}
              </p>
              <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-3)' }}>
                {item.sub}
              </p>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
