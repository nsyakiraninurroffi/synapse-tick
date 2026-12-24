'use client';

import Link from 'next/link';

export interface PurchaseRulesProps {
  maxPerUser: number;
  minAge?: number | null;
  terms?: string | null;
  agreed: boolean;
  onChange: (agreed: boolean) => void;
}

/** Ringkasan aturan yang harus disetujui pembeli sebelum bisa membayar. */
export default function PurchaseRules({ maxPerUser, minAge, terms, agreed, onChange }: PurchaseRulesProps) {
  return (
    <div className="space-y-2.5 rounded-xl border border-fg/10 bg-fg/5 p-3 text-left text-xs">
      <ul className="list-disc space-y-1 pl-4 leading-relaxed text-fg/70">
        <li>Maksimal {maxPerUser} tiket per akun, satu akun untuk satu NIK.</li>
        <li>Bawa KTP asli. Petugas mencocokkannya di gerbang.</li>
        {!!minAge && minAge > 0 && <li>Usia minimal {minAge} tahun, dicek dari NIK.</li>}
        <li>QR tiket hanya bisa dipakai sekali.</li>
      </ul>
      {terms && (
        <details>
          <summary className="cursor-pointer font-semibold text-accent-ink">Baca syarat lengkap penyelenggara</summary>
          <p className="mt-2 max-h-40 overflow-y-auto whitespace-pre-line leading-relaxed text-fg/70">{terms}</p>
        </details>
      )}
      <label className="flex cursor-pointer items-start gap-2.5 font-semibold text-fg">
        <input type="checkbox" checked={agreed} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-brand-500" />
        <span>
          Saya setuju dengan aturan ini dan{' '}
          <Link href="/terms" target="_blank" className="underline">syarat penggunaan</Link>.
        </span>
      </label>
    </div>
  );
}
