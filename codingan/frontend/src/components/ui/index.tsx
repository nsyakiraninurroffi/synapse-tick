'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import type { Role } from '@/lib/types';

export const Loading = () => (
  <div role="status" className="page animate-pulse space-y-3">
    <span className="sr-only">Memuat</span>
    <div className="h-8 w-1/3 rounded-lg bg-wash" />
    <div className="h-40 rounded-2xl bg-wash" />
  </div>
);

export const Empty = ({ title, children }: { title: string; children?: React.ReactNode }) => (
  <div className="rounded-2xl border border-dashed border-line bg-wash/50 p-10 text-center">
    <p className="font-display text-lg font-bold">{title}</p>
    <div className="mt-2 text-sm text-muted">{children}</div>
  </div>
);

export const Failure = ({ message, retry }: { message: string; retry?: () => void }) => (
  <div className="page">
    <Empty title={message}>
      {retry && <button className="btn-secondary mt-3" onClick={retry}>Coba lagi</button>}
      <Link href="/" className="mt-3 block font-semibold text-cobalt">Kembali ke daftar event</Link>
    </Empty>
  </div>
);

export const Field = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="label">{label}</span>
    {children}
    {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
  </label>
);

export const Stat = ({ label, value, note }: { label: string; value: string | number; note?: string }) => (
  <div className="panel">
    <p className="text-sm text-muted">{label}</p>
    <p className="mt-1 font-display text-2xl font-bold tabular-nums">{value}</p>
    {note && <p className="text-xs text-muted">{note}</p>}
  </div>
);

/** Halaman untuk peran tertentu. Penegakan sebenarnya tetap di API. */
export function Guard({ role, children }: { role: Role | Role[]; children: React.ReactNode }) {
  const { user, ready } = useAuth();
  const router = useRouter();
  const path = usePathname();
  const allowed = ([] as Role[]).concat(role);

  useEffect(() => {
    if (ready && !user) router.replace(`/masuk?next=${encodeURIComponent(path)}`);
  }, [ready, user, router, path]);

  if (!ready || !user) return <Loading />;
  if (!allowed.includes(user.role)) return <Failure message="Halaman ini bukan untuk jenis akunmu." />;
  return <>{children}</>;
}
