'use client';

import Link from 'next/link';
import { ArrowLeft, Shield, CheckCircle2, FileText, Sparkles } from 'lucide-react';

export default function TermsPage() {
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
            <Shield className="w-3.5 h-3.5" />
            <span>Kebijakan Layanan & Hukum</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black text-[hsl(var(--text-primary))] tracking-tight">
            Syarat & Ketentuan Penggunaan
          </h1>
          <p className="text-xs text-[hsl(var(--text-muted))] mt-2">
            Terakhir Diperbarui: 11 Agustus 2026 • Versi 2.4-Production
          </p>
        </div>

        {/* Content Container (Apple HIG Glassmorphism) */}
        <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-2xl p-7 sm:p-12 shadow-sm space-y-8">
          
          <div className="p-4 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-brand-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-[hsl(var(--text-secondary))] leading-relaxed">
              Selamat datang di <strong>SynapseTick</strong>. Dokumen ini mengatur hak, kewajiban, dan ketentuan penggunaan seluruh layanan platform ticketing terintegrasi dan ekosistem cashless kami.
            </p>
          </div>

          <div className="space-y-8 text-xs sm:text-sm text-[hsl(var(--text-secondary))] leading-relaxed">
            
            <section className="space-y-2.5">
              <h2 className="text-base font-bold text-[hsl(var(--text-primary))] flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-lg bg-brand-500/10 text-brand-500 flex items-center justify-center text-xs font-black">
                  1
                </div>
                <span>Ketentuan Umum & Akun Pengguna</span>
              </h2>
              <p>
                Dengan mengakses dan menggunakan platform <strong>SynapseTick</strong> (Web & Mobile Application), Anda menyetujui untuk terikat oleh seluruh Syarat dan Ketentuan ini. Platform ini dikembangkan oleh <strong>Nesya Kirani Nurroffi (SMKN 1 CIANJUR)</strong> sebagai platform SaaS Ticketing Event modern dan transaksi venue cashless.
              </p>
            </section>

            <section className="space-y-2.5">
              <h2 className="text-base font-bold text-[hsl(var(--text-primary))] flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-lg bg-brand-500/10 text-brand-500 flex items-center justify-center text-xs font-black">
                  2
                </div>
                <span>Pembelian, Validasi & Kepemilikan Tiket</span>
              </h2>
              <p>
                Semua pembelian tiket bersifat resmi dan diterbitkan langsung dengan enkripsi Dynamic QR AES-256 bits. Tiket digital terikat pada akun pembeli dan tidak diperkenankan untuk diperjualbelikan secara tidak sah di luar platform (Calo Tiket). Segala bentuk manipulasi sistem tiket akan ditindaklanjuti secara hukum.
              </p>
            </section>

            <section className="space-y-2.5">
              <h2 className="text-base font-bold text-[hsl(var(--text-primary))] flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-lg bg-brand-500/10 text-brand-500 flex items-center justify-center text-xs font-black">
                  3
                </div>
                <span>Sistem Gate Access & Verifikasi Venue</span>
              </h2>
              <p>
                Tiket digital hanya valid jika diverifikasi secara resmi melalui perangkat Staff Gate Scanner SynapseTick. Tangkapan layar gambar (screenshot) tidak sah untuk akses masuk venue karena token dynamic QR diperbarui secara berkala otomatis setiap 30 detik untuk menjamin keamanan acara.
              </p>
            </section>

            <section className="space-y-2.5">
              <h2 className="text-base font-bold text-[hsl(var(--text-primary))] flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-lg bg-brand-500/10 text-brand-500 flex items-center justify-center text-xs font-black">
                  4
                </div>
                <span>Transaksi Cashless & Saldo E-Wallet</span>
              </h2>
              <p>
                Saldo E-Wallet yang tersimpan pada akun pengguna dapat dipakai langsung untuk transaksi belanja di booth Vendor resmi acara. Saldo pengguna dilindungi sistem otorisasi berlapis dan dapat dilakukan penarikan maupun pengembalian sesuai prosedur refund resmi penyelenggara event.
              </p>
            </section>

            <section className="space-y-2.5">
              <h2 className="text-base font-bold text-[hsl(var(--text-primary))] flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-lg bg-brand-500/10 text-brand-500 flex items-center justify-center text-xs font-black">
                  5
                </div>
                <span>Perubahan Ketentuan Layanan</span>
              </h2>
              <p>
                SynapseTick berhak melakukan pembaruan atau modifikasi syarat ketentuan ini sewaktu-waktu. Pengguna disarankan untuk meninjau halaman ini secara berkala untuk mengetahui pembaruan terbaru.
              </p>
            </section>

          </div>

          <div className="pt-6 border-t border-[hsl(var(--border-subtle))] flex items-center justify-between text-xs text-[hsl(var(--text-muted))]">
            <span>&copy; {new Date().getFullYear()} SynapseTick SaaS Platform.</span>
            <Link href="/privacy" className="text-brand-500 hover:underline font-bold">
              Lihat Kebijakan Privasi &rarr;
            </Link>
          </div>

        </div>

      </div>
    </div>
  );
}
