'use client';

import HandNote from '@/components/ui/HandNote';
import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';

const footerLinks = [
  {
    heading: 'Penonton',
    links: [
      { label: 'Semua event', href: '/events' },
      { label: 'Tiket saya', href: '/my-tickets' },
      { label: 'E-wallet', href: '/wallet' },
    ],
  },
  {
    heading: 'Penyelenggara',
    links: [
      { label: 'Dashboard', href: '/dashboard/organizer' },
      { label: 'Buat event', href: '/events/create' },
      { label: 'Scan gerbang', href: '/dashboard/staff' },
      { label: 'Panel vendor', href: '/dashboard/vendor' },
    ],
  },
  {
    heading: 'Bantuan',
    links: [
      { label: 'Pusat bantuan', href: '/help' },
      { label: 'Syarat dan ketentuan', href: '/terms' },
      { label: 'Kebijakan privasi', href: '/privacy' },
      { label: 'Hubungi kami', href: '/contact' },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t" style={{ borderColor: 'var(--divider)' }}>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <Logo size="md" href="/" />
            <p className="mt-3 max-w-[16rem] text-sm leading-relaxed" style={{ color: 'var(--text-2)' }}>
              Tiket event dengan pilihan kursi di denah stadion 3D.
            </p>
            <HandNote className="mt-4">dibuat dengan teliti di Cianjur</HandNote>
          </div>
          {footerLinks.map(({ heading, links }) => (
            <div key={heading}>
              <h4 className="text-sm font-semibold">{heading}</h4>
              <ul className="mt-3 space-y-2">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="text-sm hover:text-[var(--text-1)]" style={{ color: 'var(--text-2)' }}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-10 border-t pt-6 text-xs" style={{ borderColor: 'var(--divider)', color: 'var(--text-3)' }}>
          &copy; {new Date().getFullYear()} SynapseTick
        </p>
      </div>
    </footer>
  );
}
