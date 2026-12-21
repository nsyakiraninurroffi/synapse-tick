'use client';

import Link from 'next/link';
import { cn } from '@/lib/utils';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  href?: string | null;
  className?: string;
  /** Dipertahankan agar pemanggil lama tidak rusak; logo tidak lagi beranimasi. */
  animated?: boolean;
  subtitle?: string;
}

const sizes = {
  sm: { icon: 24, text: 'text-xl',  gap: 'gap-2',   badge: 'text-[11px]' },
  md: { icon: 28, text: 'text-2xl', gap: 'gap-2',   badge: 'text-xs' },
  lg: { icon: 36, text: 'text-3xl', gap: 'gap-2.5', badge: 'text-xs' },
  xl: { icon: 46, text: 'text-4xl', gap: 'gap-3',   badge: 'text-sm' },
};

/** Tanda: sobekan karcis dengan garis perforasi. Satu warna, tanpa kilau. */
export function LogoMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('flex-shrink-0 select-none', className)}
      aria-hidden="true"
    >
      <path
        d="M4 7h24a2 2 0 0 1 2 2v4.2a2.8 2.8 0 0 0 0 5.6V23a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-4.2a2.8 2.8 0 0 0 0-5.6V9a2 2 0 0 1 2-2Z"
        fill="#FF6F59"
      />
      <path d="M21 10.5v11" stroke="#1A0804" strokeWidth="1.6" strokeDasharray="2 2.4" strokeLinecap="round" />
      <path d="M8.5 16.4l2.6 2.6 5-5.6" stroke="#1A0804" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LogoWordmark({
  size = 'md',
  subtitle,
  className,
}: {
  size?: keyof typeof sizes;
  subtitle?: string;
  className?: string;
}) {
  const { text, badge } = sizes[size];
  return (
    <div className={cn('flex flex-col select-none', className)}>
      <span className={cn(text, 'font-display font-bold leading-none tracking-normal')} style={{ color: 'var(--text-1)' }}>
        SynapseTick
      </span>
      {subtitle && (
        <span className={cn(badge, 'font-medium mt-1')} style={{ color: 'var(--text-3)' }}>
          {subtitle}
        </span>
      )}
    </div>
  );
}

export function Logo({ size = 'md', showText = true, href = '/', className, subtitle }: LogoProps) {
  const { icon, gap } = sizes[size];

  const content = (
    <span className={cn('flex items-center', gap, className)}>
      <LogoMark size={icon} />
      {showText && <LogoWordmark size={size} subtitle={subtitle} />}
    </span>
  );

  if (href) {
    return (
      <Link href={href} className="flex-shrink-0 focus:outline-none" aria-label="SynapseTick, ke beranda">
        {content}
      </Link>
    );
  }
  return content;
}

export default Logo;
