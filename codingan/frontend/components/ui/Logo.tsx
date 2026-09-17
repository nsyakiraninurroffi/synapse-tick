'use client';

import { useId } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { cn } from '@/lib/utils';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  href?: string | null;
  className?: string;
  animated?: boolean;
  subtitle?: string;
}

const sizes = {
  sm: { icon: 28, text: 'text-sm',  gap: 'gap-2',   badge: 'text-[9px]' },
  md: { icon: 34, text: 'text-base', gap: 'gap-2.5', badge: 'text-[10px]' },
  lg: { icon: 42, text: 'text-xl',   gap: 'gap-3',   badge: 'text-[11px]' },
  xl: { icon: 54, text: 'text-2xl',  gap: 'gap-3.5', badge: 'text-xs' },
};

/* ─── Proprietary SynapseTick Emblem ───
   Combines:
   1. Ticket Pass Geometry: Sleek token with precision ticket side-notches & perforation
   2. Synapse Neural Network: Interconnected glowing data nodes & energy filaments
   3. Verified Tick Checkmark: Fluid "S" (Synapse) ascending into an energetic "✓" (Tick / Access Approved)
─── */
export function LogoMark({
  size = 34,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const bgGradId = `st-bg-${uid}`;
  const strokeGradId = `st-stroke-${uid}`;
  const glowFilterId = `st-glow-${uid}`;
  const borderGradId = `st-border-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('flex-shrink-0 select-none drop-shadow-[0_2px_10px_rgba(99,102,241,0.25)]', className)}
    >
      <defs>
        {/* Background gradient — deep futuristic cosmic indigo */}
        <linearGradient id={bgGradId} x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E1B4B" />
          <stop offset="50%" stopColor="#312E81" />
          <stop offset="100%" stopColor="#4338CA" />
        </linearGradient>

        {/* Squircle border highlight */}
        <linearGradient id={borderGradId} x1="2" y1="2" x2="46" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(255, 255, 255, 0.4)" />
          <stop offset="50%" stopColor="rgba(129, 140, 248, 0.5)" />
          <stop offset="100%" stopColor="rgba(6, 182, 212, 0.4)" />
        </linearGradient>

        {/* Synapse energy line gradient: Cyan -> Indigo -> Purple -> Emerald Tick */}
        <linearGradient id={strokeGradId} x1="12" y1="36" x2="36" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#06B6D4" />
          <stop offset="35%" stopColor="#6366F1" />
          <stop offset="70%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>

        {/* Subtle bloom glow filter */}
        <filter id={glowFilterId} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1" stdDeviation="1.5" floodColor="#38BDF8" floodOpacity="0.4" />
        </filter>
      </defs>

      {/* ── 1. Base Ticket Pass Squircle Container ── */}
      <rect
        x="2.5"
        y="2.5"
        width="43"
        height="43"
        rx="13"
        fill={`url(#${bgGradId})`}
        stroke={`url(#${borderGradId})`}
        strokeWidth="1.2"
      />

      {/* ── 2. Ticket Cutout Notches (Left & Right) ── */}
      {/* Left Notch */}
      <path
        d="M2.5 19.5 C5 19.5 7 21.5 7 24 C7 26.5 5 28.5 2.5 28.5"
        fill="#090A10"
        fillOpacity="0.65"
        stroke={`url(#${borderGradId})`}
        strokeWidth="1"
      />
      {/* Right Notch */}
      <path
        d="M45.5 19.5 C43 19.5 41 21.5 41 24 C41 26.5 43 28.5 45.5 28.5"
        fill="#090A10"
        fillOpacity="0.65"
        stroke={`url(#${borderGradId})`}
        strokeWidth="1"
      />

      {/* ── 3. Ticket Perforation Guideline (Subtle dashed line) ── */}
      <line
        x1="9"
        y1="24"
        x2="39"
        y2="24"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="1"
        strokeDasharray="2 2"
        strokeLinecap="round"
      />

      {/* ── 4. Secondary Synapse Network Filament (Neural Cross-Link) ── */}
      <path
        d="M15 16 C20 18 24 20 29 27"
        stroke="rgba(34, 211, 238, 0.35)"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeDasharray="1.5 2"
      />
      <path
        d="M22 23 C26 23 30 21 34 15"
        stroke="rgba(52, 211, 153, 0.3)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* ── 5. Main Synapse-to-Tick Glyphs (Fluid "S" curving into bold "✓" Tick) ── */}
      <path
        d="M15 16.5 C24 13.5 25 21 21.5 24 C17.5 27.5 15.5 31.5 19 35 C21 37 23.5 35 25.5 31.5 L34.5 14.5"
        stroke={`url(#${strokeGradId})`}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter={`url(#${glowFilterId})`}
      />

      {/* ── 6. Luminous Synaptic Neural Nodes ── */}
      {/* Node 1: Input Synapse (Cyan) */}
      <circle cx="15" cy="16.5" r="2.4" fill="#22D3EE" />
      <circle cx="15" cy="16.5" r="4.2" stroke="#22D3EE" strokeWidth="0.8" strokeOpacity="0.4" />

      {/* Node 2: Central Synaptic Core (Electric Violet) */}
      <circle cx="21.5" cy="24" r="1.8" fill="#C084FC" />

      {/* Node 3: Verification Valley Node (Indigo) */}
      <circle cx="19" cy="35" r="2" fill="#818CF8" />

      {/* Node 4: Verified Access Apex Node (Radiant Mint Tick Peak) */}
      <circle cx="34.5" cy="14.5" r="2.6" fill="#34D399" />
      <circle cx="34.5" cy="14.5" r="5" stroke="#34D399" strokeWidth="0.9" strokeOpacity="0.5" />
    </svg>
  );
}

/* ── Clean wordmark — adaptive to light/dark mode ── */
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
      <span className={cn(text, 'font-extrabold tracking-tight flex items-center leading-none')}>
        <span style={{ color: 'var(--text-1)' }}>Synapse</span>
        <span className="bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-400 bg-clip-text text-transparent font-black ml-0.5">
          Tick
        </span>
        {/* Live Synaptic Pulse Beacon */}
        <span className="relative flex h-2 w-2 ml-1.5 items-center justify-center">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
        </span>
      </span>

      {subtitle && (
        <span className={cn(badge, 'uppercase tracking-widest font-semibold text-[var(--text-3)] mt-0.5')}>
          {subtitle}
        </span>
      )}
    </div>
  );
}

/* ── Full Logo (Mark + Wordmark) ── */
export function Logo({
  size = 'md',
  showText = true,
  href = '/',
  className,
  animated = true,
  subtitle,
}: LogoProps) {
  const { icon, gap } = sizes[size];

  const content = (
    <span className={cn('flex items-center group', gap, className)}>
      {animated ? (
        <motion.span
          whileHover={{ scale: 1.08, rotate: -2 }}
          whileTap={{ scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 420, damping: 24 }}
          className="flex-shrink-0"
        >
          <LogoMark size={icon} />
        </motion.span>
      ) : (
        <LogoMark size={icon} />
      )}
      {showText && <LogoWordmark size={size} subtitle={subtitle} />}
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

