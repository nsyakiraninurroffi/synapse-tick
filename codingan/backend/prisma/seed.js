/**
 * Data demo. Semua nama artis, event, dan penyelenggara adalah fiktif.
 * Tanggal dihitung relatif terhadap saat seed dijalankan, jadi jalankan di hari demo.
 */
const bcrypt = require('bcryptjs');
const env = require('../src/config/env');
const { prisma } = require('../src/lib/prisma');
const { randomUUID } = require('node:crypto');
const { newSecret, randomCode } = require('../src/lib/codes');
const { stadiumLayout, seatsOf, seatCount } = require('../src/lib/stadium');

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const from = (offset) => new Date(Date.now() + offset);
// Jam bulat terdekat setelah offset, supaya jadwal demo terlihat wajar.
const onTheHour = (offset) => new Date(Math.ceil((Date.now() + offset) / HOUR) * HOUR);

/** Jam 19.00 WIB sekian hari lagi. */
const evening = (days) => {
  const date = from(days * DAY);
  date.setUTCHours(12, 0, 0, 0);
  return date;
};

const tier = (name, price, quota, benefits, color, description) => ({ name, price, quota, benefits, color, description });

async function main() {
  if (env.NODE_ENV === 'production' && process.env.SEED_DEMO !== 'true') {
    throw new Error('Seed demo ditolak di production. Set SEED_DEMO=true bila memang disengaja.');
  }
  if (await prisma.user.count()) {
    console.log('Database sudah berisi data. Jalankan "npm run db:reset" untuk mengulang dari nol.');
    return;
  }

  const passwordHash = await bcrypt.hash('demo1234', 12);
  const user = (name, email, role = 'pengunjung', extra = {}) =>
    prisma.user.create({ data: { name, email, role, passwordHash, ...extra } });

  await user('Admin SynapseTick', 'admin@demo.com', 'admin');
  const organizer = await user('Nada Raya Live', 'organizer@demo.com', 'organizer');
  const staff = await user('Bagas (Gate 1)', 'staff@demo.com', 'staff');
  const vendor = await user('Sari Rasa', 'vendor@demo.com', 'vendor');
  const buyer = await user('Rani Puspita', 'pengunjung@demo.com', 'pengunjung', { wallet: { create: {} } });
  await user('Dimas Aryo', 'teman@demo.com', 'pengunjung', { wallet: { create: {} } });

  const names = ['Andi', 'Bella', 'Citra', 'Dewa', 'Eka', 'Fajar', 'Gita', 'Hana', 'Indra', 'Joko', 'Kirana', 'Lutfi', 'Maya', 'Nando', 'Oki', 'Putri', 'Rafi', 'Salsa', 'Tio', 'Wulan'];
  const crowd = [];
  for (const [i, name] of names.entries()) crowd.push(await user(`${name} Contoh`, `penonton${i + 1}@demo.com`));

  const event = (data, tiers) =>
    prisma.event.create({
      data: {
        organizerId: organizer.id,
        status: 'published',
        maxPerUser: 4,
        terms: 'Tiket berlaku untuk satu orang. Bawa identitas sesuai nama pada tiket.\nQR berganti tiap 30 detik, screenshot tidak diterima di gate.\nTransfer tiket hanya lewat aplikasi.',
        ...data,
        ticketTypes: { create: tiers.map((t, sortOrder) => ({ ...t, sortOrder })) },
      },
      include: { ticketTypes: { orderBy: { sortOrder: 'asc' } } },
    });

  const today = await event(
    {
      title: 'Langit Senja Festival',
      tagline: 'Satu sore, dua panggung, enam penampil',
      description: 'Festival musik sore sampai malam di tepi kota. Ada area piknik, jajanan lokal, dan pembayaran tanpa uang tunai di semua booth.',
      category: 'festival',
      lineup: ['Kirana Laut', 'Hujan Bulan Enam', 'Pagi Berisik', 'Nadi Kota', 'Teras Belakang', 'DJ Rimba'],
      venue: 'Taman Tepi Air',
      city: 'Jakarta',
      address: 'Jl. Contoh Pesisir No. 8, Jakarta Utara',
      startsAt: onTheHour(2 * HOUR),
      doorsAt: from(HOUR),
      salesStartAt: from(-30 * DAY),
      posterUrl: '/posters/langit-senja.svg',
      minAge: 13,
    },
    [
      tier('Early Bird', 175000, 12, ['Akses dua panggung'], '#c2761b', 'Harga awal, kuota terbatas'),
      tier('Festival', 275000, 800, ['Akses dua panggung', 'Area piknik'], '#e4572e', 'Tiket reguler'),
      tier('VIP', 650000, 60, ['Area dekat panggung', 'Jalur masuk khusus', 'Satu minuman'], '#1f2a5c', 'Lebih dekat, tanpa antre panjang'),
    ],
  );

  const war = await event(
    {
      title: 'Pagi Berisik: Tur Dua Kota',
      tagline: 'Konser penuh pertama di Bandung',
      description: 'Pagi Berisik membawakan album kedua secara utuh. Kursi terbatas, penjualan memakai ruang antrean agar adil.',
      category: 'konser',
      lineup: ['Pagi Berisik', 'Teras Belakang'],
      venue: 'Gedung Kesenian Braga Baru',
      city: 'Bandung',
      startsAt: evening(20),
      salesStartAt: from(-HOUR),
      posterUrl: '/posters/pagi-berisik.svg',
      queueEnabled: true,
      maxPerUser: 2,
    },
    [tier('Tribun', 225000, 300, ['Kursi bebas'], '#17324d'), tier('Festival', 350000, 200, ['Berdiri dekat panggung'], '#e4572e')],
  );

  await event(
    {
      title: 'Gema Nusantara Fest',
      tagline: 'Penjualan dibuka lusa',
      description: 'Dua hari merayakan musik daerah yang dibawakan ulang oleh musisi muda, lengkap dengan pasar kuliner.',
      category: 'festival',
      lineup: ['Nadi Kota', 'Sanggar Suara Timur', 'Kirana Laut'],
      venue: 'Lapangan Alun Timur',
      city: 'Yogyakarta',
      startsAt: evening(45),
      salesStartAt: from(2 * DAY),
      posterUrl: '/posters/gema-nusantara.svg',
    },
    [tier('Harian', 150000, 1500, ['Akses satu hari'], '#0f5c4d'), tier('Terusan 2 Hari', 260000, 700, ['Akses dua hari', 'Gelang kain'], '#e86a33')],
  );

  const jazz = await event(
    {
      title: 'Jazz Teras Kota',
      tagline: 'Malam santai di atap gedung',
      description: 'Pertunjukan jazz akustik dengan tempat duduk lesehan dan pemandangan kota.',
      category: 'konser',
      lineup: ['Trio Senandika', 'Ayu Larasati Quartet'],
      venue: 'Atap Graha Delta',
      city: 'Surabaya',
      startsAt: evening(12),
      salesStartAt: from(-10 * DAY),
      posterUrl: '/posters/jazz-teras.svg',
      minAge: 17,
    },
    [tier('Lesehan', 185000, 120, ['Bantal duduk'], '#5b1f3a'), tier('Meja Berdua', 500000, 20, ['Meja untuk dua orang', 'Camilan'], '#b4485f')],
  );

  await event(
    {
      title: 'Lari Malam Kota Lama',
      tagline: '5K santai melewati bangunan tua',
      description: 'Fun run malam hari dengan musik di garis akhir. Cocok untuk pelari pemula.',
      category: 'olahraga',
      lineup: [],
      venue: 'Plaza Kota Lama',
      city: 'Semarang',
      startsAt: evening(30),
      salesStartAt: from(-5 * DAY),
      posterUrl: '/posters/lari-malam.svg',
    },
    [tier('Peserta 5K', 165000, 1000, ['Kaus lari', 'Medali finisher'], '#0b7a5c')],
  );

  await prisma.promo.createMany({
    data: [
      { eventId: today.id, code: 'SENJA10', type: 'percent', value: 10, quota: 100, endsAt: from(DAY) },
      { eventId: jazz.id, code: 'TERAS25K', type: 'fixed', value: 25000, quota: 50, endsAt: evening(10) },
    ],
  });
  await prisma.eventStaff.create({ data: { eventId: today.id, userId: staff.id } });

  /** Pesanan lunas untuk riwayat penjualan. */
  async function sell(target, type, owner, count, daysAgo, used = false) {
    const paidAt = from(-daysAgo * DAY - HOUR / 2);
    const subtotal = type.price * count;
    const fee = env.FEE_PER_TICKET * count;
    await prisma.order.create({
      data: {
        code: randomCode('ST'),
        userId: owner.id,
        eventId: target.id,
        status: 'paid',
        subtotal,
        fee,
        total: subtotal + fee,
        paymentMethod: 'simulator',
        expiresAt: paidAt,
        paidAt,
        createdAt: paidAt,
        tickets: {
          create: Array.from({ length: count }, (_, i) => ({
            eventId: target.id,
            typeId: type.id,
            userId: owner.id,
            holderName: i ? `Teman ${owner.name.split(' ')[0]} ${i}` : owner.name,
            secret: newSecret(),
            status: used ? 'used' : 'active',
            usedAt: used ? from(-HOUR / 4) : null,
          })),
        },
      },
    });
    await prisma.ticketType.update({ where: { id: type.id }, data: { reserved: { increment: count } } });
  }

  const [early, regular, vip] = today.ticketTypes;
  for (let i = 0; i < 6; i += 1) await sell(today, early, crowd[i], 2, 13 - (i % 3));
  for (let i = 0; i < 20; i += 1) await sell(today, regular, crowd[i], 1 + (i % 3), i % 10, i < 7);
  for (let i = 6; i < 12; i += 1) await sell(today, vip, crowd[i], 1, i % 5);
  await sell(today, regular, buyer, 2, 4);
  for (let i = 0; i < 9; i += 1) await sell(war, war.ticketTypes[i % 2], crowd[i], 2, 0);
  for (let i = 9; i < 18; i += 1) await sell(jazz, jazz.ticketTypes[0], crowd[i], 2, i % 8);

  const concertStart = evening(25);
  // Konser stadion dengan kursi bernomor. Sebagian kursi sudah terjual lewat pesanan lunas sungguhan.
  const stadium = await event(
    {
      title: 'Malam Cakrawala: Satu Stadion Bernyanyi',
      tagline: 'Pilih kursimu sendiri, lihat panggungnya dari sana',
      description: 'Konser tunggal Kirana Laut bersama Hujan Bulan Enam dan Nadi Kota di stadion terbesar kota. Tiga tingkat tribun, panggung di tengah lapangan, dan kamu bisa memeriksa pemandangan dari setiap kursi sebelum membeli.',
      category: 'konser',
      lineup: ['Kirana Laut', 'Hujan Bulan Enam', 'Nadi Kota'],
      venue: 'Stadion Cakrawala',
      city: 'Jakarta',
      address: 'Jl. Contoh Raya No. 1, Jakarta Pusat',
      startsAt: concertStart,
      doorsAt: new Date(concertStart.getTime() - 3 * HOUR),
      salesStartAt: from(-14 * DAY),
      posterUrl: '/posters/cakrawala-malam.svg',
      minAge: 7,
      maxPerUser: 6,
    },
    [
      tier('Tribun Bawah', 750000, 0, ['Dekat panggung', 'Kursi bernomor'], '#2fd6b4', 'Delapan baris pertama, paling dekat dengan lapangan'),
      tier('Tribun Club', 1350000, 0, ['Kursi lebar', 'Lorong khusus', 'Satu minuman'], '#f5c542', 'Tingkat tengah dengan pandangan lurus ke panggung'),
      tier('Tribun Atas', 450000, 0, ['Kursi bernomor', 'Pandangan seluruh stadion'], '#7aa2ff', 'Tingkat teratas, harga paling terjangkau'),
    ],
  );
  const [lower, club, upper] = stadium.ticketTypes;
  const layout = stadiumLayout({ lower: lower.id, club: club.id, upper: upper.id }, { stage: true });
  await prisma.event.update({ where: { id: stadium.id }, data: { layout } });
  for (const [type, def] of [lower, club, upper].map((t, i) => [t, layout.tiers[i]])) {
    await prisma.ticketType.update({ where: { id: type.id }, data: { quota: seatCount(def, layout) } });
  }
  const seatRows = seatsOf(layout).map((seat) => ({ id: randomUUID(), eventId: stadium.id, ...seat }));
  for (let i = 0; i < seatRows.length; i += 2000) await prisma.seat.createMany({ data: seatRows.slice(i, i + 2000) });

  // Penjualan: kelompok 1-4 kursi bersebelahan, lebih ramai di tribun bawah. Acak dengan benih tetap.
  let state = 20261218;
  const rand = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
  const fill = { [lower.id]: 0.62, [club.id]: 0.4, [upper.id]: 0.22 };
  const byRow = new Map();
  for (const seat of seatRows) {
    const key = `${seat.section}:${seat.row}`;
    if (!byRow.has(key)) byRow.set(key, []);
    byRow.get(key).push(seat);
  }
  const orderRows = [];
  const ticketRows = [];
  const claims = [];
  const sold = new Map();
  for (const seats of byRow.values()) {
    let i = 0;
    while (i < seats.length) {
      const size = Math.min(1 + Math.floor(rand() * 4), seats.length - i);
      const group = seats.slice(i, i + size);
      i += size + 1;
      if (rand() > fill[group[0].typeId]) continue;
      const owner = crowd[Math.floor(rand() * crowd.length)];
      const priceOf = (seat) => stadium.ticketTypes.find((t) => t.id === seat.typeId).price;
      const subtotal = group.reduce((sum, seat) => sum + priceOf(seat), 0);
      const fee = env.FEE_PER_TICKET * group.length;
      const paidAt = from(-Math.floor(rand() * 12 * DAY) - HOUR);
      const orderId = randomUUID();
      orderRows.push({ id: orderId, code: randomCode('ST'), userId: owner.id, eventId: stadium.id, status: 'paid', subtotal, fee, total: subtotal + fee, paymentMethod: 'simulator', expiresAt: paidAt, paidAt, createdAt: paidAt });
      group.forEach((seat, n) => {
        const ticketId = randomUUID();
        ticketRows.push({ id: ticketId, orderId, eventId: stadium.id, typeId: seat.typeId, userId: owner.id, holderName: n ? `Teman ${owner.name.split(' ')[0]} ${n}` : owner.name, secret: newSecret(), status: 'active' });
        claims.push([seat.id, ticketId]);
        sold.set(seat.typeId, (sold.get(seat.typeId) ?? 0) + 1);
      });
    }
  }
  for (let i = 0; i < orderRows.length; i += 500) await prisma.order.createMany({ data: orderRows.slice(i, i + 500) });
  for (let i = 0; i < ticketRows.length; i += 500) await prisma.ticket.createMany({ data: ticketRows.slice(i, i + 500) });
  for (let i = 0; i < claims.length; i += 100) {
    await Promise.all(claims.slice(i, i + 100).map(([id, ticketId]) => prisma.seat.update({ where: { id }, data: { ticketId } })));
  }
  for (const [typeId, count] of sold) await prisma.ticketType.update({ where: { id: typeId }, data: { reserved: count } });
  console.log(`Stadion: ${seatRows.length} kursi, ${claims.length} sudah terjual.`);

  const wallet = await prisma.wallet.update({ where: { userId: buyer.id }, data: { balance: 150000, wristbandUid: '04A1B2C3D4' } });
  await prisma.walletEntry.create({
    data: { walletId: wallet.id, type: 'topup', amount: 150000, balanceAfter: 150000, note: 'Isi saldo awal (data demo)' },
  });

  await prisma.booth.create({
    data: {
      eventId: today.id,
      ownerId: vendor.id,
      name: 'Warung Sari Rasa',
      items: {
        create: [
          { name: 'Es kopi susu', price: 22000 },
          { name: 'Es teh manis', price: 10000 },
          { name: 'Air mineral', price: 8000 },
          { name: 'Nasi goreng', price: 30000 },
          { name: 'Sosis bakar', price: 18000 },
          { name: 'Kentang goreng', price: 20000 },
        ],
      },
    },
  });

  console.log('Data demo siap. Semua akun memakai password demo1234:');
  console.log('  pengunjung@demo.com  teman@demo.com  organizer@demo.com');
  console.log('  staff@demo.com  vendor@demo.com  admin@demo.com');
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
