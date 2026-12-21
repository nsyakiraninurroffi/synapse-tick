'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ticketAPI } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { Ticket, Calendar, MapPin, QrCode, ArrowRight, ShieldCheck, Clock, CheckCircle2 } from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { SkeletonTicket } from '@/components/ui/Skeleton';
import Badge from '@/components/ui/Badge';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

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

export default function MyTicketsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'used' | 'refunded'>('all');

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    const fetchTickets = async () => {
      try {
        const res = await ticketAPI.getMyTickets();
        setTickets(res.data.data);
      } catch {
        toast.error('Gagal mengambil daftar tiket.');
      } finally {
        setLoading(false);
      }
    };

    fetchTickets();
  }, [isAuthenticated, router]);

  const filteredTickets = tickets.filter((t) => {
    if (activeTab === 'active') return t.status === 'lunas' || t.status === 'booking';
    if (activeTab === 'used') return t.status === 'check_in' || t.status === 'expired';
    if (activeTab === 'refunded') return t.status === 'refunded';
    return true;
  });

  return (
    <div className="pt-24 sm:pt-28 pb-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Badge variant="accent" size="sm" dot>
            Dompet Tiket
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1.5" style={{ color: 'var(--text-1)' }}>
            Tiket Saya
          </h1>
          <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--text-2)' }}>
            Kelola dan tampilkan E-Ticket event Anda secara instan & offline
          </p>
        </div>

        <Link
          href="/events"
          className="px-4 py-2 rounded-xl text-xs font-semibold text-[#1A1300] inline-flex items-center gap-1.5 transition-all active:scale-[0.98] self-start sm:self-auto shadow-[var(--shadow-accent)]"
          style={{ background: '#FFC933' }}
        >
          + Cari Event Baru
        </Link>
      </div>

      {/* Filter Segmented Control */}
      <div
        className="flex items-center gap-1 p-1 rounded-2xl w-fit"
        style={{
          background: 'var(--glass-bg)',
          border: '1px solid var(--glass-border)',
        }}
      >
        {[
          { id: 'all', label: 'Semua Tiket' },
          { id: 'active', label: 'Tiket Aktif' },
          { id: 'used', label: 'Selesai / Expired' },
          { id: 'refunded', label: 'Di-refund' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              'px-4 py-2 text-xs font-semibold rounded-xl transition-all duration-200',
              activeTab === tab.id
                ? 'bg-[#FFC933] text-[#1A1300] shadow-sm'
                : 'text-[var(--text-2)] hover:text-[var(--text-1)]'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tickets List */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <SkeletonTicket key={i} />
          ))}
        </div>
      ) : filteredTickets.length === 0 ? (
        <div
          className="p-12 text-center space-y-4 rounded-3xl backdrop-blur-xl"
          style={{
            background: 'var(--glass-bg)',
            border: '1px solid var(--glass-border)',
          }}
        >
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto"
            style={{ background: 'var(--accent-soft)', color: '#FFC933' }}
          >
            <Ticket className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-bold" style={{ color: 'var(--text-1)' }}>
              Belum Ada Tiket
            </h3>
            <p className="text-xs mt-1" style={{ color: 'var(--text-3)' }}>
              Anda belum memiliki tiket di kategori ini.
            </p>
          </div>
          <Link
            href="/events"
            className="px-4 py-2 rounded-xl text-xs font-semibold text-[#1A1300] inline-flex transition-all"
            style={{ background: '#FFC933' }}
          >
            Jelajahi Event Terdekat
          </Link>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredTickets.map((t, idx) => {
            const isPaid = t.status === 'lunas';
            const isCheckedIn = t.status === 'check_in';
            const isBooking = t.status === 'booking';

            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.04 }}
              >
                <div
                  className="p-5 rounded-2xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 min-w-0 transition-all duration-300 hover:-translate-y-0.5 group"
                  style={{
                    background: 'var(--glass-bg)',
                    border: '1px solid var(--glass-border)',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--glass-bord-h)';
                    e.currentTarget.style.background = 'var(--glass-bg-hov)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--glass-border)';
                    e.currentTarget.style.background = 'var(--glass-bg)';
                  }}
                >
                  <div className="flex items-center gap-4 min-w-0 sm:flex-1">
                    {/* Event Logo Thumbnail */}
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-black/5 overflow-hidden shrink-0 relative">
                      {t.event.logoUrl ? (
                        <img loading="lazy" decoding="async"
                          src={t.event.logoUrl}
                          alt={t.event.namaEvent}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Ticket className="w-8 h-8 text-[#FFC933]/30" />
                        </div>
                      )}
                    </div>

                    {/* Ticket Details */}
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="accent" size="sm">
                          {t.seat.kategori}
                        </Badge>
                        {t.slot && (
                          <Badge variant="neutral" size="sm">
                            Blok {t.slot.section} · Baris {t.slot.row} · Kursi {t.slot.number}
                          </Badge>
                        )}
                        {isCheckedIn ? (
                          <Badge variant="neutral" size="sm">
                            <CheckCircle2 className="w-3 h-3 text-[#34C759]" /> Checked In
                          </Badge>
                        ) : t.status === 'refunded' ? (
                          <Badge variant="danger" size="sm">
                            Di-refund
                          </Badge>
                        ) : isPaid ? (
                          <Badge variant="success" size="sm" dot>
                            Aktif
                          </Badge>
                        ) : isBooking ? (
                          <Badge variant="warning" size="sm" dot>
                            Menunggu Bayar
                          </Badge>
                        ) : (
                          <Badge variant="danger" size="sm">
                            Expired
                          </Badge>
                        )}
                      </div>

                      <h3
                        className="text-base sm:text-lg font-bold truncate group-hover:text-[#FFC933] transition-colors"
                        style={{ color: 'var(--text-1)' }}
                      >
                        {t.event.namaEvent}
                      </h3>

                      <div className="flex flex-wrap items-center gap-3 text-xs" style={{ color: 'var(--text-2)' }}>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-[#FFC933]" />
                          {format(new Date(t.event.tanggal), 'd MMM yyyy, HH:mm', { locale: id })} WIB
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-amber-500" />
                          <span className="truncate">{t.event.lokasi}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div
                    className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-4 pt-3 sm:pt-0 shrink-0"
                    style={{ borderTop: '1px solid var(--divider)' }}
                  >
                    <div className="text-left sm:text-right">
                      <p className="text-[11px]" style={{ color: 'var(--text-3)' }}>
                        Harga Tiket
                      </p>
                      <p className="text-sm font-bold" style={{ color: 'var(--text-1)' }}>
                        Rp {Number(t.seat.harga).toLocaleString('id-ID')}
                      </p>
                    </div>

                    <Link
                      href={`/tickets/${t.id}`}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-[#1A1300] flex items-center gap-1.5 transition-all shadow-[var(--shadow-accent)]"
                      style={{ background: '#FFC933' }}
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Lihat QR</span>
                    </Link>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
