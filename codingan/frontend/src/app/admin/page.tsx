'use client';

import { api } from '@/lib/api';
import { useAction, useApi } from '@/lib/hooks';
import { dateTime, rupiah } from '@/lib/format';
import { Failure, Guard, Loading, Stat } from '@/components/ui';

interface Overview {
  gmv: number; platformFee: number; paidOrders: number; publishedEvents: number;
  users: { role: string; count: number }[];
  payouts: { id: string; amount: number; bankName: string; accountNumber: string; accountName: string; status: string; createdAt: string; organizer: { name: string } }[];
  recentUsers: { id: string; name: string; email: string; role: string; createdAt: string }[];
}

function Admin() {
  const { data, error, reload } = useApi<Overview>('/admin/overview');
  const { busy, run } = useAction();
  if (error) return <Failure message={error} retry={reload} />;
  if (!data) return <Loading />;

  const decide = (id: string, action: 'approve' | 'reject') => {
    const note = action === 'reject' ? prompt('Alasan penolakan') : '';
    if (note === null) return;
    run(async () => { await api(`/admin/payouts/${id}`, { body: { action, note } }); await reload(); }, action === 'approve' ? 'Disetujui' : 'Ditolak');
  };

  return (
    <div className="page space-y-6">
      <h1 className="text-3xl font-extrabold">Ringkasan platform</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Nilai transaksi" value={rupiah(data.gmv)} note={`${data.paidOrders} pesanan lunas`} />
        <Stat label="Biaya layanan" value={rupiah(data.platformFee)} />
        <Stat label="Event tayang" value={data.publishedEvents} />
        <Stat label="Pengguna" value={data.users.reduce((s, u) => s + u.count, 0)} note={data.users.map((u) => `${u.count} ${u.role}`).join(', ')} />
      </div>
      <section className="panel">
        <h2 className="font-bold">Pengajuan pencairan</h2>
        <ul className="mt-2 divide-y divide-line text-sm">
          {data.payouts.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span><strong>{p.organizer.name}: {rupiah(p.amount)}</strong><span className="block text-muted">{p.bankName} {p.accountNumber} a.n. {p.accountName}, {dateTime(p.createdAt)}</span></span>
              {p.status === 'pending' ? (
                <span className="flex gap-2">
                  <button className="btn-primary !py-1.5" disabled={busy} onClick={() => decide(p.id, 'approve')}>Setujui</button>
                  <button className="btn-danger !py-1.5" disabled={busy} onClick={() => decide(p.id, 'reject')}>Tolak</button>
                </span>
              ) : <span className="font-semibold">{p.status === 'approved' ? 'Disetujui' : 'Ditolak'}</span>}
            </li>
          ))}
          {!data.payouts.length && <li className="py-2 text-muted">Belum ada pengajuan.</li>}
        </ul>
      </section>
      <section className="panel overflow-x-auto">
        <h2 className="font-bold">Pengguna terbaru</h2>
        <table className="mt-2 w-full text-left text-sm">
          <tbody className="divide-y divide-line">
            {data.recentUsers.map((u) => <tr key={u.id}><td className="py-2 pr-3 font-semibold">{u.name}</td><td className="pr-3">{u.email}</td><td className="pr-3">{u.role}</td><td className="whitespace-nowrap text-muted">{dateTime(u.createdAt)}</td></tr>)}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export default function AdminPage() {
  return <Guard role="admin"><Admin /></Guard>;
}
