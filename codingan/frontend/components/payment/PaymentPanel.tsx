'use client';

import { Loader2 } from 'lucide-react';
import { usePaymentConfig } from '@/lib/payment';
import MidtransPay from './MidtransPay';
import SimulatedPay from './SimulatedPay';

interface Props {
  referenceId: string;
  totalBayar: number;
  onSuccess?: () => void;
}

/** Midtrans asli kalau server sudah diberi kunci, simulasi kalau belum. */
export default function PaymentPanel(props: Props) {
  const { config, failed, retry } = usePaymentConfig();

  if (config?.mode === 'midtrans') return <MidtransPay {...props} config={config} />;
  if (config) return <SimulatedPay {...props} />;

  return (
    <div
      className="rounded-3xl p-8 text-center space-y-3"
      style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)' }}
    >
      {failed ? (
        <>
          <p className="text-sm" style={{ color: 'var(--text-2)' }}>
            Metode pembayaran gagal dimuat. Pastikan server backend menyala.
          </p>
          <button type="button" onClick={retry} className="text-sm font-bold text-accent-ink underline">
            Coba lagi
          </button>
        </>
      ) : (
        <Loader2 className="w-6 h-6 mx-auto animate-spin text-accent-ink" />
      )}
    </div>
  );
}
