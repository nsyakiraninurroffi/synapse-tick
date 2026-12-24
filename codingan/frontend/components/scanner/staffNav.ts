import { History, ScanLine } from 'lucide-react';

/** Menu petugas gate, dipakai navbar dan dashboard petugas. */
export const staffNavItems = [
  { href: '/dashboard/staff', label: 'Scan Tiket', icon: ScanLine },
  { href: '/dashboard/staff/history', label: 'Riwayat Masuk', icon: History },
];
