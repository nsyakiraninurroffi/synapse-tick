/**
 * 🏟️ Seed — Konser stadion dengan pemilih kursi 3D
 *
 * Membuat event "Malam Cakrawala" di Stadion Cakrawala, Jakarta: 3 kategori tiket (Tribun Bawah,
 * Club, Atas), 5.814 kursi bernomor, dan sekitar sepertiganya sudah terjual lewat pesanan simulasi
 * sehingga denah terlihat hidup. Aman dijalankan ulang (event lama dengan nama sama diganti).
 *
 * Prasyarat: node prisma/seed-demo.js (butuh akun organizer@synapsetick.com).
 * Pakai:     node prisma/seed-stadium.js
 */
require('dotenv').config();
const { randomUUID } = require('node:crypto');
const bcrypt = require('bcryptjs');
const prisma = require('../src/config/prisma');
const { stadiumLayout, seatsOf, seatCount, seatKey } = require('../src/lib/stadium');

const EVENT_NAME = 'Malam Cakrawala: Satu Stadion Bernyanyi';
const PROMO_CODE = 'CAKRAWALA10';

const TIERS = [
  { key: 'lower', kategori: 'Tribun Bawah', harga: 750000, warna: '#ff6f59', sold: 0.5, deskripsi: 'Paling dekat panggung. Pandangan lurus ke lapangan.', benefits: ['Akses jalur masuk cepat', 'Pandangan terdekat ke panggung'] },
  { key: 'club', kategori: 'Tribun Club', harga: 1350000, warna: '#a394ff', sold: 0.4, deskripsi: 'Tribun tengah dengan sudut pandang terbaik.', benefits: ['Lounge Club', 'Welcome drink', 'Akses jalur masuk cepat'] },
  { key: 'upper', kategori: 'Tribun Atas', harga: 450000, warna: '#f2c879', sold: 0.2, deskripsi: 'Tribun atas, tampak seluruh stadion dan layar LED.', benefits: ['Pandangan penuh ke seluruh stadion'] },
];

const FIRST = ['Adi', 'Bagas', 'Citra', 'Dewi', 'Eka', 'Fajar', 'Gita', 'Hendra', 'Indah', 'Joko', 'Kirana', 'Lestari', 'Mawar', 'Nanda', 'Okta', 'Putri', 'Rizky', 'Sari', 'Tegar', 'Umi', 'Vina', 'Wahyu', 'Yoga', 'Zahra'];
const LAST = ['Pratama', 'Wijaya', 'Saputra', 'Lestari', 'Hidayat', 'Nugroho', 'Ramadhan', 'Kusuma', 'Santoso', 'Permata', 'Setiawan', 'Maharani'];

// Pengacak deterministik: hasil seed sama setiap dijalankan.
let state = 20261218;
const rand = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
const pick = (list) => list[Math.floor(rand() * list.length)];
const chunks = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));

async function main() {
  console.log('🏟️  Seed stadium dimulai...\n');

  const organizer = await prisma.user.findUnique({ where: { email: 'organizer@synapsetick.com' } });
  if (!organizer) throw new Error('Akun organizer@synapsetick.com belum ada. Jalankan dulu: node prisma/seed-demo.js');

  // Ganti event lama (cascade menghapus kategori, kursi, tiket)
  const old = await prisma.event.findMany({ where: { namaEvent: EVENT_NAME }, select: { id: true } });
  if (old.length) {
    await prisma.transaction.deleteMany({ where: { eventId: { in: old.map((e) => e.id) } } });
    await prisma.event.deleteMany({ where: { id: { in: old.map((e) => e.id) } } });
    console.log(`  ♻️  event lama diganti (${old.length})`);
  }

  // 1. Event + kategori
  const startsAt = new Date();
  startsAt.setUTCDate(startsAt.getUTCDate() + 45);
  startsAt.setUTCHours(12, 0, 0, 0); // 19.00 WIB

  const event = await prisma.event.create({
    data: {
      organizerId: organizer.id,
      namaEvent: EVENT_NAME,
      lokasi: 'Stadion Cakrawala, Jakarta',
      lokasiDetail: 'Jl. Gerbang Pemuda, Senayan, Jakarta Pusat',
      tanggal: startsAt,
      kapasitas: 0,
      deskripsi: 'Satu malam, satu stadion bernyanyi bersama. Pilih kursimu di denah 3D dan lihat panggungnya dari sana sebelum membeli.',
      bannerUrl: '/posters/cakrawala-malam.svg',
      logoUrl: '/posters/cakrawala-malam.svg',
      kategoriEvent: 'konser',
      seatingType: 'numbered',
      jamBuka: '16:00',
      jamTutup: '23:00',
      maxTicketPerUser: 4,
      isPublished: true,
      syaratKetentuan: 'Tiket tidak dapat dikembalikan. Satu tiket berlaku untuk satu orang. Pintu dibuka tiga jam sebelum acara.',
    },
  });

  const categoryIds = {};
  for (const [i, t] of TIERS.entries()) {
    const cat = await prisma.seat.create({
      data: {
        eventId: event.id, kategori: t.kategori, harga: t.harga, kuota: 0, warna: t.warna,
        deskripsi: t.deskripsi, benefits: JSON.stringify(t.benefits), isNumbered: true, sortOrder: i,
      },
    });
    categoryIds[t.key] = cat.id;
  }

  // 2. Denah + kursi
  const layout = stadiumLayout(categoryIds, { stage: true });
  const seats = seatsOf(layout).map((s) => ({ ...s, id: randomUUID(), eventId: event.id, ticketId: null }));
  for (const tier of layout.tiers) {
    await prisma.seat.update({ where: { id: tier.typeId }, data: { kuota: seatCount(tier, layout) } });
  }
  await prisma.event.update({ where: { id: event.id }, data: { layout, kapasitas: seats.length } });

  // 3. Penjualan simulasi: kelompok 1-4 kursi bersebelahan, tiap kelompok satu pembeli
  const tierByCategory = new Map(TIERS.map((t) => [categoryIds[t.key], t]));
  const bySpot = new Map(seats.map((s) => [seatKey(s), s]));
  const rows = new Map();
  for (const s of seats) {
    const k = `${s.section}:${s.row}`;
    if (!rows.has(k)) rows.set(k, []);
    rows.get(k).push(s);
  }
  const groups = [];
  for (const row of rows.values()) {
    row.sort((a, b) => a.number - b.number);
    const p = tierByCategory.get(row[0].categoryId).sold;
    for (let i = 0; i < row.length;) {
      if (rand() < p / 2.2) {
        const size = Math.min(1 + Math.floor(rand() * 4), row.length - i);
        groups.push(row.slice(i, i + size));
        i += size;
      } else i += 1;
    }
  }

  const hash = await bcrypt.hash('password123', 10);
  const users = groups.map((_, i) => ({
    id: randomUUID(), nama: `${pick(FIRST)} ${pick(LAST)}`, email: `penonton${i + 1}@contoh.id`, password: hash, role: 'pengunjung',
  }));
  const transactions = [];
  const tickets = [];
  groups.forEach((group, i) => {
    const total = group.reduce((sum, s) => sum + TIERS.find((t) => categoryIds[t.key] === s.categoryId).harga, 0);
    transactions.push({
      id: randomUUID(), userId: users[i].id, eventId: event.id, jumlah: total, totalBayar: total,
      platformFee: total * 0.05, organizerFee: total * 0.95, feePayer: 'organizer', feePercent: 5,
      metodePembayaran: 'midtrans', status: 'success', tipeTransaksi: 'beli_tiket', referenceId: `SIM-${String(i + 1).padStart(5, '0')}`,
      splitSettled: true,
    });
    for (const s of group) {
      s.ticketId = randomUUID();
      tickets.push({ id: s.ticketId, eventId: event.id, userId: users[i].id, seatId: s.categoryId, qrToken: '', status: 'lunas' });
    }
  });

  for (const part of chunks(users, 500)) await prisma.user.createMany({ data: part, skipDuplicates: true });
  // kalau seed dijalankan ulang, email simulasi sudah ada dengan id lama: petakan ke id yang ada
  const existing = await prisma.user.findMany({ where: { email: { in: users.map((u) => u.email) } }, select: { id: true, email: true } });
  const idByEmail = new Map(existing.map((u) => [u.email, u.id]));
  users.forEach((u, i) => {
    const real = idByEmail.get(u.email);
    if (real !== u.id) {
      transactions[i].userId = real;
      groups[i].forEach((s) => { tickets.find((t) => t.id === s.ticketId).userId = real; });
    }
  });
  for (const part of chunks(transactions, 500)) await prisma.transaction.createMany({ data: part });
  for (const part of chunks(tickets, 500)) await prisma.ticket.createMany({ data: part });
  for (const part of chunks(seats, 1000)) await prisma.seatSlot.createMany({ data: part });

  await prisma.promoCode.deleteMany({ where: { kode: PROMO_CODE } });
  const until = new Date(startsAt.getTime() - 24 * 3600 * 1000);
  await prisma.promoCode.create({
    data: { eventId: event.id, kode: PROMO_CODE, diskon: 10, isPercentage: true, kuota: 500, berlakuSampai: until },
  });

  console.log(`  ✅ ${event.namaEvent}`);
  console.log(`     ${seats.length} kursi, ${tickets.length} terjual (${Math.round((tickets.length / seats.length) * 100)}%), promo ${PROMO_CODE}`);
  console.log(`     ${event.id}\n`);
}

main()
  .catch((e) => { console.error('❌ Seed stadium gagal:', e.message); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
