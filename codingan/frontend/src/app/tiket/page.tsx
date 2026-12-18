'use client';

import Link from 'next/link';
import { useApi } from '@/lib/hooks';
import { dateTime, rupiah, seatLabel } from '@/lib/format';
import type { Order, Ticket } from '@/lib/types';
import { Empty, Failure, Guard, Loading } from '@/components/ui';

function Tickets() {
  const tickets = useApi<Ticket[]>('/tickets');
  const orders = useApi<Order[]>('/orders');

  if (tickets.error) return <Failure message={tickets.error} retry={tickets.reload} />;
  if (!tickets.data) return <Loading />;
  const waiting = (orders.data ?? []).filter((o) => o.status === 'pending' && new Date(o.expiresAt) > new Date());

  return (
    <div className="page !max-w-3xl space-y-6">
      <h1 className="text-3xl font-extrabold">Tiket saya</h1>
      {waiting.map((o) => (
        <Link key={o.id} href={`/pesanan/${o.code}`} className="flex items-center justify-between gap-3 rounded-xl bg-marigold-soft p-4">
          <span><strong className="block">{o.event.title}</strong><span className="text-sm">Menunggu pembayaran {rupiah(o.total)}</span></span>
          <span className="btn-primary">Bayar</span>
        </Link>
      ))}
      {tickets.data.length === 0 ? (
        <Empty title="Belum ada tiket"><Link href="/" className="font-bold text-cobalt">Cari event</Link></Empty>
      ) : (
        <ul className="space-y-3">
          {tickets.data.map((t) => (
            <li key={t.id}>
              <Link href={`/tiket/${t.id}`} className="flex overflow-hidden rounded-xl border border-line hover:border-cobalt">
                <span className="w-2.5 shrink-0" style={{ background: t.type.color }} />
                <span className="flex-1 p-4">
                  <span className="block font-display text-lg font-bold">{t.event.title}</span>
                  <span className="block text-sm text-muted">{dateTime(t.event.startsAt)} di {t.event.venue}</span>
                  <span className="mt-1 block text-sm font-semibold">{t.type.name}, {t.holderName}</span>
                  {t.seat && <span className="mt-0.5 block text-xs text-muted">{seatLabel(t.seat)}</span>}
                </span>
                <span className="flex items-center pr-4">
                  <span className={`tag ${t.status === 'used' ? 'bg-wash text-muted' : 'bg-leaf-soft text-leaf'}`}>{t.status === 'used' ? 'Sudah dipakai' : 'Aktif'}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function TicketsPage() {
  return <Guard role="pengunjung"><Tickets /></Guard>;
}
