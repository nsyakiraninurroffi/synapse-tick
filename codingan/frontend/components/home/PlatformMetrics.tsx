'use client';

import { motion } from 'framer-motion';
import Counter from '@/components/ui/Counter';

const METRICS = [
  { num: 250000, suffix: '+', label: 'Tiket Diterbitkan', color: 'var(--brand-primary)' },
  { num: 65000, suffix: '+', label: 'Pengunjung Aktif', color: '#EC4899' },
  { num: 500, suffix: '+', label: 'Event Mitra Resmi', color: '#8B5CF6' },
  { num: 99, suffix: '.9%', label: 'SLA Keandalan Gate', color: 'var(--state-success)' },
];

export default function PlatformMetrics() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 cv-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="frosted-glass p-8 sm:p-10 relative overflow-hidden"
      >
        {/* Decorative gradient corners */}
        <div className="absolute top-0 left-0 w-48 h-48 rounded-full -z-0 pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(var(--brand-primary-rgb), 0.08) 0%, transparent 70%)', filter: 'blur(40px)' }} />
        <div className="absolute bottom-0 right-0 w-48 h-48 rounded-full -z-0 pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(236,72,153,0.06) 0%, transparent 70%)', filter: 'blur(40px)' }} />

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 text-center relative z-10">
          {METRICS.map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="p-2 relative group"
            >
              {/* Glow effect behind number */}
              <div
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                style={{ background: `radial-gradient(circle, ${item.color}15 0%, transparent 70%)`, filter: 'blur(20px)' }}
              />
              <p className="text-3xl sm:text-4xl font-display font-black holo-text relative z-10">
                <Counter to={item.num} suffix={item.suffix} />
              </p>
              <p className="text-caption text-zinc-500 dark:text-zinc-400 mt-2 uppercase">{item.label}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
