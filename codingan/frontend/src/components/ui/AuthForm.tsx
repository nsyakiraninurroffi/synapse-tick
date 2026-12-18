'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';
import { homeFor, useAuth } from '@/lib/auth';
import { useAction, useMeta } from '@/lib/hooks';
import type { User } from '@/lib/types';
import { Field } from '.';

const demoAccounts = [
  ['Pembeli', 'pengunjung@demo.com'], ['Organizer', 'organizer@demo.com'], ['Petugas gate', 'staff@demo.com'],
  ['Kasir booth', 'vendor@demo.com'], ['Admin', 'admin@demo.com'],
];

/** Hanya izinkan tujuan di situs sendiri setelah login. */
function safeNext(fallback: string) {
  const next = new URLSearchParams(window.location.search).get('next');
  return next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : fallback;
}

export function AuthForm({ mode }: { mode: 'masuk' | 'daftar' }) {
  const { signIn } = useAuth();
  const meta = useMeta();
  const { busy, run } = useAction();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'pengunjung' });
  const register = mode === 'daftar';
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value });

  const submit = (body: object, path: string) =>
    run(async () => {
      const session = await api<{ token: string; user: User }>(path, { body });
      signIn(session);
      window.location.href = safeNext(homeFor[session.user.role]);
    });

  return (
    <div className="page !max-w-sm space-y-6">
      <h1 className="text-3xl font-extrabold">{register ? 'Buat akun' : 'Masuk'}</h1>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit(register ? form : { email: form.email, password: form.password }, register ? '/auth/register' : '/auth/login');
        }}
      >
        {register && (
          <fieldset className="grid grid-cols-2 gap-2">
            <legend className="label">Saya ingin</legend>
            {[['pengunjung', 'Beli tiket'], ['organizer', 'Jual tiket']].map(([value, label]) => (
              <label key={value} className="cursor-pointer rounded-lg border border-line p-3 text-center text-sm font-bold has-[:checked]:border-cobalt has-[:checked]:bg-cobalt-soft">
                <input type="radio" name="role" value={value} checked={form.role === value} onChange={set('role')} className="sr-only" />
                {label}
              </label>
            ))}
          </fieldset>
        )}
        {register && <Field label="Nama"><input className="input" required minLength={2} autoComplete="name" value={form.name} onChange={set('name')} /></Field>}
        <Field label="Email"><input className="input" type="email" required autoComplete="email" value={form.email} onChange={set('email')} /></Field>
        <Field label="Password" hint={register ? 'Minimal 8 karakter' : undefined}>
          <input className="input" type="password" required minLength={register ? 8 : 1} autoComplete={register ? 'new-password' : 'current-password'} value={form.password} onChange={set('password')} />
        </Field>
        <button className="btn-primary w-full !py-3" disabled={busy}>{register ? 'Buat akun' : 'Masuk'}</button>
      </form>
      <p className="text-center text-sm text-muted">
        {register ? 'Sudah punya akun? ' : 'Belum punya akun? '}
        <Link href={register ? '/masuk' : '/daftar'} className="font-bold text-cobalt">{register ? 'Masuk' : 'Daftar'}</Link>
      </p>

      {/* Hanya tampil di mode simulasi, tidak pernah saat pembayaran asli aktif. */}
      {!register && meta?.paymentMode === 'simulator' && (
        <div className="panel">
          <p className="text-sm font-bold">Akun demo</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {demoAccounts.map(([label, email]) => (
              <button key={email} className="btn-secondary !px-3 !py-1.5 !text-xs" disabled={busy} onClick={() => submit({ email, password: 'demo1234' }, '/auth/login')}>{label}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
