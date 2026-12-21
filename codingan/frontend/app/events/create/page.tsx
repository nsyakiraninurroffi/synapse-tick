'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { eventAPI, subscriptionAPI, authAPI } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { useMounted } from '@/lib/hooks/useMounted';
import {
  Calendar, MapPin, Users, Ticket, Plus, Trash2, ArrowLeft,
  Image as ImageIcon, AlignLeft, Sparkles, CheckCircle2, Loader2, DollarSign, Layers,
  Clock, Shield, Tag, Music, Mic2, Star, Film, Trophy, Palette, Check, ArrowRight,
  Crown, Globe, EyeOff, ShieldCheck, Lock, DoorClosed, Armchair, AlertTriangle,
  Building2, BadgeCheck, Ban, CheckSquare, XSquare, AlertCircle, Info, ExternalLink
} from 'lucide-react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import clsx from 'clsx';

interface SeatInput {
  kategori: string;
  harga: string;
  kuota: string;
  deskripsi: string;
  benefits: string[];
  warna: string;
  isNumbered?: boolean;
  gateAkses?: string;
  zoneType?: 'standing' | 'numbered' | 'tribune' | 'vip_lounge';
  totalRows?: string;
  seatsPerRow?: string;
}

const categories = [
  { value: 'konser', label: 'Konser Musik', icon: Music, desc: 'Panggung musik, festival band & penyanyi' },
  { value: 'seminar', label: 'Seminar / Talk', icon: Mic2, desc: 'Konferensi, workshop & edukasi' },
  { value: 'festival', label: 'Festival', icon: Star, desc: 'Festival seni, kuliner, & fashion' },
  { value: 'theater', label: 'Teater & Drama', icon: Film, desc: 'Pertunjukan seni peran & drama' },
  { value: 'olahraga', label: 'Olahraga', icon: Trophy, desc: 'Pertandingan liga & kompetisi' },
  { value: 'exhibition', label: 'Exhibition', icon: Palette, desc: 'Pameran art gallery & expo' },
];

const seatingTypes = [
  { value: 'zone', label: 'Zona / Area Festival', desc: 'Area Standing, VVIP, Festival Ground' },
  { value: 'numbered', label: 'Kursi Bernomor', desc: 'Sistem Baris (Row) & Nomor Kursi Terjadwal' },
  { value: 'hybrid', label: 'Hybrid (Zona & Kursi)', desc: 'Kombinasi Festival Standing + Tribune Seating' },
  { value: 'timed_entry', label: 'Slot Sesi Waktu', desc: 'Sesi Masuk Terjadwal (Pagi / Siang / Malam)' },
];

const gateOptions = [
  'Gate A (Pintu Masuk Utama)',
  'Gate B (Sayap Timur)',
  'Gate C (Sayap Barat)',
  'Gate VIP (Fast Track Jalur Bebas Antre)',
  'Gate VVIP (Lobby Khusus & Lounge)',
  'Gate Tribune Lantai 2',
  'Gate Festival Ground',
];

const prohibitedItemPresets = [
  'Kamera Profesional & Lensa Tele (DSLR / Mirrorless)',
  'Makanan & Minuman dari Luar Venue (Termasuk Botol Kaca/Tumbler)',
  'Senjata Tajam, Kembang Api, Flare & Bahan Mudah Terbakar',
  'Narkotika, Psikotropika & Minuman Keras Beralkohol',
  'Tongsis (Selfie Stick), Monopod, Tripod & Laser Pointer',
  'Spanduk / Banner ukuran melebihi 1 x 0.5 meter',
  'Rokok Elektronik / Vape di dalam Hall Area Pertunjukan',
  'Hewan Peliharaan',
];

const defaultWarna = ['#1EA6C4', '#3B82F6', '#10B981', '#F59E0B', '#FF6F59', '#EF4444'];

export default function CreateEventPage() {
  const router = useRouter();
  const { isAuthenticated, user: storedUser } = useAuthStore();
  const mounted = useMounted();
  const user = mounted ? storedUser : null; // sama dengan HTML server di render pertama

  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Form Step 1: Info Utama & Kategori
  const [namaEvent, setNamaEvent] = useState('');
  const [kategoriEvent, setKategoriEvent] = useState('konser');
  const [lokasi, setLokasi] = useState('');
  const [lokasiDetail, setLokasiDetail] = useState('');
  const [tanggal, setTanggal] = useState('');
  const [tanggalSelesai, setTanggalSelesai] = useState('');
  const [jamBuka, setJamBuka] = useState('16:00');
  const [jamTutup, setJamTutup] = useState('23:00');
  const [logoUrl, setLogoUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [deskripsi, setDeskripsi] = useState('');

  // Form Step 2: Seating & Kategori Tiket
  const [seatingType, setSeatingType] = useState('zone');
  const [kapasitas, setKapasitas] = useState('500');
  const [seats, setSeats] = useState<SeatInput[]>([
    {
      kategori: 'VIP Front Zone',
      harga: '750000',
      kuota: '100',
      deskripsi: 'Akses baris depan + lounge eksklusif',
      benefits: ['Fast Track Entry (Gate VIP)', 'Free Official Merchandise', 'Free Drink Voucher'],
      warna: '#1EA6C4',
      isNumbered: false,
      gateAkses: 'Gate VIP (Fast Track Jalur Bebas Antre)',
      zoneType: 'vip_lounge',
    },
    {
      kategori: 'CAT 1 Seating Row A-E',
      harga: '500000',
      kuota: '100',
      deskripsi: 'Kursi bernomor lantai 1 menghadap tengah panggung',
      benefits: ['Numbered Seat Guarantee', 'Good Sound Projection', 'Akses Toilet Khusus'],
      warna: '#3B82F6',
      isNumbered: true,
      totalRows: '5',
      seatsPerRow: '20',
      gateAkses: 'Gate A (Pintu Masuk Utama)',
      zoneType: 'numbered',
    },
    {
      kategori: 'Reguler Festival Standing',
      harga: '300000',
      kuota: '300',
      deskripsi: 'Area festival standing di ground hall',
      benefits: ['Free Standing Festival Ground', 'Akses Foodcourt'],
      warna: '#10B981',
      isNumbered: false,
      gateAkses: 'Gate B (Sayap Timur)',
      zoneType: 'standing',
    },
  ]);

  // Form Step 3: Syarat, Monetisasi & Fitur Premium
  const [requireOriginalKtp, setRequireOriginalKtp] = useState(true);
  const [dynamicQrAntiCalo, setDynamicQrAntiCalo] = useState(true);
  const [minAge, setMinAge] = useState('12');
  const [underageAccompanied, setUnderageAccompanied] = useState(true);
  const [maxTicketPerUser, setMaxTicketPerUser] = useState('4');
  const [gateOpenTime, setGateOpenTime] = useState('15:30');
  const [gateCloseTime, setGateCloseTime] = useState('21:00');
  const [reEntryAllowed, setReEntryAllowed] = useState<'no' | 'wristband'>('no');
  const [nonRefundable, setNonRefundable] = useState(true);
  const [selectedProhibited, setSelectedProhibited] = useState<string[]>(prohibitedItemPresets.slice(0, 6));
  const [catatanKhususOrganizer, setCatatanKhususOrganizer] = useState('');

  const [feePayer, setFeePayer] = useState<'organizer' | 'buyer'>('organizer');
  const [hideWatermark, setHideWatermark] = useState(false);
  const [customDomain, setCustomDomain] = useState('');
  
  // Organizer Tier & Profile Info
  const [organizerTier, setOrganizerTier] = useState<any>(null);
  const [organizerProfile, setOrganizerProfile] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    if (storedUser?.role !== 'organizer') {
      toast.error('Akses khusus Event Organizer.');
      router.push('/');
      return;
    }

    // Ambil info tier organizer & profile
    subscriptionAPI.getMyTier()
      .then((res) => setOrganizerTier(res.data.data))
      .catch(() => {});

    authAPI.getMe()
      .then((res) => {
        if (res.data?.data?.organizerProfile) {
          setOrganizerProfile(res.data.data.organizerProfile);
        }
      })
      .catch(() => {});
  }, [isAuthenticated, storedUser, router]);

  // Hitung total kapasitas otomatis dari akumulasi kuota kategori
  const calculatedTotalCapacity = useMemo(() => {
    return seats.reduce((acc, s) => acc + (parseInt(s.kuota) || 0), 0);
  }, [seats]);

  const addSeatCategory = () => {
    const colorIndex = seats.length % defaultWarna.length;
    setSeats([
      ...seats,
      {
        kategori: `Zona Kategori #${seats.length + 1}`,
        harga: '250000',
        kuota: '100',
        deskripsi: 'Akses area panggung',
        benefits: ['Akses Standar Masuk Venue'],
        warna: defaultWarna[colorIndex],
        isNumbered: false,
        gateAkses: 'Gate A (Pintu Masuk Utama)',
        zoneType: 'standing',
      },
    ]);
  };

  const removeSeatCategory = (index: number) => {
    if (seats.length <= 1) {
      toast.error('Event harus memiliki minimal 1 kategori tiket.');
      return;
    }
    setSeats(seats.filter((_, i) => i !== index));
  };

  const updateSeat = (index: number, field: keyof SeatInput, value: any) => {
    const newSeats = [...seats];
    newSeats[index] = { ...newSeats[index], [field]: value };
    
    // Auto-sync kuota jika nomor kursi aktif dan totalRows x seatsPerRow diisi
    if (field === 'totalRows' || field === 'seatsPerRow') {
      const rows = parseInt(field === 'totalRows' ? value : newSeats[index].totalRows || '0');
      const perRow = parseInt(field === 'seatsPerRow' ? value : newSeats[index].seatsPerRow || '0');
      if (rows > 0 && perRow > 0) {
        newSeats[index].kuota = String(rows * perRow);
      }
    }

    setSeats(newSeats);
  };

  const addBenefitToSeat = (seatIndex: number, benefitText: string) => {
    if (!benefitText.trim()) return;
    const newSeats = [...seats];
    newSeats[seatIndex].benefits.push(benefitText.trim());
    setSeats(newSeats);
  };

  const removeBenefitFromSeat = (seatIndex: number, benefitIndex: number) => {
    const newSeats = [...seats];
    newSeats[seatIndex].benefits.splice(benefitIndex, 1);
    setSeats(newSeats);
  };

  const toggleProhibitedItem = (item: string) => {
    if (selectedProhibited.includes(item)) {
      setSelectedProhibited(selectedProhibited.filter((i) => i !== item));
    } else {
      setSelectedProhibited([...selectedProhibited, item]);
    }
  };

  // Compile Syarat & Ketentuan Terstruktur menjadi format resmi & profesional
  const generateCompiledSk = () => {
    const sections: string[] = [];

    sections.push(`SYARAT & KETENTUAN RESMI PENYELENGGARAAN ACARA`);
    sections.push(`Nama Event: ${namaEvent || 'Event Resmi SynapseTick'}`);
    sections.push(`Lokasi: ${lokasi} ${lokasiDetail ? `(${lokasiDetail})` : ''}`);
    sections.push(`Waktu: ${tanggal || 'Sesuai Jadwal'} | Open Gate: ${gateOpenTime} WIB - Last Entry: ${gateCloseTime} WIB\n`);

    sections.push(`1. KETENTUAN IDENTITAS DIRI & ANTI-CALO (STRICT ANTI-SCALPER SYSTEM)`);
    if (requireOriginalKtp) {
      sections.push(`- Wajib membawa dan menunjukkan KTP/Paspor Asli yang sah sesuai NIK KTP yang didaftarkan saat pembelian tiket. Nama pada E-Tiket tidak dapat diubah.`);
    }
    if (dynamicQrAntiCalo) {
      sections.push(`- E-Tiket SynapseTick menggunakan Dynamic QR Code yang berotasi otomatis setiap 30 detik. Tangkapan layar (screenshot) atau hasil cetak tidak akan diterima oleh scanner gerbang.`);
    }
    sections.push(`- Batas kuota transaksi maksimal adalah ${maxTicketPerUser} tiket per NIK KTP untuk mencegah monopoli calo tiket.`);
    sections.push(`- Pihak Penyelenggara berhak membatalkan tiket yang terindikasi didapatkan melalui sindikat calo atau bot ilegal.`);

    sections.push(`\n2. KETENTUAN USIA & PENDAMPINGAN`);
    if (minAge && parseInt(minAge) > 0) {
      sections.push(`- Penonton wajib berusia minimal ${minAge} tahun.`);
    } else {
      sections.push(`- Acara terbuka untuk semua kalangan usia (All Ages).`);
    }
    if (underageAccompanied) {
      sections.push(`- Penonton berusia di bawah 17 tahun wajib didampingi orang tua atau wali dewasa yang memiliki tiket sah.`);
    }

    sections.push(`\n3. KETENTUAN PINTU MASUK (GATE ACCESS) & ZONA`);
    sections.push(`- Open Gate dibuka pukul ${gateOpenTime} WIB. Mohon hadir lebih awal untuk proses verifikasi barcode & body-checking.`);
    sections.push(`- Pintu masuk ditutup (Last Entry) pada pukul ${gateCloseTime} WIB.`);
    sections.push(
      reEntryAllowed === 'no'
        ? `- Aturan No Re-Entry: Pengunjung yang telah keluar dari venue TIDAK DIPERBOLEHKAN masuk kembali.`
        : `- Re-Entry diperbolehkan dengan syarat tetap mengenakan wristband utuh dan stempel resmi pos pemeriksa.`
    );
    sections.push(`- Setiap kategori tiket memiliki gerbang masuk tersendiri sesuai instruksi pada E-Tiket.`);

    if (selectedProhibited.length > 0) {
      sections.push(`\n4. DAFTAR BARANG DILARANG MASUK VENUE`);
      selectedProhibited.forEach((item) => {
        sections.push(`- Dilarang membawa: ${item}`);
      });
    }

    sections.push(`\n5. KEBIJAKAN PENGEMBALIAN DANA (REFUND POLICY) & PEMBATALAN`);
    if (nonRefundable) {
      sections.push(`- Seluruh transaksi tiket yang telah berhasil diproses bersifat FINAL dan NON-REFUNDABLE (tidak dapat diuangkan kembali dengan alasan apapun), kecuali acara dibatalkan secara sepihak oleh Pihak Promotor/Penyelenggara sesuai ketentuan UU Konsumen RI.`);
    } else {
      sections.push(`- Pengembalian dana mengikuti kebijakan khusus promotor yang disepakati.`);
    }

    if (catatanKhususOrganizer.trim()) {
      sections.push(`\n6. ATURAN TAMBAHAN DARI PROMOTOR`);
      sections.push(catatanKhususOrganizer.trim());
    }

    return sections.join('\n');
  };

  const isQuotaExceeded =
    organizerTier?.remainingQuota !== undefined && organizerTier?.remainingQuota <= 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaEvent || !lokasi || !tanggal) {
      toast.error('Nama event, lokasi, dan tanggal wajib diisi.');
      return;
    }

    if (isQuotaExceeded) {
      toast.error(
        `Batas kuota event aktif Anda telah tercapai (${organizerTier?.activePublishedCount}/${organizerTier?.activeEventLimit}). Silakan upgrade paket langganan Anda.`
      );
      return;
    }

    setLoading(true);
    try {
      const finalSyarat = generateCompiledSk();

      await eventAPI.create({
        namaEvent,
        lokasi,
        lokasiDetail: lokasiDetail || null,
        tanggal,
        tanggalSelesai: tanggalSelesai || null,
        jamBuka,
        jamTutup,
        kapasitas: calculatedTotalCapacity || parseInt(kapasitas) || 500,
        logoUrl: logoUrl || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80',
        bannerUrl: bannerUrl || logoUrl || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&q=80',
        deskripsi,
        kategoriEvent,
        seatingType,
        syaratKetentuan: finalSyarat,
        minAge: minAge ? parseInt(minAge) : null,
        maxTicketPerUser: parseInt(maxTicketPerUser),
        feePayer,
        hideWatermark,
        customDomain: customDomain.trim() || undefined,
        seats: seats.map((s) => ({
          kategori: s.kategori,
          harga: s.harga,
          kuota: s.kuota,
          deskripsi: s.gateAkses ? `[${s.gateAkses}] ${s.deskripsi || ''}` : s.deskripsi,
          benefits: s.benefits,
          warna: s.warna,
          isNumbered: Boolean(s.isNumbered),
          totalRows: s.totalRows ? parseInt(s.totalRows) : null,
          seatsPerRow: s.seatsPerRow ? parseInt(s.seatsPerRow) : null,
        })),
      });

      toast.success('Event berhasil dibuat & diterbitkan secara resmi!');
      router.push('/dashboard/organizer');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal membuat event.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pt-20 pb-20 max-w-4xl mx-auto px-4 sm:px-6">
      {/* Header */}
      <div className="mb-6">
        <Link
          href="/dashboard/organizer"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-primary))] mb-4 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Dashboard Organizer
        </Link>
        
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-[#03141A] shadow-glow-sm">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-[hsl(var(--text-primary))]">
                Buat Event Baru
              </h1>
              <p className="text-xs text-[hsl(var(--text-secondary))] mt-0.5">
                Konfigurasi zona, kursi bernomor, syarat resmi KTP & anti-calo berstandar industri
              </p>
            </div>
          </div>

          {/* Tier & Quota Indicator Badge */}
          <div className="flex items-center gap-2 bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border-subtle))] p-2.5 rounded-2xl">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[hsl(var(--text-muted))]">
                  Paket Langganan:
                </span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-400 uppercase">
                  {organizerTier?.tier || 'FREE'}
                </span>
              </div>
              <div className="flex items-center gap-1 text-xs font-semibold text-[hsl(var(--text-primary))]">
                <span>Kuota:</span>
                <span className={clsx(isQuotaExceeded ? 'text-rose-500' : 'text-emerald-500')}>
                  {organizerTier?.activePublishedCount || 0} / {organizerTier?.activeEventLimit || 2} Event Aktif
                </span>
              </div>
            </div>
            <Link
              href="/dashboard/organizer/subscription"
              className="p-1.5 rounded-xl bg-brand-500/10 hover:bg-brand-500/20 text-brand-400 transition-colors ml-1"
              title="Kelola Paket Langganan"
            >
              <Crown className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Quota Limit Warning Alert if reached */}
      {isQuotaExceeded && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
            <div>
              <h4 className="text-xs font-bold text-rose-400">
                Batas Kuota Event Aktif Telah Penuh ({organizerTier?.activePublishedCount}/{organizerTier?.activeEventLimit})
              </h4>
              <p className="text-[11px] text-[hsl(var(--text-muted))]">
                Anda menggunakan paket {organizerTier?.tier?.toUpperCase()}. Untuk mempublikasikan event baru, upgrade paket Anda ke Pro (10 Event) atau Enterprise (Unlimited).
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/organizer/subscription"
            className="btn-primary text-xs py-2 px-3.5 whitespace-nowrap bg-rose-600 hover:bg-rose-500"
          >
            Upgrade Paket Langganan
          </Link>
        </div>
      )}

      {/* Organizer Legal Company Info Badge */}
      <div className="p-3.5 rounded-2xl bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border-subtle))] mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center">
            <Building2 className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-[hsl(var(--text-primary))]">
                {organizerProfile?.namaPerusahaan || `PT ${user?.nama || 'Organizer'} Kreasi Nusantara`}
              </span>
              <span className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                <BadgeCheck className="w-3 h-3 text-emerald-400" />
                KYC Legal Verified
              </span>
            </div>
            <p className="text-[10px] text-[hsl(var(--text-muted))]">
              NIB: {organizerProfile?.nib || '1234567890123'} • NPWP: {organizerProfile?.npwpPerusahaan || '01.234.567.8-012.000'} • Penanggung Jawab: {organizerProfile?.penanggungJawab || user?.nama}
            </p>
          </div>
        </div>
        <div className="text-right">
          <span className="text-[10px] text-[hsl(var(--text-muted))] block">Status Akun Promotor</span>
          <span className="text-[11px] font-semibold text-emerald-400">Resmi Terdaftar RI</span>
        </div>
      </div>

      {/* Wizard Progress Steps */}
      <div className="grid grid-cols-3 gap-2 mb-8">
        {[
          { num: 1, title: '1. Info & Kategori', subtitle: 'Detail Acara & Jadwal' },
          { num: 2, title: '2. Zona, Kursi & Pintu', subtitle: 'Layout & Gate Akses' },
          { num: 3, title: '3. Syarat & Publikasi', subtitle: 'Aturan KTP & Anti-Calo' },
        ].map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => setStep(s.num as any)}
            className={clsx(
              'py-3 px-3 rounded-2xl text-xs font-bold transition-all text-left border flex flex-col gap-0.5',
              step === s.num
                ? 'bg-brand-600 text-[#03141A] border-brand-500 shadow-glow-sm'
                : step > s.num
                ? 'bg-brand-500/10 text-brand-400 border-brand-500/30'
                : 'bg-[hsl(var(--bg-card))] text-[hsl(var(--text-muted))] border-[hsl(var(--border-subtle))]'
            )}
          >
            <span className="text-xs font-bold">{s.title}</span>
            <span className="text-[10px] font-normal opacity-80 hidden sm:inline">{s.subtitle}</span>
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* STEP 1: Info & Kategori */}
        {step === 1 && (
          <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="card p-6 sm:p-8 space-y-6">
            <h3 className="text-lg font-bold text-[hsl(var(--text-primary))] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-brand-500" /> Informasi Utama & Kategori Event
            </h3>

            {/* Kategori Selector Cards */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[hsl(var(--text-secondary))] uppercase tracking-wider block">
                Kategori Event
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {categories.map((c) => {
                  const Icon = c.icon;
                  const isSelected = kategoriEvent === c.value;
                  return (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setKategoriEvent(c.value)}
                      className={clsx(
                        'p-3.5 rounded-2xl border text-left transition-all flex flex-col gap-2',
                        isSelected
                          ? 'border-brand-500 bg-brand-500/15 shadow-glow-sm text-brand-400'
                          : 'border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-primary))]'
                      )}
                    >
                      <Icon className="w-5 h-5 text-brand-500" />
                      <div>
                        <p className="text-xs font-bold text-[hsl(var(--text-primary))]">{c.label}</p>
                        <p className="text-[10px] text-[hsl(var(--text-muted))] line-clamp-1">{c.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Basic Info */}
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-[hsl(var(--text-secondary))] uppercase tracking-wider">
                  Nama Event <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={namaEvent}
                  onChange={(e) => setNamaEvent(e.target.value)}
                  placeholder="Contoh: Nusantara Soundfest 2026 World Tour"
                  className="input-field"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[hsl(var(--text-secondary))] uppercase tracking-wider">
                    Lokasi Venue / Gedung <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={lokasi}
                    onChange={(e) => setLokasi(e.target.value)}
                    placeholder="Contoh: Istora Senayan GBK, Jakarta"
                    className="input-field"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[hsl(var(--text-secondary))] uppercase tracking-wider">
                    Detail Hall / Panggung
                  </label>
                  <input
                    type="text"
                    value={lokasiDetail}
                    onChange={(e) => setLokasiDetail(e.target.value)}
                    placeholder="Contoh: Main Arena Indoor Lantai 1"
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[hsl(var(--text-secondary))] uppercase tracking-wider">
                    Tanggal Mulai Acara <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={tanggal}
                    onChange={(e) => setTanggal(e.target.value)}
                    className="input-field"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[hsl(var(--text-secondary))] uppercase tracking-wider">
                    Tanggal Selesai (Opsional)
                  </label>
                  <input
                    type="date"
                    value={tanggalSelesai}
                    onChange={(e) => setTanggalSelesai(e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[hsl(var(--text-secondary))] uppercase tracking-wider">
                    Jam Buka Gerbang (Open Gate)
                  </label>
                  <input
                    type="time"
                    value={jamBuka}
                    onChange={(e) => {
                      setJamBuka(e.target.value);
                      setGateOpenTime(e.target.value);
                    }}
                    className="input-field"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[hsl(var(--text-secondary))] uppercase tracking-wider">
                    Jam Selesai Acara
                  </label>
                  <input
                    type="time"
                    value={jamTutup}
                    onChange={(e) => {
                      setJamTutup(e.target.value);
                    }}
                    className="input-field"
                  />
                </div>
              </div>

              {/* Banner / Poster URL */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-[hsl(var(--text-secondary))] uppercase tracking-wider">
                  URL Poster Banner Event (Resolusi Tinggi)
                </label>
                <input
                  type="url"
                  value={bannerUrl}
                  onChange={(e) => setBannerUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/photo-..."
                  className="input-field"
                />
                <p className="text-[10px] text-[hsl(var(--text-muted))]">
                  Rekomendasi rasio 16:9 atau 1200x675px untuk tampilan flyer jernih.
                </p>
              </div>

              {/* Deskripsi */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-[hsl(var(--text-secondary))] uppercase tracking-wider">
                  Deskripsi Lengkap Acara
                </label>
                <textarea
                  rows={4}
                  value={deskripsi}
                  onChange={(e) => setDeskripsi(e.target.value)}
                  placeholder="Ceritakan keseruan acara, guest stars, rundown, fasilitas, dan pengalaman yang akan didapat pengunjung..."
                  className="input-field py-3 resize-none"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!namaEvent || !lokasi || !tanggal) {
                  toast.error('Harap lengkapi Nama Event, Lokasi, dan Tanggal terlebih dahulu.');
                  return;
                }
                setStep(2);
              }}
              className="btn-primary w-full py-3.5 font-bold shadow-glow flex items-center justify-center gap-2"
            >
              Lanjut ke Pengaturan Zona, Kursi & Pintu Masuk <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>
        )}

        {/* STEP 2: Seating, Granular Zones & Gate Access */}
        {step === 2 && (
          <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="card p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h3 className="text-lg font-bold text-[hsl(var(--text-primary))] flex items-center gap-2">
                <Layers className="w-5 h-5 text-brand-500" /> Penataan Area, Kursi Bernomor & Pintu Masuk
              </h3>
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-brand-500/10 text-brand-400 border border-brand-500/20">
                Total Kuota: {calculatedTotalCapacity} Tiket
              </span>
            </div>

            {/* Seating Type Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[hsl(var(--text-secondary))] uppercase tracking-wider block">
                Model Konfigurasi Venue
              </label>
              <div className="grid grid-cols-2 gap-3">
                {seatingTypes.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setSeatingType(t.value)}
                    className={clsx(
                      'p-3.5 rounded-xl border text-left transition-all',
                      seatingType === t.value
                        ? 'border-brand-500 bg-brand-500/15 text-brand-400 font-bold shadow-glow-sm'
                        : 'border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-muted))]'
                    )}
                  >
                    <p className="text-xs font-bold text-[hsl(var(--text-primary))]">{t.label}</p>
                    <p className="text-[10px] text-[hsl(var(--text-muted))]">{t.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Visual Stage & Zone Layout Preview */}
            <div className="p-4 rounded-2xl bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border-subtle))] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[hsl(var(--text-secondary))] uppercase tracking-wider flex items-center gap-1.5">
                  <Armchair className="w-4 h-4 text-brand-400" /> Denah & Peta Panggung Visual (Live Preview)
                </span>
                <span className="text-[10px] text-[hsl(var(--text-muted))]">
                  {seats.length} Zona Terdaftar
                </span>
              </div>

              {/* Simulated Stage Map */}
              <div className="border border-dashed border-[hsl(var(--border-subtle))] rounded-xl p-4 text-center space-y-3 bg-black/20">
                <div className="w-2/3 mx-auto py-1.5 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-bold tracking-widest uppercase">
                  ── PANGGUNG UTAMA (MAIN STAGE) ──
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
                  {seats.map((s, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl border text-left space-y-1 transition-all"
                      style={{
                        borderColor: s.warna || '#3CD7F0',
                        backgroundColor: `${s.warna || '#3CD7F0'}15`,
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold" style={{ color: s.warna || '#3CD7F0' }}>
                          {s.kategori || `Zona #${idx + 1}`}
                        </span>
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-white/10 text-white">
                          {s.isNumbered ? 'Numbered Seat' : 'Standing'}
                        </span>
                      </div>
                      <p className="text-[10px] text-[hsl(var(--text-muted))] flex items-center gap-1">
                        <DoorClosed className="w-3 h-3 text-brand-400" /> {s.gateAkses || 'Gate A'}
                      </p>
                      <div className="flex items-center justify-between text-[10px] font-semibold text-white pt-1">
                        <span>Rp {parseInt(s.harga || '0').toLocaleString('id-ID')}</span>
                        <span className="text-[hsl(var(--text-muted))]">{s.kuota} Kursi</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Seat Category Builder */}
            <div className="space-y-4 pt-4 border-t border-[hsl(var(--border-subtle))]">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-[hsl(var(--text-primary))]">
                    Rincian Kategori Tiket, Zona & Pintu Akses
                  </h4>
                  <p className="text-xs text-[hsl(var(--text-muted))]">
                    Atur pintu masuk khusus (Gate Door), opsi nomor kursi berbaris, kuota, dan fasilitas eksklusif
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addSeatCategory}
                  className="btn-secondary btn-sm flex items-center gap-1 font-bold"
                >
                  <Plus className="w-4 h-4" /> Tambah Zona
                </button>
              </div>

              {seats.map((seat, index) => (
                <div
                  key={index}
                  className="p-5 rounded-2xl bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border-color))] space-y-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: seat.warna || '#3CD7F0' }}
                      />
                      <span className="badge-info text-xs font-bold">Zona #{index + 1}</span>
                      <span className="text-xs font-semibold text-[hsl(var(--text-primary))]">
                        {seat.kategori}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeSeatCategory(index)}
                      className="text-red-400 hover:text-red-300 p-1 transition-colors"
                      title="Hapus Kategori"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Kategori, Harga, Kuota */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[hsl(var(--text-secondary))]">
                        Nama Kategori / Zona
                      </label>
                      <input
                        type="text"
                        value={seat.kategori}
                        onChange={(e) => updateSeat(index, 'kategori', e.target.value)}
                        placeholder="Contoh: VIP Front Row / Cat 1"
                        className="input-field text-xs"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[hsl(var(--text-secondary))]">
                        Harga Tiket (Rp)
                      </label>
                      <input
                        type="number"
                        value={seat.harga}
                        onChange={(e) => updateSeat(index, 'harga', e.target.value)}
                        placeholder="750000"
                        className="input-field text-xs font-mono"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[hsl(var(--text-secondary))]">
                        Total Kuota Tiket
                      </label>
                      <input
                        type="number"
                        value={seat.kuota}
                        onChange={(e) => updateSeat(index, 'kuota', e.target.value)}
                        placeholder="100"
                        className="input-field text-xs font-mono"
                        required
                      />
                    </div>
                  </div>

                  {/* Pintu Akses (Gate Door) & Tipe Penataan */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[hsl(var(--text-secondary))] flex items-center gap-1">
                        <DoorClosed className="w-3.5 h-3.5 text-brand-400" /> Pintu Akses Masuk (Gate Akses)
                      </label>
                      <select
                        value={seat.gateAkses || gateOptions[0]}
                        onChange={(e) => updateSeat(index, 'gateAkses', e.target.value)}
                        className="input-field text-xs bg-[hsl(var(--bg-primary))]"
                      >
                        {gateOptions.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[hsl(var(--text-secondary))]">
                        Warna Indikator Zona (Denah)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={seat.warna || '#1EA6C4'}
                          onChange={(e) => updateSeat(index, 'warna', e.target.value)}
                          className="w-10 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                        />
                        <span className="text-xs font-mono text-[hsl(var(--text-muted))]">
                          {seat.warna || '#1EA6C4'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Numbered Seating Checkbox & Row Config */}
                  <div className="p-3.5 rounded-xl bg-black/20 border border-[hsl(var(--border-subtle))] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-[hsl(var(--text-primary))]">
                        <input
                          type="checkbox"
                          checked={Boolean(seat.isNumbered)}
                          onChange={(e) => updateSeat(index, 'isNumbered', e.target.checked)}
                          className="w-4 h-4 accent-brand-500 rounded cursor-pointer"
                        />
                        <span>Aktifkan Sistem Tempat Duduk Bernomor (Numbered Seating)</span>
                      </label>
                      <span className="text-[10px] text-[hsl(var(--text-muted))]">
                        {seat.isNumbered ? 'Baris & Nomor Aktif' : 'Free Seating / Standing'}
                      </span>
                    </div>

                    {seat.isNumbered && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[hsl(var(--border-subtle))]">
                        <div className="space-y-1">
                          <label className="text-[10px] font-semibold text-[hsl(var(--text-secondary))]">
                            Jumlah Baris (Row A - ...)
                          </label>
                          <input
                            type="number"
                            value={seat.totalRows || '5'}
                            onChange={(e) => updateSeat(index, 'totalRows', e.target.value)}
                            placeholder="Contoh: 5 Baris (Row A sampai E)"
                            className="input-field text-xs font-mono"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-semibold text-[hsl(var(--text-secondary))]">
                            Jumlah Kursi per Baris (Seats / Row)
                          </label>
                          <input
                            type="number"
                            value={seat.seatsPerRow || '20'}
                            onChange={(e) => updateSeat(index, 'seatsPerRow', e.target.value)}
                            placeholder="Contoh: 20 Kursi"
                            className="input-field text-xs font-mono"
                          />
                        </div>
                        <p className="col-span-1 sm:col-span-2 text-[10px] text-brand-400">
                          ℹ️ Sistem SynapseTick otomatis mencetak kode kursi (misal: A-1, A-2 ... E-20) pada E-Tiket PDF dan Gate Scanner.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Deskripsi Posisi View */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[hsl(var(--text-secondary))]">
                      Deskripsi Posisi & Sudut Pandang (View Angle)
                    </label>
                    <input
                      type="text"
                      value={seat.deskripsi}
                      onChange={(e) => updateSeat(index, 'deskripsi', e.target.value)}
                      placeholder="Contoh: Posisi tepat di tengah panggung utama, elevasi 1.5 meter tanpa halangan tiang"
                      className="input-field text-xs"
                    />
                  </div>

                  {/* Benefits chips */}
                  <div>
                    <p className="text-[11px] font-bold text-[hsl(var(--text-secondary))] mb-1.5">
                      Fasilitas & Keuntungan Eksklusif Zona
                    </p>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {seat.benefits.map((b, bIdx) => (
                        <span
                          key={bIdx}
                          className="inline-flex items-center gap-1 text-[10px] font-bold bg-white/10 px-2.5 py-1 rounded-lg text-gray-200 border border-white/10"
                        >
                          <Check className="w-3 h-3 text-emerald-400" /> {b}
                          <button
                            type="button"
                            onClick={() => removeBenefitFromSeat(index, bIdx)}
                            className="hover:text-red-400 ml-1 text-xs"
                          >
                            ✕
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Tambah fasilitas (contoh: Fast Track Gate, Soundcheck Access, Free Merch)... tekan Enter"
                        className="input-field py-1.5 text-xs flex-1"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addBenefitToSeat(index, (e.target as HTMLInputElement).value);
                            (e.target as HTMLInputElement).value = '';
                          }
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="btn-secondary flex-1 py-3 font-bold"
              >
                Kembali ke Info Utama
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="btn-primary flex-1 py-3 font-bold shadow-glow flex items-center justify-center gap-2"
              >
                Lanjut ke Syarat, KTP & Anti-Calo <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 3: Syarat, Ketentuan Resmi KTP, Anti-Calo & Monetisasi */}
        {step === 3 && (
          <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="card p-6 sm:p-8 space-y-6">
            <h3 className="text-lg font-bold text-[hsl(var(--text-primary))] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-brand-500" /> Syarat & Ketentuan Resmi, Kebijakan KTP & Anti-Calo
            </h3>

            {/* ── 1. KEBIJAKAN IDENTITAS & ANTI-CALO ── */}
            <div className="p-4 rounded-2xl bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border-subtle))] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[hsl(var(--text-primary))] uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" /> Protokol Keamanan Identitas (Anti-Calo & Akun Ganda)
                </span>
                <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                  Standar Wajib UU ITE
                </span>
              </div>

              <div className="space-y-2.5">
                <label className="flex items-start gap-2.5 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={requireOriginalKtp}
                    onChange={(e) => setRequireOriginalKtp(e.target.checked)}
                    className="w-4 h-4 accent-brand-500 rounded mt-0.5 cursor-pointer"
                  />
                  <div>
                    <span className="font-bold text-[hsl(var(--text-primary))]">
                      Wajib Menunjukkan KTP / Identitas Asli Resmi Sesuai NIK Terdaftar
                    </span>
                    <p className="text-[11px] text-[hsl(var(--text-muted))]">
                      Petugas gerbang akan mencocokkan NIK KTP pada tiket fisik/digital dengan KTP asli pengunjung. Nama tiket tidak dapat dipindahtangankan tanpa konfirmasi resmi.
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={dynamicQrAntiCalo}
                    onChange={(e) => setDynamicQrAntiCalo(e.target.checked)}
                    className="w-4 h-4 accent-brand-500 rounded mt-0.5 cursor-pointer"
                  />
                  <div>
                    <span className="font-bold text-[hsl(var(--text-primary))]">
                      Dynamic QR Anti-Calo (Rotasi Barcode Otomatis Tiap 30 Detik)
                    </span>
                    <p className="text-[11px] text-[hsl(var(--text-muted))]">
                      Mencegah penggandaan tiket melalui tangkapan layar (screenshot) atau jualan tiket ganda oleh calo jalanan.
                    </p>
                  </div>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[hsl(var(--border-subtle))]">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-[hsl(var(--text-secondary))]">
                    Maksimal Tiket per 1 NIK KTP
                  </label>
                  <input
                    type="number"
                    value={maxTicketPerUser}
                    onChange={(e) => setMaxTicketPerUser(e.target.value)}
                    className="input-field text-xs font-mono"
                    min={1}
                    max={10}
                  />
                  <p className="text-[10px] text-[hsl(var(--text-muted))]">
                    Direkomendasikan 4 tiket untuk membatasi aksi borong tiket.
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-[hsl(var(--text-secondary))]">
                    Usia Minimal Penonton
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={minAge}
                      onChange={(e) => setMinAge(e.target.value)}
                      placeholder="12"
                      className="input-field text-xs font-mono"
                    />
                    <span className="text-xs self-center text-[hsl(var(--text-muted))]">Tahun</span>
                  </div>
                </div>
              </div>
            </div>

            {/* ── 2. WAKTU PINTU GERBANG (GATE TIMING) & ATURAN RE-ENTRY ── */}
            <div className="p-4 rounded-2xl bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border-subtle))] space-y-3">
              <span className="text-xs font-bold text-[hsl(var(--text-primary))] uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-brand-400" /> Jam Buka Pintu Gerbang & Ketentuan Re-Entry
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-[hsl(var(--text-secondary))]">
                    Pintu Gerbang Dibuka (Open Gate)
                  </label>
                  <input
                    type="time"
                    value={gateOpenTime}
                    onChange={(e) => setGateOpenTime(e.target.value)}
                    className="input-field text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-[hsl(var(--text-secondary))]">
                    Pintu Masuk Terakhir Ditutup (Last Entry)
                  </label>
                  <input
                    type="time"
                    value={gateCloseTime}
                    onChange={(e) => setGateCloseTime(e.target.value)}
                    className="input-field text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1 pt-1">
                <label className="text-[11px] font-semibold text-[hsl(var(--text-secondary))]">
                  Kebijakan Keluar Masuk Venue (Re-Entry)
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setReEntryAllowed('no')}
                    className={clsx(
                      'p-2.5 rounded-xl border text-xs font-bold text-left transition-all',
                      reEntryAllowed === 'no'
                        ? 'border-brand-500 bg-brand-500/15 text-brand-400'
                        : 'border-[hsl(var(--border-subtle))] text-[hsl(var(--text-muted))]'
                    )}
                  >
                    No Re-Entry (Sekali Keluar Hangus)
                  </button>
                  <button
                    type="button"
                    onClick={() => setReEntryAllowed('wristband')}
                    className={clsx(
                      'p-2.5 rounded-xl border text-xs font-bold text-left transition-all',
                      reEntryAllowed === 'wristband'
                        ? 'border-brand-500 bg-brand-500/15 text-brand-400'
                        : 'border-[hsl(var(--border-subtle))] text-[hsl(var(--text-muted))]'
                    )}
                  >
                    Re-Entry Diizinkan (Dengan Wristband)
                  </button>
                </div>
              </div>
            </div>

            {/* ── 3. BARANG TERLARANG (PROHIBITED ITEMS CHECKLIST) ── */}
            <div className="p-4 rounded-2xl bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border-subtle))] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[hsl(var(--text-primary))] uppercase tracking-wider flex items-center gap-1.5">
                  <Ban className="w-4 h-4 text-rose-400" /> Daftar Barang Terlarang Masuk Venue (Prohibited Items)
                </span>
                <span className="text-[10px] text-[hsl(var(--text-muted))]">
                  {selectedProhibited.length} Barang Dipilih
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {prohibitedItemPresets.map((item) => {
                  const isChecked = selectedProhibited.includes(item);
                  return (
                    <div
                      key={item}
                      onClick={() => toggleProhibitedItem(item)}
                      className={clsx(
                        'p-2.5 rounded-xl border text-xs cursor-pointer flex items-center gap-2 transition-all',
                        isChecked
                          ? 'border-rose-500/30 bg-rose-500/10 text-rose-300 font-semibold'
                          : 'border-[hsl(var(--border-subtle))] text-[hsl(var(--text-muted))] hover:border-[hsl(var(--border-color))]'
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        readOnly
                        className="w-3.5 h-3.5 accent-rose-500 rounded"
                      />
                      <span className="line-clamp-1">{item}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── 4. KEBIJAKAN REFUND & CATATAN TAMBAHAN PROMOTOR ── */}
            <div className="p-4 rounded-2xl bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border-subtle))] space-y-3">
              <span className="text-xs font-bold text-[hsl(var(--text-primary))] uppercase tracking-wider flex items-center gap-1.5">
                <DollarSign className="w-4 h-4 text-amber-400" /> Kebijakan Pengembalian Dana (Refund) & Aturan Tambahan
              </span>

              <label className="flex items-start gap-2.5 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={nonRefundable}
                  onChange={(e) => setNonRefundable(e.target.checked)}
                  className="w-4 h-4 accent-brand-500 rounded mt-0.5 cursor-pointer"
                />
                <div>
                  <span className="font-bold text-[hsl(var(--text-primary))]">
                    Tiket Bersifat Non-Refundable (Kecuali Acara Dibatalkan Penyelenggara)
                  </span>
                  <p className="text-[11px] text-[hsl(var(--text-muted))]">
                    Melindungi promotor dari kerugian pembatalan mendadak oleh pembeli, sesuai UU Perlindungan Konsumen RI.
                  </p>
                </div>
              </label>

              <div className="space-y-1 pt-2 border-t border-[hsl(var(--border-subtle))]">
                <label className="text-[11px] font-semibold text-[hsl(var(--text-secondary))]">
                  Catatan Aturan Tambahan dari Promotor (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={catatanKhususOrganizer}
                  onChange={(e) => setCatatanKhususOrganizer(e.target.value)}
                  placeholder="Contoh: Dilarang membawa anak usia di bawah 3 tahun ke area moshpit..."
                  className="input-field text-xs py-2 resize-none"
                />
              </div>
            </div>

            {/* ── 5. SKEMA BIAYA LAYANAN (FEE PAYER) ── */}
            <div className="p-4 rounded-2xl bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border-subtle))] space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[hsl(var(--text-secondary))] uppercase tracking-wider flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-emerald-400" /> Skema Pembebanan Biaya Platform (Fee Payer)
                </label>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Tarif Tier {organizerTier?.tier?.toUpperCase() || 'FREE'}: {organizerTier?.serviceFeePercent || '5.0'}% / Tiket
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  onClick={() => setFeePayer('organizer')}
                  className={clsx(
                    'p-4 rounded-xl border cursor-pointer transition-all',
                    feePayer === 'organizer'
                      ? 'bg-brand-500/10 border-brand-500 shadow-glow-sm'
                      : 'border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-card))]'
                  )}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      Ditanggung Organizer (All-in)
                    </span>
                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-brand-500/20 text-brand-300">
                      Disukai Pembeli
                    </span>
                  </div>
                  <p className="text-[11px] text-[hsl(var(--text-muted))]">
                    Biaya platform dipotong langsung dari total pemasukan tiket. Pengunjung hanya membayar nominal harga tiket pas.
                  </p>
                </div>

                <div
                  onClick={() => setFeePayer('buyer')}
                  className={clsx(
                    'p-4 rounded-xl border cursor-pointer transition-all',
                    feePayer === 'buyer'
                      ? 'bg-brand-500/10 border-brand-500 shadow-glow-sm'
                      : 'border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-card))]'
                  )}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white">
                      Dibebankan ke Pembeli (Pass-Through)
                    </span>
                  </div>
                  <p className="text-[11px] text-[hsl(var(--text-muted))]">
                    Biaya layanan ditambahkan ke total invoice pengunjung saat checkout Midtrans. Organizer menerima 100% nominal tiket.
                  </p>
                </div>
              </div>
            </div>

            {/* ── 6. FITUR EKSKLUSIF TIER SAAS ── */}
            <div className="p-4 rounded-2xl bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border-subtle))] space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[hsl(var(--text-secondary))] uppercase tracking-wider flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-400" /> Fitur Tambahan SaaS Tier
                </label>
                <Link
                  href="/dashboard/organizer/subscription"
                  className="text-[11px] text-brand-400 hover:underline flex items-center gap-1"
                >
                  Upgrade Paket <ExternalLink className="w-3 h-3" />
                </Link>
              </div>

              <div className="space-y-3">
                {/* Hapus Watermark */}
                {(() => {
                  const isAllowedWatermark =
                    organizerTier?.allowRemoveWatermark || ['pro', 'enterprise'].includes(organizerTier?.tier);

                  return (
                    <div
                      className={clsx(
                        'p-3.5 rounded-xl border flex items-center justify-between gap-4',
                        isAllowedWatermark ? 'bg-white/5 border-white/10' : 'bg-white/[0.02] border-white/5 opacity-70'
                      )}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white flex items-center gap-1.5">
                            <EyeOff className="w-3.5 h-3.5 text-brand-400" /> Hapus Watermark SynapseTick
                          </span>
                          <span
                            className={clsx(
                              'text-[10px] font-bold px-2 py-0.5 rounded-full',
                              isAllowedWatermark
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            )}
                          >
                            {isAllowedWatermark ? 'Tersedia' : 'Memerlukan PRO'}
                          </span>
                        </div>
                        <p className="text-[11px] text-[hsl(var(--text-muted))]">
                          Hilangkan watermark pada file PDF E-Tiket pengunjung dan laman detail event.
                        </p>
                      </div>

                      <input
                        type="checkbox"
                        checked={hideWatermark}
                        disabled={!isAllowedWatermark}
                        onChange={(e) => {
                          if (!isAllowedWatermark) {
                            toast.info('Fitur Hapus Watermark memerlukan paket Business Pro atau Enterprise.');
                            return;
                          }
                          setHideWatermark(e.target.checked);
                        }}
                        className="w-5 h-5 accent-brand-500 cursor-pointer disabled:cursor-not-allowed"
                      />
                    </div>
                  );
                })()}

                {/* Custom Domain */}
                {(() => {
                  const isAllowedDomain =
                    organizerTier?.allowCustomDomain || organizerTier?.tier === 'enterprise';

                  return (
                    <div
                      className={clsx(
                        'p-3.5 rounded-xl border space-y-2',
                        isAllowedDomain ? 'bg-white/5 border-white/10' : 'bg-white/[0.02] border-white/5 opacity-70'
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white flex items-center gap-1.5">
                            <Globe className="w-3.5 h-3.5 text-amber-400" /> Custom Domain Event
                          </span>
                          <span
                            className={clsx(
                              'text-[10px] font-bold px-2 py-0.5 rounded-full',
                              isAllowedDomain
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            )}
                          >
                            {isAllowedDomain ? 'Tersedia' : 'Eksklusif ENTERPRISE'}
                          </span>
                        </div>
                      </div>

                      <input
                        type="text"
                        value={customDomain}
                        disabled={!isAllowedDomain}
                        onChange={(e) => {
                          if (!isAllowedDomain) {
                            toast.info('Fitur Custom Domain hanya tersedia pada paket Enterprise.');
                            return;
                          }
                          setCustomDomain(e.target.value);
                        }}
                        placeholder={
                          isAllowedDomain
                            ? 'contoh: tiket.namaorganizer.com'
                            : 'Terkunci — Hanya untuk paket Enterprise VIP'
                        }
                        className="input-field text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                      />
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Publishing Guarantee */}
            <div className="p-4 rounded-2xl bg-brand-500/10 border border-brand-500/20 text-xs text-[hsl(var(--text-secondary))] space-y-1">
              <p className="font-bold text-brand-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-brand-400" /> Event Siap Diterbitkan & Masuk Sistem Midtrans
              </p>
              <p>
                Setelah Anda menekan tombol di bawah, event akan aktif, kuota tiket diterbitkan, dan calon pembeli dapat langsung memesan tiket dengan verifikasi NIK KTP resmi.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="btn-secondary flex-1 py-3.5 font-bold"
              >
                Kembali ke Pengaturan Zona
              </button>
              <button
                type="submit"
                disabled={loading || isQuotaExceeded}
                className="btn-primary flex-1 py-3.5 font-bold shadow-glow flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                ) : isQuotaExceeded ? (
                  'Kuota Event Penuh — Upgrade Paket'
                ) : (
                  'Terbitkan Event Resmi Sekarang'
                )}
              </button>
            </div>
          </motion.div>
        )}
      </form>
    </div>
  );
}
