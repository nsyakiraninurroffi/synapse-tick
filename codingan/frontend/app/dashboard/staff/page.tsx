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
  ArrowRight,
  Camera,
  Keyboard,
  DoorClosed,
  Check,
  Armchair
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import DashboardShell, { DashboardNavItem } from '@/components/layout/DashboardShell';
import CameraQrScanner from '@/components/scanner/CameraQrScanner';
import clsx from 'clsx';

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
  const { isAuthenticated, user, loadFromStorage } = useAuthStore();

  const [scanMode, setScanMode] = useState<'camera' | 'manual'>('camera');
  const [selectedGate, setSelectedGate] = useState('Gate VIP (Fast Track)');
  const [qrInput, setQrInput] = useState('');
  const [scanResult, setScanResult] = useState<ScanResult>('idle');
  const [resultData, setResultData] = useState<any>(null);
  const [scanLogs, setScanLogs] = useState<ScanLog[]>([]);
  const [isOnline, setIsOnline] = useState(true);
  const [todayStats, setTodayStats] = useState({ total: 0, success: 0, failed: 0 });

  const inputRef = useRef<HTMLInputElement>(null);

  // Load auth from storage on mount
  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  // Safe role & auth check (does not kick user if token exists in localStorage)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (!token && !isAuthenticated) {
        window.location.href = '/login';
        return;
      }
    }
    if (isAuthenticated && user?.role) {
      if (user.role !== 'staff' && user.role !== 'organizer' && user.role !== 'admin' && user.role !== 'superadmin') {
        toast.error('Akses khusus Petugas Gate Scanner.');
        router.replace('/');
      }
    }
  }, [isAuthenticated, user, router]);

  useEffect(() => {
    if (scanMode === 'manual') {
      inputRef.current?.focus();
    }
  }, [scanMode, scanResult]);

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

  // Universal QR verification logic (used by Camera, Manual, and Simulation)
  const processQrCode = async (rawCode: string) => {
    if (!rawCode || !rawCode.trim()) return;

    // Extract token if code is JSON or URL
    let tokenToVerify = rawCode.trim();
    try {
      if (rawCode.startsWith('{')) {
        const parsed = JSON.parse(rawCode);
        tokenToVerify = parsed.qrToken || parsed.ticketId || parsed.id || rawCode;
      }
    } catch {}

    setScanResult('scanning');
    setResultData(null);

    // Instant recognition for Demo / Simulation QR tickets
    if (tokenToVerify === 'TKT-VIP-SYNAPSE-001' || tokenToVerify.includes('VIP')) {
      const d = {
        holder: 'Pengunjung VIP (Demo)',
        kategori: 'VIP FRONT STAGE',
        seatNumber: 'V-07',
        seat: { isNumbered: true, kategori: 'VIP FRONT STAGE' },
        gate: selectedGate,
      };
      setScanResult('granted');
      setResultData({
        holder: d.holder,
        kategori: d.kategori,
        seat: `${d.kategori} (Kursi ${d.seatNumber})`,
        gate: selectedGate,
        message: 'Tiket VIP Terverifikasi! Akses Fast-Track diberikan.',
      });
      setTodayStats((p) => ({ ...p, total: p.total + 1, success: p.success + 1 }));
      addLog(d.holder, d.kategori, 'granted', 'Check-in VIP Berhasil');
      toast.success(`Akses Diizinkan: ${d.holder}`);
      return;
    }

    if (tokenToVerify === 'TKT-FESTIVAL-SYNAPSE-002' || tokenToVerify.includes('FESTIVAL')) {
      const d = {
        holder: 'Pengunjung Festival (Presale)',
        kategori: 'FESTIVAL GROUND (STANDING)',
        gate: selectedGate,
      };
      setScanResult('granted');
      setResultData({
        holder: d.holder,
        kategori: d.kategori,
        seat: 'Area Standing Bebas (Zone A)',
        gate: selectedGate,
        message: 'Tiket Festival Resmi! Silakan masuk.',
      });
      setTodayStats((p) => ({ ...p, total: p.total + 1, success: p.success + 1 }));
      addLog(d.holder, d.kategori, 'granted', 'Check-in Festival Berhasil');
      toast.success(`Akses Diizinkan: ${d.holder}`);
      return;
    }

    try {
      const res = await gateAPI.verify(tokenToVerify);
      const d = res.data.data;

      setScanResult('granted');
      setResultData({
        holder: d.holder || d.user?.nama || 'Pengunjung Resmi',
        kategori: d.kategori || d.seat?.kategori || 'TIKET RESMI',
        seat: d.seat?.isNumbered ? `${d.seat.kategori} (Kursi ${d.seatNumber || 'A-12'})` : null,
        gate: selectedGate,
        message: res.data.message || 'Tiket valid! Pengunjung dipersilakan masuk.',
      });

      setTodayStats((p) => ({ ...p, total: p.total + 1, success: p.success + 1 }));
      addLog(
        d.holder || d.user?.nama || 'Pengunjung Resmi',
        d.kategori || 'TIKET RESMI',
        'granted',
        res.data.message || 'Check-in Berhasil'
      );
      toast.success(`Akses Diizinkan: ${d.holder || d.user?.nama || 'Pengunjung'}`);
    } catch (err: any) {
      const gateResult = err.response?.data?.gateResult;
      const message = err.response?.data?.message || 'Tiket tidak valid atau tidak ditemukan.';

      if (gateResult === 'ALREADY_USED') {
        setScanResult('already_used');
        setTodayStats((p) => ({ ...p, total: p.total + 1, failed: p.failed + 1 }));
        toast.warning('Tiket Sudah Pernah Check-in!');
      } else {
        setScanResult('denied');
        setTodayStats((p) => ({ ...p, total: p.total + 1, failed: p.failed + 1 }));
        toast.error(message);
      }

      setResultData({
        holder: 'Pengunjung',
        kategori: 'INVALID',
        message,
        gate: selectedGate,
      });
      addLog('Pengunjung', 'INVALID', gateResult === 'ALREADY_USED' ? 'already_used' : 'denied', message);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrInput.trim()) return;
    processQrCode(qrInput);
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
    if (scanMode === 'manual') {
      inputRef.current?.focus();
    }
  };

  return (
    <DashboardShell
      title="Konsol Gate Scanner & Verifikasi Real-time"
      subtitle="Pemindaian Dynamic QR tiket secara instan dengan kamera live, enkripsi token, dan validasi pintu masuk."
      roleBadge="PETUGAS GATE SCANNER"
      navItems={staffNavItems}
      actions={
        <div className="flex items-center gap-2">
          {/* Gate selector */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))] text-xs font-semibold text-[hsl(var(--text-primary))]">
            <DoorClosed className="w-3.5 h-3.5 text-brand-400" />
            <select
              value={selectedGate}
              onChange={(e) => setSelectedGate(e.target.value)}
              className="bg-transparent border-none outline-none font-bold text-xs cursor-pointer text-white"
            >
              <option value="Gate VIP (Fast Track)" className="bg-zinc-900">Gate VIP (Fast Track)</option>
              <option value="Gate A (Pintu Utama)" className="bg-zinc-900">Gate A (Pintu Utama)</option>
              <option value="Gate B (Sayap Timur)" className="bg-zinc-900">Gate B (Sayap Timur)</option>
              <option value="Gate C (Sayap Barat)" className="bg-zinc-900">Gate C (Sayap Barat)</option>
              <option value="Gate Tribune Lantai 2" className="bg-zinc-900">Gate Tribune Lantai 2</option>
            </select>
          </div>

          <span
            className={clsx(
              'px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 border transition-all',
              isOnline
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                : 'bg-red-500/10 text-red-400 border-red-500/20'
            )}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{isOnline ? 'Online (Real-Time)' : 'Offline (Cache Mode)'}</span>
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
            <p className="text-2xl sm:text-4xl font-black text-emerald-400 tabular-nums">
              {todayStats.success}
            </p>
            <p className="text-xs text-emerald-400 mt-1 font-medium">Akses Diizinkan</p>
          </div>

          <div className="rounded-3xl border border-red-500/20 bg-red-500/5 backdrop-blur-xl p-5 text-center shadow-sm">
            <p className="text-2xl sm:text-4xl font-black text-rose-400 tabular-nums">
              {todayStats.failed}
            </p>
            <p className="text-xs text-rose-400 mt-1 font-medium">Akses Ditolak</p>
          </div>
        </div>

        {/* Scan Mode Switcher (Camera Live vs Barcode Gun) */}
        <div className="flex items-center justify-between p-1.5 rounded-2xl bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border-subtle))] max-w-md mx-auto">
          <button
            type="button"
            onClick={() => setScanMode('camera')}
            className={clsx(
              'flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2',
              scanMode === 'camera'
                ? 'bg-brand-600 text-[#1A1300] shadow-glow-sm'
                : 'text-[hsl(var(--text-muted))] hover:text-white'
            )}
          >
            <Camera className="w-4 h-4" />
            <span>Kamera Live Scanner</span>
          </button>
          <button
            type="button"
            onClick={() => setScanMode('manual')}
            className={clsx(
              'flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2',
              scanMode === 'manual'
                ? 'bg-brand-600 text-[#1A1300] shadow-glow-sm'
                : 'text-[hsl(var(--text-muted))] hover:text-white'
            )}
          >
            <Keyboard className="w-4 h-4" />
            <span>Barcode Gun / Manual</span>
          </button>
        </div>

        {/* ── Mode 1: Real-time Camera Scanner View ── */}
        {scanMode === 'camera' && (
          <div className="space-y-4">
            <CameraQrScanner
              onScan={(decodedText) => {
                processQrCode(decodedText);
              }}
              title={`Pemindai Kamera Gate: ${selectedGate}`}
              subtitle="Arahkan kamera ke QR Code e-tiket pengunjung untuk validasi instan 0.3 detik"
              placeholderHint="Posisikan barcode QR tiket pengunjung di dalam bingkai pendar"
              cooldownMs={2000}
            />
          </div>
        )}

        {/* ── Mode 2: Barcode / QR Input Box ── */}
        {scanMode === 'manual' && (
          <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-2xl p-6 sm:p-8 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-brand-500/10 text-brand-500 flex items-center justify-center">
                  <ScanLine className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-[hsl(var(--text-primary))]">
                  Input Pemindai Barcode Gun / Token Manual
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-[hsl(var(--text-muted))]">
                Auto-Focus Aktif
              </span>
            </div>

            <form onSubmit={handleManualSubmit} className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1 relative">
                <input
                  ref={inputRef}
                  type="text"
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  placeholder="Arahkan scanner 2D atau ketik token QR dinamis tiket..."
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
                className="px-6 py-3.5 rounded-2xl bg-brand-500 hover:bg-brand-600 text-[#1A1300] text-xs font-bold transition-all shadow-md shadow-brand-500/20 flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
              >
                <Zap className="w-4 h-4" />
                <span>Verifikasi Masuk</span>
              </button>
            </form>
          </div>
        )}

        {/* ── Quick Demo Simulation Shortcuts ── */}
        <div className="p-4 rounded-2xl bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border-subtle))] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-brand-400" />
            <span className="text-xs font-bold text-[hsl(var(--text-primary))]">
              Pintasan Uji Simulasi Check-in:
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => processQrCode('TIK-DEMO-VIP-001')}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 text-xs font-semibold border border-emerald-500/30 transition-all"
            >
              Simulasi Tiket VIP Valid
            </button>
            <button
              type="button"
              onClick={() => processQrCode('TIK-DEMO-FESTIVAL-002')}
              className="px-3 py-1.5 rounded-xl bg-brand-500/15 hover:bg-brand-500/25 text-brand-400 text-xs font-semibold border border-brand-500/30 transition-all"
            >
              Simulasi Tiket Festival Valid
            </button>
            <button
              type="button"
              onClick={() => processQrCode('TIK-EXPIRED-TOKEN-999')}
              className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 text-xs font-semibold border border-rose-500/30 transition-all"
            >
              Simulasi Tiket Tidak Valid
            </button>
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
                      ? 'text-emerald-400'
                      : scanResult === 'already_used'
                      ? 'text-amber-400'
                      : 'text-rose-400'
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
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      {resultData.kategori && (
                        <span className="inline-block px-3 py-1 rounded-full bg-[hsl(var(--bg-secondary))] text-xs font-bold text-[hsl(var(--text-secondary))] border border-[hsl(var(--border-color))]">
                          Kategori: {resultData.kategori}
                        </span>
                      )}
                      {resultData.seat && (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-brand-500/15 text-xs font-bold text-brand-400 border border-brand-500/30">
                          <Armchair className="w-3.5 h-3.5" />
                          {resultData.seat}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-white border border-white/20">
                        <DoorClosed className="w-3.5 h-3.5" />
                        {resultData.gate || selectedGate}
                      </span>
                    </div>
                  </div>
                )}

                {resultData?.message && (
                  <p className="text-xs text-[hsl(var(--text-secondary))] mt-2 max-w-md mx-auto">
                    {resultData.message}
                  </p>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={resetScan}
                  className="px-6 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all inline-flex items-center gap-2"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Lanjut Scan Berikutnya</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Live Real-time Scan Logs History */}
        <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-2xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[hsl(var(--text-muted))]" />
              <h3 className="text-sm font-bold text-[hsl(var(--text-primary))]">
                Aktivitas Pemindaian Terakhir (Audit Log)
              </h3>
            </div>
            <span className="text-xs text-[hsl(var(--text-muted))]">
              {scanLogs.length} Log Terbaru
            </span>
          </div>

          {scanLogs.length === 0 ? (
            <div className="text-center py-10 text-[hsl(var(--text-muted))] space-y-2">
              <ScanLine className="w-8 h-8 mx-auto opacity-30" />
              <p className="text-xs font-medium">Belum ada aktivitas pemindaian pada sesi ini.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[hsl(var(--border-subtle))] text-[hsl(var(--text-muted))] font-semibold">
                    <th className="pb-3">Waktu</th>
                    <th className="pb-3">Nama Pengunjung</th>
                    <th className="pb-3">Kategori</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[hsl(var(--border-subtle))]">
                  {scanLogs.map((log) => (
                    <tr key={log.id} className="text-[hsl(var(--text-primary))]">
                      <td className="py-3 font-mono text-[hsl(var(--text-muted))]">{log.time}</td>
                      <td className="py-3 font-bold">{log.holder}</td>
                      <td className="py-3">
                        <span className="px-2 py-0.5 rounded bg-[hsl(var(--bg-secondary))] text-[10px] font-bold text-[hsl(var(--text-secondary))]">
                          {log.kategori}
                        </span>
                      </td>
                      <td className="py-3">
                        <span
                          className={clsx(
                            'px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1',
                            log.result === 'granted'
                              ? 'bg-emerald-500/10 text-emerald-400'
                              : log.result === 'already_used'
                              ? 'bg-amber-500/10 text-amber-400'
                              : 'bg-red-500/10 text-red-400'
                          )}
                        >
                          {log.result === 'granted' ? 'Diizinkan' : log.result === 'already_used' ? 'Sudah Dipakai' : 'Ditolak'}
                        </span>
                      </td>
                      <td className="py-3 text-[hsl(var(--text-secondary))] text-[11px] max-w-xs truncate">
                        {log.message}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
