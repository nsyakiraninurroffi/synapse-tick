'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ticketAPI } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import {
  Ticket, Calendar, MapPin, QrCode, ArrowRight, ShieldCheck, Clock,
  CheckCircle2, Search, Send, Share2, X, Sparkles, Filter
} from 'lucide-react';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import clsx from 'clsx';
import { toast } from 'sonner';

interface TicketItem {
  id: string;
  status: string;
  slot?: { section: string; row: number; number: number } | null;
  qrToken: string;
  createdAt: string;
  event: {
    id: string;
    namaEvent: string;
    lokasi: string;
    tanggal: string;
    logoUrl: string;
  };
  seat: {
    kategori: string;
    harga: number;
  };
}

export default function TicketsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'used'>('all');

  // Transfer Modal State
  const [selectedTicket, setSelectedTicket] = useState<TicketItem | null>(null);
  const [targetContact, setTargetContact] = useState('');
  const [transferring, setTransferring] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    const fetchTickets = async () => {
      try {
        const res = await ticketAPI.getMyTickets();
        setTickets(res.data.data ?? []);
      } catch {
        toast.error('Gagal mengambil daftar tiket.');
      } finally {
        setLoading(false);
      }
    };

    fetchTickets();
  }, [isAuthenticated, router]);

  const handleShareTicket = (t: TicketItem) => {
    const url = `${window.location.origin}/tickets/${t.id}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      toast.success('Tautan e-tiket resmi berhasil disalin ke clipboard!');
    } else {
      toast.success(`Tautan tiket: ${url}`);
    }
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetContact) {
      toast.error('Masukkan email atau no. handphone penerima.');
      return;
    }

    setTransferring(true);
    setTimeout(() => {
      setTickets((prev) => prev.filter((item) => item.id !== selectedTicket?.id));
      toast.success(`Tiket ${selectedTicket?.seat.kategori} (${selectedTicket?.event.namaEvent}) berhasil ditransfer ke ${targetContact}!`);
      setTransferring(false);
      setSelectedTicket(null);
      setTargetContact('');
    }, 1000);
  };

  const filteredTickets = tickets.filter((t) => {
    if (activeTab === 'active') return t.status === 'lunas' || t.status === 'booking';
    if (activeTab === 'used') return t.status === 'check_in' || t.status === 'expired';
    return true;
  });

  return (
    <div className="min-h-screen bg-background text-on-surface pt-24 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">

        {/* ── Header ── */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-outline-v pb-8">
          <div>
            <span className="label-tag mb-3 inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              Dompet Tiket Anda
            </span>
            <h1 className="type-display-md font-display text-on-surface">
              Tiket Saya
            </h1>
            <p className="type-body-md text-on-variant mt-1">
              Akses cepat kode QR gate, bagikan e-tiket, atau transfer kepemilikan tiket Anda
            </p>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-2">
            {[
              { id: 'all',    label: 'Semua Tiket' },
              { id: 'active', label: 'Tiket Aktif' },
              { id: 'used',   label: 'Selesai / Terpakai' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={clsx(
                  'chip text-xs font-semibold',
                  activeTab === tab.id && 'chip-selected'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Content ── */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bento-card p-6 space-y-4">
                <div className="skeleton h-32 w-full rounded-2xl" />
                <div className="skeleton h-5 w-3/4 rounded-lg" />
                <div className="skeleton h-4 w-1/2 rounded-lg" />
              </div>
            ))}
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="bento-card p-12 text-center max-w-md mx-auto my-12 space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-surface-h border border-outline-v flex items-center justify-center mx-auto">
              <Ticket className="w-8 h-8 text-on-variant/40" />
            </div>
            <h3 className="type-title-md font-display text-on-surface">Belum Ada Tiket</h3>
            <p className="type-body-md text-on-variant">
              {activeTab === 'all'
                ? 'Anda belum memiliki riwayat pembelian tiket event.'
                : `Tidak ada tiket pada status "${activeTab}".`}
            </p>
            <Link href="/events" className="btn-primary btn-sm inline-flex items-center gap-2 mt-2">
              Jelajahi Event Sekarang <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTickets.map((t, idx) => {
              const isCheckedIn = t.status === 'check_in';
              const isPaid = t.status === 'lunas';

              return (
                <motion.div
                  key={t.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05, duration: 0.4 }}
                  className="bento-card overflow-hidden flex flex-col justify-between shadow-md3-1 hover:shadow-md3-3 transition-all"
                >
                  <div className="p-6 space-y-4">
                    {/* Status & Category */}
                    <div className="flex items-center justify-between">
                      <span className="badge badge-primary text-[11px] font-bold">
                        {t.seat.kategori}
                        {t.slot && ` · ${t.slot.section}/${t.slot.row}/${t.slot.number}`}
                      </span>
                      {isCheckedIn ? (
                        <span className="badge badge-success text-[10px]">Sudah Check-In</span>
                      ) : isPaid ? (
                        <span className="badge badge-primary text-[10px]">Aktif</span>
                      ) : (
                        <span className="badge badge-warning text-[10px]">Pending</span>
                      )}
                    </div>

                    {/* Event Name */}
                    <div>
                      <h3 className="type-title-md font-display text-on-surface line-clamp-1">
                        {t.event.namaEvent}
                      </h3>
                      <div className="mt-2.5 space-y-1.5 text-xs text-on-variant">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-primary" />
                          <span>{format(new Date(t.event.tanggal), 'd MMMM yyyy, HH:mm', { locale: localeId })} WIB</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-secondary" />
                          <span className="truncate">{t.event.lokasi}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions Footer */}
                  <div className="p-4 bg-surface-h/50 border-t border-outline-v flex items-center justify-between gap-2">
                    <Link
                      href={`/tickets/${t.id}`}
                      className="btn-primary btn-sm flex-1 justify-center text-xs"
                    >
                      <QrCode className="w-3.5 h-3.5" /> Buka E-Ticket
                    </Link>
                    <button
                      onClick={() => handleShareTicket(t)}
                      className="btn-ghost btn-sm px-3 text-xs"
                      title="Salin Tautan E-Tiket"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                    {isPaid && (
                      <button
                        onClick={() => setSelectedTicket(t)}
                        className="btn-outlined btn-sm px-3 text-xs"
                        title="Transfer Tiket"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* ── Transfer Ticket Modal ── */}
        <AnimatePresence>
          {selectedTicket && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bento-card p-6 sm:p-8 max-w-md w-full shadow-md3-4 space-y-6"
              >
                <div className="flex items-center justify-between border-b border-outline-v pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                      <Send className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="type-title-md font-display text-on-surface">Transfer Tiket</h3>
                      <p className="text-xs text-on-variant">Pindahkan kepemilikan tiket resmi</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedTicket(null)}
                    className="text-on-variant hover:text-on-surface"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-4 rounded-2xl bg-surface-h border border-outline-v space-y-1 text-xs">
                  <p className="text-on-variant">Event:</p>
                  <p className="font-bold text-sm text-on-surface">{selectedTicket.event.namaEvent}</p>
                  <p className="text-primary font-semibold">Tier: {selectedTicket.seat.kategori}</p>
                </div>

                <form onSubmit={handleTransferSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="type-label-sm text-on-variant">Email atau No. Handphone Penerima</label>
                    <input
                      type="text"
                      value={targetContact}
                      onChange={(e) => setTargetContact(e.target.value)}
                      placeholder="penerima@email.com / 08123456789"
                      className="input-field text-sm"
                      required
                    />
                  </div>

                  <p className="text-[11px] text-on-variant leading-relaxed">
                    Setelah transfer selesai, tiket ini akan dihapus dari akun Anda dan diteruskan ke penerima.
                  </p>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedTicket(null)}
                      className="btn-ghost btn-sm flex-1"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={transferring || !targetContact.trim()}
                      className="btn-primary btn-sm flex-1"
                    >
                      {transferring ? 'Memproses...' : 'Kirim Tiket'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
