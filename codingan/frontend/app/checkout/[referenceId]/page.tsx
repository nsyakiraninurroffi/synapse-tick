'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { paymentAPI } from '@/lib/api';
import MidtransCheckout from '@/components/payment/MidtransCheckout';
import CountdownTimer from '@/components/ui/CountdownTimer';
import {
  Ticket,
  Calendar,
  MapPin,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  Loader2,
  Sparkles,
  Tag,
  Download,
  Mail,
  ExternalLink,
  QrCode,
  Printer,
  ChevronRight,
  Sparkle,
} from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import Link from 'next/link';
import { motion } from 'framer-motion';
import Badge from '@/components/ui/Badge';
import { toast } from 'sonner';

export default function CheckoutPage() {
  const { referenceId } = useParams();
  const router = useRouter();

  const [transaction, setTransaction] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await paymentAPI.checkStatus(referenceId as string);
      const data = res.data.data;
      setTransaction(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Transaksi tidak ditemukan.');
    } finally {
      setLoading(false);
    }
  }, [referenceId]);

  useEffect(() => {
    fetchStatus();
    // Only poll if pending
    const interval = setInterval(() => {
      if (transaction?.status === 'pending') {
        fetchStatus();
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [fetchStatus, transaction?.status]);

  // Handle PDF Download
  const handleDownloadPdf = async (ticketId: string) => {
    setDownloadingPdf(true);
    try {
      const res = await paymentAPI.downloadTicketPdf(ticketId);
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const eventName = (transaction.event?.namaEvent || 'Event').replace(/[^a-zA-Z0-9]/g, '_');
      link.download = `SynapseTick-${eventName}-${ticketId.slice(0, 8)}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('Tiket PDF berhasil diunduh!');
    } catch (err: any) {
      console.error('Download PDF error:', err);
      toast.error('Gagal mengunduh PDF tiket. Silakan coba kembali.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-28 pb-20 flex items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="w-10 h-10 text-[#3CD7F0] animate-spin mx-auto" />
          <p className="text-sm font-medium" style={{ color: 'var(--text-2)' }}>
            Memuat detail pembayaran...
          </p>
        </div>
      </div>
    );
  }

  if (error || !transaction) {
    return (
      <div className="min-h-screen pt-28 pb-20 px-4 flex items-center justify-center">
        <div
          className="p-8 max-w-md text-center space-y-4 rounded-3xl backdrop-blur-2xl"
          style={{
            background: 'var(--glass-bg)',
            border: '1px solid var(--glass-border)',
            boxShadow: 'var(--shadow-md)',
          }}
        >
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
          <h2 className="text-lg font-bold" style={{ color: 'var(--text-1)' }}>
            Transaksi Tidak Ditemukan
          </h2>
          <p className="text-xs" style={{ color: 'var(--text-2)' }}>
            {error || 'ID Transaksi tidak valid.'}
          </p>
          <Link
            href="/events"
            className="px-5 py-2.5 rounded-xl text-xs font-semibold text-[#03141A] inline-flex transition-all"
            style={{ background: '#3CD7F0' }}
          >
            Kembali ke Event
          </Link>
        </div>
      </div>
    );
  }

  const isSuccess = transaction.status === 'success';
  const isExpired =
    transaction.status === 'failed' ||
    (transaction.expiredAt && new Date() > new Date(transaction.expiredAt) && !isSuccess);

  // Grab the first ticket if available
  const tickets = transaction.tickets || [];
  const primaryTicket = tickets[0];

  // If SUCCESS: Render the Aesthetic Payment Receipt Screen
  if (isSuccess) {
    return (
      <div className="min-h-screen pt-24 pb-24 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto space-y-8">
        {/* Checkout Step Indicator */}
        <CheckoutStepper current={2} />

        {/* Animated Success Banner */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="relative overflow-hidden rounded-3xl p-7 sm:p-9 text-center space-y-4 shadow-2xl backdrop-blur-2xl border"
          style={{
            background: 'linear-gradient(135deg, rgba(52,199,89,0.12), rgba(60,215,240,0.14))',
            borderColor: 'rgba(52,199,89,0.3)',
          }}
        >
          {/* Ambient Lighting Circles */}
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-48 h-48 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-48 h-48 bg-[#3CD7F0]/20 rounded-full blur-3xl pointer-events-none" />

          {/* Success Check Badge */}
          <div className="relative z-10 w-20 h-20 mx-auto rounded-3xl bg-emerald-500 text-white flex items-center justify-center shadow-xl shadow-emerald-500/30">
            <CheckCircle2 className="w-11 h-11 stroke-[2.5]" />
          </div>

          <div className="relative z-10 space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 dark:text-emerald-400 text-xs font-black uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Pembayaran Berhasil Dikonfirmasi</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight" style={{ color: 'var(--text-1)' }}>
              E-Ticket Resmi Anda Telah Terbit!
            </h1>
            <p className="text-sm max-w-lg mx-auto" style={{ color: 'var(--text-2)' }}>
              Transaksi selesai dan tiket digital Anda telah aktif serta siap digunakan untuk masuk venue.
            </p>
          </div>

          {/* E-Ticket Delivery Notice Card */}
          <div
            className="relative z-10 p-4 rounded-2xl border text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm"
            style={{
              background: 'var(--glass-bg)',
              borderColor: 'rgba(60,215,240,0.3)',
            }}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#3CD7F0]/15 text-[#3CD7F0] flex items-center justify-center shrink-0 mt-0.5">
                <Mail className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-bold" style={{ color: 'var(--text-1)' }}>
                  E-Ticket Siap Digunakan
                </p>
                <p className="text-[11px]" style={{ color: 'var(--text-2)' }}>
                  Tiket digital Anda aktif dan bisa langsung digunakan untuk masuk venue. Unduh atau cetak PDF-nya
                  dari halaman ini, dan simpan juga di{' '}
                  <strong className="text-[#3CD7F0]">{transaction.user?.email || 'akun Anda'}</strong>.
                </p>
                {primaryTicket && (
                  <div className="pt-1.5">
                    <a
                      href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/tickets/${primaryTicket.id}/email-preview`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3CD7F0]/15 hover:bg-[#3CD7F0]/25 text-[#52DCF3] text-[11px] font-bold border border-[#3CD7F0]/30 transition-all cursor-pointer"
                    >
                      <span>Lihat Format E-Ticket</span>
                      <span className="text-[10px]">↗</span>
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons: PDF Download + Gate QR */}
          <div className="relative z-10 flex flex-wrap items-center justify-center gap-3 pt-2">
            {primaryTicket && (
              <button
                type="button"
                onClick={() => handleDownloadPdf(primaryTicket.id)}
                disabled={downloadingPdf}
                className="py-3 px-6 rounded-2xl bg-[#3CD7F0] hover:bg-[#22BDDB] text-[#03141A] text-xs font-black shadow-lg shadow-[#3CD7F0]/25 transition-all flex items-center gap-2 active:scale-[0.98] disabled:opacity-60"
              >
                {downloadingPdf ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Menyiapkan PDF...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>Unduh E-Ticket (PDF Resmi)</span>
                  </>
                )}
              </button>
            )}

            {primaryTicket && (
              <Link
                href={`/tickets/${primaryTicket.id}`}
                className="py-3 px-5 rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)] hover:bg-[var(--glass-border)] text-xs font-bold transition-all flex items-center gap-2"
                style={{ color: 'var(--text-1)' }}
              >
                <QrCode className="w-4 h-4 text-[#3CD7F0]" />
                <span>Buka QR Gate Masuk</span>
              </Link>
            )}

            <Link
              href="/my-tickets"
              className="py-3 px-5 rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)] hover:bg-[var(--glass-border)] text-xs font-bold transition-all flex items-center gap-2"
              style={{ color: 'var(--text-1)' }}
            >
              <Ticket className="w-4 h-4 text-emerald-500" />
              <span>Semua Tiket Saya</span>
            </Link>
          </div>
        </motion.div>

        {/* Transaction & Ticket Details Card */}
        <div
          className="rounded-3xl p-6 sm:p-8 space-y-6 backdrop-blur-2xl border"
          style={{
            background: 'var(--glass-bg)',
            borderColor: 'var(--glass-border)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div className="flex items-center justify-between pb-4 border-b border-[var(--divider)]">
            <h2 className="text-base font-bold" style={{ color: 'var(--text-1)' }}>
              Detail Transaksi & E-Ticket
            </h2>
            <button
              type="button"
              onClick={() => window.print()}
              className="text-xs font-semibold text-[#3CD7F0] flex items-center gap-1.5 hover:underline"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Bukti</span>
            </button>
          </div>

          {/* Event Card */}
          {transaction.event && (
            <div className="flex flex-col sm:flex-row gap-4 p-4 rounded-2xl bg-[var(--glass-bg)] border border-[var(--glass-border)]">
              {transaction.event.bannerUrl ? (
                <img loading="lazy" decoding="async"
                  src={transaction.event.bannerUrl}
                  alt={transaction.event.namaEvent}
                  className="w-full sm:w-28 h-28 rounded-xl object-cover shrink-0"
                />
              ) : (
                <div className="w-full sm:w-28 h-28 rounded-xl bg-[#3CD7F0]/10 text-[#3CD7F0] flex items-center justify-center shrink-0">
                  <Ticket className="w-10 h-10" />
                </div>
              )}
              <div className="space-y-1.5 flex-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#3CD7F0]">
                  {transaction.event.kategoriEvent || 'Festival & Konser'}
                </span>
                <h3 className="text-base font-black leading-snug" style={{ color: 'var(--text-1)' }}>
                  {transaction.event.namaEvent}
                </h3>
                <div className="text-xs space-y-1 pt-1" style={{ color: 'var(--text-2)' }}>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-[#3CD7F0]" />
                    <span>
                      {format(new Date(transaction.event.tanggal), 'EEEE, d MMMM yyyy', { locale: id })}
                      {transaction.event.jamBuka ? ` • ${transaction.event.jamBuka} WIB` : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-amber-500" />
                    <span>{transaction.event.lokasi}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Breakdown Table */}
          <div className="space-y-3 text-xs">
            <div className="flex justify-between py-2 border-b border-[var(--divider)]">
              <span style={{ color: 'var(--text-3)' }}>No. Referensi Pesanan</span>
              <span className="font-mono font-bold" style={{ color: 'var(--text-1)' }}>
                {transaction.referenceId}
              </span>
            </div>

            <div className="flex justify-between py-2 border-b border-[var(--divider)]">
              <span style={{ color: 'var(--text-3)' }}>Nama Pengunjung</span>
              <span className="font-bold" style={{ color: 'var(--text-1)' }}>
                {transaction.user?.nama || 'Pengunjung SynapseTick'}
              </span>
            </div>

            <div className="flex justify-between py-2 border-b border-[var(--divider)]">
              <span style={{ color: 'var(--text-3)' }}>Metode Pembayaran</span>
              <span className="font-bold uppercase text-[#3CD7F0]">
                {transaction.metodePembayaran?.replace(/_/g, ' ') || 'E-Wallet / Transfer'}
              </span>
            </div>

            <div className="flex justify-between py-2 border-b border-[var(--divider)]">
              <span style={{ color: 'var(--text-3)' }}>Waktu Transaksi</span>
              <span style={{ color: 'var(--text-2)' }}>
                {format(new Date(transaction.updatedAt || transaction.createdAt), 'd MMMM yyyy, HH:mm', {
                  locale: id,
                })}{' '}
                WIB
              </span>
            </div>

            {primaryTicket?.seat && (
              <div className="flex justify-between py-2 border-b border-[var(--divider)]">
                <span style={{ color: 'var(--text-3)' }}>Kategori & Kursi</span>
                <span className="font-bold text-emerald-500">
                  {primaryTicket.seat.kategori} {primaryTicket.seat.nomorKursi ? `• Seat ${primaryTicket.seat.nomorKursi}` : ''}
                </span>
              </div>
            )}

            <div className="flex justify-between py-3 text-base font-bold pt-4">
              <span style={{ color: 'var(--text-1)' }}>Total Terbayar (Lunas)</span>
              <span className="text-xl font-black text-[#3CD7F0]">
                Rp {Number(transaction.totalBayar || transaction.jumlah).toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          {/* Security stamp */}
          <div
            className="p-3.5 rounded-2xl flex items-center justify-between text-[11px]"
            style={{
              background: 'rgba(52,199,89,0.08)',
              border: '1px solid rgba(52,199,89,0.2)',
              color: '#34C759',
            }}
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" />
              <span>Tiket Resmi & Sah • Terverifikasi SynapseTick</span>
            </div>
            <span className="font-mono text-[10px] font-bold">STATUS: LUNAS</span>
          </div>
        </div>
      </div>
    );
  }

  // If PENDING or FAILED: Render Checkout Flow
  return (
    <div className="min-h-screen pt-24 pb-24 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-6">
      {/* Checkout Step Indicator */}
      <CheckoutStepper current={1} />

      {/* Header Back Link */}
      <Link
        href="/events"
        className="inline-flex items-center gap-2 text-xs font-semibold transition-colors"
        style={{ color: 'var(--text-2)' }}
        onMouseEnter={(e) => {
          e.currentTarget.style.color = 'var(--text-1)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.color = 'var(--text-2)';
        }}
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Event
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        {/* Left Column: Order Summary (3 cols) */}
        <div className="md:col-span-3 space-y-6">
          <div
            className="p-6 rounded-3xl space-y-5 backdrop-blur-2xl"
            style={{
              background: 'var(--glass-bg)',
              border: '1px solid var(--glass-border)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div
              className="flex items-center justify-between pb-4"
              style={{ borderBottom: '1px solid var(--divider)' }}
            >
              <Badge variant="accent" size="sm" dot>
                Ringkasan Pesanan
              </Badge>
              <span className="text-xs font-mono font-bold" style={{ color: 'var(--text-3)' }}>
                #{transaction.referenceId}
              </span>
            </div>

            {/* Event Header */}
            {transaction.event && (
              <div className="flex gap-4">
                {transaction.event.bannerUrl ? (
                  <img loading="lazy" decoding="async"
                    src={transaction.event.bannerUrl}
                    alt={transaction.event.namaEvent}
                    className="w-20 h-20 rounded-2xl object-cover shrink-0"
                    style={{ border: '1px solid var(--glass-border)' }}
                  />
                ) : (
                  <div
                    className="w-20 h-20 rounded-2xl flex items-center justify-center shrink-0"
                    style={{ background: 'var(--accent-soft)', color: '#3CD7F0' }}
                  >
                    <Ticket className="w-8 h-8" />
                  </div>
                )}
                <div>
                  <h3 className="text-base font-bold leading-snug" style={{ color: 'var(--text-1)' }}>
                    {transaction.event.namaEvent}
                  </h3>
                  <div className="space-y-1 mt-2 text-xs" style={{ color: 'var(--text-2)' }}>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#3CD7F0]" />
                      <span>
                        {format(new Date(transaction.event.tanggal), 'EEEE, d MMMM yyyy · HH:mm', {
                          locale: id,
                        })}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-amber-500" />
                      <span>{transaction.event.lokasi}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Price breakdown */}
            <div
              className="space-y-2.5 pt-4 text-xs"
              style={{ borderTop: '1px solid var(--divider)' }}
            >
              <div className="flex justify-between" style={{ color: 'var(--text-2)' }}>
                <span>Subtotal Tiket</span>
                <span className="font-semibold" style={{ color: 'var(--text-1)' }}>
                  Rp {Number(transaction.jumlah).toLocaleString('id-ID')}
                </span>
              </div>
              {Number(transaction.diskon) > 0 && (
                <div className="flex justify-between" style={{ color: '#34C759' }}>
                  <span className="flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5" /> Diskon Promo
                  </span>
                  <span className="font-bold">
                    - Rp {Number(transaction.diskon).toLocaleString('id-ID')}
                  </span>
                </div>
              )}
              <div
                className="flex justify-between text-sm font-bold pt-3"
                style={{
                  borderTop: '1px solid var(--divider)',
                  color: 'var(--text-1)',
                }}
              >
                <span>Total Pembayaran</span>
                <span className="text-xl font-bold" style={{ color: '#3CD7F0' }}>
                  Rp {Number(transaction.totalBayar || transaction.jumlah).toLocaleString('id-ID')}
                </span>
              </div>
            </div>
          </div>

          {/* Countdown & Instructions */}
          {!isExpired && transaction.expiredAt && (
            <div
              className="p-5 rounded-3xl flex items-center justify-between"
              style={{
                background: 'rgba(255,159,10,0.08)',
                border: '1px solid rgba(255,159,10,0.20)',
              }}
            >
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-amber-500 shrink-0 animate-pulse" />
                <div>
                  <p className="text-xs font-bold" style={{ color: 'var(--text-1)' }}>
                    Batas Waktu Pembayaran
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--text-3)' }}>
                    Selesaikan transaksi sebelum slot hangus
                  </p>
                </div>
              </div>
              <CountdownTimer expiresAt={transaction.expiredAt} />
            </div>
          )}
        </div>

        {/* Right Column: Multi-Payment Selector Hub (2 cols) */}
        <div className="md:col-span-2">
          {isExpired ? (
            <div
              className="p-8 text-center space-y-3 rounded-3xl"
              style={{
                background: 'rgba(255,69,58,0.06)',
                border: '1px solid rgba(255,69,58,0.20)',
              }}
            >
              <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
              <h3 className="text-base font-bold" style={{ color: 'var(--text-1)' }}>
                Pembayaran Kadaluarsa
              </h3>
              <p className="text-xs" style={{ color: 'var(--text-2)' }}>
                Batas waktu pembayaran 15 menit telah habis. Tiket telah dilepas kembali.
              </p>
              <Link
                href="/events"
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#03141A] inline-flex mt-2"
                style={{ background: '#3CD7F0' }}
              >
                Pesan Ulang Tiket
              </Link>
            </div>
          ) : (
            <MidtransCheckout
              referenceId={transaction.referenceId}
              totalBayar={Number(transaction.totalBayar || transaction.jumlah)}
              onSuccess={() => {
                fetchStatus();
              }}
              onPending={() => fetchStatus()}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Checkout progress stepper: Pesan → Bayar → Selesai ── */
function CheckoutStepper({ current }: { current: 1 | 2 }) {
  const steps = [
    { label: 'Pesan Tiket', desc: 'Pilih kursi & jumlah' },
    { label: 'Pembayaran', desc: 'Selesaikan pembayaran' },
    { label: 'E-Ticket', desc: 'Tiket siap digunakan' },
  ];
  return (
    <div
      className="flex items-center justify-center gap-2 sm:gap-3 max-w-xl mx-auto"
      aria-label="Tahap checkout"
    >
      {steps.map((s, i) => {
        const stepNum = i + 1;
        const done = stepNum < current;
        const active = stepNum === current;
        return (
          <div key={s.label} className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2">
              <span
                className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 transition-all"
                style={{
                  background: done || active ? '#3CD7F0' : 'var(--glass-bg)',
                  color: done || active ? '#fff' : 'var(--text-3)',
                  border: done || active ? 'none' : '1px solid var(--glass-border)',
                }}
              >
                {done ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  stepNum
                )}
              </span>
              <div className="hidden sm:block">
                <p
                  className="text-[11px] font-bold leading-tight"
                  style={{ color: active ? 'var(--text-1)' : 'var(--text-3)' }}
                >
                  {s.label}
                </p>
                <p className="text-[9px] leading-tight" style={{ color: 'var(--text-3)' }}>
                  {s.desc}
                </p>
              </div>
            </div>
            {i < steps.length - 1 && (
              <div
                className="w-6 sm:w-10 h-px"
                style={{ background: stepNum < current ? '#3CD7F0' : 'var(--glass-border)' }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
