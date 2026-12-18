'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useAction, useApi, useMeta, useNow } from '@/lib/hooks';
import { clock, dateLong, dateTime, onColor } from '@/lib/format';
import type { Ticket } from '@/lib/types';
import { Failure, Guard, Loading } from '@/components/ui';

/** QR hidup: kode baru diambil tiap habis masa berlakunya, jadi screenshot cepat basi. */
function LiveCode({ ticketId }: { ticketId: string }) {
  const [code, setCode] = useState<{ code: string; expiresAt: string }>();
  const [error, setError] = useState('');
  const now = useNow(500);
  const meta = useMeta();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const load = async () => {
      try {
        const next = await api<{ code: string; expiresAt: string }>(`/tickets/${ticketId}/code`);
        if (stopped) return;
        setCode(next);
        setError('');
        timer = setTimeout(load, Math.max(1000, new Date(next.expiresAt).getTime() - Date.now()));
      } catch (e) {
        if (stopped) return;
        setCode(undefined);
        setError((e as Error).message);
        timer = setTimeout(load, 5000);
      }
    };
    load();
    return () => { stopped = true; clearTimeout(timer); };
  }, [ticketId]);

  const seconds = code ? Math.max(0, Math.ceil((new Date(code.expiresAt).getTime() - now) / 1000)) : 0;

  return (
    <div className="text-center">
      {code ? <QRCodeSVG value={code.code} size={240} marginSize={2} className="mx-auto h-auto w-full max-w-[240px]" /> : <div className="mx-auto flex aspect-square max-w-[240px] items-center justify-center rounded-lg bg-wash p-4 text-sm text-muted">{error || 'Menyiapkan QR'}</div>}
      <div className="mx-auto mt-2 h-1.5 max-w-[240px] overflow-hidden rounded-full bg-wash">
        <div className="h-full bg-cobalt transition-all" style={{ width: `${Math.min(100, (seconds / 30) * 100)}%` }} />
      </div>
      <p className="mt-2 text-xs text-muted">QR berganti dalam {seconds} detik. Tunjukkan layar ini di gerbang.</p>
      {meta?.paymentMode === 'simulator' && code && (
        <button className="mt-1 text-xs font-bold text-cobalt" onClick={() => navigator.clipboard?.writeText(code.code).then(() => toast.success('Kode disalin. Tempel di halaman Gate.'))}>
          Salin kode (khusus demo)
        </button>
      )}
    </div>
  );
}

function TicketView() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: ticket, error, reload } = useApi<Ticket>(`/tickets/${id}`);
  const [email, setEmail] = useState('');
  const { busy, run } = useAction();

  // Status berubah menjadi "sudah dipakai" begitu dipindai di gerbang.
  useEffect(() => {
    const timer = setInterval(reload, 4000);
    return () => clearInterval(timer);
  }, [reload]);

  if (error) return <Failure message={error} />;
  if (!ticket) return <Loading />;

  const transfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirm(`Transfer tiket ke ${email}? Setelah dikirim, tiket ini tidak bisa kamu ambil lagi.`)) return;
    run(async () => {
      await api(`/tickets/${id}/transfer`, { body: { email } });
      router.push('/tiket');
    }, 'Tiket ditransfer');
  };

  return (
    <div className="min-h-[80vh] bg-wash">
      <div className="page !max-w-sm">
        <Link href="/tiket" className="text-sm font-semibold text-cobalt">Semua tiket</Link>
        <article className="mt-3 rounded-2xl border border-line bg-surface">
          <header className="rounded-t-2xl p-5" style={{ background: ticket.type.color, color: onColor(ticket.type.color) }}>
            <p className="text-sm font-bold">{ticket.type.name}</p>
            <h1 className="mt-1 text-3xl font-extrabold leading-none">{ticket.event.title}</h1>
          </header>
          <dl className="grid grid-cols-2 gap-4 p-5 text-sm">
            {ticket.seat && <div className="col-span-2 rounded-lg bg-wash p-3"><dt className="text-muted">Kursi</dt><dd className="text-lg font-bold">Blok {ticket.seat.section} · Baris {ticket.seat.row} · Kursi {ticket.seat.number}</dd></div>}
            <div className="col-span-2"><dt className="text-muted">Pemegang</dt><dd className="text-lg font-bold">{ticket.holderName}</dd></div>
            <div><dt className="text-muted">Tanggal</dt><dd className="font-semibold">{dateLong(ticket.event.startsAt)}</dd></div>
            <div><dt className="text-muted">Gerbang</dt><dd className="font-semibold">{clock(ticket.event.doorsAt ?? ticket.event.startsAt)}</dd></div>
            <div className="col-span-2"><dt className="text-muted">Tempat</dt><dd className="font-semibold">{ticket.event.venue}, {ticket.event.city}</dd></div>
          </dl>
          <div className="tear" />
          <div className="p-5">
            {ticket.status === 'active' ? <LiveCode ticketId={ticket.id} /> : (
              <p className="rounded-lg bg-wash p-6 text-center font-bold">
                {ticket.status === 'used' ? `Sudah masuk pada ${dateTime(ticket.usedAt!)}` : 'Tiket ini tidak berlaku'}
              </p>
            )}
          </div>
        </article>

        {ticket.status === 'active' && (
          <details className="panel mt-4">
            <summary className="cursor-pointer font-bold">Transfer ke teman</summary>
            <form onSubmit={transfer} className="mt-3 space-y-3">
              <p className="text-sm text-muted">Temanmu harus sudah punya akun. QR lamamu langsung tidak berlaku.</p>
              <input className="input" type="email" required placeholder="Email akun teman" aria-label="Email akun teman" value={email} onChange={(e) => setEmail(e.target.value)} />
              <button className="btn-secondary w-full" disabled={busy}>Transfer tiket</button>
            </form>
          </details>
        )}
      </div>
    </div>
  );
}

export default function TicketPage() {
  return <Guard role="pengunjung"><TicketView /></Guard>;
}
