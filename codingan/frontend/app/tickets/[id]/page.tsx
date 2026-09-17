'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ticketAPI, refundAPI, paymentAPI } from '@/lib/api';
import { QRCodeSVG } from 'qrcode.react';
import {
  Ticket, Calendar, MapPin, ShieldCheck, RefreshCw, Download, ArrowLeft,
  CheckCircle2, Clock, AlertTriangle, Sparkles, ExternalLink, CalendarPlus,
  Share2, Apple, RotateCcw, XCircle, Copy, Check, Wallet, ShieldAlert,
  FileText, Printer, Loader2, MessageSquare
} from 'lucide-react';
import WhatsAppPreviewModal from '@/components/notification/WhatsAppPreviewModal';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import Badge from '@/components/ui/Badge';

interface TicketDetail {
  id: string;
  qrToken: string;
  status: string;
  createdAt: string;
  event: {
    id: string;
    namaEvent: string;
    lokasi: string;
    tanggal: string;
    logoUrl: string;
    organizer: { nama: string };
  };
  seat: {
    kategori: string;
    harga: number;
  };
  user: {
    nama: string;
    email: string;
  };
}

/**
 * Generate a Google Calendar link for the event
 */
function buildCalendarLink(event: TicketDetail['event'], seatKategori: string): string {
  const startDate = new Date(event.tanggal);
  const endDate = new Date(startDate.getTime() + 3 * 60 * 60 * 1000); // +3h

  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.namaEvent,
    dates: `${fmt(startDate)}/${fmt(endDate)}`,
    details: `🎫 Tiket ${seatKategori} — Dibeli via SynapseTick\nOrganizer: ${event.organizer.nama}`,
    location: event.lokasi,
    sf: 'true',
    output: 'xml',
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Generate downloadable .ics file for Apple Calendar / Outlook
 */
function downloadICS(event: TicketDetail['event'], ticketId: string, seatKategori: string) {
  const startDate = new Date(event.tanggal);
  const endDate = new Date(startDate.getTime() + 3 * 60 * 60 * 1000);

  const fmt = (d: Date) => d.toISOString().replace(/[-:.]/g, '').slice(0, 15) + 'Z';
  const now = fmt(new Date());

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SynapseTick//Event//ID',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:synapsetick-${ticketId}@synapsetick.id`,
    `DTSTAMP:${now}`,
    `DTSTART:${fmt(startDate)}`,
    `DTEND:${fmt(endDate)}`,
    `SUMMARY:${event.namaEvent}`,
    `DESCRIPTION:Tiket ${seatKategori} | Organizer: ${event.organizer.nama} | SynapseTick`,
    `LOCATION:${event.lokasi}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${event.namaEvent.replace(/\s+/g, '_')}_Ticket.ics`;
  a.click();
  URL.revokeObjectURL(url);
  toast.success('File kalender (.ics) berhasil diunduh!');
}

export default function TicketDetailPage() {
  const { id: ticketId } = useParams();
  const router = useRouter();
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [qrRefreshTimer, setQrRefreshTimer] = useState(30);
  const printRef = useRef<HTMLDivElement>(null);

  // Refund State
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [refundReason, setRefundReason] = useState('Jadwal bentrok / berhalangan hadir');
  const [refundSubmitting, setRefundSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    if (!ticket) return;
    setDownloadingPdf(true);
    const toastId = toast.loading('Menyiapkan E-Ticket PDF resmi...');
    try {
      const res = await paymentAPI.downloadTicketPdf(ticket.id);
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      const safeTitle = (ticket.event.namaEvent || 'Ticket').replace(/[^a-zA-Z0-9]/g, '_');
      a.href = url;
      a.download = `SynapseTick-${safeTitle}-${ticket.id.slice(0, 8)}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('E-Ticket PDF resmi berhasil diunduh! Siap dicetak.', { id: toastId });
    } catch (err: any) {
      console.error('Download PDF error:', err);
      toast.error('Gagal mengunduh PDF tiket. Pastikan Anda telah login.', { id: toastId });
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleCopyTicketId = () => {
    if (!ticket) return;
    navigator.clipboard.writeText(ticket.id);
    setCopied(true);
    toast.success('ID Tiket disalin ke clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRefundSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket) return;
    setRefundSubmitting(true);
    try {
      const res = await refundAPI.request({
        ticketId: ticket.id,
        alasan: refundReason,
        metodeRefund: 'wallet',
      });
      toast.success(res.data.message || 'Refund tiket berhasil diproses!');
      setTicket((prev) => prev ? { ...prev, status: 'refunded' } : prev);
      setIsRefundModalOpen(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal mengajukan refund tiket.');
    } finally {
      setRefundSubmitting(false);
    }
  };

  const fetchTicket = async () => {
    try {
      const res = await ticketAPI.getById(ticketId as string);
      setTicket(res.data.data);
    } catch {
      toast.error('Tiket tidak ditemukan.');
      router.push('/my-tickets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTicket();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticketId]);

  // QR auto-refresh every 30 seconds (AES-256 dynamic token)
  useEffect(() => {
    if (!ticket || ticket.status !== 'lunas') return;
    const interval = setInterval(async () => {
      setQrRefreshTimer((prev) => {
        if (prev <= 1) {
          ticketAPI
            .refreshQr(ticket.id)
            .then((res) => {
              if (res.data?.data?.qrToken) {
                setTicket((old) => (old ? { ...old, qrToken: res.data.data.qrToken } : old));
              }
            })
            .catch(() => {});
          return 30;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticket?.id, ticket?.status]);

  const handlePrint = () => window.print();

  const handleShare = async () => {
    if (navigator.share) {
      await navigator.share({
        title: `E-Ticket ${ticket?.event.namaEvent}`,
        text: `Lihat e-tiket saya untuk ${ticket?.event.namaEvent}`,
        url: window.location.href,
      });
    } else {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Link tiket disalin!');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center pt-24">
        <div className="text-center space-y-3">
          <RefreshCw className="w-10 h-10 text-[#6366F1] animate-spin mx-auto" />
          <p className="text-sm font-medium" style={{ color: 'var(--text-2)' }}>
            Memuat E-Ticket...
          </p>
        </div>
      </div>
    );
  }

  if (!ticket) return null;

  const isPaid = ticket.status === 'lunas';
  const isCheckedIn = ticket.status === 'check_in';
  const isRefunded = ticket.status === 'refunded';
  const isActive = (isPaid || isCheckedIn) && !isRefunded;

  const calendarLink = isActive ? buildCalendarLink(ticket.event, ticket.seat.kategori) : null;
  const eventDate = new Date(ticket.event.tanggal);

  return (
    <div className="pt-24 sm:pt-28 pb-20 max-w-3xl mx-auto px-4">
      {/* ── Top Actions Bar ── */}
      <div className="flex items-center justify-between mb-6 print:hidden gap-3 flex-wrap">
        <Link
          href="/my-tickets"
          className="inline-flex items-center gap-2 text-xs font-semibold transition-colors"
          style={{ color: 'var(--text-2)' }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = 'var(--text-1)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = 'var(--text-2)';
          }}
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Tiket Saya
        </Link>
        <div className="flex items-center gap-2">
          {isPaid && !isCheckedIn && !isRefunded && (
            <button
              type="button"
              onClick={() => setIsRefundModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all text-red-500 hover:text-red-600 border border-red-500/20 bg-red-500/5 hover:bg-red-500/10"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Ajukan Refund
            </button>
          )}
          <button
            type="button"
            onClick={handleShare}
            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all"
            style={{
              background: 'var(--glass-bg)',
              border: '1px solid var(--glass-border)',
              color: 'var(--text-1)',
            }}
          >
            <Share2 className="w-3.5 h-3.5" /> Bagikan
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 text-white transition-all shadow-sm active:scale-95 disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}
          >
            {downloadingPdf ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FileText className="w-3.5 h-3.5" />
            )}
            <span>Unduh PDF Resmi</span>
          </button>
          <button
            type="button"
            id="btn-whatsapp-notifications"
            onClick={() => setIsWhatsAppModalOpen(true)}
            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 text-emerald-500 border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 transition-all active:scale-95 shadow-sm"
          >
            <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
            <span>WhatsApp (087820086222)</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all text-[var(--text-1)] border border-[var(--glass-border)] hover:bg-[var(--glass-bg)]"
          >
            <Printer className="w-3.5 h-3.5" /> Cetak
          </button>
        </div>
      </div>

      {/* ── Main E-Ticket Card ── */}
      <motion.div
        ref={printRef}
        initial={{ opacity: 0, scale: 0.97, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="overflow-hidden rounded-3xl backdrop-blur-2xl"
        style={{
          background: 'var(--glass-bg)',
          border: '1px solid var(--glass-border)',
          boxShadow: 'var(--shadow-lg)',
        }}
      >
        {/* Event Banner Header */}
        {ticket.event.logoUrl && (
          <div className="relative h-40 overflow-hidden">
            <img
              src={ticket.event.logoUrl}
              alt={ticket.event.namaEvent}
              className="w-full h-full object-cover"
            />
            <div
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(to top, var(--glass-bg) 0%, rgba(0,0,0,0.3) 100%)',
              }}
            />
          </div>
        )}

        {/* Header Content */}
        <div className="p-6 sm:p-8 relative z-10" style={{ borderBottom: '1px solid var(--divider)' }}>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <Badge variant="accent" size="sm" dot>
                Official E-Ticket
              </Badge>
              <h1 className="text-xl sm:text-3xl font-bold tracking-tight mt-2 leading-tight" style={{ color: 'var(--text-1)' }}>
                {ticket.event.namaEvent}
              </h1>
              <p className="text-xs mt-1" style={{ color: 'var(--text-3)' }}>
                Organized by {ticket.event.organizer.nama}
              </p>
            </div>

            <div className="shrink-0">
              {isRefunded ? (
                <Badge variant="danger" size="lg">
                  <XCircle className="w-4 h-4 text-red-500" /> Dibatalkan / Di-refund
                </Badge>
              ) : isCheckedIn ? (
                <Badge variant="neutral" size="lg">
                  <CheckCircle2 className="w-4 h-4 text-[#34C759]" /> Checked In
                </Badge>
              ) : isPaid ? (
                <Badge variant="success" size="lg" dot>
                  Tiket Aktif
                </Badge>
              ) : (
                <Badge variant="warning" size="lg" dot>
                  Menunggu Pembayaran
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* ── Ticket Details Body ── */}
        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          {/* Info Details — Left 2 cols */}
          <div className="md:col-span-2 space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-0.5">
                <p className="text-[10px] uppercase font-bold tracking-wider" style={{ color: 'var(--text-3)' }}>
                  Kategori Tiket
                </p>
                <p className="font-bold text-base" style={{ color: '#6366F1' }}>
                  {ticket.seat.kategori}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-[10px] uppercase font-bold tracking-wider" style={{ color: 'var(--text-3)' }}>
                  Harga Tiket
                </p>
                <p className="font-bold text-base" style={{ color: 'var(--text-1)' }}>
                  Rp {Number(ticket.seat.harga).toLocaleString('id-ID')}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-[10px] uppercase font-bold tracking-wider" style={{ color: 'var(--text-3)' }}>
                  Pemegang Tiket
                </p>
                <p className="font-semibold text-sm" style={{ color: 'var(--text-1)' }}>
                  {ticket.user.nama}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-[10px] uppercase font-bold tracking-wider" style={{ color: 'var(--text-3)' }}>
                  ID Tiket
                </p>
                <p className="font-mono text-xs" style={{ color: 'var(--text-2)' }}>
                  {ticket.id.substring(0, 14)}…
                </p>
              </div>
            </div>

            <div className="space-y-2.5 pt-3" style={{ borderTop: '1px solid var(--divider)' }}>
              <div className="flex items-center gap-2.5 text-sm" style={{ color: 'var(--text-2)' }}>
                <div className="p-1.5 rounded-lg shrink-0" style={{ background: 'var(--accent-soft)', color: '#6366F1' }}>
                  <Calendar className="w-3.5 h-3.5" />
                </div>
                <span className="font-medium">
                  {format(eventDate, 'EEEE, d MMMM yyyy', { locale: id })}
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-sm" style={{ color: 'var(--text-2)' }}>
                <div className="p-1.5 rounded-lg shrink-0" style={{ background: 'var(--accent-soft)', color: '#6366F1' }}>
                  <Clock className="w-3.5 h-3.5" />
                </div>
                <span className="font-medium">{format(eventDate, 'HH:mm')} WIB</span>
              </div>
              <div className="flex items-center gap-2.5 text-sm" style={{ color: 'var(--text-2)' }}>
                <div className="p-1.5 rounded-lg shrink-0" style={{ background: 'rgba(255,159,10,0.12)', color: '#FF9F0A' }}>
                  <MapPin className="w-3.5 h-3.5" />
                </div>
                <span className="font-medium">{ticket.event.lokasi}</span>
              </div>
            </div>
          </div>

          {/* QR Code — Right 1 col */}
          <div className="md:col-span-1 flex flex-col items-center">
            <div
              className="p-4 rounded-2xl bg-white text-center w-full shadow-md"
              style={{ border: '1px solid var(--glass-border)' }}
            >
              {isRefunded ? (
                <div className="py-6 px-2 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
                    <XCircle className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-bold text-red-600 text-sm">Tiket Telah Di-refund</p>
                    <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">
                      Dana pengembalian telah otomatis masuk ke Saldo E-Wallet Anda.
                    </p>
                  </div>
                  <Link
                    href="/wallet"
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-sm hover:bg-indigo-700 transition-all w-full"
                  >
                    <Wallet className="w-3.5 h-3.5" /> Cek Saldo E-Wallet
                  </Link>
                </div>
              ) : isActive ? (
                <>
                  <div className="p-2 bg-white rounded-2xl mb-2 flex justify-center shadow-sm">
                    <QRCodeSVG
                      value={ticket.id}
                      size={190}
                      level="M"
                      includeMargin={true}
                    />
                  </div>
                  <div className="flex items-center justify-center gap-1 text-[10px] text-gray-500 font-mono">
                    <RefreshCw className="w-3 h-3 text-[#6366F1] animate-spin" />
                    <span>Auto refresh {qrRefreshTimer}s</span>
                  </div>
                  <p className="text-[10px] text-gray-700 font-bold mt-1">🎫 Unified Pass (Gate & Vendor)</p>
                  
                  {/* Salin ID Tiket Button */}
                  <button
                    type="button"
                    onClick={handleCopyTicketId}
                    className="mt-2.5 w-full py-1.5 px-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-[11px] font-semibold flex items-center justify-center gap-1 transition-all"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-gray-500" />}
                    <span>{copied ? 'ID Disalin!' : 'Salin ID Tiket untuk POS/Gate'}</span>
                  </button>

                  {/* Unduh PDF Button under QR */}
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    disabled={downloadingPdf}
                    className="mt-2 w-full py-1.5 px-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all border border-indigo-200 disabled:opacity-60"
                  >
                    {downloadingPdf ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                    ) : (
                      <FileText className="w-3.5 h-3.5 text-indigo-600" />
                    )}
                    <span>Unduh PDF Resmi (High-Res)</span>
                  </button>
                </>
              ) : (
                <div className="py-8 text-center space-y-2">
                  <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto" />
                  <p className="font-bold text-amber-600 text-sm">QR Belum Aktif</p>
                  <p className="text-xs text-gray-500">Muncul setelah pembayaran dikonfirmasi.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Add to Calendar Section ── */}
        {isActive && calendarLink && (
          <div className="px-6 sm:px-8 pb-6 sm:pb-8 print:hidden">
            <div
              className="p-4 rounded-2xl space-y-3"
              style={{
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
              }}
            >
              <div className="flex items-center gap-2">
                <CalendarPlus className="w-4 h-4 text-[#6366F1]" />
                <p className="text-sm font-semibold" style={{ color: 'var(--text-1)' }}>
                  Simpan Jadwal ke Kalender
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <a
                  href={calendarLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  id="add-to-google-calendar"
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold transition-all"
                  style={{
                    background: 'var(--glass-bg)',
                    border: '1px solid var(--glass-border)',
                    color: 'var(--text-1)',
                  }}
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                  <span>Google Calendar</span>
                  <ExternalLink className="w-3.5 h-3.5 ml-auto opacity-40" />
                </a>

                <button
                  type="button"
                  onClick={() => downloadICS(ticket.event, ticket.id, ticket.seat.kategori)}
                  id="download-ics"
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold transition-all"
                  style={{
                    background: 'var(--glass-bg)',
                    border: '1px solid var(--glass-border)',
                    color: 'var(--text-1)',
                  }}
                >
                  <Apple className="w-4 h-4 shrink-0" />
                  <span>Apple Calendar (.ics)</span>
                  <Download className="w-3.5 h-3.5 ml-auto opacity-40" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* WhatsApp Gateway Realtime Card */}
        <div className="p-6 sm:p-8 pt-0 print:hidden">
          <div
            className="p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-all"
            style={{
              background: 'rgba(16, 185, 129, 0.06)',
              border: '1px solid rgba(16, 185, 129, 0.2)',
            }}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 flex items-center justify-center shrink-0">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-bold" style={{ color: 'var(--text-1)' }}>
                    Layanan WhatsApp Resmi (0878-2008-6222)
                  </p>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-500">
                    Resmi ✓
                  </span>
                </div>
                <p className="text-[11px]" style={{ color: 'var(--text-3)' }}>
                  Kirim salinan tiket, bagikan ke teman, atau hubungi langsung CS resmi SynapseTick via WhatsApp.
                </p>
              </div>
            </div>
            <button
              type="button"
              id="btn-card-open-whatsapp"
              onClick={() => setIsWhatsAppModalOpen(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-600 text-white transition-all shrink-0 flex items-center gap-1.5 shadow-sm active:scale-95"
            >
              <span>Buka Layanan WhatsApp</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Ticket Footer */}
        <div
          className="px-6 sm:px-8 py-3.5 flex items-center justify-between text-xs"
          style={{
            borderTop: '1px dashed var(--glass-border)',
            color: 'var(--text-3)',
          }}
        >
          <span>Tunjukkan QR Code ini kepada petugas gate saat masuk event</span>
          <span className="font-mono text-[10px]">SYNAPSETICK-SECURE</span>
        </div>
      </motion.div>

      {/* ── Modal Pengajuan Refund Tiket ── */}
      {isRefundModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div
            className="w-full max-w-lg p-6 sm:p-8 rounded-3xl backdrop-blur-2xl space-y-6 shadow-2xl border"
            style={{
              background: 'var(--glass-bg)',
              borderColor: 'var(--glass-border)',
              color: 'var(--text-1)',
            }}
          >
            <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: 'var(--divider)' }}>
              <div className="flex items-center gap-2.5 text-red-500">
                <div className="p-2 rounded-xl bg-red-500/10">
                  <RotateCcw className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Pengajuan Refund Tiket</h3>
                  <p className="text-xs text-gray-500">Proses pembatalan resmi tiket event</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRefundModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-black/5 text-gray-400 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            {/* Rincian Refund */}
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-2">
              <div className="flex items-center gap-2 text-amber-600 font-bold text-xs">
                <ShieldAlert className="w-4 h-4" />
                <span>Ketentuan Pengembalian Dana</span>
              </div>
              <p className="text-xs text-amber-700 dark:text-amber-400 leading-relaxed">
                Pengembalian dana sebesar 100% nominal tiket (<strong>Rp {Number(ticket.seat.harga).toLocaleString('id-ID')}</strong>) akan otomatis dikreditkan langsung secara instan ke <strong>Saldo E-Wallet SynapseTick</strong> Anda.
              </p>
            </div>

            <form onSubmit={handleRefundSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold" style={{ color: 'var(--text-2)' }}>
                  Pilih Alasan Pembatalan / Refund <span className="text-red-500">*</span>
                </label>
                <select
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-red-500/40"
                  style={{
                    background: 'var(--glass-bg)',
                    borderColor: 'var(--glass-border)',
                    color: 'var(--text-1)',
                  }}
                  required
                >
                  <option value="Jadwal bentrok / berhalangan hadir">Jadwal bentrok / berhalangan hadir</option>
                  <option value="Perubahan rencana pribadi">Perubahan rencana pribadi</option>
                  <option value="Salah memilih kategori tiket">Salah memilih kategori tiket</option>
                  <option value="Keperluan mendesak lainnya">Keperluan mendesak lainnya</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold" style={{ color: 'var(--text-2)' }}>
                  Metode Pengembalian Dana
                </label>
                <div
                  className="p-3.5 rounded-2xl border flex items-center justify-between"
                  style={{
                    background: 'var(--glass-bg)',
                    borderColor: 'var(--glass-border)',
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
                      <Wallet className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold">Saldo E-Wallet SynapseTick</p>
                      <p className="text-[10px] text-gray-500">Pencairan instan tanpa potongan biaya admin</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-500 px-2 py-0.5 rounded-full bg-emerald-500/10">
                    Instan ⚡
                  </span>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t" style={{ borderColor: 'var(--divider)' }}>
                <button
                  type="button"
                  onClick={() => setIsRefundModalOpen(false)}
                  disabled={refundSubmitting}
                  className="px-4 py-2.5 rounded-xl border text-xs font-bold text-gray-500 hover:bg-black/5"
                  style={{ borderColor: 'var(--glass-border)' }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={refundSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-bold transition-all shadow-md shadow-red-500/25 flex items-center gap-2 disabled:opacity-50"
                >
                  {refundSubmitting ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Memproses Refund...</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-4 h-4" />
                      <span>Konfirmasi Refund Tiket</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal Layanan WhatsApp Gateway ── */}
      <WhatsAppPreviewModal
        isOpen={isWhatsAppModalOpen}
        onClose={() => setIsWhatsAppModalOpen(false)}
        ticketId={ticket.id}
        eventTitle={ticket.event.namaEvent}
        ticketCategory={ticket.seat.kategori}
        holderName={ticket.user.nama}
      />
    </div>
  );
}
