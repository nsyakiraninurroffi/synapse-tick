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
  Calendar,
  Camera,
  Keyboard,
  QrCode,
  Zap,
  RotateCcw
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import DashboardShell, { DashboardNavItem } from '@/components/layout/DashboardShell';
import CameraQrScanner from '@/components/scanner/CameraQrScanner';
import clsx from 'clsx';

const vendorNavItems: DashboardNavItem[] = [
  { label: 'POS Kasir Booth', href: '/dashboard/vendor', icon: Store },
  { label: 'Katalog Event', href: '/events', icon: Calendar },
];

export default function VendorDashboard() {
  const router = useRouter();
  const { isAuthenticated, user, loadFromStorage } = useAuthStore();

  // Scan & POS mode
  const [scanMode, setScanMode] = useState<'camera' | 'manual'>('camera');
  const [scannedCustomerInfo, setScannedCustomerInfo] = useState<string | null>(null);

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

  // Load auth state on mount
  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  // Safe role & auth check
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (!token && !isAuthenticated) {
        window.location.href = '/login';
        return;
      }
    }
    if (isAuthenticated && user?.role) {
      if (user.role !== 'vendor' && user.role !== 'organizer' && user.role !== 'admin' && user.role !== 'superadmin') {
        toast.error('Akses khusus Vendor F&B & Merchandise.');
        router.replace('/');
        return;
      }
    }
    if (isAuthenticated) {
      fetchData();
    }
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

  // QR Code detection callback from Camera
  const handleQrDetected = (decodedText: string) => {
    if (!decodedText || !decodedText.trim()) return;
    let extractedId = decodedText.trim();
    let customerName = 'Pengunjung Event';

    // Parse JSON if QR contains encoded object
    try {
      if (decodedText.startsWith('{')) {
        const parsed = JSON.parse(decodedText);
        extractedId = parsed.walletId || parsed.nfcUid || parsed.qrToken || parsed.id || extractedId;
        if (parsed.nama || parsed.holder || parsed.user) {
          customerName = parsed.nama || parsed.holder || parsed.user;
        }
      }
    } catch {}

    setWalletId(extractedId);
    setScannedCustomerInfo(`E-Wallet: ${extractedId} (${customerName})`);
    toast.success(`QR E-Wallet Terdeteksi! Silakan tentukan nominal pembayaran.`);
  };

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletId || !nominal) {
      toast.error('Wallet ID / QR Pengunjung dan nominal wajib diisi.');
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
      setScannedCustomerInfo(null);
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Transaksi gagal. Periksa ID wallet & saldo pembeli.');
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

  const quickNominals = [10000, 25000, 35000, 50000, 75000, 100000];

  return (
    <DashboardShell
      title="Konsol Kasir Cashless & Scanner QR Vendor"
      subtitle={
        vendorInfo
          ? `Booth Aktif: ${vendorInfo.namaBooth} • Terminal POS & Scanner QR Kamera Siap Digunakan`
          : 'Kelola kasir mandiri, kamera pemindai QR, dan transaksi instan booth event Anda.'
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
            className="px-4 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-[#03141A] text-xs font-bold transition-all shadow-md shadow-brand-500/25 flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{showRegister ? 'Tutup Pendaftaran' : 'Daftar Booth Baru'}</span>
          </button>
        </div>
      }
    >
      <div className="space-y-8">
        {/* KPI Summary Cards */}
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
                      className="px-6 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-[#03141A] text-xs font-bold transition-all shadow-md flex items-center gap-2 disabled:opacity-50"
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

        {/* ── POS Cashless Terminal & Camera QR Scanner Section ── */}
        <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[hsl(var(--border-subtle))]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-brand-500/10 text-brand-500 flex items-center justify-center">
                <CreditCard className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[hsl(var(--text-primary))]">
                  Terminal Kasir (Debit E-Wallet & QR Pemindai)
                </h3>
                <p className="text-xs text-[hsl(var(--text-muted))]">
                  Arahkan kamera ke QR Code e-wallet pembeli atau input UID kartu secara instan
                </p>
              </div>
            </div>

            {/* Scan Mode Toggle Buttons */}
            <div className="flex items-center p-1 rounded-xl bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border-subtle))]">
              <button
                type="button"
                onClick={() => setScanMode('camera')}
                className={clsx(
                  'py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5',
                  scanMode === 'camera'
                    ? 'bg-brand-600 text-[#03141A] shadow-sm'
                    : 'text-[hsl(var(--text-muted))] hover:text-white'
                )}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Kamera Scanner</span>
              </button>
              <button
                type="button"
                onClick={() => setScanMode('manual')}
                className={clsx(
                  'py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5',
                  scanMode === 'manual'
                    ? 'bg-brand-600 text-[#03141A] shadow-sm'
                    : 'text-[hsl(var(--text-muted))] hover:text-white'
                )}
              >
                <Keyboard className="w-3.5 h-3.5" />
                <span>Input Manual</span>
              </button>
            </div>
          </div>

          {/* ── Mode Kamera Scanner QR Live ── */}
          {scanMode === 'camera' && (
            <div className="space-y-4">
              <CameraQrScanner
                onScan={handleQrDetected}
                title="Kamera Pemindai E-Wallet Pengunjung"
                subtitle="Minta pembeli membuka menu 'Dompet Cashless' di aplikasi dan arahkan QR ke kamera"
                placeholderHint="Posisikan QR E-Wallet pengunjung di dalam bingkai"
                cooldownMs={2500}
              />
            </div>
          )}

          {/* Status Banner when Customer QR is Detected */}
          {scannedCustomerInfo && (
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="font-bold text-emerald-400">
                  {scannedCustomerInfo}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setWalletId('');
                  setScannedCustomerInfo(null);
                }}
                className="text-[11px] text-zinc-400 hover:text-white underline"
              >
                Hapus
              </button>
            </div>
          )}

          {/* POS Payment Form */}
          <form onSubmit={handlePayment} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[hsl(var(--text-primary))] flex items-center justify-between">
                  <span>Wallet ID / UID Gelang NFC <span className="text-red-500">*</span></span>
                  {walletId && <span className="text-[10px] text-emerald-400 font-normal">Terisi otomatis dari scan</span>}
                </label>
                <input
                  type="text"
                  value={walletId}
                  onChange={(e) => setWalletId(e.target.value)}
                  placeholder="Scan QR kamera atau tempel UID di sini..."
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
              <span className="text-[11px] font-bold text-[hsl(var(--text-muted))]">Pintasan Harga:</span>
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

            {/* Quick Demo Simulation Button */}
            <div className="p-3 rounded-xl bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border-subtle))] flex items-center justify-between text-xs">
              <span className="text-[11px] text-[hsl(var(--text-muted))]">
                Uji Coba Transaksi:
              </span>
              <button
                type="button"
                onClick={() => {
                  setWalletId('WAL-DEMO-PENGUNJUNG-500K');
                  setNominal('35000');
                  setKeterangan('1x Kopi Latte & Donat Cokelat');
                  setScannedCustomerInfo('E-Wallet: Nesya Kirani (Saldo 500K)');
                  toast.info('Data demo pengunjung berhasil dimuat! Klik tombol bayar di bawah.');
                }}
                className="text-[11px] font-bold text-brand-400 hover:text-brand-300 transition-colors"
              >
                + Muat Akun Pengunjung Demo (Saldo 500K)
              </button>
            </div>

            <button
              type="submit"
              disabled={paying}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-brand-500 to-indigo-600 hover:from-brand-600 hover:to-indigo-700 text-[#03141A] font-extrabold text-xs shadow-xl shadow-brand-500/25 transition-all flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-50"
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
              <p className="text-sm font-bold text-emerald-400 flex items-center gap-2">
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

        {/* Real-time Order & Sales History Table */}
        <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[hsl(var(--text-primary))] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[hsl(var(--text-muted))]" />
              <span>Riwayat Transaksi Penjualan Booth</span>
            </h3>
            <span className="text-xs font-bold text-[hsl(var(--text-muted))]">
              {transactions.length} Transaksi
            </span>
          </div>

          {transactions.length === 0 ? (
            <div className="text-center py-12 text-[hsl(var(--text-muted))] space-y-2">
              <Package className="w-8 h-8 mx-auto opacity-30" />
              <p className="text-xs font-medium">Belum ada transaksi penjualan pada sesi booth ini.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[hsl(var(--border-subtle))] text-[hsl(var(--text-muted))] font-semibold">
                    <th className="pb-3">Waktu</th>
                    <th className="pb-3">Pelanggan</th>
                    <th className="pb-3">Keterangan</th>
                    <th className="pb-3">Metode</th>
                    <th className="pb-3 text-right">Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[hsl(var(--border-subtle))]">
                  {transactions.map((t) => (
                    <tr key={t.id} className="text-[hsl(var(--text-primary))]">
                      <td className="py-3 font-mono text-[hsl(var(--text-muted))]">
                        {new Date(t.createdAt).toLocaleTimeString('id-ID')}
                      </td>
                      <td className="py-3 font-bold">{t.wallet?.user?.nama || 'Pelanggan'}</td>
                      <td className="py-3 text-[hsl(var(--text-secondary))]">{t.keterangan || 'Order F&B'}</td>
                      <td className="py-3">
                        <span className="px-2 py-0.5 rounded bg-[hsl(var(--bg-secondary))] text-[10px] font-bold text-[hsl(var(--text-secondary))]">
                          {t.wallet?.nfcUid ? 'Kartu NFC' : 'QR E-Wallet'}
                        </span>
                      </td>
                      <td className="py-3 font-black text-right text-emerald-400">
                        +Rp {t.nominal?.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
