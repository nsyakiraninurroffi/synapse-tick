'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import type { Role } from '@/lib/types';

const links: Record<Role | 'guest', [string, string][]> = {
  guest: [['/', 'Event']],
  pengunjung: [['/', 'Event'], ['/tiket', 'Tiket saya'], ['/dompet', 'Saldo']],
  organizer: [['/organizer', 'Event saya'], ['/organizer/pencairan', 'Pencairan'], ['/gate', 'Gate'], ['/', 'Halaman publik']],
  staff: [['/gate', 'Gate']],
  vendor: [['/booth', 'Kasir booth']],
  admin: [['/admin', 'Admin'], ['/', 'Halaman publik']],
};

export function Header() {
  const { user, ready, signOut } = useAuth();
  const path = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 px-4 sm:px-6">
        <Link href="/" className="py-3.5 font-display text-xl font-extrabold tracking-tight">
          Synapse<span className="text-cobalt">Tick</span>
        </Link>
        <nav className="order-3 -mx-4 flex w-full gap-5 overflow-x-auto px-4 sm:order-none sm:mx-0 sm:w-auto sm:px-0">
          {links[user?.role ?? 'guest'].map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? 'page' : undefined}
              className="whitespace-nowrap border-b-2 border-transparent py-3 text-sm font-semibold text-muted hover:text-ink aria-[current=page]:border-cobalt aria-[current=page]:text-ink"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3 py-2">
          {ready && (user ? (
            <>
              <span className="hidden max-w-40 truncate text-sm text-muted md:inline">{user.name}</span>
              <button className="btn-secondary !py-1.5" onClick={signOut}>Keluar</button>
            </>
          ) : (
            <>
              <Link href="/daftar" className="text-sm font-semibold text-muted hover:text-ink">Daftar</Link>
              <Link href="/masuk" className="btn-primary !py-1.5">Masuk</Link>
            </>
          ))}
        </div>
      </div>
    </header>
  );
}
