import { LogoMark } from '@/components/ui/Logo';
import { cn } from '@/lib/utils';

/** Animasi tunggu: tiket yang "dipindai" dengan titik berjalan. Murni CSS agar tetap gerak saat halaman sibuk. */
export default function PageLoader({ label = 'Memuat halaman', className }: { label?: string; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={cn('flex min-h-[60vh] flex-col items-center justify-center gap-4', className)}>
      <span className="loader-ticket"><LogoMark size={56} /></span>
      <span className="loader-track" aria-hidden="true" />
      <p className="text-sm font-semibold text-fg/70">{label}…</p>
    </div>
  );
}
