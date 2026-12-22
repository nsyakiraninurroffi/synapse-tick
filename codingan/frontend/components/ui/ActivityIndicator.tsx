'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { getActivity, subscribe } from '@/lib/activity';

/** Bilah progres di atas layar saat pindah halaman atau mengambil data, plus pesan saat menyimpan atau lambat. */
export default function ActivityIndicator() {
  const path = usePathname();
  const { pending, saving } = useSyncExternalStore(subscribe, getActivity, getActivity);
  const [moving, setMoving] = useState(false);
  const [slow, setSlow] = useState(false);
  const busy = moving || pending > 0;

  useEffect(() => setMoving(false), [path]);

  useEffect(() => {
    let giveUp: ReturnType<typeof setTimeout>;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented && !(e.target as Element).closest?.('a[href^="/"]')) return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      setMoving(true);
      clearTimeout(giveUp);
      giveUp = setTimeout(() => setMoving(false), 15000);
    };
    // Fase capture: next/link memanggil preventDefault sebelum event sampai ke document.
    document.addEventListener('click', onClick, true);
    return () => { document.removeEventListener('click', onClick, true); clearTimeout(giveUp); };
  }, []);

  useEffect(() => {
    setSlow(false);
    if (!busy) return;
    const t = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(t);
  }, [busy]);

  const message = slow ? 'Masih memuat, mohon tunggu' : saving > 0 ? 'Memproses' : moving ? 'Membuka halaman' : '';

  return (
    <>
      {busy && <div className="route-progress" aria-hidden="true" />}
      {message && (
        <div role="status" className="pointer-events-none fixed bottom-5 left-1/2 z-[120] flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold text-fg shadow-lg" style={{ background: 'var(--sheet-bg)', borderColor: 'var(--glass-border)' }}>
          <Loader2 className="h-4 w-4 animate-spin text-accent-ink" />{message}…
        </div>
      )}
    </>
  );
}
