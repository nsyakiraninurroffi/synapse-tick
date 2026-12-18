'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * Menempel anak ke <body>. Layout situs membungkus halaman dalam <main class="relative z-10">, yang
 * membuat tumpukan z-index sendiri; layar penuh pemilih kursi harus keluar darinya supaya berada di
 * atas navbar.
 */
export default function Portal({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? createPortal(children, document.body) : null;
}
