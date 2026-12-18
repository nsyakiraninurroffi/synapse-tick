const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const { prisma } = require('../src/lib/prisma');
const { releaseOrder } = require('../src/modules/orders/orders.service');
const payments = require('../src/modules/payments/payments.service');
const { ticketCode } = require('../src/lib/codes');

let server;
let base;

async function call(method, path, { token, body } = {}) {
  const response = await fetch(`${base}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  const json = await response.json();
  return { status: response.status, data: json.data, error: json.error?.message };
}

async function ok(method, path, options) {
  const res = await call(method, path, options);
  assert.ok(res.status < 300, `${method} ${path} -> ${res.status} ${res.error}`);
  return res.data;
}

let seq = 0;
async function account(role = 'pengunjung') {
  seq += 1;
  const email = `u${seq}-${Date.now()}@test.dev`;
  const data = await ok('POST', '/auth/register', { body: { name: `User ${seq}`, email, password: 'rahasia123', role } });
  return { token: data.token, id: data.user.id, email };
}

const inDays = (n) => new Date(Date.now() + n * 86_400_000).toISOString();

async function eventFor(organizer, overrides = {}) {
  const body = {
    title: 'Event Uji Coba',
    description: 'Deskripsi event untuk pengujian otomatis.',
    category: 'konser',
    venue: 'Aula Uji',
    city: 'Jakarta',
    startsAt: inDays(5),
    salesStartAt: inDays(-1),
    maxPerUser: 4,
    ticketTypes: [
      { name: 'Murah', price: 50000, quota: 100 },
      { name: 'Mahal', price: 900000, quota: 100 },
    ],
    ...overrides,
  };
  const event = await ok('POST', '/organizer/events', { token: organizer.token, body });
  await ok('POST', `/organizer/events/${event.id}/publish`, { token: organizer.token, body: { published: true } });
  return event;
}

const order = (buyer, typeId, count = 1, extra = {}) =>
  call('POST', '/orders', { token: buyer.token, body: { typeId, holderNames: Array(count).fill('Nama Pemegang'), ...extra } });

async function buy(buyer, typeId, count = 1) {
  const created = await order(buyer, typeId, count);
  assert.equal(created.status, 201, created.error);
  await ok('POST', `/orders/${created.data.code}/pay`, { token: buyer.token });
  const tickets = await ok('GET', '/tickets', { token: buyer.token });
  return { code: created.data.code, tickets };
}

const reserved = async (id) => (await prisma.ticketType.findUnique({ where: { id } })).reserved;

test.before(async () => {
  for (const model of ['gateScan', 'boothSale', 'boothItem', 'booth', 'walletEntry', 'wallet', 'topUp', 'payout',
    'seat', 'ticket', 'order', 'promo', 'queueEntry', 'eventStaff', 'ticketType', 'event', 'user']) {
    await prisma[model].deleteMany();
  }
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  server.close();
  await prisma.$disconnect();
});

test('tidak bisa mendaftar sebagai staff atau admin, dan social-login sudah tidak ada', async () => {
  for (const role of ['staff', 'admin', 'vendor']) {
    const res = await call('POST', '/auth/register', {
      body: { name: 'Penyusup', email: `x-${role}@test.dev`, password: 'rahasia123', role },
    });
    assert.equal(res.status, 422);
  }
  assert.equal((await call('POST', '/auth/social-login', { body: {} })).status, 404);
  assert.equal((await call('POST', '/payments/mock-success', { body: {} })).status, 404);
});

test('organizer lain tidak bisa melihat atau mengubah event', async () => {
  const [owner, other] = [await account('organizer'), await account('organizer')];
  const event = await eventFor(owner);
  assert.equal((await call('GET', `/organizer/events/${event.id}`, { token: other.token })).status, 404);
  assert.equal((await call('PUT', `/organizer/events/${event.id}`, { token: other.token, body: {} })).status, 404);
  assert.equal((await call('GET', `/organizer/events/${event.id}/analytics`, { token: other.token })).status, 404);
});

test('membayar satu pesanan hanya mengaktifkan tiket pesanan itu', async () => {
  const organizer = await account('organizer');
  const first = await eventFor(organizer);
  const buyer = await account();
  const cheap = await order(buyer, first.ticketTypes[0].id, 1);
  const blocked = await order(buyer, first.ticketTypes[1].id, 3);
  assert.equal(blocked.status, 409, 'hanya boleh satu pesanan menunggu bayar per event');
  await ok('POST', `/orders/${cheap.data.code}/pay`, { token: buyer.token });
  const tickets = await ok('GET', '/tickets', { token: buyer.token });
  assert.equal(tickets.length, 1);
  assert.equal(tickets[0].secret, undefined, 'secret tiket tidak boleh bocor');
});

test('pembelian bersamaan tidak oversell dan batas per akun berlaku', async () => {
  const organizer = await account('organizer');
  const event = await eventFor(organizer, { ticketTypes: [{ name: 'Terbatas', price: 1000, quota: 5 }] });
  const typeId = event.ticketTypes[0].id;
  const buyers = await Promise.all(Array.from({ length: 12 }, () => account()));
  const results = await Promise.all(buyers.map((b) => order(b, typeId, 1)));
  assert.equal(results.filter((r) => r.status === 201).length, 5);
  assert.equal(await reserved(typeId), 5);

  const limited = await eventFor(organizer, { maxPerUser: 2 });
  const greedy = await account();
  assert.equal((await order(greedy, limited.ticketTypes[0].id, 3)).status, 409);
  const twice = await Promise.all([order(greedy, limited.ticketTypes[0].id, 2), order(greedy, limited.ticketTypes[1].id, 2)]);
  assert.equal(twice.filter((r) => r.status === 201).length, 1);
});

test('promo dipakai sekali per pesanan dan dikembalikan saat batal', async () => {
  const organizer = await account('organizer');
  const event = await eventFor(organizer);
  const promo = await ok('POST', `/organizer/events/${event.id}/promos`, {
    token: organizer.token,
    body: { code: 'HEMAT10', type: 'percent', value: 10, quota: 1, endsAt: inDays(2) },
  });
  const buyer = await account();
  const created = await order(buyer, event.ticketTypes[0].id, 2, { promoCode: 'hemat10' });
  assert.equal(created.data.total, 100000 - 10000 + 10000);
  assert.equal((await order(await account(), event.ticketTypes[0].id, 1, { promoCode: 'HEMAT10' })).status, 400);
  await ok('POST', `/orders/${created.data.code}/cancel`, { token: buyer.token });
  assert.equal((await prisma.promo.findUnique({ where: { id: promo.id } })).used, 0);
  assert.equal(await reserved(event.ticketTypes[0].id), 0);
});

test('settle ganda idempoten dan pembayaran terlambat ditangani', async () => {
  const organizer = await account('organizer');
  const event = await eventFor(organizer, { ticketTypes: [{ name: 'Satu', price: 40000, quota: 1 }] });
  const typeId = event.ticketTypes[0].id;
  const slow = await account();
  const late = await order(slow, typeId);
  await releaseOrder((await prisma.order.findUnique({ where: { code: late.data.code } })).id);
  const fast = await account();
  await buy(fast, typeId);
  assert.equal(await payments.settleOrder(late.data.code, 'uji'), 'refunded');
  assert.equal(await payments.settleOrder(late.data.code, 'uji'), 'refunded');
  const wallet = await ok('GET', '/wallet', { token: slow.token });
  assert.equal(wallet.balance, 45000);
  assert.equal(await reserved(typeId), 1);
});

test('gate: hanya petugas event, QR lama ditolak, satu tiket satu kali masuk', async () => {
  const organizer = await account('organizer');
  const event = await eventFor(organizer);
  const otherEvent = await eventFor(organizer);
  const buyer = await account();
  const { tickets } = await buy(buyer, event.ticketTypes[0].id);
  const email = `gate-${Date.now()}@test.dev`;
  await ok('POST', `/organizer/events/${event.id}/staff`, {
    token: organizer.token,
    body: { name: 'Petugas', email, password: 'rahasia123' },
  });
  const staff = await ok('POST', '/auth/login', { body: { email, password: 'rahasia123' } });
  const scan = (eventId, code) => call('POST', '/gate/scan', { token: staff.token, body: { eventId, code } });

  const row = await prisma.ticket.findUnique({ where: { id: tickets[0].id } });
  const screenshot = ticketCode(row, Date.now() - 5 * 60_000).code;
  const live = (await ok('GET', `/tickets/${row.id}/code`, { token: buyer.token })).code;

  assert.equal((await scan(otherEvent.id, live)).status, 403);
  assert.equal((await scan(event.id, screenshot)).data.result, 'expired_code');
  assert.equal((await scan(event.id, `${live}x`)).data.result, 'invalid');
  const both = await Promise.all([scan(event.id, live), scan(event.id, live)]);
  assert.deepEqual(both.map((r) => r.data.result).sort(), ['already_used', 'granted']);
});

test('gate offline: hasil sinkron menolak pemakaian ganda', async () => {
  const organizer = await account('organizer');
  const event = await eventFor(organizer);
  const buyer = await account();
  const { tickets } = await buy(buyer, event.ticketTypes[0].id);
  const manifest = await ok('GET', `/gate/events/${event.id}/manifest`, { token: organizer.token });
  const at = new Date(Date.now() - 3_600_000);
  const code = ticketCode(manifest.tickets.find((t) => t.id === tickets[0].id), at.getTime()).code;
  const synced = await ok('POST', '/gate/sync', {
    token: organizer.token,
    body: { eventId: event.id, scans: [{ code, scannedAt: at }, { code, scannedAt: at }] },
  });
  assert.deepEqual(synced.results.map((r) => r.result), ['granted', 'already_used']);
});

test('transfer tiket mematikan QR pemilik lama', async () => {
  const organizer = await account('organizer');
  const event = await eventFor(organizer);
  const [from, to] = [await account(), await account()];
  const { tickets } = await buy(from, event.ticketTypes[0].id);
  const old = (await ok('GET', `/tickets/${tickets[0].id}/code`, { token: from.token })).code;
  await ok('POST', `/tickets/${tickets[0].id}/transfer`, { token: from.token, body: { email: to.email } });
  assert.equal((await call('GET', `/tickets/${tickets[0].id}/code`, { token: from.token })).status, 404);
  const res = await ok('POST', '/gate/scan', { token: organizer.token, body: { eventId: event.id, code: old } });
  assert.equal(res.result, 'invalid');
});

test('cashless: butuh kode bayar pembeli, sekali pakai, saldo tidak bisa minus', async () => {
  const organizer = await account('organizer');
  const event = await eventFor(organizer);
  const email = `vendor-${Date.now()}@test.dev`;
  const booth = await ok('POST', `/organizer/events/${event.id}/booths`, {
    token: organizer.token,
    body: { name: 'Penjual', email, password: 'rahasia123', boothName: 'Booth Uji' },
  });
  const vendor = await ok('POST', '/auth/login', { body: { email, password: 'rahasia123' } });
  const menu = await ok('POST', `/vendor/booths/${booth.id}/items`, { token: vendor.token, body: { name: 'Kopi', price: 30000 } });

  const buyer = await account();
  await ok('POST', '/wallet/topups', { token: buyer.token, body: { amount: 50000 } });
  const charge = (body) => call('POST', `/vendor/booths/${booth.id}/charge`, { token: vendor.token, body });
  const items = [{ itemId: menu.id, quantity: 1 }];

  assert.equal((await charge({ payCode: buyer.id, items })).status, 400, 'id user saja tidak boleh cukup');
  const code = (await ok('GET', '/wallet/pay-code', { token: buyer.token })).code;
  assert.equal((await charge({ payCode: code, items })).status, 200);
  assert.equal((await charge({ payCode: code, items })).status, 409);
  const second = (await ok('GET', '/wallet/pay-code', { token: buyer.token })).code;
  assert.equal((await charge({ payCode: second, items })).status, 402);
  assert.equal((await ok('GET', '/wallet', { token: buyer.token })).balance, 20000);
});

test('antrean membatasi pembeli aktif dan polling tidak menggeser posisi', async () => {
  const organizer = await account('organizer');
  const event = await eventFor(organizer, { queueEnabled: true });
  const [a, b] = [await account(), await account()];
  assert.equal((await order(a, event.ticketTypes[0].id)).status, 403);
  assert.equal((await ok('POST', `/events/${event.id}/queue`, { token: a.token })).status, 'admitted');
  const first = await ok('POST', `/events/${event.id}/queue`, { token: b.token });
  const again = await ok('POST', `/events/${event.id}/queue`, { token: b.token });
  assert.deepEqual([first.status, first.position, again.position], ['waiting', 1, 1]);
  assert.equal((await order(a, event.ticketTypes[0].id)).status, 201);
  assert.equal((await ok('POST', `/events/${event.id}/queue`, { token: b.token })).status, 'admitted');
});

test('pencairan tidak bisa melebihi saldo; event batal mengembalikan dana', async () => {
  const organizer = await account('organizer');
  const event = await eventFor(organizer);
  const buyer = await account();
  await buy(buyer, event.ticketTypes[1].id);
  const request = () =>
    call('POST', '/organizer/payouts', {
      token: organizer.token,
      body: { amount: 600000, bankName: 'BCA', accountNumber: '1234567890', accountName: 'Penyelenggara' },
    });
  const results = await Promise.all([request(), request()]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);

  await ok('POST', `/organizer/events/${event.id}/cancel`, { token: organizer.token });
  assert.equal((await ok('GET', '/wallet', { token: buyer.token })).balance, 905000);
  assert.equal((await ok('GET', '/tickets', { token: buyer.token })).length, 0);
});

test('kursi bernomor: tidak bisa dobel, harga per blok, kursi kembali saat pesanan dilepas', async () => {
  const organizer = await account('organizer');
  const event = await eventFor(organizer, {
    ticketTypes: [{ name: 'Bawah', price: 100000, quota: 10 }, { name: 'Atas', price: 40000, quota: 10 }],
  });
  const [bawah, atas] = event.ticketTypes;
  const layout = { kind: 'stadium', tiers: [] };
  await prisma.event.update({ where: { id: event.id }, data: { layout } });
  await prisma.seat.createMany({
    data: [
      ...[1, 2, 3].map((number) => ({ eventId: event.id, typeId: bawah.id, section: '101', row: 1, number })),
      ...[1, 2, 3].map((number) => ({ eventId: event.id, typeId: atas.id, section: '301', row: 1, number })),
    ],
  });

  const seatsInfo = await ok('GET', `/events/${event.id}/seats`);
  assert.equal(seatsInfo.available['101'], 3);
  assert.equal((await call('GET', `/events/${event.id}`)).data.seated, true);

  const seat = (section, number) => ({ section, row: 1, number });
  const seatOrder = (buyer, seats, extra = {}) =>
    call('POST', '/orders', { token: buyer.token, body: { eventId: event.id, seats, holderNames: seats.map(() => 'Pemegang'), ...extra } });

  // Event bernomor menolak jalur kategori biasa.
  const a = await account();
  assert.equal((await order(a, bawah.id, 1)).status, 400);

  // Harga dijumlah per kursi dan stok kategori ikut naik.
  const quote = await ok('POST', '/orders/quote', { token: a.token, body: { eventId: event.id, seats: [seat('101', 1), seat('301', 1)] } });
  assert.equal(quote.subtotal, 140000);
  const first = await seatOrder(a, [seat('101', 1), seat('301', 1)]);
  assert.equal(first.status, 201, first.error);
  assert.equal(await reserved(bawah.id), 1);
  assert.equal(await reserved(atas.id), 1);

  // Kursi yang sama diperebutkan banyak orang: hanya satu menang.
  const rivals = await Promise.all(Array.from({ length: 6 }, () => account()));
  const race = await Promise.all(rivals.map((r) => seatOrder(r, [seat('101', 2)])));
  assert.equal(race.filter((r) => r.status === 201).length, 1);
  assert.equal(await prisma.seat.count({ where: { eventId: event.id, ticketId: { not: null } } }), 3);
  assert.equal((await seatOrder(rivals[0], [seat('101', 1)])).status, 409);
  assert.equal((await seatOrder(rivals[0], [seat('999', 1)])).status, 404);

  // Gagal sebagian membatalkan semuanya: kursi bebas tidak ikut terpakai.
  const partial = await account();
  assert.equal((await seatOrder(partial, [seat('101', 3), seat('101', 1)])).status, 409);
  assert.equal(await reserved(bawah.id), 2);
  assert.equal((await prisma.seat.findFirst({ where: { eventId: event.id, section: '101', number: 3 } })).ticketId, null);

  // Bayar, lalu tiket menampilkan kursinya.
  await ok('POST', `/orders/${first.data.code}/pay`, { token: a.token });
  const tickets = await ok('GET', '/tickets', { token: a.token });
  assert.deepEqual(tickets.map((t) => `${t.seat.section}-${t.seat.number}`).sort(), ['101-1', '301-1']);

  // Pesanan kedaluwarsa melepas kursi dan stok.
  const winner = race.findIndex((r) => r.status === 201);
  const lost = await prisma.order.findUnique({ where: { code: race[winner].data.code } });
  await releaseOrder(lost.id);
  assert.equal(await prisma.seat.count({ where: { eventId: event.id, ticketId: { not: null } } }), 2);
  assert.equal(await reserved(bawah.id), 1);
  assert.equal((await seatOrder(partial, [seat('101', 2)])).status, 201);
});
