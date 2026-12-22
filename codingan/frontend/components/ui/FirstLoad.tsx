'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getActivity, subscribe } from '@/lib/activity';
import PageLoader from '@/components/ui/PageLoader';

/**
 * Menampilkan animasi memuat sampai data pertama halaman sampai, supaya angka kosong ("Rp 0") tidak
 * terlihat seperti data asli. Isi halaman tetap terpasang agar request-nya berjalan.
 */
function Gate({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    // Ditunggu sebentar: request berantai membuat hitungan sempat nol di antaranya.
    const check = () => {
      clearTimeout(timer);
      if (getActivity().pending === 0) timer = setTimeout(() => setReady(true), 200);
    };
    const stop = subscribe(check);
    check();
    const limit = setTimeout(() => setReady(true), 12000);
    return () => { stop(); clearTimeout(timer); clearTimeout(limit); };
  }, []);

  return (
    <>
      {!ready && <PageLoader label="Mengambil data" className="min-h-screen" />}
      {/* h-0, bukan display:none, agar peta, grafik, dan kamera tetap bisa mengukur lebarnya. */}
      <div className={ready ? undefined : 'h-0 overflow-hidden opacity-0'} aria-hidden={!ready}>{children}</div>
    </>
  );
}

export default function FirstLoad({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  // Gerbang scan tidak menunggu data, jadi kameranya langsung tampil.
  if (path === '/dashboard/staff') return <>{children}</>;
  return <Gate key={path}>{children}</Gate>;
}
