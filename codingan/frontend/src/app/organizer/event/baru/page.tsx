'use client';

import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Guard } from '@/components/ui';
import { EventForm } from '@/components/organizer/EventForm';

export default function NewEventPage() {
  const router = useRouter();
  return (
    <Guard role="organizer">
      <div className="page !max-w-3xl space-y-5">
        <h1 className="text-3xl font-extrabold">Buat event</h1>
        <p className="text-muted">Event tersimpan sebagai draf. Tayangkan setelah kamu periksa.</p>
        <EventForm
          submitLabel="Simpan draf"
          onSubmit={async (body) => {
            const event = await api<{ id: string }>('/organizer/events', { body });
            router.push(`/organizer/event/${event.id}`);
          }}
        />
      </div>
    </Guard>
  );
}
