'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import DashboardShell from '@/components/layout/DashboardShell';
import { staffNavItems } from '@/components/scanner/staffNav';
import { gateAPI } from '@/lib/api';

interface Entry {
  id: string;
  checkInAt: string | null;
  holder: string;
  event: string;
  kategori: string;
}

const time = (value: string | null) =>
  value ? new Date(value).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-';

/** Daftar pengunjung yang sudah check-in, diambil dari server (sama di semua perangkat petugas). */
export default function CheckInHistoryPage() {
  const router = useRouter();
  const [data, setData] = useState<{ today: number; total: number; entries: Entry[] } | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    gateAPI
      .history()
      .then((res) => {
        setData(res.data.data);
        setError('');
      })
      .catch((err) => setError(err.response?.data?.message || 'Riwayat tidak bisa dimuat. Pastikan server menyala.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      router.replace('/login');
      return;
    }
    load();
  }, [load, router]);

  return (
    <DashboardShell
      title="Riwayat masuk"
      subtitle={data ? `${data.today} orang masuk hari ini, ${data.total} seluruhnya.` : 'Pengunjung yang sudah check-in.'}
      navItems={staffNavItems}
      actions={
        <button type="button" onClick={load} disabled={loading} className="btn-secondary btn-sm">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Muat ulang
        </button>
      }
    >
      <div className="glass rounded-2xl p-4 sm:p-6">
        {error && <p className="py-6 text-center text-sm text-red-600 dark:text-red-400">{error}</p>}
        {!error && !data && <p className="py-6 text-center text-sm text-fg/60">Memuat riwayat…</p>}
        {!error && data?.entries.length === 0 && (
          <p className="py-6 text-center text-sm text-fg/60">Belum ada yang masuk. Scan tiket pertama di menu Scan Tiket.</p>
        )}
        {!error && !!data?.entries.length && (
          <ul className="divide-y" style={{ borderColor: 'var(--divider)' }}>
            {data.entries.map((entry) => (
              <li key={entry.id} className="flex items-baseline justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{entry.holder}</p>
                  <p className="truncate text-xs text-fg/60">{entry.kategori}, {entry.event}</p>
                </div>
                <p className="shrink-0 text-xs tabular-nums text-fg/70">{time(entry.checkInAt)}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </DashboardShell>
  );
}
