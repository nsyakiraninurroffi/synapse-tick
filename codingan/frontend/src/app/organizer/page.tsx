'use client';

import Link from 'next/link';
import { useApi } from '@/lib/hooks';
import { dateTime, rupiah } from '@/lib/format';
import type { OwnedEvent } from '@/lib/types';
import { Empty, Failure, Guard, Loading, Stat } from '@/components/ui';

const statusTag = { draft: ['Draf', 'bg-wash text-muted'], published: ['Tayang', 'bg-leaf-soft text-leaf'], cancelled: ['Dibatalkan', 'bg-brick-soft text-brick'] };

function Dashboard() {
  const events = useApi<OwnedEvent[]>('/organizer/events');
  const finance = useApi<{ earned: number; available: number }>('/organizer/finance');
  if (events.error) return <Failure message={events.error} retry={events.reload} />;
  if (!events.data) return <Loading />;

  return (
    <div className="page space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Event saya</h1>
        <Link href="/organizer/event/baru" className="btn-primary">Buat event</Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:max-w-xl">
        <Stat label="Total penjualan" value={rupiah(finance.data?.earned ?? 0)} />
        <Stat label="Bisa dicairkan" value={rupiah(finance.data?.available ?? 0)} />
      </div>
      {events.data.length === 0 ? <Empty title="Belum ada event">Buat event pertamamu, simpan sebagai draf, lalu tayangkan.</Empty> : (
        <ul className="divide-y divide-line border-y border-line">
          {events.data.map((e) => {
            const sold = e.ticketTypes.reduce((s, t) => s + t.reserved, 0);
            const quota = e.ticketTypes.reduce((s, t) => s + t.quota, 0);
            return (
              <li key={e.id}>
                <Link href={`/organizer/event/${e.id}`} className="flex flex-wrap items-center justify-between gap-3 py-4 hover:text-cobalt">
                  <span><strong className="block font-display text-lg">{e.title}</strong><span className="text-sm text-muted">{dateTime(e.startsAt)}, {e.city}</span></span>
                  <span className="flex items-center gap-4 text-sm"><span className="tabular-nums">{sold} / {quota} tiket</span><span className={`tag ${statusTag[e.status][1]}`}>{statusTag[e.status][0]}</span></span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function OrganizerPage() {
  return <Guard role="organizer"><Dashboard /></Guard>;
}
