'use client';

import { useState, useEffect } from 'react';
import { subscriptionAPI } from '@/lib/api';
import { payWithSnap, paymentErrorMessage, usePaymentConfig } from '@/lib/payment';
import {
  Crown,
  Sparkles,
  Zap,
  Check,
  X,
  ShieldCheck,
  DollarSign,
  Gift,
  Plus,
  BarChart3,
  RefreshCw,
  CheckCircle2,
  ArrowRight,
  FileText
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import DashboardShell, { DashboardNavItem } from '@/components/layout/DashboardShell';
import { useAuthStore } from '@/store/authStore';

const organizerNavItems: DashboardNavItem[] = [
  { label: 'Overview Event', href: '/dashboard/organizer', icon: BarChart3 },
  { label: 'Paket & Langganan', href: '/dashboard/organizer/subscription', icon: ShieldCheck },
  { label: 'Tarik Dana Penjualan', href: '/dashboard/organizer/withdrawal', icon: DollarSign },
  { label: 'Manajemen Promo', href: '/dashboard/organizer/promo', icon: Gift },
  { label: 'Buat Event Baru', href: '/events/create', icon: Plus },
];

export default function OrganizerSubscriptionPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [myTier, setMyTier] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);
  const [billingHistory, setBillingHistory] = useState<any[]>([]);
  const [upgradingTier, setUpgradingTier] = useState<string | null>(null);
  const { config: payConfig } = usePaymentConfig();

  // Auth & role guard: only organizers (and admins) may access
  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    } else if (!['organizer', 'admin', 'superadmin'].includes(user?.role ?? '')) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, user, router]);

  const fetchData = async () => {
    try {
      setIsRefreshing(true);
      const [tierRes, plansRes, historyRes] = await Promise.all([
        subscriptionAPI.getMyTier(),
        subscriptionAPI.getPlans(),
        subscriptionAPI.getBillingHistory(),
      ]);

      setMyTier(tierRes.data.data);
      setPlans(plansRes.data.data || []);
      setBillingHistory(historyRes.data.data || []);
    } catch (err: any) {
      console.error('Error fetching subscription info:', err);
      toast.error('Gagal mengambil data langganan.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Server mengaktifkan langsung (paket gratis atau simulasi), atau membuat tagihan Midtrans.
  const subscribe = async (targetTier: string, successMessage: string) => {
    try {
      setUpgradingTier(targetTier);
      const res = await subscriptionAPI.upgrade({ targetTier, isInstant: true });
      const { snapToken, referenceId } = res.data.data || {};
      if (snapToken) {
        if (!payConfig) throw new Error('Pengaturan pembayaran belum termuat. Muat ulang halaman.');
        const result = await payWithSnap(referenceId, payConfig, snapToken);
        if (result === 'success') toast.success(successMessage);
        else if (result === 'failed') toast.error('Pembayaran gagal atau kedaluwarsa.');
        else toast.info('Tagihan menunggu pembayaran. Paket aktif setelah Midtrans menerimanya.');
      } else {
        toast.success(res.data.message || successMessage);
      }
      await fetchData();
    } catch (err) {
      toast.error(paymentErrorMessage(err));
    } finally {
      setUpgradingTier(null);
    }
  };

  const handleUpgrade = (targetTier: string) => {
    if (myTier?.tier === targetTier) {
      toast.info('Anda saat ini sudah menggunakan paket ini.');
      return;
    }
    subscribe(targetTier, `Berhasil beralih ke paket ${targetTier.toUpperCase()}!`);
  };

  const handleRenew = (targetTier: string) =>
    subscribe(targetTier, `Masa aktif paket ${targetTier.toUpperCase()} diperpanjang 30 hari!`);

  return (
    <DashboardShell
      navItems={organizerNavItems}
      title="Paket langganan"
      subtitle="Pilih paket langganan yang pas untuk skala event Anda. Dapatkan potongan biaya tiket lebih rendah dan fitur operasional lebih lengkap."
    >
      {/* Action Bar */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Layanan Aktif
          </span>
        </div>

        <button
          onClick={fetchData}
          disabled={isRefreshing}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-xl glass border border-stone-200 dark:border-white/10 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-white/5 transition-colors disabled:opacity-50 shadow-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          Segarkan Data
        </button>
      </div>

      {/* ── Active Subscription Highlight Card ── */}
      {myTier && (
        <div className="relative overflow-hidden rounded-2xl glass border border-stone-200 dark:border-white/10 p-6 md:p-8 mb-10 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-bold text-accent-ink dark:text-primary-400">
                  Paket Anda Saat Ini
                </span>
                <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  Aktif
                </span>
              </div>

              <h2 className="text-2xl md:text-3xl font-bold text-stone-900 dark:text-white flex items-center gap-3">
                {myTier.planName || myTier.tier.toUpperCase()}
                {myTier.tier === 'enterprise' ? (
                  <Crown className="w-6 h-6 text-amber-700 dark:text-amber-400" />
                ) : myTier.tier === 'pro' ? (
                  <Zap className="w-5 h-5 text-[var(--text-3)]" />
                ) : (
                  <Zap className="w-5 h-5 text-[var(--text-3)]" />
                )}
              </h2>

              <p className="text-sm text-stone-600 dark:text-stone-300 max-w-xl">
                Anda menikmati potongan transaksi istimewa sebesar{' '}
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                  {myTier.serviceFeePercent}% per tiket terjual
                </span>.
              </p>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border-t md:border-t-0 md:border-l border-stone-200 dark:border-white/10 pt-4 md:pt-0 md:pl-8">
              <div>
                <span className="text-xs text-stone-500 dark:text-stone-400 block mb-1">Biaya Transaksi</span>
                <span className="text-2xl font-bold text-[hsl(var(--text-primary))]">
                  {myTier.serviceFeePercent}%
                </span>
                <span className="text-[10px] text-stone-500 dark:text-stone-400 block">per tiket terjual</span>
              </div>

              <div>
                <span className="text-xs text-stone-500 dark:text-stone-400 block mb-1">Batas Event Aktif</span>
                <span className="text-2xl font-bold text-stone-900 dark:text-white">
                  {myTier.activePublishedCount} /{' '}
                  {myTier.activeEventLimit >= 9999 ? '∞' : myTier.activeEventLimit}
                </span>
                <span className="text-[10px] text-stone-500 dark:text-stone-400 block">
                  {myTier.activeEventLimit >= 9999 ? 'Tanpa batas event' : `Sisa ${myTier.remainingQuota} event`}
                </span>
              </div>

              <div className="col-span-2 sm:col-span-1">
                <span className="text-xs text-stone-500 dark:text-stone-400 block mb-1">Masa Berlaku</span>
                <span className="text-sm font-semibold text-stone-900 dark:text-white block">
                  {myTier.validUntil
                    ? new Date(myTier.validUntil).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })
                    : 'Selamanya'}
                </span>
                <span className="text-[10px] text-stone-500 dark:text-stone-400">Pembaruan otomatis bulanan</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Tier Comparison Cards ── */}
      <div className="mb-14">
        <div className="max-w-2xl mb-8">
          <h3 className="text-2xl font-bold text-stone-900 dark:text-white mb-2">
            Pilihan Paket Sesuai Kebutuhan Anda
          </h3>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            Pilih paket yang mendukung pertumbuhan event Anda. Biaya per tiket semakin hemat dan kapasitas pengelolaan semakin leluasa.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 pt-4">
          {plans
            .filter((p) => ['free', 'pro', 'enterprise'].includes(p.tier))
            .map((plan) => {
              const isCurrent = myTier?.tier === plan.tier;
              const isPro = plan.tier === 'pro';
              const isEnterprise = plan.tier === 'enterprise';

              return (
                <div
                  key={plan.id || plan.tier}
                  className={`relative rounded-2xl p-6 flex flex-col justify-between transition-all duration-200 ${
 isPro
 ? 'glass border-2 border-indigo-600 dark:border-indigo-500 shadow-xl '
 : isEnterprise
 ? 'glass border border-stone-300 dark:border-white/20 shadow-md'
 : 'glass border border-stone-200 dark:border-white/10 shadow-sm'
 }`}
                >
                  {/* Badge Rekomendasi */}
                  {isPro && (
                    <div className="absolute -top-3.5 left-1/2 -transtone-x-1/2 px-3.5 py-1 rounded-md bg-indigo-600 text-[11px] font-bold text-[#1a0804] shadow-md flex items-center gap-1.5 z-20 whitespace-nowrap">
                      <span>Paling Banyak Dipilih</span>
                    </div>
                  )}
                  {isEnterprise && (
                    <div className="absolute -top-3.5 left-1/2 -transtone-x-1/2 px-3.5 py-1 rounded-md bg-stone-900 dark:bg-white/10 text-[11px] font-bold text-stone-100 shadow-md border border-stone-700 flex items-center gap-1.5 z-20 whitespace-nowrap">
                      <Crown className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                      <span>Kebutuhan Enterprise</span>
                    </div>
                  )}

                  <div>
                    {/* Header Card */}
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="text-xl font-bold text-stone-900 dark:text-white">{plan.name}</h4>
                        <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 line-clamp-2 leading-relaxed">{plan.deskripsi}</p>
                      </div>
                      {isEnterprise ? (
                        <Crown className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                      ) : isPro ? (
                        <Zap className="w-5 h-5 text-[var(--text-3)] shrink-0 mt-0.5" />
                      ) : (
                        <Zap className="w-5 h-5 text-[var(--text-3)] shrink-0 mt-0.5" />
                      )}
                    </div>

                    {/* Pricing */}
                    <div className="mb-5 pb-5 border-b border-stone-200 dark:border-white/10">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-3xl font-bold text-stone-900 dark:text-white">
                          Rp {plan.price.toLocaleString('id-ID')}
                        </span>
                        <span className="text-xs text-stone-500 dark:text-stone-400 font-medium">/ bulan</span>
                      </div>
                      
                      {/* Dynamic Fee Highlight */}
                      <div className="mt-3 flex items-center justify-between p-3 rounded-xl bg-stone-50 dark:bg-white/5 border border-stone-200 dark:border-white/10">
                        <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">Biaya per tiket:</span>
                        <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                          plan.feePercent <= 1.5
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/20'
                            : plan.feePercent <= 2.5
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20'
                            : 'bg-stone-200 dark:bg-white/10 text-stone-800 dark:text-stone-200 border border-stone-300 dark:border-white/10'
                        }`}>
                          {plan.feePercent}% per tiket terjual
                        </span>
                      </div>
                    </div>

                    {/* Feature Checklist */}
                    <div className="space-y-3 mb-6">
                      <span className="text-[11px] font-bold text-stone-500 dark:text-stone-400 block mb-2">
                        Fitur yang didapatkan:
                      </span>
                      {plan.features?.map((feature: string, fIdx: number) => (
                        <div key={fIdx} className="flex items-start gap-2.5 text-xs text-stone-700 dark:text-stone-300 leading-snug">
                          <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <span>{feature}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action CTA Button */}
                  <div className="pt-4 border-t border-stone-200 dark:border-white/10">
                    {isCurrent ? (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 text-xs font-semibold">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span>Paket Anda Saat Ini</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRenew(plan.tier)}
                          disabled={upgradingTier === plan.tier}
                          className={`w-full py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98] cursor-pointer shadow-md ${
 isPro
 ? 'bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-[#1a0804] '
 : isEnterprise
 ? 'bg-stone-900 hover:bg-stone-800 dark:bg-white dark:hover:bg-stone-100 text-white dark:text-stone-950'
 : 'bg-stone-100 hover:bg-stone-200 dark:bg-white/10 dark:hover:bg-white/15 text-stone-800 dark:text-stone-100 border border-stone-300 dark:border-stone-700'
 }`}
                        >
                          {upgradingTier === plan.tier ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              <span>Memperpanjang...</span>
                            </>
                          ) : (
                            <>
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>{plan.price === 0 ? 'Perbarui Paket Starter' : 'Perpanjang Langganan (30 Hari)'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleUpgrade(plan.tier)}
                        disabled={upgradingTier === plan.tier}
                        className={`w-full py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98] cursor-pointer shadow-md ${
 isPro
 ? 'bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-[#1a0804] '
 : isEnterprise
 ? 'bg-stone-900 hover:bg-stone-800 dark:bg-white dark:hover:bg-stone-100 text-white dark:text-stone-950'
 : 'bg-stone-100 hover:bg-stone-200 dark:bg-white/10 dark:hover:bg-white/15 text-stone-800 dark:text-stone-100 border border-stone-300 dark:border-stone-700'
 }`}
                      >
                        {upgradingTier === plan.tier ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Memproses...</span>
                          </>
                        ) : (
                          <>
                            <span>{isPro ? 'Pilih Paket Business Pro' : isEnterprise ? 'Pilih Paket Enterprise' : 'Pilih Paket Starter'}</span>
                            <ArrowRight className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {/* ── Feature Comparison Matrix Table ── */}
      <div className="mb-14 rounded-2xl glass border border-stone-200 dark:border-white/10 p-6 md:p-8 shadow-sm">
        <h3 className="text-xl font-bold text-stone-900 dark:text-white mb-1">Perbandingan Fitur Paket</h3>
        <p className="text-xs text-stone-600 dark:text-stone-400 mb-6">
          Lihat kapabilitas lengkap setiap paket untuk menyesuaikan dengan kebutuhan operasional event Anda.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 dark:border-white/10 text-stone-500 dark:text-stone-400">
                <th className="pb-3 font-semibold">Fitur & Kemampuan</th>
                <th className="pb-3 font-semibold text-center">Starter (Gratis)</th>
                <th className="pb-3 font-semibold text-center text-accent-ink dark:text-primary-400 font-bold">Business Pro</th>
                <th className="pb-3 font-semibold text-center text-stone-900 dark:text-white font-bold">Enterprise</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-white/5 text-stone-700 dark:text-stone-300">
              <tr>
                <td className="py-3.5 font-medium text-stone-900 dark:text-white">Biaya per tiket terjual</td>
                <td className="py-3.5 text-center">5.0%</td>
                <td className="py-3.5 text-center font-bold text-emerald-600 dark:text-emerald-400">2.5% (Hemat 50%)</td>
                <td className="py-3.5 text-center font-bold text-amber-600 dark:text-amber-400">1.5% (Terendah)</td>
              </tr>
              <tr>
                <td className="py-3.5 font-medium text-stone-900 dark:text-white">Batas event aktif sekaligus</td>
                <td className="py-3.5 text-center">Maksimal 2 Event</td>
                <td className="py-3.5 text-center text-emerald-600 dark:text-emerald-400 font-bold">Tanpa Batas (∞)</td>
                <td className="py-3.5 text-center text-emerald-600 dark:text-emerald-400 font-bold">Tanpa Batas (∞)</td>
              </tr>
              <tr>
                <td className="py-3.5 font-medium text-stone-900 dark:text-white">Pemetaan kursi bernomor (Numbered Seats)</td>
                <td className="py-3.5 text-center"><X className="w-4 h-4 text-stone-300 dark:text-stone-600 mx-auto" /></td>
                <td className="py-3.5 text-center"><Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mx-auto" /></td>
                <td className="py-3.5 text-center"><Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mx-auto" /></td>
              </tr>
              <tr>
                <td className="py-3.5 font-medium text-stone-900 dark:text-white">Hapus watermark SynapseTick pada e-tiket</td>
                <td className="py-3.5 text-center"><X className="w-4 h-4 text-stone-300 dark:text-stone-600 mx-auto" /></td>
                <td className="py-3.5 text-center"><Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mx-auto" /></td>
                <td className="py-3.5 text-center"><Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mx-auto" /></td>
              </tr>
              <tr>
                <td className="py-3.5 font-medium text-stone-900 dark:text-white">Asisten & analisis penjualan AI</td>
                <td className="py-3.5 text-center"><X className="w-4 h-4 text-stone-300 dark:text-stone-600 mx-auto" /></td>
                <td className="py-3.5 text-center"><Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mx-auto" /></td>
                <td className="py-3.5 text-center"><Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mx-auto" /></td>
              </tr>
              <tr>
                <td className="py-3.5 font-medium text-stone-900 dark:text-white">Domain kustom sendiri (tiket.brandanda.com)</td>
                <td className="py-3.5 text-center"><X className="w-4 h-4 text-stone-300 dark:text-stone-600 mx-auto" /></td>
                <td className="py-3.5 text-center"><X className="w-4 h-4 text-stone-300 dark:text-stone-600 mx-auto" /></td>
                <td className="py-3.5 text-center"><Check className="w-4 h-4 text-amber-600 dark:text-amber-400 mx-auto" /></td>
              </tr>
              <tr>
                <td className="py-3.5 font-medium text-stone-900 dark:text-white">Pengelola akun khusus 24/7</td>
                <td className="py-3.5 text-center"><X className="w-4 h-4 text-stone-300 dark:text-stone-600 mx-auto" /></td>
                <td className="py-3.5 text-center"><X className="w-4 h-4 text-stone-300 dark:text-stone-600 mx-auto" /></td>
                <td className="py-3.5 text-center"><Check className="w-4 h-4 text-amber-600 dark:text-amber-400 mx-auto" /></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Billing History & Invoices ── */}
      <div className="rounded-2xl glass border border-stone-200 dark:border-white/10 p-6 md:p-8 shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-xl font-bold text-stone-900 dark:text-white">Riwayat Tagihan & Faktur</h3>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Daftar pembayaran paket langganan organizer Anda.
            </p>
          </div>
          <span className="text-xs text-stone-500 dark:text-stone-400 font-medium">
            Total {billingHistory.length} Faktur
          </span>
        </div>

        {billingHistory.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-stone-200 dark:border-white/10 rounded-xl">
            <FileText className="w-10 h-10 text-stone-400 dark:text-stone-500 mx-auto mb-2" />
            <p className="text-sm font-medium text-stone-700 dark:text-stone-300">Belum ada riwayat tagihan berbayar</p>
            <p className="text-xs text-stone-500 dark:text-stone-500 mt-1">Saat Anda memperpanjang atau beralih paket, rincian pembayaran akan otomatis tercatat di sini.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 dark:border-white/10 text-stone-500 dark:text-stone-400">
                  <th className="pb-3 font-semibold">No. Faktur</th>
                  <th className="pb-3 font-semibold">Paket</th>
                  <th className="pb-3 font-semibold">Nominal</th>
                  <th className="pb-3 font-semibold">Masa Aktif</th>
                  <th className="pb-3 font-semibold">Metode</th>
                  <th className="pb-3 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-white/5 text-stone-700 dark:text-stone-300">
                {billingHistory.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-stone-50 dark:hover:bg-white/[0.02] transition-colors">
                    <td className="py-3.5 font-mono text-accent-ink dark:text-primary-400 font-bold">
                      {invoice.referenceId}
                    </td>
                    <td className="py-3.5 font-semibold text-stone-900 dark:text-white ">
                      {invoice.tier}
                    </td>
                    <td className="py-3.5 text-stone-900 dark:text-white font-bold">
                      Rp {parseFloat(invoice.amount).toLocaleString('id-ID')}
                    </td>
                    <td className="py-3.5 text-stone-500 dark:text-stone-400">
                      {new Date(invoice.periodStart).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} -{' '}
                      {new Date(invoice.periodEnd).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="py-3.5 text-stone-600 dark:text-stone-300 ">
                      {invoice.paymentMethod || 'Midtrans'}
                    </td>
                    <td className="py-3.5 text-right">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[10px] font-bold ${
 invoice.status === 'success'
 ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
 : invoice.status === 'pending'
 ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
 : 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
 }`}>
                        {invoice.status === 'success' ? 'LUNAS' : invoice.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
