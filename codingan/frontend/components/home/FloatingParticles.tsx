'use client';

/**
 * FloatingParticles — Pure CSS animated particles
 * Creates a subtle starfield / nebula effect behind hero section
 * Uses only CSS animations for maximum performance (GPU-accelerated)
 */
export default function FloatingParticles() {
  return (
    <div className="floating-particles-container" aria-hidden="true">
      {/* Large slow-moving orbs */}
      <div className="fp fp-lg fp-1" />
      <div className="fp fp-lg fp-2" />
      <div className="fp fp-lg fp-3" />
      {/* Medium particles */}
      <div className="fp fp-md fp-4" />
      <div className="fp fp-md fp-5" />
      <div className="fp fp-md fp-6" />
      <div className="fp fp-md fp-7" />
      {/* Small sparkle dots */}
      <div className="fp fp-sm fp-8" />
      <div className="fp fp-sm fp-9" />
      <div className="fp fp-sm fp-10" />
      <div className="fp fp-sm fp-11" />
      <div className="fp fp-sm fp-12" />
      <div className="fp fp-sm fp-13" />
      <div className="fp fp-sm fp-14" />
      <div className="fp fp-sm fp-15" />
    </div>
  );
}
