'use client';

import { useState } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { uploadAPI } from '@/lib/api';

/** Pilih poster dari galeri HP atau berkas komputer, lalu unggah. */
export default function BannerPicker({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const [busy, setBusy] = useState(false);

  const pick = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = ''; // supaya berkas yang sama bisa dipilih lagi
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Ukuran gambar maksimal 5 MB.');
      return;
    }
    setBusy(true);
    try {
      const res = await uploadAPI.banner(file);
      onChange(res.data.data.url);
      toast.success('Poster terunggah.');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gambar gagal diunggah.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <span className="block text-xs font-bold text-[hsl(var(--text-secondary))]">Poster / banner event</span>
      <label className="relative flex aspect-video w-full max-w-md cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-dashed border-fg/20 bg-fg/5 text-center hover:border-brand-500">
        {value && <img src={value} alt="Pratinjau poster" className="absolute inset-0 h-full w-full object-cover" />}
        {(!value || busy) && (
          <span className="relative flex flex-col items-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold text-fg/70">
            {busy ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6" />}
            {busy ? 'Mengunggah…' : 'Pilih gambar dari galeri'}
          </span>
        )}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => pick(e.target)} />
      </label>
      <div className="flex flex-wrap items-center gap-3 text-[11px] text-[hsl(var(--text-muted))]">
        <span>JPG, PNG, atau WEBP sampai 5 MB. Paling pas rasio 16:9.</span>
        {value && (
          <button type="button" onClick={() => onChange('')} className="inline-flex items-center gap-1 font-semibold text-rose-600 dark:text-rose-400">
            <Trash2 className="h-3 w-3" /> Hapus (lalu bisa pilih lagi)
          </button>
        )}
      </div>
    </div>
  );
}
