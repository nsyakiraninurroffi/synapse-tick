'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useAction, useApi } from '@/lib/hooks';
import { dateTime } from '@/lib/format';
import type { OwnedEvent } from '@/lib/types';
import { Failure, Guard, Loading } from '@/components/ui';
import { EventForm } from '@/components/organizer/EventForm';
import { Overview, Promos, Team } from '@/components/organizer/ManageTabs';

const tabs = ['Ringkasan', 'Ubah', 'Promo', 'Tim'] as const;

function Manage() {
  const { id } = useParams<{ id: string }>();
  const { data: event, error, reload } = useApi<OwnedEvent>(`/organizer/events/${id}`);
  const [tab, setTab] = useState<(typeof tabs)[number]>('Ringkasan');
  const { busy, run } = useAction();

  if (error) return <Failure message={error} retry={reload} />;
  if (!event) return <Loading />;

  const publish = (published: boolean) =>
    run(async () => { await api(`/organizer/events/${id}/publish`, { body: { published } }); await reload(); }, published ? 'Event ditayangkan' : 'Event disembunyikan');

  const cancel = () => {
    if (confirm(`Batalkan "${event.title}"? Semua tiket hangus dan uang pembeli dikembalikan ke saldo mereka. Ini tidak bisa diurungkan.`)) {
      run(async () => { await api(`/organizer/events/${id}/cancel`, { method: 'POST' }); await reload(); }, 'Event dibatalkan dan dana dikembalikan');
    }
  };

  return (
    <div className="page space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">{event.title}</h1>
          <p className="text-muted">{dateTime(event.startsAt)} di {event.venue}</p>
        </div>
        {event.status !== 'cancelled' && (
          <div className="flex flex-wrap gap-2">
            {event.status === 'published' && <Link href={`/event/${id}`} className="btn-secondary">Lihat halaman</Link>}
            <button className={event.status === 'draft' ? 'btn-primary' : 'btn-secondary'} disabled={busy} onClick={() => publish(event.status === 'draft')}>
              {event.status === 'draft' ? 'Tayangkan' : 'Sembunyikan'}
            </button>
            <button className="btn-danger" disabled={busy} onClick={cancel}>Batalkan event</button>
          </div>
        )}
      </div>
      <div role="tablist" className="flex gap-5 overflow-x-auto border-b border-line">
        {tabs.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className="border-b-2 border-transparent py-2 text-sm font-bold text-muted aria-selected:border-cobalt aria-selected:text-ink">{t}</button>
        ))}
      </div>
      {tab === 'Ringkasan' && <Overview eventId={id} />}
      {tab === 'Ubah' && (
        <EventForm event={event} submitLabel="Simpan perubahan" onSubmit={async (body) => { await api(`/organizer/events/${id}`, { method: 'PUT', body }); await reload(); toast.success('Perubahan disimpan'); }} />
      )}
      {tab === 'Promo' && <Promos eventId={id} />}
      {tab === 'Tim' && <Team eventId={id} />}
    </div>
  );
}

export default function ManageEventPage() {
  return <Guard role="organizer"><Manage /></Guard>;
}
