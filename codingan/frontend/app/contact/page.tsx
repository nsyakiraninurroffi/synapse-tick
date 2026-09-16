'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Mail,
  MapPin,
  Send,
  Github,
  Instagram,
  Linkedin,
  School,
  CheckCircle2,
  Sparkles,
  MessageSquare,
  Clock,
  ExternalLink
} from 'lucide-react';
import { toast } from 'sonner';

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
  const [isSending, setIsSending] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) {
      toast.error('Harap lengkapi semua kolom yang wajib diisi.');
      return;
    }
    setIsSending(true);
    setTimeout(() => {
      setIsSending(false);
      setSubmitted(true);
      toast.success('Pesan Anda berhasil terkirim! Tim kami akan merespons secepatnya. 🚀');
    }, 600);
  };

  return (
    <div className="pt-24 pb-24 min-h-screen bg-[hsl(var(--bg-primary))] transition-colors duration-300">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Navigation Breadcrumb */}
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold text-brand-600 dark:text-brand-400 hover:opacity-80 transition-opacity mb-4"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Beranda
          </Link>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-600 dark:text-brand-400 text-xs font-bold">
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Kontak & Dukungan Teknis</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-[hsl(var(--text-primary))] tracking-tight mt-2">
            Hubungi Tim SynapseTick
          </h1>
          <p className="text-sm text-[hsl(var(--text-secondary))] mt-1 max-w-xl">
            Punya pertanyaan mengenai kemitraan event, integrasi sistem tiket, atau butuh bantuan teknis? Kami siap membantu Anda.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Author & Developer Profile (Glass Card) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="relative overflow-hidden rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-2xl p-7 sm:p-8 shadow-sm">
              <div className="absolute top-0 right-0 -mr-12 -mt-12 w-44 h-44 bg-brand-500/15 rounded-full blur-2xl pointer-events-none" />

              <div className="relative z-10">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-brand-600 dark:text-brand-400 bg-brand-500/10 px-3 py-1 rounded-full border border-brand-500/20">
                  <Sparkles className="w-3 h-3" /> LEAD DEVELOPER & CREATOR
                </div>
                
                <h2 className="text-2xl font-black text-[hsl(var(--text-primary))] mt-4">
                  Nesya Kirani Nurroffi
                </h2>
                
                <p className="text-xs text-[hsl(var(--text-secondary))] mt-1.5 font-medium flex items-center gap-2">
                  <School className="w-4 h-4 text-brand-500 flex-shrink-0" />
                  <span>SMKN 1 CIANJUR • Rekayasa Perangkat Lunak</span>
                </p>

                {/* Direct Contact Info */}
                <div className="space-y-3 mt-6 pt-6 border-t border-[hsl(var(--border-subtle))]">
                  <div className="flex items-center gap-3 text-xs text-[hsl(var(--text-secondary))]">
                    <div className="w-9 h-9 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-brand-500 flex-shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <span className="font-medium truncate text-[hsl(var(--text-primary))]">
                      nesyakiraninurroff@gmail.com
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-3 text-xs text-[hsl(var(--text-secondary))]">
                    <div className="w-9 h-9 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-brand-500 flex-shrink-0">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <span className="font-medium text-[hsl(var(--text-primary))]">
                      Cianjur, Jawa Barat, Indonesia
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-[hsl(var(--text-secondary))]">
                    <div className="w-9 h-9 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-brand-500 flex-shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                    <span className="font-medium text-[hsl(var(--text-primary))]">
                      Waktu Respon: &lt; 24 Jam
                    </span>
                  </div>
                </div>

                {/* Social Media Portfolio Links */}
                <div className="pt-6 mt-6 border-t border-[hsl(var(--border-subtle))] space-y-3">
                  <p className="text-xs font-bold text-[hsl(var(--text-primary))]">
                    Koneksi & Media Sosial:
                  </p>
                  
                  <div className="flex flex-col gap-2.5">
                    <a
                      href="https://github.com/nsyakiraninurroffi"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-3.5 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))]/60 hover:bg-[hsl(var(--bg-secondary))] transition-all text-xs font-bold text-[hsl(var(--text-primary))] group"
                    >
                      <div className="flex items-center gap-3">
                        <Github className="w-4 h-4 text-[hsl(var(--text-primary))]" />
                        <span>GitHub Profile</span>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-[hsl(var(--text-muted))] group-hover:text-brand-500 transition-colors" />
                    </a>

                    <a
                      href="https://www.instagram.com/nssyyayy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-3.5 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))]/60 hover:bg-[hsl(var(--bg-secondary))] transition-all text-xs font-bold text-[hsl(var(--text-primary))] group"
                    >
                      <div className="flex items-center gap-3">
                        <Instagram className="w-4 h-4 text-pink-500" />
                        <span>Instagram (@nssyyayy)</span>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-[hsl(var(--text-muted))] group-hover:text-brand-500 transition-colors" />
                    </a>

                    <a
                      href="https://www.linkedin.com/in/nesya-kirani-nurroffi-9194213b1/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-3.5 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))]/60 hover:bg-[hsl(var(--bg-secondary))] transition-all text-xs font-bold text-[hsl(var(--text-primary))] group"
                    >
                      <div className="flex items-center gap-3">
                        <Linkedin className="w-4 h-4 text-blue-500" />
                        <span>LinkedIn Profile</span>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-[hsl(var(--text-muted))] group-hover:text-brand-500 transition-colors" />
                    </a>
                  </div>
                </div>

              </div>
            </div>
          </div>

          {/* Right Column: Interactive Glass Contact Form */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-2xl p-7 sm:p-10 shadow-sm">
              <h2 className="text-2xl font-black text-[hsl(var(--text-primary))] tracking-tight">
                Kirim Pesan Langsung ✉️
              </h2>
              <p className="text-xs text-[hsl(var(--text-secondary))] mt-1 mb-8">
                Isi formulir di bawah ini dengan detail kebutuhan atau pertanyaan Anda.
              </p>

              {submitted ? (
                <div className="p-8 rounded-3xl bg-emerald-500/10 border border-emerald-500/20 text-center space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h3 className="text-base font-bold text-emerald-600 dark:text-emerald-400">Pesan Anda Berhasil Terkirim!</h3>
                  <p className="text-xs text-[hsl(var(--text-secondary))] max-w-md mx-auto leading-relaxed">
                    Terima kasih telah menghubungi kami. Kami telah menerima pesan Anda dan akan merespon melalui email secepatnya.
                  </p>
                  <button
                    onClick={() => {
                      setSubmitted(false);
                      setFormData({ name: '', email: '', subject: '', message: '' });
                    }}
                    className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-all shadow-md"
                  >
                    Kirim Pesan Lainnya
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-[hsl(var(--text-primary))]">
                        Nama Lengkap <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Contoh: Budi Santoso"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full px-4 py-3 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 transition-all placeholder:text-[hsl(var(--text-muted))]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-[hsl(var(--text-primary))]">
                        Alamat Email <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="nama@email.com"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-4 py-3 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 transition-all placeholder:text-[hsl(var(--text-muted))]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[hsl(var(--text-primary))]">
                      Subjek Keperluan
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: Kemitraan Event Organizer / Kendala Tiket"
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      className="w-full px-4 py-3 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 transition-all placeholder:text-[hsl(var(--text-muted))]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[hsl(var(--text-primary))]">
                      Pesan atau Detail Pertanyaan <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      required
                      rows={5}
                      placeholder="Tuliskan pertanyaan, saran, atau deskripsi kebutuhan Anda secara detail di sini..."
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className="w-full px-4 py-3 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 transition-all placeholder:text-[hsl(var(--text-muted))] resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSending}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-brand-500 to-indigo-600 hover:from-brand-600 hover:to-indigo-700 text-white font-extrabold text-xs shadow-xl shadow-brand-500/20 transition-all flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-50"
                  >
                    {isSending ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Mengirim Pesan...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Kirim Pesan Sekarang</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
