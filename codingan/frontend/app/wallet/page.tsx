'use client';

import HandNote from '@/components/ui/HandNote';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { walletAPI, paymentAPI } from '@/lib/api';
import { confirmPayment, payWithSnap, paymentErrorMessage, usePaymentConfig } from '@/lib/payment';
import { useAuthStore } from '@/store/authStore';
import { useMounted } from '@/lib/hooks/useMounted';
import {
  Wallet,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  Nfc,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  CreditCard,
  History,
  TrendingUp,
  Receipt,
  QrCode,
  Info,
  Check,
  Copy,
  CheckCircle2,
  Building2,
  Smartphone,
  Loader2,
  ArrowLeft,
} from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';
import Modal from '@/components/ui/Modal';
import { toast } from 'sonner';

interface Transaction {
  id: string;
  jumlah: number;
  tipeTransaksi: string;
  metodePembayaran: string;
  referenceId: string;
  status: string;
  createdAt: string;
}

export default function WalletPage() {
  const router = useRouter();
  const { isAuthenticated, user: storedUser } = useAuthStore();
  const mounted = useMounted();
  const user = mounted ? storedUser : null; // sama dengan HTML server di render pertama
  const [balance, setBalance] = useState<number>(0);
  const [nfcUid, setNfcUid] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Top-Up Multi-step State
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [topUpStep, setTopUpStep] = useState<'input' | 'payment' | 'success'>('input');
  const [amount, setAmount] = useState<string>('50000');
  const [selectedMethod, setSelectedMethod] = useState<string>('gopay');
  const [submitting, setSubmitting] = useState(false);
  const [paymentData, setPaymentData] = useState<any>(null);
  const [copiedVa, setCopiedVa] = useState(false);
  const { config: payConfig } = usePaymentConfig();
  const useMidtrans = payConfig?.mode === 'midtrans';

  const fetchWallet = async () => {
    try {
      setIsRefreshing(true);
      const [balRes, trxRes] = await Promise.all([
        walletAPI.getBalance(),
        walletAPI.getTransactions({ limit: 15 }),
      ]);
      setBalance(Number(balRes.data.data.saldo || 0));
      setNfcUid(balRes.data.data.nfcUid || null);
      setTransactions(trxRes.data.data || []);
    } catch {
      toast.error('Gagal mengambil data wallet.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchWallet();
  }, [isAuthenticated, router]);

  const finishTopUp = () => {
    setTopUpStep('success');
    fetchWallet();
    toast.success(`Saldo +Rp ${Number(amount).toLocaleString('id-ID')} berhasil ditambahkan!`);
  };

  // Midtrans asli: buka popup, atau cek ulang status tagihan yang sama.
  const runMidtrans = async (referenceId: string, action: 'popup' | 'check') => {
    if (!payConfig) return;
    setSubmitting(true);
    try {
      const result =
        action === 'popup' ? await payWithSnap(referenceId, payConfig) : await confirmPayment(referenceId);
      if (result === 'success') finishTopUp();
      else if (result === 'failed') toast.error('Pembayaran gagal atau kedaluwarsa. Buat tagihan baru.');
      else if (action === 'check') toast.info('Midtrans belum menerima pembayaran untuk tagihan ini.');
    } catch (err) {
      toast.error(paymentErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Step 1 -> Step 2: Request payment instruction
  const handleProceedToPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(amount);
    if (!val || val < 10000) {
      toast.error('Minimum top-up Rp 10.000');
      return;
    }

    setSubmitting(true);
    try {
      const res = await paymentAPI.topUp({ amount: val, metodePembayaran: selectedMethod });
      setPaymentData(res.data.data);
      setTopUpStep('payment');
      if (useMidtrans) await runMidtrans(res.data.data.referenceId, 'popup');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal membuat tagihan top-up.');
    } finally {
      setSubmitting(false);
    }
  };

  // Step 2 -> Step 3: Confirm payment (Simulated Real-Time Settlement)
  const handleConfirmTopUp = async () => {
    if (!paymentData?.referenceId) return;

    setSubmitting(true);
    try {
      const res = await paymentAPI.mockSuccess(paymentData.referenceId, selectedMethod);
      if (res.data.success) {
        finishTopUp();
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Konfirmasi pembayaran gagal.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyVa = (vaText: string) => {
    navigator.clipboard.writeText(vaText);
    setCopiedVa(true);
    toast.success('Nomor Virtual Account disalin!');
    setTimeout(() => setCopiedVa(false), 2000);
  };

  const resetTopUp = () => {
    setTopUpOpen(false);
    setTopUpStep('input');
    setPaymentData(null);
  };

  const presetAmounts = [25000, 50000, 100000, 200000, 500000, 1000000];

  const paymentMethodsList = [
    { id: 'gopay', name: 'GoPay', type: 'ewallet', color: '#00AED6', sub: 'Instan E-Wallet' },
    { id: 'dana', name: 'DANA', type: 'ewallet', color: '#118EEA', sub: 'Bebas Admin' },
    { id: 'qris', name: 'QRIS Real-Time', type: 'qris', color: '#ff6f59', sub: 'Semua Bank & E-Wallet' },
    { id: 'bca', name: 'BCA Virtual Account', type: 'va', color: '#005EAA', sub: 'Otomatis 24 Jam' },
    { id: 'mandiri', name: 'Mandiri VA', type: 'va', color: '#003366', sub: 'Livin by Mandiri' },
    { id: 'bri', name: 'BRI Virtual Account', type: 'va', color: '#00529C', sub: 'BRIMO / ATM' },
    { id: 'bni', name: 'BNI Virtual Account', type: 'va', color: '#F15A24', sub: 'BNI Mobile' },
  ];

  return (
    <div className="pt-24 pb-24 min-h-screen bg-[hsl(var(--bg-primary))] transition-colors duration-300">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Header Title Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold text-[hsl(var(--text-primary))] ">
              E-Wallet Saya
            </h1>
            <p className="text-sm text-[hsl(var(--text-secondary))] mt-1">
              Saldo terintegrasi untuk transaksi instan di booth F&B, merchandise, dan seluruh event SynapseTick
            </p>
            <HandNote className="mt-2">buat jajan tanpa antre kembalian</HandNote>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchWallet}
              disabled={isRefreshing}
              className="px-4 py-2.5 rounded-xl border border-[hsl(var(--border-color))] glass hover:bg-[hsl(var(--bg-secondary))] text-xs font-bold text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--text-primary))] transition-all flex items-center gap-2 shadow-sm"
              title="Perbarui Data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-accent-ink' : ''}`} />
              <span>{isRefreshing ? 'Sinkronisasi...' : 'Segarkan'}</span>
            </button>
          </div>
        </div>

        {/* Digital NFC Smart Card & Quick Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* Main Visual Card Mockup (Apple Card Style Glassmorphism) */}
          <div className="dark lg:col-span-7 relative overflow-hidden rounded-3xl p-7 sm:p-9 bg-[#1b1b21] text-white border border-white/10 flex flex-col justify-between min-h-[260px]">
            {/* Ambient Lighting Circles */}

            {/* Top Bar */}
            <div className="relative z-10 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shadow-inner">
                  <Wallet className="w-5 h-5 text-white" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-white/70 block">
                    SYNAPSETICK PASS
                  </span>
                  <span className="text-xs font-bold text-white ">
                    {user?.nama || 'Pengunjung VIP'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 px-3 py-1 rounded-md bg-white/10 border border-white/20 text-[11px] font-medium text-white/90">
                <Nfc className="w-3.5 h-3.5 text-emerald-300" />
                <span className="font-mono">{nfcUid ? `UID: ${nfcUid.slice(0, 10)}...` : 'Kartu NFC belum ditautkan'}</span>
              </div>
            </div>

            {/* Balance Center */}
            <div className="relative z-10 my-6">
              <p className="text-xs font-semibold text-white/75 ">Total Saldo Aktif</p>
              <h2 className="text-3xl sm:text-5xl font-bold text-white mt-1">
                Rp {balance.toLocaleString('id-ID')}
              </h2>
            </div>

            {/* Bottom Controls */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-white/15">
              <div className="flex items-center gap-2 text-[11px] text-white/80">
                <span>Berlaku di booth F&B dan merchandise</span>
              </div>

              <button
                onClick={() => {
                  setTopUpStep('input');
                  setTopUpOpen(true);
                }}
                className="px-5 py-2.5 rounded-xl bg-white text-brand-900 hover:bg-white/95 font-bold text-xs shadow-lg hover:shadow-xl transition-all flex items-center gap-2 transform active:scale-95"
              >
                <Plus className="w-4 h-4 text-brand-600 font-bold" />
                <span>Top-Up Saldo</span>
              </button>
            </div>
          </div>

          {/* Side Info & Quick Action Cards */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-4">
            {/* Quick Feature 1: NFC Tap & Go */}
            <div className="p-5 rounded-3xl border border-[hsl(var(--border-color))] glass shadow-sm flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-white/[0.06] border border-white/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                <QrCode className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[hsl(var(--text-primary))]">Belanja Cashless Mudah</h4>
                <p className="text-xs text-[hsl(var(--text-secondary))] mt-1 leading-relaxed">
                  Cukup tunjukkan QR tiket atau tap wristband NFC di booth vendor untuk pembayaran tanpa antrean.
                </p>
              </div>
            </div>

            {/* Quick Feature 2: Auto Instant Refund */}
            <div className="p-5 rounded-3xl border border-[hsl(var(--border-color))] glass shadow-sm flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-fg/[0.06] border border-fg/10 text-accent-ink flex items-center justify-center flex-shrink-0">
                <Receipt className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[hsl(var(--text-primary))]">Transparan & Real-Time</h4>
                <p className="text-xs text-[hsl(var(--text-secondary))] mt-1 leading-relaxed">
                  Semua transaksi F&B dan tiket tercatat otomatis secara akurat tanpa potongan biaya tersembunyi.
                </p>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => {
                  setTopUpStep('input');
                  setTopUpOpen(true);
                }}
                className="p-3.5 rounded-2xl bg-brand-500 hover:bg-brand-600 text-[#1a0804] text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" /> Top Up Saldo
              </button>
              <button
                onClick={() => router.push('/events')}
                className="p-3.5 rounded-2xl border border-[hsl(var(--border-color))] glass hover:bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] text-xs font-bold transition-all flex items-center justify-center gap-2"
              >
                <TrendingUp className="w-4 h-4 text-accent-ink" /> Beli Tiket Event
              </button>
            </div>
          </div>

        </div>

        {/* Transactions History Section */}
        <div className="p-6 sm:p-8 rounded-3xl border border-[hsl(var(--border-color))] glass shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-fg/[0.06] text-accent-ink flex items-center justify-center">
                <History className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[hsl(var(--text-primary))]">Riwayat Mutasi Saldo</h3>
                <p className="text-xs text-[hsl(var(--text-muted))]">Catatan pengisian saldo dan pembelian</p>
              </div>
            </div>
            <span className="text-xs font-semibold text-[hsl(var(--text-muted))]">
              {transactions.length} Transaksi Terakhir
            </span>
          </div>

          {loading ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-[hsl(var(--text-muted))] font-medium">Memuat riwayat transaksi...</p>
            </div>
          ) : transactions.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border-subtle))] flex items-center justify-center mx-auto text-[hsl(var(--text-muted))]">
                <Receipt className="w-7 h-7" />
              </div>
              <h4 className="text-sm font-bold text-[hsl(var(--text-primary))]">Belum Ada Riwayat Transaksi</h4>
              <p className="text-xs text-[hsl(var(--text-secondary))] max-w-sm mx-auto">
                Isi saldo e-wallet Anda untuk mulai menikmati kemudahan transaksi tanpa uang tunai di setiap event.
              </p>
              <button
                onClick={() => {
                  setTopUpStep('input');
                  setTopUpOpen(true);
                }}
                className="mt-3 px-4 py-2 rounded-xl bg-brand-500 text-[#1a0804] text-xs font-bold hover:bg-brand-600 transition-all inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Top-Up Sekarang
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {transactions.map((trx) => {
                const isSuccess = trx.status === 'success';
                const isTopUp = trx.tipeTransaksi === 'topup_wallet';

                return (
                  <div
                    key={trx.id}
                    className="p-4 rounded-2xl border border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-secondary))]/50 hover:bg-[hsl(var(--bg-secondary))] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold flex-shrink-0 transition-transform ${
 isTopUp
 ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400'
 : 'bg-purple-500/10 border border-purple-500/20 text-accent-ink'
 }`}>
                        {isTopUp ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                      </div>

                      <div className="space-y-0.5">
                        <p className="text-sm font-bold text-[hsl(var(--text-primary))] capitalize">
                          {trx.tipeTransaksi ? trx.tipeTransaksi.replace(/_/g, ' ') : 'Transaksi'}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-[hsl(var(--text-muted))]">
                          <span className="font-mono">Ref: {trx.referenceId}</span>
                          <span>•</span>
                          <span>{trx.metodePembayaran ? trx.metodePembayaran.toUpperCase() : 'QRIS'}</span>
                        </div>
                        <p className="text-[11px] text-[hsl(var(--text-muted))]">
                          {format(new Date(trx.createdAt), 'd MMMM yyyy, HH:mm', { locale: id })} WIB
                        </p>
                      </div>
                    </div>

                    <div className="text-right sm:self-center flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-2 sm:pt-0 border-[hsl(var(--border-subtle))]">
                      <p className={`text-base font-bold ${isTopUp ? 'text-emerald-700 dark:text-emerald-400' : 'text-[hsl(var(--text-primary))]'}`}>
                        {isTopUp ? '+' : '-'} Rp {Number(trx.jumlah).toLocaleString('id-ID')}
                      </p>
                      <span className={`inline-block px-2.5 py-0.5 rounded-md text-[10px] font-bold mt-1 ${
 isSuccess
 ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
 : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20'
 }`}>
                        {trx.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {/* Realistic Multi-Step Top-Up Modal (Apple HIG Glassmorphism) */}
      <Modal isOpen={topUpOpen} onClose={resetTopUp} title={topUpStep === 'input' ? 'Isi Ulang Saldo E-Wallet' : topUpStep === 'payment' ? 'Instruksi Pembayaran' : 'Top-Up Berhasil'} size="md">
        <AnimatePresence mode="wait">
          {/* STEP 1: Amount & Method Selection */}
          {topUpStep === 'input' && (
            <motion.form
              key="step-input"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              onSubmit={handleProceedToPayment}
              className="space-y-5 pt-2"
            >
              <div className="p-3.5 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-accent-ink flex-shrink-0 mt-0.5" />
                <p className="text-xs text-[hsl(var(--text-secondary))] leading-relaxed">
                  Pilih nominal dan kanal pembayaran. Saldo e-wallet akan aktif instan setelah pembayaran terkonfirmasi.
                </p>
              </div>

              {/* Preset Amounts */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-[hsl(var(--text-secondary))]">
                  Pilih Nominal Cepat
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {presetAmounts.map((amt) => {
                    const isSelected = amount === amt.toString();
                    return (
                      <button
                        type="button"
                        key={amt}
                        onClick={() => setAmount(amt.toString())}
                        className={`py-2.5 px-2 rounded-xl border text-xs font-bold transition-all text-center ${
 isSelected
 ? 'border-brand-500 bg-brand-500 text-[#1a0804] shadow-md '
 : 'border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] hover:bg-[hsl(var(--bg-card))] text-[hsl(var(--text-primary))]'
 }`}
                      >
                        Rp {amt.toLocaleString('id-ID')}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[hsl(var(--text-secondary))]">
                  Nominal Lainnya
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-3 text-sm font-bold text-[hsl(var(--text-muted))]">
                    Rp
                  </span>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="50000"
                    min={10000}
                    step={5000}
                    className="w-full pl-12 pr-4 py-2.5 rounded-xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] text-sm font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 transition-all"
                  />
                </div>
              </div>

              {/* Payment Methods */}
              {useMidtrans ? (
                <p className="text-xs text-[hsl(var(--text-secondary))]">
                  Metode (QRIS, GoPay, virtual account, kartu) dipilih di jendela Midtrans.
                </p>
              ) : (
              <div className="space-y-2">
                <label className="text-xs font-bold text-[hsl(var(--text-secondary))]">
                  Metode Pembayaran
                </label>
                <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                  {paymentMethodsList.map((m) => {
                    const isSel = selectedMethod === m.id;
                    return (
                      <button
                        type="button"
                        key={m.id}
                        onClick={() => setSelectedMethod(m.id)}
                        className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                          isSel
                            ? 'border-brand-500 bg-brand-500/10 shadow-sm'
                            : 'border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] hover:border-brand-500/50'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-[hsl(var(--text-primary))]">{m.name}</p>
                          <p className="text-[10px] text-[hsl(var(--text-muted))]">{m.sub}</p>
                        </div>
                        {isSel && <Check className="w-3.5 h-3.5 text-accent-ink" />}
                      </button>
                    );
                  })}
                </div>
              </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting || !payConfig}
                  className="w-full py-3.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-[#1a0804] font-bold text-xs shadow-lg transition-all flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Membuat Tagihan...</span>
                    </>
                  ) : (
                    <>
                      <span>Lanjut ke Pembayaran (Rp {Number(amount || 0).toLocaleString('id-ID')})</span>
                    </>
                  )}
                </button>
              </div>
            </motion.form>
          )}

          {/* STEP 2: Realistic Payment Screen (VA / QRIS) */}
          {topUpStep === 'payment' && paymentData && useMidtrans && (
            <motion.div key="step-midtrans" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 pt-2 text-center">
              <p className="text-sm font-bold text-[hsl(var(--text-primary))]">
                Menunggu pembayaran Rp {Number(paymentData.jumlah).toLocaleString('id-ID')}
              </p>
              <p className="text-xs text-[hsl(var(--text-secondary))]">
                Tagihan {paymentData.referenceId}. Saldo bertambah setelah Midtrans menerima pembayaran.
              </p>
              <button
                type="button"
                onClick={() => runMidtrans(paymentData.referenceId, 'popup')}
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-[#1a0804] font-bold text-xs flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? 'Memproses...' : 'Buka pembayaran Midtrans'}
              </button>
              <button
                type="button"
                onClick={() => runMidtrans(paymentData.referenceId, 'check')}
                disabled={submitting}
                className="w-full py-2.5 rounded-xl border border-[hsl(var(--border-color))] text-xs font-bold text-[hsl(var(--text-secondary))] disabled:opacity-60"
              >
                Sudah bayar? Cek status
              </button>
              {!payConfig?.isProduction && (
                <p className="text-[11px] text-[hsl(var(--text-muted))]">
                  Sandbox, tanpa uang asli.{' '}
                  <a href="https://simulator.sandbox.midtrans.com" target="_blank" rel="noreferrer" className="font-semibold text-accent-ink underline">
                    Buka simulator Midtrans
                  </a>
                </p>
              )}
            </motion.div>
          )}

          {topUpStep === 'payment' && paymentData && !useMidtrans && (
            <motion.div
              key="step-payment"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="space-y-4 pt-1"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[hsl(var(--border-color))]">
                <button
                  type="button"
                  onClick={() => setTopUpStep('input')}
                  className="text-xs font-semibold text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--text-primary))] flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Ubah Nominal
                </button>
                <span className="text-[10px] font-mono text-[hsl(var(--text-muted))]">
                  Ref: {paymentData.referenceId}
                </span>
              </div>

              {/* If Virtual Account */}
              {paymentData.vaNumber ? (
                <div className="space-y-3">
                  <div className="p-4 rounded-2xl bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border-color))] space-y-2">
                    <span className="text-[10px] font-bold text-[hsl(var(--text-muted))]">
                      Nomor Virtual Account {selectedMethod.toUpperCase()}
                    </span>
                    <div className="flex items-center justify-between gap-2 p-3 rounded-xl glass border border-[hsl(var(--border-subtle))]">
                      <span className="text-lg font-mono font-bold text-[hsl(var(--text-primary))] ">
                        {paymentData.vaNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyVa(paymentData.vaNumber)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-brand-500 text-[#1a0804] hover:bg-brand-600 transition-all flex items-center gap-1 shrink-0"
                      >
                        {copiedVa ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedVa ? 'Disalin' : 'Salin'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[hsl(var(--bg-secondary))]/60 text-xs space-y-1 text-[hsl(var(--text-secondary))]">
                    <p className="font-bold text-[hsl(var(--text-primary))]">Petunjuk Transfer:</p>
                    <p>1. Buka aplikasi m-Banking atau ATM bank Anda.</p>
                    <p>2. Pilih menu <strong>Transfer &gt; Virtual Account</strong>.</p>
                    <p>3. Masukkan nomor VA di atas dengan nominal Rp {Number(paymentData.jumlah).toLocaleString('id-ID')}.</p>
                  </div>
                </div>
              ) : (
                /* QRIS / E-Wallet Mode */
                <div className="space-y-3 text-center">
                  <div className="p-4 rounded-2xl bg-white text-gray-900 mx-auto max-w-[200px] shadow-md border">
                    <div className="flex items-center justify-between border-b pb-1 mb-2">
                      <span className="font-bold text-xs text-red-700 dark:text-red-400">QRIS</span>
                      <span className="text-[9px] font-bold text-[var(--text-3)]">ID Universal</span>
                    </div>
                    <div className="p-2 bg-gray-50 rounded-lg aspect-square flex items-center justify-center relative">
                      <QrCode className="w-full h-full text-gray-900" />
                    </div>
                    <p className="text-[9px] font-mono text-[var(--text-3)] mt-1">NMID: ID1020049281729</p>
                  </div>

                  <p className="text-xs text-[hsl(var(--text-secondary))]">
                    Scan kode QRIS di atas menggunakan GoPay, DANA, OVO, atau m-Banking Anda.
                  </p>
                </div>
              )}

              {/* Total summary */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-brand-500/10 border border-brand-500/20 text-xs">
                <span className="font-semibold text-[hsl(var(--text-secondary))]">Total Tagihan</span>
                <span className="text-base font-bold text-accent-ink">
                  Rp {Number(paymentData.jumlah).toLocaleString('id-ID')}
                </span>
              </div>

              {/* Confirmation trigger */}
              <button
                type="button"
                onClick={handleConfirmTopUp}
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs shadow-lg transition-all flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Mengonfirmasi Pembayaran...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Saya Sudah Membayar / Konfirmasi Top-Up</span>
                  </>
                )}
              </button>
            </motion.div>
          )}

          {/* STEP 3: Celebratory Success View */}
          {topUpStep === 'success' && (
            <motion.div
              key="step-success"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="py-4 text-center space-y-4"
            >
              <div className="w-16 h-16 rounded-3xl bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-xl ">
                <CheckCircle2 className="w-9 h-9 stroke-[2.5]" />
              </div>

              <div className="space-y-1">
                <h3 className="text-lg font-bold text-[hsl(var(--text-primary))]">
                  Top-Up Berhasil Dikonfirmasi!
                </h3>
                <p className="text-xs text-[hsl(var(--text-secondary))] max-w-xs mx-auto">
                  Saldo sebesar <strong className="text-emerald-700 dark:text-emerald-400">Rp {Number(amount).toLocaleString('id-ID')}</strong> telah masuk ke dompet digital SynapseTick Anda.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border-color))] text-xs font-semibold text-[hsl(var(--text-primary))]">
                Saldo Aktif Sekarang: <strong className="text-accent-ink">Rp {balance.toLocaleString('id-ID')}</strong>
              </div>

              <button
                type="button"
                onClick={resetTopUp}
                className="w-full py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-[#1a0804] font-bold text-xs transition-all shadow-md "
              >
                Kembali ke Dashboard Wallet
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </Modal>
    </div>
  );
}
