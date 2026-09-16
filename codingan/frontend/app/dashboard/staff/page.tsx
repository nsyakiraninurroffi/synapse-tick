'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { gateAPI } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import {
  ScanLine,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Wifi,
  WifiOff,
  Users,
  Shield,
  Clock,
  Zap,
  RotateCcw,
  Sparkles,
  QrCode,
  Layers,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import DashboardShell, { DashboardNavItem } from '@/components/layout/DashboardShell';

type ScanResult = 'idle' | 'scanning' | 'granted' | 'denied' | 'already_used' | 'error';

interface ScanLog {
  id: string;
  time: string;
  holder: string;
  kategori: string;
  result: ScanResult;
  message: string;
}

const staffNavItems: DashboardNavItem[] = [
  { label: 'Gate Scanner', href: '/dashboard/staff', icon: ScanLine },
  { label: 'Katalog Event', href: '/events', icon: QrCode },
];

export default function StaffDashboard() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();

  const [qrInput, setQrInput] = useState('');
  const [scanResult, setScanResult] = useState<ScanResult>('idle');
  const [resultData, setResultData] = useState<any>(null);
  const [scanLogs, setScanLogs] = useState<ScanLog[]>([]);
  const [isOnline, setIsOnline] = useState(true);
  const [todayStats, setTodayStats] = useState({ total: 0, success: 0, failed: 0 });

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    if (user?.role !== 'staff' && user?.role !== 'organizer' && user?.role !== 'admin') {
      toast.error('Akses khusus Petugas Gate Scanner.');
      router.push('/');
    }
  }, [isAuthenticated, user, router]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [scanResult]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    setIsOnline(navigator.onLine);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrInput.trim()) return;

    setScanResult('scanning');
    setResultData(null);

    try {
      const res = await gateAPI.verify(qrInput.trim());
      const d = res.data.data;

      setScanResult('granted');
      setResultData({ holder: d.holder, kategori: d.kategori, message: res.data.message });
      setTodayStats((p) => ({ ...p, total: p.total + 1, success: p.success + 1 }));
      addLog(d.holder || 'Pengunjung VIP', d.kategori || 'TIKET RESMI', 'granted', res.data.message);
    } catch (err: any) {
      const gateResult = err.response?.data?.gateResult;
      const message = err.response?.data?.message || 'Tiket tidak valid atau tidak ditemukan.';

      if (gateResult === 'ALREADY_USED') {
        setScanResult('already_used');
        setTodayStats((p) => ({ ...p, total: p.total + 1, failed: p.failed + 1 }));
      } else {
        setScanResult('denied');
        setTodayStats((p) => ({ ...p, total: p.total + 1, failed: p.failed + 1 }));
      }
      setResultData({ message });
      addLog('Pengunjung', 'INVALID', gateResult === 'ALREADY_USED' ? 'already_used' : 'denied', message);
    }

    setQrInput('');
  };

  const addLog = (holder: string, kategori: string, result: ScanResult, message: string) => {
    setScanLogs((prev) => [
      {
        id: Date.now().toString(),
        time: new Date().toLocaleTimeString('id-ID'),
        holder,
        kategori,
        result,
        message,
      },
      ...prev,
    ].slice(0, 50));
  };

  const resetScan = () => {
    setScanResult('idle');
    setResultData(null);
    inputRef.current?.focus();
  };

  return (
    <DashboardShell
      title="Konsol Gate Scanner & Verifikasi"
      subtitle="Pemindaian Dynamic QR tiket secara instan dengan enkripsi token dan sinkronisasi otomatis."
      roleBadge="PETUGAS GATE SCANNER"
      navItems={staffNavItems}
      actions={
        <div className="flex items-center gap-2">
          <span
            className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 border transition-all ${
              isOnline
                ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                : 'bg-red-500/10 text-red-500 border-red-500/20'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{isOnline ? 'Online (Real-Time)' : 'Offline (SQLite Cache)'}</span>
          </span>
        </div>
      }
    >
      <div className="space-y-8">
        
        {/* KPI Counter Cards */}
        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-xl p-5 text-center shadow-sm">
            <p className="text-2xl sm:text-4xl font-black text-[hsl(var(--text-primary))] tabular-nums">
              {todayStats.total}
            </p>
            <p className="text-xs text-[hsl(var(--text-muted))] mt-1 font-medium">Total Pemindaian</p>
          </div>

          <div className="rounded-3xl border border-emerald-500/20 bg-emerald-500/5 backdrop-blur-xl p-5 text-center shadow-sm">
            <p className="text-2xl sm:text-4xl font-black text-emerald-500 tabular-nums">
              {todayStats.success}
            </p>
            <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 font-medium">Akses Diizinkan</p>
          </div>

          <div className="rounded-3xl border border-red-500/20 bg-red-500/5 backdrop-blur-xl p-5 text-center shadow-sm">
            <p className="text-2xl sm:text-4xl font-black text-red-500 tabular-nums">
              {todayStats.failed}
            </p>
            <p className="text-xs text-red-600 dark:text-red-400 mt-1 font-medium">Akses Ditolak</p>
          </div>
        </div>

        {/* Barcode / QR Input Box (Apple HIG Glassmorphic) */}
        <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-2xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-brand-500/10 text-brand-500 flex items-center justify-center">
                <ScanLine className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-[hsl(var(--text-primary))]">
                Input Pemindai Barcode / QR Token
              </h3>
            </div>
            <span className="text-[11px] font-semibold text-[hsl(var(--text-muted))]">
              Auto-Focus Aktif
            </span>
          </div>

          <form onSubmit={handleScan} className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <input
                ref={inputRef}
                type="text"
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder="Arahkan scanner 2D atau paste token QR dinamis tiket..."
                className="w-full px-4 py-3.5 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] font-mono text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 transition-all placeholder:text-[hsl(var(--text-muted))]"
                autoFocus
                autoComplete="off"
              />
              {scanResult === 'scanning' && (
                <RefreshCw className="w-4 h-4 animate-spin text-brand-500 absolute right-4 top-1/2 -translate-y-1/2" />
              )}
            </div>

            <button
              type="submit"
              disabled={scanResult === 'scanning' || !qrInput.trim()}
              className="px-6 py-3.5 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold transition-all shadow-md shadow-brand-500/20 flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
            >
              <Zap className="w-4 h-4" />
              <span>Verifikasi Masuk</span>
            </button>
          </form>

          <div className="flex items-center gap-2 text-[11px] text-[hsl(var(--text-muted))]">
            <Sparkles className="w-3.5 h-3.5 text-brand-500" />
            <span>Mendukung alat scanner optik USB/Bluetooth serta kamera mobile secara otomatis.</span>
          </div>
        </div>

        {/* Live Result Feedback Banner */}
        <AnimatePresence mode="wait">
          {scanResult !== 'idle' && scanResult !== 'scanning' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`rounded-3xl p-7 border-2 text-center space-y-4 shadow-xl backdrop-blur-2xl ${
                scanResult === 'granted'
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : scanResult === 'already_used'
                  ? 'border-amber-500/40 bg-amber-500/10'
                  : 'border-red-500/40 bg-red-500/10'
              }`}
            >
              <div className="flex justify-center">
                <div
                  className={`w-20 h-20 rounded-full flex items-center justify-center relative shadow-lg ${
                    scanResult === 'granted'
                      ? 'bg-emerald-500 text-white'
                      : scanResult === 'already_used'
                      ? 'bg-amber-500 text-white'
                      : 'bg-red-500 text-white'
                  }`}
                >
                  {scanResult === 'granted' && <CheckCircle2 className="w-10 h-10" />}
                  {scanResult === 'already_used' && <AlertTriangle className="w-10 h-10" />}
                  {(scanResult === 'denied' || scanResult === 'error') && <XCircle className="w-10 h-10" />}
                </div>
              </div>

              <div>
                <h2
                  className={`text-2xl sm:text-3xl font-black tracking-tight ${
                    scanResult === 'granted'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : scanResult === 'already_used'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {scanResult === 'granted'
                    ? 'AKSES DIBERIKAN (SILAKAN MASUK)'
                    : scanResult === 'already_used'
                    ? 'TIKET SUDAH PERNAH CHECK-IN'
                    : 'AKSES DITOLAK (TIKET TIDAK VALID)'}
                </h2>

                {resultData?.holder && (
                  <div className="space-y-1 mt-3">
                    <p className="text-base font-bold text-[hsl(var(--text-primary))]">
                      Nama Pemilik: {resultData.holder}
                    </p>
                    {resultData.kategori && (
                      <span className="inline-block px-3 py-1 rounded-full bg-[hsl(var(--bg-secondary))] text-xs font-bold text-[hsl(var(--text-secondary))] border border-[hsl(var(--border-color))]">
                        Kategori: {resultData.kategori}
                      </span>
                    )}
                  </div>
                )}

                {resultData?.message && (
                  <p className="text-xs text-[hsl(var(--text-secondary))] mt-2 max-w-md mx-auto">
                    {resultData.message}
                  </p>
                )}
              </div>

              <button
                onClick={resetScan}
                className="px-5 py-2.5 rounded-xl bg-[hsl(var(--bg-secondary))] hover:bg-[hsl(var(--bg-card))] border border-[hsl(var(--border-color))] text-xs font-bold text-[hsl(var(--text-primary))] transition-all inline-flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Siap Scan Tiket Berikutnya (Spacebar/Click)</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scan Log History Section */}
        {scanLogs.length > 0 && (
          <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-2xl p-6 sm:p-8 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[hsl(var(--text-muted))]" />
                <h4 className="text-sm font-bold text-[hsl(var(--text-primary))]">
                  Log Verifikasi Sesi Ini
                </h4>
              </div>
              <span className="text-xs font-semibold text-[hsl(var(--text-muted))]">
                {scanLogs.length} Entri Tercatat
              </span>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {scanLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-secondary))]/60 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {log.result === 'granted' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    )}
                    {log.result === 'already_used' && (
                      <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                    )}
                    {(log.result === 'denied' || log.result === 'error') && (
                      <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                    )}

                    <div className="min-w-0">
                      <p className="font-bold text-[hsl(var(--text-primary))] truncate">
                        {log.holder} {log.kategori ? `• ${log.kategori}` : ''}
                      </p>
                      <p className="text-[11px] text-[hsl(var(--text-muted))] truncate">
                        {log.message}
                      </p>
                    </div>
                  </div>

                  <span className="font-mono text-[11px] text-[hsl(var(--text-muted))] flex-shrink-0">
                    {log.time}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </DashboardShell>
  );
}
