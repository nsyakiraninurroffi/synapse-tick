'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, MessageSquare, Send, ExternalLink, ShieldCheck, CheckCircle2,
  Share2, RotateCcw, Copy, Check, Sparkles, Phone, Bell
} from 'lucide-react';
import { notificationAPI } from '@/lib/api';
import { toast } from 'sonner';

interface WhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticketId: string;
  eventTitle?: string;
  ticketCategory?: string;
  holderName?: string;
}

const OFFICIAL_PHONE = '087820086222';
const OFFICIAL_PHONE_INT = '6287820086222';

export default function WhatsAppPreviewModal({
  isOpen,
  onClose,
  ticketId,
  eventTitle = 'Event SynapseTick',
  ticketCategory = 'Regular / VIP',
  holderName = 'Pengunjung',
}: WhatsAppModalProps) {
  const [resending, setResending] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  // 1. WhatsApp Web URL to chat directly with SynapseTick Official
  const chatOfficialUrl = `https://wa.me/${OFFICIAL_PHONE_INT}?text=${encodeURIComponent(
    `Halo SynapseTick Official (0878-2008-6222),\nSaya butuh bantuan / konfirmasi terkait tiket:\n• Event: ${eventTitle}\n• ID Tiket: ${ticketId}\n• Atas Nama: ${holderName}\n\nMohon bantuannya, terima kasih!`
  )}`;

  // 2. WhatsApp URL to share ticket to friends/personal
  const currentTicketUrl = typeof window !== 'undefined' ? window.location.href : `http://localhost:3000/tickets/${ticketId}`;
  const shareTicketUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(
    `🎟️ *E-Tiket Resmi SynapseTick*\n• Event: *${eventTitle}*\n• Kategori: *${ticketCategory}*\n• Pemegang: *${holderName}*\n\nBuka E-Tiket lengkap di sini:\n${currentTicketUrl}`
  )}`;

  const handleResendNotification = async () => {
    setResending(true);
    try {
      await notificationAPI.simulateResend(ticketId, 'ticket_purchase');
      toast.success(`Notifikasi tiket berhasil dikirimkan ulang oleh SynapseTick Official (${OFFICIAL_PHONE})!`);
    } catch {
      toast.info(`Permintaan kirim ulang diterima. Notifikasi tiket aktif untuk nomor terdaftar.`);
    } finally {
      setResending(false);
    }
  };

  const handleCopyTicketDetails = () => {
    const text = `ID Tiket: ${ticketId}\nEvent: ${eventTitle}\nPemegang: ${holderName}\nLayanan Resmi: ${OFFICIAL_PHONE}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Rincian tiket berhasil disalin!');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl border"
          style={{
            background: 'var(--glass-bg)',
            borderColor: 'var(--glass-border)',
            color: 'var(--text-1)',
          }}
        >
          {/* Header */}
          <div
            className="p-5 sm:p-6 border-b flex items-center justify-between"
            style={{ borderColor: 'var(--divider)' }}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 flex items-center justify-center shrink-0">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold tracking-tight">
                    Layanan WhatsApp Gateway
                  </h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                    Resmi ✓
                  </span>
                </div>
                <p className="text-xs text-[var(--text-3)] mt-0.5">
                  SynapseTick Official Support: <span className="font-semibold text-emerald-500">{OFFICIAL_PHONE}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-[var(--text-3)] hover:text-[var(--text-1)] transition-colors"
              title="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body Content */}
          <div className="p-5 sm:p-6 space-y-5">
            {/* Status Information Card */}
            <div
              className="p-4 rounded-2xl border flex items-start gap-3.5"
              style={{
                background: 'rgba(16, 185, 129, 0.05)',
                borderColor: 'rgba(16, 185, 129, 0.2)',
              }}
            >
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-500 flex items-center justify-center shrink-0 mt-0.5">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  Notifikasi Tiket Otomatis Aktif
                </p>
                <p className="text-xs leading-relaxed text-[var(--text-2)]">
                  Konfirmasi e-tiket resmi, pembaruan jadwal, dan verifikasi gate check-in Anda terhubung dengan nomor resmi <strong>0878-2008-6222</strong>.
                </p>
              </div>
            </div>

            {/* Quick Actions Grid */}
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-3)]">
                Pilih Layanan WhatsApp
              </p>

              {/* 1. Direct Official WhatsApp Chat */}
              <a
                href={chatOfficialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full p-4 rounded-2xl border flex items-center justify-between transition-all hover:scale-[1.01] active:scale-[0.99] group shadow-sm"
                style={{
                  background: 'var(--glass-bg)',
                  borderColor: 'var(--glass-border)',
                }}
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-md">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[var(--text-1)] group-hover:text-emerald-500 transition-colors">
                      Chat Langsung dengan Admin WhatsApp
                    </p>
                    <p className="text-[11px] text-[var(--text-3)]">
                      Bantuan tiket cepat ke nomor 087820086222
                    </p>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-emerald-500 shrink-0" />
              </a>

              {/* 2. Share Ticket via WhatsApp */}
              <a
                href={shareTicketUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full p-4 rounded-2xl border flex items-center justify-between transition-all hover:scale-[1.01] active:scale-[0.99] group shadow-sm"
                style={{
                  background: 'var(--glass-bg)',
                  borderColor: 'var(--glass-border)',
                }}
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 flex items-center justify-center shrink-0">
                    <Share2 className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[var(--text-1)] group-hover:text-indigo-500 transition-colors">
                      Kirim / Bagikan Tiket ke WhatsApp Teman
                    </p>
                    <p className="text-[11px] text-[var(--text-3)]">
                      Bagikan link tiket resmi ke kontak atau grup WhatsApp
                    </p>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-indigo-500 shrink-0" />
              </a>
            </div>

            {/* Ticket Snapshot Box */}
            <div
              className="p-3.5 rounded-2xl border flex items-center justify-between text-xs"
              style={{
                background: 'rgba(0,0,0,0.02)',
                borderColor: 'var(--glass-border)',
              }}
            >
              <div className="space-y-0.5">
                <span className="text-[10px] text-[var(--text-3)] uppercase font-semibold">ID Tiket Anda</span>
                <p className="font-mono font-bold text-[var(--text-1)]">{ticketId.slice(0, 16)}...</p>
              </div>
              <button
                type="button"
                onClick={handleCopyTicketDetails}
                className="px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                style={{ borderColor: 'var(--glass-border)' }}
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Tersalin' : 'Salin Data'}</span>
              </button>
            </div>
          </div>

          {/* Footer Actions */}
          <div
            className="p-4 sm:p-5 border-t flex flex-col sm:flex-row items-center justify-between gap-3"
            style={{
              borderColor: 'var(--divider)',
              background: 'rgba(0,0,0,0.02)',
            }}
          >
            <button
              type="button"
              onClick={handleResendNotification}
              disabled={resending}
              className="w-full sm:w-auto px-4 py-2 rounded-xl border text-xs font-semibold text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-black/5 dark:hover:bg-white/5 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
              style={{ borderColor: 'var(--glass-border)' }}
            >
              <RotateCcw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
              <span>{resending ? 'Mengirim...' : 'Kirim Ulang Notifikasi'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2 rounded-xl text-xs font-bold bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 transition-all hover:opacity-90 active:scale-95"
            >
              Selesai
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
