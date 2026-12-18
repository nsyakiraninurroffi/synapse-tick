'use client';

import { useState } from 'react';
import { useAction } from '@/lib/hooks';
import { categoryLabel } from '@/lib/format';
import type { OwnedEvent } from '@/lib/types';
import { Field } from '@/components/ui';

/** Nilai untuk input datetime-local dalam zona waktu perangkat. */
const toLocal = (iso?: string | null) => {
  if (!iso) return '';
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
const toIso = (local: string) => (local ? new Date(local).toISOString() : null);

interface Tier { id?: string; name: string; price: string; quota: string; benefits: string; color: string }
const emptyTier: Tier = { name: '', price: '', quota: '', benefits: '', color: '#e4572e' };

const initial = (event?: OwnedEvent) => ({
  title: event?.title ?? '', tagline: event?.tagline ?? '', description: event?.description ?? '',
  category: event?.category ?? 'konser', lineup: event?.lineup.join(', ') ?? '',
  venue: event?.venue ?? '', city: event?.city ?? '', address: event?.address ?? '',
  startsAt: toLocal(event?.startsAt), doorsAt: toLocal(event?.doorsAt), salesStartAt: toLocal(event?.salesStartAt),
  posterUrl: event?.posterUrl ?? '', terms: event?.terms ?? '', minAge: String(event?.minAge ?? ''),
  maxPerUser: String(event?.maxPerUser ?? 4), queueEnabled: event?.queueEnabled ?? false,
});

const list = (value: string) => value.split(',').map((v) => v.trim()).filter(Boolean);

export function EventForm({ event, submitLabel, onSubmit }: { event?: OwnedEvent; submitLabel: string; onSubmit: (body: object) => Promise<void> }) {
  const [form, setForm] = useState(() => initial(event));
  const [tiers, setTiers] = useState<Tier[]>(() =>
    event?.ticketTypes.map((t) => ({ id: t.id, name: t.name, price: String(t.price), quota: String(t.quota), benefits: t.benefits.join(', '), color: t.color })) ?? [{ ...emptyTier }]);
  const { busy, run } = useAction();

  const bind = (key: keyof typeof form) => ({
    className: 'input',
    value: form[key] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm({ ...form, [key]: e.target.value }),
  });
  const tier = (index: number, key: keyof Tier) => ({
    className: 'input',
    value: tiers[index][key] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setTiers(tiers.map((t, i) => (i === index ? { ...t, [key]: e.target.value } : t))),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    run(() => onSubmit({
      ...form,
      lineup: list(form.lineup),
      startsAt: toIso(form.startsAt), doorsAt: toIso(form.doorsAt), salesStartAt: toIso(form.salesStartAt),
      minAge: form.minAge === '' ? null : Number(form.minAge),
      maxPerUser: Number(form.maxPerUser),
      ticketTypes: tiers.map((t) => ({ ...t, price: Number(t.price), quota: Number(t.quota), benefits: list(t.benefits) })),
    }));
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <section className="panel grid gap-4 sm:grid-cols-2">
        <Field label="Nama event"><input {...bind('title')} required minLength={4} /></Field>
        <Field label="Jenis">
          <select {...bind('category')}>{Object.entries(categoryLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </Field>
        <div className="sm:col-span-2"><Field label="Kalimat singkat"><input {...bind('tagline')} /></Field></div>
        <div className="sm:col-span-2"><Field label="Deskripsi"><textarea {...bind('description')} required minLength={20} rows={4} /></Field></div>
        <div className="sm:col-span-2"><Field label="Penampil" hint="Pisahkan dengan koma"><input {...bind('lineup')} /></Field></div>
        <Field label="Tempat"><input {...bind('venue')} required /></Field>
        <Field label="Kota"><input {...bind('city')} required /></Field>
        <div className="sm:col-span-2"><Field label="Alamat"><input {...bind('address')} /></Field></div>
        <Field label="Event mulai"><input type="datetime-local" {...bind('startsAt')} required /></Field>
        <Field label="Gerbang dibuka"><input type="datetime-local" {...bind('doorsAt')} /></Field>
        <Field label="Penjualan dibuka"><input type="datetime-local" {...bind('salesStartAt')} required /></Field>
        <Field label="URL poster" hint="Alamat https, rasio 4:5"><input {...bind('posterUrl')} placeholder="https://" /></Field>
        <Field label="Usia minimal"><input type="number" min={0} max={30} {...bind('minAge')} /></Field>
        <Field label="Maksimal tiket per akun"><input type="number" min={1} max={10} {...bind('maxPerUser')} required /></Field>
        <div className="sm:col-span-2"><Field label="Syarat dan ketentuan"><textarea {...bind('terms')} rows={3} /></Field></div>
        <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
          <input type="checkbox" checked={form.queueEnabled} onChange={(e) => setForm({ ...form, queueEnabled: e.target.checked })} />
          Pakai ruang antrean (untuk penjualan yang ramai)
        </label>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Kategori tiket</h2>
        {tiers.map((t, i) => (
          <div key={t.id ?? i} className="panel grid gap-3 sm:grid-cols-[1fr_140px_110px_64px]">
            <Field label="Nama"><input {...tier(i, 'name')} required /></Field>
            <Field label="Harga"><input type="number" min={0} {...tier(i, 'price')} required /></Field>
            <Field label="Kuota"><input type="number" min={1} {...tier(i, 'quota')} required /></Field>
            <Field label="Warna"><input type="color" {...tier(i, 'color')} className="h-[42px] w-full" /></Field>
            <div className="sm:col-span-3"><Field label="Fasilitas" hint="Pisahkan dengan koma"><input {...tier(i, 'benefits')} /></Field></div>
            {tiers.length > 1 && <button type="button" className="btn-danger self-center !px-2" onClick={() => setTiers(tiers.filter((_, j) => j !== i))}>Hapus</button>}
          </div>
        ))}
        <button type="button" className="btn-secondary" onClick={() => setTiers([...tiers, { ...emptyTier }])}>Tambah kategori</button>
      </section>

      <button className="btn-primary !px-8 !py-3" disabled={busy}>{submitLabel}</button>
    </form>
  );
}
