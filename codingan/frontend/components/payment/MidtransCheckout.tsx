'use client';

import { useState, useEffect } from 'react';
import Script from 'next/script';
import { QRCodeSVG } from 'qrcode.react';
import {
  CreditCard,
  Wallet,
  QrCode,
  Building2,
  Smartphone,
  Check,
  Copy,
  Loader2,
  ChevronRight,
  Info,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Lock,
} from 'lucide-react';
import { paymentAPI, walletAPI } from '@/lib/api';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';

interface MidtransCheckoutProps {
  referenceId: string;
  totalBayar: number;
  onSuccess?: () => void;
  onPending?: () => void;
  onError?: (err: any) => void;
}

declare global {
  interface Window {
    snap: any;
  }
}

type PaymentCategory = 'ewallet' | 'qris' | 'va' | 'wallet' | 'card';

const E_WALLETS = [
  { id: 'gopay', name: 'GoPay', color: '#00AED6', letter: 'G' },
  { id: 'dana', name: 'DANA', color: '#118EEA', letter: 'D' },
  { id: 'ovo', name: 'OVO', color: '#4C3494', letter: 'O' },
  { id: 'shopeepay', name: 'ShopeePay', color: '#EE4D2D', letter: 'S' },
];

const BANKS = [
  { id: 'bca', name: 'BCA', color: '#005EAA' },
  { id: 'mandiri', name: 'Mandiri', color: '#003366' },
  { id: 'bni', name: 'BNI', color: '#F15A24' },
  { id: 'bri', name: 'BRI', color: '#00529C' },
];

type SimStep = 'idle' | 'authorize' | 'processing';

export default function MidtransCheckout({
  referenceId,
  totalBayar,
  onSuccess,
  onPending,
  onError,
}: MidtransCheckoutProps) {
  const [category, setCategory] = useState<PaymentCategory>('ewallet');
  const [selectedSubMethod, setSelectedSubMethod] = useState<string>('gopay');
  const [loading, setLoading] = useState(false);
  const [snapToken, setSnapToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Simulated-flow step state (demo mode only)
  const [simStep, setSimStep] = useState<SimStep>('idle');
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState(false);

  // SynapseTick internal wallet balance
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [walletLoading, setWalletLoading] = useState(false);

  const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || '';
  const isProduction = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === 'true';
  const snapScriptUrl = isProduction
    ? 'https://app.midtrans.com/snap/snap.js'
    : 'https://app.sandbox.midtrans.com/snap/snap.js';

  // Detect whether real Midtrans credentials are configured.
  // When the client key is still the placeholder, we run an honest,
  // clearly-labelled simulation instead of pretending to charge a card.
  // Bawaan: simulasi. Snap asli butuh webhook publik (tidak sampai ke localhost), jadi harus diaktifkan
  // sengaja dengan NEXT_PUBLIC_PAYMENT_MODE=midtrans.
  const [snapFailed, setSnapFailed] = useState(false);
  const isDemoMode =
    process.env.NEXT_PUBLIC_PAYMENT_MODE !== 'midtrans' || snapFailed || !/^(SB-)?Mid-client-(?!x+$|PLACEHOLDER|YOUR)[\w-]{8,}$/i.test(clientKey || '');

  // Fetch wallet balance when wallet category is opened
  useEffect(() => {
    if (category === 'wallet' && walletBalance === null) {
      setWalletLoading(true);
      walletAPI
        .getBalance()
        .then((res) => {
          setWalletBalance(Number(res.data.data?.saldo || 0));
        })
        .catch(() => {
          setWalletBalance(0);
        })
        .finally(() => {
          setWalletLoading(false);
        });
    }
  }, [category, walletBalance]);

  // Reset simulation state whenever the payment method changes
  useEffect(() => {
    setSimStep('idle');
    setPin('');
    setPinError(false);
  }, [category, selectedSubMethod]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Nomor Virtual Account disalin.');
    setTimeout(() => setCopied(false), 2000);
  };

  // ── Real Midtrans Snap popup (production path) ──
  const handleMidtransSnap = async () => {
    setLoading(true);
    try {
      let token = snapToken;
      if (!token) {
        const res = await paymentAPI.createSnap(referenceId);
        token = res.data.data.snapToken;
        setSnapToken(token);
      }

      if (window.snap && token) {
        window.snap.pay(token, {
          onSuccess: () => {
            toast.success('Pembayaran berhasil.');
            if (onSuccess) onSuccess();
          },
          onPending: () => {
            toast.info('Pembayaran sedang diproses.');
            if (onPending) onPending();
          },
          onError: (result: any) => {
            toast.error('Pembayaran gagal atau dibatalkan.');
            if (onError) onError(result);
          },
          onClose: () => {
            toast.info('Popup pembayaran ditutup.');
          },
        });
      } else {
        throw new Error('Snap tidak tersedia');
      }
    } catch (err: any) {
      console.error('Midtrans Snap error:', err);
      if (process.env.NODE_ENV !== 'production') {
        setSnapFailed(true);
        toast.info('Midtrans tidak bisa dihubungi, beralih ke mode simulasi. Tekan bayar sekali lagi.');
      } else {
        toast.error('Gagal membuka halaman pembayaran Midtrans.');
      }
      if (onError) onError(err);
    } finally {
      setLoading(false);
    }
  };

  // ── Confirm the (simulated) payment with the backend ──
  const confirmPayment = async (method: string) => {
    setLoading(true);
    setSimStep('processing');
    try {
      // Small delay so the "processing" state is perceptible & realistic
      await new Promise((r) => setTimeout(r, 900));
      const res = await paymentAPI.mockSuccess(referenceId, method);
      if (res.data.success) {
        toast.success('Pembayaran berhasil dikonfirmasi.');
        if (onSuccess) onSuccess();
      }
    } catch (err: any) {
      console.error('Payment confirmation error:', err);
      const errMsg = err.response?.data?.message || 'Gagal memproses pembayaran.';
      toast.error(errMsg);
      setSimStep('idle');
      if (onError) onError(err);
    } finally {
      setLoading(false);
    }
  };

  // Route the primary action: real Snap in production, honest simulation in demo
  const handlePay = (method: string) => {
    if (!isDemoMode) {
      handleMidtransSnap();
    } else {
      // Enter the method-specific simulation step
      if (category === 'wallet') {
        confirmPayment('wallet');
      } else if (category === 'va' || category === 'qris') {
        setSimStep('processing');
        confirmPayment(method);
      } else {
        // e-wallet & card show an authorization step first
        setSimStep('authorize');
      }
    }
  };

  const walletEnough = walletBalance !== null && walletBalance >= totalBayar;

  return (
    <>
      {!isDemoMode && (
        <Script
          src={snapScriptUrl}
          data-client-key={clientKey}
          onLoad={() => {}}
        />
      )}

      <div
        className="rounded-3xl overflow-hidden"
        style={{
          background: 'var(--glass-bg)',
          border: '1px solid var(--glass-border)',
          boxShadow: 'var(--shadow-md)',
        }}
      >
        {/* Header */}
        <div
          className="p-5 flex items-center justify-between gap-3 flex-wrap"
          style={{ borderBottom: '1px solid var(--divider)' }}
        >
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-accent-ink">
                Metode Pembayaran
              </span>
              {isDemoMode && (
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md"
                  style={{
                    background: 'rgba(255,159,10,0.14)',
                    color: '#b45309',
                    border: '1px solid rgba(255,159,10,0.28)',
                  }}
                >
                  Mode Simulasi
                </span>
              )}
              {!isDemoMode && (
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1"
                  style={{
                    background: 'rgba(52,199,89,0.12)',
                    color: '#059669',
                    border: '1px solid rgba(52,199,89,0.20)',
                  }}
                >
                  <Lock className="w-3 h-3" /> Terenkripsi
                </span>
              )}
            </div>
            <h3 className="text-sm font-bold mt-0.5" style={{ color: 'var(--text-1)' }}>
              Pilih Kanal Pembayaran
            </h3>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-semibold " style={{ color: 'var(--text-3)' }}>
              Total Bayar
            </p>
            <p className="text-base font-bold text-accent-ink">
              Rp {totalBayar.toLocaleString('id-ID')}
            </p>
          </div>
        </div>

        {/* Category Navigation Pills */}
        <div
          className="p-2 grid grid-cols-5 gap-1.5"
          style={{
            background: 'var(--glass-bg)',
            borderBottom: '1px solid var(--divider)',
          }}
        >
          {(
            [
              { id: 'ewallet', label: 'E-Wallet', Icon: Smartphone },
              { id: 'va', label: 'Bank VA', Icon: Building2 },
              { id: 'qris', label: 'QRIS', Icon: QrCode },
              { id: 'wallet', label: 'Saldo', Icon: Wallet },
              { id: 'card', label: 'Kartu', Icon: CreditCard },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setCategory(id);
                if (id === 'ewallet') setSelectedSubMethod('gopay');
                if (id === 'va') setSelectedSubMethod('bca');
                if (id === 'qris') setSelectedSubMethod('qris');
                if (id === 'wallet') setSelectedSubMethod('wallet');
                if (id === 'card') setSelectedSubMethod('credit_card');
              }}
              className={`py-2 px-1 rounded-xl text-center flex flex-col items-center justify-center gap-1 transition-all ${
                category === id
                  ? 'bg-[#ff6f59] text-[#1a0804] shadow-md font-bold'
                  : 'hover:bg-[var(--glass-border)] text-[var(--text-2)]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] leading-tight">{label}</span>
            </button>
          ))}
        </div>

        {/* Tab Content Area */}
        <div className="p-5">
          <AnimatePresence mode="wait">
            {/* ── 1. E-WALLET ── */}
            {category === 'ewallet' && (
              <motion.div
                key="ewallet"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-3"
              >
                {simStep === 'authorize' ? (
                  <EwalletAuthorize
                    wallet={E_WALLETS.find((w) => w.id === selectedSubMethod) || E_WALLETS[0]}
                    totalBayar={totalBayar}
                    pin={pin}
                    setPin={setPin}
                    pinError={pinError}
                    setPinError={setPinError}
                    loading={loading}
                    onCancel={() => setSimStep('idle')}
                    onConfirm={() => confirmPayment(selectedSubMethod)}
                  />
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-2.5">
                      {E_WALLETS.map((w) => (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => setSelectedSubMethod(w.id)}
                          className={`p-3 rounded-2xl border text-left flex items-center justify-between transition-all ${
                            selectedSubMethod === w.id
                              ? 'shadow-sm font-bold'
                              : 'border-[var(--glass-border)] bg-[var(--glass-bg)] hover:opacity-80'
                          }`}
                          style={
                            selectedSubMethod === w.id
                              ? { borderColor: w.color, background: `${w.color}14` }
                              : {}
                          }
                        >
                          <div className="flex items-center gap-2.5">
                            <div
                              className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-bold text-xs shadow-sm"
                              style={{ background: w.color }}
                            >
                              {w.letter}
                            </div>
                            <div>
                              <p className="text-xs font-bold" style={{ color: 'var(--text-1)' }}>
                                {w.name}
                              </p>
                            </div>
                          </div>
                          {selectedSubMethod === w.id && <Check className="w-4 h-4" style={{ color: w.color }} />}
                        </button>
                      ))}
                    </div>

                    <div
                      className="p-3.5 rounded-2xl text-xs space-y-1"
                      style={{
                        background: 'var(--glass-bg)',
                        border: '1px solid var(--glass-border)',
                      }}
                    >
                      <p className="font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-1)' }}>
                        <Info className="w-3.5 h-3.5 text-accent-ink" />
                        Cara kerja
                      </p>
                      <p className="text-[11px]" style={{ color: 'var(--text-3)' }}>
                        {isDemoMode
                          ? 'Pada mode simulasi, Anda akan diminta konfirmasi PIN layaknya aplikasi e-wallet asli. Tidak ada dana nyata yang ditarik.'
                          : `Anda akan diarahkan ke aplikasi ${selectedSubMethod} untuk konfirmasi PIN.`}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handlePay(selectedSubMethod)}
                      disabled={loading}
                      className="w-full py-3.5 px-4 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50 shadow-lg"
                      style={{ background: (E_WALLETS.find((w) => w.id === selectedSubMethod) || E_WALLETS[0]).color }}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Memproses...</span>
                        </>
                      ) : (
                        <span>
                          Bayar dengan {(E_WALLETS.find((w) => w.id === selectedSubMethod) || E_WALLETS[0]).name} (Rp{' '}
                          {totalBayar.toLocaleString('id-ID')})
                        </span>
                      )}
                    </button>
                  </>
                )}
              </motion.div>
            )}

            {/* ── 2. VIRTUAL ACCOUNT ── */}
            {category === 'va' && (
              <motion.div
                key="va"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-3.5"
              >
                <div className="grid grid-cols-4 gap-2">
                  {BANKS.map((bank) => (
                    <button
                      key={bank.id}
                      type="button"
                      onClick={() => setSelectedSubMethod(bank.id)}
                      className={`py-2.5 px-2 rounded-2xl border text-center transition-all ${
                        selectedSubMethod === bank.id
                          ? 'border-[#ff6f59] bg-[#ff6f59]/10 shadow-sm font-bold'
                          : 'border-[var(--glass-border)] bg-[var(--glass-bg)] hover:border-[var(--text-3)]'
                      }`}
                    >
                      <p className="text-xs font-bold" style={{ color: bank.color }}>
                        {bank.name}
                      </p>
                      <p className="text-[9px] mt-0.5" style={{ color: 'var(--text-3)' }}>
                        VA 24 Jam
                      </p>
                    </button>
                  ))}
                </div>

                {isDemoMode ? (
                  <div
                    className="p-4 rounded-2xl space-y-2.5"
                    style={{
                      background: 'var(--glass-bg)',
                      border: '1px solid var(--glass-border)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold" style={{ color: 'var(--text-3)' }}>
                        Nomor Virtual Account {selectedSubMethod.toUpperCase()}
                      </span>
                      <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-md">
                        Contoh (Simulasi)
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[var(--glass-bg)] border border-[var(--glass-border)]">
                      <span className="text-base font-mono font-bold " style={{ color: 'var(--text-1)' }}>
                        {getDemoVaNumber(referenceId, selectedSubMethod)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(getDemoVaNumber(referenceId, selectedSubMethod))}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#ff6f59] text-[#1a0804] hover:bg-[#ee5440] transition-all flex items-center gap-1.5 shrink-0"
                      >
                        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copied ? 'Disalin' : 'Salin'}</span>
                      </button>
                    </div>

                    <div className="text-[11px] space-y-1 pt-1" style={{ color: 'var(--text-3)' }}>
                      <p>• Buka m-Banking atau ATM {selectedSubMethod.toUpperCase()} Anda</p>
                      <p>• Pilih menu <strong>Transfer &gt; Virtual Account</strong></p>
                      <p>• Masukkan nomor VA di atas dan konfirmasi pembayaran</p>
                    </div>
                  </div>
                ) : (
                  <div
                    className="p-4 rounded-2xl text-xs space-y-1"
                    style={{
                      background: 'var(--glass-bg)',
                      border: '1px solid var(--glass-border)',
                    }}
                  >
                    <p className="font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-1)' }}>
                      <Info className="w-3.5 h-3.5 text-accent-ink" />
                      Instruksi
                    </p>
                    <p className="text-[11px]" style={{ color: 'var(--text-3)' }}>
                      Nomor Virtual Account {selectedSubMethod.toUpperCase()} akan diterbitkan oleh Midtrans setelah
                      Anda menekan tombol di bawah.
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handlePay(`${selectedSubMethod}_va`)}
                  disabled={loading}
                  className="w-full py-3.5 px-4 rounded-xl font-bold text-sm text-[#1a0804] flex items-center justify-center gap-2 bg-[#ff6f59] hover:bg-[#ee5440] transition-all active:scale-[0.98] disabled:opacity-50 shadow-lg /20"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Memverifikasi Pembayaran...</span>
                    </>
                  ) : isDemoMode ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Saya Sudah Transfer / Konfirmasi Bayar</span>
                    </>
                  ) : (
                    <>
                      <span>Buat Virtual Account</span>
                    </>
                  )}
                </button>
              </motion.div>
            )}

            {/* ── 3. QRIS ── */}
            {category === 'qris' && (
              <motion.div
                key="qris"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-4 text-center"
              >
                {simStep === 'processing' ? (
                  <div className="py-8 text-center space-y-3">
                    <Loader2 className="w-10 h-10 text-accent-ink animate-spin mx-auto" />
                    <p className="text-sm font-bold" style={{ color: 'var(--text-1)' }}>
                      Memverifikasi pembayaran QRIS...
                    </p>
                    <p className="text-[11px]" style={{ color: 'var(--text-3)' }}>
                      Tunggu sebentar, kami memastikan pembayaran Anda diterima.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="p-4 rounded-2xl bg-white text-gray-900 mx-auto max-w-[220px] shadow-md border border-gray-200">
                      <div className="flex items-center justify-between border-b border-gray-100 pb-2 mb-2">
                        <span className="font-bold text-xs text-red-700 dark:text-red-400">QRIS</span>
                        <span className="text-[10px] font-semibold text-[var(--text-3)]">GPN Universal</span>
                      </div>

                      {/* Real, scannable QR code */}
                      <div className="p-2 bg-gray-50 rounded-xl flex items-center justify-center">
                        <QRCodeSVG
                          value={`SYNAPSETICK: Payment ${referenceId} Rp ${totalBayar}`}
                          size={168}
                          level="M"
                          includeMargin={false}
                        />
                      </div>

                      <p className="text-[10px] font-mono text-[var(--text-3)] mt-2 truncate">
                        Ref: {referenceId}
                      </p>
                    </div>

                    <p className="text-xs max-w-sm mx-auto" style={{ color: 'var(--text-2)' }}>
                      Buka aplikasi m-Banking (BCA, Mandiri, BRI, BNI) atau e-wallet (GoPay, OVO, DANA, ShopeePay)
                      lalu scan kode di atas.
                    </p>

                    <button
                      type="button"
                      onClick={() => handlePay('qris')}
                      disabled={loading}
                      className="w-full py-3.5 px-4 rounded-xl font-bold text-sm text-[#1a0804] flex items-center justify-center gap-2 bg-[#ff6f59] hover:bg-[#ee5440] transition-all active:scale-[0.98] disabled:opacity-50 shadow-lg /20"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Memverifikasi...</span>
                        </>
                      ) : (
                        <span>Sudah Scan & Bayar</span>
                      )}
                    </button>
                  </>
                )}
              </motion.div>
            )}

            {/* ── 4. SYNAPSETICK WALLET ── */}
            {category === 'wallet' && (
              <motion.div
                key="wallet"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-4"
              >
                <div
                  className="p-4 rounded-2xl space-y-3"
                  style={{
                    background: 'linear-gradient(135deg, rgba(255, 111, 89,0.12), rgba(168,85,247,0.12))',
                    border: '1px solid rgba(255, 111, 89,0.25)',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Wallet className="w-4 h-4 text-accent-ink" />
                      <span className="text-xs font-bold" style={{ color: 'var(--text-1)' }}>
                        Saldo E-Wallet Anda
                      </span>
                    </div>
                    {walletLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin text-accent-ink" />
                    ) : (
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        {walletEnough ? 'Saldo Mencukupi' : 'Saldo Tidak Cukup'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline justify-between">
                    <div>
                      <p className="text-xs" style={{ color: 'var(--text-3)' }}>
                        Saldo Aktif
                      </p>
                      <p className="text-2xl font-bold text-accent-ink">
                        Rp {(walletBalance || 0).toLocaleString('id-ID')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs" style={{ color: 'var(--text-3)' }}>
                        Sisa Setelah Bayar
                      </p>
                      <p
                        className={`text-sm font-bold ${
                          walletEnough ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        Rp {Math.max(0, (walletBalance || 0) - totalBayar).toLocaleString('id-ID')}
                      </p>
                    </div>
                  </div>
                </div>

                {walletBalance !== null && !walletEnough ? (
                  <div className="space-y-2">
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700">
                      Saldo e-wallet Anda kurang Rp{' '}
                      {(totalBayar - (walletBalance || 0)).toLocaleString('id-ID')}. Silakan isi ulang terlebih
                      dahulu atau gunakan metode pembayaran lain.
                    </div>
                    <a
                      href="/wallet"
                      className="w-full py-3 px-4 rounded-xl font-bold text-xs border border-[var(--glass-border)] bg-[var(--glass-bg)] hover:bg-[var(--glass-border)] transition-all flex items-center justify-center gap-2 text-accent-ink"
                    >
                      <span>Buka Halaman Top-Up Saldo</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handlePay('wallet')}
                    disabled={loading || walletLoading || (walletBalance !== null && !walletEnough)}
                    className="w-full py-3.5 px-4 rounded-xl font-bold text-sm text-[#1a0804] flex items-center justify-center gap-2 bg-[#ff6f59] hover:bg-[#ee5440] transition-all active:scale-[0.98] disabled:opacity-50 shadow-lg /20"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Memotong Saldo E-Wallet...</span>
                      </>
                    ) : (
                      <span>Bayar dengan Saldo Wallet (Rp {totalBayar.toLocaleString('id-ID')})</span>
                    )}
                  </button>
                )}
              </motion.div>
            )}

            {/* ── 5. CREDIT/DEBIT CARD ── */}
            {category === 'card' && (
              <motion.div
                key="card"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-3"
              >
                {simStep === 'authorize' ? (
                  <CardAuthorize
                    totalBayar={totalBayar}
                    loading={loading}
                    onCancel={() => setSimStep('idle')}
                    onConfirm={() => confirmPayment('credit_card')}
                  />
                ) : (
                  <>
                    <div
                      className="p-4 rounded-2xl text-xs space-y-1.5"
                      style={{
                        background: 'var(--glass-bg)',
                        border: '1px solid var(--glass-border)',
                      }}
                    >
                      <p className="font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-1)' }}>
                        <Lock className="w-3.5 h-3.5 text-accent-ink" />
                        Pembayaran Kartu yang Aman
                      </p>
                      <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-3)' }}>
                        {isDemoMode
                          ? 'Pada mode simulasi, otorisasi kartu disimulasikan. SynapseTick tidak pernah menyimpan nomor kartu atau CVV Anda.'
                          : 'Anda akan diarahkan ke halaman pembayaran Midtrans yang aman (PCI-DSS) untuk memasukkan data kartu. SynapseTick tidak menyimpan data kartu Anda.'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handlePay('credit_card')}
                      disabled={loading}
                      className="w-full py-3.5 px-4 rounded-xl font-bold text-sm text-[#1a0804] flex items-center justify-center gap-2 bg-[#ff6f59] hover:bg-[#ee5440] transition-all active:scale-[0.98] disabled:opacity-50 shadow-lg /20"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Mengotorisasi Kartu...</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span>Otorisasi Pembayaran Kartu (Rp {totalBayar.toLocaleString('id-ID')})</span>
                        </>
                      )}
                    </button>

                    {!isDemoMode && (
                      <button
                        type="button"
                        onClick={handleMidtransSnap}
                        disabled={loading}
                        className="w-full py-2.5 text-[11px] font-semibold text-accent-ink hover:underline flex items-center justify-center gap-1"
                      >
                        <span>Buka Midtrans Snap Popup</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    )}
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div
          className="p-3.5 text-center text-[10px]"
          style={{
            background: 'var(--glass-bg)',
            borderTop: '1px solid var(--divider)',
            color: 'var(--text-3)',
          }}
        >
          {isDemoMode ? (
            <span>
              Mode Simulasi — untuk pengalaman pembayaran sesungguhnya, konfigurasi kunci Midtrans di{' '}
              <code className="font-mono">.env.local</code>.
            </span>
          ) : (
            <span>Pembayaran diproses secara aman oleh Midtrans.</span>
          )}
        </div>
      </div>
    </>
  );
}

/* ── E-Wallet PIN authorization sheet (demo) ── */
function EwalletAuthorize({
  wallet,
  totalBayar,
  pin,
  setPin,
  pinError,
  setPinError,
  loading,
  onCancel,
  onConfirm,
}: {
  wallet: { id: string; name: string; color: string };
  totalBayar: number;
  pin: string;
  setPin: (v: string) => void;
  pinError: boolean;
  setPinError: (v: boolean) => void;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const handlePinChange = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 6);
    setPin(digits);
    setPinError(false);
  };

  const handleConfirm = () => {
    if (pin.length < 6) {
      setPinError(true);
      return;
    }
    onConfirm();
  };

  return (
    <div
      className="p-4 rounded-2xl space-y-4"
      style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)' }}
    >
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-2)] hover:text-[var(--text-1)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Ganti Metode
        </button>
        <div className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center text-white font-bold text-[10px]"
            style={{ background: wallet.color }}
          >
            {wallet.name.charAt(0)}
          </div>
          <span className="text-xs font-bold" style={{ color: 'var(--text-1)' }}>
            {wallet.name}
          </span>
        </div>
      </div>

      <div className="text-center space-y-1">
        <p className="text-[11px] " style={{ color: 'var(--text-3)' }}>
          Konfirmasi Pembayaran
        </p>
        <p className="text-2xl font-bold" style={{ color: 'var(--text-1)' }}>
          Rp {totalBayar.toLocaleString('id-ID')}
        </p>
        <p className="text-[11px]" style={{ color: 'var(--text-2)' }}>
          Masukkan PIN {wallet.name} Anda
        </p>
      </div>

      <div className="flex justify-center gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="w-10 h-12 rounded-xl flex items-center justify-center border transition-all"
            style={{
              borderColor: pinError ? '#ef4444' : pin.length > i ? wallet.color : 'var(--glass-border)',
              background: pin.length > i ? `${wallet.color}10` : 'transparent',
            }}
          >
            {pin.length > i && <span className="w-2 h-2 rounded-full" style={{ background: wallet.color }} />}
          </div>
        ))}
      </div>
      {pinError && (
        <p className="text-center text-[11px] text-red-700 dark:text-red-400 flex items-center justify-center gap-1">
          <AlertCircle className="w-3.5 h-3.5" /> PIN minimal 6 digit
        </p>
      )}

      {/* PIN pad */}
      <div className="grid grid-cols-3 gap-2 max-w-[220px] mx-auto">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k, i) =>
          k === '' ? (
            <div key={i} />
          ) : k === 'del' ? (
            <button
              key={i}
              type="button"
              onClick={() => handlePinChange(pin.slice(0, -1))}
              className="py-2.5 rounded-xl border border-[var(--glass-border)] text-xs font-bold text-[var(--text-2)] hover:bg-[var(--glass-border)]"
            >
              Hapus
            </button>
          ) : (
            <button
              key={i}
              type="button"
              onClick={() => handlePinChange(pin + k)}
              className="py-2.5 rounded-xl border border-[var(--glass-border)] text-sm font-bold text-[var(--text-1)] hover:bg-[var(--glass-border)]"
            >
              {k}
            </button>
          )
        )}
      </div>

      <button
        type="button"
        onClick={handleConfirm}
        disabled={loading}
        className="w-full py-3 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50 shadow-lg"
        style={{ background: wallet.color }}
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Memproses...</span>
          </>
        ) : (
          <span>Konfirmasi Bayar</span>
        )}
      </button>
    </div>
  );
}

/* ── Card authorization sheet (demo) ── */
function CardAuthorize({
  totalBayar,
  loading,
  onCancel,
  onConfirm,
}: {
  totalBayar: number;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const [cardLast4, setCardLast4] = useState('');

  return (
    <div
      className="p-4 rounded-2xl space-y-4"
      style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)' }}
    >
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-2)] hover:text-[var(--text-1)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Ganti Metode
        </button>
        <div className="flex items-center gap-1.5 text-[10px] font-bold">
          <span className="text-blue-600">VISA</span>
          <span className="text-[var(--text-3)]">•</span>
          <span className="text-red-700 dark:text-red-400">Mastercard</span>
        </div>
      </div>

      <div className="text-center space-y-1">
        <p className="text-[11px] " style={{ color: 'var(--text-3)' }}>
          Otorisasi Bank
        </p>
        <p className="text-2xl font-bold" style={{ color: 'var(--text-1)' }}>
          Rp {totalBayar.toLocaleString('id-ID')}
        </p>
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-bold " style={{ color: 'var(--text-3)' }}>
          4 Digit Terakhir Kartu
        </label>
        <input
          type="text"
          inputMode="numeric"
          maxLength={4}
          placeholder="4444"
          value={cardLast4}
          onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
          className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-[#ff6f59]/50"
          style={{ color: 'var(--text-1)' }}
        />
        <p className="text-[10px]" style={{ color: 'var(--text-3)' }}>
          Simulasi — hanya 4 digit terakhir, nomor lengkap & CVV tidak pernah dikumpulkan.
        </p>
      </div>

      <button
        type="button"
        onClick={onConfirm}
        disabled={loading || cardLast4.length !== 4}
        className="w-full py-3 rounded-xl font-bold text-sm text-[#1a0804] flex items-center justify-center gap-2 bg-[#ff6f59] hover:bg-[#ee5440] transition-all active:scale-[0.98] disabled:opacity-50 shadow-lg /20"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Mengotorisasi...</span>
          </>
        ) : (
          <>
            <Lock className="w-3.5 h-3.5" />
            <span>Otorisasi Pembayaran</span>
          </>
        )}
      </button>
    </div>
  );
}

/* ── Deterministic demo VA number (clearly labelled as example) ── */
function getDemoVaNumber(referenceId: string, bank: string): string {
  const seed = referenceId.replace(/\D/g, '').padEnd(8, '458921');
  switch (bank) {
    case 'bca':
      return `88012${seed.slice(-8)}`;
    case 'mandiri':
      return `89022${seed.slice(-8)}`;
    case 'bni':
      return `98812${seed.slice(-8)}`;
    case 'bri':
      return `12800${seed.slice(-8)}`;
    default:
      return `77700${seed.slice(-8)}`;
  }
}
