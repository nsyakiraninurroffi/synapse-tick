'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Search,
  HelpCircle,
  Ticket,
  ShieldCheck,
  Wallet,
  QrCode,
  ArrowLeft,
  ChevronDown,
  MessageSquare,
  Mail,
  PhoneCall,
  Sparkles,
  Zap,
  CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const faqCategories = [
  {
    id: 'tickets',
    title: 'Pembelian & Tiket Digital',
    icon: Ticket,
    items: [
      {
        q: 'Bagaimana cara membeli tiket di SynapseTick?',
        a: 'Pilih event yang kamu inginkan di Katalog Event, tentukan kategori tiket dan jumlah tiket, lalu lakukan pembayaran via Virtual Account atau QRIS. Tiket digital instan langsung muncul di menu "Tiket Saya".'
      },
      {
        q: 'Mengapa QR Code tiket saya selalu berubah setiap saat?',
        a: 'Kami menggunakan enkripsi Dynamic QR Code AES-256 yang diperbarui otomatis setiap 30 detik. Mekanisme ini mencegah penggandaan tiket, pemalsuan, dan screenshot ilegal oleh calo demi keamanan pembeli.'
      },
      {
        q: 'Apakah tiket yang sudah dibeli bisa dibatalkan atau di-refund?',
        a: 'Kebijakan refund dan pertukaran tiket mengikuti syarat yang ditetapkan oleh masing-masing Event Organizer. Anda dapat mengajukan permintaan bantuan melalui tombol Hubungi Dukungan.'
      },
    ],
  },
  {
    id: 'gate',
    title: 'Gate Scanner & Masuk Venue',
    icon: QrCode,
    items: [
      {
        q: 'Bagaimana proses masuk venue saat hari acara berlangsung?',
        a: 'Cukup buka aplikasi SynapseTick atau tunjukkan Dynamic QR Code dari menu Tiket Saya di smartphone kamu ke petugas gate scanner untuk verifikasi berkecepatan tinggi (&lt; 0.5 detik).'
      },
      {
        q: 'Apakah pemindaian tiket tetap bekerja jika koneksi internet di venue buruk?',
        a: 'Tentu saja! Sistem Staff Gate Scanner SynapseTick dilengkapi teknologi Local SQLite Caching dan sinkronisasi otomatis background sehingga verifikasi tiket tetap 100% lancar walau offline.'
      },
    ],
  },
  {
    id: 'wallet',
    title: 'E-Wallet & Cashless Venue',
    icon: Wallet,
    items: [
      {
        q: 'Bagaimana cara belanja makanan atau merchandise di lokasi event?',
        a: 'Tunjukkan QR E-Wallet kamu di menu Wallet atau tap wristband NFC ke kasir booth vendor terdaftar. Saldo akan otomatis terpotong tanpa perlu repot membawa uang tunai fisik.'
      },
      {
        q: 'Bagaimana cara melakukan isi ulang (Top Up) saldo E-Wallet?',
        a: 'Buka menu E-Wallet, pilih nominal preset yang tersedia (atau masukkan nominal sendiri), lalu lakukan konfirmasi instant credit menggunakan QRIS ataupun Virtual Account.'
      },
    ],
  },
  {
    id: 'security',
    title: 'Keamanan & Akun',
    icon: ShieldCheck,
    items: [
      {
        q: 'Apakah data pribadi dan pembayaran saya aman?',
        a: 'Ya, seluruh transaksi pembayaran diproses melalui gateway berlisensi resmi Bank Indonesia dengan enkripsi SSL 256-bit standar perbankan internasional.'
      },
      {
        q: 'Bagaimana jika akun saya tidak sengaja keluar saat di gate?',
        a: 'Anda dapat masuk kembali dengan email dan kata sandi Anda. Saldo dan tiket Anda aman tersimpan di cloud database kami.'
      },
    ],
  },
];

export default function HelpPage() {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('tickets');
  const [openItem, setOpenItem] = useState<string | null>('tickets-0');

  return (
    <div className="pt-24 pb-24 min-h-screen bg-[hsl(var(--bg-primary))] transition-colors duration-300">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Header Section */}
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold text-brand-600 dark:text-brand-400 hover:opacity-80 transition-opacity mb-4"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Beranda
          </Link>
          
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-600 dark:text-brand-400 text-xs font-bold mb-3">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Pusat Bantuan & FAQ</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black text-[hsl(var(--text-primary))] tracking-tight">
            Ada Yang Bisa Kami Bantu? 💬
          </h1>
          <p className="text-sm text-[hsl(var(--text-secondary))] mt-1 max-w-xl">
            Temukan jawaban cepat seputar pemesanan tiket, pemindaian gate masuk, dompet digital cashless, dan fitur lainnya.
          </p>
        </div>

        {/* Dynamic Search Box (Glassmorphic) */}
        <div className="relative">
          <div className="flex items-center gap-3 p-3.5 sm:p-4 rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-2xl shadow-sm focus-within:ring-2 focus-within:ring-brand-500/40 focus-within:border-brand-500 transition-all">
            <Search className="w-5 h-5 text-[hsl(var(--text-muted))] ml-2 flex-shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari pertanyaan... (contoh: refund, QR code dynamic, topup e-wallet)"
              className="flex-1 bg-transparent text-sm text-[hsl(var(--text-primary))] placeholder-[hsl(var(--text-muted))] outline-none font-medium"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="text-xs px-2 py-1 rounded-lg bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-primary))]"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Categories Horizontal Tabs */}
        <div className="flex gap-2.5 overflow-x-auto pb-2 no-scrollbar">
          {faqCategories.map((cat) => {
            const Icon = cat.icon;
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => {
                  setActiveCategory(cat.id);
                  setOpenItem(`${cat.id}-0`);
                }}
                className={`flex items-center gap-2.5 px-5 py-3 rounded-2xl text-xs font-bold whitespace-nowrap transition-all border ${
                  isActive
                    ? 'bg-brand-500 text-[#03141A] border-brand-500 shadow-md shadow-brand-500/20'
                    : 'border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-md text-[hsl(var(--text-secondary))] hover:bg-[hsl(var(--bg-secondary))] hover:text-[hsl(var(--text-primary))]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{cat.title}</span>
              </button>
            );
          })}
        </div>

        {/* FAQ Accordion Items */}
        <div className="space-y-3.5">
          {faqCategories
            .filter((c) => (search ? true : c.id === activeCategory))
            .map((cat) =>
              cat.items
                .filter(
                  (item) =>
                    !search ||
                    item.q.toLowerCase().includes(search.toLowerCase()) ||
                    item.a.toLowerCase().includes(search.toLowerCase())
                )
                .map((item, idx) => {
                  const key = `${cat.id}-${idx}`;
                  const isOpen = openItem === key;
                  return (
                    <div
                      key={key}
                      className={`rounded-3xl border transition-all overflow-hidden ${
                        isOpen
                          ? 'border-brand-500/40 bg-[hsl(var(--bg-card))]/90 shadow-sm'
                          : 'border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/60 hover:bg-[hsl(var(--bg-card))]'
                      }`}
                    >
                      <button
                        onClick={() => setOpenItem(isOpen ? null : key)}
                        className="w-full p-5 sm:p-6 text-left flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-[hsl(var(--text-primary))]"
                      >
                        <span className="leading-snug">{item.q}</span>
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform duration-200 ${
                          isOpen ? 'bg-brand-500/10 text-brand-500 rotate-180' : 'text-[hsl(var(--text-muted))]'
                        }`}>
                          <ChevronDown className="w-4 h-4" />
                        </div>
                      </button>
                      
                      <AnimatePresence>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="px-5 sm:px-6 pb-6 text-xs sm:text-sm text-[hsl(var(--text-secondary))] leading-relaxed border-t border-[hsl(var(--border-subtle))] pt-4">
                              {item.a}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })
            )}
        </div>

        {/* Contact Support Banner Card */}
        <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-gradient-to-br from-[hsl(var(--bg-card))] via-brand-500/5 to-[hsl(var(--bg-secondary))] p-8 sm:p-10 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm">
          <div className="space-y-1">
            <h3 className="text-xl font-black text-[hsl(var(--text-primary))]">
              Masih Memerlukan Bantuan Lanjutan?
            </h3>
            <p className="text-xs sm:text-sm text-[hsl(var(--text-secondary))] max-w-md">
              Tim spesialis kami siap menjawab pertanyaan teknis maupun pertanyaan seputar pembelian Anda 24/7.
            </p>
          </div>
          
          <Link
            href="/contact"
            className="px-6 py-3.5 rounded-2xl bg-brand-500 hover:bg-brand-600 text-[#03141A] font-extrabold text-xs shadow-lg shadow-brand-500/25 transition-all whitespace-nowrap active:scale-95"
          >
            Hubungi Customer Care
          </Link>
        </div>

      </div>
    </div>
  );
}
