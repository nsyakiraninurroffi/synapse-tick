'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Armchair, Check, Minus, Plus } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useAction, useMeta } from '@/lib/hooks';
import { rupiah } from '@/lib/format';
import type { Price, PublicEvent } from '@/lib/types';
import { Countdown } from './EventBits';

export function PriceSummary({ price }: { price: Price }) {
  return (
    <dl className="space-y-1 text-sm">
      <div className="flex justify-between"><dt className="text-muted">Harga tiket</dt><dd>{rupiah(price.subtotal)}</dd></div>
      {price.discount > 0 && <div className="flex justify-between text-leaf"><dt>Potongan promo</dt><dd>-{rupiah(price.discount)}</dd></div>}
      <div className="flex justify-between"><dt className="text-muted">Biaya layanan</dt><dd>{rupiah(price.fee)}</dd></div>
      <div className="flex justify-between border-t border-line pt-2 text-base font-bold"><dt>Total</dt><dd>{rupiah(price.total)}</dd></div>
    </dl>
  );
}

/** Ruang antrean: tanya posisi tiap 3 detik sampai dipersilakan masuk. */
function Queue({ eventId, onAdmitted }: { eventId: string; onAdmitted: () => void }) {
  const [position, setPosition] = useState<number>();
  const [error, setError] = useState('');

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const poll = async () => {
      try {
        const spot = await api<{ status: string; position: number }>(`/events/${eventId}/queue`, { method: 'POST' });
        if (stopped) return;
        if (spot.status === 'admitted') return onAdmitted();
        setPosition(spot.position);
        setError('');
      } catch (e) {
        if (!stopped) setError((e as Error).message);
      }
      if (!stopped) timer = setTimeout(poll, 3000);
    };
    poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [eventId, onAdmitted]);

  return (
    <div role="status" className="rounded-xl bg-cobalt-deep p-6 text-center text-white">
      <p className="text-sm">Kamu ada di antrean</p>
      <p className="my-2 font-display text-5xl font-extrabold tabular-nums">{position ?? '...'}</p>
      <p className="text-sm text-white/80">{error || 'Biarkan halaman ini terbuka. Formulir tiket muncul otomatis saat giliranmu.'}</p>
    </div>
  );
}

export function BuyPanel({ event }: { event: PublicEvent }) {
  const { user } = useAuth();
  const router = useRouter();
  const path = usePathname();
  const meta = useMeta();
  const { busy, run } = useAction();

  const [typeId, setTypeId] = useState(() => event.ticketTypes.find((t) => t.remaining > 0)?.id ?? '');
  const [names, setNames] = useState<string[]>(['']);
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState<{ code: string; price: Price }>();
  const [queueing, setQueueing] = useState(false);
  const [admitted, setAdmitted] = useState(!event.queueEnabled);
  const [onAdmitted] = useState(() => () => { setQueueing(false); setAdmitted(true); });

  const type = event.ticketTypes.find((t) => t.id === typeId);
  const max = Math.min(event.maxPerUser, type?.remaining ?? 0);
  const quantity = names.length;

  useEffect(() => { if (user) setNames((n) => (n[0] ? n : [user.name, ...n.slice(1)])); }, [user]);
  // Harga berubah, jadi promo harus dihitung ulang.
  useEffect(() => setPromo(undefined), [typeId, quantity]);

  if (event.salesState === 'cancelled') return <div className="panel bg-brick-soft">Event ini dibatalkan. Dana pembeli sudah dikembalikan ke saldo.</div>;
  if (event.salesState === 'ended') return <div className="panel">Event ini sudah selesai.</div>;
  if (event.salesState === 'upcoming') {
    return (
      <div className="panel space-y-3">
        <h2 className="text-xl font-bold">Penjualan belum dibuka</h2>
        <Countdown to={event.salesStartAt} label="Dibuka dalam" />
        <ul className="text-sm">
          {event.ticketTypes.map((t) => <li key={t.id} className="flex justify-between border-t border-line py-2"><span>{t.name}</span><span className="font-semibold">{rupiah(t.price)}</span></li>)}
        </ul>
        <p className="text-sm text-muted">Muat ulang halaman ini saat hitungan selesai.</p>
      </div>
    );
  }

  if (event.seated) {
    return (
      <div className="panel space-y-4">
        <h2 className="text-xl font-bold">Pilih kursimu</h2>
        <p className="text-sm text-muted">Lihat stadion dalam 3D, pilih kursi yang kamu mau, dan cek pemandangan dari kursi itu sebelum membeli.</p>
        <ul className="divide-y divide-line text-sm">
          {event.ticketTypes.map((t) => (
            <li key={t.id} className="flex items-center gap-3 py-2.5">
              <span className="h-3 w-3 rounded-sm" style={{ background: t.color }} />
              <span className="flex-1 font-semibold">{t.name}<span className="block text-xs font-normal text-muted">{t.remaining > 0 ? `${t.remaining} kursi tersisa` : 'Habis'}</span></span>
              <span className="font-bold">{rupiah(t.price)}</span>
            </li>
          ))}
        </ul>
        <Link href={`/event/${event.id}/kursi`} className="btn-primary w-full !py-3"><Armchair className="h-4 w-4" />Pilih kursi</Link>
      </div>
    );
  }

  const subtotal = (type?.price ?? 0) * quantity;
  const fee = subtotal ? (meta?.feePerTicket ?? 0) * quantity : 0;
  const price = promo?.price ?? { subtotal, fee, discount: 0, total: subtotal + fee };

  const setQuantity = (next: number) => setNames((n) => Array.from({ length: next }, (_, i) => n[i] ?? ''));
  const needLogin = () => router.push(`/masuk?next=${encodeURIComponent(path)}`);

  const applyPromo = () => {
    if (!user) return needLogin();
    run(async () => {
      const result = await api<Price>('/orders/quote', { body: { typeId, quantity, promoCode: promoInput } });
      setPromo({ code: promoInput, price: result });
    }, 'Promo dipakai');
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return needLogin();
    if (!admitted) return setQueueing(true);
    run(async () => {
      try {
        const order = await api<{ code: string }>('/orders', { body: { typeId, holderNames: names, promoCode: promo?.code } });
        router.push(`/pesanan/${order.code}`);
      } catch (error) {
        // Masih ada pesanan yang menunggu bayar: antar pembeli ke sana.
        if (error instanceof ApiError && error.details?.code) router.push(`/pesanan/${error.details.code}`);
        throw error;
      }
    });
  };

  if (user && user.role !== 'pengunjung') return <div className="panel text-sm text-muted">Masuk dengan akun pengunjung untuk membeli tiket.</div>;
  if (queueing) return <Queue eventId={event.id} onAdmitted={onAdmitted} />;

  return (
    <form onSubmit={submit} className="panel space-y-4">
      <h2 className="text-xl font-bold">Pilih tiket</h2>
      <div className="space-y-2" role="radiogroup" aria-label="Kategori tiket">
        {event.ticketTypes.map((t) => (
          <button
            type="button"
            role="radio"
            aria-checked={t.id === typeId}
            disabled={t.remaining === 0}
            key={t.id}
            onClick={() => { setTypeId(t.id); setQuantity(1); }}
            className="flex w-full overflow-hidden rounded-xl border border-line text-left aria-checked:border-cobalt aria-checked:ring-1 aria-checked:ring-cobalt disabled:opacity-50"
          >
            <span className="w-2 shrink-0" style={{ background: t.color }} />
            <span className="flex-1 p-3">
              <span className="flex justify-between gap-3 font-bold"><span>{t.name}</span><span>{rupiah(t.price)}</span></span>
              {t.benefits.length > 0 && <span className="mt-1 block text-xs text-muted">{t.benefits.join(', ')}</span>}
              <span className="mt-1 flex items-center gap-1 text-xs font-semibold">
                {t.id === typeId && <Check className="h-3.5 w-3.5 text-cobalt" />}
                {t.remaining === 0 ? 'Habis' : t.remaining <= 20 ? <span className="text-brick">Sisa {t.remaining}</span> : <span className="text-leaf">Tersedia</span>}
              </span>
            </span>
          </button>
        ))}
      </div>

      {!type ? <p className="text-sm text-muted">Semua kategori sudah habis.</p> : (
        <>
          {event.queueEnabled && !admitted ? (
            <p className="rounded-lg bg-cobalt-soft p-3 text-sm">Event ini memakai antrean. Masuk antrean dulu, lalu isi data tiket.</p>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Jumlah <span className="font-normal text-muted">(maks. {event.maxPerUser} per akun)</span></span>
                <div className="flex items-center gap-3">
                  <button type="button" aria-label="Kurangi" className="btn-secondary !p-2" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)}><Minus className="h-4 w-4" /></button>
                  <span className="w-4 text-center font-bold tabular-nums">{quantity}</span>
                  <button type="button" aria-label="Tambah" className="btn-secondary !p-2" disabled={quantity >= max} onClick={() => setQuantity(quantity + 1)}><Plus className="h-4 w-4" /></button>
                </div>
              </div>
              {user && names.map((name, i) => (
                <label key={i} className="block">
                  <span className="label">Nama pemegang tiket {quantity > 1 ? i + 1 : ''}</span>
                  <input className="input" required minLength={2} value={name} placeholder="Sesuai kartu identitas" onChange={(e) => setNames(names.map((n, j) => (j === i ? e.target.value : n)))} />
                </label>
              ))}
              <div className="flex gap-2">
                <input className="input uppercase" aria-label="Kode promo" placeholder="Kode promo" value={promoInput} onChange={(e) => setPromoInput(e.target.value)} />
                <button type="button" className="btn-secondary" disabled={!promoInput || busy} onClick={applyPromo}>Pakai</button>
              </div>
              <PriceSummary price={price} />
            </>
          )}
          <button className="btn-primary w-full !py-3" disabled={busy}>
            {!user ? 'Masuk untuk membeli' : !admitted ? 'Masuk antrean' : `Pesan ${quantity} tiket`}
          </button>
        </>
      )}
    </form>
  );
}
