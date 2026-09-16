'use client';

import { ReactNode } from 'react';
import { motion } from 'framer-motion';

interface SectionHeaderProps {
  label?: string;
  title: string | ReactNode;
  description?: string;
  align?: 'center' | 'left';
  className?: string;
}

/**
 * Reusable section header with label pill, animated title, and description
 */
export default function SectionHeader({
  label,
  title,
  description,
  align = 'center',
  className = '',
}: SectionHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className={`max-w-2xl ${align === 'center' ? 'mx-auto text-center' : ''} ${className}`}
    >
      {label && (
        <span className="section-label mb-4 inline-flex">{label}</span>
      )}
      <h2 className="text-display-sm sm:text-display-md font-display text-zinc-900 dark:text-white mt-2">
        {title}
      </h2>
      {description && (
        <p className="text-body-sm sm:text-body-md text-zinc-500 dark:text-zinc-400 mt-3 leading-relaxed">
          {description}
        </p>
      )}
    </motion.div>
  );
}
