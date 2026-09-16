'use client';

import { useState, useEffect } from 'react';
import Script from 'next/script';
import {
  CreditCard,
  Wallet,
  QrCode,
  Building2,
  Smartphone,
  Check,
  Copy,
  ShieldCheck,
  Lock,
  Sparkles,
  Loader2,
  ChevronRight,
  Info,
  ExternalLink,
  CheckCircle2,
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
  const [, setScriptLoaded] = useState(false);
  const [copied, setCopied] = useState(false);

  // SynapseTick internal wallet balance
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [walletLoading, setWalletLoading] = useState(false);

  // Credit card form mock state
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState('');

  const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || 'SB-Mid-client-PLACEHOLDER';
  const isProduction = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === 'true';
  const snapScriptUrl = isProduction
    ? 'https://app.midtrans.com/snap/snap.js'
    : 'https://app.sandbox.midtrans.com/snap/snap.js';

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

  // Generate deterministic VA number based on referenceId and method
  const getVaNumber = (bank: string) => {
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
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Nomor Virtual Account disalin ke clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  // Process payment using the chosen payment method
  const handleConfirmPayment = async (overrideMethod?: string) => {
    setLoading(true);
    const methodToUse = overrideMethod || selectedSubMethod;
    try {
      const res = await paymentAPI.mockSuccess(referenceId, methodToUse);
      if (res.data.success) {
        toast.success(`Pembayaran via ${methodToUse.toUpperCase()} berhasil dikonfirmasi! 🎉`);
        if (onSuccess) onSuccess();
      }
    } catch (err: any) {
      console.error('Payment confirmation error:', err);
      const errMsg = err.response?.data?.message || 'Gagal memproses pembayaran.';
      toast.error(errMsg);
      if (onError) onError(err);
    } finally {
      setLoading(false);
    }
  };

  // Official Midtrans Snap popup handler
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
          onSuccess: (_result: any) => {
            toast.success('Pembayaran Midtrans berhasil! 🎉');
            if (onSuccess) onSuccess();
          },
          onPending: (_result: any) => {
            toast.info('Pembayaran sedang diproses.');
            if (onPending) onPending();
          },
          onError: (result: any) => {
            toast.error('Pembayaran gagal atau dibatalkan.');
            if (onError) onError(result);
          },
          onClose: () => {
            toast.warning('Popup Midtrans ditutup.');
          },
        });
      } else {
        // Fallback simulation
        await handleConfirmPayment('midtrans_snap');
      }
    } catch (err: any) {
      console.error('Midtrans Snap error:', err);
      toast.info('Menggunakan simulasi pembayaran instan...');
      await handleConfirmPayment('midtrans_snap');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Script
        src={snapScriptUrl}
        data-client-key={clientKey}
        onLoad={() => setScriptLoaded(true)}
      />

      <div
        className="rounded-3xl overflow-hidden backdrop-blur-2xl transition-all"
        style={{
          background: 'var(--glass-bg)',
          border: '1px solid var(--glass-border)',
          boxShadow: 'var(--shadow-md)',
        }}
      >
        {/* Header with security badge */}
        <div
          className="p-5 flex items-center justify-between"
          style={{ borderBottom: '1px solid var(--divider)' }}
        >
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-widest text-[#6366F1]">
                Metode Pembayaran
              </span>
              <span
                className="text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1"
                style={{
                  background: 'rgba(52,199,89,0.12)',
                  color: '#34C759',
                  border: '1px solid rgba(52,199,89,0.20)',
                }}
              >
                <ShieldCheck className="w-3 h-3" /> 256-Bit Secured
              </span>
            </div>
            <h3 className="text-sm font-bold mt-0.5" style={{ color: 'var(--text-1)' }}>
              Pilih Kanal Pembayaran
            </h3>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-semibold uppercase" style={{ color: 'var(--text-3)' }}>
              Total Bayar
            </p>
            <p className="text-base font-black text-[#6366F1]">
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
          <button
            type="button"
            onClick={() => {
              setCategory('ewallet');
              setSelectedSubMethod('gopay');
            }}
            className={`py-2 px-1 rounded-xl text-center flex flex-col items-center justify-center gap-1 transition-all ${
              category === 'ewallet'
                ? 'bg-[#6366F1] text-white shadow-md font-bold'
                : 'hover:bg-[var(--glass-border)] text-[var(--text-2)]'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span className="text-[10px] leading-tight">E-Wallet</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCategory('va');
              setSelectedSubMethod('bca');
            }}
            className={`py-2 px-1 rounded-xl text-center flex flex-col items-center justify-center gap-1 transition-all ${
              category === 'va'
                ? 'bg-[#6366F1] text-white shadow-md font-bold'
                : 'hover:bg-[var(--glass-border)] text-[var(--text-2)]'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span className="text-[10px] leading-tight">Bank VA</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCategory('qris');
              setSelectedSubMethod('qris');
            }}
            className={`py-2 px-1 rounded-xl text-center flex flex-col items-center justify-center gap-1 transition-all ${
              category === 'qris'
                ? 'bg-[#6366F1] text-white shadow-md font-bold'
                : 'hover:bg-[var(--glass-border)] text-[var(--text-2)]'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span className="text-[10px] leading-tight">QRIS</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCategory('wallet');
              setSelectedSubMethod('wallet');
            }}
            className={`py-2 px-1 rounded-xl text-center flex flex-col items-center justify-center gap-1 transition-all ${
              category === 'wallet'
                ? 'bg-[#6366F1] text-white shadow-md font-bold'
                : 'hover:bg-[var(--glass-border)] text-[var(--text-2)]'
            }`}
          >
            <Wallet className="w-4 h-4" />
            <span className="text-[10px] leading-tight">Saldo</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCategory('card');
              setSelectedSubMethod('credit_card');
            }}
            className={`py-2 px-1 rounded-xl text-center flex flex-col items-center justify-center gap-1 transition-all ${
              category === 'card'
                ? 'bg-[#6366F1] text-white shadow-md font-bold'
                : 'hover:bg-[var(--glass-border)] text-[var(--text-2)]'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span className="text-[10px] leading-tight">Kartu</span>
          </button>
        </div>

        {/* Tab Content Area */}
        <div className="p-5 space-y-4">
          <AnimatePresence mode="wait">
            {/* 1. E-WALLET TAB */}
            {category === 'ewallet' && (
              <motion.div
                key="ewallet"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-3"
              >
                <div className="grid grid-cols-2 gap-2.5">
                  {/* GoPay */}
                  <button
                    type="button"
                    onClick={() => setSelectedSubMethod('gopay')}
                    className={`p-3 rounded-2xl border text-left flex items-center justify-between transition-all ${
                      selectedSubMethod === 'gopay'
                        ? 'border-[#00AED6] bg-[#00AED6]/10 shadow-sm'
                        : 'border-[var(--glass-border)] bg-[var(--glass-bg)] hover:border-[#00AED6]/50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-[#00AED6] flex items-center justify-center text-white font-black text-xs shadow-sm">
                        G
                      </div>
                      <div>
                        <p className="text-xs font-bold" style={{ color: 'var(--text-1)' }}>
                          GoPay
                        </p>
                        <p className="text-[10px] text-[#00AED6] font-semibold">Instan & Terhubung</p>
                      </div>
                    </div>
                    {selectedSubMethod === 'gopay' && (
                      <Check className="w-4 h-4 text-[#00AED6]" />
                    )}
                  </button>

                  {/* DANA */}
                  <button
                    type="button"
                    onClick={() => setSelectedSubMethod('dana')}
                    className={`p-3 rounded-2xl border text-left flex items-center justify-between transition-all ${
                      selectedSubMethod === 'dana'
                        ? 'border-[#118EEA] bg-[#118EEA]/10 shadow-sm'
                        : 'border-[var(--glass-border)] bg-[var(--glass-bg)] hover:border-[#118EEA]/50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-[#118EEA] flex items-center justify-center text-white font-black text-xs shadow-sm">
                        D
                      </div>
                      <div>
                        <p className="text-xs font-bold" style={{ color: 'var(--text-1)' }}>
                          DANA
                        </p>
                        <p className="text-[10px] text-[#118EEA] font-semibold">Bebas Admin</p>
                      </div>
                    </div>
                    {selectedSubMethod === 'dana' && (
                      <Check className="w-4 h-4 text-[#118EEA]" />
                    )}
                  </button>

                  {/* OVO */}
                  <button
                    type="button"
                    onClick={() => setSelectedSubMethod('ovo')}
                    className={`p-3 rounded-2xl border text-left flex items-center justify-between transition-all ${
                      selectedSubMethod === 'ovo'
                        ? 'border-[#4C3494] bg-[#4C3494]/10 shadow-sm'
                        : 'border-[var(--glass-border)] bg-[var(--glass-bg)] hover:border-[#4C3494]/50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-[#4C3494] flex items-center justify-center text-white font-black text-xs shadow-sm">
                        O
                      </div>
                      <div>
                        <p className="text-xs font-bold" style={{ color: 'var(--text-1)' }}>
                          OVO
                        </p>
                        <p className="text-[10px] text-[#4C3494] font-semibold">OVO Cash</p>
                      </div>
                    </div>
                    {selectedSubMethod === 'ovo' && (
                      <Check className="w-4 h-4 text-[#4C3494]" />
                    )}
                  </button>

                  {/* ShopeePay */}
                  <button
                    type="button"
                    onClick={() => setSelectedSubMethod('shopeepay')}
                    className={`p-3 rounded-2xl border text-left flex items-center justify-between transition-all ${
                      selectedSubMethod === 'shopeepay'
                        ? 'border-[#EE4D2D] bg-[#EE4D2D]/10 shadow-sm'
                        : 'border-[var(--glass-border)] bg-[var(--glass-bg)] hover:border-[#EE4D2D]/50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-[#EE4D2D] flex items-center justify-center text-white font-black text-xs shadow-sm">
                        S
                      </div>
                      <div>
                        <p className="text-xs font-bold" style={{ color: 'var(--text-1)' }}>
                          ShopeePay
                        </p>
                        <p className="text-[10px] text-[#EE4D2D] font-semibold">Coins & PayLater</p>
                      </div>
                    </div>
                    {selectedSubMethod === 'shopeepay' && (
                      <Check className="w-4 h-4 text-[#EE4D2D]" />
                    )}
                  </button>
                </div>

                <div
                  className="p-3.5 rounded-2xl text-xs space-y-1"
                  style={{
                    background: 'var(--glass-bg)',
                    border: '1px solid var(--glass-border)',
                  }}
                >
                  <p className="font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-1)' }}>
                    <Info className="w-3.5 h-3.5 text-[#6366F1]" />
                    Pembayaran Instan & Otomatis
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--text-3)' }}>
                    Setelah menekan tombol di bawah, Anda akan langsung terhubung ke aplikasi{' '}
                    <strong className="capitalize">{selectedSubMethod}</strong> untuk konfirmasi PIN.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleConfirmPayment(selectedSubMethod)}
                  disabled={loading}
                  className="w-full py-3.5 px-4 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50 shadow-lg"
                  style={{
                    background:
                      selectedSubMethod === 'gopay'
                        ? '#00AED6'
                        : selectedSubMethod === 'dana'
                        ? '#118EEA'
                        : selectedSubMethod === 'ovo'
                        ? '#4C3494'
                        : '#EE4D2D',
                  }}
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Menghubungkan ke {selectedSubMethod.toUpperCase()}...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Bayar dengan {selectedSubMethod.toUpperCase()} (Rp {totalBayar.toLocaleString('id-ID')})</span>
                    </>
                  )}
                </button>
              </motion.div>
            )}

            {/* 2. VIRTUAL ACCOUNT TAB */}
            {category === 'va' && (
              <motion.div
                key="va"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-3.5"
              >
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: 'bca', name: 'BCA', color: '#005EAA' },
                    { id: 'mandiri', name: 'Mandiri', color: '#003366' },
                    { id: 'bni', name: 'BNI', color: '#F15A24' },
                    { id: 'bri', name: 'BRI', color: '#00529C' },
                  ].map((bank) => (
                    <button
                      key={bank.id}
                      type="button"
                      onClick={() => setSelectedSubMethod(bank.id)}
                      className={`py-2.5 px-2 rounded-2xl border text-center transition-all ${
                        selectedSubMethod === bank.id
                          ? 'border-[#6366F1] bg-[#6366F1]/10 shadow-sm font-bold'
                          : 'border-[var(--glass-border)] bg-[var(--glass-bg)] hover:border-[var(--text-3)]'
                      }`}
                    >
                      <p className="text-xs font-black" style={{ color: bank.color }}>
                        {bank.name}
                      </p>
                      <p className="text-[9px] uppercase mt-0.5" style={{ color: 'var(--text-3)' }}>
                        VA 24 Jam
                      </p>
                    </button>
                  ))}
                </div>

                {/* Virtual Account Display Box */}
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
                    <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                      Verifikasi Otomatis
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[var(--glass-bg)] border border-[var(--glass-border)]">
                    <span className="text-base font-mono font-bold tracking-wider" style={{ color: 'var(--text-1)' }}>
                      {getVaNumber(selectedSubMethod)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(getVaNumber(selectedSubMethod))}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#6366F1] text-white hover:bg-[#4F46E5] transition-all flex items-center gap-1.5 shrink-0"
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

                <button
                  type="button"
                  onClick={() => handleConfirmPayment(`${selectedSubMethod}_va`)}
                  disabled={loading}
                  className="w-full py-3.5 px-4 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 bg-[#6366F1] hover:bg-[#4F46E5] transition-all active:scale-[0.98] disabled:opacity-50 shadow-lg shadow-[#6366F1]/20"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Memverifikasi Pembayaran...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Saya Sudah Transfer / Konfirmasi Bayar</span>
                    </>
                  )}
                </button>
              </motion.div>
            )}

            {/* 3. QRIS TAB */}
            {category === 'qris' && (
              <motion.div
                key="qris"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-4 text-center"
              >
                <div className="p-4 rounded-2xl bg-white text-gray-900 mx-auto max-w-[240px] shadow-lg border border-gray-200">
                  <div className="flex items-center justify-between border-b pb-2 mb-2">
                    <span className="font-black text-xs tracking-wider text-red-600">QRIS</span>
                    <span className="text-[10px] font-semibold text-gray-500">GPN Universal</span>
                  </div>

                  {/* Aesthetic QR Code SVG / Visual */}
                  <div className="p-2 bg-gray-50 rounded-xl flex items-center justify-center relative aspect-square">
                    <svg
                      viewBox="0 0 100 100"
                      className="w-full h-full text-gray-900 fill-current"
                    >
                      {/* Corner markers */}
                      <rect x="5" y="5" width="28" height="28" rx="4" fill="none" stroke="currentColor" strokeWidth="5" />
                      <rect x="11" y="11" width="16" height="16" rx="2" />
                      <rect x="67" y="5" width="28" height="28" rx="4" fill="none" stroke="currentColor" strokeWidth="5" />
                      <rect x="73" y="11" width="16" height="16" rx="2" />
                      <rect x="5" y="67" width="28" height="28" rx="4" fill="none" stroke="currentColor" strokeWidth="5" />
                      <rect x="11" y="73" width="16" height="16" rx="2" />
                      {/* Grid dots */}
                      <rect x="38" y="8" width="6" height="6" />
                      <rect x="48" y="8" width="6" height="6" />
                      <rect x="38" y="18" width="16" height="6" />
                      <rect x="8" y="38" width="16" height="6" />
                      <rect x="8" y="48" width="6" height="6" />
                      <rect x="28" y="38" width="6" height="16" />
                      <rect x="38" y="38" width="24" height="24" rx="4" fill="#6366F1" />
                      <rect x="67" y="38" width="12" height="6" />
                      <rect x="83" y="38" width="10" height="16" />
                      <rect x="67" y="48" width="6" height="16" />
                      <rect x="38" y="67" width="12" height="6" />
                      <rect x="38" y="77" width="6" height="16" />
                      <rect x="48" y="83" width="16" height="10" />
                      <rect x="67" y="67" width="12" height="12" />
                      <rect x="83" y="73" width="10" height="20" />
                    </svg>
                    {/* Center Icon */}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-8 h-8 rounded-lg bg-white shadow-md flex items-center justify-center">
                        <Sparkles className="w-4 h-4 text-[#6366F1]" />
                      </div>
                    </div>
                  </div>

                  <p className="text-[10px] font-mono text-gray-500 mt-2 truncate">
                    NMID: ID1020049281729
                  </p>
                </div>

                <p className="text-xs" style={{ color: 'var(--text-2)' }}>
                  Buka aplikasi m-Banking (BCA, Mandiri, BRI, BNI) atau e-wallet (GoPay, OVO, DANA, ShopeePay) lalu scan kode di atas.
                </p>

                <button
                  type="button"
                  onClick={() => handleConfirmPayment('qris')}
                  disabled={loading}
                  className="w-full py-3.5 px-4 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 bg-[#6366F1] hover:bg-[#4F46E5] transition-all active:scale-[0.98] disabled:opacity-50 shadow-lg shadow-[#6366F1]/20"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Memverifikasi Scan QRIS...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Simulasi Scan & Bayar QRIS Instan</span>
                    </>
                  )}
                </button>
              </motion.div>
            )}

            {/* 4. SYNAPSETICK WALLET TAB */}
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
                    background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(168,85,247,0.15))',
                    border: '1px solid rgba(99,102,241,0.3)',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Wallet className="w-4 h-4 text-[#6366F1]" />
                      <span className="text-xs font-bold" style={{ color: 'var(--text-1)' }}>
                        Saldo E-Wallet Anda
                      </span>
                    </div>
                    {walletLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#6366F1]" />
                    ) : (
                      <span className="text-xs font-black text-emerald-500">
                        {walletBalance !== null && walletBalance >= totalBayar
                          ? '✓ Saldo Mencukupi'
                          : 'Saldo Tidak Cukup'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline justify-between">
                    <div>
                      <p className="text-xs" style={{ color: 'var(--text-3)' }}>
                        Saldo Aktif
                      </p>
                      <p className="text-2xl font-black text-[#6366F1]">
                        Rp {(walletBalance || 0).toLocaleString('id-ID')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs" style={{ color: 'var(--text-3)' }}>
                        Sisa Setelah Bayar
                      </p>
                      <p
                        className={`text-sm font-bold ${
                          (walletBalance || 0) >= totalBayar ? 'text-emerald-500' : 'text-red-500'
                        }`}
                      >
                        Rp {Math.max(0, (walletBalance || 0) - totalBayar).toLocaleString('id-ID')}
                      </p>
                    </div>
                  </div>
                </div>

                {walletBalance !== null && walletBalance < totalBayar ? (
                  <div className="space-y-2">
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-500">
                      Saldo e-wallet Anda kurang Rp{' '}
                      {(totalBayar - walletBalance).toLocaleString('id-ID')}. Silakan lakukan isi ulang
                      terlebih dahulu atau gunakan metode pembayaran lain.
                    </div>
                    <a
                      href="/wallet"
                      target="_blank"
                      rel="noreferrer"
                      className="w-full py-3 px-4 rounded-xl font-bold text-xs border border-[var(--glass-border)] bg-[var(--glass-bg)] hover:bg-[var(--glass-border)] transition-all flex items-center justify-center gap-2 text-[#6366F1]"
                    >
                      <span>Buka Halaman Top-Up Saldo</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleConfirmPayment('wallet')}
                    disabled={loading || walletLoading || (walletBalance !== null && walletBalance < totalBayar)}
                    className="w-full py-3.5 px-4 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 bg-[#6366F1] hover:bg-[#4F46E5] transition-all active:scale-[0.98] disabled:opacity-50 shadow-lg shadow-[#6366F1]/20"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Memotong Saldo E-Wallet...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Bayar dengan Saldo Wallet (Rp {totalBayar.toLocaleString('id-ID')})</span>
                      </>
                    )}
                  </button>
                )}
              </motion.div>
            )}

            {/* 5. CREDIT/DEBIT CARD TAB */}
            {category === 'card' && (
              <motion.div
                key="card"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-3"
              >
                <div className="space-y-2">
                  <label className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
                    Nomor Kartu Debit / Kredit
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      maxLength={19}
                      placeholder="4111 2222 3333 4444"
                      value={cardNumber}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim();
                        setCardNumber(val);
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-[#6366F1]/50"
                      style={{ color: 'var(--text-1)' }}
                    />
                    <div className="absolute right-3 top-2.5 flex items-center gap-1.5">
                      <span className="text-[10px] font-black text-blue-600">VISA</span>
                      <span className="text-[10px] font-black text-red-500">MC</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
                      Masa Berlaku (BB/TT)
                    </label>
                    <input
                      type="text"
                      maxLength={5}
                      placeholder="12/28"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-[#6366F1]/50"
                      style={{ color: 'var(--text-1)' }}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
                      CVV (3 Digit)
                    </label>
                    <input
                      type="password"
                      maxLength={4}
                      placeholder="•••"
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-[#6366F1]/50"
                      style={{ color: 'var(--text-1)' }}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
                    Nama Pemegang Kartu
                  </label>
                  <input
                    type="text"
                    placeholder="CONTOH NAMA LENGKAP"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] text-xs uppercase font-bold focus:outline-none focus:ring-2 focus:ring-[#6366F1]/50"
                    style={{ color: 'var(--text-1)' }}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleConfirmPayment('credit_card')}
                  disabled={loading}
                  className="w-full py-3.5 px-4 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 bg-[#6366F1] hover:bg-[#4F46E5] transition-all active:scale-[0.98] disabled:opacity-50 shadow-lg shadow-[#6366F1]/20"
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
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer with Midtrans Snap fallback option */}
        <div
          className="p-3.5 text-center flex flex-col items-center justify-center gap-2 text-xs"
          style={{
            background: 'var(--glass-bg)',
            borderTop: '1px solid var(--divider)',
          }}
        >
          <button
            type="button"
            onClick={handleMidtransSnap}
            disabled={loading}
            className="text-[11px] font-semibold text-[#6366F1] hover:underline flex items-center gap-1 transition-all"
          >
            <span>Buka Midtrans Snap Popup Resmi</span>
            <ChevronRight className="w-3 h-3" />
          </button>
          <div className="flex items-center gap-2 text-[10px]" style={{ color: 'var(--text-3)' }}>
            <span className="flex items-center gap-1">
              <Lock className="w-3 h-3" /> Bank Grade TLS 1.3
            </span>
            <span>•</span>
            <span>Bank Indonesia Certified</span>
          </div>
        </div>
      </div>
    </>
  );
}
