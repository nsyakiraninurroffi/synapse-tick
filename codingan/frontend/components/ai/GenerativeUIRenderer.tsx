'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Ticket,
  Calendar,
  MapPin,
  Sparkles,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  ChevronRight,
  ArrowRight,
  Plus,
  Users,
  DollarSign,
  FileText,
  Clock,
  ExternalLink,
  Percent,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { motion } from 'framer-motion';

// ============================================================================
// 1. BUYER ARTIFACT: TicketCard (Event Recommendations)
// ============================================================================
export function AITicketCard({ data, title }: { data: any[]; title?: string }) {
  const router = useRouter();

  if (!data || !Array.isArray(data) || data.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2.5 my-3 w-full">
      {title && (
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FFC933]">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{title}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {data.map((ev) => (
          <div
            key={ev.id}
            className="rounded-2xl p-3.5 border transition-all duration-200 hover:scale-[1.01] flex flex-col justify-between gap-3 group"
            style={{
              background: 'var(--glass-bg)',
              borderColor: 'var(--glass-border)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div className="flex gap-3">
              {ev.bannerUrl ? (
                <img loading="lazy" decoding="async"
                  src={ev.bannerUrl}
                  alt={ev.namaEvent}
                  className="w-16 h-16 rounded-xl object-cover shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-[#FFC933]/10 text-[#FFC933] flex items-center justify-center shrink-0">
                  <Ticket className="w-7 h-7" />
                </div>
              )}

              <div className="space-y-1 min-w-0 flex-1">
                <span className="text-[10px] font-black uppercase text-[#FFC933] tracking-wider block truncate">
                  {ev.kategoriEvent || 'Konser & Festival'}
                </span>
                <h4 className="text-xs font-black truncate" style={{ color: 'var(--text-1)' }}>
                  {ev.namaEvent}
                </h4>
                <div className="text-[11px] space-y-0.5" style={{ color: 'var(--text-2)' }}>
                  <div className="flex items-center gap-1 truncate">
                    <Calendar className="w-3 h-3 text-[#FFC933] shrink-0" />
                    <span>{format(new Date(ev.tanggal), 'd MMM yyyy', { locale: id })}</span>
                  </div>
                  <div className="flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 text-amber-500 shrink-0" />
                    <span>{ev.lokasi}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[var(--divider)]">
              <div>
                <span className="text-[9px] uppercase font-semibold text-[var(--text-3)] block">
                  Mulai Dari
                </span>
                <span className="text-xs font-black text-[#FFC933]">
                  Rp {ev.minPrice ? Number(ev.minPrice).toLocaleString('id-ID') : '150.000'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => router.push(`/event/${ev.id}`)}
                className="py-1.5 px-3 rounded-xl bg-[#FFC933] hover:bg-[#F2B21A] text-[#1A1300] text-[11px] font-bold transition-all flex items-center gap-1 shadow-sm active:scale-95"
              >
                <span>Beli Tiket</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 2. BUYER ARTIFACT: SeatPicker (Tier Selector & Instant Booking)
// ============================================================================
export function AISeatPicker({ data, title }: { data: any; title?: string }) {
  const router = useRouter();
  const [selectedTier, setSelectedTier] = useState<string>(
    data?.tiers?.[0]?.kategori || ''
  );
  const [qty, setQty] = useState<number>(1);

  if (!data || !data.tiers) return null;

  const currentTier = data.tiers.find((t: any) => t.kategori === selectedTier) || data.tiers[0];
  const totalPrice = (currentTier?.harga || 0) * qty;

  return (
    <div
      className="rounded-2xl p-4 my-3 border space-y-3.5 backdrop-blur-xl"
      style={{
        background: 'var(--glass-bg)',
        borderColor: 'var(--glass-border)',
        boxShadow: 'var(--shadow-md)',
      }}
    >
      <div className="flex items-center justify-between pb-2 border-b border-[var(--divider)]">
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-[#FFC933] flex items-center gap-1">
            <Ticket className="w-3.5 h-3.5" />
            <span>Interactive Seat Picker</span>
          </span>
          <h4 className="text-sm font-black" style={{ color: 'var(--text-1)' }}>
            {data.namaEvent}
          </h4>
        </div>
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-bold">
          Kuota Real-Time
        </span>
      </div>

      {/* Tier Radio Pills */}
      <div className="space-y-1.5">
        <label className="text-[10px] font-bold uppercase text-[var(--text-3)]">
          Pilih Kategori / Tier Kursi
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {data.tiers.map((t: any) => {
            const isSel = selectedTier === t.kategori;
            return (
              <button
                type="button"
                key={t.kategori}
                onClick={() => setSelectedTier(t.kategori)}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  isSel
                    ? 'border-[#FFC933] bg-[#FFC933]/10 shadow-sm'
                    : 'border-[var(--glass-border)] bg-[var(--glass-bg)] hover:border-[#FFC933]/40'
                }`}
              >
                <p className="text-xs font-black truncate" style={{ color: 'var(--text-1)' }}>
                  {t.kategori}
                </p>
                <p className="text-xs font-black text-[#FFC933] mt-0.5">
                  Rp {Number(t.harga).toLocaleString('id-ID')}
                </p>
                <span className="text-[9px] text-[var(--text-3)] block mt-0.5">
                  Sisa: {t.kuota || 100} kursi
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Benefits Preview */}
      {currentTier?.benefits && currentTier.benefits.length > 0 && (
        <div className="p-2.5 rounded-xl bg-[var(--glass-bg)] border border-[var(--glass-border)] text-[11px] space-y-1">
          <span className="text-[10px] font-bold uppercase text-[var(--text-3)] block">
            Fasilitas Tier {currentTier.kategori}:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {currentTier.benefits.map((b: string, i: number) => (
              <span
                key={i}
                className="px-2 py-0.5 rounded-md bg-[#FFC933]/10 text-[#FFC933] text-[10px] font-medium"
              >
                ✓ {b}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Quantity and CTA */}
      <div className="flex items-center justify-between pt-2 border-t border-[var(--divider)]">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[var(--text-2)]">Jumlah:</span>
          <div className="flex items-center border border-[var(--glass-border)] rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => setQty(Math.max(1, qty - 1))}
              className="px-2.5 py-1 text-xs font-bold hover:bg-[var(--glass-border)] transition-colors"
              style={{ color: 'var(--text-1)' }}
            >
              -
            </button>
            <span className="px-3 py-1 text-xs font-black" style={{ color: 'var(--text-1)' }}>
              {qty}
            </span>
            <button
              type="button"
              onClick={() => setQty(Math.min(4, qty + 1))}
              className="px-2.5 py-1 text-xs font-bold hover:bg-[var(--glass-border)] transition-colors"
              style={{ color: 'var(--text-1)' }}
            >
              +
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => router.push(`/event/${data.eventId}`)}
          className="py-2 px-4 rounded-xl bg-[#FFC933] hover:bg-[#F2B21A] text-[#1A1300] text-xs font-black shadow-md shadow-[#FFC933]/20 transition-all flex items-center gap-1.5 active:scale-95"
        >
          <span>Pesan (Rp {totalPrice.toLocaleString('id-ID')})</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// 3. ORGANIZER ARTIFACT: SalesChart (Live Revenue & Trends)
// ============================================================================
export function AISalesChart({ data, title }: { data: any; title?: string }) {
  const router = useRouter();

  if (!data) return null;

  const chartData = data.salesHistory || [];
  const totalRev = data.totalRevenue || 0;
  const totalSold = data.totalTicketsSold || 0;

  return (
    <div
      className="rounded-2xl p-4 my-3 border space-y-3.5 backdrop-blur-xl"
      style={{
        background: 'var(--glass-bg)',
        borderColor: 'var(--glass-border)',
        boxShadow: 'var(--shadow-md)',
      }}
    >
      <div className="flex items-center justify-between pb-2 border-b border-[var(--divider)]">
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-[#FFC933] flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>AI Organizer Intelligence</span>
          </span>
          <h4 className="text-sm font-black" style={{ color: 'var(--text-1)' }}>
            {title || 'Performa Penjualan & Pendapatan'}
          </h4>
        </div>
        <button
          type="button"
          onClick={() => router.push('/dashboard/organizer')}
          className="text-[10px] font-bold text-[#FFC933] hover:underline flex items-center gap-1"
        >
          <span>Buka Dashboard</span>
          <ExternalLink className="w-3 h-3" />
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="p-3 rounded-xl bg-[#FFC933]/10 border border-[#FFC933]/20">
          <span className="text-[10px] uppercase font-bold text-[#FFC933] block">
            Total Omzet Kotor
          </span>
          <p className="text-base sm:text-lg font-black text-[#FFC933]">
            Rp {totalRev.toLocaleString('id-ID')}
          </p>
          <span className="text-[9px] text-emerald-500 font-semibold flex items-center gap-0.5 mt-0.5">
            ↑ +18.4% minggu ini
          </span>
        </div>

        <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20">
          <span className="text-[10px] uppercase font-bold text-purple-400 block">
            Tiket Terjual Lunas
          </span>
          <p className="text-base sm:text-lg font-black text-purple-400">
            {totalSold.toLocaleString('id-ID')} Tiket
          </p>
          <span className="text-[9px] text-[var(--text-3)] block mt-0.5">
            Rata-rata: Rp {totalSold ? Math.round(totalRev / totalSold).toLocaleString('id-ID') : 0}
          </span>
        </div>
      </div>

      {/* Recharts Area Chart */}
      <div className="h-44 w-full pt-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
            <defs>
              <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#FFC933" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#FFC933" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.08)" />
            <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'var(--text-3)' }} axisLine={false} />
            <YAxis tick={{ fontSize: 9, fill: 'var(--text-3)' }} axisLine={false} />
            <Tooltip
              contentStyle={{
                background: 'var(--glass-bg)',
                backdropFilter: 'blur(16px)',
                borderColor: 'var(--glass-border)',
                borderRadius: '12px',
                fontSize: '11px',
              }}
              formatter={(val: any) => [`Rp ${Number(val).toLocaleString('id-ID')}`, 'Omzet']}
            />
            <Area
              type="monotone"
              dataKey="sales"
              stroke="#FFC933"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#colorSales)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// ============================================================================
// 4. ORGANIZER ARTIFACT: AttendeeStats (Gate Access Velocity & Check-In)
// ============================================================================
export function AIAttendeeStats({ data, title }: { data: any; title?: string }) {
  if (!data) return null;

  return (
    <div
      className="rounded-2xl p-4 my-3 border space-y-3 backdrop-blur-xl"
      style={{
        background: 'var(--glass-bg)',
        borderColor: 'var(--glass-border)',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      <div className="flex items-center justify-between pb-2 border-b border-[var(--divider)]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <h4 className="text-xs font-black uppercase tracking-wider" style={{ color: 'var(--text-1)' }}>
            {title || 'Metrik Gate Access & Kehadiran'}
          </h4>
        </div>
        <span className="text-[10px] font-mono font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full">
          Gate Status: ONLINE
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="p-2.5 rounded-xl bg-[var(--glass-bg)] border border-[var(--glass-border)]">
          <span className="text-[9px] uppercase font-bold text-[var(--text-3)] block">
            Rasio Kehadiran
          </span>
          <p className="text-xl font-black text-emerald-500 mt-1">{data.checkInRate || 0}%</p>
          <span className="text-[9px] text-[var(--text-3)]">Audience Arrived</span>
        </div>

        <div className="p-2.5 rounded-xl bg-[var(--glass-bg)] border border-[var(--glass-border)]">
          <span className="text-[9px] uppercase font-bold text-[var(--text-3)] block">
            Sudah Di-Scan
          </span>
          <p className="text-xl font-black text-[#FFC933] mt-1">
            {data.totalScanned || 0}
          </p>
          <span className="text-[9px] text-[var(--text-3)]">Wristbands Issued</span>
        </div>

        <div className="p-2.5 rounded-xl bg-[var(--glass-bg)] border border-[var(--glass-border)]">
          <span className="text-[9px] uppercase font-bold text-[var(--text-3)] block">
            Scan Velocity
          </span>
          <p className="text-xl font-black text-amber-500 mt-1">&lt;0.3s</p>
          <span className="text-[9px] text-[var(--text-3)]">Anti-Queue Speed</span>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 5. RAG ARTIFACT: PolicyCard (FAQ & Policies)
// ============================================================================
export function AIPolicyCard({ data, title }: { data: any; title?: string }) {
  const [expanded, setExpanded] = useState(false);

  if (!data) return null;

  return (
    <div
      className="rounded-2xl p-4 my-3 border space-y-2.5 backdrop-blur-xl"
      style={{
        background: 'linear-gradient(135deg, rgba(255,201,51,0.08), rgba(168,85,247,0.06))',
        borderColor: 'rgba(255,201,51,0.25)',
      }}
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-black uppercase text-[#FFC933] tracking-wider flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5" />
          <span>{data.category || 'Dokumen Kebijakan Resmi'}</span>
        </span>
        <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 font-bold">
          Verified Policy
        </span>
      </div>

      <h4 className="text-sm font-black" style={{ color: 'var(--text-1)' }}>
        {data.title || title}
      </h4>

      <p className="text-xs text-[var(--text-2)] leading-relaxed">
        {data.summary}
      </p>

      {expanded && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="p-3 rounded-xl bg-[var(--glass-bg)] border border-[var(--glass-border)] text-xs text-[var(--text-2)] whitespace-pre-line leading-relaxed"
        >
          {data.content}
        </motion.div>
      )}

      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="text-[11px] font-bold text-[#FFC933] hover:underline flex items-center gap-1"
      >
        <span>{expanded ? 'Sembunyikan Ketentuan' : 'Baca Seluruh SOP Resmi'}</span>
        <ChevronRight className={`w-3.5 h-3.5 transform transition-transform ${expanded ? 'rotate-90' : ''}`} />
      </button>
    </div>
  );
}

// ============================================================================
// 6. ORGANIZER ARTIFACT: EventSetupForm (Interactive Event Draft Setup)
// ============================================================================
export function AIEventSetupForm({ data, title }: { data: any; title?: string }) {
  const router = useRouter();

  if (!data) return null;

  return (
    <div
      className="rounded-2xl p-4 my-3 border space-y-3 backdrop-blur-xl"
      style={{
        background: 'var(--glass-bg)',
        borderColor: 'var(--glass-border)',
        boxShadow: 'var(--shadow-md)',
      }}
    >
      <div className="flex items-center justify-between pb-2 border-b border-[var(--divider)]">
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-[#FFC933] flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" />
            <span>AI Event Setup Wizard</span>
          </span>
          <h4 className="text-sm font-black" style={{ color: 'var(--text-1)' }}>
            {data.defaultName || 'Draf Acara Baru'}
          </h4>
        </div>
      </div>

      <div className="space-y-2 text-xs">
        <div className="flex justify-between py-1 border-b border-[var(--divider)]">
          <span className="text-[var(--text-3)]">Kategori Acara</span>
          <span className="font-bold text-[#FFC933]">{data.defaultCategory}</span>
        </div>
        <div className="flex justify-between py-1 border-b border-[var(--divider)]">
          <span className="text-[var(--text-3)]">Target Kapasitas</span>
          <span className="font-bold" style={{ color: 'var(--text-1)' }}>
            {data.defaultCapacity?.toLocaleString('id-ID')} Penonton
          </span>
        </div>
      </div>

      {data.suggestedTiers && (
        <div className="space-y-1.5 pt-1">
          <span className="text-[10px] font-bold uppercase text-[var(--text-3)]">
            Rekomendasi Struktur Tier Tiket:
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {data.suggestedTiers.map((tier: any, idx: number) => (
              <div
                key={idx}
                className="p-2 rounded-lg bg-[var(--glass-bg)] border border-[var(--glass-border)] text-center"
              >
                <p className="text-[10px] font-black truncate" style={{ color: 'var(--text-1)' }}>
                  {tier.name}
                </p>
                <p className="text-[10px] font-bold text-[#FFC933]">
                  Rp {Number(tier.price).toLocaleString('id-ID')}
                </p>
                <span className="text-[9px] text-[var(--text-3)]">{tier.quota} slot</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => router.push('/events/create')}
        className="w-full py-2.5 px-4 rounded-xl bg-[#FFC933] hover:bg-[#F2B21A] text-[#1A1300] text-xs font-black shadow-md shadow-[#FFC933]/20 transition-all flex items-center justify-center gap-1.5 active:scale-95"
      >
        <span>Lanjutkan Draf di Event Creator</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

// ============================================================================
// MAIN GENERATIVE UI ROUTER COMPONENT
// ============================================================================
export default function GenerativeUIRenderer({ artifact }: { artifact: any }) {
  if (!artifact || !artifact.type) return null;

  switch (artifact.type) {
    case 'ticket_card':
      return <AITicketCard data={artifact.data} title={artifact.title} />;
    case 'seat_picker':
      return <AISeatPicker data={artifact.data} title={artifact.title} />;
    case 'sales_chart':
      return <AISalesChart data={artifact.data} title={artifact.title} />;
    case 'attendee_stats':
      return <AIAttendeeStats data={artifact.data} title={artifact.title} />;
    case 'policy_card':
      return <AIPolicyCard data={artifact.data} title={artifact.title} />;
    case 'event_setup_form':
      return <AIEventSetupForm data={artifact.data} title={artifact.title} />;
    default:
      return null;
  }
}
