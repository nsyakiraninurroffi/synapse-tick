'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { promoAPI, eventAPI } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import {
  Tag,
  Plus,
  Trash2,
  Calendar,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Gift,
  Percent,
  DollarSign,
  ArrowLeft,
  Loader2,
  Users,
  BarChart3,
  Sparkles,
  ShieldCheck
} from 'lucide-react';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import DashboardShell, { DashboardNavItem } from '@/components/layout/DashboardShell';

const organizerNavItems: DashboardNavItem[] = [
  { label: 'Overview Event', href: '/dashboard/organizer', icon: BarChart3 },
  { label: 'Paket & Langganan (SaaS)', href: '/dashboard/organizer/subscription', icon: ShieldCheck },
  { label: 'Tarik Dana Penjualan', href: '/dashboard/organizer/withdrawal', icon: DollarSign },
  { label: 'Manajemen Promo', href: '/dashboard/organizer/promo', icon: Gift },
  { label: 'Buat Event Baru', href: '/events/create', icon: Plus },
];

export default function PromoManagerPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();

  const [events, setEvents] = useState<any[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [promos, setPromos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [kode, setKode] = useState('');
  const [diskon, setDiskon] = useState('');
  const [isPercentage, setIsPercentage] = useState(true);
  const [kuota, setKuota] = useState('');
  const [berlakuSampai, setBerlakuSampai] = useState('');
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    if (user?.role !== 'organizer') {
      toast.error('Akses khusus organizer.');
      router.push('/');
      return;
    }

    eventAPI
      .getMyEvents()
      .then((res) => {
        const evts = res.data.data || [];
        setEvents(evts);
        if (evts.length > 0) setSelectedEventId(evts[0].id);
      })
      .catch(() => toast.error('Gagal mengambil daftar event.'))
      .finally(() => setLoading(false));
  }, [isAuthenticated, user, router]);

  const fetchPromos = async (eventId: string) => {
    if (!eventId) return;
    setIsRefreshing(true);
    try {
      const res = await promoAPI.getByEvent(eventId);
      setPromos(res.data.data || []);
    } catch {
      toast.error('Gagal mengambil kode promo.');
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (selectedEventId) fetchPromos(selectedEventId);
  }, [selectedEventId]);

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId || !kode || !diskon || !kuota || !berlakuSampai) {
      toast.error('Semua kolom formulir promo wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      await promoAPI.create({
        eventId: selectedEventId,
        kode: kode.trim().toUpperCase(),
        diskon: Number(diskon),
        isPercentage,
        kuota: Number(kuota),
        berlakuSampai,
      });
      toast.success(`Kode promo "${kode.toUpperCase()}" berhasil diterbitkan!`);
      setKode('');
      setDiskon('');
      setKuota('');
      setBerlakuSampai('');
      setShowForm(false);
      fetchPromos(selectedEventId);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal membuat kode promo.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePromo = async (promoId: string, kodePromo: string) => {
    if (!confirm(`Hapus kode promo "${kodePromo}"?`)) return;
    try {
      await promoAPI.delete(promoId);
      toast.success(`Kode promo "${kodePromo}" berhasil dihapus.`);
      fetchPromos(selectedEventId);
    } catch {
      toast.error('Gagal menghapus kode promo.');
    }
  };

  return (
    <DashboardShell
      title="Manajemen Diskon & Kode Promo"
      subtitle="Tingkatkan konversi penjualan tiket dengan kupon diskon eksklusif dan batas kuota."
      roleBadge="ORGANIZER HUB"
      navItems={organizerNavItems}
      actions={
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => fetchPromos(selectedEventId)}
            disabled={isRefreshing}
            className="p-2.5 rounded-xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 hover:bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--text-primary))] transition-all text-xs font-bold"
            title="Refresh Promo"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-brand-500' : ''}`} />
          </button>
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-[#1A1300] text-xs font-bold transition-all shadow-md shadow-brand-500/25 flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{showForm ? 'Tutup Formulir' : 'Buat Kupon Promo Baru'}</span>
          </button>
        </div>
      }
    >
      <div className="space-y-8">
        
        {/* Event Selection Bar (Glassmorphic) */}
        <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-brand-500/10 text-brand-500">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-[hsl(var(--text-secondary))] uppercase tracking-wider">
                Event yang Dikelola
              </p>
              <h4 className="text-sm font-bold text-[hsl(var(--text-primary))]">
                Pilih Acara untuk Pengaturan Kupon Diskon
              </h4>
            </div>
          </div>

          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="w-full sm:w-80 px-4 py-2.5 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] font-bold text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/40"
          >
            {events.map((evt) => (
              <option key={evt.id} value={evt.id}>
                {evt.namaEvent} ({format(new Date(evt.tanggal), 'dd MMM yyyy')})
              </option>
            ))}
          </select>
        </div>

        {/* Collapsible Form Modal/Drawer */}
        <AnimatePresence>
          {showForm && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleCreatePromo}
              className="overflow-hidden"
            >
              <div className="rounded-3xl border border-brand-500/30 bg-[hsl(var(--bg-card))]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-md space-y-5">
                <div className="flex items-center gap-2 text-brand-500 font-bold text-sm">
                  <Sparkles className="w-4 h-4" />
                  <span>Buat Voucher / Kode Diskon Baru</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[hsl(var(--text-secondary))] uppercase">
                      Kode Promo
                    </label>
                    <input
                      type="text"
                      value={kode}
                      onChange={(e) => setKode(e.target.value.toUpperCase())}
                      placeholder="CONTOH: EARLYBIRD"
                      className="w-full px-4 py-3 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] font-mono font-bold text-xs uppercase focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[hsl(var(--text-secondary))] uppercase">
                      Tipe & Besar Diskon
                    </label>
                    <div className="flex gap-2">
                      <select
                        value={isPercentage ? 'percent' : 'flat'}
                        onChange={(e) => setIsPercentage(e.target.value === 'percent')}
                        className="px-3 py-3 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] text-xs font-bold focus:outline-none"
                      >
                        <option value="percent">% Persen</option>
                        <option value="flat">Rp Nominal</option>
                      </select>
                      <input
                        type="number"
                        value={diskon}
                        onChange={(e) => setDiskon(e.target.value)}
                        placeholder={isPercentage ? '20' : '50000'}
                        className="flex-1 px-4 py-3 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] text-xs font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[hsl(var(--text-secondary))] uppercase">
                      Batas Kuota Pemakaian
                    </label>
                    <input
                      type="number"
                      value={kuota}
                      onChange={(e) => setKuota(e.target.value)}
                      placeholder="100"
                      className="w-full px-4 py-3 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] text-xs font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[hsl(var(--text-secondary))] uppercase">
                      Berlaku Sampai
                    </label>
                    <input
                      type="date"
                      value={berlakuSampai}
                      onChange={(e) => setBerlakuSampai(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                      required
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="px-4 py-2.5 rounded-xl border border-[hsl(var(--border-color))] text-xs font-bold text-[hsl(var(--text-secondary))] hover:bg-[hsl(var(--bg-secondary))]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-[#1A1300] text-xs font-bold transition-all shadow-md shadow-brand-500/25 flex items-center gap-2 disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Menerbitkan...</span>
                      </>
                    ) : (
                      <span>Terbitkan Kode Promo</span>
                    )}
                  </button>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Promo List Table Container */}
        <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-2xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-[hsl(var(--border-subtle))]">
            <h3 className="text-base font-bold text-[hsl(var(--text-primary))]">
              Daftar Kode Promo Aktif
            </h3>
            <span className="text-xs font-semibold px-3 py-1 rounded-xl bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-secondary))] border border-[hsl(var(--border-color))]">
              {promos.length} Promo Terdaftar
            </span>
          </div>

          {promos.length === 0 ? (
            <div className="py-16 text-center space-y-3 text-[hsl(var(--text-muted))]">
              <Tag className="w-10 h-10 mx-auto opacity-30" />
              <p className="font-bold text-xs">Belum Ada Kode Promo Untuk Event Ini</p>
              <button
                onClick={() => setShowForm(true)}
                className="px-4 py-2 rounded-xl bg-brand-500 text-[#1A1300] text-xs font-bold hover:bg-brand-600 transition-all inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Buat Promo Pertama
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[hsl(var(--border-subtle))] text-[hsl(var(--text-muted))] font-bold uppercase tracking-wider">
                    <th className="py-3 px-3">Kode Promo</th>
                    <th className="py-3 px-3">Nilai Diskon</th>
                    <th className="py-3 px-3">Kuota Penggunaan</th>
                    <th className="py-3 px-3">Masa Berlaku</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[hsl(var(--border-subtle))]">
                  {promos.map((p) => {
                    const isExpired = new Date() > new Date(p.berlakuSampai);
                    const isExhausted = p.terpakai >= p.kuota;
                    return (
                      <tr
                        key={p.id}
                        className="hover:bg-[hsl(var(--bg-secondary))]/50 transition-colors"
                      >
                        <td className="py-3.5 px-3 font-mono font-bold text-brand-600 dark:text-brand-400">
                          {p.kode}
                        </td>

                        <td className="py-3.5 px-3 font-bold text-[hsl(var(--text-primary))]">
                          {p.isPercentage
                            ? `${p.diskon}% Diskon`
                            : `Rp ${Number(p.diskon).toLocaleString('id-ID')}`}
                        </td>

                        <td className="py-3.5 px-3 text-xs">
                          <span className="font-bold text-[hsl(var(--text-primary))]">
                            {p.terpakai}
                          </span>{' '}
                          / {p.kuota} Terpakai
                        </td>

                        <td className="py-3.5 px-3 text-[hsl(var(--text-secondary))]">
                          {format(new Date(p.berlakuSampai), 'dd MMM yyyy', { locale: localeId })}
                        </td>

                        <td className="py-3.5 px-3">
                          {isExpired ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-red-500/10 text-red-500 text-[10px] font-bold border border-red-500/20">
                              Kadaluarsa
                            </span>
                          ) : isExhausted ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-500 text-[10px] font-bold border border-amber-500/20">
                              Kuota Habis
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] font-bold border border-emerald-500/20">
                              Aktif
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-3 text-right">
                          <button
                            onClick={() => handleDeletePromo(p.id, p.kode)}
                            className="p-1.5 rounded-lg border border-[hsl(var(--border-color))] hover:bg-red-500/10 text-[hsl(var(--text-muted))] hover:text-red-500 transition-all"
                            title="Hapus Promo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </DashboardShell>
  );
}
