'use client';

import { motion } from 'framer-motion';
import { Search, Sparkles } from 'lucide-react';
import clsx from 'clsx';
import Ticket3DScene from './Ticket3DScene';
import FloatingParticles from './FloatingParticles';

interface HeroSectionProps {
  search: string;
  setSearch: (val: string) => void;
  handleSearch: (e: React.FormEvent) => void;
  activeCategory: string;
  handleCategory: (val: string) => void;
  categories: string[];
}

const HERO_ANIM = {
  container: {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.12 } },
  },
  item: {
    hidden: { opacity: 0, y: 24 },
    show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] } },
  },
};

export default function HeroSection({
  search,
  setSearch,
  handleSearch,
  activeCategory,
  handleCategory,
  categories,
}: HeroSectionProps) {
  return (
    <section className="relative pt-8 pb-16 md:pt-16 md:pb-24 px-4 overflow-hidden">

      {/* Floating particles */}
      <FloatingParticles />

      {/* Dramatic ambient glow behind hero */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] rounded-full pointer-events-none -z-10"
        style={{ background: 'radial-gradient(ellipse, rgba(var(--brand-primary-rgb), 0.12) 0%, transparent 70%)', filter: 'blur(80px)' }}
      />
      <div className="absolute top-1/2 right-0 w-[500px] h-[500px] rounded-full pointer-events-none -z-10"
        style={{ background: 'radial-gradient(circle, rgba(236, 72, 153, 0.08) 0%, transparent 70%)', filter: 'blur(100px)' }}
      />

      {/* Main layout: text left, 3D ticket right on desktop */}
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-4 items-center">

          {/* LEFT: Text Content */}
          <motion.div
            variants={HERO_ANIM.container}
            initial="hidden"
            animate="show"
            className="text-center lg:text-left"
          >
            {/* Status Capsule */}
            <motion.div variants={HERO_ANIM.item} className="mb-6">
              <span className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full frosted-glass text-xs font-semibold tracking-wide">
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                <span className="text-zinc-500 dark:text-zinc-400">
                  Platform SaaS Ticketing & Smart Access #1 di Indonesia
                </span>
              </span>
            </motion.div>

            {/* Large Title */}
            <motion.h1
              variants={HERO_ANIM.item}
              className="text-4xl sm:text-5xl md:text-6xl lg:text-[4.2rem] font-display font-black tracking-tight leading-[1.04] mb-5"
            >
              <span className="text-zinc-900 dark:text-white">Event Impian Kamu,</span>
              <br />
              <span className="holo-text">Tanpa Hambatan.</span>
            </motion.h1>

            {/* Subtitle */}
            <motion.p
              variants={HERO_ANIM.item}
              className="text-body-md sm:text-body-lg text-zinc-500 dark:text-zinc-400 max-w-xl mx-auto lg:mx-0 mb-8 leading-relaxed text-balance"
            >
              Pesan tiket konser, festival, dan seminar favoritmu secara instan. 
              Validasi scanner gate 0.3 detik anti-calo, ekosistem e-wallet cashless, 
              dan pembayaran aman via Midtrans.
            </motion.p>

            {/* Search Form */}
            <motion.form
              variants={HERO_ANIM.item}
              onSubmit={handleSearch}
              className="max-w-xl mx-auto lg:mx-0 mb-6"
            >
              <div className="flex items-center gap-2 p-1.5 rounded-full frosted-glass hover:shadow-lg transition-shadow duration-300 focus-within:border-[rgba(var(--brand-primary-rgb),0.4)] focus-within:shadow-[0_0_0_4px_rgba(var(--brand-primary-rgb),0.1)]">
                <div className="flex items-center gap-3 px-4 flex-1">
                  <Search className="w-4 h-4 text-zinc-400 flex-shrink-0" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari konser, artis, festival, atau kota..."
                    className="w-full bg-transparent text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none"
                  />
                </div>
                <button type="submit" className="btn-primary btn-sm rounded-full px-6 shadow-none flex-shrink-0">
                  <Sparkles className="w-3.5 h-3.5" />
                  Cari
                </button>
              </div>
            </motion.form>

            {/* Category Chips */}
            <motion.div
              variants={HERO_ANIM.item}
              className="flex items-center justify-center lg:justify-start gap-2 flex-wrap"
            >
              <button
                onClick={() => handleCategory('')}
                className={clsx('chip text-xs', activeCategory === '' && 'chip-selected')}
              >
                Semua
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => handleCategory(cat)}
                  className={clsx('chip text-xs', activeCategory === cat && 'chip-selected')}
                >
                  {cat}
                </button>
              ))}
            </motion.div>
          </motion.div>

          {/* RIGHT: 3D Ticket Scene */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="hidden lg:flex items-center justify-center"
          >
            <Ticket3DScene />
          </motion.div>

        </div>

        {/* Mobile-only: smaller 3D ticket below search */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="lg:hidden mt-10 flex justify-center"
        >
          <Ticket3DScene />
        </motion.div>
      </div>
    </section>
  );
}
