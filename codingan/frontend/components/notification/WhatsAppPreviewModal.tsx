'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, CheckCheck, Phone, Video, MoreVertical, ArrowLeft, Send,
  Sparkles, RefreshCw, ExternalLink, Ticket, ShieldCheck,
  CheckCircle2, Clock, RotateCcw, AlertCircle, Copy, Check
} from 'lucide-react';
import { notificationAPI } from '@/lib/api';
import { toast } from 'sonner';

interface WhatsAppMessage {
  id: string;
  type: 'ticket_purchase' | 'gate_checkin' | 'refund_processed' | string;
  title: string;
  sender: string;
  senderPhone: string;
  senderBadge: string;
  recipientName: string;
  recipientPhone: string;
  ticketId: string;
  eventTitle: string;
  category?: string;
  messageText: string;
  actionUrl?: string | null;
  actionLabel?: string | null;
  status: 'delivered' | 'read';
  createdAt: string;
}

interface WhatsAppPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticketId: string;
  eventTitle?: string;
}

/**
 * Parses WhatsApp markdown syntax: *bold*, _italic_, `code` into formatted elements
 */
function renderWhatsAppFormattedText(text: string) {
  return text.split('\n').map((line, lineIdx) => {
    const parts = line.split(/(\*[^*]+\*|_[^_]+_|`[^`]+`)/g);
    return (
      <div key={lineIdx} className={line.trim() === '' ? 'h-2' : 'min-h-[1.1rem]'}>
        {parts.map((part, partIdx) => {
          if (part.startsWith('*') && part.endsWith('*')) {
            return (
              <strong key={partIdx} className="font-bold text-white tracking-tight">
                {part.slice(1, -1)}
              </strong>
            );
          }
          if (part.startsWith('_') && part.endsWith('_')) {
            return (
              <em key={partIdx} className="italic text-[#9ba8b0]">
                {part.slice(1, -1)}
              </em>
            );
          }
          if (part.startsWith('`') && part.endsWith('`')) {
            return (
              <code key={partIdx} className="px-1.5 py-0.5 rounded bg-[#111b21] text-emerald-400 font-mono text-[11px] border border-emerald-500/20">
                {part.slice(1, -1)}
              </code>
            );
          }
          return <span key={partIdx}>{part}</span>;
        })}
      </div>
    );
  });
}

export default function WhatsAppPreviewModal({
  isOpen,
  onClose,
  ticketId,
  eventTitle,
}: WhatsAppPreviewModalProps) {
  const [messages, setMessages] = useState<WhatsAppMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('all');
  const [copiedText, setCopiedText] = useState(false);

  // Fetch messages on open
  const fetchMessages = async () => {
    if (!ticketId) return;
    try {
      setLoading(true);
      const res = await notificationAPI.getTicketWhatsApp(ticketId);
      if (res.data?.data?.messages) {
        setMessages(res.data.data.messages);
      }
    } catch (err: any) {
      console.warn('Failed to load WhatsApp messages:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchMessages();
    }
  }, [isOpen, ticketId]);

  // Simulate resending a notification
  const handleSimulate = async (type: 'ticket_purchase' | 'gate_checkin' | 'refund_processed') => {
    try {
      setSimulating(true);
      const res = await notificationAPI.simulateResend(ticketId, type);
      if (res.data?.data) {
        setMessages((prev) => [res.data.data, ...prev]);
        toast.success(res.data.message || 'Notifikasi WhatsApp berhasil terkirim!');
      }
    } catch (err: any) {
      toast.error('Gagal mengirim simulasi WhatsApp.');
    } finally {
      setSimulating(false);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(true);
    toast.success('Pesan WhatsApp disalin ke clipboard!');
    setTimeout(() => setCopiedText(false), 2000);
  };

  if (!isOpen) return null;

  const filteredMessages = activeTab === 'all'
    ? messages
    : messages.filter((m) => m.type === activeTab);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="w-full max-w-md bg-[#0b141a] text-[#e9edef] rounded-3xl overflow-hidden shadow-2xl border border-emerald-500/20 flex flex-col max-h-[90vh]"
        >
          {/* ── WhatsApp Header Bar ── */}
          <div className="bg-[#202c33] px-3.5 py-3 flex items-center justify-between border-b border-[#2a3942] shrink-0">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="text-[#aebac1] hover:text-white transition-colors p-1"
                title="Tutup"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="relative">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#00a884] to-[#25d366] flex items-center justify-center text-white font-bold text-sm shadow-md">
                  ST
                </div>
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-[#00a884] border-2 border-[#202c33] rounded-full" />
              </div>
              <div className="leading-tight">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-semibold text-sm text-[#e9edef] tracking-wide">
                    SynapseTick Official
                  </h3>
                  {/* Verified Green Badge SVG */}
                  <svg
                    className="w-4 h-4 text-[#00a884] fill-current inline-block"
                    viewBox="0 0 24 24"
                  >
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                  </svg>
                </div>
                <p className="text-[11px] text-[#00a884] font-medium flex items-center gap-1">
                  <span>Akun Bisnis Terverifikasi</span>
                  <span className="text-[#8696a0]">• Online</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[#aebac1]">
              <button
                type="button"
                onClick={() => fetchMessages()}
                className="p-1.5 rounded-full hover:bg-[#374248] text-[#aebac1] transition-colors"
                title="Segarkan Chat"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full hover:bg-[#374248] text-[#aebac1] hover:text-white transition-colors"
                title="Keluar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* ── Category Filter Pills ── */}
          <div className="bg-[#111b21] px-3 py-2 border-b border-[#202c33] flex items-center gap-1.5 overflow-x-auto text-[11px] no-scrollbar shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-2.5 py-1 rounded-full whitespace-nowrap font-medium transition-all ${
                activeTab === 'all'
                  ? 'bg-[#00a884] text-[#111b21] font-bold'
                  : 'bg-[#202c33] text-[#aebac1] hover:bg-[#2a3942]'
              }`}
            >
              Semua Pesan ({messages.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ticket_purchase')}
              className={`px-2.5 py-1 rounded-full whitespace-nowrap font-medium transition-all ${
                activeTab === 'ticket_purchase'
                  ? 'bg-[#00a884] text-[#111b21] font-bold'
                  : 'bg-[#202c33] text-[#aebac1] hover:bg-[#2a3942]'
              }`}
            >
              🎟️ Konfirmasi Tiket
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('gate_checkin')}
              className={`px-2.5 py-1 rounded-full whitespace-nowrap font-medium transition-all ${
                activeTab === 'gate_checkin'
                  ? 'bg-[#00a884] text-[#111b21] font-bold'
                  : 'bg-[#202c33] text-[#aebac1] hover:bg-[#2a3942]'
              }`}
            >
              🚪 Masuk Gate
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('refund_processed')}
              className={`px-2.5 py-1 rounded-full whitespace-nowrap font-medium transition-all ${
                activeTab === 'refund_processed'
                  ? 'bg-[#00a884] text-[#111b21] font-bold'
                  : 'bg-[#202c33] text-[#aebac1] hover:bg-[#2a3942]'
              }`}
            >
              💸 Refund
            </button>
          </div>

          {/* ── Chat Messages Stream Area ── */}
          <div
            className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#0b141a] relative"
            style={{
              backgroundImage:
                'radial-gradient(circle at 50% 50%, rgba(0, 168, 132, 0.03) 0%, transparent 80%)',
            }}
          >
            {/* End-to-End Encryption Notice */}
            <div className="flex justify-center">
              <div className="bg-[#182229] border border-[#222d34] px-3.5 py-1.5 rounded-xl max-w-[85%] text-center shadow-sm">
                <p className="text-[10px] text-[#ffd279] font-medium leading-tight flex items-center justify-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Pesan dienkripsi end-to-end. Nomor bisnis resmi SynapseTick.</span>
                </p>
              </div>
            </div>

            {/* Date Separator */}
            <div className="flex justify-center">
              <span className="bg-[#182229] text-[#8696a0] text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-lg shadow-sm border border-[#222d34]">
                HARI INI
              </span>
            </div>

            {loading ? (
              <div className="py-12 text-center space-y-2">
                <RefreshCw className="w-8 h-8 text-[#00a884] animate-spin mx-auto" />
                <p className="text-xs text-[#8696a0]">Memuat obrolan WhatsApp resmi...</p>
              </div>
            ) : filteredMessages.length === 0 ? (
              <div className="py-10 text-center space-y-3 bg-[#111b21] rounded-2xl p-6 border border-[#202c33]">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto">
                  <Ticket className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-semibold text-white">Belum Ada Notifikasi di Kategori Ini</h4>
                <p className="text-xs text-[#8696a0] max-w-xs mx-auto">
                  Gunakan tombol simulator di bawah untuk mengirimkan simulasi pesan WhatsApp seketika.
                </p>
              </div>
            ) : (
              filteredMessages.map((msg) => {
                const isGate = msg.type === 'gate_checkin';
                const isRefund = msg.type === 'refund_processed';
                const isPurchase = msg.type === 'ticket_purchase';

                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col items-start max-w-[92%]"
                  >
                    {/* WhatsApp Chat Bubble */}
                    <div className="bg-[#202c33] text-[#e9edef] rounded-2xl rounded-tl-none p-3.5 shadow-lg border border-[#2a3942] relative w-full space-y-2.5">
                      {/* Sender Info / Type Pill */}
                      <div className="flex items-center justify-between gap-2 border-b border-[#2a3942] pb-1.5">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                            isGate
                              ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                              : isRefund
                              ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                              : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          }`}
                        >
                          {msg.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.messageText)}
                          className="text-[10px] text-[#8696a0] hover:text-[#00a884] flex items-center gap-1 transition-colors"
                          title="Salin isi pesan"
                        >
                          {copiedText ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          <span>Salin</span>
                        </button>
                      </div>

                      {/* Formatted Message Body */}
                      <div className="text-xs leading-relaxed font-sans text-[#d1d7db] space-y-0.5">
                        {renderWhatsAppFormattedText(msg.messageText)}
                      </div>

                      {/* Action Link Button if provided */}
                      {msg.actionUrl && (
                        <div className="pt-2 border-t border-[#2a3942]">
                          <a
                            href={msg.actionUrl}
                            target={msg.actionUrl.startsWith('http') ? '_blank' : '_self'}
                            rel="noopener noreferrer"
                            className="w-full py-2 px-3 rounded-xl bg-[#00a884]/20 hover:bg-[#00a884]/30 text-[#00a884] font-semibold text-xs flex items-center justify-center gap-1.5 border border-[#00a884]/40 transition-colors"
                          >
                            <span>{msg.actionLabel || 'Lihat Tiket'}</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      )}

                      {/* Bubble Timestamp and Read Receipts */}
                      <div className="flex items-center justify-end gap-1 text-[10px] text-[#8696a0] pt-1">
                        <span>
                          {new Date(msg.createdAt).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {/* Blue double checkmarks */}
                        <CheckCheck className="w-3.5 h-3.5 text-[#53bdeb]" />
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>

          {/* ── Interactive Trigger Simulator Panel ── */}
          <div className="bg-[#202c33] p-3 border-t border-[#2a3942] space-y-2 shrink-0">
            <div className="flex items-center justify-between text-[11px] text-[#8696a0]">
              <span className="font-semibold text-[#aebac1] flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-[#00a884]" />
                <span>Simulasi Realtime Gateway:</span>
              </span>
              <span className="text-[10px] text-emerald-400">Siap Ditampilkan Saat Ujian</span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => handleSimulate('ticket_purchase')}
                disabled={simulating}
                className="py-1.5 px-2 rounded-xl bg-[#111b21] hover:bg-[#2a3942] border border-[#2a3942] text-[11px] font-medium text-[#e9edef] flex items-center justify-center gap-1 transition-all disabled:opacity-50"
              >
                <span>🎟️ Konfirmasi</span>
              </button>

              <button
                type="button"
                onClick={() => handleSimulate('gate_checkin')}
                disabled={simulating}
                className="py-1.5 px-2 rounded-xl bg-[#111b21] hover:bg-[#2a3942] border border-[#2a3942] text-[11px] font-medium text-[#e9edef] flex items-center justify-center gap-1 transition-all disabled:opacity-50"
              >
                <span>🚪 Gate Pass</span>
              </button>

              <button
                type="button"
                onClick={() => handleSimulate('refund_processed')}
                disabled={simulating}
                className="py-1.5 px-2 rounded-xl bg-[#111b21] hover:bg-[#2a3942] border border-[#2a3942] text-[11px] font-medium text-[#e9edef] flex items-center justify-center gap-1 transition-all disabled:opacity-50"
              >
                <span>💸 Refund</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
