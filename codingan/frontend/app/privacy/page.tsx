'use client';

import Link from 'next/link';
import { ArrowLeft, Lock, ShieldCheck, CheckCircle2, Sparkles, KeyRound } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <div className="pt-24 pb-24 min-h-screen bg-[hsl(var(--bg-primary))] transition-colors duration-300">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Header Breadcrumb */}
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold text-brand-600 dark:text-brand-400 hover:opacity-80 transition-opacity mb-4"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Beranda
          </Link>
          
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-600 dark:text-brand-400 text-xs font-bold mb-3">
            <Lock className="w-3.5 h-3.5" />
            <span>Privasi & Perlindungan Data</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black text-[hsl(var(--text-primary))] tracking-tight">
            Kebijakan Privasi
          </h1>
          <p className="text-xs text-[hsl(var(--text-muted))] mt-2">
            Terakhir Diperbarui: 11 Agustus 2026 • Standar Keamanan Enkripsi End-to-End
          </p>
        </div>

        {/* Content Container (Apple HIG Glassmorphism) */}
        <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-2xl p-7 sm:p-12 shadow-sm space-y-8">
          
          <div className="p-4 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-start gap-3">
            <KeyRound className="w-5 h-5 text-brand-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-[hsl(var(--text-secondary))] leading-relaxed">
              Privasi dan keamanan data Anda adalah prioritas utama SynapseTick. Kami berkomitmen untuk menjaga kerahasiaan informasi personal dan transaksi Anda dengan standar keamanan tertinggi.
            </p>
          </div>

          <div className="space-y-8 text-xs sm:text-sm text-[hsl(var(--text-secondary))] leading-relaxed">
            
            <section className="space-y-2.5">
              <h2 className="text-base font-bold text-[hsl(var(--text-primary))] flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center text-xs font-black">
                  1
                </div>
                <span>Informasi Yang Kami Kumpulkan</span>
              </h2>
              <p>
                SynapseTick hanya mengumpulkan data esensial yang diperlukan untuk operasional ticketing, seperti nama lengkap, alamat email, nomor telepon terdaftar, serta catatan transaksi pemesanan tiket dan e-wallet. Informasi ini digunakan secara ketat untuk validasi kehadiran di gerbang acara dan penerbitan faktur elektronik.
              </p>
            </section>

            <section className="space-y-2.5">
              <h2 className="text-base font-bold text-[hsl(var(--text-primary))] flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center text-xs font-black">
                  2
                </div>
                <span>Enkripsi & Keamanan Tingkat Tinggi</span>
              </h2>
              <p>
                Seluruh kata sandi akun pengguna diamankan menggunakan algoritma hash <strong>bcrypt dengan 12 rounds salt</strong>. Token Dynamic QR tiket dienkripsi secara berkala menggunakan standar militer <strong>AES-256</strong>, menjamin bahwa kode tidak dapat direkayasa atau dipalsukan oleh pihak ketiga.
              </p>
            </section>

            <section className="space-y-2.5">
              <h2 className="text-base font-bold text-[hsl(var(--text-primary))] flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center text-xs font-black">
                  3
                </div>
                <span>Kerahasiaan & Pembagian Data</span>
              </h2>
              <p>
                Kami mematuhi etika perlindungan privasi yang ketat. Data pribadi Anda tidak akan pernah dijual, disewakan, atau diperdagangkan ke pihak ketiga mana pun. Data hanya dibagikan secara terbatas kepada penyelenggara acara resmi yang Anda ikuti semata-mata untuk verifikasi gate masuk.
              </p>
            </section>

            <section className="space-y-2.5">
              <h2 className="text-base font-bold text-[hsl(var(--text-primary))] flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center text-xs font-black">
                  4
                </div>
                <span>Hak Pengguna Atas Data Pribadi</span>
              </h2>
              <p>
                Pengguna berhak mengajukan permohonan peninjauan data, pembaruan informasi profil, maupun penghapusan akun permanen sewaktu-waktu melalui layanan kontak bantuan kami.
              </p>
            </section>

          </div>

          <div className="pt-6 border-t border-[hsl(var(--border-subtle))] flex items-center justify-between text-xs text-[hsl(var(--text-muted))]">
            <span>&copy; {new Date().getFullYear()} SynapseTick Data Protection.</span>
            <Link href="/terms" className="text-brand-500 hover:underline font-bold">
              Lihat Syarat & Ketentuan &rarr;
            </Link>
          </div>

        </div>

      </div>
    </div>
  );
}
