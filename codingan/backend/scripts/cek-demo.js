/**
 * Cek alur demo (login, top up, beli tiket) terhadap backend yang sedang berjalan.
 * Jalankan: npm run cek
 */
require('dotenv').config();
const API = `http://localhost:${process.env.PORT || 3001}/api`;
let token;

async function call(label, path, body) {
  let res, json;
  try {
    res = await fetch(API + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
    });
    json = await res.json();
  } catch (e) {
    console.log(`GAGAL  ${label}: backend tidak bisa dihubungi di ${API} (${e.message})`);
    process.exit(1);
  }
  if (!res.ok) {
    console.log(`GAGAL  ${label}: HTTP ${res.status} - ${json.message}`);
    console.log('       Kirim baris ini beserta teks error di jendela "Backend API".');
    process.exit(1);
  }
  console.log(`OK     ${label}`);
  return json.data;
}

(async () => {
  console.log(`NODE_ENV = ${process.env.NODE_ENV || '(kosong)'}`);
  if (process.env.NODE_ENV === 'production') {
    console.log('GAGAL  NODE_ENV=production mematikan pembayaran simulasi. Ubah jadi "development" di backend\\.env.');
    process.exit(1);
  }

  const login = await call('login pengunjung', '/auth/login', { email: 'pengunjung@synapsetick.com', password: 'password123' });
  token = login.token;

  const { mode } = await call('baca mode pembayaran', '/payment/config');
  console.log(`Mode pembayaran = ${mode}`);
  // Simulasi: langsung dikonfirmasi. Midtrans: cukup pastikan tagihannya diterima Midtrans.
  const pay = (label, referenceId) => (mode === 'midtrans'
    ? call(`${label}: Midtrans menerima tagihan`, '/payment/create-snap', { referenceId })
    : call(`${label}: konfirmasi simulasi`, '/payment/mock-success', { referenceId, metodePembayaran: 'qris' }));

  const topup = await call('buat tagihan top up', '/payment/topup', { amount: 50000, metodePembayaran: 'qris' });
  await pay('top up', topup.referenceId);

  const events = await call('daftar event', '/events');
  let seat;
  for (const event of events) {
    const detail = await call(`detail "${event.namaEvent}"`, `/events/${event.id}`);
    if (!detail.seated) seat = (detail.seats || []).find((s) => s.tersedia === undefined || s.tersedia > 0);
    if (seat) break;
  }
  if (!seat) return console.log('GAGAL  tidak ada tiket tanpa nomor kursi. Jalankan: npm run reset:demo');

  const booking = await call('pesan tiket', '/tickets/book', { seatId: seat.id, quantity: 1 });
  await pay('tiket', booking.transaction.referenceId);
  console.log('\nSEMUA OK. Backend dan database beres; kalau di browser masih gagal, logout lalu login lagi dan tekan Ctrl+Shift+R.');
})();
