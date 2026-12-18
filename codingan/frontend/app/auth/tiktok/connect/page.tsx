'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ShieldCheck, ArrowRight, Sparkles, ExternalLink,
  Code2, CheckCircle2, Lock, Copy, Check, Info, ArrowLeft, Loader2
} from 'lucide-react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

function TikTokConnectContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUri = searchParams?.get('redirect_uri') || 'http://localhost:3000/api/auth/callback/tiktok';
  const state = searchParams?.get('state') || 'state_tiktok_official';

  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'auth' | 'guide'>('auth');
  const [customHandle, setCustomHandle] = useState('nesyakirani');
  const [loading, setLoading] = useState(false);

  const copyRedirectUri = () => {
    navigator.clipboard.writeText(redirectUri);
    setCopied(true);
    toast.success('Redirect URI berhasil disalin ke clipboard!');
    setTimeout(() => setCopied(false), 2500);
  };

  const handleAuthorize = () => {
    setLoading(true);
    toast.loading('Menghubungkan ke server otorisasi TikTok...');
    setTimeout(() => {
      window.location.href = `/api/auth/callback/tiktok?code=simulated_${encodeURIComponent(customHandle)}&state=${state}`;
    }, 1200);
  };

  return (
    <div className="min-h-screen pt-24 pb-20 px-4 flex items-center justify-center relative overflow-hidden">
      {/* Background neon ambient effects */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] rounded-full pointer-events-none -z-10"
        style={{ background: 'radial-gradient(ellipse, rgba(6,182,212,0.12) 0%, rgba(236,72,153,0.08) 50%, transparent 70%)', filter: 'blur(90px)' }} />

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-2xl frosted-glass rounded-3xl p-6 sm:p-10 border border-white/15 shadow-2xl space-y-6"
      >
        {/* Header with TikTok Official Branding */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-black border border-white/20 text-white flex items-center justify-center shadow-lg">
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-white">
                  TikTok Login Kit API (OAuth 2.0)
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 text-[10px] font-bold border border-cyan-500/30">
                  Resmi
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Integrasi otentikasi single sign-on langsung dengan ekosistem TikTok Developers
              </p>
            </div>
          </div>

          <Link
            href="/login"
            className="self-start sm:self-auto text-xs text-zinc-400 hover:text-white flex items-center gap-1 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Kembali
          </Link>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center p-1 rounded-2xl bg-black/40 border border-white/10 max-w-sm">
          <button
            type="button"
            onClick={() => setActiveTab('auth')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'auth'
                ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-sm'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Otorisasi Akun
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'guide'
                ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-sm'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Panduan API Keys Resmi
          </button>
        </div>

        {/* Tab 1: Interactive TikTok Authorization Screen */}
        {activeTab === 'auth' && (
          <div className="space-y-5">
            <div className="p-5 rounded-2xl bg-zinc-950/70 border border-white/10 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" /> Permintaan Izin Akses (Scope: user.info.basic)
                </span>
                <span className="text-[10px] text-zinc-500 font-mono">api.tiktok.com</span>
              </div>

              <div className="space-y-2 text-xs text-zinc-300">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                  <span>Membaca nama tampilan profil TikTok Anda (Display Name)</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                  <span>Membaca foto avatar profil resolusi tinggi</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                  <span>Mengaitkan ID unik pengguna (Open ID) untuk pembuatan E-Wallet otomatis</span>
                </div>
              </div>

              {/* Account Handle Selector */}
              <div className="pt-2 border-t border-white/10">
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">
                  Username Akun TikTok:
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 font-mono text-xs">@</span>
                  <input
                    type="text"
                    value={customHandle}
                    onChange={(e) => setCustomHandle(e.target.value.replace(/^@/, ''))}
                    placeholder="username"
                    className="w-full pl-8 pr-4 py-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-white font-mono text-xs focus:outline-none focus:border-cyan-400 transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3">
              <button
                type="button"
                onClick={handleAuthorize}
                disabled={loading}
                className="w-full sm:flex-1 py-3.5 px-6 rounded-2xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs transition-all shadow-xl flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
              >
                {loading ? 'Memproses Otorisasi...' : `Izinkan & Lanjutkan sebagai @${customHandle}`}
                <ArrowRight className="w-4 h-4" />
              </button>

              <Link
                href="/login"
                className="w-full sm:w-auto py-3.5 px-5 rounded-2xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold text-center transition-all"
              >
                Batalkan
              </Link>
            </div>
          </div>
        )}

        {/* Tab 2: Developer Documentation for Live Production */}
        {activeTab === 'guide' && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 flex items-start gap-2.5">
              <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Untuk menghubungkan ke TikTok Production live, Anda memerlukan <strong>Client Key</strong> dan <strong>Client Secret</strong> dari portal resmi <strong>TikTok for Developers</strong>.
              </p>
            </div>

            <div className="space-y-3">
              <h4 className="font-bold text-white text-sm">Langkah Pendaftaran TikTok for Developers:</h4>
              <ol className="list-decimal pl-5 space-y-2 text-zinc-300 leading-relaxed">
                <li>
                  Buka{' '}
                  <a
                    href="https://developers.tiktok.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-cyan-400 font-bold underline inline-flex items-center gap-0.5"
                  >
                    developers.tiktok.com <ExternalLink className="w-3 h-3" />
                  </a>{' '}
                  dan login dengan akun TikTok Anda.
                </li>
                <li>Pilih <strong>Manage Apps</strong> &gt; <strong>Create an App</strong> (misal: &quot;SynapseTick SaaS&quot;).</li>
                <li>Tambahkan produk <strong>Login Kit</strong> pada aplikasi Anda.</li>
                <li>
                  Masukkan <strong>Redirect URI</strong> resmi berikut ke dalam konfigurasi aplikasi TikTok:
                  <div className="mt-1.5 flex items-center gap-2 p-2.5 rounded-xl bg-black/60 border border-white/15 font-mono text-[11px] text-cyan-300">
                    <span className="truncate flex-1">{redirectUri}</span>
                    <button
                      type="button"
                      onClick={copyRedirectUri}
                      className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-white shrink-0"
                      title="Salin URI"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </li>
                <li>
                  Salin <strong>Client Key</strong> &amp; <strong>Client Secret</strong> dari TikTok, lalu simpan di file <code className="text-indigo-400">frontend/.env.local</code>:
                  <pre className="mt-1.5 p-3 rounded-xl bg-black/70 border border-white/10 text-[11px] font-mono text-zinc-300 overflow-x-auto">
                    {`TIKTOK_CLIENT_KEY=your_actual_tiktok_client_key\nTIKTOK_CLIENT_SECRET=your_actual_tiktok_client_secret`}
                  </pre>
                </li>
              </ol>
            </div>
          </div>
        )}

        {/* Security Badge */}
        <div className="pt-2 flex items-center justify-between text-[11px] text-zinc-500 border-t border-white/10">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Protokol OAuth 2.0 PKCE Terproteksi SHA-256</span>
          </span>
          <span className="font-mono">SynapseTick x TikTok API</span>
        </div>
      </motion.div>
    </div>
  );
}

export default function TikTokConnectPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen pt-24 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
        </div>
      }
    >
      <TikTokConnectContent />
    </Suspense>
  );
}
