'use client';

import React, { forwardRef } from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'glass' | 'ghost' | 'danger' | 'secondary';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium transition-all duration-200 select-none cursor-pointer focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-[0.98]';

    const sizeStyles = {
      sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
      md: 'h-10 px-4 text-sm rounded-xl gap-2',
      lg: 'h-12 px-6 text-sm sm:text-base rounded-xl gap-2.5',
    };

    const variantStyles = {
      primary:
        'font-bold text-[#1A1300] bg-[#FFC933] hover:bg-[#FFD75E] shadow-[var(--shadow-accent)] border border-[#FFE08A]/30 active:bg-[#F2B21A]',
      glass:
        'text-[var(--text-1)] bg-[var(--glass-bg)] hover:bg-[var(--glass-bg-hov)] border border-[var(--glass-border)] hover:border-[var(--glass-bord-h)] backdrop-blur-xl shadow-[var(--shadow-sm)]',
      ghost:
        'text-[var(--text-2)] hover:text-[var(--text-1)] bg-transparent hover:bg-[var(--glass-bg)] border border-transparent',
      danger:
        'text-red-500 bg-red-500/10 hover:bg-red-500/15 border border-red-500/20 active:bg-red-500/20',
      secondary:
        'text-[var(--accent-text)] bg-[var(--accent-soft)] hover:bg-[var(--accent-soft)]/80 border border-[var(--accent-border)]',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, sizeStyles[size], variantStyles[variant], className)}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
        ) : (
          leftIcon && <span className="shrink-0">{leftIcon}</span>
        )}
        {children}
        {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
