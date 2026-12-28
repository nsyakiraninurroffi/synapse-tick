'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { MessageCircle, Send, X } from 'lucide-react';
import { aiAPI } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

type Pesan = { dari: 'saya' | 'asisten'; teks: string; gagal?: boolean };

const CONTOH = ['Ada acara apa saja?', 'Bagaimana cara beli tiket?', 'Tiket bisa di-refund?'];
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
  const akhir = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (buka) input.current?.focus();
  }, [buka]);
  useEffect(() => {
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

  if (!buka) {
    return (
      <button
        type="button"
        onClick={() => setBuka(true)}
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-[#EAAA00] px-4 py-3 text-sm font-bold text-[#3A0F34] shadow-lg hover:brightness-105"
      >
        <MessageCircle className="h-5 w-5" aria-hidden />
        Tanya asisten
      </button>
    );
  }

  return (
    <section
      role="dialog"
      aria-label="Asisten SynapseTick"
      onKeyDown={(e) => e.key === 'Escape' && setBuka(false)}
      className="fixed bottom-4 right-4 z-40 flex h-[min(32rem,calc(100dvh-6rem))] w-[min(23rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-[#3A0F34]/20 bg-[#F4F6F8] text-[#3A0F34] shadow-2xl dark:border-[#DDE3E8]/15 dark:bg-[#220920] dark:text-[#DDE3E8]"
    >
      <header className="flex items-center justify-between bg-[#3A0F34] px-4 py-3 text-[#DDE3E8]">
        <div>
          <h2 className="text-sm font-bold">Asisten SynapseTick</h2>
          <p className="text-[11px] opacity-80">Dijawab oleh Gemini, bisa keliru.</p>
        </div>
        <button type="button" onClick={() => setBuka(false)} aria-label="Tutup asisten" className="rounded-lg p-1.5 hover:bg-white/10">
          <X className="h-4 w-4" aria-hidden />
        </button>
      </header>

      <div className="flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-3 py-3 text-sm" aria-live="polite">
        {obrolan.length === 0 && (
          <div className="space-y-2">
            <p>Tanya soal acara, harga tiket, cara bayar, atau refund. Jangan tulis kata sandi atau data pribadi.</p>
            {CONTOH.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => kirim(c)}
                className="block w-full rounded-xl border border-current/20 px-3 py-2 text-left font-medium hover:bg-[#EAAA00]/20"
              >
                {c}
              </button>
            ))}
          </div>
        )}
        {obrolan.map((p, i) => (
          <div key={i} className={p.dari === 'saya' ? 'flex justify-end' : 'flex justify-start'}>
            <p
              className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 ${
                p.dari === 'saya'
                  ? 'bg-[#3A0F34] text-white dark:bg-[#EAAA00] dark:text-[#3A0F34]'
                  : p.gagal
                    ? 'border border-red-500/40 bg-red-500/10'
                    : 'bg-white dark:bg-white/10'
              }`}
            >
              {p.teks}
            </p>
          </div>
        ))}
        {menunggu && <p className="animate-pulse text-xs opacity-70">Asisten sedang mengetik...</p>}
        <div ref={akhir} />
      </div>

      <form onSubmit={submit} className="flex gap-2 border-t border-current/10 p-2.5">
        <input
          ref={input}
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          maxLength={500}
          placeholder="Tulis pertanyaan..."
          aria-label="Pertanyaan untuk asisten"
          className="min-w-0 flex-1 rounded-xl border border-current/20 bg-white px-3 py-2 text-base outline-none focus:border-[#EAAA00] dark:bg-white/10 sm:text-sm"
        />
        <button
          type="submit"
          disabled={menunggu || !teks.trim()}
          aria-label="Kirim"
          className="rounded-xl bg-[#EAAA00] px-3 text-[#3A0F34] disabled:opacity-50"
        >
          <Send className="h-4 w-4" aria-hidden />
        </button>
      </form>
    </section>
  );
}
