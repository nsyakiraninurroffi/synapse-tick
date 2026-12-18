'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { useAction, useApi } from '@/lib/hooks';
import { dateTime, rupiah } from '@/lib/format';
import { Failure, Field, Guard, Loading, Stat } from '@/components/ui';

interface Finance {
  available: number; pending: number; paidOut: number;
  payouts: { id: string; amount: number; bankName: string; accountNumber: string; status: string; note: string | null; createdAt: string }[];
}

const payoutStatus: Record<string, string> = { pending: 'Menunggu admin', approved: 'Disetujui', rejected: 'Ditolak' };

function Payouts() {
  const finance = useApi<Finance>('/organizer/finance');
  const { busy, run } = useAction();
  const empty = { amount: '', bankName: '', accountNumber: '', accountName: '' };
  const [form, setForm] = useState(empty);
  const bind = (key: keyof typeof empty) => ({ className: 'input', required: true, value: form[key], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value }) });

  if (finance.error) return <Failure message={finance.error} retry={finance.reload} />;
  if (!finance.data) return <Loading />;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => { await api('/organizer/payouts', { body: { ...form, amount: Number(form.amount) } }); setForm(empty); await finance.reload(); }, 'Pencairan diajukan');
  };

  return (
    <div className="page !max-w-3xl space-y-6">
      <h1 className="text-3xl font-extrabold">Pencairan dana</h1>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Bisa dicairkan" value={rupiah(finance.data.available)} />
        <Stat label="Sedang diproses" value={rupiah(finance.data.pending)} />
        <Stat label="Sudah disetujui" value={rupiah(finance.data.paidOut)} />
      </div>
      <form onSubmit={submit} className="panel grid gap-4 sm:grid-cols-2">
        <Field label="Nominal" hint="Minimal Rp100.000"><input type="number" min={100000} max={finance.data.available} {...bind('amount')} /></Field>
        <Field label="Bank"><input {...bind('bankName')} /></Field>
        <Field label="Nomor rekening"><input inputMode="numeric" {...bind('accountNumber')} /></Field>
        <Field label="Nama pemilik rekening"><input {...bind('accountName')} /></Field>
        <button className="btn-primary sm:col-span-2" disabled={busy || finance.data.available < 100000}>Ajukan pencairan</button>
      </form>
      <ul className="panel divide-y divide-line text-sm">
        {finance.data.payouts.map((p) => (
          <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2">
            <span><strong>{rupiah(p.amount)}</strong> ke {p.bankName} {p.accountNumber}<span className="block text-muted">{dateTime(p.createdAt)}{p.note && `, ${p.note}`}</span></span>
            <span className="font-semibold">{payoutStatus[p.status]}</span>
          </li>
        ))}
        {!finance.data.payouts.length && <li className="py-2 text-muted">Belum ada pengajuan.</li>}
      </ul>
    </div>
  );
}

export default function PayoutPage() {
  return <Guard role="organizer"><Payouts /></Guard>;
}
