'use client';

import Script from 'next/script';
import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useAction, useApi, useMeta, useNow } from '@/lib/hooks';
import { dateTime, duration, rupiah } from '@/lib/format';
import { Failure, Guard, Loading } from '@/components/ui';

interface Wallet { balance: number; wristbandUid: string | null; entries: { id: string; type: string; amount: number; note: string; createdAt: string }[] }
interface PayCode { code: string; expiresAt: string }

function WalletView() {
  const wallet = useApi<Wallet>('/wallet');
  const meta = useMeta();
  const now = useNow();
  const { busy, run } = useAction();
  const [code, setCode] = useState<PayCode>();
  const [amount, setAmount] = useState(100000);
  const [uid, setUid] = useState('');

  const left = code ? new Date(code.expiresAt).getTime() - now : 0;
  useEffect(() => { if (code && left <= 0) setCode(undefined); }, [code, left]);
  // Saat QR bayar tampil, saldo diperbarui begitu kasir menagih.
  useEffect(() => {
    if (!code) return;
    const timer = setInterval(wallet.reload, 3000);
    return () => clearInterval(timer);
  }, [code, wallet.reload]);
  const balance = wallet.data?.balance;
  useEffect(() => setCode(undefined), [balance]);

  if (wallet.error) return <Failure message={wallet.error} retry={wallet.reload} />;
  if (!wallet.data) return <Loading />;

  const topUp = () =>
    run(async () => {
      const result = await api<{ code: string; mode: string; snapToken?: string }>('/wallet/topups', { body: { amount } });
      if (result.mode === 'midtrans') {
        const check = () => run(async () => { await api(`/wallet/topups/${result.code}/sync`, { method: 'POST' }); await wallet.reload(); });
        if (!window.snap) throw new Error('Jendela pembayaran belum siap. Coba lagi sebentar.');
        window.snap.pay(result.snapToken!, { onSuccess: check, onPending: check, onClose: check, onError: check });
      } else {
        await wallet.reload();
        toast.success(`Saldo bertambah ${rupiah(amount)}`);
      }
    });

  const link = (value: string | null) =>
    run(async () => { await api('/wallet/wristband', { method: 'PUT', body: { uid: value } }); setUid(''); await wallet.reload(); }, value ? 'Gelang terhubung' : 'Gelang dilepas');

  return (
    <div className="page !max-w-3xl space-y-6">
      {meta?.paymentMode === 'midtrans' && <Script src={`https://app.${meta.midtransProduction ? '' : 'sandbox.'}midtrans.com/snap/snap.js`} data-client-key={meta.midtransClientKey} />}
      <section className="rounded-2xl bg-cobalt-deep p-6 text-white">
        <h1 className="text-sm font-bold">Saldo jajan</h1>
        <p className="font-display text-5xl font-extrabold tabular-nums">{rupiah(wallet.data.balance)}</p>
        {code ? (
          <div className="mt-4 rounded-xl bg-white p-4 text-center text-black">
            <QRCodeSVG value={code.code} size={220} marginSize={2} className="mx-auto h-auto max-w-full" />
            <p className="mt-2 text-sm">Tunjukkan ke kasir. Berlaku {duration(left)}, sekali pakai.</p>
            {meta?.paymentMode === 'simulator' && (
              <button className="text-xs font-bold text-cobalt" onClick={() => navigator.clipboard?.writeText(code.code).then(() => toast.success('Kode disalin. Tempel di kasir booth.'))}>Salin kode (khusus demo)</button>
            )}
          </div>
        ) : (
          <button className="btn mt-4 bg-marigold text-black" disabled={busy} onClick={() => run(async () => setCode(await api<PayCode>('/wallet/pay-code')))}>Tampilkan QR bayar</button>
        )}
      </section>

      <div className="grid gap-6 sm:grid-cols-2">
        <section className="panel space-y-3">
          <h2 className="text-lg font-bold">Isi saldo</h2>
          <div className="grid grid-cols-2 gap-2">
            {[50000, 100000, 200000, 500000].map((v) => (
              <button key={v} aria-pressed={amount === v} className="btn-secondary aria-pressed:border-cobalt aria-pressed:bg-cobalt-soft" onClick={() => setAmount(v)}>{rupiah(v)}</button>
            ))}
          </div>
          <button className="btn-primary w-full" disabled={busy || !meta} onClick={topUp}>Isi {rupiah(amount)}</button>
          {meta?.paymentMode === 'simulator' && <p className="text-xs text-muted">Mode simulasi: saldo langsung bertambah tanpa pembayaran.</p>}
        </section>
        <section className="panel space-y-3">
          <h2 className="text-lg font-bold">Gelang NFC</h2>
          {wallet.data.wristbandUid ? (
            <>
              <p className="text-sm">Terhubung ke gelang <strong>{wallet.data.wristbandUid}</strong>. Tap di booth hingga Rp200.000.</p>
              <button className="btn-danger w-full" disabled={busy} onClick={() => link(null)}>Lepas gelang</button>
            </>
          ) : (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); link(uid); }}>
              <p className="text-sm text-muted">Masukkan nomor yang tercetak di gelangmu.</p>
              <input className="input uppercase" required minLength={4} aria-label="Nomor gelang" placeholder="Nomor gelang" value={uid} onChange={(e) => setUid(e.target.value)} />
              <button className="btn-secondary w-full" disabled={busy}>Hubungkan</button>
            </form>
          )}
        </section>
      </div>

      <section>
        <h2 className="text-lg font-bold">Riwayat</h2>
        <ul className="mt-2 divide-y divide-line border-y border-line">
          {wallet.data.entries.map((e) => (
            <li key={e.id} className="flex justify-between gap-3 py-3 text-sm">
              <span><span className="block font-semibold">{e.note}</span><span className="text-muted">{dateTime(e.createdAt)}</span></span>
              <strong className={e.amount > 0 ? 'text-leaf' : ''}>{e.amount > 0 ? '+' : '-'}{rupiah(Math.abs(e.amount))}</strong>
            </li>
          ))}
          {!wallet.data.entries.length && <li className="py-3 text-sm text-muted">Belum ada transaksi.</li>}
        </ul>
      </section>
    </div>
  );
}

export default function WalletPage() {
  return <Guard role="pengunjung"><WalletView /></Guard>;
}
