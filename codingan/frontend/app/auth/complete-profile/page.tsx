'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { authAPI } from '@/lib/api';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { Fingerprint, Loader2, CheckCircle, XCircle, AlertCircle, Ticket, ArrowRight } from 'lucide-react';
import clsx from 'clsx';

/* ── NIK Validator (mirrors backend) ── */
function validateNIK(nik: string): { valid: boolean; message: string } {
  if (!nik) return { valid: false, message: '' };
  const c = nik.trim();
  if (!/^\d+$/.test(c)) return { valid: false, message: 'Hanya angka.' };
  if (c.length < 16) return { valid: false, message: `${c.length}/16 digit.` };
  if (c.length > 16) return { valid: false, message: 'Maks 16 digit.' };
  const prov = parseInt(c.substring(0, 2), 10);
  if (prov < 11 || prov > 94) return { valid: false, message: 'Kode provinsi tidak valid.' };
  const tgl = parseInt(c.substring(6, 8), 10);
  const bln = parseInt(c.substring(8, 10), 10);
  if ((tgl > 40 ? tgl - 40 : tgl) < 1) return { valid: false, message: 'Tanggal lahir tidak valid.' };
  if (bln < 1 || bln > 12) return { valid: false, message: 'Bulan lahir tidak valid.' };
  return { valid: true, message: '✓ NIK valid & terverifikasi' };
}

export default function CompleteProfilePage() {
  const router = useRouter();
  const { user, isAuthenticated, requiresNikCompletion, setNikCompleted, loadFromStorage } = useAuthStore();

  const [nik, setNik]       = useState('');
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => { loadFromStorage(); }, [loadFromStorage]);

  // If NIK already completed, redirect
  useEffect(() => {
    if (isAuthenticated && !requiresNikCompletion && user?.role) {
      router.replace('/events');
    }
  }, [isAuthenticated, requiresNikCompletion, user, router]);

  const { valid, message } = useMemo(() => validateNIK(nik), [nik]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!valid) { toast.error('NIK KTP harus tepat 16 digit yang valid.'); return; }
    setLoading(true);
    try {
      await authAPI.submitKycKtp({ nikKtp: nik.trim() });
      setNikCompleted();
      toast.success('NIK KTP berhasil diverifikasi! 🎉');
      router.replace('/events');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan NIK. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-20" style={{ background: '#0A0A0A' }}>
      {/* Glow */}
      <div className="fixed top-20 left-1/2 -translate-x-1/2 w-96 h-64 rounded-full opacity-10 blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, #F59E0B, transparent)' }} />

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-sm"
      >
        {/* Card */}
        <div className="p-8 rounded-3xl border border-white/8" style={{ background: '#111111' }}>
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto mb-4">
              <Fingerprint className="w-7 h-7 text-amber-500" />
            </div>
            <h1 className="heading-display text-xl text-white">Verifikasi Identitas</h1>
            <p className="text-sm text-white/40 mt-2 leading-relaxed">
              Masukkan NIK KTP 16 digit untuk menyelesaikan pendaftaran
            </p>
          </div>

          {/* Info banner */}
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-500/6 border border-amber-500/15 mb-6">
            <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-400/80 leading-relaxed">
              NIK digunakan untuk verifikasi identitas dan tidak akan dibagikan kepada pihak ketiga.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* NIK Input */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold text-white/30 uppercase tracking-widest">NIK KTP (16 Digit)</label>
                <button
                  type="button"
                  onClick={() => { setNik('3201150501990001'); setTouched(true); }}
                  className="text-[11px] text-amber-400 hover:text-amber-300 font-semibold underline underline-offset-2 transition-colors cursor-pointer"
                >
                  ✨ Isi Contoh NIK Demo
                </button>
              </div>
              <div className="relative">
                <Fingerprint className="w-4 h-4 text-white/20 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="nik-input"
                  type="text"
                  inputMode="numeric"
                  value={nik}
                  onChange={e => { setNik(e.target.value.replace(/\D/g, '').slice(0, 16)); setTouched(true); }}
                  placeholder="3201150501990001"
                  maxLength={16}
                  className={clsx(
                    'input-field pl-10 pr-10 font-mono tracking-widest text-base text-center',
                    touched && nik && (valid ? 'border-emerald-500/50' : 'border-red-500/40')
                  )}
                />
                {touched && nik && (
                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
                    {valid
                      ? <CheckCircle className="w-4.5 h-4.5 text-emerald-400" />
                      : <XCircle className="w-4.5 h-4.5 text-red-400" />
                    }
                  </div>
                )}
              </div>

              {/* Digit progress dots */}
              <div className="flex gap-1 px-1">
                {Array.from({ length: 16 }).map((_, i) => (
                  <div key={i} className={clsx(
                    'flex-1 h-0.5 rounded-full transition-all duration-150',
                    i < nik.length
                      ? valid ? 'bg-emerald-400' : 'bg-amber-500'
                      : 'bg-white/8'
                  )} />
                ))}
              </div>

              {/* Validation message */}
              {touched && nik && (
                <p className={clsx('text-xs flex items-center gap-1.5 font-medium', valid ? 'text-emerald-400' : 'text-red-400')}>
                  {valid ? <CheckCircle className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
                  {message}
                </p>
              )}

              <p className="text-[10px] text-white/25 text-center">{nik.length} / 16 digit</p>
            </div>

            {/* Submit */}
            <button
              id="nik-submit"
              type="submit"
              disabled={loading || !valid}
              className="btn-primary w-full py-3.5"
            >
              {loading
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <><span>Verifikasi & Lanjutkan</span><ArrowRight className="w-4 h-4" /></>
              }
            </button>
          </form>

          {/* Footer note */}
          <p className="text-center text-[11px] text-white/20 mt-5">
            Data NIK dienkripsi dan disimpan dengan aman sesuai regulasi PDP Indonesia.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
