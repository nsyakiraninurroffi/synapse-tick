'use client';

import PurchaseRules from '@/components/tickets/PurchaseRules';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import { ArrowLeft, ChevronLeft, ChevronRight, List, Maximize2, Minimize2, Minus, X } from 'lucide-react';
import { promoAPI, ticketAPI } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { createStadium, type Mode, type Stadium, type StadiumLayout } from '@/lib/stadium3d';
import Portal from './Portal';

export interface SeatCategory { id: string; name: string; price: number; color: string }
export interface SeatMapData { layout: StadiumLayout; taken: string[]; maxTicketPerUser: number }
export interface SeatEvent { id: string; title: string; venue: string; startsAt: string; minAge?: number | null; terms?: string | null }

const rupiah = (n: number) => `Rp ${Math.round(n).toLocaleString('id-ID')}`;
const parseKey = (key: string) => {
  const [section, row, number] = key.split(':');
  return { section, row: Number(row), number: Number(number) };
};
const apiMessage = (err: any, fallback: string) => err?.response?.data?.message || fallback;

interface Tip { x: number; y: number; title: string; lines: string[] }

export function SeatPicker({ event, categories, data, reload }: {
  event: SeatEvent; categories: SeatCategory[]; data: SeatMapData; reload: () => void;
}) {
  // Elemen 3D berada di dalam Portal yang baru ada setelah mount, jadi dipegang sebagai state.
  const [hostEl, setHostEl] = useState<HTMLDivElement | null>(null);
  const shell = useRef<HTMLDivElement>(null);
  const [stadium, setStadium] = useState<Stadium>();
  const [mode, setMode] = useState<Mode>('overview');
  const [sectionCode, setSectionCode] = useState<string>();
  const [seatKey, setSeatKey] = useState<string>();
  const [selected, setSelected] = useState<string[]>([]);
  const [tip, setTip] = useState<Tip | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const [full, setFull] = useState(false);
  const { user, isAuthenticated } = useAuthStore();
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  // Posisi kamera dipertahankan saat scene dibangun ulang karena tema berganti.
  const view = useRef<{ section?: string; seat?: string }>({});

  const maxPerUser = data.maxTicketPerUser;
  const taken = useMemo(() => new Set(data.taken), [data.taken]);
  const typeOf = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const colors = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c.color])), [categories]);
  const title = event.title.split(':')[0];

  // Callback 3D memakai nilai terbaru lewat ref supaya scene tidak dibuat ulang.
  const live = useRef({ taken, selected, mode, typeOf });
  live.current = { taken, selected, mode, typeOf };
  const stadiumRef = useRef<Stadium>();
  // Denah tidak berubah selama halaman terbuka; polling hanya memperbarui kursi terjual.
  const layout = useRef(data.layout).current;

  const goSection = useCallback((code: string) => {
    setMode('section'); setSectionCode(code); setSeatKey(undefined); setTip(null); setListOpen(false);
    stadiumRef.current?.showSection(code);
  }, []);
  const goSeat = useCallback((key: string) => {
    setMode('seat'); setSectionCode(key.split(':')[0]); setSeatKey(key); setTip(null);
    stadiumRef.current?.showSeat(key);
  }, []);
  const goOverview = useCallback(() => {
    setMode('overview'); setSectionCode(undefined); setSeatKey(undefined); setTip(null);
    stadiumRef.current?.showOverview();
  }, []);

  useEffect(() => {
    if (!hostEl || !resolvedTheme) return;
    const s = createStadium(hostEl, {
      layout,
      colors,
      stageTitle: title,
      day: resolvedTheme === 'light',
      callbacks: {
        hoverSection(code, x, y) {
          const section = code ? stadiumRef.current?.sections.get(code) : null;
          if (!code || !section) return setTip((t) => (t?.title.startsWith('Blok') ? null : t));
          if (section.closed) return setTip({ x, y, title: `Blok ${code}`, lines: ['Ditutup untuk konser ini'] });
          const free = section.seats.filter((seat) => !live.current.taken.has(seat.key)).length;
          const type = live.current.typeOf.get(section.tier.typeId);
          setTip({ x, y, title: `Blok ${code} · ${section.tier.name}`, lines: [free ? `${free} kursi tersedia, ${rupiah(type?.price ?? 0)} per kursi` : 'Semua kursi terjual'] });
        },
        hoverSeat(key, x, y) {
          if (!key) return setTip((t) => (t?.title.startsWith('Baris') ? null : t));
          const seat = stadiumRef.current?.seats.get(key);
          if (!seat) return;
          const sold = live.current.taken.has(key);
          const price = live.current.typeOf.get(seat.tier.typeId)?.price ?? 0;
          setTip({ x, y, title: `Baris ${seat.row} · Kursi ${seat.number}`, lines: [sold ? 'Sudah terjual' : live.current.selected.includes(key) ? 'Ada di pilihanmu' : rupiah(price)] });
        },
        pickSection: (code) => goSection(code),
        pickSeat(key) {
          if (live.current.taken.has(key)) return toast.error('Kursi ini sudah terjual. Pilih kursi lain.');
          goSeat(key);
        },
      },
    });
    stadiumRef.current = s;
    setStadium(s);
    // ?blok=101 datang dari stadion di beranda.
    const asked = new URLSearchParams(window.location.search).get('blok');
    const { section: wasSection, seat: wasSeat } = view.current;
    if (wasSeat) s.showSeat(wasSeat);
    else if (wasSection) s.showSection(wasSection);
    else if (asked && s.sections.get(asked) && !s.sections.get(asked)!.closed) goSection(asked);
    return () => { s.dispose(); stadiumRef.current = undefined; };
    // Scene dibangun sekali per denah (dan sekali per elemen host).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, hostEl, resolvedTheme]);
  view.current = { section: sectionCode, seat: seatKey };

  useEffect(() => stadium?.setTaken(taken), [stadium, taken]);
  useEffect(() => stadium?.setSelected(new Set(selected)), [stadium, selected]);

  // Pilihan disimpan di sessionStorage supaya tidak hilang saat pembeli harus login dulu.
  const storeKey = `synapsetick.seats.${event.id}`;
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storeKey) ?? '[]') as string[];
      setSelected(saved.filter((k) => !data.taken.includes(k)).slice(0, maxPerUser));
    } catch { /* abaikan */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { try { sessionStorage.setItem(storeKey, JSON.stringify(selected)); } catch { /* abaikan */ } }, [selected, storeKey]);
  useEffect(() => {
    const timer = setInterval(reload, 15000);
    return () => clearInterval(timer);
  }, [reload]);
  useEffect(() => {
    const lost = selected.filter((k) => taken.has(k));
    if (!lost.length) return;
    setSelected((cur) => cur.filter((k) => !taken.has(k)));
    toast.error(`Kursi ${lost.map((k) => { const p = parseKey(k); return `${p.section}/${p.row}/${p.number}`; }).join(', ')} baru saja dibeli orang lain.`);
  }, [taken, selected]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || checkout || listOpen) return;
      if (live.current.mode === 'seat' && sectionCode) goSection(sectionCode);
      else if (live.current.mode === 'section') goOverview();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sectionCode, checkout, listOpen, goSection, goOverview]);
  useEffect(() => {
    const onChange = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const section = sectionCode ? stadium?.sections.get(sectionCode) : undefined;
  const seat = seatKey ? stadium?.seats.get(seatKey) : undefined;
  const type = (seat ?? section)?.tier ? typeOf.get((seat ?? section)!.tier.typeId) : undefined;
  const sectionFree = (code: string) => stadium?.sections.get(code)?.seats.filter((s) => !taken.has(s.key)).length ?? 0;
  const isSelected = seatKey ? selected.includes(seatKey) : false;

  const toggle = () => {
    if (!seatKey) return;
    if (isSelected) return setSelected((cur) => cur.filter((k) => k !== seatKey));
    if (selected.length >= maxPerUser) return toast.error(`Maksimal ${maxPerUser} kursi per akun.`);
    setSelected((cur) => [...cur, seatKey]);
  };
  const neighbour = (step: number) => {
    if (!seat || !section) return;
    const next = section.seats.find((s) => s.row === seat.row && s.number === seat.number + step);
    if (next) goSeat(next.key);
  };

  const subtotal = selected.reduce((sum, k) => sum + (typeOf.get(stadium?.seats.get(k)?.tier.typeId ?? '')?.price ?? 0), 0);
  const proceed = () => {
    if (!isAuthenticated) {
      toast('Masuk dulu untuk melanjutkan. Pilihan kursimu tetap tersimpan, buka lagi halaman ini setelah login.');
      return router.push('/login');
    }
    if (user && user.role !== 'pengunjung') return toast.error('Masuk dengan akun pengunjung untuk membeli tiket.');
    setCheckout(true);
  };

  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else shell.current?.requestFullscreen?.().catch(() => {});
  };

  const when = new Date(event.startsAt).toLocaleString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <Portal>
    <div ref={shell} className="fixed inset-0 z-[70] overflow-hidden bg-[#dde3e8] text-fg dark:bg-[#250921]">
      <div ref={setHostEl} className="absolute inset-0" />

      {/* atas */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 bg-gradient-to-b from-white/85 to-transparent dark:from-black/70 p-4 sm:p-6">
        <div className="pointer-events-auto flex items-center gap-3">
          <Link href={`/event/${event.id}`} aria-label="Kembali ke halaman event" className="grid h-10 w-10 place-items-center rounded-full bg-fg/10 hover:bg-fg/20"><ArrowLeft className="h-5 w-5" /></Link>
          <div>
            <p className="font-display text-base font-bold leading-tight sm:text-xl">{event.venue}</p>
            <p className="hidden text-xs text-fg/65 sm:block">Pilih kursi</p>
          </div>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-bold">{title}</p>
            <p className="text-xs text-fg/65">{when}</p>
          </div>
          <button type="button" onClick={() => setListOpen(true)} className="flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-md bg-fg/10 px-4 text-sm font-semibold hover:bg-fg/20"><List className="h-4 w-4" />Daftar blok</button>
          <button type="button" onClick={toggleFull} aria-label={full ? 'Keluar layar penuh' : 'Layar penuh'} className="hidden h-10 w-10 place-items-center rounded-full bg-fg/10 hover:bg-fg/20 sm:grid">{full ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}</button>
        </div>
      </div>

      {/* keranjang */}
      {selected.length > 0 && !checkout && (
        <div className="absolute left-1/2 top-[4.5rem] z-10 flex -translate-x-1/2 items-center gap-3 rounded-full border border-fg/15 bg-white/85 dark:bg-black/70 py-1.5 pl-5 pr-1.5 sm:top-5">
          <span className="text-sm"><b className="tabular-nums">{selected.length}</b> kursi · <b>{rupiah(subtotal)}</b></span>
          <button type="button" onClick={proceed} className="rounded-md bg-[#eaaa00] px-4 py-2 text-sm font-bold text-[#3a0f34] hover:bg-[#f5bc26]">Lanjut</button>
        </div>
      )}

      {/* kiri bawah */}
      <div className="pointer-events-none absolute bottom-0 left-0 bg-gradient-to-tr from-white/90 via-white/50 to-transparent dark:from-black/75 dark:via-black/25 p-4 pt-16 sm:p-6 sm:pr-24">
        {mode === 'overview' && (
          <div className="pointer-events-auto">
            <h1 className="font-display text-3xl font-bold sm:text-5xl">{title}</h1>
            <p className="mt-1 max-w-sm text-sm text-fg/70">Pilih blok di denah untuk melihat kursinya. Seret untuk memutar stadion.</p>
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {categories.map((t) => (
                <li key={t.id} className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ background: t.color }} /><span className="font-semibold">{t.name}</span><span className="text-fg/65">{rupiah(t.price)}</span></li>
              ))}
              <li className="flex items-center gap-2 text-fg/65"><span className="h-3 w-3 rounded-sm bg-[#8d8a93] dark:bg-[#4a3547] ring-1 ring-fg/20" />Terjual</li>
            </ul>
          </div>
        )}
        {mode === 'section' && section && (
          <div className="pointer-events-auto">
            <button type="button" onClick={goOverview} className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-fg/80 hover:text-fg"><ArrowLeft className="h-4 w-4" />Denah stadion</button>
            <p className="font-display text-5xl font-bold leading-none sm:text-8xl">{section.code}</p>
            <p className="mt-2 text-lg font-semibold">{section.tier.name}</p>
            <p className="text-sm text-fg/70">{sectionFree(section.code)} kursi tersedia · {type ? rupiah(type.price) : ''} per kursi</p>
            <p className="mt-3 text-sm text-fg/55">Pilih satu kursi untuk melihat pemandangan dari sana.</p>
          </div>
        )}
        {mode === 'seat' && section && seat && (
          <div className="pointer-events-auto">
            <button type="button" onClick={() => goSection(section.code)} className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-fg/80 hover:text-fg"><ArrowLeft className="h-4 w-4" />Blok {section.code}</button>
            <p className="font-display text-5xl font-bold leading-none sm:text-8xl">{section.code}</p>
            <p className="mt-2 text-xl font-bold sm:text-2xl">Baris {seat.row} · Kursi {seat.number}</p>
            <p className="text-sm text-fg/70">{section.tier.name}</p>
          </div>
        )}
      </div>

      {/* kanan bawah */}
      {mode === 'seat' && seat && (
        <div className="absolute bottom-4 right-4 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Kursi sebelumnya" onClick={() => neighbour(-1)} disabled={seat.number <= 1} className="grid h-10 w-10 place-items-center rounded-full bg-fg/10 hover:bg-fg/20 disabled:opacity-30"><ChevronLeft className="h-5 w-5" /></button>
            <button type="button" aria-label="Kursi berikutnya" onClick={() => neighbour(1)} disabled={seat.number >= seat.tier.perRow} className="grid h-10 w-10 place-items-center rounded-full bg-fg/10 hover:bg-fg/20 disabled:opacity-30"><ChevronRight className="h-5 w-5" /></button>
          </div>
          {taken.has(seat.key) ? (
            <p className="rounded-xl bg-fg/10 px-5 py-3 text-sm font-semibold ">Kursi ini sudah terjual</p>
          ) : (
            <button type="button" onClick={toggle} className={isSelected
              ? 'flex items-center gap-2 rounded-xl border border-fg/30 bg-white/80 dark:bg-black/60 px-6 py-4 text-base font-bold hover:bg-white dark:hover:bg-white/90 dark:bg-black/80'
              : 'rounded-xl bg-[#eaaa00] px-4 py-3 text-left text-[#3a0f34] hover:bg-[#f5bc26] sm:px-6 sm:py-4'}>
              {isSelected ? <><Minus className="h-4 w-4" />Hapus dari pilihan</> : (
                <span className="block"><span className="block text-xs font-bold opacity-70">Pilih kursi ini</span><span className="block font-display text-xl font-bold sm:text-2xl">{rupiah(type?.price ?? 0)}</span></span>
              )}
            </button>
          )}
          <p className="hidden text-xs text-fg/50 sm:block">Seret untuk menoleh · Esc untuk kembali</p>
        </div>
      )}

      {tip && mode !== 'seat' && (
        <div className="pointer-events-none absolute z-20 max-w-[16rem] rounded-lg border border-fg/15 bg-white/90 dark:bg-black/80 px-3 py-2 text-sm " style={{ left: Math.min(tip.x + 16, (hostEl?.clientWidth ?? 0) - 260), top: tip.y + 16 }}>
          <p className="font-bold">{tip.title}</p>
          {tip.lines.map((l) => <p key={l} className="text-fg/70">{l}</p>)}
        </div>
      )}

      {listOpen && stadium && (
        <div className="absolute inset-0 z-30 flex justify-end bg-black/50" onClick={() => setListOpen(false)}>
          <aside role="dialog" aria-label="Daftar blok" className="h-full w-full max-w-md overflow-y-auto bg-[hsl(var(--bg-card))] p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">Daftar blok</h2>
              <button type="button" aria-label="Tutup" onClick={() => setListOpen(false)} className="grid h-9 w-9 place-items-center rounded-full bg-fg/10 hover:bg-fg/20"><X className="h-4 w-4" /></button>
            </div>
            {data.layout.tiers.map((tier) => {
              const t = typeOf.get(tier.typeId);
              return (
                <section key={tier.key} className="mb-6">
                  <h3 className="flex items-center gap-2 font-bold"><span className="h-3 w-3 rounded-sm" style={{ background: t?.color }} />{tier.name}<span className="ml-auto text-sm font-normal text-fg/65">{rupiah(t?.price ?? 0)}</span></h3>
                  <ul className="mt-3 grid grid-cols-4 gap-2">
                    {Array.from({ length: tier.sections }, (_, i) => `${tier.code}${String(i + 1).padStart(2, '0')}`).map((code) => {
                      const info = stadium.sections.get(code);
                      if (!info || info.closed) return null;
                      const free = sectionFree(code);
                      return (
                        <li key={code}>
                          <button type="button" disabled={!free} onClick={() => goSection(code)} className="w-full rounded-lg border border-fg/10 bg-fg/5 px-2 py-2 text-center hover:border-fg/40 disabled:opacity-35">
                            <span className="block font-bold tabular-nums">{code}</span>
                            <span className="block text-[11px] text-fg/60">{free ? `${free} kursi` : 'Penuh'}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </aside>
        </div>
      )}

      {checkout && stadium && (
        <Checkout
          event={event}
          keys={selected}
          maxPerUser={maxPerUser}
          stadium={stadium}
          typeOf={typeOf}
          onClose={() => setCheckout(false)}
          onRemove={(k) => setSelected((cur) => cur.filter((x) => x !== k))}
          onConflict={() => { reload(); setCheckout(false); }}
        />
      )}
    </div>
    </Portal>
  );
}

function Checkout({ event, keys, maxPerUser, stadium, typeOf, onClose, onRemove, onConflict }: {
  event: SeatEvent; keys: string[]; maxPerUser: number; stadium: Stadium; typeOf: Map<string, SeatCategory>;
  onClose: () => void; onRemove: (key: string) => void; onConflict: () => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState<{ code: string; discount: number }>();

  useEffect(() => { if (!keys.length) onClose(); }, [keys.length, onClose]);
  useEffect(() => setPromo(undefined), [keys.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = keys.map((key) => {
    const seat = stadium.seats.get(key)!;
    return { key, seat, type: typeOf.get(seat.tier.typeId) };
  });
  const subtotal = rows.reduce((sum, r) => sum + (r.type?.price ?? 0), 0);
  const total = subtotal - (promo?.discount ?? 0);
  const seatsBody = rows.map((r) => ({ section: r.seat.section, row: r.seat.row, number: r.seat.number }));

  const applyPromo = async () => {
    setBusy(true);
    try {
      const res = await promoAPI.validate({ kode: promoInput, eventId: event.id, totalHarga: subtotal });
      setPromo({ code: promoInput, discount: res.data.data.discountAmount });
      toast.success('Kode promo dipakai.');
    } catch (err) {
      toast.error(apiMessage(err, 'Kode promo tidak valid.'));
    } finally { setBusy(false); }
  };

  const [agreed, setAgreed] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) return;
    setBusy(true);
    try {
      const res = await ticketAPI.bookSeats({ eventId: event.id, seats: seatsBody, promoCode: promo?.code });
      try { sessionStorage.removeItem(`synapsetick.seats.${event.id}`); } catch { /* abaikan */ }
      toast.success('Kursi dipesan. Mengalihkan ke pembayaran...');
      router.push(`/checkout/${res.data.data.transaction.referenceId}`);
    } catch (err: any) {
      toast.error(apiMessage(err, 'Pesanan gagal. Coba lagi.'));
      if (err?.response?.status === 409) onConflict();
      if (err?.response?.data?.code === 'NIK_REQUIRED') router.push('/auth/complete-profile');
      setBusy(false);
    }
  };

  return (
    <div className="absolute inset-0 z-40 grid place-items-end bg-white/80 dark:bg-black/60 sm:place-items-center" onClick={onClose}>
      <form role="dialog" aria-label="Pesan kursi" onSubmit={submit} onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-2xl border border-fg/10 bg-[hsl(var(--bg-card))] p-5 shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold">Pesan {rows.length} kursi</h2>
          <button type="button" aria-label="Tutup" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full bg-fg/10 hover:bg-fg/20"><X className="h-4 w-4" /></button>
        </div>
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.key} className="flex items-center justify-between gap-3 rounded-xl border border-fg/10 bg-fg/5 p-3">
              <p className="font-bold"><span className="mr-2 inline-block h-3 w-3 rounded-sm align-middle" style={{ background: r.type?.color }} />Blok {r.seat.section} · Baris {r.seat.row} · Kursi {r.seat.number}</p>
              <span className="ml-auto text-sm font-semibold">{rupiah(r.type?.price ?? 0)}</span>
              <button type="button" aria-label="Hapus kursi" onClick={() => onRemove(r.key)} className="text-fg/55 hover:text-fg"><X className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <input className="input-field" aria-label="Kode promo" placeholder="Kode promo" value={promoInput} onChange={(e) => setPromoInput(e.target.value)} />
          <button type="button" className="shrink-0 rounded-xl border border-fg/20 px-5 text-sm font-bold hover:bg-fg/10 disabled:opacity-40" disabled={!promoInput || busy} onClick={applyPromo}>Pakai</button>
        </div>
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between"><dt className="text-fg/65">Harga tiket</dt><dd>{rupiah(subtotal)}</dd></div>
          {promo && promo.discount > 0 && <div className="flex justify-between text-emerald-300"><dt>Potongan promo</dt><dd>-{rupiah(promo.discount)}</dd></div>}
          <div className="flex justify-between border-t border-fg/10 pt-2 text-lg font-bold"><dt>Subtotal</dt><dd>{rupiah(total)}</dd></div>
        </dl>
        <PurchaseRules maxPerUser={maxPerUser} minAge={event.minAge} terms={event.terms} agreed={agreed} onChange={setAgreed} />
        <button className="btn-primary w-full justify-center" disabled={busy || !agreed}>{busy ? 'Memproses...' : 'Lanjut ke pembayaran'}</button>
        <p className="text-center text-xs text-fg/55">Biaya layanan, jika ada, tampil di halaman pembayaran. Kursi ditahan 15 menit; kalau tidak dibayar, kursi dilepas lagi.</p>
      </form>
    </div>
  );
}
