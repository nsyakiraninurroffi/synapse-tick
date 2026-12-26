'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import PageLoader from '@/components/ui/PageLoader';
import Link from 'next/link';
import { eventAPI } from '@/lib/api';
import Portal from '@/components/seats/Portal';
import { SeatPicker, type SeatCategory, type SeatEvent, type SeatMapData } from '@/components/seats/SeatPicker';

import { seatColor } from '@/lib/seatColors';

interface RawCategory { id: string; kategori: string; harga: number; warna?: string | null }
interface Loaded { event: SeatEvent; categories: SeatCategory[]; map: SeatMapData }

const FALLBACK_COLORS = ['#c2559b', '#a394ff', '#7fb2d9', '#58e0a8'];

export default function SeatPage() {
  const { id } = useParams<{ id: string }>();
  const [loaded, setLoaded] = useState<Loaded>();
  const [error, setError] = useState<string>();

  const load = useCallback(async () => {
    try {
      const [ev, map] = await Promise.all([eventAPI.getById(id), eventAPI.getSeatMap(id)]);
      const e = ev.data.data;
      const m = map.data.data;
      const categories: SeatCategory[] = (m.categories as RawCategory[]).map((c, i) => ({
        id: c.id, name: c.kategori, price: Number(c.harga), color: seatColor(c.warna, FALLBACK_COLORS[i % FALLBACK_COLORS.length]),
      }));
      setLoaded({
        event: { id: e.id, title: e.namaEvent, venue: e.lokasi, startsAt: e.tanggal, minAge: e.minAge, terms: e.syaratKetentuan },
        categories,
        map: { layout: m.layout, taken: m.taken, maxTicketPerUser: m.maxTicketPerUser },
      });
      setError(undefined);
    } catch (err: any) {
      // Polling yang gagal sesaat tidak boleh membuang denah yang sudah terbuka.
      setLoaded((cur) => { if (!cur) setError(err?.response?.data?.message || 'Denah kursi tidak bisa dimuat.'); return cur; });
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const picker = useMemo(
    () => loaded && <SeatPicker event={loaded.event} categories={loaded.categories} data={loaded.map} reload={load} />,
    [loaded, load],
  );

  if (error) {
    return (
      <Portal>
      <div className="fixed inset-0 z-[70] grid place-items-center bg-[#dde3e8] dark:bg-[#250921] p-6 text-center text-fg">
        <div>
          <p className="font-display text-2xl font-bold">{error}</p>
          <div className="mt-5 flex justify-center gap-3">
            <button onClick={() => { setError(undefined); load(); }} className="rounded-xl bg-[#eaaa00] px-5 py-3 font-bold text-[#3a0f34]">Coba lagi</button>
            <Link href={`/event/${id}`} className="rounded-xl border border-fg/20 px-5 py-3 font-bold">Kembali ke event</Link>
          </div>
        </div>
      </div>
      </Portal>
    );
  }
  if (!picker) {
    return <Portal><div className="fixed inset-0 z-[70] grid place-items-center bg-[#dde3e8] dark:bg-[#250921] text-fg"><PageLoader label="Menyiapkan denah stadion" /></div></Portal>;
  }
  return picker;
}
