'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAction, useApi } from '@/lib/hooks';
import { clock, dateTime } from '@/lib/format';
import { Empty, Failure, Guard, Loading } from '@/components/ui';
import { CodeInput } from '@/components/ui/QrScanner';

interface GateEvent { id: string; title: string; venue: string; startsAt: string }
interface Stats { inside: number; total: number; recent: { id: string; result: string; offline: boolean; scannedAt: string; holderName: string | null; type: string | null }[] }
interface Outcome { result: string; ticket: { holderName: string; type: string; usedAt: string | null } | null }

const verdicts: Record<string, [string, string]> = {
  granted: ['Silakan masuk', 'bg-leaf-deep text-white'],
  already_used: ['Sudah dipakai', 'bg-marigold text-black'],
  expired_code: ['QR lama atau screenshot', 'bg-brick-deep text-white'],
  wrong_event: ['Tiket event lain', 'bg-brick-deep text-white'],
  not_active: ['Tiket tidak aktif', 'bg-brick-deep text-white'],
  invalid: ['Kode tidak dikenal', 'bg-brick-deep text-white'],
};

function Gate() {
  const events = useApi<GateEvent[]>('/gate/events');
  const [eventId, setEventId] = useState('');
  const stats = useApi<Stats>(eventId ? `/gate/events/${eventId}/stats` : null);
  const [outcome, setOutcome] = useState<Outcome>();
  const { busy, run } = useAction();

  useEffect(() => { if (events.data?.length && !eventId) setEventId(events.data[0].id); }, [events.data, eventId]);
  useEffect(() => {
    const timer = setInterval(stats.reload, 5000);
    return () => clearInterval(timer);
  }, [stats.reload]);

  if (events.error) return <Failure message={events.error} retry={events.reload} />;
  if (!events.data) return <Loading />;
  if (!events.data.length) return <div className="page"><Empty title="Belum ada tugas gate">Minta organizer menambahkan akunmu sebagai petugas.</Empty></div>;

  const scan = (code: string) =>
    run(async () => {
      setOutcome(undefined);
      setOutcome(await api<Outcome>('/gate/scan', { body: { eventId, code } }));
      await stats.reload();
    });

  const verdict = outcome && verdicts[outcome.result];

  return (
    <div className="page grid gap-6 md:grid-cols-2">
      <div className="space-y-4">
        <h1 className="text-3xl font-extrabold">Gate</h1>
        <select className="input" aria-label="Event" value={eventId} onChange={(e) => { setEventId(e.target.value); setOutcome(undefined); }}>
          {events.data.map((e) => <option key={e.id} value={e.id}>{e.title}, {dateTime(e.startsAt)}</option>)}
        </select>
        <CodeInput onCode={scan} label="Tempel kode tiket" disabled={busy} />
        <div role="status" aria-live="assertive">
          {verdict && (
            <div className={`rounded-2xl p-6 text-center ${verdict[1]}`}>
              <p className="font-display text-4xl font-extrabold">{verdict[0]}</p>
              {outcome.ticket && <p className="mt-2 text-lg font-bold">{outcome.ticket.holderName}, {outcome.ticket.type}</p>}
              {outcome.result === 'already_used' && outcome.ticket?.usedAt && <p>Masuk pertama pukul {clock(outcome.ticket.usedAt)}</p>}
            </div>
          )}
        </div>
      </div>
      <div className="space-y-4">
        <div className="panel">
          <p className="text-sm text-muted">Sudah di dalam</p>
          <p className="font-display text-5xl font-extrabold tabular-nums">{stats.data?.inside ?? 0}<span className="text-2xl text-muted"> dari {stats.data?.total ?? 0}</span></p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-wash">
            <div className="h-full bg-leaf" style={{ width: `${stats.data?.total ? (stats.data.inside / stats.data.total) * 100 : 0}%` }} />
          </div>
        </div>
        <div className="panel">
          <h2 className="font-bold">Pemindaian terakhir</h2>
          <ul className="mt-2 divide-y divide-line text-sm">
            {stats.data?.recent.map((s) => (
              <li key={s.id} className="flex justify-between gap-3 py-2">
                <span>{s.holderName ?? 'Tidak dikenal'}{s.offline && <span className="text-muted"> (offline)</span>}</span>
                <span className={s.result === 'granted' ? 'font-bold text-leaf' : 'font-bold text-brick'}>{verdicts[s.result]?.[0]}</span>
                <span className="tabular-nums text-muted">{clock(s.scannedAt)}</span>
              </li>
            ))}
            {!stats.data?.recent.length && <li className="py-2 text-muted">Belum ada pemindaian.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}

export default function GatePage() {
  return <Guard role={['staff', 'organizer']}><Gate /></Guard>;
}
