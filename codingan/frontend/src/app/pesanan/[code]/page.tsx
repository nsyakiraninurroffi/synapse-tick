'use client';

import Link from 'next/link';
import Script from 'next/script';
import { useParams } from 'next/navigation';
import { useEffect } from 'react';
import { api } from '@/lib/api';
import { useAction, useApi, useMeta, useNow } from '@/lib/hooks';
import { dateTime, duration, rupiah, seatLabel } from '@/lib/format';
import type { Order } from '@/lib/types';
import { Failure, Guard, Loading } from '@/components/ui';
import { PriceSummary } from '@/components/events/BuyPanel';

declare global {
  interface Window { snap?: { pay: (token: string, options: Record<string, () => void>) => void } }
}

function OrderView() {
  const { code } = useParams<{ code: string }>();
  const { data: order, error, reload } = useApi<Order>(`/orders/${code}`);
  const meta = useMeta();
  const now = useNow();
  const { busy, run } = useAction();

  const left = order ? new Date(order.expiresAt).getTime() - now : 0;
  const timedOut = order?.status === 'pending' && left <= 0;
  useEffect(() => { if (timedOut) reload(); }, [timedOut, reload]);

  if (error) return <Failure message={error} retry={reload} />;
  if (!order) return <Loading />;

  const check = () => run(async () => { await api(`/orders/${code}/sync`, { method: 'POST' }); await reload(); });

  const pay = () =>
    run(async () => {
      const result = await api<{ mode: string; snapToken?: string }>(`/orders/${code}/pay`, { method: 'POST' });
      if (result.mode === 'midtrans') {
        if (!window.snap) throw new Error('Jendela pembayaran belum siap. Coba lagi sebentar.');
        window.snap.pay(result.snapToken!, { onSuccess: check, onPending: check, onClose: check, onError: check });
      }
      await reload();
    });

  const cancel = () => {
    if (confirm('Batalkan pesanan ini? Tiketnya akan dilepas untuk pembeli lain.')) {
      run(async () => { await api(`/orders/${code}/cancel`, { method: 'POST' }); await reload(); }, 'Pesanan dibatalkan');
    }
  };

  const heading = {
    pending: 'Selesaikan pembayaran',
    paid: 'Pembayaran diterima',
    expired: 'Pesanan tidak berlaku lagi',
    refunded: 'Dana dikembalikan ke saldo',
  }[order.status];

  return (
    <div className="page !max-w-lg space-y-5">
      {meta?.paymentMode === 'midtrans' && (
        <Script src={`https://app.${meta.midtransProduction ? '' : 'sandbox.'}midtrans.com/snap/snap.js`} data-client-key={meta.midtransClientKey} />
      )}
      <h1 className="text-3xl font-extrabold">{heading}</h1>
      {order.status === 'pending' && (
        <p className="rounded-lg bg-marigold-soft p-3 text-sm">Tiket ditahan untukmu selama <strong className="tabular-nums">{duration(left)}</strong>.</p>
      )}
      <div className="panel space-y-4">
        <div>
          <p className="font-bold">{order.event.title}</p>
          <p className="text-sm text-muted">{dateTime(order.event.startsAt)} di {order.event.venue}</p>
          <p className="text-xs text-muted">Kode pesanan {order.code}</p>
        </div>
        <ul className="divide-y divide-line border-y border-line text-sm">
          {order.tickets.map((t) => (
            <li key={t.id} className="flex justify-between gap-3 py-2"><span>{t.holderName}</span><span className="text-right text-muted">{t.type.name}{t.seat && <span className="block text-xs">{seatLabel(t.seat)}</span>}</span></li>
          ))}
        </ul>
        <PriceSummary price={order} />
      </div>

      {order.status === 'pending' && (
        <>
          {meta?.paymentMode === 'simulator' && <p className="text-sm text-muted">Mode simulasi aktif. Tidak ada uang yang ditarik.</p>}
          <button className="btn-primary w-full !py-3" disabled={busy || !meta} onClick={pay}>Bayar {rupiah(order.total)}</button>
          <div className="flex justify-between">
            <button className="text-sm font-semibold text-brick" disabled={busy} onClick={cancel}>Batalkan pesanan</button>
            {meta?.paymentMode === 'midtrans' && <button className="text-sm font-semibold text-cobalt" disabled={busy} onClick={check}>Cek status bayar</button>}
          </div>
        </>
      )}
      {order.status === 'paid' && <Link href="/tiket" className="btn-primary w-full !py-3">Lihat tiket</Link>}
      {order.status === 'refunded' && <Link href="/dompet" className="btn-primary w-full">Lihat saldo</Link>}
      {order.status === 'expired' && <Link href={`/event/${order.event.id}`} className="btn-primary w-full">Pesan lagi</Link>}
    </div>
  );
}

export default function OrderPage() {
  return <Guard role="pengunjung"><OrderView /></Guard>;
}
