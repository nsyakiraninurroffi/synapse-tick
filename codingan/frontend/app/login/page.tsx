'use client';

import HandNote from '@/components/ui/HandNote';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signInSocial } from '@/lib/social';
import { authAPI } from '@/lib/api';
import { getDashboardRoute } from '@/lib/utils/roles';
import { useAuthStore } from '@/store/authStore';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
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
  },
  {
    role: 'organizer',
    label: 'Organizer',
    email: 'organizer@synapsetick.com',
    password: 'password123',
    desc: 'Buat & publikasi event musik/seni',
  },
  {
    role: 'pengunjung',
    label: 'Pengunjung',
    email: 'pengunjung@synapsetick.com',
    password: 'password123',
    desc: 'Beli tiket & e-wallet saldo 500K',
  },
  {
    role: 'staff',
    label: 'Petugas gerbang',
    email: 'staff@synapsetick.com',
    password: 'password123',
    desc: 'Pindai QR di gerbang masuk',
  },
  {
    role: 'vendor',
    label: 'Vendor',
    email: 'vendor@synapsetick.com',
    password: 'password123',
    desc: 'Merchant booth & saldo 2.5 Juta',
  },
];

// Social Providers Config
const SOCIAL_PROVIDERS = [
  {
    id: 'google',
    name: 'Google',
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
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="#1877F2">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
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
    setSocialLoading(true);
    const redirected = await signInSocial(provider.id as 'google' | 'facebook', provider.name).catch(() => {
      toast.error(`Login ${provider.name} gagal. Coba lagi.`);
      return false;
    });
    if (!redirected) setSocialLoading(false);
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

  return (
    <div className="min-h-screen px-4 pb-20 pt-28">
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-5xl sm:text-6xl">Masuk</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--text-2)' }}>
          Kelola tiket, event, dan e-wallet kamu.
        </p>
        <HandNote className="mt-3">senang lihat kamu lagi</HandNote>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              autoComplete="email"
              className="input-field"
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium">Kata sandi</label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="input-field pr-11"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1"
                style={{ color: 'var(--text-3)' }}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary btn-lg w-full">
            {loading ? (<><Loader2 className="h-4 w-4 animate-spin" /> Memproses</>) : 'Masuk'}
          </button>
        </form>

        <p className="mt-4 text-sm" style={{ color: 'var(--text-2)' }}>
          Belum punya akun?{' '}
          <Link href="/register" className="font-semibold hover:underline" style={{ color: 'var(--accent-text)' }}>Daftar</Link>
        </p>

        <div className="my-8 flex items-center gap-4 text-xs" style={{ color: 'var(--text-3)' }}>
          <span className="h-px flex-1" style={{ background: 'var(--divider)' }} />
          atau lanjut dengan
          <span className="h-px flex-1" style={{ background: 'var(--divider)' }} />
        </div>

        <div className="grid grid-cols-2 gap-2">
          {SOCIAL_PROVIDERS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSocialClick(p)}
              disabled={socialLoading}
              className="btn-secondary btn-sm"
            >
              {socialLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : p.icon}
              <span>{p.name}</span>
            </button>
          ))}
        </div>

        <section className="mt-10 rounded-lg border p-4" style={{ borderColor: 'var(--glass-border)' }}>
          <h2 className="font-sans text-sm font-semibold" style={{ fontFamily: 'inherit' }}>Akun demo</h2>
          <p className="mt-0.5 text-xs" style={{ color: 'var(--text-2)' }}>
            Kata sandi semuanya <span className="font-mono">password123</span>. Pilih satu untuk masuk langsung.
          </p>
          <ul className="mt-3 divide-y" style={{ borderColor: 'var(--divider)' }}>
            {DEMO_ACCOUNTS.map((acc) => (
              <li key={acc.role} style={{ borderColor: 'var(--divider)' }}>
                <button
                  type="button"
                  onClick={() => handleQuickLogin(acc)}
                  disabled={loading}
                  className="flex w-full items-baseline justify-between gap-3 py-2.5 text-left text-sm hover:text-accent-ink disabled:opacity-50"
                >
                  <span className="font-medium">{acc.label}</span>
                  <span className="truncate text-xs" style={{ color: 'var(--text-3)' }}>{acc.email}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-accent-ink" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
