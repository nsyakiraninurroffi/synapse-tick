'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { cn } from '@/lib/utils';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  href?: string;
  className?: string;
  animated?: boolean;
}

const sizes = {
  sm: { icon: 28, text: 'text-base',  gap: 'gap-2'   },
  md: { icon: 34, text: 'text-lg',    gap: 'gap-2.5' },
  lg: { icon: 44, text: 'text-2xl',   gap: 'gap-3'   },
  xl: { icon: 56, text: 'text-3xl',   gap: 'gap-3.5' },
};

/* ── Clean SVG Logo Mark — Ticket shape with synapse bolt ── */
export function LogoMark({ size = 34, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('flex-shrink-0', className)}
    >
      {/* Squircle container — clean indigo */}
      <rect x="2" y="2" width="44" height="44" rx="14" fill="#6366F1" />

      {/* Left ticket notch */}
      <path
        d="M2 20C4.20914 20 6 21.7909 6 24C6 26.2091 4.20914 28 2 28V20Z"
        fill="rgba(0,0,0,0.18)"
      />

      {/* Right ticket notch */}
      <path
        d="M46 20C43.7909 20 42 21.7909 42 24C42 26.2091 43.7909 28 46 28V20Z"
        fill="rgba(0,0,0,0.18)"
      />

      {/* Center dashed line */}
      <line
        x1="10" y1="24" x2="38" y2="24"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="1.5"
        strokeDasharray="2.5 2.5"
      />

      {/* Synapse bolt glyph */}
      <path
        d="M26 10L16 23H24L20 38L32 23H24L28 10H26Z"
        fill="rgba(255,255,255,0.95)"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ── Clean wordmark — adaptive to light/dark mode ── */
export function LogoWordmark({ size = 'md', className }: { size?: keyof typeof sizes; className?: string }) {
  const { text } = sizes[size];
  return (
    <span className={cn(text, 'font-bold tracking-tight flex items-center select-none', className)}>
      <span style={{ color: 'var(--text-1)' }}>Synapse</span>
      <span style={{ color: '#6366F1' }}>Tick</span>
      {/* Live indicator dot */}
      <span
        className="inline-block ml-1 rounded-full pulse-soft"
        style={{
          width: '6px',
          height: '6px',
          background: '#34C759',
          flexShrink: 0,
        }}
      />
    </span>
  );
}

/* ── Full Logo (Mark + Wordmark) ── */
export function Logo({
  size = 'md',
  showText = true,
  href = '/',
  className,
  animated = true,
}: LogoProps) {
  const { icon, gap } = sizes[size];

  const content = (
    <span className={cn('flex items-center group', gap, className)}>
      {animated ? (
        <motion.span
          whileHover={{ scale: 1.06, rotate: 2 }}
          whileTap={{ scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="flex-shrink-0"
        >
          <LogoMark size={icon} />
        </motion.span>
      ) : (
        <LogoMark size={icon} />
      )}
      {showText && <LogoWordmark size={size} />}
    </span>
  );

  if (href) {
    return (
      <Link href={href} className="flex-shrink-0 focus:outline-none">
        {content}
      </Link>
    );
  }
  return content;
}

export default Logo;
