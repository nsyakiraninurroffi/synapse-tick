'use client';

import { useCallback, useEffect, useState } from 'react';
import { paymentAPI } from './api';

export type PaymentConfig = {
  mode: 'midtrans' | 'simulasi';
  clientKey: string | null;
  isProduction: boolean;
};

export type PayResult = 'success' | 'pending' | 'failed' | 'closed';

declare global {
  interface Window {
    snap?: any;
  }
}

/** Mode pembayaran ditentukan server (dari backend/.env), jadi web tidak perlu kunci sendiri. */
export function usePaymentConfig() {
  const [config, setConfig] = useState<PaymentConfig | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    paymentAPI
      .config()
      .then((res) => setConfig(res.data.data))
      .catch(() => setFailed(true));
  }, []);

  useEffect(load, [load]);

  return { config, failed, retry: load };
}

const snapScript = (isProduction: boolean) =>
  isProduction ? 'https://app.midtrans.com/snap/snap.js' : 'https://app.sandbox.midtrans.com/snap/snap.js';

function loadSnap({ clientKey, isProduction }: PaymentConfig): Promise<void> {
  if (window.snap) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      script.remove();
      reject(new Error('Popup Midtrans tidak bisa dimuat. Periksa internet atau matikan pemblokir iklan.'));
    };
    script.src = snapScript(isProduction);
    script.setAttribute('data-client-key', clientKey || '');
    script.onload = () => (window.snap ? resolve() : fail());
    script.onerror = fail;
    document.body.appendChild(script);
  });
}

/** Tanya server, yang bertanya ke Midtrans, sampai statusnya pasti atau jatah coba habis. */
export async function confirmPayment(referenceId: string, tries = 1): Promise<'success' | 'failed' | 'pending'> {
  for (let attempt = 1; ; attempt++) {
    const res = await paymentAPI.verify(referenceId);
    const { status } = res.data.data;
    if (status !== 'pending') return status === 'success' ? 'success' : 'failed';
    if (attempt >= tries) return 'pending';
    await new Promise((r) => setTimeout(r, 1500));
  }
}

/** Buka popup Snap untuk pesanan atau tagihan yang sudah dibuat, lalu pastikan hasilnya. */
export async function payWithSnap(referenceId: string, config: PaymentConfig, snapToken?: string): Promise<PayResult> {
  let token = snapToken;
  if (!token) {
    const { data } = (await paymentAPI.createSnap(referenceId)).data;
    if (data.status === 'success') return 'success'; // total nol, tidak perlu bayar
    token = data.snapToken;
  }
  await loadSnap(config);

  const outcome = await new Promise<'success' | 'pending' | 'error' | 'closed'>((resolve) => {
    window.snap.pay(token, {
      onSuccess: () => resolve('success'),
      onPending: () => resolve('pending'),
      onError: () => resolve('error'),
      onClose: () => resolve('closed'),
    });
  });

  const status = await confirmPayment(referenceId, outcome === 'success' ? 5 : 1);
  if (status !== 'pending') return status;
  return outcome === 'closed' ? 'closed' : 'pending';
}

export const paymentErrorMessage = (err: any): string =>
  err?.response?.data?.message || err?.message || 'Pembayaran belum bisa diproses. Coba lagi.';
