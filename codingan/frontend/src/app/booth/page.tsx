'use client';

import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { useAction, useApi } from '@/lib/hooks';
import { clock, rupiah } from '@/lib/format';
import { Empty, Failure, Field, Guard, Loading, Stat } from '@/components/ui';
import { CodeInput } from '@/components/ui/QrScanner';

interface Booth { id: string; name: string; event: { title: string }; items: { id: string; name: string; price: number; available: boolean }[] }
interface Summary { total: number; count: number }
interface Sales { today: Summary; all: Summary; sales: { id: string; total: number; method: string; createdAt: string; items: { name: string; quantity: number }[] }[] }
interface Receipt { total: number; buyer: string; balanceAfter: number }

function Cashier({ booth, reloadBooth }: { booth: Booth; reloadBooth: () => void }) {
  const sales = useApi<Sales>(`/vendor/booths/${booth.id}/sales`);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [amount, setAmount] = useState('');
  const [wristband, setWristband] = useState('');
  const [receipt, setReceipt] = useState<Receipt>();
  const [menu, setMenu] = useState({ name: '', price: '' });
  const { busy, run } = useAction();

  const lines = booth.items.filter((i) => cart[i.id]);
  const total = lines.length ? lines.reduce((sum, i) => sum + i.price * cart[i.id], 0) : Number(amount) || 0;

  const add = (id: string, step: number) => {
    setReceipt(undefined);
    setAmount('');
    setCart(({ [id]: current = 0, ...rest }) => (current + step > 0 ? { ...rest, [id]: Math.min(50, current + step) } : rest));
  };

  const charge = (identity: { payCode: string } | { wristbandUid: string }) => {
    if (!total) return run(async () => { throw new Error('Pilih menu atau isi nominal dulu.'); });
    run(async () => {
      const body = { ...identity, items: lines.map((i) => ({ itemId: i.id, quantity: cart[i.id] })), ...(!lines.length && { amount: total }) };
      setReceipt(await api<Receipt>(`/vendor/booths/${booth.id}/charge`, { body }));
      setCart({});
      setAmount('');
      setWristband('');
      await sales.reload();
    }, 'Pembayaran berhasil');
  };

  const addMenu = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      await api(`/vendor/booths/${booth.id}/items`, { body: { name: menu.name, price: Number(menu.price) } });
      setMenu({ name: '', price: '' });
      reloadBooth();
    }, 'Menu ditambahkan');
  };

  const toggle = (id: string, available: boolean) =>
    run(async () => { await api(`/vendor/booths/${booth.id}/items/${id}`, { method: 'PATCH', body: { available } }); reloadBooth(); });

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {booth.items.map((i) => (
            <div key={i.id} className={`rounded-xl border p-3 ${cart[i.id] ? 'border-cobalt bg-cobalt-soft' : 'border-line'}`}>
              <button className="block w-full text-left disabled:opacity-40" disabled={!i.available} onClick={() => add(i.id, 1)}>
                <span className="block font-bold">{i.name}</span>
                <span className="text-sm text-muted">{rupiah(i.price)}</span>
              </button>
              <div className="mt-2 flex items-center justify-between">
                {cart[i.id] ? (
                  <span className="flex items-center gap-2">
                    <button aria-label={`Kurangi ${i.name}`} className="btn-secondary !p-1" onClick={() => add(i.id, -1)}><Minus className="h-4 w-4" /></button>
                    <strong>{cart[i.id]}</strong>
                    <button aria-label={`Tambah ${i.name}`} className="btn-secondary !p-1" onClick={() => add(i.id, 1)}><Plus className="h-4 w-4" /></button>
                  </span>
                ) : <span />}
                <button className="text-xs font-semibold text-muted underline" onClick={() => toggle(i.id, !i.available)}>{i.available ? 'Tandai habis' : 'Sediakan lagi'}</button>
              </div>
            </div>
          ))}
        </div>
        <details className="panel">
          <summary className="cursor-pointer font-bold">Tambah menu</summary>
          <form onSubmit={addMenu} className="mt-3 grid gap-2 sm:grid-cols-[1fr_140px_auto]">
            <input className="input" required placeholder="Nama menu" aria-label="Nama menu" value={menu.name} onChange={(e) => setMenu({ ...menu, name: e.target.value })} />
            <input className="input" required type="number" min={500} placeholder="Harga" aria-label="Harga" value={menu.price} onChange={(e) => setMenu({ ...menu, price: e.target.value })} />
            <button className="btn-secondary" disabled={busy}>Tambah</button>
          </form>
        </details>
        <div className="grid grid-cols-2 gap-3">
          <Stat label="24 jam terakhir" value={rupiah(sales.data?.today.total ?? 0)} note={`${sales.data?.today.count ?? 0} transaksi`} />
          <Stat label="Sejak booth dibuka" value={rupiah(sales.data?.all.total ?? 0)} note={`${sales.data?.all.count ?? 0} transaksi`} />
        </div>
        <ul className="panel divide-y divide-line text-sm">
          {sales.data?.sales.map((s) => (
            <li key={s.id} className="flex justify-between gap-3 py-2">
              <span>{s.items.map((i) => `${i.quantity}x ${i.name}`).join(', ') || 'Nominal bebas'}</span>
              <span className="whitespace-nowrap text-muted">{clock(s.createdAt)} <strong className="text-ink">{rupiah(s.total)}</strong></span>
            </li>
          ))}
          {!sales.data?.sales.length && <li className="py-2 text-muted">Belum ada transaksi.</li>}
        </ul>
      </div>

      <aside className="panel space-y-4 lg:sticky lg:top-20 lg:self-start">
        <h2 className="text-xl font-bold">Tagihan</h2>
        {lines.length === 0 && (
          <Field label="Nominal tanpa menu">
            <input className="input" type="number" min={500} value={amount} onChange={(e) => { setAmount(e.target.value); setReceipt(undefined); }} />
          </Field>
        )}
        <p className="font-display text-4xl font-extrabold tabular-nums">{rupiah(total)}</p>
        <CodeInput label="Tempel kode bayar" disabled={busy} onCode={(payCode) => charge({ payCode })} />
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); charge({ wristbandUid: wristband }); }}>
          <input className="input uppercase" aria-label="Nomor gelang" placeholder="Nomor gelang NFC" value={wristband} onChange={(e) => setWristband(e.target.value)} />
          <button className="btn-secondary" disabled={busy || wristband.length < 4}>Tagih</button>
        </form>
        {receipt && (
          <div role="status" className="rounded-xl bg-leaf-soft p-4 text-sm">
            <p className="font-bold text-leaf">{rupiah(receipt.total)} diterima dari {receipt.buyer}</p>
            <p>Sisa saldo pembeli {rupiah(receipt.balanceAfter)}</p>
          </div>
        )}
      </aside>
    </div>
  );
}

function BoothView() {
  const booths = useApi<Booth[]>('/vendor/booths');
  const [selected, setSelected] = useState('');
  if (booths.error) return <Failure message={booths.error} retry={booths.reload} />;
  if (!booths.data) return <Loading />;
  const booth = booths.data.find((b) => b.id === selected) ?? booths.data[0];
  if (!booth) return <div className="page"><Empty title="Belum ada booth">Minta organizer membuatkan booth untuk akunmu.</Empty></div>;

  return (
    <div className="page space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold">{booth.name}</h1>
        <p className="text-muted">{booth.event.title}</p>
      </div>
      {booths.data.length > 1 && (
        <select className="input max-w-sm" aria-label="Booth" value={booth.id} onChange={(e) => setSelected(e.target.value)}>
          {booths.data.map((b) => <option key={b.id} value={b.id}>{b.name}, {b.event.title}</option>)}
        </select>
      )}
      <Cashier key={booth.id} booth={booth} reloadBooth={booths.reload} />
    </div>
  );
}

export default function BoothPage() {
  return <Guard role="vendor"><BoothView /></Guard>;
}
