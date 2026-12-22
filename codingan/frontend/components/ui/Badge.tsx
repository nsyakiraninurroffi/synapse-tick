'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'accent' | 'success' | 'danger' | 'warning' | 'neutral';
  size?: 'sm' | 'md' | 'lg';
  dot?: boolean;
}

export function Badge({
  className,
  variant = 'neutral',
  size = 'md',
  dot = false,
  children,
  ...props
}: BadgeProps) {
  const baseStyles =
    'inline-flex items-center gap-1.5 font-semibold transition-colors duration-200 select-none';

  const sizeStyles = {
    sm: 'text-[11px] px-2 py-0.5 rounded-md',
    md: 'text-xs px-2.5 py-1 rounded-lg',
    lg: 'text-sm px-3 py-1.5 rounded-xl',
  };

  const variantStyles = {
    accent:
      'bg-[var(--accent-soft)] text-[var(--accent-text)] border border-[var(--accent-border)]',
    success:
      'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 dark:text-emerald-400 border border-emerald-500/20',
    danger:
      'bg-red-500/10 text-red-700 dark:text-red-400 dark:text-red-400 border border-red-500/20',
    warning:
      'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20',
    neutral:
      'bg-[var(--glass-bg)] text-[var(--text-2)] border border-[var(--glass-border)]',
  };

  const dotColors = {
    accent: 'bg-[#ff6f59]',
    success: 'bg-emerald-500',
    danger: 'bg-red-500',
    warning: 'bg-amber-500',
    neutral: 'bg-[var(--text-3)]',
  };

  return (
    <span
      className={cn(baseStyles, sizeStyles[size], variantStyles[variant], className)}
      {...props}
    >
      {dot && (
        <span
          className={cn('w-1.5 h-1.5 rounded-full shrink-0', dotColors[variant])}
        />
      )}
      {children}
    </span>
  );
}

export default Badge;
