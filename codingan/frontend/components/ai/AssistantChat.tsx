'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUp, CalendarDays, CreditCard, RotateCcw, Ticket, Undo2, X } from 'lucide-react';
import { aiAPI } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

type Pesan = { dari: 'saya' | 'asisten'; teks: string; gagal?: boolean };

const CONTOH = [
  { teks: 'Ada acara apa saja?', Ikon: CalendarDays },
  { teks: 'Bagaimana cara bayar tiket?', Ikon: CreditCard },
  { teks: 'Tiket bisa di-refund?', Ikon: Undo2 },
];
// Disembunyikan di halaman yang punya tombol bayar di bagian bawah, supaya tidak menutupinya.
const SEMBUNYI = [/^\/checkout/, /\/kursi$/, /^\/login/, /^\/register/, /^\/dashboard/];

export default function AssistantChat() {
  const pathname = usePathname();
  const role = useAuthStore((s) => (s.isAuthenticated ? s.user?.role : undefined));
  const [mounted, setMounted] = useState(false);
  const [buka, setBuka] = useState(false);
  const [teks, setTeks] = useState('');
  const [obrolan, setObrolan] = useState<Pesan[]>([]);
  const [menunggu, setMenunggu] = useState(false);
  const diam = useReducedMotion();
  const daftar = useRef<HTMLDivElement>(null);
  const akhir = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (buka) input.current?.focus();
  }, [buka]);
  useEffect(() => {
    // Jawaban panjang ditampilkan dari awal kalimatnya, bukan dari ujung bawah.
    const terakhir = obrolan[obrolan.length - 1];
    const kotak = daftar.current;
    if (!menunggu && terakhir?.dari === 'asisten' && kotak) {
      const pesan = kotak.querySelectorAll<HTMLElement>('[data-pesan]');
      const elemen = pesan[pesan.length - 1];
      if (elemen) kotak.scrollTop += elemen.getBoundingClientRect().top - kotak.getBoundingClientRect().top - 12;
      return;
    }
    akhir.current?.scrollIntoView({ block: 'nearest' });
  }, [obrolan, menunggu, buka]);

  // Asisten ini untuk pengunjung; akun penyelenggara, vendor, dan admin punya dashboard sendiri.
  if (!mounted || (role && role !== 'pengunjung') || SEMBUNYI.some((p) => p.test(pathname))) return null;

  const kirim = async (pertanyaan: string) => {
    const pesan = pertanyaan.trim();
    if (!pesan || menunggu) return;
    const riwayat = obrolan.filter((p) => !p.gagal).map(({ dari, teks }) => ({ dari, teks }));
    setObrolan((lama) => [...lama, { dari: 'saya', teks: pesan }]);
    setTeks('');
    setMenunggu(true);
    try {
      const res = await aiAPI.ask(pesan, riwayat);
      setObrolan((lama) => [...lama, { dari: 'asisten', teks: res.data.data.jawaban }]);
    } catch (err: any) {
      const alasan = err.response?.data?.message || 'Asisten tidak bisa dihubungi. Coba lagi.';
      setObrolan((lama) => [...lama, { dari: 'asisten', teks: alasan, gagal: true }]);
    } finally {
      setMenunggu(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    kirim(teks);
  };

  const geser = diam ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.97 };

  return (
    <>
      {!buka && (
        <button
          type="button"
          onClick={() => setBuka(true)}
          className="group fixed bottom-4 right-4 z-40 flex items-stretch overflow-hidden rounded-2xl bg-[#EAAA00] text-[#3A0F34] shadow-[0_10px_30px_-8px_rgba(58,15,52,0.55)] transition-transform hover:-translate-y-0.5 motion-reduce:transform-none sm:bottom-5 sm:right-5"
        >
          {/* Sobekan tiket */}
          <span className="relative flex w-12 items-center justify-center bg-[#3A0F34] text-[#EAAA00]">
            <Ticket className="h-5 w-5 -rotate-12 transition-transform group-hover:rotate-0 motion-reduce:transition-none" aria-hidden />
            <span className="absolute inset-y-1.5 right-0 border-r-2 border-dashed border-[#EAAA00]/60" />
          </span>
          <span className="px-4 py-3 font-display text-lg font-bold leading-none">Tanya asisten</span>
        </button>
      )}

      <AnimatePresence>
        {buka && (
          <motion.div
            key="latar"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setBuka(false)}
            className="fixed inset-0 z-[60] bg-[#1C0719]/50 sm:hidden"
          />
        )}
        {buka && (
          <motion.section
            key="panel"
            role="dialog"
            aria-label="Asisten SynapseTick"
            initial={geser}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={geser}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            onKeyDown={(e) => e.key === 'Escape' && setBuka(false)}
            className="fixed inset-x-0 bottom-0 z-[61] flex h-[85dvh] origin-bottom-right flex-col overflow-hidden rounded-t-3xl border border-[#3A0F34]/15 bg-[#F4F6F8]/90 text-[#3A0F34] shadow-[0_24px_60px_-12px_rgba(58,15,52,0.45)] backdrop-blur-xl dark:border-[#DDE3E8]/15 dark:bg-[#220920]/90 dark:text-[#DDE3E8] sm:inset-x-auto sm:bottom-5 sm:right-5 sm:h-[min(36rem,calc(100dvh-6.5rem))] sm:w-[24rem] sm:rounded-3xl"
          >
            {/* Garis putus-putus seperti sobekan tiket */}
            <header className="flex items-center gap-3 border-b-2 border-dashed border-[#EAAA00] bg-[#3A0F34] px-4 pb-3.5 pt-3.5 text-[#DDE3E8]">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAAA00] text-[#3A0F34]">
                <Ticket className="h-5 w-5 -rotate-12" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-xl font-bold leading-tight text-white">Asisten SynapseTick</h2>
                <p className="text-[11px] opacity-75">Dijawab Gemini, bisa keliru.</p>
              </div>
              {obrolan.length > 0 && (
                <button
                  type="button"
                  onClick={() => setObrolan([])}
                  disabled={menunggu}
                  aria-label="Mulai obrolan baru"
                  title="Mulai obrolan baru"
                  className="rounded-lg p-2 hover:bg-white/10 disabled:opacity-40"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden />
                </button>
              )}
              <button type="button" onClick={() => setBuka(false)} aria-label="Tutup asisten" className="rounded-lg p-2 hover:bg-white/10">
                <X className="h-4 w-4" aria-hidden />
              </button>
            </header>

            <div ref={daftar} className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4 text-sm leading-relaxed" aria-live="polite">
              {obrolan.length === 0 && (
                <div className="flex min-h-full flex-col justify-end gap-2">
                  <p className="hand-note !text-[28px]">halo, mau nonton apa?</p>
                  <p className="mb-2 opacity-80">Tanya soal acara, harga tiket, cara bayar, atau refund.</p>
                  {CONTOH.map(({ teks: contoh, Ikon }) => (
                    <button
                      key={contoh}
                      type="button"
                      onClick={() => kirim(contoh)}
                      className="flex w-full items-center gap-3 rounded-2xl border border-[#3A0F34]/12 bg-white/80 px-3.5 py-3 text-left font-semibold transition-colors hover:border-[#EAAA00] hover:bg-[#EAAA00]/15 dark:border-[#DDE3E8]/12 dark:bg-white/5"
                    >
                      <Ikon className="h-4 w-4 shrink-0 text-[#9A6F00] dark:text-[#EAAA00]" aria-hidden />
                      {contoh}
                    </button>
                  ))}
                </div>
              )}
              {obrolan.map((p, i) =>
                p.dari === 'saya' ? (
                  <div key={i} data-pesan className="flex justify-end">
                    <p className="max-w-[82%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-[#3A0F34] px-3.5 py-2.5 text-white dark:bg-[#EAAA00] dark:text-[#3A0F34]">
                      {p.teks}
                    </p>
                  </div>
                ) : (
                  <div key={i} data-pesan className="flex items-start gap-2">
                    <span aria-hidden className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EAAA00] text-[#3A0F34]">
                      <Ticket className="h-3.5 w-3.5 -rotate-12" />
                    </span>
                    <p
                      className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-tl-md px-3.5 py-2.5 ${
                        p.gagal ? 'border border-red-500/40 bg-red-500/10' : 'bg-white shadow-sm dark:bg-white/10'
                      }`}
                    >
                      {p.teks}
                    </p>
                  </div>
                ),
              )}
              {menunggu && (
                <div role="status" className="flex items-center gap-1.5 pl-9">
                  <span className="sr-only">Asisten sedang mengetik</span>
                  {[0, 150, 300].map((jeda) => (
                    <span key={jeda} style={{ animationDelay: `${jeda}ms` }} className="h-2 w-2 animate-bounce rounded-full bg-[#EAAA00] motion-reduce:animate-none" />
                  ))}
                </div>
              )}
              <div ref={akhir} />
            </div>

            <form onSubmit={submit} className="px-3 pt-1" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
              <div className="flex items-center gap-2 rounded-2xl border border-[#3A0F34]/15 bg-white p-1.5 focus-within:border-[#EAAA00] dark:border-[#DDE3E8]/15 dark:bg-white/10">
                <input
                  ref={input}
                  value={teks}
                  onChange={(e) => setTeks(e.target.value)}
                  maxLength={500}
                  placeholder="Tulis pertanyaan..."
                  aria-label="Pertanyaan untuk asisten"
                  className="min-w-0 flex-1 bg-transparent px-2.5 py-1.5 text-base outline-none placeholder:opacity-50 focus-visible:outline-none sm:text-sm"
                />
                <button
                  type="submit"
                  disabled={menunggu || !teks.trim()}
                  aria-label="Kirim"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAAA00] text-[#3A0F34] disabled:opacity-40"
                >
                  <ArrowUp className="h-4 w-4" aria-hidden />
                </button>
              </div>
              <p className="pt-1.5 text-center text-[10px] opacity-60">Jangan tulis kata sandi atau data pribadi.</p>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
