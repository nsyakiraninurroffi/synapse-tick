'use client';

import { useState, useRef, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { aiAPI } from '@/lib/api';
import GenerativeUIRenderer from './GenerativeUIRenderer';
import {
  Sparkles,
  X,
  Send,
  Loader2,
  Bot,
  User,
  Trash2,
  Maximize2,
  Minimize2,
  HelpCircle,
  TrendingUp,
  Ticket,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  artifacts?: any[];
  timestamp: string;
}

/**
 * Format markdown for AI chat bubble
 */
function renderAIMarkdown(text: string) {
  return text.split('\n').map((line, lIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*|_[^_]+_|`[^`]+`)/g);
    return (
      <span key={lIdx} className="block min-h-[1.1rem]">
        {parts.map((p, pIdx) => {
          if (p.startsWith('**') && p.endsWith('**')) {
            return (
              <strong key={pIdx} className="font-bold text-[var(--text-1)]">
                {p.slice(2, -2)}
              </strong>
            );
          }
          if (p.startsWith('_') && p.endsWith('_')) {
            return (
              <em key={pIdx} className="italic opacity-80">
                {p.slice(1, -1)}
              </em>
            );
          }
          if (p.startsWith('`') && p.endsWith('`')) {
            return (
              <code key={pIdx} className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10 font-mono text-[11px] text-indigo-500 border border-indigo-500/20">
                {p.slice(1, -1)}
              </code>
            );
          }
          return p;
        })}
      </span>
    );
  });
}

export default function AICopilot() {
  const pathname = usePathname();
  const { user, isAuthenticated } = useAuthStore();
  const isOrganizer = user?.role === 'organizer' || user?.role === 'superadmin';

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize greeting message based on user role
  useEffect(() => {
    if (messages.length === 0) {
      if (isOrganizer) {
        setMessages([
          {
            id: 'init-org',
            sender: 'assistant',
            text: `Halo ${user?.nama || 'Organizer'}! Saya asisten cerdas SynapseTick untuk mendukung pengelolaan event Anda. Silakan pilih topik bantuan di bawah atau ajukan pertanyaan langsung.`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      } else {
        setMessages([
          {
            id: 'init-buyer',
            sender: 'assistant',
            text: `Halo ${user?.nama || 'Pengunjung'}! Saya asisten cerdas SynapseTick. Butuh informasi konser musik, panduan check-in gate, atau syarat refund? Silakan pilih topik di bawah atau tanyakan apa saja.`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }
    }
  }, [isOrganizer, user, messages.length]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, loading]);

  const handleSend = async (messageText?: string) => {
    const textToSend = messageText || input;
    if (!textToSend.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: textToSend.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!messageText) setInput('');
    setLoading(true);

    try {
      const historyPayload = messages.slice(-4).map((m) => ({
        role: m.sender,
        content: m.text,
      }));

      const res = await aiAPI.chat({
        message: userMsg.text,
        history: historyPayload,
        activePage: pathname,
      });

      const responseData = res.data.data;
      const assistantMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'assistant',
        text: responseData.reply,
        artifacts: responseData.artifacts || [],
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      console.error('AI chat error:', err);
      const errorMsg: ChatMessage = {
        id: `error-${Date.now()}`,
        sender: 'assistant',
        text: 'Maaf, terjadi gangguan sementara saat menghubungi agen AI. Silakan coba kembali.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([
      {
        id: `reset-${Date.now()}`,
        sender: 'assistant',
        text: isOrganizer
          ? 'Percakapan telah dibersihkan. Apa yang ingin Anda analisis hari ini?'
          : 'Percakapan dibersihkan. Event apa yang ingin Anda jelajahi sekarang?',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  // Role-Based Suggested Chips
  const buyerChips = [
    '🎟️ Rekomendasi Konser Musik',
    '🔍 Cek Tiket Java Jazz 2026',
    '❓ Bagaimana Syarat Refund?',
    '💳 Panduan Gelang Cashless NFC',
  ];

  const organizerChips = [
    '📊 Cek Penjualan & Omzet Event',
    '🎫 Bikin Draf Event Baru',
    '💰 Prosedur Pencairan Dana Payout',
    '🛡️ Keamanan Dynamic QR Gate',
  ];

  const chips = isOrganizer ? organizerChips : buyerChips;

  return (
    <>
      {/* Floating Trigger Button (Bottom Right) */}
      <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3">
        {!isOpen && (
          <motion.button
            initial={{ opacity: 0, scale: 0.9, y: 5 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            type="button"
            onClick={() => setIsOpen(true)}
            className="hidden sm:flex items-center gap-2 py-2 px-3.5 rounded-full border shadow-xl backdrop-blur-2xl text-xs font-black transition-all hover:scale-105 active:scale-95 group"
            style={{
              background: 'var(--glass-bg)',
              borderColor: 'var(--glass-border)',
              color: 'var(--text-1)',
            }}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping shrink-0" />
            <span className="bg-gradient-to-r from-[#6366F1] to-purple-500 bg-clip-text text-transparent font-black">
              Synapse AI Copilot
            </span>
          </motion.button>
        )}

        <motion.button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="relative w-14 h-14 rounded-full flex items-center justify-center text-white shadow-2xl transition-all duration-300 active:scale-95 group"
          style={{
            background: 'linear-gradient(135deg, #6366F1, #8B5CF6, #EC4899)',
            boxShadow: '0 8px 32px rgba(99, 102, 241, 0.4)',
          }}
          aria-label="Toggle AI Copilot"
        >
          {/* Pulsing breathing aura */}
          <div className="absolute inset-0 rounded-full bg-gradient-to-r from-[#6366F1] to-purple-600 blur-md opacity-70 group-hover:opacity-100 transition-opacity -z-10 animate-pulse" />

          {isOpen ? (
            <X className="w-6 h-6 transition-transform duration-200" />
          ) : (
            <Sparkles className="w-6 h-6 animate-spin-slow transition-transform duration-200 group-hover:rotate-12" />
          )}
        </motion.button>
      </div>

      {/* Bento Glassmorphism Modal / Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className={`fixed bottom-24 right-4 sm:right-6 z-50 rounded-3xl overflow-hidden border backdrop-blur-3xl shadow-2xl flex flex-col transition-all duration-300 ${
              isExpanded
                ? 'w-[95vw] sm:w-[680px] h-[82vh]'
                : 'w-[94vw] sm:w-[460px] h-[600px] max-h-[80vh]'
            }`}
            style={{
              background: 'var(--glass-bg)',
              borderColor: 'var(--glass-border)',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.35)',
            }}
          >
            {/* Header */}
            <div
              className="p-4 flex items-center justify-between border-b"
              style={{
                background: 'var(--glass-bg)',
                borderColor: 'var(--divider)',
              }}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#6366F1] to-purple-600 text-white flex items-center justify-center shadow-md shrink-0">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-black tracking-tight" style={{ color: 'var(--text-1)' }}>
                      Synapse AI Copilot
                    </h3>
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span
                      className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                        isOrganizer
                          ? 'bg-purple-500/10 text-purple-400 border-purple-500/30'
                          : 'bg-[#6366F1]/10 text-[#6366F1] border-[#6366F1]/30'
                      }`}
                    >
                      {isOrganizer ? 'Organizer Pro Mode' : 'Buyer Concierge'}
                    </span>
                    <span className="text-[10px] text-[var(--text-3)]">• Generative UI</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={clearChat}
                  title="Bersihkan Riwayat"
                  className="p-2 rounded-lg text-[var(--text-3)] hover:text-[var(--text-1)] hover:bg-[var(--glass-border)] transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsExpanded(!isExpanded)}
                  title={isExpanded ? 'Kecilkan' : 'Perbesar'}
                  className="p-2 rounded-lg text-[var(--text-3)] hover:text-[var(--text-1)] hover:bg-[var(--glass-border)] transition-all hidden sm:block"
                >
                  {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-2 rounded-lg text-[var(--text-3)] hover:text-[var(--text-1)] hover:bg-[var(--glass-border)] transition-all"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Quick Action Suggestion Pills */}
            <div
              className="px-3 py-2 border-b flex gap-1.5 overflow-x-auto scrollbar-none"
              style={{
                borderColor: 'var(--divider)',
                background: 'rgba(99,102,241,0.03)',
              }}
            >
              {chips.map((chip, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleSend(chip.replace(/^[^\w]+/, '').trim())}
                  disabled={loading}
                  className="px-2.5 py-1 rounded-full border text-[10px] font-bold shrink-0 transition-all active:scale-95 disabled:opacity-50"
                  style={{
                    background: 'var(--glass-bg)',
                    borderColor: 'var(--glass-border)',
                    color: 'var(--text-2)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#6366F1';
                    e.currentTarget.style.color = 'var(--text-1)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--glass-border)';
                    e.currentTarget.style.color = 'var(--text-2)';
                  }}
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Message Stream */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Modern Structured Welcome Hub (shown when starting chat) */}
              {messages.length <= 1 && (
                <div
                  className="p-4 sm:p-5 rounded-3xl border space-y-4 shadow-sm"
                  style={{
                    background: 'linear-gradient(135deg, rgba(99,102,241,0.06) 0%, rgba(168,85,247,0.04) 100%)',
                    borderColor: 'var(--glass-border)',
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#6366F1] to-purple-600 text-white flex items-center justify-center shadow-md shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold tracking-tight text-[var(--text-1)]">
                        Halo, {user?.nama || (isOrganizer ? 'Organizer' : 'Pengunjung')} 👋
                      </h4>
                      <p className="text-xs text-[var(--text-3)] leading-snug">
                        {isOrganizer
                          ? 'Asisten resmi SynapseTick siap membantu analitik omzet, kuota tiket, dan panduan event.'
                          : 'Asisten resmi SynapseTick siap membantu rekomendasi konser, panduan gate, dan refund tiket.'}
                      </p>
                    </div>
                  </div>

                  {/* 2x2 Quick Assistance Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {(isOrganizer
                      ? [
                          { title: '📊 Analisis Penjualan', desc: 'Cek ringkasan omzet dan transaksi tiket', query: 'Tampilkan analitik penjualan tiket dan omzet event saya' },
                          { title: '🎫 Draf Event Baru', desc: 'Panduan mengatur kuota dan kategori tiket', query: 'Bagaimana langkah membuat event dan mengatur kuota tiket?' },
                          { title: '💰 Prosedur Settlement', desc: 'Informasi pencairan dana omzet ke rekening', query: 'Jelaskan prosedur dan jadwal pencairan dana settlement' },
                          { title: '🛡️ Keamanan Gate Scanner', desc: 'Validasi QR tiket dan kontrol arus masuk', query: 'Bagaimana cara kerja validasi gate scanner anti-calo?' },
                        ]
                      : [
                          { title: '🎟️ Rekomendasi Event', desc: 'Cari jadwal konser dan festival musik terbaru', query: 'Rekomendasikan konser musik dan event terpopuler saat ini' },
                          { title: '🚪 Panduan Gate Masuk', desc: 'Cara scan QR tiket dan penukaran gelang', query: 'Bagaimana cara validasi tiket di gate masuk?' },
                          { title: '💳 E-Wallet & Cashless', desc: 'Penggunaan saldo dompet di booth makanan', query: 'Jelaskan cara penggunaan saldo e-wallet di venue event' },
                          { title: '💸 Ketentuan Refund', desc: 'Syarat pembatalan dan pengembalian dana', query: 'Bagaimana syarat dan cara pengajuan refund tiket?' },
                        ]
                    ).map((card, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSend(card.query)}
                        className="text-left p-3 rounded-2xl border transition-all hover:scale-[1.02] active:scale-[0.98] group shadow-sm"
                        style={{
                          background: 'var(--glass-bg)',
                          borderColor: 'var(--glass-border)',
                        }}
                      >
                        <p className="text-xs font-bold text-[var(--text-1)] group-hover:text-[#6366F1] transition-colors">
                          {card.title}
                        </p>
                        <p className="text-[11px] text-[var(--text-3)] mt-0.5 leading-snug">
                          {card.desc}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg) => {
                const isUser = msg.sender === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-start gap-2 max-w-[88%]">
                      {!isUser && (
                        <div className="w-6 h-6 rounded-lg bg-[#6366F1] text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                          AI
                        </div>
                      )}

                      <div
                        className={`rounded-2xl p-3 text-xs leading-relaxed transition-all ${
                          isUser
                            ? 'bg-[#6366F1] text-white rounded-br-sm shadow-md'
                            : 'rounded-bl-sm border backdrop-blur-md'
                        }`}
                        style={
                          !isUser
                            ? {
                                background: 'var(--glass-bg)',
                                borderColor: 'var(--glass-border)',
                                color: 'var(--text-1)',
                              }
                            : {}
                        }
                      >
                        <div className="space-y-0.5">{renderAIMarkdown(msg.text)}</div>
                        <span
                          className={`text-[9px] block text-right mt-1 font-mono ${
                            isUser ? 'text-white/60' : 'text-[var(--text-3)]'
                          }`}
                        >
                          {msg.timestamp}
                        </span>
                      </div>

                      {isUser && (
                        <div className="w-6 h-6 rounded-lg bg-[var(--glass-border)] text-[var(--text-1)] flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                          <User className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>

                    {/* Render Generative UI Interactive Artifacts */}
                    {msg.artifacts && msg.artifacts.length > 0 && (
                      <div className="w-full pl-8 pr-2">
                        {msg.artifacts.map((art, idx) => (
                          <GenerativeUIRenderer key={idx} artifact={art} />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Audio Wave / Typing Visualizer */}
              {loading && (
                <div className="flex items-center gap-2 text-xs text-[var(--text-3)] pl-2">
                  <div className="w-6 h-6 rounded-lg bg-[#6366F1] text-white flex items-center justify-center shrink-0">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  </div>
                  <div className="flex items-center gap-1 py-2 px-3 rounded-xl bg-[var(--glass-bg)] border border-[var(--glass-border)]">
                    <span className="text-[11px] font-medium mr-1.5">Menganalisis & merender UI</span>
                    <div className="flex items-center gap-1">
                      <span className="w-1.5 h-3 bg-[#6366F1] rounded-full animate-pulse" />
                      <span className="w-1.5 h-5 bg-purple-500 rounded-full animate-pulse delay-75" />
                      <span className="w-1.5 h-2.5 bg-pink-500 rounded-full animate-pulse delay-150" />
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="p-3 border-t flex items-center gap-2"
              style={{
                background: 'var(--glass-bg)',
                borderColor: 'var(--divider)',
              }}
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  isOrganizer
                    ? 'Tanya analitik, omzet tiket, atau buat draf event...'
                    : 'Cari tiket konser, cek ketersediaan, atau tanya refund...'
                }
                disabled={loading}
                className="flex-1 px-4 py-2.5 rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#6366F1]/50 transition-all disabled:opacity-50"
                style={{ color: 'var(--text-1)' }}
              />

              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="w-10 h-10 rounded-2xl bg-[#6366F1] hover:bg-[#4F46E5] text-white flex items-center justify-center transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-[#6366F1]/20 active:scale-95 shrink-0"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
