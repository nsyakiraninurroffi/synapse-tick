const env = require('../../config/env');
const { HttpError } = require('../../lib/http');

async function findPromo(db, eventId, code) {
  if (!code) return null;
  const promo = await db.promo.findUnique({
    where: { eventId_code: { eventId, code: code.trim().toUpperCase() } },
  });
  if (!promo || !promo.active) throw new HttpError(400, 'Kode promo tidak ditemukan.');
  if (promo.endsAt < new Date()) throw new HttpError(400, 'Kode promo sudah berakhir.');
  if (promo.used >= promo.quota) throw new HttpError(400, 'Kuota kode promo sudah habis.');
  return promo;
}

/** Satu-satunya tempat harga dihitung, dipakai oleh pratinjau dan pembuatan pesanan. */
const priceOrder = (type, quantity, promo) => priceLines(Array(quantity).fill(type.price), promo);

/** Harga per tiket boleh berbeda (kursi di blok yang berbeda). */
function priceLines(prices, promo) {
  const quantity = prices.length;
  const subtotal = prices.reduce((sum, price) => sum + price, 0);
  let discount = 0;
  if (promo) {
    discount = promo.type === 'percent' ? Math.round((subtotal * promo.value) / 100) : promo.value;
    discount = Math.min(discount, subtotal);
  }
  const fee = subtotal - discount > 0 ? env.FEE_PER_TICKET * quantity : 0;
  return { subtotal, discount, fee, total: subtotal - discount + fee };
}

module.exports = { findPromo, priceOrder, priceLines };
