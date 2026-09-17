'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { LogoMark } from '@/components/ui/Logo';
import { QrCode, ShieldCheck, Ticket, Wifi, Fingerprint } from 'lucide-react';

/**
 * Ticket3DScene — Interactive 3D floating ticket with mouse parallax
 * Uses CSS 3D transforms + perspective for premium presentation feel
 * Responsive: stacked on mobile, side-by-side on desktop
 */
export default function Ticket3DScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [rotation, setRotation] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);
  const rafRef = useRef<number>(0);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const maxRotation = 12;

    // Throttle via rAF for smooth 60fps
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const rotateY = ((e.clientX - centerX) / (rect.width / 2)) * maxRotation;
      const rotateX = -((e.clientY - centerY) / (rect.height / 2)) * maxRotation;
      setRotation({
        x: Math.max(-maxRotation, Math.min(maxRotation, rotateX)),
        y: Math.max(-maxRotation, Math.min(maxRotation, rotateY)),
      });
    });
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => {
      el.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(rafRef.current);
    };
  }, [handleMouseMove]);

  const resetRotation = () => setRotation({ x: 0, y: 0 });

  return (
    <div
      ref={containerRef}
      className="ticket3d-scene"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => { setIsHovered(false); resetRotation(); }}
    >
      {/* Glow ring behind ticket */}
      <div className="ticket3d-glow" />

      {/* Main 3D Ticket */}
      <motion.div
        className="ticket3d-card"
        initial={{ opacity: 0, scale: 0.8, rotateX: 20 }}
        animate={{
          opacity: 1,
          scale: 1,
          rotateX: isHovered ? rotation.x : 5,
          rotateY: isHovered ? rotation.y : -8,
          rotateZ: isHovered ? 0 : -2,
        }}
        transition={{
          opacity: { duration: 0.8 },
          scale: { duration: 0.8, ease: [0.16, 1, 0.3, 1] },
          rotateX: { duration: isHovered ? 0.1 : 2, ease: 'easeOut' },
          rotateY: { duration: isHovered ? 0.1 : 2, ease: 'easeOut' },
          rotateZ: { duration: 2, ease: 'easeOut' },
        }}
      >
        {/* Holographic shimmer overlay */}
        <div className="ticket3d-shimmer" />

        {/* Ticket Content */}
        <div className="ticket3d-content">
          {/* Header */}
          <div className="ticket3d-header">
            <div className="ticket3d-logo flex items-center gap-2">
              <LogoMark size={22} />
              <span>SynapseTick</span>
            </div>
            <span className="ticket3d-badge">
              <ShieldCheck className="w-3 h-3" /> VERIFIED
            </span>
          </div>

          {/* Event info */}
          <div className="ticket3d-event">
            <p className="ticket3d-event-category">KONSER MUSIK</p>
            <h3 className="ticket3d-event-name">Java Jazz Festival 2026</h3>
            <p className="ticket3d-event-tier">VVIP 3-Days All Access Pass</p>
          </div>

          {/* Divider with perforations */}
          <div className="ticket3d-perforation">
            <div className="ticket3d-perf-circle ticket3d-perf-left" />
            <div className="ticket3d-perf-line" />
            <div className="ticket3d-perf-circle ticket3d-perf-right" />
          </div>

          {/* Bottom section: QR + info */}
          <div className="ticket3d-bottom">
            <div className="ticket3d-qr-wrapper">
              <div className="ticket3d-qr-box">
                <QrCode className="w-14 h-14 text-zinc-800" />
                <div className="ticket3d-scan-line" />
              </div>
              <p className="ticket3d-qr-label">
                QR Dinamis • AES-256
              </p>
            </div>
            <div className="ticket3d-meta">
              <div className="ticket3d-meta-row">
                <span className="ticket3d-meta-label">GATE</span>
                <span className="ticket3d-meta-value">VVIP Lobby A</span>
              </div>
              <div className="ticket3d-meta-row">
                <span className="ticket3d-meta-label">TANGGAL</span>
                <span className="ticket3d-meta-value">15-17 Mei 2026</span>
              </div>
              <div className="ticket3d-meta-row">
                <span className="ticket3d-meta-label">HARGA</span>
                <span className="ticket3d-meta-value font-bold">Rp 1.850.000</span>
              </div>
            </div>
          </div>
        </div>

        {/* Edge highlight */}
        <div className="ticket3d-edge-glow" />
      </motion.div>

      {/* Floating badge elements around the ticket */}
      <motion.div
        className="ticket3d-floating-badge ticket3d-fb-1"
        animate={{ y: [0, -8, 0], rotate: [0, 3, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <Wifi className="w-4 h-4" />
        <span>NFC Ready</span>
      </motion.div>

      <motion.div
        className="ticket3d-floating-badge ticket3d-fb-2"
        animate={{ y: [0, 10, 0], rotate: [0, -3, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
      >
        <Fingerprint className="w-4 h-4" />
        <span>NIK Verified</span>
      </motion.div>

      <motion.div
        className="ticket3d-floating-badge ticket3d-fb-3"
        animate={{ y: [0, -6, 0], rotate: [0, 2, 0] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
      >
        <ShieldCheck className="w-4 h-4" />
        <span>Anti-Calo</span>
      </motion.div>
    </div>
  );
}
