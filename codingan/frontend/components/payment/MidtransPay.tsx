'use client';

import { useEffect, useState } from 'react';
import { Loader2, Lock, RefreshCw, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { paymentAPI, walletAPI } from '@/lib/api';
import { confirmPayment, payWithSnap, paymentErrorMessage, PaymentConfig } from '@/lib/payment';

interface Props {
  referenceId: string;
  totalBayar: number;
  config: PaymentConfig;
  onSuccess?: () => void;
}

const rupiah = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;

/** Pembayaran asli: metode (QRIS, e-wallet, VA, kartu) dipilih di popup Midtrans. */
export default function MidtransPay({ referenceId, totalBayar, config, onSuccess }: Props) {
  const [busy, setBusy] = useState<'snap' | 'check' | 'wallet' | null>(null);
  const [balance, setBalance] = useState<number | null>(null);

  useEffect(() => {
    walletAPI
      .getBalance()
      .then((res) => setBalance(Number(res.data.data?.saldo || 0)))
      .catch(() => setBalance(null));
  }, []);

  const run = async (kind: 'snap' | 'check' | 'wallet', action: () => Promise<void>) => {
    setBusy(kind);
    try {
      await action();
    } catch (err) {
      toast.error(paymentErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const done = () => {
    toast.success('Pembayaran berhasil.');
    onSuccess?.();
  };

  const paySnap = () =>
    run('snap', async () => {
      const result = await payWithSnap(referenceId, config);
      if (result === 'success') done();
      else if (result === 'failed') toast.error('Pembayaran gagal atau kedaluwarsa.');
      else if (result === 'pending') toast.info('Menunggu pembayaran. Halaman ini memperbarui otomatis.');
    });

  const check = () =>
    run('check', async () => {
      const status = await confirmPayment(referenceId);
      if (status === 'success') done();
      else if (status === 'failed') toast.error('Pembayaran gagal atau kedaluwarsa.');
      else toast.info('Midtrans belum menerima pembayaran untuk pesanan ini.');
    });

  const payWallet = () =>
    run('wallet', async () => {
      const res = await paymentAPI.mockSuccess(referenceId, 'wallet');
      if (res.data.success) done();
    });

  const walletEnough = balance !== null && balance >= totalBayar;

  return (
    <div
      className="rounded-3xl p-5 space-y-4"
      style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', boxShadow: 'var(--shadow-md)' }}
    >
      <div>
        <h3 className="text-base font-bold" style={{ color: 'var(--text-1)' }}>
          Bayar lewat Midtrans
        </h3>
        <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>
          QRIS, GoPay, ShopeePay, virtual account, atau kartu. Pilih di jendela Midtrans.
        </p>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-xs font-semibold" style={{ color: 'var(--text-3)' }}>Total Bayar</span>
        <span className="text-lg font-bold text-accent-ink">{rupiah(totalBayar)}</span>
      </div>

      <button
        type="button"
        onClick={paySnap}
        disabled={busy !== null}
        className="w-full py-3.5 rounded-xl font-bold text-sm text-[#1a0804] bg-[#ff6f59] hover:bg-[#ee5440] flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-60"
      >
        {busy === 'snap' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
        <span>{busy === 'snap' ? 'Membuka Midtrans...' : `Bayar ${rupiah(totalBayar)}`}</span>
      </button>

      <button
        type="button"
        onClick={check}
        disabled={busy !== null}
        className="w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-60"
        style={{ border: '1px solid var(--glass-border)', color: 'var(--text-2)' }}
      >
        <RefreshCw className={`w-3.5 h-3.5 ${busy === 'check' ? 'animate-spin' : ''}`} />
        Sudah bayar? Cek status
      </button>

      {walletEnough && (
        <button
          type="button"
          onClick={payWallet}
          disabled={busy !== null}
          className="w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 text-accent-ink disabled:opacity-60"
          style={{ border: '1px solid var(--glass-border)' }}
        >
          {busy === 'wallet' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wallet className="w-3.5 h-3.5" />}
          Pakai saldo SynapseTick ({rupiah(balance)})
        </button>
      )}

      {!config.isProduction && (
        <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-3)' }}>
          Midtrans Sandbox, tidak ada uang asli. Untuk menyelesaikan pembayaran gunakan{' '}
          <a
            href="https://simulator.sandbox.midtrans.com"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-accent-ink underline"
          >
            simulator Midtrans
          </a>
          .
        </p>
      )}
    </div>
  );
}
