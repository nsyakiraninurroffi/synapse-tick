import clsx from 'clsx';

/** Catatan kecil bergaya tulisan tangan, dengan coretan panah. Pakai secukupnya: satu per halaman. */
export default function HandNote({ children, arrow, className }: { children: React.ReactNode; arrow?: 'up' | 'left'; className?: string }) {
  return (
    <p className={clsx('hand-note pointer-events-none items-end gap-1.5', !/\b(hidden|flex)\b/.test(className ?? '') && 'flex', className)}>
      {arrow && (
        <svg aria-hidden viewBox="0 0 40 32" className={clsx('h-8 w-10 shrink-0', arrow === 'left' && '-rotate-45')} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M37 27C24 29 11 22 8 5" />
          <path d="M3 12c2-3 3.500-5 5-7 2 2 4 3.500 7 5" />
        </svg>
      )}
      <span>{children}</span>
    </p>
  );
}
