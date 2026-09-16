'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { vendorAPI, eventAPI } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import {
  Store,
  DollarSign,
  CreditCard,
  Clock,
  Package,
  RefreshCw,
  Plus,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Receipt,
  Nfc,
  Building2,
  Calendar
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import DashboardShell, { DashboardNavItem } from '@/components/layout/DashboardShell';

const vendorNavItems: DashboardNavItem[] = [
  { label: 'POS Kasir Booth', href: '/dashboard/vendor', icon: Store },
  { label: 'Katalog Event', href: '/events', icon: Calendar },
];

export default function VendorDashboard() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();

  // Payment form state
  const [walletId, setWalletId] = useState('');
  const [nominal, setNominal] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [paying, setPaying] = useState(false);
  const [lastPayment, setLastPayment] = useState<any>(null);

  // Transactions & booth data
  const [transactions, setTransactions] = useState<any[]>([]);
  const [vendorInfo, setVendorInfo] = useState<any>(null);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Booth registration modal/drawer
  const [events, setEvents] = useState<any[]>([]);
  const [selectedEvent, setSelectedEvent] = useState('');
  const [boothName, setBoothName] = useState('');
  const [registering, setRegistering] = useState(false);
  const [showRegister, setShowRegister] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    if (user?.role !== 'vendor' && user?.role !== 'organizer' && user?.role !== 'admin') {
      toast.error('Akses khusus Vendor F&B & Merchandise.');
      router.push('/');
      return;
    }
    fetchData();
  }, [isAuthenticated, user, router]);

  const fetchData = async () => {
    try {
      setIsRefreshing(true);
      const [trxRes, eventRes] = await Promise.allSettled([
        vendorAPI.getTransactions(),
        eventAPI.getAll(),
      ]);

      if (trxRes.status === 'fulfilled') {
        const d = trxRes.value.data.data;
        setVendorInfo(d?.vendor || null);
        setTotalRevenue(d?.totalRevenue || 0);
        setTransactions(d?.transactions || []);
      }

      if (eventRes.status === 'fulfilled') {
        setEvents(eventRes.value.data.data || []);
      }
    } catch {
      // Graceful fallback
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletId || !nominal) {
      toast.error('Wallet ID / NFC UID dan nominal wajib diisi.');
      return;
    }
    if (parseFloat(nominal) < 1000) {
      toast.error('Minimum transaksi adalah Rp 1.000.');
      return;
    }

    setPaying(true);
    try {
      const res = await vendorAPI.pay({
        walletIdentifier: walletId.trim(),
        nominal: parseFloat(nominal),
        keterangan: keterangan || 'Pembelian di booth vendor',
      });
      setLastPayment(res.data.data);
      toast.success(res.data.message || 'Transaksi tunai berhasil diproses!');
      setWalletId('');
      setNominal('');
      setKeterangan('');
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Transaksi gagal. Periksa saldo pembeli.');
    } finally {
      setPaying(false);
    }
  };

  const handleRegisterBooth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent || !boothName) {
      toast.error('Harap pilih event dan tuliskan nama booth.');
      return;
    }

    setRegistering(true);
    try {
      await vendorAPI.register({ eventId: selectedEvent, namaBooth: boothName });
      toast.success('Booth resmi berhasil didaftarkan ke event!');
      setShowRegister(false);
      setBoothName('');
      setSelectedEvent('');
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Pendaftaran booth gagal.');
    } finally {
      setRegistering(false);
    }
  };

  const quickNominals = [10000, 25000, 50000, 100000];

  return (
    <DashboardShell
      title="Konsol Kasir Cashless Vendor"
      subtitle={
        vendorInfo
          ? `Booth Aktif: ${vendorInfo.namaBooth} • Terminal POS Siap Menerima Pembayaran`
          : 'Kelola kasir mandiri dan transaksi instan booth event Anda.'
      }
      roleBadge="VENDOR RESMI"
      navItems={vendorNavItems}
      actions={
        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchData}
            disabled={isRefreshing}
            className="p-2.5 rounded-xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 hover:bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--text-primary))] transition-all text-xs font-bold"
            title="Sinkronisasi Data"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-brand-500' : ''}`} />
          </button>
          <button
            onClick={() => setShowRegister(!showRegister)}
            className="px-4 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold transition-all shadow-md shadow-brand-500/25 flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{showRegister ? 'Tutup Pendaftaran' : 'Daftar Booth Baru'}</span>
          </button>
        </div>
      }
    >
      <div className="space-y-8">
        
        {/* KPI Summary Cards (Apple HIG Glassmorphism) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-xl p-6 shadow-sm space-y-3 relative overflow-hidden group">
            <div className="flex items-center justify-between text-[hsl(var(--text-secondary))]">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total Omzet Booth</span>
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-[hsl(var(--text-primary))] tracking-tight tabular-nums">
                Rp {totalRevenue.toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-[hsl(var(--text-muted))] mt-1 flex items-center gap-1">
                <TrendingUp className="w-3 h-3 text-emerald-500" />
                <span>Transaksi lunas diterima</span>
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-xl p-6 shadow-sm space-y-3 relative overflow-hidden group">
            <div className="flex items-center justify-between text-[hsl(var(--text-secondary))]">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total Penjualan</span>
              <div className="p-2.5 rounded-xl bg-brand-500/10 text-brand-500 border border-brand-500/20">
                <Receipt className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-[hsl(var(--text-primary))] tracking-tight tabular-nums">
                {transactions.length}
              </p>
              <p className="text-[11px] text-[hsl(var(--text-muted))] mt-1">
                Order yang telah dilayani
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-xl p-6 shadow-sm space-y-3 relative overflow-hidden group">
            <div className="flex items-center justify-between text-[hsl(var(--text-secondary))]">
              <span className="text-[11px] font-bold uppercase tracking-wider">Identitas Booth</span>
              <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-500 border border-purple-500/20">
                <Store className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-black text-[hsl(var(--text-primary))] tracking-tight truncate">
                {vendorInfo?.namaBooth || 'Belum Terdaftar'}
              </p>
              <p className="text-[11px] text-[hsl(var(--text-muted))] mt-1">
                {vendorInfo ? 'Status Terverifikasi Aktif' : 'Silakan klik daftar booth di atas'}
              </p>
            </div>
          </div>
        </div>

        {/* Booth Registration Expandable Form */}
        <AnimatePresence>
          {showRegister && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="rounded-3xl border border-brand-500/30 bg-[hsl(var(--bg-card))]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-md space-y-5">
                <div className="flex items-center gap-2 text-brand-500 font-bold text-sm">
                  <Building2 className="w-4 h-4" />
                  <span>Daftarkan Booth ke Acara Event</span>
                </div>

                <form onSubmit={handleRegisterBooth} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-[hsl(var(--text-secondary))]">
                        Pilih Event Tujuan
                      </label>
                      <select
                        value={selectedEvent}
                        onChange={(e) => setSelectedEvent(e.target.value)}
                        className="w-full px-4 py-3 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                      >
                        <option value="">— Pilih event yang berlangsung —</option>
                        {events.map((evt: any) => (
                          <option key={evt.id} value={evt.id}>
                            {evt.namaEvent}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-[hsl(var(--text-secondary))]">
                        Nama Booth / Merchant
                      </label>
                      <input
                        type="text"
                        value={boothName}
                        onChange={(e) => setBoothName(e.target.value)}
                        placeholder="Contoh: Kopi Kenangan, Merchandise Band"
                        className="w-full px-4 py-3 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={registering}
                      className="px-6 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold transition-all shadow-md flex items-center gap-2 disabled:opacity-50"
                    >
                      {registering ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Mendaftarkan...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Daftarkan Booth</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowRegister(false)}
                      className="px-4 py-2.5 rounded-xl border border-[hsl(var(--border-color))] text-xs font-bold text-[hsl(var(--text-secondary))] hover:bg-[hsl(var(--bg-secondary))]"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* POS Cashless Terminal Form (Glassmorphism Card) */}
        <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-[hsl(var(--border-subtle))]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-brand-500/10 text-brand-500 flex items-center justify-center">
                <CreditCard className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[hsl(var(--text-primary))]">
                  Terminal Kasir (Debit E-Wallet)
                </h3>
                <p className="text-xs text-[hsl(var(--text-muted))]">
                  Tap kartu NFC pembeli atau masukkan nomor Wallet ID untuk transaksi instan
                </p>
              </div>
            </div>
            <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center gap-1.5">
              <Nfc className="w-3.5 h-3.5" />
              <span>NFC Ready</span>
            </span>
          </div>

          <form onSubmit={handlePayment} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[hsl(var(--text-primary))]">
                  Wallet ID / UID Gelang NFC <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={walletId}
                  onChange={(e) => setWalletId(e.target.value)}
                  placeholder="Scan kartu atau tempel UID di sini..."
                  className="w-full px-4 py-3 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] font-mono text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[hsl(var(--text-primary))]">
                  Nominal Belanja (Rp) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-3 text-xs font-black text-[hsl(var(--text-muted))]">
                    Rp
                  </span>
                  <input
                    type="number"
                    value={nominal}
                    onChange={(e) => setNominal(e.target.value)}
                    placeholder="Contoh: 35000"
                    min="1000"
                    step="500"
                    className="w-full pl-12 pr-4 py-3 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] text-xs font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Quick Nominal Chips */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold text-[hsl(var(--text-muted))]">Pintasan Cepat:</span>
              {quickNominals.map((amt) => (
                <button
                  type="button"
                  key={amt}
                  onClick={() => setNominal(amt.toString())}
                  className="px-3 py-1.5 rounded-xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] hover:bg-[hsl(var(--bg-card))] text-[hsl(var(--text-primary))] text-xs font-bold transition-all"
                >
                  +{amt.toLocaleString('id-ID')}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[hsl(var(--text-primary))]">
                Keterangan Item / Pesanan
              </label>
              <input
                type="text"
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                placeholder="Contoh: 2x Paket Ayam Bakar, 1x Es Jeruk"
                className="w-full px-4 py-3 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/40"
              />
            </div>

            <button
              type="submit"
              disabled={paying}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-brand-500 to-indigo-600 hover:from-brand-600 hover:to-indigo-700 text-white font-extrabold text-xs shadow-xl shadow-brand-500/25 transition-all flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-50"
            >
              {paying ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Memproses Transaksi...</span>
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4" />
                  <span>Proses Pembayaran Cashless</span>
                </>
              )}
            </button>
          </form>

          {/* Last Payment Success Toast Card */}
          {lastPayment && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 space-y-1.5"
            >
              <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" /> Pembayaran Berhasil Diterima!
              </p>
              <p className="text-xs text-[hsl(var(--text-secondary))]">
                Jumlah <strong>Rp {lastPayment.nominal?.toLocaleString('id-ID')}</strong> berhasil dipotong dari{' '}
                <strong>{lastPayment.holder || 'Pengunjung'}</strong>. Sisa saldo pembeli: Rp{' '}
                {lastPayment.saldoSesudah?.toLocaleString('id-ID')}.
              </p>
            </motion.div>
          )}
        </div>

        {/* Transaction History Section */}
        <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-2xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[hsl(var(--text-muted))]" />
              <h4 className="text-base font-bold text-[hsl(var(--text-primary))]">
                Riwayat Transaksi Penjualan Booth
              </h4>
            </div>
            <span className="text-xs font-semibold text-[hsl(var(--text-muted))]">
              {transactions.length} Transaksi
            </span>
          </div>

          {transactions.length === 0 ? (
            <div className="py-12 text-center text-xs text-[hsl(var(--text-muted))] space-y-2">
              <Package className="w-8 h-8 mx-auto opacity-30" />
              <p>Belum ada transaksi penjualan tercatat.</p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {transactions.map((trx: any) => (
                <div
                  key={trx.id}
                  className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-secondary))]/50 hover:bg-[hsl(var(--bg-secondary))] transition-all text-xs"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500 flex-shrink-0">
                      <DollarSign className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-[hsl(var(--text-primary))] truncate">
                        {trx.wallet?.user?.nama || 'Pelanggan Cashless'}
                      </p>
                      <p className="text-[11px] text-[hsl(var(--text-muted))] truncate">
                        {trx.keterangan || 'Pembelian di booth'}
                      </p>
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0">
                    <p className="font-black text-emerald-500 text-sm">
                      +Rp {parseFloat(trx.nominal).toLocaleString('id-ID')}
                    </p>
                    <p className="text-[10px] text-[hsl(var(--text-muted))] font-mono">
                      {new Date(trx.waktu).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      WIB
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </DashboardShell>
  );
}
