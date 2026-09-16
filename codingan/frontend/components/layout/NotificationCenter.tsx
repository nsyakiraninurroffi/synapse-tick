'use client';

import { useState, useEffect, useRef } from 'react';
import { Bell, CheckCircle2, Ticket, Wallet, Tag, Info, Trash2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export interface NotificationItem {
  id: string;
  type: 'ticket' | 'wallet' | 'promo' | 'system';
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
}

const DEFAULT_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    type: 'system',
    title: 'Selamat Datang di SynapseTick!',
    message: 'Nikmati kemudahan beli tiket konser, e-wallet cashless, dan scan gate instan.',
    timestamp: new Date().toISOString(),
    isRead: false,
  },
  {
    id: 'notif-2',
    type: 'wallet',
    title: 'Saldo E-Wallet Demo',
    message: 'Saldo demo Rp 500.000 telah aktif. Siap digunakan untuk transaksi cashless!',
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    isRead: false,
  },
];

export default function NotificationCenter() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem('ticketflow_notifications');
    if (saved) {
      try { setNotifications(JSON.parse(saved)); } catch { setNotifications(DEFAULT_NOTIFICATIONS); }
    } else {
      setNotifications(DEFAULT_NOTIFICATIONS);
      localStorage.setItem('ticketflow_notifications', JSON.stringify(DEFAULT_NOTIFICATIONS));
    }
  }, []);

  const saveNotifications = (items: NotificationItem[]) => {
    setNotifications(items);
    localStorage.setItem('ticketflow_notifications', JSON.stringify(items));
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const markAllAsRead = () => saveNotifications(notifications.map((n) => ({ ...n, isRead: true })));
  const clearAll = () => saveNotifications([]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const typeIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'ticket': return <Ticket className="w-3.5 h-3.5" style={{ color: '#6366F1' }} />;
      case 'wallet': return <Wallet className="w-3.5 h-3.5 text-emerald-500" />;
      case 'promo':  return <Tag className="w-3.5 h-3.5 text-amber-500" />;
      default:       return <Info className="w-3.5 h-3.5" style={{ color: 'var(--accent-text)' }} />;
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200"
        style={{
          color: 'var(--text-2)',
          background: 'var(--glass-bg)',
          border: '1px solid var(--glass-border)',
        }}
        onMouseEnter={e => {
          e.currentTarget.style.color = '#6366F1';
          e.currentTarget.style.borderColor = 'var(--accent-border)';
          e.currentTarget.style.background = 'var(--accent-soft)';
        }}
        onMouseLeave={e => {
          e.currentTarget.style.color = 'var(--text-2)';
          e.currentTarget.style.borderColor = 'var(--glass-border)';
          e.currentTarget.style.background = 'var(--glass-bg)';
        }}
        aria-label="Notifikasi"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span
            className="absolute -top-1 -right-1 w-4.5 h-4.5 rounded-full text-white text-[9px] font-bold flex items-center justify-center pulse-soft"
            style={{ background: '#6366F1', width: '18px', height: '18px' }}
          >
            {unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="absolute right-0 mt-3 w-80 sm:w-96 overflow-hidden z-50 rounded-2xl"
            style={{
              background: 'var(--sheet-bg)',
              backdropFilter: 'blur(24px)',
              border: '1px solid var(--glass-border)',
              boxShadow: 'var(--shadow-sheet)',
            }}
          >
            {/* Header */}
            <div
              className="px-4 py-3.5 flex items-center justify-between"
              style={{ borderBottom: '1px solid var(--divider)' }}
            >
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4" style={{ color: '#6366F1' }} />
                <h4 className="text-sm font-semibold" style={{ color: 'var(--text-1)' }}>Notifikasi</h4>
                {unreadCount > 0 && (
                  <span className="badge badge-accent text-[10px] py-0.5">{unreadCount} baru</span>
                )}
              </div>
              <div className="flex items-center gap-1">
                {notifications.length > 0 && (
                  <>
                    <button
                      onClick={markAllAsRead}
                      title="Tandai semua dibaca"
                      className="p-1.5 rounded-lg transition-colors"
                      style={{ color: 'var(--text-3)' }}
                      onMouseEnter={e => { e.currentTarget.style.color = '#6366F1'; e.currentTarget.style.background = 'var(--accent-soft)'; }}
                      onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-3)'; e.currentTarget.style.background = 'transparent'; }}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={clearAll}
                      title="Hapus semua"
                      className="p-1.5 rounded-lg transition-colors"
                      style={{ color: 'var(--text-3)' }}
                      onMouseEnter={e => { e.currentTarget.style.color = 'var(--danger)'; e.currentTarget.style.background = 'rgba(255,69,58,0.08)'; }}
                      onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-3)'; e.currentTarget.style.background = 'transparent'; }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg transition-colors"
                  style={{ color: 'var(--text-3)' }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--text-1)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--text-3)'}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* List */}
            <div className="max-h-80 overflow-y-auto no-scrollbar">
              {notifications.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <Bell className="w-8 h-8 mx-auto opacity-20" style={{ color: 'var(--text-3)' }} />
                  <p className="text-xs" style={{ color: 'var(--text-3)' }}>Belum ada notifikasi.</p>
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-4 flex items-start gap-3 transition-colors"
                    style={{
                      background: !n.isRead ? 'var(--accent-soft)' : 'transparent',
                      borderBottom: '1px solid var(--divider)',
                    }}
                  >
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                      style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)' }}
                    >
                      {typeIcon(n.type)}
                    </div>
                    <div className="flex-1 space-y-0.5 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-1)' }}>{n.title}</p>
                        <span className="text-[10px] shrink-0" style={{ color: 'var(--text-3)' }}>
                          {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--text-2)' }}>{n.message}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
