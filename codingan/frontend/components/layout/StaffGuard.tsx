'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';

const ALLOWED = ['/dashboard/staff', '/login', '/register', '/auth', '/help', '/contact', '/privacy', '/terms'];

// Baru dihitung setelah mount: server tidak tahu siapa yang login, jadi render pertama harus sama.
function useIsStaff() {
  const staff = useAuthStore((s) => s.isAuthenticated && s.user?.role === 'staff');
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted && staff;
}

/** Akun petugas yang membuka halaman pembeli (event, tiket, wallet) dikembalikan ke pemindai. */
export function StaffPagesOnly({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const blocked = useIsStaff() && !ALLOWED.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  useEffect(() => {
    if (blocked) router.replace('/dashboard/staff');
  }, [blocked, router]);

  return blocked ? <div className="min-h-screen" /> : <>{children}</>;
}

export function HiddenForStaff({ children }: { children: React.ReactNode }) {
  return useIsStaff() ? null : <>{children}</>;
}
