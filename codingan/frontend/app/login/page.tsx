'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { authAPI } from '@/lib/api';
import { getDashboardRoute } from '@/lib/utils/roles';
import { useAuthStore } from '@/store/authStore';
import {
  Lock, Mail, ArrowRight, Loader2, Sparkles, Eye, EyeOff,
  ShieldCheck, CheckCircle2, Building2, User, Key, X
} from 'lucide-react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Logo } from '@/components/ui/Logo';

// 5 Official Demo Accounts
const DEMO_ACCOUNTS = [
  {
    role: 'superadmin',
    label: 'Super Admin',
    email: 'admin@synapsetick.com',
    password: 'password123',
    desc: 'Kelola platform & persetujuan KYC',
    icon: '👑',
  },
  {
    role: 'organizer',
    label: 'Organizer (Verified)',
    email: 'organizer@synapsetick.com',
    password: 'password123',
    desc: 'Buat & publikasi event musik/seni',
    icon: '🏢',
  },
  {
    role: 'pengunjung',
    label: 'Pengunjung',
    email: 'pengunjung@synapsetick.com',
    password: 'password123',
    desc: 'Beli tiket & e-wallet saldo 500K',
    icon: '🎟️',
  },
  {
    role: 'staff',
    label: 'Staff Gate',
    email: 'staff@synapsetick.com',
    password: 'password123',
    desc: 'Scanner QR 0.3s check-in gate',
    icon: '🛡️',
  },
  {
    role: 'vendor',
    label: 'Vendor F&B',
    email: 'vendor@synapsetick.com',
    password: 'password123',
    desc: 'Merchant booth & saldo 2.5 Juta',
    icon: '☕',
  },
];

// Social Providers Config
const SOCIAL_PROVIDERS = [
  {
    id: 'google',
    name: 'Google',
    defaultName: 'Nesya Kirani Nurroffi',
    defaultEmail: 'nesyakiraninurroff@gmail.com',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
      </svg>
    ),
  },
  {
    id: 'facebook',
    name: 'Facebook',
    defaultName: 'Nesya Kirani (FB)',
    defaultEmail: 'nesyakiraninurroff@facebook.com',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="#1877F2">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
      </svg>
    ),
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    defaultName: 'Nesya Kirani',
    defaultEmail: 'nesyakirani@tiktok.com',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>
      </svg>
    ),
  },
];


function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, user, setAuth, loadFromStorage } = useAuthStore();

  // If user is already authenticated, immediately redirect to their role dashboard
  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      const userStr = localStorage.getItem('user');
      if (token && userStr) {
        try {
          const parsedUser = JSON.parse(userStr);
          if (parsedUser?.role) {
            const targetRoute = getDashboardRoute(parsedUser.role);
            window.location.href = targetRoute;
            return;
          }
        } catch {}
      }
    }
    if (isAuthenticated && user?.role) {
      const targetRoute = getDashboardRoute(user.role);
      window.location.href = targetRoute;
    }
  }, [isAuthenticated, user]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Social Login Dialog state
  const [selectedSocial, setSelectedSocial] = useState<typeof SOCIAL_PROVIDERS[0] | null>(null);
  const [socialName, setSocialName] = useState('');
  const [socialEmail, setSocialEmail] = useState('');
  const [socialLoading, setSocialLoading] = useState(false);

  // Detect OAuth errors from query params
  useEffect(() => {
    const errorParam = searchParams?.get('error');
    if (errorParam) {
      if (errorParam === 'OAuthSignin' || errorParam === 'invalid_client') {
        toast.error('Login sosial belum tersedia. Silakan gunakan email & kata sandi.', { duration: 6000 });
      } else if (errorParam === 'OAuthCallback') {
        toast.error('Gagal menyelesaikan login sosial. Coba lagi.', { duration: 6000 });
      } else if (errorParam === 'AccessDenied') {
        toast.info('Login dibatalkan.');
      } else if (errorParam === 'Configuration') {
        toast.error('Login sosial belum tersedia. Gunakan email & kata sandi.', { duration: 6000 });
      }
    }
  }, [searchParams]);

  const handleSocialClick = async (provider: typeof SOCIAL_PROVIDERS[0]) => {
    // For TikTok: directly initiate the official TikTok OAuth 2.0 flow
    if (provider.id === 'tiktok') {
      window.location.href = '/api/auth/tiktok';
      return;
    }

    if (provider.id === 'google' || provider.id === 'facebook') {
      setSocialLoading(true);
      try {
        await signIn(provider.id, { callbackUrl: '/auth/callback' });
      } catch {
        // Fallback to interactive social simulation modal if OAuth keys not configured in .env
        openSocialModal(provider);
      } finally {
        setSocialLoading(false);
      }
    } else {
      openSocialModal(provider);
    }
  };

  const executeLogin = (user: any, token: string, requiresNikCompletion = false, organizerKycStatus: string | null = null) => {
    setAuth(user, token, requiresNikCompletion, organizerKycStatus);

    // NIK completion required (social login new user)
    if (requiresNikCompletion) {
      toast.info('Lengkapi verifikasi NIK KTP untuk melanjutkan.');
      window.location.href = '/auth/complete-profile';
      return;
    }

    // Organizer-specific KYC status feedback
    if (user.role === 'organizer' && organizerKycStatus) {
      if (organizerKycStatus === 'pending') {
        toast.info('Dokumen legalitas Anda sedang dalam proses verifikasi Super Admin.', { duration: 5000 });
      } else if (organizerKycStatus === 'rejected') {
        toast.warning('Pengajuan legalitas Anda sebelumnya ditolak. Silakan perbaiki dan ajukan ulang.', { duration: 6000 });
      } else if (organizerKycStatus === 'unverified') {
        toast.info('Lengkapi data legalitas perusahaan (NIB & NPWP) untuk mulai membuat event.', { duration: 5000 });
      }
    }

    toast.success(`Selamat datang, ${user.nama}!`);
    const targetRoute = getDashboardRoute(user.role);
    window.location.href = targetRoute;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Email dan kata sandi wajib diisi.');
      return;
    }

    setLoading(true);
    try {
      const res = await authAPI.login({ email, password });
      const { user, token, requiresNikCompletion, organizerKycStatus } = res.data.data;
      executeLogin(user, token, requiresNikCompletion, organizerKycStatus);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Login gagal. Periksa kembali email & password.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (acc: typeof DEMO_ACCOUNTS[0]) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setLoading(true);
    try {
      const res = await authAPI.login({ email: acc.email, password: acc.password });
      const { user, token, requiresNikCompletion, organizerKycStatus } = res.data.data;
      executeLogin(user, token, requiresNikCompletion, organizerKycStatus);
    } catch {
      toast.error(`Login demo ${acc.label} gagal. Pastikan backend aktif.`);
    } finally {
      setLoading(false);
    }
  };

  const openSocialModal = (provider: typeof SOCIAL_PROVIDERS[0]) => {
    setSelectedSocial(provider);
    setSocialName(provider.defaultName);
    setSocialEmail(provider.defaultEmail);
  };

  const handleSocialSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedSocial) return;

    setSocialLoading(true);
    const toastId = toast.loading(`Menghubungkan ke ${selectedSocial.name}...`);

    try {
      const res = await authAPI.socialLogin({
        provider: selectedSocial.id,
        email: socialEmail,
        nama: socialName,
      });

      const { user, token, requiresNikCompletion } = res.data.data;
      toast.dismiss(toastId);
      setSelectedSocial(null);
      executeLogin(user, token, requiresNikCompletion, null);
    } catch (err: any) {
      console.warn('Social login error:', err);
      toast.dismiss(toastId);
      toast.error(err.response?.data?.message || 'Login sosial gagal. Gunakan email & kata sandi.');
      setSelectedSocial(null);
    } finally {
      setSocialLoading(false);
    }
  };


  return (
    <div className="min-h-screen pt-24 pb-20 flex items-center justify-center px-4 relative">
      {/* Background ambient radial glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] rounded-full pointer-events-none -z-10"
        style={{ background: 'radial-gradient(ellipse, rgba(var(--brand-primary-rgb), 0.12) 0%, transparent 70%)', filter: 'blur(80px)' }} />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] rounded-full pointer-events-none -z-10"
        style={{ background: 'radial-gradient(circle, rgba(236,72,153,0.08) 0%, transparent 70%)', filter: 'blur(100px)' }} />

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 rounded-3xl frosted-glass overflow-hidden"
      >
        {/* ── Left Form Section (7 cols) ── */}
        <div className="md:col-span-7 p-6 sm:p-10 flex flex-col justify-center space-y-6">
          <div className="flex items-center justify-between">
            <Logo size="md" />
            <span className="badge-holo text-[11px] flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
              Secure Auth
            </span>
          </div>

          <div>
            <h1 className="text-display-sm font-display text-zinc-900 dark:text-white">
              Selamat Datang Kembali 👋
            </h1>
            <p className="text-body-sm mt-1.5 text-zinc-500 dark:text-zinc-400">
              Masuk untuk mengelola tiket, event, dan e-wallet kamu
            </p>
          </div>

          {/* ── Social Login Buttons ── */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-caption text-zinc-400 uppercase">
                Masuk dengan Akun Sosial
              </p>
              <button
                type="button"
                onClick={() => openSocialModal(SOCIAL_PROVIDERS[0])}
                className="text-[11px] font-semibold text-indigo-500 dark:text-indigo-400 hover:underline flex items-center gap-1"
              >
                ⚡ Bypass / Simulasi
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {SOCIAL_PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSocialClick(p)}
                  disabled={socialLoading}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl text-xs font-semibold clear-glass text-zinc-800 dark:text-zinc-200 hover:border-[rgba(var(--brand-primary-rgb),0.4)] hover:shadow-[var(--shadow-glow)] transition-all duration-200 disabled:opacity-50"
                >
                  {socialLoading ? <Loader2 className="w-4 h-4 animate-spin text-zinc-400" /> : p.icon}
                  <span>{p.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* ── 1-Click Official Demo Accounts ── */}
          <div className="p-3.5 rounded-2xl clear-glass space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Akun Demo Resmi (1-Klik Masuk)
              </span>
              <span className="text-[10px] text-zinc-400 font-mono">pass: password123</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.role}
                  type="button"
                  onClick={() => handleQuickLogin(acc)}
                  disabled={loading}
                  className="flex flex-col items-start text-left p-2.5 rounded-xl transition-all duration-200 text-xs border hover:scale-[1.02]"
                  style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)' }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'var(--accent-soft)'; e.currentTarget.style.borderColor = 'var(--accent-border)'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'var(--glass-bg)'; e.currentTarget.style.borderColor = 'var(--glass-border)'; }}
                >
                  <span className="font-bold text-zinc-900 dark:text-white flex items-center gap-1">
                    {acc.icon} {acc.label}
                  </span>
                  <span className="text-[10px] text-zinc-400 truncate w-full">{acc.email}</span>
                </button>
              ))}
            </div>
          </div>

          {/* ── Divider ── */}
          <div className="relative flex items-center justify-center">
            <div className="w-full h-px" style={{ background: 'var(--divider)' }} />
            <span className="px-4 text-caption text-zinc-400 uppercase whitespace-nowrap">
              atau masuk manual
            </span>
            <div className="w-full h-px" style={{ background: 'var(--divider)' }} />
          </div>

          {/* ── Manual Login Form ── */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-zinc-700 dark:text-zinc-300">
                Alamat Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="input-field pl-10"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Kata Sandi
                </label>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-field pl-10 pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full shadow-lg mt-2"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Memproses...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  Masuk ke Akun <ArrowRight className="w-4 h-4" />
                </span>
              )}
            </button>
          </form>

          <p className="text-center text-xs text-zinc-500">
            Belum punya akun?{' '}
            <Link href="/register" className="font-bold text-indigo-500 hover:underline">
              Daftar sekarang
            </Link>
          </p>
        </div>

        {/* ── Right Promo Panel (5 cols) ── */}
        <div className="hidden md:flex md:col-span-5 flex-col justify-between p-8 relative overflow-hidden clear-glass border-t md:border-t-0 md:border-l" style={{ borderColor: 'var(--divider)' }}>
          <div className="space-y-6 relative z-10">
            <span className="badge-holo text-xs">
              SaaS Event Ecosystem
            </span>

            <h2 className="text-2xl font-black text-zinc-900 dark:text-white leading-tight">
              Satu Platform untuk Seluruh Kebutuhan Event
            </h2>

            <div className="space-y-3.5 text-xs text-zinc-600 dark:text-zinc-300">
              <div className="flex items-center gap-2.5 p-3 rounded-xl" style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)' }}>
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--state-success)' }} />
                <span>Validasi Gate Scanner offline 0.3s</span>
              </div>
              <div className="flex items-center gap-2.5 p-3 rounded-xl" style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)' }}>
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--state-success)' }} />
                <span>Dynamic QR HMAC-SHA256 anti-calo</span>
              </div>
              <div className="flex items-center gap-2.5 p-3 rounded-xl" style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)' }}>
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--state-success)' }} />
                <span>Transaksi venue 100% cashless E-Wallet NFC</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl text-xs" style={{ background: 'var(--state-info-bg)', border: '1px solid var(--state-info-border)', color: 'var(--state-info)' }}>
            <p className="font-bold">Butuh Bantuan Akses?</p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
              Gunakan akun demo di sebelah kiri untuk langsung mencoba seluruh role tanpa registrasi.
            </p>
          </div>
        </div>
      </motion.div>

      {/* ── Social Login High-Fidelity Interactive Dialog ── */}
      <AnimatePresence>
        {selectedSocial && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md frosted-glass p-6 sm:p-8 relative shadow-2xl border border-white/15 overflow-hidden"
            >
              {/* Background ambient accent for TikTok */}
              {selectedSocial.id === 'tiktok' && (
                <div className="absolute top-0 right-0 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none -z-10" />
              )}

              <button
                onClick={() => setSelectedSocial(null)}
                className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3.5 mb-5">
                <div className="w-11 h-11 rounded-2xl bg-black text-white border border-white/10 flex items-center justify-center shadow-md">
                  {selectedSocial.icon}
                </div>
                <div>
                  <h3 className="font-bold text-zinc-900 dark:text-white text-base flex items-center gap-1.5">
                    <span>Otorisasi Akun {selectedSocial.name}</span>
                    {selectedSocial.id === 'tiktok' && (
                      <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 text-[10px] font-bold border border-cyan-500/30">
                        OAuth 2.0
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Koneksikan akun {selectedSocial.name} Anda ke platform SynapseTick
                  </p>
                </div>
              </div>

              {/* TikTok Quick Profile Card */}
              {selectedSocial.id === 'tiktok' && (
                <div className="p-3.5 mb-4 rounded-2xl bg-zinc-950/60 border border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-cyan-400 via-indigo-500 to-rose-500 p-0.5">
                      <div className="w-full h-full rounded-full bg-black flex items-center justify-center font-black text-xs text-white">
                        NK
                      </div>
                    </div>
                    <div>
                      <p className="font-bold text-xs text-white flex items-center gap-1">
                        Nesya Kirani
                        <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                      </p>
                      <p className="text-[11px] text-zinc-400 font-mono">@nesyakirani • TikTok</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSocialSubmit()}
                    disabled={socialLoading}
                    className="px-3 py-1.5 rounded-xl bg-white text-black font-bold text-xs hover:bg-zinc-200 transition-all shadow-sm active:scale-95 disabled:opacity-50"
                  >
                    1-Klik Masuk
                  </button>
                </div>
              )}

              <form onSubmit={handleSocialSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold mb-1 text-zinc-700 dark:text-zinc-300">
                    Nama Tampilan Akun
                  </label>
                  <input
                    type="text"
                    value={socialName}
                    onChange={(e) => setSocialName(e.target.value)}
                    placeholder="Nama Lengkap"
                    className="input-field"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1 text-zinc-700 dark:text-zinc-300">
                    Email Terhubung
                  </label>
                  <input
                    type="email"
                    value={socialEmail}
                    onChange={(e) => setSocialEmail(e.target.value)}
                    placeholder="email@example.com"
                    className="input-field"
                    required
                  />
                </div>

                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-500 dark:text-emerald-400 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 flex-shrink-0 text-emerald-400" />
                  <span>Autentikasi aman terenkripsi & pembuatan otomatis E-Wallet saldo demo.</span>
                </div>

                <button
                  type="submit"
                  disabled={socialLoading}
                  className="btn-primary w-full py-3 text-xs shadow-lg flex items-center justify-center gap-2"
                >
                  {socialLoading ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" /> Menghubungkan ke {selectedSocial.name}...
                    </span>
                  ) : (
                    <>
                      <span>Lanjutkan sebagai {socialName.split(' ')[0]}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
