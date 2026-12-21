'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { authAPI } from '@/lib/api';
import { getPostRegisterRoute, getDashboardRoute } from '@/lib/utils/roles';
import { useAuthStore } from '@/store/authStore';
import {
  Ticket, Lock, Mail, User, Phone, ArrowRight, Loader2, Sparkles,
  ShieldCheck, Eye, EyeOff, CheckCircle, Building2, Users, Briefcase,
  Check, CreditCard, FileText, MapPin, Building, ShieldAlert
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { Logo } from '@/components/ui/Logo';
import { cn } from '@/lib/utils';

// Role descriptions
const roles = [
  { id: 'pengunjung', label: 'Pengunjung', icon: Users, desc: 'Beli tiket & nikmati event' },
  { id: 'organizer', label: 'Organizer', icon: Building2, desc: 'Buat & kelola event resmi' },
  { id: 'staff', label: 'Staff Gate', icon: ShieldCheck, desc: 'Scan & verifikasi tiket' },
  { id: 'vendor', label: 'Vendor', icon: Briefcase, desc: 'Kelola booth & merchant' },
] as const;

// Social providers (Quick login for register too)
const socialProviders = [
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
    id: 'tiktok',
    name: 'TikTok',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>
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

export default function RegisterPage() {
  const router = useRouter();
  const { isAuthenticated, user, setAuth } = useAuthStore();

  // If already logged in, immediately redirect to their role dashboard
  useEffect(() => {
    if (isAuthenticated && user?.role) {
      router.replace(getDashboardRoute(user.role));
    }
  }, [isAuthenticated, user, router]);

  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [noHp, setNoHp] = useState('');
  const [nikKtp, setNikKtp] = useState('');
  const [role, setRole] = useState<'pengunjung' | 'organizer' | 'staff' | 'vendor'>('pengunjung');
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<string | null>(null);

  // Data Legalitas Perusahaan (Wajib Organizer)
  const [namaPerusahaan, setNamaPerusahaan] = useState('');
  const [nib, setNib] = useState('');
  const [npwpPerusahaan, setNpwpPerusahaan] = useState('');
  const [penanggungJawab, setPenanggungJawab] = useState('');
  const [alamatKantor, setAlamatKantor] = useState('');

  const isNikValid = nikKtp.length === 16 && /^\d{16}$/.test(nikKtp);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama || !email || !password) {
      toast.error('Nama, email, dan kata sandi wajib diisi.');
      return;
    }
    if (password.length < 6) {
      toast.error('Kata sandi minimal 6 karakter.');
      return;
    }

    // Validasi NIK KTP Wajib (16 digit)
    if (role === 'pengunjung' || role === 'organizer' || nikKtp) {
      if (!nikKtp || !isNikValid) {
        toast.error('NIK KTP wajib 16 digit angka resmi (Anti-Calo & Akun Ganda).');
        return;
      }
    }

    // Validasi Legalitas Perusahaan Organizer
    if (role === 'organizer') {
      if (!namaPerusahaan.trim() || !nib.trim() || !npwpPerusahaan.trim()) {
        toast.error('Organizer wajib mengisi data legalitas: Nama Perusahaan, NIB, & NPWP.');
        return;
      }
    }

    setLoading(true);
    try {
      const res = await authAPI.register({
        nama,
        email,
        password,
        noHp,
        role,
        nikKtp: nikKtp || undefined,
        namaPerusahaan: role === 'organizer' ? namaPerusahaan.trim() : undefined,
        nib: role === 'organizer' ? nib.trim() : undefined,
        npwpPerusahaan: role === 'organizer' ? npwpPerusahaan.trim() : undefined,
        penanggungJawab: role === 'organizer' ? (penanggungJawab.trim() || nama) : undefined,
        alamatKantor: role === 'organizer' ? alamatKantor.trim() : undefined,
      });
      const { user: registeredUser, token } = res.data.data;
      setAuth(registeredUser, token);
      toast.success(`Selamat datang, ${registeredUser.nama}! Akun Anda berhasil dibuat.`);
      const targetRoute = getPostRegisterRoute(role);
      router.replace(targetRoute);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Pendaftaran gagal. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleSocialRegister = async (provider: string) => {
    if (provider === 'tiktok') {
      window.location.href = '/api/auth/tiktok';
      return;
    }
    setSocialLoading(provider);
    try {
      await signIn(provider, { callbackUrl: '/auth/callback' });
    } catch {
      toast.error(`Daftar dengan ${provider} gagal. Periksa konfigurasi kredensial OAuth.`);
      setSocialLoading(null);
    }
  };

  const passwordStrength = password.length === 0 ? 0 : password.length < 6 ? 1 : password.length < 10 ? 2 : 3;
  const strengthLabel = ['', 'Lemah', 'Sedang', 'Kuat'][passwordStrength];
  const strengthColor = ['', 'bg-red-500', 'bg-amber-500', 'bg-emerald-500'][passwordStrength];

  return (
    <div className="min-h-screen pt-24 pb-20 flex items-center justify-center px-4 relative">
      {/* Background ambient accents */}
      <div
        className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] rounded-full pointer-events-none blur-[120px] -z-10"
        style={{ background: 'var(--blob-1)' }}
      />

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-12 rounded-3xl overflow-hidden"
        style={{
          background: 'var(--glass-bg)',
          backdropFilter: 'blur(24px)',
          border: '1px solid var(--glass-border)',
          boxShadow: 'var(--shadow-lg)',
        }}
      >
        {/* ── Left Visual Panel (5 cols on md) ── */}
        <div
          className="hidden md:flex md:col-span-5 flex-col justify-between p-8 relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, rgba(60,215,240,0.12) 0%, rgba(60,215,240,0.04) 100%)',
            borderRight: '1px solid var(--glass-border)',
          }}
        >
          <div className="space-y-6 relative z-10">
            <Logo size="md" />

            <div className="space-y-2">
              <span
                className="text-[11px] font-semibold px-2.5 py-1 rounded-full inline-flex items-center gap-1.5"
                style={{
                  background: 'var(--accent-soft)',
                  color: 'var(--accent-text)',
                  border: '1px solid var(--accent-border)',
                }}
              >
                <Sparkles className="w-3.5 h-3.5 text-[#3CD7F0]" /> Bergabung Gratis
              </span>
              <h2 className="text-xl font-bold tracking-tight" style={{ color: 'var(--text-1)' }}>
                Mulai Pengalaman Ticketing Modern
              </h2>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-2)' }}>
                Daftar dalam hitungan detik. Nikmati ekosistem terpadu untuk pengunjung, event organizer, staff gate, dan vendor.
              </p>
            </div>

            {/* Checklist */}
            <div className="space-y-3 pt-2">
              {[
                'E-Wallet cashless & top-up instan',
                'QR Tiket dinamis terenkripsi AES-256',
                'Notifikasi event & promo real-time',
                'Dashboard organizer & laporan analitik',
              ].map((item, idx) => (
                <div key={idx} className="flex items-center gap-2.5">
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                    style={{ background: 'rgba(52,199,89,0.15)', color: '#34C759' }}
                  >
                    <Check className="w-3 h-3" />
                  </div>
                  <span className="text-xs font-medium" style={{ color: 'var(--text-1)' }}>
                    {item}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Social Proof Badge */}
          <div
            className="p-3.5 rounded-2xl relative z-10 mt-6"
            style={{
              background: 'var(--glass-bg)',
              border: '1px solid var(--glass-border)',
            }}
          >
            <div className="flex items-center gap-3">
              <div className="flex -space-x-2">
                {['#3CD7F0', '#34C759', '#FF6F59', '#A394FF'].map((col, i) => (
                  <div
                    key={i}
                    className="w-6 h-6 rounded-full border-2 flex items-center justify-center text-[9px] font-bold text-[#03141A]"
                    style={{
                      backgroundColor: col,
                      borderColor: 'var(--page-bg)',
                      zIndex: 4 - i,
                    }}
                  >
                    {String.fromCharCode(65 + i)}
                  </div>
                ))}
              </div>
              <div>
                <p className="text-xs font-semibold" style={{ color: 'var(--text-1)' }}>
                  Akun Resmi SynapseTick
                </p>
                <p className="text-[10px]" style={{ color: 'var(--text-3)' }}>
                  Daftar untuk membeli tiket event
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ── Right Form Panel (7 cols on md) ── */}
        <div className="md:col-span-7 p-6 sm:p-10 flex flex-col justify-center space-y-5">
          <div className="md:hidden flex items-center justify-between mb-1">
            <Logo size="md" />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-1)' }}>
              Buat Akun Baru
            </h1>
            <p className="text-sm mt-1" style={{ color: 'var(--text-2)' }}>
              Pilih tipe akun dan lengkapi data dirimu
            </p>
          </div>

          {/* Social Quick Register */}
          <div className="grid grid-cols-3 gap-2">
            {socialProviders.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSocialRegister(p.id)}
                disabled={!!socialLoading || loading}
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold transition-all duration-200 disabled:opacity-50"
                style={{
                  background: 'var(--glass-bg)',
                  border: '1px solid var(--glass-border)',
                  color: 'var(--text-1)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'var(--glass-bg-hov)';
                  e.currentTarget.style.borderColor = 'var(--glass-bord-h)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'var(--glass-bg)';
                  e.currentTarget.style.borderColor = 'var(--glass-border)';
                }}
              >
                {socialLoading === p.id ? <Loader2 className="w-4 h-4 animate-spin" /> : p.icon}
                <span>{p.name}</span>
              </button>
            ))}
          </div>

          {/* Divider */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px" style={{ background: 'var(--divider)' }} />
            <span className="text-xs font-medium" style={{ color: 'var(--text-3)' }}>
              atau daftar dengan email
            </span>
            <div className="flex-1 h-px" style={{ background: 'var(--divider)' }} />
          </div>

          {/* Role Selector */}
          <div>
            <p
              className="text-xs font-semibold uppercase tracking-wider mb-2"
              style={{ color: 'var(--text-2)' }}
            >
              Tipe Akun
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {roles.map((r) => {
                const Icon = r.icon;
                const isSelected = role === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRole(r.id)}
                    className={cn(
                      'flex flex-col items-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-semibold transition-all duration-200 text-center',
                      isSelected
                        ? 'text-[#3CD7F0] font-bold'
                        : 'text-[var(--text-2)] hover:text-[var(--text-1)]'
                    )}
                    style={{
                      background: isSelected ? 'var(--accent-soft)' : 'var(--glass-bg)',
                      border: isSelected ? '1px solid var(--accent-border)' : '1px solid var(--glass-border)',
                    }}
                  >
                    <Icon className={cn('w-4 h-4', isSelected ? 'text-[#3CD7F0]' : 'text-[var(--text-3)]')} />
                    <span>{r.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  className="block text-xs font-semibold tracking-wide"
                  style={{ color: 'var(--text-2)' }}
                >
                  Nama Lengkap
                </label>
                <div className="relative flex items-center">
                  <User
                    className="w-4 h-4 absolute left-3.5 pointer-events-none"
                    style={{ color: 'var(--text-3)' }}
                  />
                  <input
                    type="text"
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Nama Anda"
                    className="w-full rounded-xl pl-10 pr-4 py-2 text-sm transition-all duration-200 outline-none"
                    style={{
                      background: 'var(--glass-bg)',
                      border: '1px solid var(--glass-border)',
                      color: 'var(--text-1)',
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.borderColor = 'var(--accent-border)';
                      e.currentTarget.style.background = 'var(--glass-bg-hov)';
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.borderColor = 'var(--glass-border)';
                      e.currentTarget.style.background = 'var(--glass-bg)';
                    }}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label
                  className="block text-xs font-semibold tracking-wide"
                  style={{ color: 'var(--text-2)' }}
                >
                  Nomor Handphone
                </label>
                <div className="relative flex items-center">
                  <Phone
                    className="w-4 h-4 absolute left-3.5 pointer-events-none"
                    style={{ color: 'var(--text-3)' }}
                  />
                  <input
                    type="text"
                    value={noHp}
                    onChange={(e) => setNoHp(e.target.value)}
                    placeholder="08123456789"
                    className="w-full rounded-xl pl-10 pr-4 py-2 text-sm transition-all duration-200 outline-none"
                    style={{
                      background: 'var(--glass-bg)',
                      border: '1px solid var(--glass-border)',
                      color: 'var(--text-1)',
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.borderColor = 'var(--accent-border)';
                      e.currentTarget.style.background = 'var(--glass-bg-hov)';
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.borderColor = 'var(--glass-border)';
                      e.currentTarget.style.background = 'var(--glass-bg)';
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label
                className="block text-xs font-semibold tracking-wide"
                style={{ color: 'var(--text-2)' }}
              >
                Alamat Email
              </label>
              <div className="relative flex items-center">
                <Mail
                  className="w-4 h-4 absolute left-3.5 pointer-events-none"
                  style={{ color: 'var(--text-3)' }}
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full rounded-xl pl-10 pr-4 py-2 text-sm transition-all duration-200 outline-none"
                  style={{
                    background: 'var(--glass-bg)',
                    border: '1px solid var(--glass-border)',
                    color: 'var(--text-1)',
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = 'var(--accent-border)';
                    e.currentTarget.style.background = 'var(--glass-bg-hov)';
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = 'var(--glass-border)';
                    e.currentTarget.style.background = 'var(--glass-bg)';
                  }}
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            {/* NIK KTP Field (Anti-Calo & Akun Ganda) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label
                  className="block text-xs font-semibold tracking-wide"
                  style={{ color: 'var(--text-2)' }}
                >
                  NIK KTP (16 Digit Resmi) <span className="text-rose-500">*</span>
                </label>
                <span
                  className={cn(
                    'text-[10px] font-semibold px-2 py-0.5 rounded-md transition-colors',
                    isNikValid
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                  )}
                >
                  {nikKtp.length}/16 Digit
                </span>
              </div>
              <div className="relative flex items-center">
                <CreditCard
                  className="w-4 h-4 absolute left-3.5 pointer-events-none"
                  style={{ color: 'var(--text-3)' }}
                />
                <input
                  type="text"
                  maxLength={16}
                  value={nikKtp}
                  onChange={(e) => setNikKtp(e.target.value.replace(/\D/g, '').slice(0, 16))}
                  placeholder="3201234567890001 (16 digit angka)"
                  className="w-full rounded-xl pl-10 pr-24 py-2 text-sm font-mono tracking-wider transition-all duration-200 outline-none"
                  style={{
                    background: 'var(--glass-bg)',
                    border: isNikValid ? '1px solid #10B981' : '1px solid var(--glass-border)',
                    color: 'var(--text-1)',
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = isNikValid ? '#10B981' : 'var(--accent-border)';
                    e.currentTarget.style.background = 'var(--glass-bg-hov)';
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = isNikValid ? '#10B981' : 'var(--glass-border)';
                    e.currentTarget.style.background = 'var(--glass-bg)';
                  }}
                  required
                />
                {nikKtp.length > 0 && (
                  <div className="absolute right-3 flex items-center gap-1 pointer-events-none">
                    {isNikValid ? (
                      <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-500">
                        <Check className="w-4 h-4 text-emerald-500" />
                        16 digit
                      </span>
                    ) : (
                      <span className="text-[10px] text-amber-500 font-medium">
                        Kurang {16 - nikKtp.length}
                      </span>
                    )}
                  </div>
                )}
              </div>
              <p className="text-[11px]" style={{ color: 'var(--text-3)' }}>
                NIK digunakan sebagai identitas resmi pemesan. Pastikan 16 digit angka sesuai KTP.
              </p>
            </div>

            {/* Organizer Legal Company Data Card */}
            {role === 'organizer' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-4 rounded-2xl space-y-3"
                style={{
                  background: 'var(--accent-soft)',
                  border: '1px solid var(--accent-border)',
                }}
              >
                <div className="flex items-center justify-between pb-2 border-b border-[var(--divider)]">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-indigo-600/20 text-indigo-500 flex items-center justify-center">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold" style={{ color: 'var(--text-1)' }}>
                        Data Legalitas Perusahaan (Wajib Organizer)
                      </h4>
                      <p className="text-[10px]" style={{ color: 'var(--text-3)' }}>
                        Verifikasi KYC bisnis resmi berbadan hukum RI
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400">
                    KYC Wajib
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Nama Perusahaan */}
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold" style={{ color: 'var(--text-2)' }}>
                      Nama PT / CV / Event Organizer <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative flex items-center">
                      <Building className="w-4 h-4 absolute left-3 pointer-events-none" style={{ color: 'var(--text-3)' }} />
                      <input
                        type="text"
                        value={namaPerusahaan}
                        onChange={(e) => setNamaPerusahaan(e.target.value)}
                        placeholder="PT Mahakarya Kreasi Nusantara"
                        className="w-full rounded-xl pl-9 pr-3 py-2 text-xs transition-all duration-200 outline-none"
                        style={{
                          background: 'var(--glass-bg)',
                          border: '1px solid var(--glass-border)',
                          color: 'var(--text-1)',
                        }}
                        required
                      />
                    </div>
                  </div>

                  {/* NIB */}
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold" style={{ color: 'var(--text-2)' }}>
                      NIB (Nomor Induk Berusaha - 13 digit) <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative flex items-center">
                      <FileText className="w-4 h-4 absolute left-3 pointer-events-none" style={{ color: 'var(--text-3)' }} />
                      <input
                        type="text"
                        maxLength={13}
                        value={nib}
                        onChange={(e) => setNib(e.target.value.replace(/\D/g, '').slice(0, 13))}
                        placeholder="Contoh: 1234567890123"
                        className="w-full rounded-xl pl-9 pr-3 py-2 text-xs font-mono transition-all duration-200 outline-none"
                        style={{
                          background: 'var(--glass-bg)',
                          border: '1px solid var(--glass-border)',
                          color: 'var(--text-1)',
                        }}
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* NPWP Perusahaan */}
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold" style={{ color: 'var(--text-2)' }}>
                      NPWP Perusahaan (15/16 Digit) <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative flex items-center">
                      <CreditCard className="w-4 h-4 absolute left-3 pointer-events-none" style={{ color: 'var(--text-3)' }} />
                      <input
                        type="text"
                        maxLength={16}
                        value={npwpPerusahaan}
                        onChange={(e) => setNpwpPerusahaan(e.target.value.replace(/\D/g, '').slice(0, 16))}
                        placeholder="0123456789012345"
                        className="w-full rounded-xl pl-9 pr-3 py-2 text-xs font-mono transition-all duration-200 outline-none"
                        style={{
                          background: 'var(--glass-bg)',
                          border: '1px solid var(--glass-border)',
                          color: 'var(--text-1)',
                        }}
                        required
                      />
                    </div>
                  </div>

                  {/* Penanggung Jawab */}
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold" style={{ color: 'var(--text-2)' }}>
                      Nama Penanggung Jawab / Direktur
                    </label>
                    <div className="relative flex items-center">
                      <User className="w-4 h-4 absolute left-3 pointer-events-none" style={{ color: 'var(--text-3)' }} />
                      <input
                        type="text"
                        value={penanggungJawab}
                        onChange={(e) => setPenanggungJawab(e.target.value)}
                        placeholder={nama || "Nama Direktur / PIC"}
                        className="w-full rounded-xl pl-9 pr-3 py-2 text-xs transition-all duration-200 outline-none"
                        style={{
                          background: 'var(--glass-bg)',
                          border: '1px solid var(--glass-border)',
                          color: 'var(--text-1)',
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Alamat Domisili Kantor */}
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold" style={{ color: 'var(--text-2)' }}>
                    Alamat Kantor / Domisili Usaha
                  </label>
                  <div className="relative flex items-start">
                    <MapPin className="w-4 h-4 absolute left-3 top-2.5 pointer-events-none" style={{ color: 'var(--text-3)' }} />
                    <textarea
                      rows={2}
                      value={alamatKantor}
                      onChange={(e) => setAlamatKantor(e.target.value)}
                      placeholder="Jl. Sudirman Kav. 52-53, SCBD, Jakarta Selatan"
                      className="w-full rounded-xl pl-9 pr-3 py-2 text-xs transition-all duration-200 outline-none resize-none"
                      style={{
                        background: 'var(--glass-bg)',
                        border: '1px solid var(--glass-border)',
                        color: 'var(--text-1)',
                      }}
                    />
                  </div>
                </div>
              </motion.div>
            )}

            <div className="space-y-1">
              <label
                className="block text-xs font-semibold tracking-wide"
                style={{ color: 'var(--text-2)' }}
              >
                Kata Sandi
              </label>
              <div className="relative flex items-center">
                <Lock
                  className="w-4 h-4 absolute left-3.5 pointer-events-none"
                  style={{ color: 'var(--text-3)' }}
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full rounded-xl pl-10 pr-10 py-2 text-sm transition-all duration-200 outline-none"
                  style={{
                    background: 'var(--glass-bg)',
                    border: '1px solid var(--glass-border)',
                    color: 'var(--text-1)',
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = 'var(--accent-border)';
                    e.currentTarget.style.background = 'var(--glass-bg-hov)';
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = 'var(--glass-border)';
                    e.currentTarget.style.background = 'var(--glass-bg)';
                  }}
                  required
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 p-1 transition-colors"
                  style={{ color: 'var(--text-3)' }}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Password Strength Indicator */}
              {password.length > 0 && (
                <div className="space-y-1 pt-1">
                  <div className="flex gap-1.5">
                    {[1, 2, 3].map((level) => (
                      <div
                        key={level}
                        className={cn(
                          'h-1 flex-1 rounded-full transition-all duration-300',
                          passwordStrength >= level ? strengthColor : 'bg-[var(--glass-border)]'
                        )}
                      />
                    ))}
                  </div>
                  <p
                    className={cn(
                      'text-[11px] font-medium',
                      passwordStrength === 1
                        ? 'text-red-500'
                        : passwordStrength === 2
                        ? 'text-amber-500'
                        : 'text-emerald-500'
                    )}
                  >
                    Kekuatan: {strengthLabel}
                  </p>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !!socialLoading}
              id="register-submit"
              className="w-full py-3 px-4 rounded-xl font-semibold text-sm text-[#03141A] flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed mt-3"
              style={{
                background: '#3CD7F0',
                boxShadow: 'var(--shadow-accent)',
              }}
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Buat Akun Sekarang</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-xs" style={{ color: 'var(--text-2)' }}>
            Sudah punya akun?{' '}
            <Link
              href="/login"
              className="font-semibold transition-colors hover:underline"
              style={{ color: '#3CD7F0' }}
            >
              Masuk di sini
            </Link>
          </p>

          <p className="text-center text-[11px] leading-relaxed" style={{ color: 'var(--text-3)' }}>
            Dengan mendaftar, kamu menyetujui{' '}
            <Link href="/terms" className="underline hover:opacity-80">
              Syarat & Ketentuan
            </Link>{' '}
            dan{' '}
            <Link href="/privacy" className="underline hover:opacity-80">
              Kebijakan Privasi
            </Link>
            .
          </p>
        </div>
      </motion.div>
    </div>
  );
}
