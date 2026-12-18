'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { useAction, useApi } from '@/lib/hooks';
import { dateTime, rupiah } from '@/lib/format';
import { Failure, Loading, Stat } from '@/components/ui';

interface Analytics {
  revenue: number; ticketsSold: number; capacity: number; checkedIn: number;
  byType: { name: string; quota: number; sold: number }[];
  daily: { date: string; tickets: number }[];
  scans: { result: string; count: number }[];
  booths: { name: string; total: number; count: number }[];
}

export function Overview({ eventId }: { eventId: string }) {
  const { data, error, reload } = useApi<Analytics>(`/organizer/events/${eventId}/analytics`);
  if (error) return <Failure message={error} retry={reload} />;
  if (!data) return <Loading />;
  const peak = Math.max(1, ...data.daily.map((d) => d.tickets));
  const rejected = data.scans.filter((s) => s.result !== 'granted').reduce((sum, s) => sum + s.count, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Pendapatan tiket" value={rupiah(data.revenue)} />
        <Stat label="Tiket terjual" value={data.ticketsSold} note={`dari ${data.capacity}`} />
        <Stat label="Sudah masuk" value={data.checkedIn} />
        <Stat label="Pindaian ditolak" value={rejected} />
      </div>
      <section className="panel">
        <h2 className="font-bold">Tiket terjual per hari, 14 hari terakhir</h2>
        <div className="mt-4 flex h-40 items-end gap-1">
          {data.daily.map((d) => (
            <div key={d.date} className="flex h-full flex-1 flex-col justify-end text-center" title={`${d.date}: ${d.tickets} tiket`}>
              <span className="text-[10px] text-muted">{d.tickets || ''}</span>
              <div className="rounded-t bg-cobalt" style={{ height: `${(d.tickets / peak) * 85}%` }} />
              <span className="mt-1 text-[10px] text-muted">{d.date.slice(8)}</span>
            </div>
          ))}
        </div>
      </section>
      <div className="grid gap-6 md:grid-cols-2">
        <section className="panel space-y-3">
          <h2 className="font-bold">Per kategori</h2>
          {data.byType.map((t) => (
            <div key={t.name}>
              <p className="flex justify-between text-sm"><span>{t.name}</span><span>{t.sold} / {t.quota}</span></p>
              <div className="h-2 overflow-hidden rounded-full bg-wash"><div className="h-full bg-cobalt" style={{ width: `${(t.sold / t.quota) * 100}%` }} /></div>
            </div>
          ))}
        </section>
        <section className="panel">
          <h2 className="font-bold">Transaksi booth</h2>
          <ul className="mt-2 divide-y divide-line text-sm">
            {data.booths.map((b) => <li key={b.name} className="flex justify-between py-2"><span>{b.name} ({b.count})</span><strong>{rupiah(b.total)}</strong></li>)}
            {!data.booths.length && <li className="py-2 text-muted">Belum ada transaksi.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}

interface Promo { id: string; code: string; type: 'percent' | 'fixed'; value: number; quota: number; used: number; endsAt: string; active: boolean }

export function Promos({ eventId }: { eventId: string }) {
  const promos = useApi<Promo[]>(`/organizer/events/${eventId}/promos`);
  const { busy, run } = useAction();
  const empty = { code: '', type: 'percent', value: '', quota: '', endsAt: '' };
  const [form, setForm] = useState(empty);
  const bind = (key: keyof typeof empty) => ({
    className: 'input', required: true, value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [key]: e.target.value }),
  });

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      await api(`/organizer/events/${eventId}/promos`, { body: { ...form, value: Number(form.value), quota: Number(form.quota), endsAt: new Date(form.endsAt).toISOString() } });
      setForm(empty);
      await promos.reload();
    }, 'Promo dibuat');
  };

  const toggle = (p: Promo) =>
    run(async () => { await api(`/organizer/events/${eventId}/promos/${p.id}`, { method: 'PATCH', body: { active: !p.active } }); await promos.reload(); });

  return (
    <div className="space-y-4">
      <form onSubmit={create} className="panel grid gap-3 sm:grid-cols-3">
        <input {...bind('code')} placeholder="Kode, mis. HEMAT10" aria-label="Kode" />
        <select {...bind('type')} aria-label="Jenis diskon"><option value="percent">Persen</option><option value="fixed">Rupiah</option></select>
        <input type="number" min={1} {...bind('value')} placeholder="Nilai diskon" aria-label="Nilai diskon" />
        <input type="number" min={1} {...bind('quota')} placeholder="Kuota" aria-label="Kuota" />
        <input type="datetime-local" {...bind('endsAt')} aria-label="Berlaku sampai" />
        <button className="btn-primary" disabled={busy}>Buat promo</button>
      </form>
      <ul className="panel divide-y divide-line text-sm">
        {promos.data?.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
            <strong>{p.code}</strong>
            <span>{p.type === 'percent' ? `${p.value}%` : rupiah(p.value)}</span>
            <span className="text-muted">terpakai {p.used}/{p.quota}, sampai {dateTime(p.endsAt)}</span>
            <button className="btn-secondary !py-1" disabled={busy} onClick={() => toggle(p)}>{p.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
          </li>
        ))}
        {promos.data?.length === 0 && <li className="py-2 text-muted">Belum ada promo.</li>}
      </ul>
    </div>
  );
}

export function Team({ eventId }: { eventId: string }) {
  const staff = useApi<{ id: string; name: string; email: string }[]>(`/organizer/events/${eventId}/staff`);
  const booths = useApi<{ id: string; name: string; owner: { name: string; email: string } }[]>(`/organizer/events/${eventId}/booths`);
  const { busy, run } = useAction();
  const empty = { name: '', email: '', password: '', boothName: '' };
  const [gate, setGate] = useState(empty);
  const [booth, setBooth] = useState(empty);

  const fields = (value: typeof empty, set: (v: typeof empty) => void) => (
    <>
      <input className="input" required placeholder="Nama" aria-label="Nama" value={value.name} onChange={(e) => set({ ...value, name: e.target.value })} />
      <input className="input" required type="email" placeholder="Email" aria-label="Email" value={value.email} onChange={(e) => set({ ...value, email: e.target.value })} />
      <input className="input" type="password" minLength={8} autoComplete="new-password" placeholder="Password sementara (akun baru)" aria-label="Password sementara" value={value.password} onChange={(e) => set({ ...value, password: e.target.value })} />
    </>
  );

  const add = (path: 'staff' | 'booths', value: typeof empty) => (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      await api(`/organizer/events/${eventId}/${path}`, { body: { ...value, password: value.password || undefined } });
      setGate(empty);
      setBooth(empty);
      await Promise.all([staff.reload(), booths.reload()]);
    }, path === 'staff' ? 'Petugas ditambahkan' : 'Booth dibuat');
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <section className="panel space-y-3">
        <h2 className="font-bold">Petugas gate</h2>
        <ul className="divide-y divide-line text-sm">
          {staff.data?.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-2 py-2">
              <span>{s.name}<span className="block text-muted">{s.email}</span></span>
              <button className="btn-danger !py-1" disabled={busy} onClick={() => run(async () => { await api(`/organizer/events/${eventId}/staff/${s.id}`, { method: 'DELETE' }); await staff.reload(); }, 'Petugas dilepas')}>Lepas</button>
            </li>
          ))}
        </ul>
        <form onSubmit={add('staff', gate)} className="space-y-2">{fields(gate, setGate)}<button className="btn-secondary w-full" disabled={busy}>Tambah petugas</button></form>
      </section>
      <section className="panel space-y-3">
        <h2 className="font-bold">Booth vendor</h2>
        <ul className="divide-y divide-line text-sm">
          {booths.data?.map((b) => <li key={b.id} className="py-2">{b.name}<span className="block text-muted">{b.owner.name}, {b.owner.email}</span></li>)}
        </ul>
        <form onSubmit={add('booths', booth)} className="space-y-2">
          <input className="input" required placeholder="Nama booth" aria-label="Nama booth" value={booth.boothName} onChange={(e) => setBooth({ ...booth, boothName: e.target.value })} />
          {fields(booth, setBooth)}
          <button className="btn-secondary w-full" disabled={busy}>Buat booth</button>
        </form>
      </section>
    </div>
  );
}
