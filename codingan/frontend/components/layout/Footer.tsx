'use client';

import Link from 'next/link';
import { Ticket, Mail, MapPin, Twitter, Instagram, Github } from 'lucide-react';

const footerLinks = {
  platform: [
    { label: 'Jelajahi Event', href: '/events' },
    { label: 'Tiket Saya', href: '/my-tickets' },
    { label: 'E-Wallet', href: '/wallet' },
    { label: 'Daftar Gratis', href: '/register' },
  ],
  organizer: [
    { label: 'Dashboard Organizer', href: '/dashboard/organizer' },
    { label: 'Buat Event', href: '/events/create' },
    { label: 'Gate Scanner', href: '/dashboard/staff' },
    { label: 'Vendor Panel', href: '/dashboard/vendor' },
  ],
  support: [
    { label: 'Pusat Bantuan', href: '/help' },
    { label: 'Syarat & Ketentuan', href: '/terms' },
    { label: 'Kebijakan Privasi', href: '/privacy' },
    { label: 'Hubungi Kami', href: '/contact' },
  ],
};

const socials = [
  { icon: Twitter, href: 'https://twitter.com', label: 'Twitter' },
  { icon: Instagram, href: 'https://instagram.com/nssyyayy', label: 'Instagram' },
  { icon: Github, href: 'https://github.com/nsyakiraninurroffi', label: 'GitHub' },
];

export default function Footer() {
  return (
    <footer className="relative border-t" style={{ borderColor: 'var(--divider)', background: 'var(--glass-bg)', backdropFilter: 'blur(24px) saturate(180%)' }}>

      {/* Top accent gradient line */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] max-w-full h-px"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(var(--brand-primary-rgb), 0.4), rgba(236,72,153,0.3), transparent)' }} />

      {/* Ambient corner glow */}
      <div className="absolute top-0 left-0 w-80 h-80 pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(var(--brand-primary-rgb), 0.04) 0%, transparent 70%)', filter: 'blur(60px)' }} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">

          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-5">
            <Link href="/" className="flex items-center gap-2.5 group w-fit">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white transition-all duration-200 group-hover:scale-105 group-hover:shadow-[var(--shadow-glow)]"
                style={{ background: 'var(--brand-gradient)' }}>
                <Ticket className="w-4.5 h-4.5" />
              </div>
              <span className="text-xl font-bold tracking-tight text-[var(--text-1)]">
                Synapse<span className="text-brand-500">Tick</span>
              </span>
            </Link>
            <p className="text-body-sm leading-relaxed max-w-xs text-[var(--text-2)]">
              Layanan pembelian tiket event resmi, sistem verifikasi gerbang masuk cepat, dan kemudahan transaksi venue terpadu.
            </p>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-500 pt-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <a
                href="https://wa.me/6287820086222?text=Halo%20SynapseTick%20Official%2C%20saya%20memerlukan%20informasi%20bantuan%20layanan%20tiket."
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline flex items-center gap-1.5"
              >
                <span>WhatsApp Official: 0878-2008-6222</span>
              </a>
            </div>
            <div className="flex items-center gap-2.5 pt-1">
              {socials.map(({ icon: Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 border text-[var(--text-3)] hover:text-brand-500 hover:border-[var(--accent-border)] hover:bg-[var(--accent-soft)] hover:scale-105 active:scale-95"
                  style={{ borderColor: 'var(--glass-border)', background: 'var(--glass-bg)' }}
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Link Columns */}
          {[
            { heading: 'Platform', links: footerLinks.platform },
            { heading: 'Organizer', links: footerLinks.organizer },
            { heading: 'Bantuan', links: footerLinks.support },
          ].map(({ heading, links }) => (
            <div key={heading} className="space-y-4">
              <h4 className="text-caption uppercase text-[var(--text-1)]">
                {heading}
              </h4>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm transition-colors duration-150 text-[var(--text-2)] hover:text-brand-500"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 border-t"
          style={{ borderColor: 'var(--divider)' }}>
          <p className="text-xs text-[var(--text-3)]">
            &copy; {new Date().getFullYear()} SynapseTick. All rights reserved.
          </p>
          <div className="flex items-center gap-4 flex-wrap">
            <span className="flex items-center gap-1.5 text-xs text-[var(--text-3)]">
              <Mail className="w-3.5 h-3.5" /> nesyakiraninurroff@gmail.com
            </span>
            <span className="flex items-center gap-1.5 text-xs text-[var(--text-3)]">
              <MapPin className="w-3.5 h-3.5" /> Cianjur, Jawa Barat, Indonesia
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
